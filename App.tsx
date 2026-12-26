import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, Search, ShieldCheck, ShoppingBag, Truck, X, Zap } from 'lucide-react';
import { supabase } from './supabase';
import OwnerDashboard from './OwnerDashboard';
import OwnerOrders from './OwnerOrders';
import OwnerSupplierOrders from './OwnerSupplierOrders';
import { TermsPage, PrivacyPage, DeliveryPage } from './LegalPages';

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  short_description: string;
  description: string;
  price_zmw: number;
  compare_at_price_zmw: number | null;
  image_url: string | null;
  gallery_urls: string[];
  featured: boolean;
  is_active: boolean;
  fulfilment_type: string;
  availability_note: string | null;
};

type CartLine = { product: Product; quantity: number };

const categories = [
  { name: 'Phones', detail: 'Everyday essentials, elevated', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=85' },
  { name: 'Computing', detail: 'Power your next idea', image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85' },
  { name: 'Audio', detail: 'Hear every detail', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85' },
  { name: 'Smart gadgets', detail: 'A smarter everyday', image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=85' },
];

const money = (value: number) => 'K ' + Number(value).toLocaleString('en-ZM', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const readCart = (): CartLine[] => {
  try { return JSON.parse(localStorage.getItem('purchii-cart-v2') || '[]') as CartLine[]; } catch { return []; }
};

function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutKey, setCheckoutKey] = useState(() => crypto.randomUUID());
  const [customer, setCustomer] = useState({ name: '', email: '', phone: '', address: '', city: 'Kitwe', notes: '', shippingMethod: 'purchii', courierName: '', courierAddress: '' });
  const [headerVisible, setHeaderVisible] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase) { setLoading(false); return; }
      const { data, error } = await supabase.from('store_products').select('*').eq('is_active', true).order('featured', { ascending: false }).order('created_at', { ascending: false });
      if (alive) {
        if (!error && data) setProducts(data as Product[]);
        setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, []);

  useEffect(() => { localStorage.setItem('purchii-cart-v2', JSON.stringify(cart)); }, [cart]);

  useEffect(() => {
    let previousY = window.scrollY;
    let ticking = false;
    const updateHeader = () => {
      const currentY = window.scrollY;
      if (currentY <= 24) setHeaderVisible(true);
      else if (Math.abs(currentY - previousY) > 4) setHeaderVisible(currentY < previousY);
      previousY = currentY;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visible = useMemo(() => products.filter((p) => {
    const matchesCategory = category === 'All' || p.category === category;
    const text = (p.name + ' ' + p.category + ' ' + (p.short_description || '')).toLowerCase();
    return matchesCategory && text.includes(query.toLowerCase());
  }), [products, category, query]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cart.reduce((sum, line) => sum + line.product.price_zmw * line.quantity, 0);

  function addToCart(product: Product) {
    setCart((current) => {
      const found = current.find((line) => line.product.id === product.id);
      return found
        ? current.map((line) => line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }
  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !cart.length) return;
    setCheckoutBusy(true); setCheckoutError('');
    const { data, error } = await supabase.functions.invoke('create-order', {
      body: {
        checkout_key: checkoutKey,
        customer: { ...customer, notes: ['Shipping preference: ' + (customer.shippingMethod === 'own' ? 'Customer-arranged courier; company: ' + customer.courierName.trim() + '; courier handover address: ' + customer.courierAddress.trim() : 'Purchii-arranged delivery; estimated shipping time: 2–3 weeks'), customer.notes.trim()].filter(Boolean).join(' | ').slice(0, 500) },
        items: cart.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
        website: '',
      },
    });
    setCheckoutBusy(false);
    if (error || !data?.ok || !data?.order?.order_number) {
      setCheckoutError(data?.error || error?.message || 'We could not submit your order. Please try again.');
      return;
    }
    const order = data.order;
    const orderItems = Array.isArray(order.items) ? order.items : cart.map((line) => ({ product_name: line.product.name, quantity: line.quantity, line_total_zmw: line.product.price_zmw * line.quantity }));
    const lines = orderItems.map((item: { product_name: string; quantity: number; line_total_zmw: number }) => '- ' + item.product_name + ' x ' + item.quantity + ' — ' + money(Number(item.line_total_zmw))).join('\n');
    const shippingSummary = customer.shippingMethod === 'own' ? 'Customer-arranged courier: ' + customer.courierName.trim() + '. Courier handover address: ' + customer.courierAddress.trim() + '. Customer will book and pay the courier directly.' : 'Purchii-arranged delivery. Estimated shipping time: 2–3 weeks. Please confirm the delivery fee before payment.';
    const message = 'Hello Purchii, I would like to confirm this order.\nOrder: ' + order.order_number + '\n' + lines + '\nProduct subtotal: ' + money(Number(order.total_zmw)) + '\nShipping: ' + shippingSummary + '\nFinal amount: Please confirm before payment.\nName: ' + customer.name + '\nPhone: ' + customer.phone + '\nDelivery: ' + customer.address + ', ' + customer.city + (customer.notes.trim() ? '\nNote: ' + customer.notes.trim() : '') + '\nPlease share payment instructions.';
    setCart([]);
    setCheckoutKey(crypto.randomUUID());
    setCheckoutOpen(false);
    window.location.assign('https://wa.me/260979575922?text=' + encodeURIComponent(message));
  }

  function changeQuantity(id: string, delta: number) {
    setCart((current) => current.map((line) => line.product.id === id ? { ...line, quantity: line.quantity + delta } : line).filter((line) => line.quantity > 0));
  }

  return (
    <div className="store-shell">
      <div className="topline"><span>Thoughtfully selected technology.</span></div>
      <header className={headerVisible ? "header header-visible" : "header header-hidden"}>
        <Link to="/" className="brand" aria-label="Purchii home">purchii<span>.</span></Link>
        <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
          <a href="#collections" onClick={() => setMenuOpen(false)}>Collections</a>
          <a href="#shop" onClick={() => setMenuOpen(false)}>Shop</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>Our approach</a>
        </nav>
        <form className="search" onSubmit={(e) => { e.preventDefault(); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
          <Search size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the collection" aria-label="Search products" />
          <kbd>↵</kbd>
        </form>
        <button className="icon-button cart-trigger" onClick={() => setCartOpen(true)} aria-label="Open shopping bag"><ShoppingBag size={19} /><span>Bag</span><b>{cartCount}</b></button>
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X /> : <Menu />}</button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-image" role="img" aria-label="Premium headphones and modern technology in a softly lit studio" />
          <div className="hero-shade" />
          <div className="hero-content">
            <div className="eyebrow light"><span className="eyebrow-line" /> THE PURCHII EDIT</div>
            <h1>Good technology.<br /><em>Better living.</em></h1>
            <p>Discover a considered collection of electronics and everyday tech, selected for the way you live, work and connect.</p>
            <a className="button button-light" href="#shop">Explore the collection <ArrowUpRight size={17} /></a>
            <div className="hero-note"><span>01 / 04</span><span>Technology, thoughtfully chosen</span></div>
          </div>
          <div className="hero-side-note">A MORE CONSIDERED WAY TO SHOP <span>✳</span></div>
        </section>

        <section className="promise-strip">
          <div><ShieldCheck /><span><b>Curated selection</b><small>Products chosen with care</small></span></div>
          <div><Truck /><span><b>Delivery made clear</b><small>Know the details before ordering</small></span></div>
          <div><Zap /><span><b>Personal service</b><small>Real support when you need it</small></span></div>
        </section>

        <section className="section collection-section" id="collections">
          <div className="section-heading"><div><span className="eyebrow">Explore what moves you</span><h2>Shop the edit</h2></div><p>Useful technology, considered essentials<br />and new discoveries worth keeping.</p></div>
          <div className="category-grid">
            {categories.map((item, index) => (
              <button className="category-card" key={item.name} onClick={() => { setCategory(item.name); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
                <img src={item.image} alt={item.name + ' collection'} loading="lazy" />
                <span className="category-number">0{index + 1}</span>
                <span className="category-caption"><b>{item.name}</b><small>{item.detail}</small></span>
                <span className="category-arrow"><ArrowUpRight size={18} /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="shop-section" id="shop">
          <div className="section shop-inner">
            <div className="section-heading"><div><span className="eyebrow">The current collection</span><h2>Find your next favourite.</h2></div><span className="product-count">{products.length.toString().padStart(2, '0')} PRODUCTS</span></div>
            <div className="shop-toolbar">
              <div className="filter-list">
                {['All', 'Phones', 'Computing', 'Audio', 'Smart gadgets'].map((name) => <button key={name} className={category === name ? 'active' : ''} onClick={() => setCategory(name)}>{name}</button>)}
              </div>
              <button className="sort-control" onClick={() => setCategory('All')}>All products <ChevronDown size={15} /></button>
            </div>
            {loading ? <div className="empty-catalog"><span className="loader" /><p>Preparing the collection…</p></div> :
              !supabase ? <div className="empty-catalog"><span className="empty-mark">P.</span><h3>The collection is being prepared.</h3><p>Purchii is getting ready to welcome its first products. Please check back soon.</p></div> :
              visible.length ? <div className="product-grid">{visible.map((product) => <article className="product-card" key={product.id}>
                <button className="product-image" onClick={() => setSelected(product)} aria-label={'View ' + product.name}>
                  {product.image_url ? <img src={product.image_url} alt={product.name} loading="lazy" /> : <span className="image-placeholder">P.</span>}
                  {product.featured && <span className="product-label">PURCHII PICK</span>}
                  <span className="quick-view">Quick view <ArrowUpRight size={14} /></span>
                </button>
                <div className="product-info"><span className="product-category">{product.category}</span><button className="product-title" onClick={() => setSelected(product)}>{product.name}</button><p>{product.short_description}</p><div className="product-bottom"><b>{money(product.price_zmw)}</b><button className="add-button" onClick={() => addToCart(product)} aria-label={'Add ' + product.name + ' to bag'}><ShoppingBag size={17} /></button></div></div>
              </article>)}</div> :
              <div className="empty-catalog"><span className="empty-mark">P.</span><h3>{products.length ? 'No products in this collection yet.' : 'The collection is being prepared.'}</h3><p>We're carefully selecting the first Purchii products. New arrivals will appear here.</p><button className="text-link" onClick={() => { setCategory('All'); setQuery(''); }}>View all products <ArrowRight size={15} /></button></div>}
          </div>
        </section>

        <section className="editorial-section section" id="about">
          <div className="editorial-image"><img src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85" alt="Creative team working with technology in a bright studio" loading="lazy" /></div>
          <div className="editorial-copy"><span className="eyebrow">A little more considered</span><h2>Less noise.<br /><em>More good finds.</em></h2><p>Purchii is an independent online store built around a simple idea: shopping for useful technology should feel clear, thoughtful and enjoyable.</p><p>We select products, keep our information transparent and help you make a confident choice — from discovery to delivery.</p><a className="text-link" href="#shop">Discover Purchii <ArrowRight size={16} /></a></div>
        </section>

        <section className="newsletter-section"><span className="eyebrow light">THE PURCHII NOTE</span><h2>Good finds, delivered<br /><em>to your inbox.</em></h2><p>Be first to hear about new arrivals and special releases.</p><form onSubmit={(e) => e.preventDefault()}><input type="email" placeholder="Your email address" aria-label="Email address" /><button type="submit" aria-label="Subscribe"><ArrowRight /></button></form><small>Updates only. No noise.</small></section>
      </main>

      <footer className="footer">
        <div className="footer-main"><div><Link to="/" className="brand brand-footer">purchii<span>.</span></Link><p>Good technology. Better living.</p></div><div className="footer-links"><div><b>Explore</b><a href="#collections">Collections</a><a href="#shop">Shop all</a><a href="#about">Our approach</a></div><div><b>Help</b><a href="mailto:hello@purchii.com">Contact</a><Link to="/delivery">Delivery & returns</Link><Link to="/terms">Terms & conditions</Link><Link to="/privacy">Privacy policy</Link></div><div><b>Account</b><a href="#shop">Shopping bag</a></div></div></div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Purchii. All rights reserved.</span><span>Good technology. Better living.</span></div>
      </footer>

      <AnimatePresence>
        {selected && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}><motion.div className="product-modal" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close"><X /></button>{selected.image_url && <img src={selected.image_url} alt={selected.name} />}<div className="modal-details"><span className="eyebrow">{selected.category}</span><h2>{selected.name}</h2><b>{money(selected.price_zmw)}</b><p>{selected.description || selected.short_description}</p><button className="button button-dark" onClick={() => { addToCart(selected); setSelected(null); }}>Add to bag <ShoppingBag size={17} /></button><small>{selected.availability_note || 'Delivery details confirmed when your order is arranged.'}</small></div></motion.div></motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {cartOpen && <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)}><motion.aside className="cart-drawer" initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }} onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">YOUR SELECTION</span><h2>Shopping bag <small>({cartCount})</small></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close bag"><X /></button></div>{cart.length ? <><div className="drawer-items">{cart.map((line) => <div className="drawer-item" key={line.product.id}>{line.product.image_url && <img src={line.product.image_url} alt="" />}<div><b>{line.product.name}</b><span>{money(line.product.price_zmw)}</span><div className="quantity"><button onClick={() => changeQuantity(line.product.id, -1)}>-</button><span>{line.quantity}</span><button onClick={() => changeQuantity(line.product.id, 1)}>+</button></div></div></div>)}</div><div className="drawer-total"><span>Subtotal</span><b>{money(cartTotal)}</b><small>Delivery and payment details are confirmed before an order is accepted.</small>{!checkoutOpen ? <button className="button button-dark" onClick={() => { setCheckoutOpen(true); setCheckoutError(''); }}>Continue to checkout <ArrowRight size={16} /></button> : <form className="checkout-form" onSubmit={submitCheckout}>
              <div className="checkout-form-heading"><b>Delivery details</b><button type="button" onClick={() => setCheckoutOpen(false)}>Back</button></div>
              <label>Full name<input required minLength={2} maxLength={120} value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} /></label>
              <label>Email address<input required type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} /></label>
              <label>Phone number<input required type="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="+260..." /></label>
              <label>Delivery address<input required minLength={5} maxLength={300} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} placeholder="Area, street or landmark" /></label>
              <label>Town / city<input value={customer.city} onChange={(e) => setCustomer({ ...customer, city: e.target.value })} /></label>
              <fieldset className="shipping-choice">
                <legend>Delivery preference</legend>
                <label className="shipping-option"><input type="radio" name="shippingMethod" value="purchii" checked={customer.shippingMethod === 'purchii'} onChange={() => setCustomer({ ...customer, shippingMethod: 'purchii', courierName: '' })} /><span><b>Use Purchii delivery</b><small>We arrange the courier. Estimated shipping time is 2–3 weeks; the delivery fee is confirmed before payment. No courier branch address is needed.</small></span></label>
                <label className="shipping-option"><input type="radio" name="shippingMethod" value="own" checked={customer.shippingMethod === 'own'} onChange={() => setCustomer({ ...customer, shippingMethod: 'own' })} /><span><b>I'll use my own courier</b><small>Provide the courier's name and the branch/address where Purchii should send the parcel. You book and pay them directly.</small></span></label>
                {customer.shippingMethod === 'own' && <>
                  <label>Courier / shipping company name<input required maxLength={100} value={customer.courierName} onChange={(e) => setCustomer({ ...customer, courierName: e.target.value })} placeholder="e.g. courier company name" /></label>
                  <label>Courier branch / delivery address<input required minLength={5} maxLength={300} value={customer.courierAddress} onChange={(e) => setCustomer({ ...customer, courierAddress: e.target.value })} placeholder="Branch name, street, town or full address" /></label>
                </>}
              </fieldset>
              <label>Order note (optional)<textarea rows={2} maxLength={350} value={customer.notes} onChange={(e) => setCustomer({ ...customer, notes: e.target.value })} /></label>
              <div className="terms-consent"><input type="checkbox" required aria-label="Agree to Terms and Conditions and Privacy Policy" /> <span>I have read and agree to the <Link to="/terms" target="_blank" rel="noreferrer">Terms & Conditions</Link> and <Link to="/privacy" target="_blank" rel="noreferrer">Privacy Policy</Link>.</span></div>
              {checkoutError && <p className="checkout-error">{checkoutError}</p>}
              <button className="button button-dark" disabled={checkoutBusy}>{checkoutBusy ? 'Submitting order…' : 'Place order & continue to WhatsApp'} <ArrowRight size={16} /></button>
              <small>Your order is saved first. Payment is arranged separately and confirmed only after funds are received.</small>
            </form>}</div></> : <div className="cart-empty"><ShoppingBag size={30} /><h3>Your bag is waiting.</h3><p>Explore the collection and add something you love.</p><button className="button button-dark" onClick={() => setCartOpen(false)}>Continue shopping</button></div>}</motion.aside></motion.div>}
      </AnimatePresence>
      <div className="mobile-bag-bar"><button onClick={() => setCartOpen(true)}><ShoppingBag size={17} /> Bag ({cartCount}) <span>{cartCount ? money(cartTotal) : 'Explore the store'}</span></button></div>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<Storefront />} /><Route path="/owner" element={<OwnerDashboard />} /><Route path="/owner/orders" element={<OwnerOrders />} /><Route path="/owner/supplier-orders" element={<OwnerSupplierOrders />} /><Route path="/terms" element={<TermsPage />} /><Route path="/privacy" element={<PrivacyPage />} /><Route path="/delivery" element={<DeliveryPage />} /><Route path="*" element={<Storefront />} /></Routes></BrowserRouter>;
}
