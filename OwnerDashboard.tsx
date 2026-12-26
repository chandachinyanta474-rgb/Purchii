import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ImagePlus, LogOut, Package, Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from './supabase';

type Product = { id: string; name: string; slug: string; category: string; short_description: string; description: string; price_zmw: number; compare_at_price_zmw: number | null; image_url: string | null; gallery_urls: string[]; featured: boolean; is_active: boolean; fulfilment_type: string; availability_note: string | null; };
type Supplier = { id: string; name: string; contact_name: string | null; email: string | null; phone: string | null; website: string | null; notes: string | null; };
type Draft = { id: string; name: string; category: string; short_description: string; description: string; price: string; comparePrice: string; image_url: string; featured: boolean; is_active: boolean; fulfilment_type: string; availability_note: string; supplier_id: string; unit_cost: string; shipping_cost: string; other_cost: string; };
const blank: Draft = { id: '', name: '', category: 'Phones', short_description: '', description: '', price: '', comparePrice: '', image_url: '', featured: false, is_active: false, fulfilment_type: 'supplier_sourced', availability_note: '', supplier_id: '', unit_cost: '', shipping_cost: '', other_cost: '' };
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default function OwnerDashboard() {
  const [configured] = useState(Boolean(supabase));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [supplierName, setSupplierName] = useState('');
  const [showSupplierForm, setShowSupplierForm] = useState(false);

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    void supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ? { id: data.session.user.id, email: data.session.user.email } : null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ? { id: session.user.id, email: session.user.email } : null));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    async function verify() {
      if (!supabase || !user) { setAuthorized(false); setChecking(false); return; }
      setChecking(true);
      let { data, error } = await supabase.from('store_admins').select('user_id').eq('user_id', user.id).maybeSingle();
      if (!data && !error && user.email?.toLowerCase() === 'ambrosechanda474@gmail.com') {
        await supabase.rpc('bootstrap_purchii_owner');
        const refreshed = await supabase.from('store_admins').select('user_id').eq('user_id', user.id).maybeSingle();
        data = refreshed.data;
        error = refreshed.error;
      }
      if (!alive) return;
      setAuthorized(Boolean(data && !error));
      setChecking(false);
      if (data && !error) void loadData();
    }
    void verify();
    return () => { alive = false; };
  }, [user]);

  async function loadData() {
    if (!supabase) return;
    const [p, s] = await Promise.all([
      supabase.from('store_products').select('*').order('created_at', { ascending: false }),
      supabase.from('store_suppliers').select('*').order('name'),
    ]);
    if (p.error) setMessage(p.error.message); else setProducts((p.data || []) as Product[]);
    if (!s.error) setSuppliers((s.data || []) as Supplier[]);
  }

  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMessage(error.message);
  }

  async function createOwnerAccount(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (email.trim().toLowerCase() !== 'ambrosechanda474@gmail.com') {
      setMessage('This private setup link is reserved for the designated Purchii owner email.');
      return;
    }
    if (password.length < 10) {
      setMessage('Use a password with at least 10 characters.');
      return;
    }
    setBusy(true); setMessage('');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { emailRedirectTo: window.location.origin + '/owner' },
    });
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    if (data.session) {
      setMessage('Account created. Your owner access is being verified…');
      setUser({ id: data.session.user.id, email: data.session.user.email });
    } else {
      setMessage('Account created. Check your email and confirm the address, then return here to sign in.');
      setCreatingAccount(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthorized(false); setProducts([]); setDraft(blank);
  }

  async function editProduct(product: Product) {
    if (!supabase) return;
    const { data: cost } = await supabase.from('store_product_costs').select('*').eq('product_id', product.id).maybeSingle();
    setDraft({
      id: product.id, name: product.name, category: product.category, short_description: product.short_description || '',
      description: product.description || '', price: String(product.price_zmw), comparePrice: product.compare_at_price_zmw ? String(product.compare_at_price_zmw) : '',
      image_url: product.image_url || '', featured: product.featured, is_active: product.is_active, fulfilment_type: product.fulfilment_type,
      availability_note: product.availability_note || '', supplier_id: cost?.supplier_id || '',
      unit_cost: cost?.unit_cost_zmw == null ? '' : String(cost.unit_cost_zmw),
      shipping_cost: cost?.shipping_cost_zmw == null ? '' : String(cost.shipping_cost_zmw),
      other_cost: cost?.other_cost_zmw == null ? '' : String(cost.other_cost_zmw),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function uploadImage(file?: File) {
    if (!supabase || !file) return;
    setBusy(true); setMessage('');
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, '-');
    const path = Date.now() + '-' + safeName;
    const { error } = await supabase.storage.from('purchii-products').upload(path, file, { upsert: false });
    if (error) setMessage(error.message);
    else {
      const { data } = supabase.storage.from('purchii-products').getPublicUrl(path);
      setDraft((current) => ({ ...current, image_url: data.publicUrl }));
    }
    setBusy(false);
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (!draft.name.trim() || !draft.price || Number(draft.price) <= 0) { setMessage('Add a product name and a valid selling price.'); return; }
    setBusy(true); setMessage('');
    const payload = {
      name: draft.name.trim(), slug: slugify(draft.name), category: draft.category,
      short_description: draft.short_description, description: draft.description,
      price_zmw: Number(draft.price), compare_at_price_zmw: draft.comparePrice ? Number(draft.comparePrice) : null,
      image_url: draft.image_url || null, featured: draft.featured, is_active: draft.is_active,
      fulfilment_type: draft.fulfilment_type, availability_note: draft.availability_note || null,
    };
    const result = draft.id
      ? await supabase.from('store_products').update(payload).eq('id', draft.id).select().single()
      : await supabase.from('store_products').insert(payload).select().single();
    if (result.error || !result.data) { setMessage(result.error?.message || 'Could not save product.'); setBusy(false); return; }
    const productId = result.data.id as string;
    if (draft.supplier_id) {
      const { error } = await supabase.from('store_product_costs').upsert({
        product_id: productId, supplier_id: draft.supplier_id,
        unit_cost_zmw: draft.unit_cost ? Number(draft.unit_cost) : null,
        shipping_cost_zmw: draft.shipping_cost ? Number(draft.shipping_cost) : 0,
        other_cost_zmw: draft.other_cost ? Number(draft.other_cost) : 0,
      });
      if (error) setMessage('Product saved, but private cost details need attention: ' + error.message);
    }
    await loadData();
    setDraft(blank); setBusy(false);
    if (!message) setMessage('Product saved successfully.');
  }

  async function deleteProduct(id: string) {
    if (!supabase || !window.confirm('Delete this product from Purchii?')) return;
    setBusy(true);
    const { error } = await supabase.from('store_products').delete().eq('id', id);
    if (error) setMessage(error.message); else { setMessage('Product deleted.'); await loadData(); if (draft.id === id) setDraft(blank); }
    setBusy(false);
  }

  async function addSupplier(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !supplierName.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('store_suppliers').insert({ name: supplierName.trim() });
    if (error) setMessage(error.message); else { setSupplierName(''); setShowSupplierForm(false); await loadData(); setMessage('Supplier added.'); }
    setBusy(false);
  }

  if (!configured) return <div className="owner-page"><div className="owner-card"><Link to="/" className="back-link"><ArrowLeft size={16} /> Back to Purchii</Link><span className="eyebrow">PURCHII / STORE SETUP</span><h1>Owner access</h1><p>The storefront design is ready, but the Purchii Supabase project is currently paused. Once it is restored and the Vercel environment variables are added, this private dashboard will let you manage products, prices, images and supplier costs.</p><div className="setup-note">Required settings: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.</div></div></div>;
  if (checking) return <div className="owner-page"><div className="owner-card">Checking store access…</div></div>;
  if (!user) return <div className="owner-page"><form className="owner-card" onSubmit={creatingAccount ? createOwnerAccount : signIn}><Link to="/" className="back-link"><ArrowLeft size={16} /> Back to Purchii</Link><span className="eyebrow">PRIVATE STORE ACCESS</span><h1>{creatingAccount ? 'Set up your owner account.' : 'Welcome back.'}</h1><p>{creatingAccount ? 'Create the first Purchii owner login using the designated email. Email verification is required before owner privileges are granted.' : 'Sign in to manage your Purchii catalogue. Store owner accounts are private; there is no public seller registration.'}</p><label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={creatingAccount ? 10 : 1} autoComplete={creatingAccount ? 'new-password' : 'current-password'} /></label><button className="button button-dark" disabled={busy}>{busy ? 'Please wait…' : creatingAccount ? 'Create owner account' : 'Sign in'} <ArrowLeft size={16} /></button><button type="button" className="text-link owner-mode-toggle" onClick={() => { setCreatingAccount(!creatingAccount); setMessage(''); }}>{creatingAccount ? 'Already have an account? Sign in' : 'First-time owner? Create your account'}</button>{message && <small className="form-message">{message}</small>}</form></div>;
  if (!authorized) return <div className="owner-page"><div className="owner-card"><Link to="/" className="back-link"><ArrowLeft size={16} /> Back to Purchii</Link><span className="eyebrow">ACCESS RESTRICTED</span><h1>This account is not a store admin.</h1><p>Your account is signed in, but it has not been added to the Purchii owner access list. Ask the project administrator to provision your account in the store_admins table.</p><button className="button button-dark" onClick={signOut}>Sign out <LogOut size={16} /></button></div></div>;

  return <div className="admin-shell">
    <header className="admin-header"><Link to="/" className="brand">purchii<span>.</span></Link><div><span>STORE MANAGEMENT</span><b>{user.email}</b></div><Link to="/owner/orders" className="text-link">Customer orders</Link><Link to="/owner/supplier-orders" className="text-link">Supplier POs</Link><button className="icon-button" onClick={signOut}><LogOut size={17} /> Sign out</button></header>
    <main className="admin-main">
      <div className="admin-welcome"><div><span className="eyebrow">YOUR PRIVATE CONTROL ROOM</span><h1>Manage your store.</h1><p>Products, prices and supplier costs — all in one place.</p></div><span className="admin-count"><Package /> {products.length} products</span></div>
      {message && <div className="admin-message">{message}<button onClick={() => setMessage('')}><X size={14} /></button></div>}
      <div className="admin-layout">
        <form className="admin-form" onSubmit={saveProduct}>
          <div className="admin-form-heading"><div><span className="eyebrow">{draft.id ? 'UPDATE LISTING' : 'NEW LISTING'}</span><h2>{draft.id ? 'Edit product' : 'Add a product'}</h2></div><button type="button" className="icon-button" onClick={() => setDraft(blank)} aria-label="Clear form"><Plus /></button></div>
          <label>Product name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required placeholder="e.g. Wireless headphones" /></label>
          <div className="admin-two"><label>Category<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>{['Phones', 'Computing', 'Audio', 'Smart gadgets', 'Accessories', 'Home electronics'].map((v) => <option key={v}>{v}</option>)}</select></label><label>Fulfilment<select value={draft.fulfilment_type} onChange={(e) => setDraft({ ...draft, fulfilment_type: e.target.value })}><option value="supplier_sourced">Supplier-sourced (after customer payment)</option><option value="local_stock">Locally stocked</option></select></label></div>
          <label>Short description<input value={draft.short_description} onChange={(e) => setDraft({ ...draft, short_description: e.target.value })} placeholder="A concise product highlight" /></label>
          <label>Full description<textarea rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Features, specifications and what's included" /></label>
          <div className="admin-two"><label>Selling price (ZMW)<input type="number" min="0.01" step="0.01" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} required /></label><label>Compare-at price (optional)<input type="number" min="0" step="0.01" value={draft.comparePrice} onChange={(e) => setDraft({ ...draft, comparePrice: e.target.value })} /></label></div>
          <label>Product image<input type="url" value={draft.image_url} onChange={(e) => setDraft({ ...draft, image_url: e.target.value })} placeholder="Paste an image URL or upload below" /></label>
          <label className="upload-control"><ImagePlus size={17} /> Upload product image<input type="file" accept="image/*" onChange={(e) => void uploadImage(e.target.files?.[0])} /></label>
          {draft.image_url && <img className="admin-preview" src={draft.image_url} alt="Product preview" />}
          <div className="private-costs"><span className="eyebrow">PRIVATE — NEVER SHOWN TO CUSTOMERS</span><h3>Supplier & costs</h3>
            <label>Supplier<select value={draft.supplier_id} onChange={(e) => setDraft({ ...draft, supplier_id: e.target.value })}><option value="">Choose a supplier</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
            <div className="admin-two"><label>Supplier cost (ZMW)<input type="number" min="0" step="0.01" value={draft.unit_cost} onChange={(e) => setDraft({ ...draft, unit_cost: e.target.value })} /></label><label>Shipping cost (ZMW)<input type="number" min="0" step="0.01" value={draft.shipping_cost} onChange={(e) => setDraft({ ...draft, shipping_cost: e.target.value })} /></label></div>
            <label>Other costs (ZMW)<input type="number" min="0" step="0.01" value={draft.other_cost} onChange={(e) => setDraft({ ...draft, other_cost: e.target.value })} /></label>
            {draft.price && draft.unit_cost && <div className="margin-preview">Estimated gross margin <b>{(Number(draft.price) - Number(draft.unit_cost) - Number(draft.shipping_cost || 0) - Number(draft.other_cost || 0)).toLocaleString('en-ZM', { style: 'currency', currency: 'ZMW' })}</b></div>}
            <button type="button" className="text-link" onClick={() => setShowSupplierForm(!showSupplierForm)}><Plus size={14} /> Add a supplier</button>
            {showSupplierForm && <div className="supplier-add"><input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} placeholder="Supplier or wholesaler name" /><button type="button" onClick={(e) => void addSupplier(e as unknown as FormEvent)}>Save supplier</button></div>}
          </div>
          <label className="check-row"><input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} /> Feature this product on the homepage</label>
          <label className="check-row"><input type="checkbox" checked={draft.is_active} onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })} /> Publish product on the storefront</label>
          <label>Availability note<input value={draft.availability_note} onChange={(e) => setDraft({ ...draft, availability_note: e.target.value })} placeholder="e.g. Usually dispatched in 5–8 business days" /></label>
          <button className="button button-dark admin-save" disabled={busy}><Save size={16} /> {busy ? 'Saving…' : draft.id ? 'Save changes' : 'Save product'}</button>
        </form>
        <section className="admin-products"><div className="admin-form-heading"><div><span className="eyebrow">YOUR CATALOGUE</span><h2>Products</h2></div><span>{products.length} total</span></div>
          {products.length ? products.map((p) => <article className="admin-product" key={p.id}>{p.image_url ? <img src={p.image_url} alt="" /> : <div className="admin-image-empty">P.</div>}<div className="admin-product-info"><b>{p.name}</b><span>{p.category} · {p.is_active ? 'Published' : 'Draft'}</span><strong>K {Number(p.price_zmw).toLocaleString('en-ZM')}</strong></div><div className="admin-product-actions"><button onClick={() => void editProduct(p)} aria-label="Edit product"><Save size={16} /></button><button onClick={() => void deleteProduct(p.id)} aria-label="Delete product"><Trash2 size={16} /></button></div></article>) : <div className="admin-empty"><Package size={30} /><h3>Your catalogue starts here.</h3><p>Add your first product using the form.</p></div>}
        </section>
      </div>
    </main>
  </div>;
}
