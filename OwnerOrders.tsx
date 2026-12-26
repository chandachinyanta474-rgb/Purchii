import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ClipboardList, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from './supabase';

type OrderItem = { id: string; product_name: string; product_slug: string; image_url: string | null; unit_price_zmw: number; quantity: number; line_total_zmw: number };
type Order = {
  id: string; order_number: string; customer_name: string; customer_email: string; customer_phone: string;
  delivery_address: string; delivery_city: string; delivery_notes: string; subtotal_zmw: number;
  delivery_fee_zmw: number; total_zmw: number; order_status: string; payment_status: string;
  payment_provider: string | null; payment_reference: string | null; paid_at: string | null;
  internal_notes: string; created_at: string; store_order_items: OrderItem[];
};
const money = (value: number) => 'K ' + Number(value).toLocaleString('en-ZM', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const steps = ['paid', 'processing', 'supplier_order_placed', 'ready_for_dispatch', 'dispatched', 'delivered'];
const labels: Record<string, string> = {
  awaiting_payment: 'Awaiting payment', paid: 'Paid', processing: 'Processing',
  supplier_order_placed: 'Supplier order placed', ready_for_dispatch: 'Ready for dispatch',
  dispatched: 'Dispatched', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded',
};

export default function OwnerOrders() {
  const [userId, setUserId] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');\n  const [paymentReference, setPaymentReference] = useState('');

  const loadOrders = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase.from('store_orders')
      .select('*, store_order_items(*)')
      .order('created_at', { ascending: false }).limit(100);
    if (error) setMessage('Could not load orders: ' + error.message);
    else setOrders((data ?? []) as Order[]);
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
      setAuthorized(allowed);
      setChecking(false);
      if (allowed) await loadOrders();
    }
    void check();
    return () => { alive = false; };
  }, [userId, loadOrders]);

  const selected = useMemo(() => orders.find((order) => order.id === selectedId) ?? null, [orders, selectedId]);
  const selectedStep = selected ? steps.indexOf(selected.order_status) : -1;
  const nextStatus = selectedStep >= 0 ? steps[selectedStep + 1] : undefined;
  const filtered = useMemo(() => filter === 'all' ? orders : orders.filter((order) => order.order_status === filter), [orders, filter]);

  async function saveInternalNote(order: Order) {
    if (!supabase) return;
    setBusyId(order.id); setMessage('');
    const { error } = await supabase.from('store_orders').update({ internal_notes: note.trim(), updated_at: new Date().toISOString() }).eq('id', order.id);
    if (error) setMessage('Internal note was not saved: ' + error.message);
    else {
      await supabase.from('store_order_events').insert({
        order_id: order.id, event_type: 'internal_note_updated', old_status: order.order_status,
        new_status: order.order_status, note: note.trim(), actor_user_id: userId,
      });
      setMessage('Private operations note saved.');
      await loadOrders();
    }
    setBusyId(null);
  }

  async function confirmManualPayment(order: Order) {
    if (!supabase || order.payment_status === 'paid') return;
    const confirmed = window.confirm('Have you personally checked your mobile money or bank account and confirmed the full amount has arrived? Only continue if the funds are received.');
    if (!confirmed) return;
    setBusyId(order.id); setMessage('');
    const { error } = await supabase.rpc('confirm_purchii_manual_payment', {
      p_order_id: order.id,
      p_reference: paymentReference.trim() || null,
    });
    if (error) setMessage('Payment was not confirmed: ' + error.message);
    else { setMessage('Payment verified and recorded for ' + order.order_number + '.'); setPaymentReference(''); await loadOrders(); }
    setBusyId(null);
  }

  async function advance(order: Order) {
    if (!supabase || order.payment_status !== 'paid') return;
    const index = steps.indexOf(order.order_status);
    const next = steps[index + 1];
    if (!next) return;
    setBusyId(order.id); setMessage('');
    const { error } = await supabase.from('store_orders').update({ order_status: next, updated_at: new Date().toISOString() }).eq('id', order.id);
    if (error) { setMessage('Status was not changed: ' + error.message); setBusyId(null); return; }
    const { error: eventError } = await supabase.from('store_order_events').insert({
      order_id: order.id, event_type: 'fulfilment_status_changed', old_status: order.order_status,
      new_status: next, note: note.trim(), actor_user_id: userId,
    });
    setNote('');
    if (eventError) setMessage('Order status updated, but the activity log could not be saved. Please report this before continuing.');
    else setMessage(`${order.order_number} updated to ${labels[next]}.`);
    await loadOrders();
    setBusyId(null);
  }

  if (checking) return <div className="orders-page"><div className="orders-card">Checking secure store access…</div></div>;
  if (!userId) return <div className="orders-page"><div className="orders-card"><Link to="/owner" className="orders-back"><ArrowLeft size={16} /> Owner sign in</Link><h1>Private order management</h1><p>Sign in with your Purchii owner account to view orders.</p></div></div>;
  if (!authorized) return <div className="orders-page"><div className="orders-card"><Link to="/" className="orders-back"><ArrowLeft size={16} /> Back to Purchii</Link><h1>Access restricted</h1><p>This account is not on the Purchii owner access list.</p></div></div>;
  if (!supabase) return null;

  return <div className="orders-page">
    <header className="orders-top"><Link to="/" className="orders-brand">purchii<span>.</span></Link><nav><Link to="/owner">Products & suppliers</Link><Link to="/owner/supplier-orders">Supplier POs</Link><button onClick={() => void loadOrders()}><RefreshCw size={15} /> Refresh</button><button onClick={() => void supabase?.auth.signOut()}>Sign out</button></nav></header>
    <main className="orders-main">
      <div className="orders-heading"><div><span className="eyebrow">PURCHII / OPERATIONS</span><h1>Orders & fulfilment</h1><p>Track customer orders separately from supplier purchasing and private costs.</p></div><div className="orders-count"><ClipboardList /> {orders.length} orders</div></div>
      {message && <div className="orders-message" role="status">{message}<button onClick={() => setMessage('')}>Dismiss</button></div>}
      <div className="orders-summary">
        <div><span>Awaiting payment</span><b>{orders.filter((o) => o.payment_status !== 'paid' && o.order_status !== 'cancelled').length}</b></div>
        <div><span>Paid & processing</span><b>{orders.filter((o) => o.payment_status === 'paid' && !['delivered','cancelled','refunded'].includes(o.order_status)).length}</b></div>
        <div><span>Delivered</span><b>{orders.filter((o) => o.order_status === 'delivered').length}</b></div>
      </div>
      <div className="orders-layout">
        <section className="orders-list">
          <div className="orders-list-head"><h2>Recent orders</h2><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option>{Object.entries(labels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div>
          {filtered.length ? filtered.map((order) => <button key={order.id} className={selectedId === order.id ? 'order-row selected' : 'order-row'} onClick={() => { setSelectedId(order.id); setNote(order.internal_notes || ''); }}>
            <span><b>{order.order_number}</b><small>{order.customer_name} · {new Date(order.created_at).toLocaleString('en-ZM')}</small></span>
            <span className="order-row-right"><b>{money(order.total_zmw)}</b><small className={'status-pill status-' + order.order_status}>{labels[order.order_status] ?? order.order_status}</small></span>
          </button>) : <div className="orders-empty"><ClipboardList /><h3>No orders yet</h3><p>Customer orders will appear here after checkout is connected.</p></div>}
        </section>
        <section className="order-detail">
          {selected ? <>
            <div className="order-detail-head"><div><span className="eyebrow">ORDER DETAILS</span><h2>{selected.order_number}</h2></div><span className={'status-pill status-' + selected.order_status}>{labels[selected.order_status] ?? selected.order_status}</span></div>
            <div className="payment-guard"><ShieldCheck size={18} /><span><b>Payment: {selected.payment_status.toUpperCase()}</b><small>{selected.payment_status === 'paid' ? 'Payment is marked verified by the payment system.' : 'Do not place a supplier order until you have personally verified the funds.'}</small></span></div>
            <h3>Items ordered</h3>
            {selected.store_order_items?.map((item) => <div className="order-item" key={item.id}>{item.image_url ? <img src={item.image_url} alt="" /> : <div className="order-item-placeholder">P.</div>}<span><b>{item.product_name}</b><small>{item.quantity} × {money(item.unit_price_zmw)}</small></span><strong>{money(item.line_total_zmw)}</strong></div>)}
            <div className="order-totals"><span>Subtotal</span><b>{money(selected.subtotal_zmw)}</b><span>Delivery</span><b>{money(selected.delivery_fee_zmw)}</b><span>Total</span><b>{money(selected.total_zmw)}</b></div>
            {selected.payment_status !== 'paid' && selected.order_status === 'awaiting_payment' && <div className="manual-payment-box"><b>Manual payment verification</b><p>Check your mobile money or bank account first. Never mark an order paid from a screenshot alone.</p><label>Payment reference (optional)<input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="Transaction reference" /></label><button className="order-advance" disabled={busyId === selected.id} onClick={() => void confirmManualPayment(selected)}>{busyId === selected.id ? 'Saving…' : 'Confirm funds received'}</button></div>}<h3>Customer & delivery</h3>
            <div className="customer-details"><b>{selected.customer_name}</b><span>{selected.customer_email}</span><span>{selected.customer_phone}</span><span>{selected.delivery_address}{selected.delivery_city ? ', ' + selected.delivery_city : ''}</span>{selected.delivery_notes && <small>Note: {selected.delivery_notes}</small>}</div>
            <label className="order-note-label">Internal note<textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Private operations note…" rows={3} /></label>
            <button className="order-advance order-note-save" disabled={busyId === selected.id} onClick={() => void saveInternalNote(selected)}>Save private note</button>
            {selected.payment_status === 'paid' && nextStatus
              ? <button className="order-advance" disabled={busyId === selected.id} onClick={() => void advance(selected)}>{busyId === selected.id ? 'Updating…' : 'Advance to ' + (labels[nextStatus] ?? nextStatus)}</button>
              : <div className="order-hold">{selected.payment_status !== 'paid' ? 'Fulfilment actions unlock after verified payment.' : 'This order has reached its final fulfilment stage.'}</div>}
          </> : <div className="orders-empty"><ClipboardList /><h3>Select an order</h3><p>Choose an order to see its items, customer details and fulfilment controls.</p></div>}
        </section>
      </div>
    </main>
  </div>;
}
