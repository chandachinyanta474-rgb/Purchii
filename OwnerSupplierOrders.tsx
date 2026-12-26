import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ClipboardList, PackageCheck, Plus, RefreshCw, Truck } from 'lucide-react';
import { supabase } from './supabase';

type OrderItem = { id: string; product_id: string | null; product_name: string; product_slug: string; quantity: number };
type CustomerOrder = { id: string; order_number: string; order_status: string; payment_status: string; created_at: string; store_order_items: OrderItem[] };
type Supplier = { id: string; name: string };
type SupplierPO = {
  id: string; purchase_order_number: string; customer_order_id: string; supplier_id: string;
  supplier_reference: string | null; status: string; subtotal_cost_zmw: number; shipping_cost_zmw: number;
  other_cost_zmw: number; total_cost_zmw: number; supplier_notes: string; created_at: string;
  store_suppliers: { name: string } | null;
  store_supplier_order_items: { id: string; product_name: string; quantity: number; unit_cost_zmw: number; line_total_zmw: number }[];
};
const money = (value: number) => 'K ' + Number(value).toLocaleString('en-ZM', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const poLabels: Record<string, string> = { draft: 'Draft', placed: 'Placed with supplier', confirmed: 'Supplier confirmed', shipped: 'Supplier dispatched', received: 'Received', cancelled: 'Cancelled' };
const poNext: Record<string, string> = { draft: 'placed', placed: 'confirmed', confirmed: 'shipped', shipped: 'received' };

export default function OwnerSupplierOrders() {
  const [userId, setUserId] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<SupplierPO[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [unitCosts, setUnitCosts] = useState<Record<string, string>>({});
  const [shippingCost, setShippingCost] = useState('0');
  const [otherCost, setOtherCost] = useState('0');
  const [supplierNotes, setSupplierNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyPo, setBusyPo] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const loadData = useCallback(async () => {
    if (!supabase || !userId) return;
    const [ordersResult, suppliersResult, poResult] = await Promise.all([
      supabase.from('store_orders').select('id,order_number,order_status,payment_status,created_at,store_order_items(*)')
        .eq('payment_status', 'paid').in('order_status', ['paid','processing']).order('created_at', { ascending: false }).limit(100),
      supabase.from('store_suppliers').select('id,name').order('name'),
      supabase.from('store_supplier_orders').select('*,store_suppliers(name),store_supplier_order_items(*)')
        .order('created_at', { ascending: false }).limit(100),
    ]);
    if (ordersResult.error) setMessage('Could not load paid customer orders: ' + ordersResult.error.message);
    else setCustomerOrders((ordersResult.data ?? []) as CustomerOrder[]);
    if (suppliersResult.error) setMessage('Could not load suppliers: ' + suppliersResult.error.message);
    else setSuppliers((suppliersResult.data ?? []) as Supplier[]);
    if (poResult.error) setMessage('Could not load supplier purchase orders: ' + poResult.error.message);
    else setPurchaseOrders((poResult.data ?? []) as SupplierPO[]);
  }, [userId]);

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    async function check() {
      if (!supabase || !userId) { setAuthorized(false); setChecking(false); return; }
      setChecking(true);
      const { data, error } = await supabase.from('store_admins').select('user_id').eq('user_id', userId).maybeSingle();
      if (!alive) return;
      const allowed = Boolean(data && !error);
      setAuthorized(allowed); setChecking(false);
      if (allowed) await loadData();
    }
    void check();
    return () => { alive = false; };
  }, [userId, loadData]);

  const selectedOrder = useMemo(() => customerOrders.find((order) => order.id === selectedOrderId) ?? null, [customerOrders, selectedOrderId]);

  useEffect(() => {
    if (!selectedOrder) { setSelectedItemIds([]); return; }
    setSelectedItemIds(selectedOrder.store_order_items.map((item) => item.id));
    setUnitCosts({});
  }, [selectedOrderId, selectedOrder]);

  useEffect(() => {
    let alive = true;
    async function loadKnownCosts() {
      if (!supabase || !supplierId || !selectedOrder) return;
      const productIds = selectedOrder.store_order_items.map((item) => item.product_id).filter((id): id is string => Boolean(id));
      if (!productIds.length) return;
      const { data } = await supabase.from('store_product_costs').select('product_id,supplier_id,unit_cost_zmw')
        .in('product_id', productIds).eq('supplier_id', supplierId);
      if (!alive) return;
      const values: Record<string, string> = {};
      (data ?? []).forEach((row) => { values[row.product_id] = row.unit_cost_zmw == null ? '' : String(row.unit_cost_zmw); });
      setUnitCosts(values);
    }
    void loadKnownCosts();
    return () => { alive = false; };
  }, [supplierId, selectedOrder]);

  const chosenItems = selectedOrder?.store_order_items.filter((item) => selectedItemIds.includes(item.id)) ?? [];
  const estimatedSubtotal = chosenItems.reduce((sum, item) => sum + (Number(unitCosts[item.id] || 0) * item.quantity), 0);
  const estimatedTotal = estimatedSubtotal + Number(shippingCost || 0) + Number(otherCost || 0);

  async function createPurchaseOrder(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !selectedOrder || !supplierId) return;
    if (selectedOrder.payment_status !== 'paid' || selectedOrder.order_status !== 'processing') {
      setMessage('Only verified-paid customer orders in Processing can be sent to suppliers.'); return;
    }
    if (!chosenItems.length) { setMessage('Select at least one customer-order item.'); return; }
    if (chosenItems.some((item) => !Number.isFinite(Number(unitCosts[item.id])) || Number(unitCosts[item.id]) <= 0)) {
      setMessage('Enter a confirmed supplier unit cost for every selected item.'); return;
    }
    if (Number(shippingCost) < 0 || Number(otherCost) < 0) { setMessage('Costs cannot be negative.'); return; }
    setBusy(true); setMessage('');
    const poNumber = 'SPO-' + new Date().toISOString().slice(0,10).replaceAll('-','') + '-' + crypto.randomUUID().slice(0,6).toUpperCase();
    const { data: po, error: poError } = await supabase.from('store_supplier_orders').insert({
      customer_order_id: selectedOrder.id, supplier_id: supplierId, purchase_order_number: poNumber,
      shipping_cost_zmw: Number(shippingCost || 0), other_cost_zmw: Number(otherCost || 0), supplier_notes: supplierNotes.trim(),
    }).select('id').single();
    if (poError || !po) { setMessage('Supplier purchase order was not created: ' + (poError?.message ?? 'Unknown error')); setBusy(false); return; }
    const itemRows = chosenItems.map((item) => ({
      supplier_order_id: po.id, product_id: item.product_id, product_name: item.product_name,
      product_slug: item.product_slug, quantity: item.quantity, unit_cost_zmw: Number(unitCosts[item.id]),
    }));
    const { error: itemsError } = await supabase.from('store_supplier_order_items').insert(itemRows);
    if (itemsError) {
      await supabase.from('store_supplier_orders').delete().eq('id', po.id);
      setMessage('Supplier PO was rolled back because its item lines could not be saved: ' + itemsError.message);
      setBusy(false); return;
    }
    await supabase.from('store_supplier_order_events').insert({
      supplier_order_id: po.id, event_type: 'supplier_po_created', new_status: 'draft',
      note: 'Draft supplier purchase order created from customer order ' + selectedOrder.order_number,
      actor_user_id: userId,
    });
    setMessage('Draft ' + poNumber + ' created. Review the supplier and costs, then mark it placed only after sending it to the supplier.');
    setSupplierNotes(''); setShippingCost('0'); setOtherCost('0');
    await loadData(); setBusy(false);
  }

  async function advancePO(po: SupplierPO) {
    if (!supabase) return;
    const next = poNext[po.status];
    if (!next) return;
    setBusyPo(po.id); setMessage('');
    const { error } = await supabase.from('store_supplier_orders').update({ status: next, updated_at: new Date().toISOString() }).eq('id', po.id);
    if (error) { setMessage('Supplier PO was not updated: ' + error.message); setBusyPo(null); return; }
    const { error: eventError } = await supabase.from('store_supplier_order_events').insert({
      supplier_order_id: po.id, event_type: 'supplier_po_status_changed', old_status: po.status,
      new_status: next, note: '', actor_user_id: userId,
    });
    if (eventError) setMessage('PO status updated, but its activity history could not be recorded.');
    else setMessage(po.purchase_order_number + ' updated to ' + poLabels[next] + '.');
    await loadData(); setBusyPo(null);
  }

  if (checking) return <div className="orders-page"><div className="orders-card">Checking secure store access…</div></div>;
  if (!userId) return <div className="orders-page"><div className="orders-card"><Link to="/owner" className="orders-back"><ArrowLeft size={16} /> Owner sign in</Link><h1>Supplier purchasing</h1><p>Sign in with your Purchii owner account to manage supplier purchase orders.</p></div></div>;
  if (!authorized) return <div className="orders-page"><div className="orders-card"><Link to="/" className="orders-back"><ArrowLeft size={16} /> Back to Purchii</Link><h1>Access restricted</h1><p>This account is not on the Purchii owner access list.</p></div></div>;
  if (!supabase) return null;

  return <div className="orders-page">
    <header className="orders-top"><Link to="/" className="orders-brand">purchii<span>.</span></Link><nav><Link to="/owner">Products & suppliers</Link><Link to="/owner/orders">Customer orders</Link><button onClick={() => void loadData()}><RefreshCw size={15} /> Refresh</button><button onClick={() => void supabase?.auth.signOut()}>Sign out</button></nav></header>
    <main className="orders-main">
      <div className="orders-heading"><div><span className="eyebrow">PURCHII / PROCUREMENT</span><h1>Supplier purchase orders</h1><p>Supplier purchasing is tracked separately from customer orders and customer payments.</p></div><div className="orders-count"><PackageCheck /> {purchaseOrders.length} supplier POs</div></div>
      {message && <div className="orders-message" role="status">{message}<button onClick={() => setMessage('')}>Dismiss</button></div>}
      <div className="orders-layout supplier-po-layout">
        <form className="order-detail supplier-po-form" onSubmit={createPurchaseOrder}>
          <span className="eyebrow">NEW SUPPLIER PURCHASE ORDER</span><h2>Create a supplier PO</h2>
          <p className="supplier-po-help">Only verified-paid customer orders in Processing are available. Each supplier PO gets its own reference and cost record.</p>
          <label className="order-note-label">Customer order
            <select value={selectedOrderId} onChange={(e) => setSelectedOrderId(e.target.value)} required>
              <option value="">Choose a paid customer order</option>
              {customerOrders.map((order) => <option key={order.id} value={order.id}>{order.order_number} · {order.order_status}</option>)}
            </select>
          </label>
          <label className="order-note-label">Supplier
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
              <option value="">Choose supplier</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
            </select>
          </label>
          {selectedOrder && <>
            <h3>Allocate products to this supplier</h3>
            {selectedOrder.store_order_items.map((item) => <div className="supplier-po-item" key={item.id}>
              <label className="supplier-po-check"><input type="checkbox" checked={selectedItemIds.includes(item.id)} onChange={(e) => setSelectedItemIds((current) => e.target.checked ? [...current,item.id] : current.filter((id) => id !== item.id))} /><span><b>{item.product_name}</b><small>Customer quantity: {item.quantity}</small></span></label>
              {selectedItemIds.includes(item.id) && <label className="supplier-po-cost">Supplier unit cost (ZMW)<input type="number" min="0.01" step="0.01" value={unitCosts[item.id] ?? ''} onChange={(e) => setUnitCosts((current) => ({...current,[item.id]:e.target.value}))} required /></label>}
            </div>)}
            <div className="supplier-po-cost-grid">
              <label>Supplier shipping (ZMW)<input type="number" min="0" step="0.01" value={shippingCost} onChange={(e) => setShippingCost(e.target.value)} /></label>
              <label>Other supplier costs (ZMW)<input type="number" min="0" step="0.01" value={otherCost} onChange={(e) => setOtherCost(e.target.value)} /></label>
            </div>
            <label className="order-note-label">Private supplier note<textarea rows={3} value={supplierNotes} onChange={(e) => setSupplierNotes(e.target.value)} placeholder="Supplier quote, reference or purchasing instructions…" /></label>
            <div className="supplier-po-estimate"><span>Estimated supplier total</span><b>{money(estimatedTotal)}</b></div>
            <button className="order-advance" type="submit" disabled={busy || !supplierId || !chosenItems.length}>{busy ? 'Creating PO…' : 'Create draft supplier PO'}</button>
          </>}
          {!suppliers.length && <div className="order-hold">Add your suppliers first in <Link to="/owner">Products & suppliers</Link>.</div>}
          {!customerOrders.length && <div className="order-hold">No eligible orders yet. A customer order must be paid and moved to Processing before supplier purchasing can begin.</div>}
        </form>
        <section className="orders-list">
          <div className="orders-list-head"><h2>Supplier POs</h2><span>{purchaseOrders.length} total</span></div>
          {purchaseOrders.length ? purchaseOrders.map((po) => <article className="supplier-po-card" key={po.id}>
            <div className="supplier-po-card-head"><div><b>{po.purchase_order_number}</b><small>Customer: {customerOrders.find((o) => o.id === po.customer_order_id)?.order_number ?? 'Order record'}</small></div><span className={'status-pill status-' + po.status}>{poLabels[po.status] ?? po.status}</span></div>
            <div className="supplier-po-meta"><span>Supplier: <b>{po.store_suppliers?.name ?? 'Supplier'}</b></span><strong>{money(po.total_cost_zmw)}</strong></div>
            {po.store_supplier_order_items?.map((item) => <div className="supplier-po-line" key={item.id}><span>{item.product_name} × {item.quantity}</span><b>{money(item.line_total_zmw)}</b></div>)}
            {po.supplier_notes && <p className="supplier-po-note">{po.supplier_notes}</p>}
            {poNext[po.status] && <button className="order-advance" disabled={busyPo === po.id} onClick={() => void advancePO(po)}>{busyPo === po.id ? 'Updating…' : 'Mark ' + poLabels[poNext[po.status]].toLowerCase()}</button>}
          </article>) : <div className="orders-empty"><Truck /><h3>No supplier POs yet</h3><p>After payment is verified and an order is in Processing, create a separate supplier PO here.</p></div>}
        </section>
      </div>
    </main>
  </div>;
}
