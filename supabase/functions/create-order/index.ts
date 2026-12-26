import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Checkout service is not configured." }, 503);


  let payload: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 16000) return json({ error: "Request is too large." }, 413);
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return json({ error: "Invalid request body." }, 400);
    payload = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  // Honeypot field for basic automated-form abuse.
  if (typeof payload.website === "string" && payload.website.trim()) return json({ error: "Unable to process this request." }, 400);

  const customerValue = payload.customer;
  const customer = typeof customerValue === "object" && customerValue !== null && !Array.isArray(customerValue)
    ? customerValue as Record<string, unknown>
    : {};
  const items = payload.items;
  const checkoutKey = payload.checkout_key;
  const name = String(customer.name ?? "").trim();
  const email = String(customer.email ?? "").trim().toLowerCase();
  const phone = String(customer.phone ?? "").trim();
  const address = String(customer.address ?? "").trim();
  const city = String(customer.city ?? "").trim();
  const notes = String(customer.notes ?? "").trim();

  if (!uuidPattern.test(checkoutKey ?? "")) return json({ error: "A valid checkout reference is required." }, 400);
  if (name.length < 2 || name.length > 120) return json({ error: "Enter your full name." }, 400);
  if (!emailPattern.test(email) || email.length > 254) return json({ error: "Enter a valid email address." }, 400);
  if (phone.length < 7 || phone.length > 32) return json({ error: "Enter a valid phone number." }, 400);
  if (address.length < 5 || address.length > 300) return json({ error: "Enter a delivery address." }, 400);
  if (city.length > 100 || notes.length > 500) return json({ error: "One of the delivery fields is too long." }, 400);
  if (!Array.isArray(items) || items.length < 1 || items.length > 8) return json({ error: "Your bag must contain between 1 and 8 different products." }, 400);

  const quantities = new Map<string, number>();
  for (const item of items as unknown[]) {
    const itemRecord = typeof item === "object" && item !== null && !Array.isArray(item)
      ? item as Record<string, unknown>
      : {};
    const productId = String(itemRecord.product_id ?? "");
    const quantity = Number(itemRecord.quantity);
    if (!uuidPattern.test(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      return json({ error: "One or more bag items are invalid." }, 400);
    }
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }
  if (quantities.size !== items.length || [...quantities.values()].some((q) => q > 5)) {
    return json({ error: "Remove duplicate or excessive quantities and try again." }, 400);
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Idempotency prevents a double tap or network retry from creating duplicate orders.
  const { data: existing } = await supabase.from("store_orders").select("id,order_number,total_zmw,order_status,payment_status").eq("checkout_key", checkoutKey).maybeSingle();
  if (existing) {
    const { data: existingItems } = await supabase.from("store_order_items")
      .select("product_name,quantity,unit_price_zmw,line_total_zmw")
      .eq("order_id", existing.id);
    return json({ ok: true, order: existing, items: existingItems ?? [], duplicate_request: true });
  }

  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateHash = await sha256(`${serviceKey}:${forwarded}`);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: rateError } = await supabase.from("store_checkout_rate_limits").select("id", { count: "exact", head: true }).eq("ip_hash", rateHash).gte("created_at", since);
  if (rateError) return json({ error: "Checkout is temporarily unavailable. Please try again." }, 503);
  if ((count ?? 0) >= 8) return json({ error: "Too many checkout attempts. Please try again later." }, 429);
  const { error: rateInsertError } = await supabase.from("store_checkout_rate_limits").insert({ ip_hash: rateHash });
  if (rateInsertError) return json({ error: "Checkout is temporarily unavailable. Please try again." }, 503);

  const productIds = [...quantities.keys()];
  const { data: products, error: productsError } = await supabase
    .from("store_products")
    .select("id,name,slug,price_zmw,image_url,is_active")
    .in("id", productIds)
    .eq("is_active", true);
  if (productsError || !products || products.length !== productIds.length) {
    return json({ error: "One or more products are no longer available. Refresh your bag and try again." }, 409);
  }

  const snapshots = products.map((product) => {
    const quantity = quantities.get(product.id)!;
    const unitPrice = Number(product.price_zmw);
    return {
      product_id: product.id,
      product_name: product.name,
      product_slug: product.slug,
      image_url: product.image_url,
      unit_price_zmw: unitPrice,
      quantity,
      line_total_zmw: Number((unitPrice * quantity).toFixed(2)),
    };
  });
  const subtotal = Number(snapshots.reduce((sum, item) => sum + item.line_total_zmw, 0).toFixed(2));
  const orderNumber = `PCH-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  const { data: order, error: orderError } = await supabase.from("store_orders").insert({
    checkout_key: checkoutKey,
    order_number: orderNumber,
    customer_name: name,
    customer_email: email,
    customer_phone: phone,
    delivery_address: address,
    delivery_city: city,
    delivery_notes: notes,
    subtotal_zmw: subtotal,
    delivery_fee_zmw: 0,
    total_zmw: subtotal,
    order_status: "awaiting_payment",
    payment_status: "unpaid",
  }).select("id,order_number,total_zmw,order_status,payment_status").single();

  if (orderError || !order) {
    console.error("Purchii order insert failed", orderError?.message);
    return json({ error: "We could not create your order. Please try again." }, 500);
  }

  const { error: itemError } = await supabase.from("store_order_items").insert(snapshots.map((item) => ({ ...item, order_id: order.id })));
  if (itemError) {
    await supabase.from("store_orders").delete().eq("id", order.id);
    console.error("Purchii order item insert failed", itemError.message);
    return json({ error: "We could not complete your order. Please try again." }, 500);
  }

  await supabase.from("store_order_events").insert({
    order_id: order.id,
    event_type: "order_created",
    new_status: "awaiting_payment",
    note: "Order received through WhatsApp checkout. Awaiting manual payment verification.",
  });


  return json({
    ok: true,
    order,
    items: snapshots,
    notification_results: [],
    payment_note: "Order is awaiting payment. Fulfilment must wait until the Purchii owner manually verifies the received funds.",
  }, 201);
});
