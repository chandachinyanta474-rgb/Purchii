import './marketplace.css';
import { supabase, supabaseConfigured } from './supabaseClient';
import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock3,
  Download,
  Edit3,
  ExternalLink,
  Filter,
  Heart,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  CartLine,
  DemoOrder,
  Product,
  SellerProfile,
  categories,
  formatPrice,
  images,
  products,
  readCart,
  readOrders,
  readStorage,
  sellers,
  writeCart,
  writeOrders,
  writeStorage,
} from './marketplace';

const statusSteps = ['Order placed', 'Seller preparing order', 'Ready for collection', 'With delivery partner', 'Delivered'];
const formatOrderItem = (item: DemoOrder['items'][number]) => item.name + (item.selectedVariations && Object.keys(item.selectedVariations).length ? ' (' + Object.entries(item.selectedVariations).map(([key,value])=>key+': '+value).join(', ') + ')' : '');

export function MarketplaceRoutes() {
  return (
    <Routes>
      <Route path="browse" element={<CustomerLayout><BrowsePage /></CustomerLayout>} />
      <Route path="search" element={<CustomerLayout><BrowsePage searchMode /></CustomerLayout>} />
      <Route path="category/:category" element={<CustomerLayout><BrowsePage /></CustomerLayout>} />
      <Route path="product/:id" element={<CustomerLayout><ProductPage /></CustomerLayout>} />
      <Route path="seller/:sellerId" element={<CustomerLayout><SellerStorefront /></CustomerLayout>} />
      <Route path="cart" element={<CustomerLayout><CartPage /></CustomerLayout>} />
      <Route path="checkout" element={<CustomerLayout><CheckoutPage /></CustomerLayout>} />
      <Route path="confirmation/:orderId" element={<CustomerLayout><ConfirmationPage /></CustomerLayout>} />
      <Route path="track/:orderId" element={<CustomerLayout><TrackingPage /></CustomerLayout>} />
      <Route path="account/sign-in" element={<CustomerLayout><AuthPage mode="signin" /></CustomerLayout>} />
      <Route path="account/sign-up" element={<CustomerLayout><AuthPage mode="signup" /></CustomerLayout>} />
      <Route path="account/*" element={<CustomerLayout><AccountPage /></CustomerLayout>} />
      <Route path="wishlist" element={<CustomerLayout><WishlistPage /></CustomerLayout>} />
      <Route path="support" element={<CustomerLayout><SupportPage /></CustomerLayout>} />
      <Route path="help" element={<CustomerLayout><SupportPage /></CustomerLayout>} />
      <Route path="policies" element={<CustomerLayout><PolicyPage /></CustomerLayout>} />
      <Route path="sell" element={<CustomerLayout><SellerRegistration /></CustomerLayout>} />
      <Route path="sell/onboarding" element={<CustomerLayout><SellerOnboarding /></CustomerLayout>} />
      <Route path="seller-portal/*" element={<SellerPortalRoutes />} />
      <Route path="admin/*" element={<AdminPortalRoutes />} />
      <Route path="*" element={<CustomerLayout><RouteNotFound /></CustomerLayout>} />
    </Routes>
  );
}

function RouteNotFound() {
  return <PageContainer><EmptyState title="This page isn’t available yet." text="The address may be incorrect, or this section may still be under development. Browse the marketplace to continue." action={<Link className="button button-dark" to="/browse">Browse marketplace</Link>} /></PageContainer>;
}

function CustomerLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };
  return (
    <div className="portal-shell customer-shell">
      <div className="portal-announcement">PURCHII · Marketplace preview · Sample catalogue <span>Demo prices in ZMW</span></div>
      <header className="portal-header">
        <div className="portal-header-inner container">
          <Link className="wordmark" to="/">PURCHII<span>.</span></Link>
          <form className="portal-search" onSubmit={submitSearch}>
            <Search size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} onFocus={() => setSearchOpen(true)} onBlur={() => window.setTimeout(() => setSearchOpen(false), 130)} placeholder="Search products, sellers and categories" aria-label="Search marketplace" />
            {searchOpen && <div className="portal-suggestions"><span>Try searching</span><button type="button" onMouseDown={() => setQuery('Samsung phones')}>Samsung phones <ArrowUpRight size={14} /></button><button type="button" onMouseDown={() => setQuery('made in Zambia')}>Made in Zambia <ArrowUpRight size={14} /></button></div>}
          </form>
          <div className="portal-location"><MapPin size={15} /> Deliver to <strong>Lusaka</strong></div>
          <nav className="portal-nav"><Link to="/browse">Browse</Link><Link to="/sell">Sell</Link><Link to="/account">Account</Link><Link className="portal-cart" to="/cart">Cart <CartCount /></Link></nav>
          <button className="portal-menu-button" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="Open navigation">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
        {menuOpen && <div className="portal-mobile-menu"><Link to="/browse" onClick={() => setMenuOpen(false)}>Browse marketplace</Link><Link to="/account/orders" onClick={() => setMenuOpen(false)}>Order history</Link><Link to="/wishlist" onClick={() => setMenuOpen(false)}>Wishlist</Link><Link to="/sell" onClick={() => setMenuOpen(false)}>Sell on PURCHII</Link></div>}
      </header>
      <main className="portal-main">{children}</main>
      <CustomerBottomNav />
    </div>
  );
}

function CustomerBottomNav() {
  return <nav className="customer-bottom-nav"><Link to="/"><Store size={18} /><span>Home</span></Link><Link to="/browse"><Search size={18} /><span>Browse</span></Link><Link to="/cart"><ShoppingBag size={18} /><span>Cart <CartCount /></span></Link><Link to="/account/orders"><Truck size={18} /><span>Orders</span></Link><Link to="/account"><UserRound size={18} /><span>Me</span></Link></nav>;
}

function CartCount() {
  const count = readCart().reduce((sum, item) => sum + item.quantity, 0);
  return count > 0 ? <small>{count}</small> : null;
}

function PageContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`page-container container ${className}`}>{children}</div>;
}

function PageIntro({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-intro"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function BrowsePage({ searchMode = false }: { searchMode?: boolean }) {
  const [params] = useSearchParams();
  const routeCategory = useParams().category;
  const initialCategory = routeCategory ? decodeURIComponent(routeCategory) : 'All';
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [query, setQuery] = useState(searchMode ? params.get('q') ?? '' : '');
  const [liveProducts,setLiveProducts]=useState<Product[]>([]);
  const [catalogueLoading,setCatalogueLoading]=useState(Boolean(supabaseConfigured));
  const [catalogueError,setCatalogueError]=useState('');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setCatalogueLoading(false);return;}setCatalogueLoading(true);setCatalogueError('');try{const {data,error}=await supabase.from('products').select('id,title,description,category,subcategory,attributes,price_zmw,quantity_available,condition,is_featured,stores(id,name,town,province,status),product_images(storage_path,alt_text,sort_order),vehicle_details(make,model,trim,year,mileage_km,transmission,fuel_type,body_type,engine_capacity,colour,viewing_town,negotiable)').eq('status','published').order('is_featured',{ascending:false}).order('published_at',{ascending:false}).limit(120);if(error)throw error;const rows=(data??[]).filter((row:any)=>row.stores?.status==='active').map((row:any)=>{const photo=(row.product_images??[]).sort((a:any,b:any)=>a.sort_order-b.sort_order)[0];const image=photo?.storage_path?supabase!.storage.from('product-images').getPublicUrl(photo.storage_path).data.publicUrl:images.boutique;const vehicle=row.vehicle_details?.[0]??row.vehicle_details??null;const conditionLabel=row.condition==='new'?'New':'Pre-owned';return {id:parseInt(String(row.id).replace(/-/g,'').slice(0,8),16),remoteId:row.id,name:row.title,sellerId:row.stores?.id??'',seller:row.stores?.name??'PURCHII seller',town:row.stores?.town??'Zambia',category:row.category,subcategory:row.subcategory??'',price:Number(row.price_zmw),image,secondaryImage:image,note:row.description?.slice(0,100)??'',stock:Number(row.quantity_available),verified:false,condition:conditionLabel,description:row.description,variations:row.attributes?.variations??[],rating:0,reviews:0,delivery:'Confirm delivery with seller',returnPolicy:'See seller policy before purchase.',vehicle:vehicle?{make:vehicle.make,model:vehicle.model,year:vehicle.year,mileageKm:vehicle.mileage_km??undefined,fuel:vehicle.fuel_type??undefined,transmission:vehicle.transmission??undefined,bodyType:vehicle.body_type??undefined,engineCapacity:vehicle.engine_capacity??undefined,colour:vehicle.colour??undefined}:undefined} as Product;});if(active){setLiveProducts(rows);writeStorage('purchii-live-products',rows);}}catch(err){if(active)setCatalogueError(err instanceof Error?err.message:'Unable to load live listings.');}finally{if(active)setCatalogueLoading(false);}};void load();return()=>{active=false;};},[]);
  const [location, setLocation] = useState('All locations');
  const [condition, setCondition] = useState('All conditions');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(1000000);
  const [vehicleMake, setVehicleMake] = useState('All makes');
  const [vehicleModel, setVehicleModel] = useState('All models');
  const [vehicleBodyType, setVehicleBodyType] = useState('All body types');
  const [maxMileage, setMaxMileage] = useState(500000);
  const [vehicleFuel, setVehicleFuel] = useState('All fuel types');
  const [vehicleTransmission, setVehicleTransmission] = useState('All transmissions');
  const [vehicleYearFrom, setVehicleYearFrom] = useState('Any year');
  const [sort, setSort] = useState('Featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setQuery(searchMode ? params.get('q') ?? '' : '');
  }, [params, searchMode]);

  useEffect(() => {
    setSelectedCategory(routeCategory ? decodeURIComponent(routeCategory) : 'All');
  }, [routeCategory]);

  const filteredProducts = useMemo(() => {
    const sourceProducts = supabaseConfigured ? liveProducts : products;
    const result = sourceProducts.filter((product) => {
      const matchesQuery = !query.trim() || `${product.name} ${product.seller} ${product.category} ${product.subcategory} ${product.vehicle?.make ?? ''} ${product.vehicle?.model ?? ''} ${product.vehicle?.year ?? ''}`.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory || product.subcategory === selectedCategory;
      const matchesLocation = location === 'All locations' || product.town === location;
      const matchesCondition = condition === 'All conditions' || product.condition === condition;
      const matchesPrice = product.price <= maxPrice;
      const matchesStock = !inStockOnly || product.stock > 0;
      const matchesVerified = !verifiedOnly || product.verified;
      const isVehicleCategory = selectedCategory === 'Cars & Vehicles' || selectedCategory === 'Cars' || selectedCategory === 'SUVs';
      const vehicle = product.vehicle;
      const matchesVehicleMake = !isVehicleCategory || vehicleMake === 'All makes' || vehicle?.make === vehicleMake;
      const matchesVehicleModel = !isVehicleCategory || vehicleModel === 'All models' || vehicle?.model === vehicleModel;
      const matchesVehicleBodyType = !isVehicleCategory || vehicleBodyType === 'All body types' || vehicle?.bodyType === vehicleBodyType;
      const matchesVehicleMileage = !isVehicleCategory || maxMileage >= 500000 || (vehicle?.mileageKm != null && vehicle.mileageKm <= maxMileage);
      const matchesVehicleFuel = !isVehicleCategory || vehicleFuel === 'All fuel types' || vehicle?.fuel === vehicleFuel;
      const matchesVehicleTransmission = !isVehicleCategory || vehicleTransmission === 'All transmissions' || vehicle?.transmission === vehicleTransmission;
      const matchesVehicleYear = !isVehicleCategory || vehicleYearFrom === 'Any year' || (vehicle?.year ?? 0) >= Number(vehicleYearFrom);
      return matchesQuery && matchesCategory && matchesLocation && matchesCondition && matchesPrice && matchesStock && matchesVerified && matchesVehicleMake && matchesVehicleModel && matchesVehicleBodyType && matchesVehicleMileage && matchesVehicleFuel && matchesVehicleTransmission && matchesVehicleYear;
    });
    return [...result].sort((first, second) => sort === 'Price: low to high' ? first.price - second.price : sort === 'Price: high to low' ? second.price - first.price : sort === 'Top rated' ? second.rating - first.rating : 0);
  }, [condition, inStockOnly, location, maxPrice, query, selectedCategory, sort, verifiedOnly, vehicleMake, vehicleFuel, vehicleTransmission, vehicleYearFrom, vehicleModel, vehicleBodyType, maxMileage, liveProducts]);

  const resetFilters = () => { setSelectedCategory('All'); setQuery(''); setLocation('All locations'); setCondition('All conditions'); setMaxPrice(1000000); setVerifiedOnly(false); setInStockOnly(false); setVehicleMake('All makes'); setVehicleModel('All models'); setVehicleBodyType('All body types'); setMaxMileage(500000); setVehicleFuel('All fuel types'); setVehicleTransmission('All transmissions'); setVehicleYearFrom('Any year'); };
  return <PageContainer className="browse-page">
    <PageIntro eyebrow={searchMode ? 'Search results' : 'The marketplace'} title={searchMode && query ? `Results for “${query}”` : 'Find something with a story.'} description={supabaseConfigured?"Explore products published by approved PURCHII sellers. Listing details and availability are supplied by each seller.":"Explore the PURCHII design preview. Sample listings are demonstrations, not confirmed offers."} action={<Link className="button button-copper" to="/cart">View cart <ShoppingBag size={17} /></Link>} />
    <div className="browse-layout">
      <aside className={`filter-panel ${filtersOpen ? 'is-open' : ''}`}><div className="filter-heading"><div><p className="eyebrow">Refine</p><h2>Filters</h2></div><button type="button" className="filter-close" onClick={() => setFiltersOpen(false)}><X size={18} /></button></div><FilterGroup label="Category"><select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}><option value="All">All categories</option>{categories.map((category) => <option key={category.name} value={category.name}>{category.name}</option>)}</select></FilterGroup><FilterGroup label="Price up to"><div className="range-label"><span>Up to</span><strong>{formatPrice(maxPrice)}</strong></div><input className="price-range" type="range" min="300" max="1000000" step="5000" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} /></FilterGroup><FilterGroup label="Seller town"><select value={location} onChange={(event) => setLocation(event.target.value)}><option>All locations</option><option>Lusaka</option><option>Kitwe</option><option>Ndola</option></select></FilterGroup><FilterGroup label="Condition"><select value={condition} onChange={(event) => setCondition(event.target.value)}><option>All conditions</option><option>New</option><option>Pre-owned</option></select></FilterGroup>{(selectedCategory === 'Cars & Vehicles' || selectedCategory === 'Cars' || selectedCategory === 'SUVs') && <div className="vehicle-filter-group"><p className="eyebrow">Vehicle details</p><FilterGroup label="Make"><select value={vehicleMake} onChange={(event) => setVehicleMake(event.target.value)}><option>All makes</option>{['Toyota','Mercedes-Benz','BMW','Honda','Nissan','Mazda','Volkswagen','Ford'].map((make) => <option key={make}>{make}</option>)}</select></FilterGroup><FilterGroup label="Model"><select value={vehicleModel} onChange={event=>setVehicleModel(event.target.value)}><option>All models</option>{['Corolla','Camry','Fortuner','Hilux','C-Class','E-Class','3 Series','X5','Civic','Accord','Navara','CX-5'].map(model=><option key={model}>{model}</option>)}</select></FilterGroup><FilterGroup label="Body type"><select value={vehicleBodyType} onChange={event=>setVehicleBodyType(event.target.value)}><option>All body types</option>{['Sedan','SUV','Hatchback','Pickup','Van','Coupe','Wagon'].map(type=><option key={type}>{type}</option>)}</select></FilterGroup><FilterGroup label="Year from"><select value={vehicleYearFrom} onChange={(event) => setVehicleYearFrom(event.target.value)}><option>Any year</option>{['2026','2025','2024','2022','2020','2018','2015','2010'].map((year) => <option key={year}>{year}</option>)}</select></FilterGroup><FilterGroup label="Mileage up to"><div className="range-label"><span>Max km</span><strong>{maxMileage.toLocaleString('en-ZM')} km</strong></div><input className="price-range" type="range" min="0" max="500000" step="10000" value={maxMileage} onChange={event=>setMaxMileage(Number(event.target.value))}/></FilterGroup><FilterGroup label="Fuel"><select value={vehicleFuel} onChange={(event) => setVehicleFuel(event.target.value)}><option>All fuel types</option><option>Petrol</option><option>Diesel</option><option>Hybrid</option><option>Electric</option></select></FilterGroup><FilterGroup label="Transmission"><select value={vehicleTransmission} onChange={(event) => setVehicleTransmission(event.target.value)}><option>All transmissions</option><option>Automatic</option><option>Manual</option><option>CVT</option></select></FilterGroup></div>}<label className="check-row"><input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} /> Verified sellers only</label><label className="check-row"><input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} /> In stock only</label><button className="filter-reset" type="button" onClick={resetFilters}>Clear all filters</button></aside>
      <section className="results-panel"><div className="results-toolbar"><div><span className="result-count">{filteredProducts.length} products</span><span className="desktop-only"> · {supabaseConfigured?"Live approved seller listings":"Sample catalogue preview"}</span></div><div className="toolbar-actions"><button className="mobile-filter-button" type="button" onClick={() => setFiltersOpen(true)}><Filter size={15} /> Filters</button><label>Sort by <select value={sort} onChange={(event) => setSort(event.target.value)}><option>Featured</option><option>Top rated</option><option>Price: low to high</option><option>Price: high to low</option></select></label></div></div><div className="category-tabs"><button className={selectedCategory === 'All' ? 'is-active' : ''} type="button" onClick={() => setSelectedCategory('All')}>All</button>{categories.slice(0, 6).map((category) => <button className={selectedCategory === category.name ? 'is-active' : ''} type="button" key={category.name} onClick={() => setSelectedCategory(category.name)}>{category.shortName}</button>)}</div>{catalogueLoading ? <div className="catalogue-loading" role="status">Loading approved seller listings…</div> : catalogueError ? <EmptyState title="The live catalogue could not be loaded." text={catalogueError} action={<button className="button button-dark" type="button" onClick={()=>window.location.reload()}>Try again</button>} /> : filteredProducts.length > 0 ? <div className="market-product-grid">{filteredProducts.map((product) => <MarketplaceProductCard product={product} key={product.id} />)}</div> : <EmptyState title="No products match those filters." text="Try clearing one filter or browsing all categories." action={<button className="button button-dark" type="button" onClick={resetFilters}>Clear filters</button>} />}</section>
    </div>
  </PageContainer>;
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) { return <div className="filter-group"><label>{label}</label>{children}</div>; }

function MarketplaceProductCard({ product }: { product: Product }) {
  const [added, setAdded] = useState(false);
  const add = () => { if (product.vehicle) return; const cart = readCart(); const existing = cart.find((item) => item.id === product.id); writeCart(existing ? cart.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...cart, { ...product, quantity: 1 }]); setAdded(true); window.setTimeout(() => setAdded(false), 1600); };
  const productPath=product.remoteId??String(product.id);
  return <article className="market-product-card"><Link className="market-product-image" to={`/product/${productPath}`}><img src={product.image} alt={product.name} /><span className="product-card-label">{product.remoteId?'Seller listing':'Sample listing'}</span><WishlistButton productId={product.id} /></Link><div className="market-product-copy"><div className="product-card-topline"><span>{product.category}</span>{product.verified && <span className="verified-label"><BadgeCheck size={13} /> Verified</span>}</div><Link className="market-product-title" to={`/product/${productPath}`}>{product.name}</Link><p>{product.seller} · {product.town}</p><div className="market-product-bottom"><strong>{formatPrice(product.price)}</strong>{product.vehicle ? <Link className="mini-add" to={`/product/${productPath}`} aria-label={`View ${product.name}`}><ArrowUpRight size={17} /></Link> : <button className={`mini-add ${added ? 'added' : ''}`} type="button" onClick={add} aria-label={`Add ${product.name} to cart`}>{added ? <Check size={16} /> : <Plus size={17} />}</button>}</div></div></article>;
}

function WishlistButton({ productId }: { productId: number }) {
  const [saved, setSaved] = useState(() => readStorage<number[]>('purchii-wishlist', []).includes(productId));
  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => { event.preventDefault(); event.stopPropagation(); const wishlist = readStorage<number[]>('purchii-wishlist', []); const next = wishlist.includes(productId) ? wishlist.filter((id) => id !== productId) : [...wishlist, productId]; writeStorage('purchii-wishlist', next); setSaved(!saved); };
  return <button className={`wishlist-button ${saved ? 'is-saved' : ''}`} type="button" onClick={toggle} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}><Heart size={16} fill={saved ? 'currentColor' : 'none'} /></button>;
}

function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const product = products.find((item) => item.id === Number(id)) ?? readStorage<Product[]>('purchii-live-products',[]).find((item) => item.remoteId === id || String(item.id) === id);
  const [activeImage, setActiveImage] = useState(product?.image ?? '');
  const [quantity, setQuantity] = useState(1);
  const [selectedVariation, setSelectedVariation] = useState<Record<string, string>>({});
  const [cartError,setCartError]=useState('');
  const [added, setAdded] = useState(false);
  useEffect(()=>{setActiveImage(product?.image??'');setQuantity(1);setSelectedVariation({});setCartError('');setAdded(false);},[product?.id]);
  if (!product) return <PageContainer><EmptyState title="We couldn’t find that product." text="It may have moved, but there are plenty more local finds to explore." action={<Link className="button button-dark" to="/browse">Back to browse</Link>} /></PageContainer>;
  const addToCart = (goToCart = false) => { const missing=product.variations.filter(variation=>!selectedVariation[variation.label]); if(missing.length){setCartError('Choose '+missing.map(item=>item.label).join(' and ')+' before adding this item.');return;} const variantKey=Object.entries(selectedVariation).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>key+'='+value).join('&'); const lineKey=String(product.id)+':'+variantKey; const cart=readCart(); const existing=cart.find(item=>item.cartLineKey===lineKey); if((existing?.quantity??0)+quantity>product.stock){setCartError('Only '+product.stock+' unit(s) are available for this listing.');return;} const next=existing?cart.map(item=>item.cartLineKey===lineKey?{...item,quantity:item.quantity+quantity}:item):[...cart,{...product,quantity,cartLineKey:lineKey,selectedVariations:{...selectedVariation}}]; writeCart(next);setCartError('');setAdded(true);if(goToCart)navigate('/cart');else window.setTimeout(()=>setAdded(false),1700); };
  return <PageContainer className="product-detail-page"><Link className="back-link" to="/browse"><ArrowLeft size={15} /> Back to marketplace</Link><div className="product-detail-grid"><div className="product-gallery"><div className="gallery-main"><img src={activeImage} alt={product.name} /></div><div className="gallery-thumbs"><button className={activeImage === product.image ? 'is-active' : ''} type="button" onClick={() => setActiveImage(product.image)}><img src={product.image} alt="" /></button>{product.secondaryImage !== product.image && <button className={activeImage === product.secondaryImage ? 'is-active' : ''} type="button" onClick={() => setActiveImage(product.secondaryImage)}><img src={product.secondaryImage} alt={product.name + ' alternate view'} /></button>}</div></div><div className="product-detail-copy"><div className="product-card-topline"><span>{product.category} · {product.subcategory}</span><span className="status-pill">Sample listing</span></div><h1>{product.name}</h1>{!product.vehicle && <div className="detail-rating"><span>{product.reviews ? '★ ' + product.rating : 'No verified reviews yet'}</span>{product.reviews > 0 && <a href="#reviews">{product.reviews} reviews</a>}</div>}<div className="detail-price">{formatPrice(product.price)}</div><p className="detail-description">{product.description}</p>{product.vehicle && <section className="vehicle-spec-panel"><div className="vehicle-spec-heading"><p className="eyebrow">Vehicle specifications</p>{!product.verified && <span className="status-pill">Sample listing · seller not verified</span>}</div><div className="vehicle-spec-grid">{Object.entries(product.vehicle).filter(([,value])=>value!==undefined).map(([label,value])=><div key={label}><span>{label.replace(/([A-Z])/g," $1")}</span><strong>{label==='mileageKm'&&typeof value==='number'?value.toLocaleString('en-ZM')+' km':value===null?'Not supplied':String(value)}</strong></div>)}</div><p className="vehicle-safety-note">Inspect the vehicle independently and verify ownership, registration, service history and all fees before making any payment.</p></section>}{!product.vehicle && <div className="variation-list">{product.variations.map((variation) => <div className="variation-group" key={variation.label}><strong>{variation.label}</strong><div>{variation.options.map((option) => <button className={selectedVariation[variation.label] === option ? 'is-selected' : ''} type="button" key={option} onClick={() => {setSelectedVariation({ ...selectedVariation, [variation.label]: option });setCartError('');}}>{option}</button>)}</div></div>)}</div>}{cartError&&<p className="form-error">{cartError}</p>}{!product.vehicle && <div className="quantity-row"><strong>Quantity</strong><div className="quantity-control"><button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button><span>{quantity}</span><button type="button" disabled={quantity>=product.stock} onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}>+</button></div><span className="stock-copy">{product.stock} left</span></div>}{product.vehicle ? <div className="detail-actions"><Link className="button button-light" to={'/support?subject='+encodeURIComponent('Vehicle enquiry')+'&product='+encodeURIComponent(product.name)+'&seller='+encodeURIComponent(product.seller)}>Enquire about this vehicle</Link><WishlistButton productId={product.id} /></div>  : <div className="detail-actions"><button className={added ? "button button-confirmed" : "button button-copper"} type="button" onClick={() => addToCart()}>{added ? <><CheckCircle2 size={17} /> Added to bag</> : <><ShoppingBag size={17} /> Add to cart</>}</button><button className="button button-dark" type="button" onClick={() => addToCart(true)}>Buy now <ArrowUpRight size={17} /></button><WishlistButton productId={product.id} /></div>}<div className="seller-detail-card"><img src={sellers.find((seller) => seller.id === product.sellerId)?.image ?? product.image} alt="" /><div><span>Sold by</span><Link to={`/seller/${product.sellerId}`}>{product.seller}</Link><small><MapPin size={13} /> {product.town} · <BadgeCheck size={13} /> {product.verified ? 'Verified seller' : 'Sample seller'}</small></div><ChevronRight size={17} /></div><div className="delivery-detail-list"><div><Truck size={18} /><span><strong>{product.delivery}</strong><small>Sample delivery estimate; confirm with the seller.</small></span></div><div><RotateCcw size={18} /><span><strong>Returns in writing</strong><small>{product.returnPolicy}</small></span></div></div></div></div>{!product.vehicle && <section className="detail-lower" id="reviews"><div><p className="eyebrow">A closer look</p><h2>About this product</h2><p>{product.description} This is demonstration data. Availability, seller identity, delivery and return terms must be confirmed before any purchase.</p></div><div className="review-summary"><strong>—</strong><small>No verified customer reviews yet.</small></div></section>}<section className="related-section"><div className="section-heading"><div><p className="eyebrow">Keep exploring</p><h2>You may also like</h2></div></div><div className="market-product-grid">{products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4).map((item) => <MarketplaceProductCard product={item} key={item.id} />)}</div></section></PageContainer>;
}

function SellerStorefront() {
  const { sellerId } = useParams();
  const savedSeller=readStorage<{seller:string;store:string;phone:string;email:string;location:string;description:string}>('purchii-seller-application',{seller:'',store:'',phone:'',email:'',location:'',description:''});
  const localSellerId=savedSeller.store?.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'my-store';
  const existingSeller=sellers.find((item) => item.id === sellerId);
  const seller:SellerProfile|undefined=existingSeller??(sellerId===localSellerId&&savedSeller.store?{id:localSellerId,name:savedSeller.store,town:savedSeller.location||'Zambia',province:'Zambia',image:images.boutique,coverImage:images.textile,description:savedSeller.description||'Seller profile saved in this browser preview.',categories:[],rating:0,reviews:0,verified:false,delivery:'Confirm delivery arrangements with the seller before purchase.',returnPolicy:'Seller return terms must be agreed in writing before purchase.'}:undefined);
  if (!seller) return <PageContainer><EmptyState title="Seller storefront not found." text="Browse other local sellers and discover something new." action={<Link className="button button-dark" to="/browse">Browse marketplace</Link>} /></PageContainer>;
  const sellerProducts = products.filter((product) => product.sellerId === seller.id);
  return <><div className="storefront-cover"><img src={seller.coverImage} alt="" /><div className="storefront-cover-shade" /><PageContainer><Link className="back-link light-link" to="/browse"><ArrowLeft size={15} /> Back to marketplace</Link></PageContainer></div><PageContainer className="storefront-page"><div className="storefront-profile"><img className="storefront-avatar" src={seller.image} alt="" /><div><div className="seller-title-row"><h1>{seller.name}</h1>{seller.verified ? <span className="verified-label"><BadgeCheck size={14} /> Verified seller</span> : <span className="status-pill">Sample seller profile</span>}</div><p><MapPin size={14} /> {seller.town}, {seller.province} · {seller.reviews ? seller.rating + ' rating from ' + seller.reviews + ' reviews' : 'No verified reviews yet'}</p></div><Link className="button button-dark" to={'/support?subject='+encodeURIComponent('Seller enquiry')+'&seller='+encodeURIComponent(seller.name)}>Contact seller <ArrowUpRight size={16} /></Link></div><div className="storefront-info-grid"><div><p className="eyebrow">About the store</p><p>{seller.description}</p></div><div><p className="eyebrow">Delivery</p><p>{seller.delivery}</p></div><div><p className="eyebrow">Returns</p><p>{seller.returnPolicy}</p></div></div><div className="section-heading storefront-products-heading"><div><p className="eyebrow">Shop this seller</p><h2>{sellerProducts.length} products</h2></div><Link className="text-button" to={`/search?q=${encodeURIComponent(seller.name)}`}>View search <ArrowUpRight size={15} /></Link></div><div className="market-product-grid">{sellerProducts.map((product) => <MarketplaceProductCard product={product} key={product.id} />)}</div></PageContainer></>;
}

function CartPage() {
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const navigate = useNavigate();
  const update = (lineKey: string, quantity: number) => { const next = cart.map((item) => (item.cartLineKey??String(item.id)+':')===lineKey ? { ...item, quantity:Math.min(quantity,item.stock) } : item).filter((item) => item.quantity > 0); setCart(next); writeCart(next); };
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const groups = [...new Set(cart.map((item) => item.sellerId))].map((sellerId) => ({ seller: sellers.find((seller) => seller.id === sellerId)?.name ?? cart.find((item) => item.sellerId === sellerId)?.seller ?? 'Seller', items: cart.filter((item) => item.sellerId === sellerId), fee: 120 }));
  const delivery = groups.reduce((sum, group) => sum + group.fee, 0);
  return <PageContainer className="cart-page"><PageIntro eyebrow="Buy" title="Your bag" description="Products stay grouped by seller so your delivery costs stay clear." action={<Link className="back-link" to="/browse"><ArrowLeft size={15} /> Continue shopping</Link>} />{cart.length > 0 ? <div className="cart-layout"><div className="cart-groups">{groups.map((group) => <section className="cart-seller-group" key={group.seller}><div className="cart-seller-heading"><div><p className="eyebrow">Seller</p><h2>{group.seller}</h2></div><span>Sample delivery {formatPrice(group.fee)}</span></div>{group.items.map((item) => <CartLineItem key={item.cartLineKey??String(item.id)} item={item} onUpdate={update} />)}</section>)}</div><aside className="order-summary"><p className="eyebrow">Order summary</p><h2>Full cost, upfront.</h2><div className="summary-line"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div><div className="summary-line"><span>Delivery ({groups.length} seller{groups.length === 1 ? '' : 's'})</span><strong>{formatPrice(delivery)}</strong></div><div className="summary-total"><span>Total</span><strong>{formatPrice(subtotal + delivery)}</strong></div><button className="button button-copper full-button" type="button" onClick={() => navigate('/checkout')}>Continue to checkout <ArrowUpRight size={17} /></button><small>Delivery fees are sample estimates. Airtel Money and MTN MoMo are not connected.</small></aside></div> : <EmptyState title="Your bag is waiting." text="Add something from a local shop and it will appear here." action={<Link className="button button-dark" to="/browse">Browse products</Link>} />}</PageContainer>;
}

function CartLineItem({ item, onUpdate }: { item: CartLine; onUpdate: (lineKey: string, quantity: number) => void }) {
  const lineKey=item.cartLineKey??String(item.id)+':';
  return <div className="cart-line-item"><img src={item.image} alt="" /><div className="cart-line-copy"><Link to={`/product/${item.id}`}>{item.name}</Link><span>{item.note}</span>{Object.entries(item.selectedVariations??{}).map(([key,value])=><small key={key}>{key}: {value}</small>)}<small>{formatPrice(item.price)} each</small></div><div className="cart-line-actions"><div className="quantity-control"><button type="button" onClick={() => onUpdate(lineKey, item.quantity - 1)}>−</button><span>{item.quantity}</span><button type="button" disabled={item.quantity>=item.stock} onClick={() => onUpdate(lineKey, item.quantity + 1)}>+</button></div><strong>{formatPrice(item.price * item.quantity)}</strong><button className="remove-line" type="button" onClick={() => onUpdate(lineKey, 0)}><Trash2 size={15} /></button></div></div>;
}

function CheckoutPage() {
  const cart = readCart();
  const navigate = useNavigate();
  const savedAddresses=readStorage<Array<{id:string;name:string;phone:string;line:string;landmark:string;town:string;province:string;isDefault:boolean}>>('purchii-saved-addresses',[]);
  const defaultAddress=savedAddresses.find(address=>address.isDefault)??savedAddresses[0];
  const [selectedAddressId,setSelectedAddressId]=useState(defaultAddress?.id??'');
  const [form, setForm] = useState({ name: defaultAddress?.name??'', phone: defaultAddress?.phone??'', address: defaultAddress?.line??'', city: defaultAddress?.town??'Lusaka', province: defaultAddress?.province??'Lusaka', landmark: defaultAddress?.landmark??'', preference: 'Delivery', payment: 'Cash on delivery' });
  const [errors, setErrors] = useState<string[]>([]);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum,item)=>sum+item.quantity,0);
  const sellerCount = new Set(cart.map((item) => item.sellerId)).size;
  const hasLiveItems=cart.some(item=>Boolean(item.remoteId));
  const hasDemoItems=cart.some(item=>!item.remoteId);
  const deliveryFee = form.preference === 'Pickup' || hasLiveItems ? 0 : sellerCount * 120;
  const total = subtotal + deliveryFee;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const required = Object.entries(form).filter(([key,value])=>['name','phone','address','city','province'].includes(key)&&!value.trim()).map(([key])=>key);
    if(form.payment!=='Cash on delivery'){setErrors(['payment']);return;}
    if(required.length||form.phone.replace(/\D/g,'').length<10){setErrors([...required,...(form.phone.replace(/\D/g,'').length<10?['phone']:[])]);return;}
    if(hasLiveItems&&hasDemoItems){setErrors(['mixed']);return;}
    if(hasLiveItems){
      if(!supabaseConfigured||!supabase){setErrors(['backend']);return;}
      try{
        const {data:{user},error:userError}=await supabase.auth.getUser();
        if(userError)throw userError;
        if(!user){setErrors(['signin']);return;}
        const items=cart.map(item=>({product_id:item.remoteId,quantity:item.quantity,selected_variations:item.selectedVariations??{}}));
        const address={recipient_name:form.name,phone:form.phone,address_line:form.address,landmark:form.landmark,town:form.city,province:form.province,delivery_preference:form.preference};
        const {data,error:orderError}=await supabase.rpc('place_order',{p_items:items,p_delivery_address:address,p_buyer_note:null});
        if(orderError)throw orderError;
        const placed=Array.isArray(data)?data[0]:data;
        if(!placed?.order_number)throw new Error('The order was not confirmed by PURCHII. Please check your order history before trying again.');
        const order:DemoOrder={id:placed.order_number,placedAt:new Date().toLocaleDateString('en-ZM',{day:'numeric',month:'long',year:'numeric'}),status:'Order placed',seller:cart[0]?.seller??'PURCHII seller',sellerId:cart[0]?.sellerId??'',sellerIds:[...new Set(cart.map(item=>item.sellerId))],items:cart.map(item=>({name:item.name,quantity:item.quantity,price:item.price,image:item.image,sellerId:item.sellerId,selectedVariations:item.selectedVariations})),deliveryFee:0,total:Number(placed.total_zmw),address:form.address,city:form.city,province:form.province,payment:'Cash on delivery'};
        writeOrders([order,...readOrders()]);writeCart([]);navigate('/confirmation/'+encodeURIComponent(order.id));return;
      }catch(err){setErrors(['submit']);console.error('PURCHII checkout failed',err);return;}
    }
    const order:DemoOrder={id:'DEMO-'+Math.floor(10000+Math.random()*89999),placedAt:new Date().toLocaleDateString('en-ZM',{day:'numeric',month:'long',year:'numeric'}),status:'Demo order',seller:cart[0]?.seller??'PURCHII seller',sellerId:cart[0]?.sellerId??'kab-mobile',sellerIds:[...new Set(cart.map(item=>item.sellerId))],items:cart.map(item=>({name:item.name,quantity:item.quantity,price:item.price,image:item.image,sellerId:item.sellerId,selectedVariations:item.selectedVariations})),deliveryFee,total,address:form.address,city:form.city,province:form.province,payment:form.payment};
    writeOrders([order,...readOrders()]);writeCart([]);navigate('/confirmation/'+order.id);
  };
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  if (!cart.length) return <PageContainer><EmptyState title="Your bag is empty." text="Add a product before starting checkout." action={<Link className="button button-dark" to="/browse">Browse products</Link>} /></PageContainer>;
  return <PageContainer className="checkout-page"><Link className="back-link" to="/cart"><ArrowLeft size={15} /> Back to bag</Link><div className="checkout-header"><div><p className="eyebrow">Buy · Checkout</p><h1>Make it yours.</h1><p>{hasLiveItems?'Live orders require sign-in. Cash on delivery is available; sellers confirm delivery arrangements.':'Guest checkout is a demonstration only; sample orders are not sent to sellers.'}</p></div><div className="checkout-steps"><span className="is-active">1 Details</span><span>2 Payment</span><span>3 Confirmation</span></div></div><div className="checkout-layout"><form className="checkout-form" onSubmit={submit}><FormSection title="Your details" step="01">{savedAddresses.length>0&&<label className="field"><span>Use a saved address</span><select value={selectedAddressId} onChange={event=>{const selected=savedAddresses.find(address=>address.id===event.target.value);setSelectedAddressId(event.target.value);if(selected)setForm(current=>({...current,name:selected.name,phone:selected.phone,address:selected.line,city:selected.town,landmark:selected.landmark}));}}><option value="">Enter details manually</option>{savedAddresses.map(address=><option key={address.id} value={address.id}>{address.name} · {address.town}{address.isDefault?' · Default':''}</option>)}</select></label>}<Field label="Full name" value={form.name} onChange={(value) => update('name', value)} error={errors.includes('name')} placeholder="Your name" /><div className="field-grid"><Field label="Phone number" value={form.phone} onChange={(value) => update('phone', value)} error={errors.includes('phone')} placeholder="+260 97 000 0000" /><Field label="City or town" value={form.city} onChange={(value) => update('city', value)} error={errors.includes('city')} placeholder="Kitwe" /><Field label="Province" value={form.province} onChange={(value) => update('province', value)} error={errors.includes('province')} placeholder="Copperbelt" /></div></FormSection><FormSection title="Delivery" step="02"><Field label="Address" value={form.address} onChange={(value) => update('address', value)} error={errors.includes('address')} placeholder="Plot number and street" /><Field label="Landmark or pickup point" value={form.landmark} onChange={(value) => update('landmark', value)} error={errors.includes('landmark')} placeholder="Near a clear landmark" /><div className="choice-grid">{['Delivery', 'Pickup'].map((choice) => <button className={form.preference === choice ? 'is-selected' : ''} type="button" key={choice} onClick={() => update('preference', choice)}><Truck size={17} /><span><strong>{choice}</strong><small>{choice === 'Delivery' ? 'To your address' : 'Collect from seller'}</small></span></button>)}</div></FormSection><FormSection title="Payment" step="03"><div className="payment-options">{['Cash on delivery', 'Airtel Money', 'MTN MoMo'].map((payment) => <button className={form.payment === payment ? 'is-selected' : ''} type="button" key={payment} disabled={payment !== 'Cash on delivery'} onClick={() => update('payment', payment)}><span className="payment-mark">{payment === 'Cash on delivery' ? 'COD' : payment === 'Airtel Money' ? 'A' : 'M'}</span><span><strong>{payment}</strong><small>{payment === 'Cash on delivery' ? 'Available for this prototype' : 'Coming soon · selection disabled at checkout'}</small></span></button>)}</div></FormSection>{errors.length > 0 && <p className="form-error">{errors.includes('payment') ? 'Mobile money payments are not connected yet. Please select Cash on delivery.' : errors.includes('signin') ? 'Sign in before placing a live marketplace order.' : errors.includes('mixed') ? 'Please remove sample items from your bag before checking out live seller products.' : errors.includes('backend') ? 'Live checkout is not connected right now. Please try again later.' : errors.includes('submit') ? 'We could not confirm your order. Your cart is still saved; check your order history before retrying.' : 'Please complete the highlighted details before placing the order.'}</p>}<button className="button button-copper full-button" type="submit">Place order · {formatPrice(total)} <ArrowUpRight size={17} /></button><p className="prototype-note">{hasLiveItems?'Live order: cash on delivery. Delivery arrangements and any fee must be confirmed with the seller.':'Demonstration checkout only. No seller receives this sample order.'}</p></form><aside className="checkout-summary"><p className="eyebrow">Your order</p><h2>{cartCount} item{cartCount === 1 ? '' : 's'}</h2>{cart.map((item) => <div className="checkout-item" key={item.cartLineKey??String(item.id)}><img src={item.image} alt="" /><div><strong>{item.name}</strong><span>Qty {item.quantity}</span>{Object.entries(item.selectedVariations??{}).map(([key,value])=><small key={key}>{key}: {value}</small>)}</div><b>{formatPrice(item.price * item.quantity)}</b></div>)}<div className="summary-line"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div><div className="summary-line"><span>{hasLiveItems?'Delivery fee confirmed by seller':form.preference === 'Pickup' ? 'Collection' : `Sample delivery · ${sellerCount} seller(s)`}</span><strong>{formatPrice(deliveryFee)}</strong></div><div className="summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div></aside></div></PageContainer>;
}

function FormSection({ title, step, children }: { title: string; step: string; children: ReactNode }) { return <section className="form-section"><div className="form-section-heading"><span>{step}</span><h2>{title}</h2></div>{children}</section>; }
function Field({ label, value, onChange, placeholder, error }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; error?: boolean }) { return <label className={`field ${error ? 'has-error' : ''}`}><span>{label}</span><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>; }

function ConfirmationPage() {
  const { orderId } = useParams();
  const order = readOrders().find((item) => item.id === orderId);
  if (!order) return <PageContainer><EmptyState title="Order reference not found." text="Check your order history for saved demonstration orders." action={<Link className="button button-dark" to="/account/orders">View orders</Link>} /></PageContainer>;
  const itemCount=order.items.reduce((sum,item)=>sum+item.quantity,0);
  return <PageContainer className="confirmation-page"><div className="confirmation-mark"><Check size={28} /></div><p className="eyebrow">Order placed</p><h1>Thank you for shopping local.</h1><p className="confirmation-lede">Your order <strong>{order.id}</strong> has been saved. This prototype does not process payment or send SMS.</p><div className="confirmation-layout"><div className="confirmation-card"><div className="confirmation-card-heading"><div><p className="eyebrow">Order summary</p><h2>{itemCount} item{itemCount === 1 ? '' : 's'}</h2></div><span className="status-pill">{order.status}</span></div>{order.items.map((item,index) => <div className="checkout-item" key={item.name+'-'+index}><img src={item.image} alt="" /><div><strong>{item.name}</strong><span>Qty {item.quantity}</span>{Object.entries(item.selectedVariations??{}).map(([key,value])=><small key={key}>{key}: {value}</small>)}</div><b>{formatPrice(item.price * item.quantity)}</b></div>)}<div className="summary-total"><span>Total</span><strong>{formatPrice(order.total)}</strong></div></div><div className="confirmation-actions"><Link className="button button-copper" to={`/track/${order.id}`}>Track order <Truck size={17} /></Link><Link className="button button-light" to="/browse">Keep browsing <ArrowUpRight size={17} /></Link></div></div></PageContainer>;
}

function TrackingPage() {
  const { orderId } = useParams();
  const order = readOrders().find((item) => item.id === orderId);
  if (!order) return <PageContainer><EmptyState title="We couldn’t find that order." text="Check the order reference or open your saved order history. Sample orders are clearly separated from your own checkout activity." action={<Link className="button button-dark" to="/account/orders">View order history</Link>} /></PageContainer>;
  const activeStep = Math.max(0, statusSteps.indexOf(order.status));
  const sellerLabel=(order.sellerIds?.length??1)>1?String(order.sellerIds?.length)+' sellers':order.seller;
  const trackingTitle=order.status==='Delivered'?'Your order has been delivered.':order.status==='Order placed'?'Your order has been placed.':'Your order is being prepared.';
  return <PageContainer className="tracking-page"><Link className="back-link" to="/account/orders"><ArrowLeft size={15} /> Back to orders</Link><PageIntro eyebrow="Account · Tracking · Local preview" title={trackingTitle} description={`Order ${order.id} · ${sellerLabel}`} action={<span className="status-pill">{order.status}</span>} /><div className="tracking-layout"><div className="tracking-card"><div className="tracking-card-top"><div><p className="eyebrow">Delivery timeline</p><h2>From local shop to you</h2></div><Truck size={23} /></div><div className="timeline">{statusSteps.map((step, index) => <div className={`timeline-step ${index <= activeStep ? 'is-complete' : ''} ${index === activeStep ? 'is-current' : ''}`} key={step}><span className="timeline-dot">{index < activeStep ? <Check size={13} /> : index + 1}</span><div><strong>{step}</strong><small>{index === activeStep ? 'Current update' : index < activeStep ? 'Complete' : 'Coming next'}</small></div></div>)}</div><p className="prototype-note">Status updates are saved in this browser preview. Live courier location and SMS notifications are not connected.</p></div><aside className="tracking-summary"><p className="eyebrow">Delivery details</p><div className="tracking-detail"><MapPin size={17} /><span><small>Delivering to</small><strong>{order.address}, {order.city}{order.province ? ', ' + order.province : ''}</strong></span></div><div className="tracking-detail"><Store size={17} /><span><small>Seller</small><strong>{sellerLabel}</strong></span></div><div className="tracking-detail"><Wallet size={17} /><span><small>Payment</small><strong>{order.payment}</strong></span></div><div className="summary-total"><span>Total</span><strong>{formatPrice(order.total)}</strong></div><Link className="button button-light full-button" to="/support">Need help? <CircleHelp size={17} /></Link></aside></div><div className="tracking-actions"><Link className="button button-light" to="/support">Contact support about cancellation <CircleHelp size={17} /></Link><Link className="button button-light" to="/account/returns">Request a return <RotateCcw size={17} /></Link></div></PageContainer>;
}

function AuthPage({mode}:{mode:'signin'|'signup'}) {
  const navigate=useNavigate();
  const [fullName,setFullName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setError('');setMessage('');
    const client=supabase;
    if(!client){setError('Account services are not connected. The dedicated PURCHII Supabase project must be confirmed and configured first.');return;}
    setLoading(true);
    try{
      if(mode==='signup'){
        const {data,error:authError}=await client.auth.signUp({email,password,options:{data:{full_name:fullName}}});
        if(authError)throw authError;
        if(data.session)navigate('/account');
        else setMessage('Account request received. Check your email for a verification link before signing in.');
      }else{
        const {error:authError}=await client.auth.signInWithPassword({email,password});
        if(authError)throw authError;
        navigate('/account');
      }
    }catch(err){setError(err instanceof Error?err.message:'Unable to complete account request.');}
    finally{setLoading(false);}
  };
  return <PageContainer className="account-auth-page"><Link className="back-link" to="/account"><ArrowLeft size={15}/> Back to account</Link><div className="auth-card"><p className="eyebrow">PURCHII account</p><h1>{mode==='signup'?'Create your account.':'Welcome back.'}</h1><p className="panel-lede">Keep your profile, orders and saved products together across devices once the live account service is connected.</p>{!supabaseConfigured&&<div className="settings-notice"><CircleHelp size={18}/><div><strong>Account service not configured</strong><p>Sign-up and sign-in are prepared in the code but remain disabled until the dedicated PURCHII Supabase project is confirmed.</p></div></div>}<form onSubmit={submit}>{mode==='signup'&&<Field label="Full name" value={fullName} onChange={setFullName} placeholder="Your full name"/>}<Field label="Email address" value={email} onChange={setEmail} placeholder="you@example.com"/><label className="field"><span>Password</span><input type="password" autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters"/></label>{error&&<p className="form-error">{error}</p>}{message&&<p className="saved-message">{message}</p>}<button className="button button-copper full-button" type="submit" disabled={loading||!supabaseConfigured}>{loading?'Please wait…':mode==='signup'?'Create account':'Sign in'}</button></form><p className="auth-switch">{mode==='signup'?'Already have an account?':'New to PURCHII?'} <Link to={mode==='signup'?'/account/sign-in':'/account/sign-up'}>{mode==='signup'?'Sign in':'Create an account'}</Link></p></div></PageContainer>;
}

function AccountPage() {
  const location = useLocation();
  const [userEmail,setUserEmail]=useState('');
  useEffect(()=>{
    const client=supabase;
    if(!client)return;
    client.auth.getUser().then(({data})=>setUserEmail(data.user?.email??''));
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>setUserEmail(session?.user.email??''));
    return ()=>subscription.unsubscribe();
  },[]);
  const signOut=async()=>{const client=supabase;if(client){await client.auth.signOut();setUserEmail('');}};
  const section = location.pathname.split('/')[2] ?? 'profile';
  return <PageContainer className="account-page"><PageIntro eyebrow="Account" title={section === 'orders' ? 'Your orders.' : section === 'reviews' ? 'Your reviews.' : section === 'returns' ? 'Returns and refunds.' : section === 'addresses' ? 'Your saved addresses.' : 'Welcome back.'} description={userEmail?'Your account session is active.':'Browse as a guest, then sign in to keep your PURCHII activity together.'} action={userEmail?<button className="button button-light" type="button" onClick={signOut}>Sign out</button>:<Link className="button button-light" to="/account/sign-in">Sign in <UserRound size={17}/></Link>} /><div className="account-layout"><aside className="account-sidebar"><div className="account-avatar">{userEmail?userEmail.slice(0,1).toUpperCase():'G'}</div><strong>{userEmail||'Marketplace guest'}</strong><span>{userEmail?'Signed-in account':'Guest account · Lusaka'}</span><nav>{[['profile', 'Profile'], ['addresses', 'Addresses'], ['orders', 'Orders'], ['reviews', 'Reviews'], ['returns', 'Returns']].map(([key, label]) => <Link className={section === key ? 'is-active' : ''} to={key === 'profile' ? '/account' : `/account/${key}`} key={key}>{label}<ChevronRight size={15} /></Link>)}<Link to="/wishlist">Wishlist <Heart size={15} /></Link></nav></aside><div className="account-content">{section === 'orders' ? <OrderHistory /> : section === 'reviews' ? <ReviewsPage /> : section === 'returns' ? <ReturnsPage /> : section === 'addresses' ? <AddressBookPage /> : <ProfilePage />}</div></div></PageContainer>;
}

function AddressBookPage() {
  type SavedAddress={id:string;name:string;phone:string;line:string;landmark:string;town:string;province:string;isDefault:boolean};
  const empty:SavedAddress={id:'',name:'',phone:'',line:'',landmark:'',town:'',province:'Copperbelt',isDefault:false};
  const [addresses,setAddresses]=useState<SavedAddress[]>(()=>readStorage<SavedAddress[]>('purchii-saved-addresses',[]));
  const [form,setForm]=useState<SavedAddress>(empty);
  const [error,setError]=useState('');
  const update=(key:keyof SavedAddress,value:string|boolean)=>setForm(current=>({...current,[key]:value}));
  const save=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(!form.name.trim()||!form.phone.trim()||!form.line.trim()||!form.town.trim()||!form.province.trim()){setError('Complete the recipient, phone, address, town and province.');return;}
    const id=form.id||String(Date.now());
    const next=addresses.map(address=>({...address,isDefault:form.isDefault?false:address.isDefault})).filter(address=>address.id!==id);
    const saved=[{...form,id,isDefault:form.isDefault||next.length===0},...next];
    setAddresses(saved);writeStorage('purchii-saved-addresses',saved);setForm(empty);setError('');
  };
  const remove=(id:string)=>{const next=addresses.filter(address=>address.id!==id);setAddresses(next);writeStorage('purchii-saved-addresses',next);};
  const edit=(address:SavedAddress)=>setForm(address);
  const setDefault=(id:string)=>{const next=addresses.map(address=>({...address,isDefault:address.id===id}));setAddresses(next);writeStorage('purchii-saved-addresses',next);};
  return <div className="account-panel"><p className="eyebrow">Delivery book · Local preview</p><h2>Where should orders go?</h2><p className="panel-lede">Save common delivery addresses in this browser. Secure cross-device address sync will be enabled with the dedicated backend.</p>
    {addresses.map(address=><div className="address-card" key={address.id}><div><strong>{address.name}</strong>{address.isDefault&&<span className="status-pill">Default</span>}<p>{address.phone}<br/>{address.line}{address.landmark?', '+address.landmark:''}<br/>{address.town}, {address.province}</p></div><div className="address-actions"><button type="button" onClick={()=>edit(address)}>Edit</button><button type="button" onClick={()=>setDefault(address.id)} disabled={address.isDefault}>Set default</button><button type="button" onClick={()=>remove(address.id)}>Remove</button></div></div>)}
    <form className="workspace-card settings-form" onSubmit={save}><p className="eyebrow">{form.id?'Edit address':'Add a delivery address'}</p><div className="field-grid"><Field label="Recipient name" value={form.name} onChange={v=>update('name',v)} placeholder="Full name"/><Field label="Phone" value={form.phone} onChange={v=>update('phone',v)} placeholder="+260..."/></div><Field label="Street, house or area" value={form.line} onChange={v=>update('line',v)} placeholder="Plot, street or township"/><Field label="Landmark (optional)" value={form.landmark} onChange={v=>update('landmark',v)} placeholder="Near..."/><div className="field-grid"><Field label="Town" value={form.town} onChange={v=>update('town',v)} placeholder="Kitwe"/><Field label="Province" value={form.province} onChange={v=>update('province',v)} placeholder="Copperbelt"/></div><label className="check-row"><input type="checkbox" checked={form.isDefault} onChange={e=>update('isDefault',e.target.checked)}/>Set as default address</label>{error&&<p className="form-error">{error}</p>}<div className="account-action-row"><button className="button button-copper" type="submit">Save address <Check size={16}/></button><button className="button button-light" type="button" onClick={()=>{setForm(empty);setError('');}}>Clear form</button></div></form>
  </div>;
}

function ProfilePage() {
  const initial=readStorage<{name:string;phone:string;town:string}>('purchii-customer-profile',{name:'',phone:'',town:'Lusaka'});
  const [form,setForm]=useState(initial);
  const [saved,setSaved]=useState(false);
  const [userId,setUserId]=useState('');
  const [saving,setSaving]=useState(false);
  useEffect(()=>{const client=supabase;if(!supabaseConfigured||!client)return;client.auth.getUser().then(async({data,error})=>{if(error||!data.user)return;setUserId(data.user.id);const {data:profile}=await client.from('profiles').select('full_name,phone').eq('id',data.user.id).maybeSingle();if(profile){setForm(current=>({...current,name:profile.full_name??current.name,phone:profile.phone??current.phone}));}});},[]);
  const update=(key:keyof typeof initial,value:string)=>{setForm(current=>({...current,[key]:value}));setSaved(false);};
  const save=async()=>{setSaving(true);try{writeStorage('purchii-customer-profile',form);const client=supabase;if(supabaseConfigured&&client&&userId){const {error}=await client.from('profiles').update({full_name:form.name,phone:form.phone}).eq('id',userId);if(error)throw error;}setSaved(true);}catch(err){setSaved(false);window.console?.error?.(err);}finally{setSaving(false);}};
  return <div className="account-panel"><p className="eyebrow">{supabaseConfigured&&userId?'Account profile':'Guest profile · Local prototype'}</p><h2>Keep your delivery details handy.</h2><p className="panel-lede">{supabaseConfigured&&userId?'Your name and phone are saved to your PURCHII profile. Your default town remains local until address sync is connected.':'These details stay in this browser. Create a secure account after the dedicated PURCHII authentication service is connected.'}</p><div className="profile-fields"><Field label="Full name" value={form.name} onChange={v=>update('name',v)} placeholder="Your full name"/><Field label="Phone number" value={form.phone} onChange={v=>update('phone',v)} placeholder="+260..."/><Field label="Default town" value={form.town} onChange={v=>update('town',v)} placeholder="Lusaka"/></div>{saved&&<p className="saved-message"><CheckCircle2 size={16}/> {supabaseConfigured&&userId?'Profile saved to your PURCHII account.':'Profile saved in this browser.'}</p>}<div className="account-action-row"><button className="button button-copper" type="button" onClick={save} disabled={saving}>{saving?'Saving…':'Save details'} <Check size={16}/></button><Link className="button button-light" to="/wishlist">View wishlist <Heart size={16}/></Link></div></div>;
}

function OrderHistory() {
  const [orders,setOrders]=useState<DemoOrder[]>(()=>readOrders());
  const [loading,setLoading]=useState(Boolean(supabaseConfigured));
  const [error,setError]=useState('');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setLoading(false);return;}try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user){setLoading(false);return;}const {data,error:queryError}=await supabase.from('orders').select('id,order_number,status,total_zmw,delivery_fee_zmw,payment_method,delivery_address,created_at,order_items(product_title,unit_price_zmw,quantity,selected_variations,store_id,products(product_images(storage_path)),stores(name))').eq('buyer_id',user.id).order('created_at',{ascending:false}).limit(50);if(queryError)throw queryError;const live=(data??[]).map((row:any)=>{const items=(row.order_items??[]).map((item:any)=>{const path=item.products?.product_images?.[0]?.storage_path;const image=path?supabase!.storage.from('product-images').getPublicUrl(path).data.publicUrl:images.boutique;return {name:item.product_title,quantity:Number(item.quantity),price:Number(item.unit_price_zmw),image,sellerId:item.store_id,selectedVariations:item.selected_variations??{}};});const address=row.delivery_address??{};const statusMap:Record<string,string>={placed:'Order placed',accepted:'Accepted',processing:'Processing',ready_for_pickup:'Ready for pickup',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled',disputed:'Disputed'};return {id:row.order_number,placedAt:new Date(row.created_at).toLocaleDateString('en-ZM',{day:'numeric',month:'long',year:'numeric'}),status:statusMap[row.status]??row.status,seller:row.order_items?.[0]?.stores?.name??'PURCHII seller',sellerId:row.order_items?.[0]?.store_id??'',sellerIds:[...new Set((row.order_items??[]).map((item:any)=>item.store_id))],items,deliveryFee:Number(row.delivery_fee_zmw),total:Number(row.total_zmw),address:address.address_line??'',city:address.town??'',province:address.province??'',payment:row.payment_method==='cash_on_delivery'?'Cash on delivery':row.payment_method};}) as DemoOrder[];const local=readOrders().filter(order=>!live.some(item=>item.id===order.id));if(active)setOrders([...live,...local]);}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load your orders.');}finally{if(active)setLoading(false);}};void load();return()=>{active=false;};},[]);
  return <div className="account-panel"><div className="panel-heading"><div><p className="eyebrow">Purchase history</p><h2>Orders</h2></div><span>{orders.length} order(s)</span></div>{error&&<p className="form-error">{error}</p>}{loading?<p className="panel-lede">Loading your orders…</p>:orders.length?orders.map(order=><div className="order-history-row" key={order.id}><img src={order.items[0]?.image} alt=""/><div><strong>{order.id}</strong><span>{order.placedAt} · {order.seller}</span><small>{order.items[0]?formatOrderItem(order.items[0]):''}{order.items.length>1?' + '+(order.items.length-1)+' more':''}</small></div><span className="status-pill">{order.status}</span><Link to={'/track/'+encodeURIComponent(order.id)}><ArrowUpRight size={16}/></Link></div>):<EmptyState title="No orders yet." text="Orders you place with PURCHII will appear here when you sign in." action={<Link className="button button-light" to="/browse">Browse marketplace</Link>}/>}</div>;
}

function WishlistPage() {
  const wishlist = readStorage<number[]>('purchii-wishlist', []);
  const savedProducts = products.filter((product) => wishlist.includes(product.id));
  return <PageContainer className="wishlist-page"><PageIntro eyebrow="Account" title="Things you want to come back to." description="Keep local finds close while you compare sellers and delivery options." action={<Link className="button button-light" to="/browse">Keep browsing <ArrowUpRight size={16} /></Link>} />{savedProducts.length ? <div className="market-product-grid">{savedProducts.map((product) => <MarketplaceProductCard key={product.id} product={product} />)}</div> : <EmptyState title="Your wishlist is empty." text="Tap the heart on a product to save it here." action={<Link className="button button-copper" to="/browse">Explore products</Link>} />}</PageContainer>;
}

function ReviewsPage() {
  const delivered=readOrders().filter(order=>order.status==='Delivered');
  const [orderId,setOrderId]=useState(delivered[0]?.id??'');
  const [item,setItem]=useState(delivered[0]?.items[0]?formatOrderItem(delivered[0].items[0]):'');
  const [rating,setRating]=useState('5');
  const [body,setBody]=useState('');
  const [saved,setSaved]=useState(false);
  const reviews=readStorage<Array<{id:string;orderId:string;item:string;rating:number;body:string;createdAt:string}>>('purchii-local-reviews',[]);
  const selected=delivered.find(order=>order.id===orderId);
  const submit=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!selected||!body.trim())return;writeStorage('purchii-local-reviews',[{id:'REV-'+Date.now(),orderId,item,rating:Number(rating),body:body.trim(),createdAt:new Date().toISOString()},...reviews]);setBody('');setSaved(true);};
  return <div className="account-panel"><p className="eyebrow">Your voice matters · Local preview</p><h2>Reviews</h2><p className="panel-lede">You can draft a review for an order marked delivered in this browser. Reviews are not published or independently purchase-verified until the live service is connected.</p>
    {delivered.length ? <form className="workspace-card settings-form" onSubmit={submit}><label className="field"><span>Delivered order</span><select value={orderId} onChange={e=>{setOrderId(e.target.value);setItem(delivered.find(order=>order.id===e.target.value)?.items[0]?formatOrderItem(delivered.find(order=>order.id===e.target.value)!.items[0]):'');setSaved(false);}}>{delivered.map(order=><option value={order.id} key={order.id}>{order.id}</option>)}</select></label><label className="field"><span>Product</span><select value={item} onChange={e=>setItem(e.target.value)}>{(selected?.items??[]).map((entry,index)=><option key={index}>{formatOrderItem(entry)}</option>)}</select></label><label className="field"><span>Rating</span><select value={rating} onChange={e=>setRating(e.target.value)}>{['5','4','3','2','1'].map(x=><option key={x} value={x}>{x} out of 5</option>)}</select></label><label className="field"><span>Your review</span><textarea value={body} onChange={e=>{setBody(e.target.value);setSaved(false);}} placeholder="Share your experience with the product and seller."/></label><button className="button button-copper" type="submit" disabled={!body.trim()}>Save review draft</button>{saved&&<p className="saved-message"><CheckCircle2 size={16}/> Review saved locally, not published.</p>}</form>:<div className="empty-panel"><Heart size={23}/><p>Reviews can be drafted after an order is marked delivered in this browser.</p><Link className="text-button" to="/account/orders">View orders <ArrowUpRight size={15}/></Link></div>}
    {reviews.length>0&&<section className="workspace-card"><div className="card-heading"><div><p className="eyebrow">Your drafts</p><h3>{reviews.length} saved review(s)</h3></div></div>{reviews.map(review=><div className="activity-row" key={review.id}><span className="activity-dot activity-dot-0"/><div><strong>{review.item} · {review.rating}/5</strong><small>{review.body}</small></div></div>)}</section>}
  </div>;
}

function ReturnsPage() {
  const orders=readOrders();
  const [orderId,setOrderId]=useState(orders[0]?.id??'');
  const [item,setItem]=useState(orders[0]?.items[0]?formatOrderItem(orders[0].items[0]):'');
  const [reason,setReason]=useState('Item arrived damaged');
  const [resolution,setResolution]=useState('Refund');
  const [message,setMessage]=useState('');
  const [saved,setSaved]=useState(false);
  const selectedOrder=orders.find(order=>order.id===orderId);
  const submit=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!selectedOrder)return;const requests=readStorage<Array<Record<string,string>>>('purchii-return-requests',[]);writeStorage('purchii-return-requests',[{id:'RET-'+Date.now(),orderId,item,reason,resolution,message,createdAt:new Date().toISOString(),status:'Saved locally'},...requests]);setSaved(true);};
  return <div className="account-panel"><p className="eyebrow">Returns and refunds</p><h2>Tell us what needs attention.</h2><p className="panel-lede">Choose an order and record your preferred resolution. This creates a local request only; it does not contact a seller or payment provider.</p>
    {orders.length ? <form className="workspace-card settings-form" onSubmit={submit}><label className="field"><span>Order</span><select value={orderId} onChange={e=>{setOrderId(e.target.value);setItem(orders.find(order=>order.id===e.target.value)?.items[0]?formatOrderItem(orders.find(order=>order.id===e.target.value)!.items[0]):'');setSaved(false);}}>{orders.map(order=><option value={order.id} key={order.id}>{order.id} · {order.placedAt}</option>)}</select></label><label className="field"><span>Item</span><select value={item} onChange={e=>setItem(e.target.value)}>{(selectedOrder?.items??[]).map((entry,index)=><option key={index}>{formatOrderItem(entry)}</option>)}</select></label><label className="field"><span>Reason</span><select value={reason} onChange={e=>setReason(e.target.value)}>{['Item arrived damaged','Wrong item received','Not as described','Missing item','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field"><span>Preferred resolution</span><select value={resolution} onChange={e=>setResolution(e.target.value)}><option>Refund</option><option>Exchange</option><option>Repair</option><option>Seller contact</option></select></label><label className="field"><span>Additional details</span><textarea value={message} onChange={e=>{setMessage(e.target.value);setSaved(false);}} placeholder="Describe the issue and any steps already taken."/></label><button className="button button-copper" type="submit">Save return request <ArrowUpRight size={16}/></button>{saved&&<p className="saved-message"><CheckCircle2 size={16}/> Request saved locally. No seller has been notified.</p>}</form> : <EmptyState title="No orders available for a return." text="Your local checkout orders will appear here. Live order history requires a customer account." action={<Link className="button button-light" to="/browse">Browse marketplace</Link>}/>}
  </div>;
}

function SupportPage() {
  const [open,setOpen]=useState('delivery');
  const [params]=useSearchParams();
  const [subject,setSubject]=useState(params.get('subject')??'Order or delivery question');
  const [message,setMessage]=useState(()=>[params.get('product')?('Product: '+params.get('product')):'',params.get('seller')?('Seller: '+params.get('seller')):''].filter(Boolean).join('\n'));
  const [sent,setSent]=useState(false);
  const faqs=[{id:'delivery',title:'How does delivery work?',text:'Delivery fees in this preview are illustrative. Live seller quotes, delivery assignment and tracking are not connected yet.'},{id:'payments',title:'Which payments are available?',text:'Cash on delivery is the only active demonstration option. Airtel Money and MTN MoMo are unavailable until a payment provider is integrated.'},{id:'returns',title:'How do returns work?',text:'Return terms shown here are draft seller information. Use this form to record a request; support responses are not connected yet.'},{id:'seller',title:'How are sellers checked?',text:'Seller checks are shown only after an actual marketplace review. No legal or commercial verification is claimed by this prototype.'}];
  const [sending,setSending]=useState(false);
  const [error,setError]=useState('');
  const submit=async(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!message.trim())return;setSending(true);setError('');try{const client=supabase;if(supabaseConfigured&&client){const {data:{user},error:userError}=await client.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Sign in to send a support request to PURCHII.');const {error:insertError}=await client.from('support_requests').insert({user_id:user.id,subject,message:message.trim()});if(insertError)throw insertError;}const requests=readStorage<Array<{id:string;subject:string;message:string;createdAt:string}>>('purchii-support-requests',[]);writeStorage('purchii-support-requests',[{id:'SUP-'+Date.now(),subject,message:message.trim(),createdAt:new Date().toISOString()},...requests]);setMessage('');setSent(true);}catch(err){setError(err instanceof Error?err.message:'Unable to save support request.');}finally{setSending(false);}};
  return <PageContainer className="support-page"><PageIntro eyebrow="Help centre" title="We keep the details clear." description="Find answers about shopping, delivery, returns and selling on PURCHII." action={<Link className="button button-copper" to="/sell">Seller guide <Store size={17}/></Link>}/>
    <div className="support-layout"><div className="faq-list">{faqs.map(faq=><div className={open===faq.id?'faq-item is-open':'faq-item'} key={faq.id}><button type="button" onClick={()=>setOpen(open===faq.id?'':faq.id)}><span>{faq.title}</span><ChevronDown size={17}/></button>{open===faq.id&&<p>{faq.text}</p>}</div>)}</div>
    <aside className="support-contact"><CircleHelp size={24}/><p className="eyebrow">Support request</p><h2>Tell us what happened.</h2><form onSubmit={submit}><label className="field"><span>Topic</span><select value={subject} onChange={e=>setSubject(e.target.value)}>{['Order or delivery question','Payment question','Return or refund','Seller enquiry','Vehicle enquiry','Report a listing','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field"><span>Message</span><textarea value={message} onChange={e=>{setMessage(e.target.value);setSent(false);}} placeholder="Include the order reference if relevant."/></label>{error&&<p className="form-error">{error}</p>}<button className="button button-dark" type="submit" disabled={!message.trim()||sending}>{sending?'Sending…':'Save support request'} <ArrowUpRight size={16}/></button></form>{sent&&<p className="saved-message"><CheckCircle2 size={16}/> Saved in this browser preview. {supabaseConfigured ? 'The request was also saved to PURCHII records; support notifications are not connected yet.' : 'It has not been sent to a support team.'}</p>}<p className="prototype-note">Live support delivery will be enabled when the marketplace backend is connected.</p></aside></div>
    <div className="policy-links"><Link to="/policies">Buyer protection <ArrowUpRight size={14}/></Link><Link to="/policies">Delivery information <ArrowUpRight size={14}/></Link><Link to="/policies">Returns policy <ArrowUpRight size={14}/></Link><Link to="/policies">Terms and privacy <ArrowUpRight size={14}/></Link></div>
  </PageContainer>;
}

function PolicyPage() { return <PageContainer className="policy-page"><Link className="back-link" to="/support"><ArrowLeft size={15} /> Back to help centre</Link><PageIntro eyebrow="Help · Draft policy" title="Clear by default." description="These platform documents are working drafts for review before launch." /><div className="policy-layout"><aside><a href="#buyer">Buyer protection</a><a href="#delivery">Delivery</a><a href="#returns">Returns and refunds</a><a href="#terms">Terms and privacy</a></aside><article className="policy-copy"><section id="buyer"><p className="eyebrow">01 · Buyer protection</p><h2>Know who you are buying from.</h2><p>PURCHII shows seller identity, location, delivery expectations and return terms before you pay. Platform-level protection and each seller’s own policy are separate and are labelled that way.</p></section><section id="delivery"><p className="eyebrow">02 · Delivery</p><h2>Full cost before checkout.</h2><p>Delivery fees are grouped by seller where a bag contains more than one shop. Estimates are indicative in this prototype and depend on town, pickup choice and seller readiness.</p></section><section id="returns"><p className="eyebrow">03 · Returns and refunds</p><h2>Every seller writes it down.</h2><p>Product pages show seller-specific return rules. Buyers can request support from an order and select a reason, item and preferred resolution.</p></section><section id="terms"><p className="eyebrow">04 · Terms and privacy</p><h2>A working draft.</h2><p>These terms, privacy details and seller agreements require legal review before PURCHII launches. This prototype stores demonstration data locally in your browser.</p></section></article></div></PageContainer>; }

function SellerRegistration() { return <PageContainer className="seller-registration"><div className="registration-grid"><div><p className="eyebrow">For sellers</p><h1>Build your shop<br /><em>on solid ground.</em></h1><p>Put your products in front of customers who want to know who they are buying from. Apply once, save your progress and see every onboarding step.</p><Link className="button button-copper" to="/sell/onboarding">Start seller application <ArrowUpRight size={17} /></Link></div><div className="registration-card"><div className="registration-card-icon"><Store size={22} /></div><p className="eyebrow">Seller journey</p><h2>Register → verify → list → grow</h2><div className="registration-step"><b>01</b><span><strong>Business details</strong><small>Tell customers who you are and where you deliver.</small></span></div><div className="registration-step"><b>02</b><span><strong>Review status</strong><small>See what is ready for review without false verification claims.</small></span></div><div className="registration-step"><b>03</b><span><strong>First product</strong><small>List a product with clear price, stock and delivery information.</small></span></div></div></div></PageContainer>; }

function SellerOnboarding() {
  const navigate=useNavigate();
  type Application={seller:string;store:string;phone:string;email:string;location:string;description:string;payout:string;documents:string[];acceptedTerms:boolean;status:string};
  const empty:Application={seller:'',store:'',phone:'',email:'',location:'',description:'',payout:'',documents:[],acceptedTerms:false,status:'Draft'};
  const [form,setForm]=useState<Application>(()=>{const saved=readStorage<Partial<Application>>('purchii-seller-application',{});return {...empty,...saved,documents:saved.documents??[],acceptedTerms:saved.acceptedTerms??false};});
  const [step,setStep]=useState(1);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const [applicationId,setApplicationId]=useState('');
  const [uploadedDocuments,setUploadedDocuments]=useState<Record<string,string>>({});
  const [uploadingDocument,setUploadingDocument]=useState('');
  const ensureApplication=async()=>{const client=supabase;if(!client||!supabaseConfigured)throw new Error('Secure seller applications are not connected.');const {data:{user},error:userError}=await client.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Sign in before submitting seller details or documents.');if(applicationId)return applicationId;const {data:existing,error:lookupError}=await client.from('seller_applications').select('id').eq('user_id',user.id).eq('proposed_store_name',form.store).in('document_status',['not_submitted','under_review']).order('created_at',{ascending:false}).limit(1).maybeSingle();if(lookupError)throw lookupError;if(existing?.id){setApplicationId(existing.id);const {data:docs,error:docsError}=await client.from('seller_application_documents').select('document_type,file_name').eq('application_id',existing.id);if(docsError)throw docsError;setUploadedDocuments(Object.fromEntries((docs??[]).map((doc:any)=>[doc.document_type,doc.file_name])));return existing.id;}const parts=form.location.split(',');const {data:created,error:createError}=await client.from('seller_applications').insert({user_id:user.id,proposed_store_name:form.store,contact_phone:form.phone,contact_email:form.email||null,town:parts[0]?.trim()||form.location,province:parts.slice(1).join(',').trim()||'Zambia',business_description:form.description,document_status:'not_submitted'}).select('id').single();if(createError)throw createError;setApplicationId(created.id);return created.id;};
  const uploadDocument=async(file:File,type:'nrc'|'pacra'|'proof_of_address'|'dealership_authority')=>{setError('');if(!['application/pdf','image/jpeg','image/png'].includes(file.type)||file.size>10*1024*1024){setError('Choose a PDF, JPG or PNG file under 10 MB.');return;}setUploadingDocument(type);let path='';try{const client=supabase;if(!client)throw new Error('Secure document storage is not connected.');const appId=await ensureApplication();const {data:{user}}=await client.auth.getUser();if(!user)throw new Error('Sign in before uploading documents.');const {data:oldDocs,error:oldDocsError}=await client.from('seller_application_documents').select('id,storage_path,review_status').eq('application_id',appId).eq('document_type',type);if(oldDocsError)throw oldDocsError;if((oldDocs??[]).some((doc:any)=>doc.review_status==='approved'))throw new Error('This document has already been approved. Contact PURCHII support if it needs correction.');for(const doc of oldDocs??[]){const {error:removeError}=await client.storage.from('seller-documents').remove([doc.storage_path]);if(removeError)throw removeError;const {error:deleteError}=await client.from('seller_application_documents').delete().eq('id',doc.id);if(deleteError)throw deleteError;}const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');path=user.id+'/'+appId+'/'+type+'-'+Date.now()+'-'+safeName;const {error:uploadError}=await client.storage.from('seller-documents').upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {error:recordError}=await client.from('seller_application_documents').insert({application_id:appId,user_id:user.id,document_type:type,file_name:file.name,storage_path:path});if(recordError){await client.storage.from('seller-documents').remove([path]);throw recordError;}setUploadedDocuments(current=>({...current,[type]:file.name}));setForm(current=>{const next={...current,documents:[...new Set([...current.documents,type])]};writeStorage('purchii-seller-application',next);return next;});}catch(err){setError(err instanceof Error?err.message:'Document upload failed.');}finally{setUploadingDocument('');}};
  const update=(key:keyof Application,value:string|boolean|string[])=>{setForm(current=>{const next={...current,[key]:value};writeStorage('purchii-seller-application',next);return next;});setError('');};
  const toggleDocument=(item:string)=>update('documents',form.documents.includes(item)?form.documents.filter(value=>value!==item):[...form.documents,item]);
  const next=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(step===1&&(!form.seller.trim()||!form.store.trim()||!form.phone.trim()||!form.location.trim())){setError('Please add your name, store name, phone number and business location.');return;}
    if(step===3&&(!form.payout||!form.acceptedTerms)){setError('Choose a payout preference and accept the seller responsibilities.');return;}
    if(step===1&&supabaseConfigured){try{await ensureApplication();}catch(err){setError(err instanceof Error?err.message:'Unable to save seller details.');return;}}
    if(step===2&&supabaseConfigured&&(!uploadedDocuments.nrc||!uploadedDocuments.proof_of_address)){setError('Upload your NRC and proof of business address before continuing.');return;}
    if(step<4){setStep(step+1);return;}
    setSaving(true);
    try {
      let status='Draft · not submitted';
      const client=supabase;
      if(supabaseConfigured&&client){
        const {data:{user},error:userError}=await client.auth.getUser();
        if(userError)throw userError;
        if(!user){setError('Please sign in to submit a seller application.');setSaving(false);return;}
        const appId=await ensureApplication();
        const {error:submitError}=await client.from('seller_applications').update({document_status:'submitted',payout_preference:form.payout}).eq('id',appId).eq('user_id',user.id);
        if(submitError)throw submitError;
        status='Submitted for review';
      }
      const submitted={...form,status};
      writeStorage('purchii-seller-application',submitted);
      navigate('/seller-portal');
    } catch(err) {
      setError(err instanceof Error?err.message:'Unable to save your seller application.');
    } finally {
      setSaving(false);
    }
  };
  return <PageContainer className="onboarding-page"><Link className="back-link" to="/sell"><ArrowLeft size={15}/> Seller registration</Link>
    <div className="onboarding-header"><div><p className="eyebrow">Seller application</p><h1>Start with the basics.</h1><p>{supabaseConfigured?'Your application and verification files are saved securely. PURCHII reviews them before activating your store.':'Your application is saved in this browser. It is not sent to a live marketplace database until secure seller accounts are connected.'}</p></div><span className="status-pill">{form.status}</span></div>
    <div className="onboarding-layout"><aside className="onboarding-nav">{['Business details','Documents checklist','Payout preference','Ready to list'].map((label,index)=><button className={step===index+1?'is-active':step>index+1?'is-complete':''} type="button" onClick={()=>setStep(index+1)} disabled={index+1>step} key={label}><b>{step>index+1?<Check size={14}/>:String(index+1).padStart(2,'0')}</b>{label}</button>)}</aside>
      <form className="onboarding-form" onSubmit={next}><p className="eyebrow">Step 0{step} of 04</p>
        {step===1&&<><h2>Tell us about your shop.</h2><div className="field-grid"><Field label="Your name" value={form.seller} onChange={v=>update('seller',v)} placeholder="Full name"/><Field label="Store name" value={form.store} onChange={v=>update('store',v)} placeholder="Business or store name"/></div><div className="field-grid"><Field label="Phone number" value={form.phone} onChange={v=>update('phone',v)} placeholder="+260 97 000 0000"/><Field label="Email address (optional)" value={form.email} onChange={v=>update('email',v)} placeholder="you@example.com"/></div><Field label="Business location (town and province)" value={form.location} onChange={v=>update('location',v)} placeholder="Kitwe, Copperbelt"/><Field label="What do you sell?" value={form.description} onChange={v=>update('description',v)} placeholder="Describe your products or dealership."/></>}
        {step===2&&<><h2>Upload your verification documents.</h2><p className="panel-lede">These files are stored in a private PURCHII bucket. Only you and authorised marketplace administrators can access them. PDF, JPG or PNG · maximum 10 MB each.</p>{([{key:'nrc',label:'National Registration Card (NRC)',required:true},{key:'proof_of_address',label:'Proof of business or residential address',required:true},{key:'pacra',label:'PACRA business registration (if registered)',required:false},{key:'dealership_authority',label:'Dealership or product authority (where relevant)',required:false}] as const).map(doc=><label className="field" key={doc.key}><span>{doc.label}{doc.required?' · Required':''}</span><input type="file" accept="application/pdf,image/jpeg,image/png" disabled={uploadingDocument===doc.key} onChange={event=>{const file=event.target.files?.[0];if(file)void uploadDocument(file,doc.key);event.currentTarget.value='';}}/><small>{uploadedDocuments[doc.key]?'Uploaded: '+uploadedDocuments[doc.key]:uploadingDocument===doc.key?'Uploading securely…':'No document uploaded yet'}</small></label>)}</>}
        {step===3&&<><h2>Choose a preferred payout channel.</h2><p className="panel-lede">This is a preference only. Never enter a mobile-money PIN, bank password or account credentials here.</p><div className="payment-options">{['Airtel Money','MTN MoMo','Bank transfer'].map(item=><button className={form.payout===item?'is-selected':''} type="button" key={item} onClick={()=>update('payout',item)}><span className="payment-mark">{item==='Airtel Money'?'A':item==='MTN MoMo'?'M':'B'}</span><span><strong>{item}</strong><small>Preference only · not connected</small></span></button>)}</div><label className="check-row"><input type="checkbox" checked={form.acceptedTerms} onChange={e=>update('acceptedTerms',e.target.checked)}/>I agree to provide accurate listings, honour stated prices and delivery commitments, and follow marketplace rules.</label></>}
        {step===4&&<><h2>Your seller workspace is ready.</h2><p className="panel-lede">{supabaseConfigured?'Your application and documents will be submitted for review. Your store is not approved or published until an administrator completes verification.':'Your application will be saved as a local draft in this preview. You can prepare product and vehicle listing drafts, but nothing is published and no seller verification is granted automatically.'}</p><div className="settings-notice"><Store size={18}/><div><strong>{form.store||'Your store'}</strong><p>{form.location} · {Object.keys(uploadedDocuments).length} document(s) uploaded.</p></div></div></>}
        {error&&<p className="form-error">{error}</p>}
        <div className="onboarding-actions"><button className="button button-light" type="button" onClick={()=>{writeStorage('purchii-seller-application',form);navigate('/sell');}}>Save and exit</button><button className="button button-copper" type="submit" disabled={saving}>{saving?'Saving…':step===4?'Save application':'Save and continue'} <ArrowUpRight size={16}/></button></div>
      </form>
    </div>
  </PageContainer>;
}

function SellerPortalRoutes() { return <Routes><Route path="*" element={<SellerPortal />} /></Routes>; }
function SellerPortal() { const location = useLocation(); const path = location.pathname; const [access,setAccess]=useState<'checking'|'allowed'|'pending'|'denied'|'unavailable'>('checking'); useEffect(()=>{let active=true;const check=async()=>{if(!supabaseConfigured||!supabase){setAccess('unavailable');return;}try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user){if(active)setAccess('denied');return;}const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(profileError)throw profileError;const {data:store,error:storeError}=await supabase.from('stores').select('id,status').eq('owner_id',user.id).maybeSingle();if(storeError)throw storeError;if(active)setAccess(profile?.role==='seller'&&store?.status==='active'?'allowed':'pending');}catch{if(active)setAccess('denied');}};void check();return()=>{active=false;};},[]); const view = path.includes('/products/new') ? 'new-product' : path.includes('/products') ? 'products' : path.includes('/orders') ? 'orders' : path.includes('/analytics') ? 'analytics' : path.includes('/payouts') ? 'payouts' : path.includes('/settings') ? 'settings' : 'dashboard'; if(access==='checking')return <PageContainer><p className="panel-lede">Checking seller access…</p></PageContainer>; if(access==='pending')return <PageContainer><EmptyState title="Your seller store is not active yet." text="The seller workspace opens after PURCHII reviews and approves your application and documents." action={<Link className="button button-dark" to="/sell/onboarding">View seller application</Link>} /></PageContainer>; if(access!=='allowed')return <PageContainer><EmptyState title={access==='unavailable'?'Seller access is unavailable.':'Sign in to continue.'} text={access==='unavailable'?'The secure PURCHII account service is not connected.':'The seller workspace requires an approved seller account.'} action={<Link className="button button-dark" to="/account/sign-in">Sign in</Link>} /></PageContainer>; return <SellerLayout><div className="seller-portal-content">{view === 'dashboard' && <SellerDashboard />} {view === 'products' && <SellerProducts />} {view === 'new-product' && <NewSellerProduct />} {view === 'orders' && <SellerOrders />} {view === 'analytics' && <SellerAnalytics />} {view === 'payouts' && <SellerPayouts />} {view === 'settings' && <SellerSettings />}</div></SellerLayout>; }

function SellerLayout({ children }: { children: ReactNode }) { const [open, setOpen] = useState(false); const navigate=useNavigate(); const navItems = [['/seller-portal', 'Dashboard', LayoutDashboard], ['/seller-portal/products', 'Products', Package], ['/seller-portal/orders', 'Orders', ClipboardList], ['/seller-portal/analytics', 'Analytics', BarChart3], ['/seller-portal/payouts', 'Payouts', Wallet], ['/seller-portal/settings', 'Store settings', Settings]] as const; return <div className="workspace-shell seller-workspace"><aside className={`workspace-sidebar ${open ? 'is-open' : ''}`}><div className="workspace-brand"><Link className="wordmark" to="/">PURCHII<span>.</span></Link><span>SELLER PORTAL</span></div><nav>{navItems.map(([to, label, Icon]) => <Link to={to} key={to}><Icon size={17} /> {label}</Link>)}</nav><div className="workspace-sidebar-bottom"><Link to="/"><ExternalLink size={16} /> View marketplace</Link><button type="button" onClick={async()=>{if(supabase)await supabase.auth.signOut();navigate('/account/sign-in');}}>Sign out</button></div></aside><main className="workspace-main"><header className="workspace-header"><button className="workspace-menu" type="button" onClick={() => setOpen(!open)}><Menu size={20} /></button><div><p className="eyebrow">Seller portal · Local preview</p><h1>{readStorage<{store:string}>('purchii-seller-application',{store:''}).store || 'Your seller workspace'}</h1></div><div className="workspace-header-actions"><button type="button" disabled title="Notifications will be available when connected.">Notifications</button><div className="workspace-avatar">MS</div></div></header>{children}</main></div>; }

function SellerDashboard() {
  const [store,setStore]=useState<any>(null);
  const [stats,setStats]=useState({products:0,drafts:0,published:0,orders:0,awaiting:0,sales:0});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Sign in to access your seller dashboard.');const {data:currentStore,error:storeError}=await supabase.from('stores').select('id,name,slug,status,town').eq('owner_id',user.id).eq('status','active').maybeSingle();if(storeError)throw storeError;if(!currentStore)throw new Error('Your seller store is not active yet.');const [productResult,orderResult]=await Promise.all([supabase.from('products').select('id,status',{count:'exact'}).eq('store_id',currentStore.id),supabase.from('order_sellers').select('seller_status,orders(id,order_items(store_id,quantity,unit_price_zmw))').eq('store_id',currentStore.id)]);if(productResult.error)throw productResult.error;if(orderResult.error)throw orderResult.error;const productRows=productResult.data??[];const orderRows=orderResult.data??[];let sales=0;for(const link of orderRows as any[]){for(const item of link.orders?.order_items??[]){if(item.store_id===currentStore.id)sales+=Number(item.unit_price_zmw)*Number(item.quantity);}}if(active){setStore(currentStore);setStats({products:productRows.length,drafts:productRows.filter((item:any)=>['draft','pending_review'].includes(item.status)).length,published:productRows.filter((item:any)=>item.status==='published').length,orders:orderRows.length,awaiting:orderRows.filter((item:any)=>item.seller_status!=='delivered').length,sales});}}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load seller dashboard.');}finally{if(active)setLoading(false);}};void load();return()=>{active=false;};},[]);
  return <><div className="workspace-actions"><div><p className="eyebrow">Live seller overview</p><h2>{store?store.name+' at a glance.':'Your store.'}</h2><p className="workspace-lede">Your live catalogue, order assignments and sales totals from PURCHII.</p></div><div className="workspace-action-buttons">{store&&<Link className="button button-light" to={'/seller/'+store.slug}>View storefront <ExternalLink size={15}/></Link>}<Link className="button button-copper" to="/seller-portal/products/new"><Plus size={17}/> Add product</Link></div></div>{error&&<p className="form-error">{error}</p>}<div className="stats-grid"><PortalStat label="Recorded item sales" value={loading?'…':formatPrice(stats.sales)} delta="Your store's ordered items" icon={<Wallet size={19}/>}/><PortalStat label="Customer orders" value={loading?'…':String(stats.orders)} delta="Orders assigned to your store" icon={<ClipboardList size={19}/>}/><PortalStat label="Published listings" value={loading?'…':String(stats.published)} delta={stats.drafts+' draft or pending review'} icon={<Package size={19}/>}/><PortalStat label="Awaiting fulfilment" value={loading?'…':String(stats.awaiting)} delta="Your outstanding order updates" icon={<Truck size={19}/>}/></div><div className="admin-queues"><QueueCard title="Manage products" count={String(stats.products)} text="Update your listings, prices and available stock." to="/seller-portal/products" icon={<Package size={20}/>}/><QueueCard title="Customer orders" count={String(stats.orders)} text="Accept orders and update fulfilment for your store." to="/seller-portal/orders" icon={<ClipboardList size={20}/>}/><QueueCard title="Sales analytics" count={formatPrice(stats.sales)} text="Review the value of items ordered from your store." to="/seller-portal/analytics" icon={<BarChart3 size={20}/>}/></div></>;
}

function SellerProducts() {
  const [sellerProducts,setSellerProducts]=useState<Product[]>(()=>readStorage<Product[]>('purchii-seller-products',[]));
  const [error,setError]=useState('');
  const [importing,setImporting]=useState(false);
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase)return;try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user)return;const {data:store,error:storeError}=await supabase.from('stores').select('id,name,town').eq('owner_id',user.id).eq('status','active').maybeSingle();if(storeError)throw storeError;if(!store)return;const {data,error:productsError}=await supabase.from('products').select('id,title,description,category,subcategory,price_zmw,quantity_available,condition,status,attributes,product_images(storage_path,sort_order)').eq('store_id',store.id).neq('status','archived').order('created_at',{ascending:false});if(productsError)throw productsError;const rows=(data??[]).map((row:any)=>{const photo=(row.product_images??[]).sort((a:any,b:any)=>a.sort_order-b.sort_order)[0];const image=photo?.storage_path?supabase!.storage.from('product-images').getPublicUrl(photo.storage_path).data.publicUrl:images.boutique;return {id:parseInt(String(row.id).replace(/-/g,'').slice(0,8),16),remoteId:row.id,name:row.title,sellerId:store.id,seller:store.name,town:store.town,category:row.category,subcategory:row.subcategory??'Listing',price:Number(row.price_zmw),image,secondaryImage:image,note:'Seller listing',stock:row.quantity_available,verified:false,condition:row.condition==='pre_owned'?'Pre-owned':row.condition==='refurbished'?'Pre-owned':'New',description:row.description,variations:row.attributes?.variations??[],rating:0,reviews:0,delivery:'Seller to confirm before purchase',returnPolicy:'Seller policy to be confirmed.'} as Product;});if(active){setSellerProducts(rows);writeStorage('purchii-seller-products',rows);}}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load your live seller inventory.');}};void load();return()=>{active=false;};},[]);
  const update=async(id:number,key:'price'|'stock',value:number)=>{const product=sellerProducts.find(item=>item.id===id);const client=supabase;if(product?.remoteId&&client){const patch=key==='price'?{price_zmw:Math.max(0,value)}:{quantity_available:Math.max(0,value)};const {error:remoteError}=await client.from('products').update(patch).eq('id',product.remoteId);if(remoteError){setError(remoteError.message);return;}}const next=sellerProducts.map(item=>item.id===id?{...item,[key]:Math.max(0,value)}:item);setSellerProducts(next);writeStorage('purchii-seller-products',next);setError('');};
  const archive=async(id:number)=>{const product=sellerProducts.find(item=>item.id===id);const client=supabase;if(product?.remoteId&&client){const {error:remoteError}=await client.rpc('archive_seller_listing',{p_product_id:product.remoteId});if(remoteError){setError(remoteError.message);return;}}const next=sellerProducts.filter(item=>item.id!==id);setSellerProducts(next);writeStorage('purchii-seller-products',next);setError('');};
  const downloadTemplate=()=>{const csv='name,category,price_zmw,quantity,description,condition\\nExample Samsung Phone,Phones & Technology,4500,5,128GB unlocked handset,new';const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='purchii-seller-upload-template.csv';link.click();URL.revokeObjectURL(url);};
  const parseCsv=(text:string)=>{const rows:string[][]=[];let row:string[]=[];let cell='';let quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===','&&!quoted){row.push(cell.trim());cell='';}else if((ch==='\\n'||ch==='\\r')&&!quoted){if(ch==='\\r'&&text[i+1]==='\\n')i++;row.push(cell.trim());if(row.some(value=>value!==''))rows.push(row);row=[];cell='';}else cell+=ch;}row.push(cell.trim());if(row.some(value=>value!==''))rows.push(row);return rows;};
  const importCsv=async(file:File)=>{setError('');if(!supabase||!supabaseConfigured){setError('Live seller imports are not enabled. Sign-in and the dedicated PURCHII backend are required; no local-only import will be presented as published.');return;}if(file.size>5*1024*1024){setError('CSV must be smaller than 5 MB.');return;}setImporting(true);try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Sign in to your seller account before importing products.');const {data:store,error:storeError}=await supabase.from('stores').select('id').eq('owner_id',user.id).eq('status','active').maybeSingle();if(storeError)throw storeError;if(!store)throw new Error('Only approved, active sellers can import listings.');const rows=parseCsv(await file.text());if(rows.length<2)throw new Error('The CSV has a header row but no product rows.');const headers=rows[0].map(value=>value.toLowerCase().replace(/\\s+/g,'_'));const required=['name','category','price_zmw','quantity','description'];const missing=required.filter(key=>!headers.includes(key));if(missing.length)throw new Error('Missing required CSV columns: '+missing.join(', '));const at=(row:string[],key:string)=>row[headers.indexOf(key)]??'';const allowed=new Set(categories.map(category=>category.name));const payload=rows.slice(1).map((row,index)=>{const name=at(row,'name');const category=at(row,'category');const price=Number(at(row,'price_zmw'));const quantity=Number(at(row,'quantity'));const description=at(row,'description');const condition=(at(row,'condition')||'new').toLowerCase().replace('-','_');if(!name||!allowed.has(category)||category==='Cars & Vehicles'||!Number.isFinite(price)||price<=0||!Number.isInteger(quantity)||quantity<0||!description)throw new Error('Row '+(index+2)+' is invalid. Check name, category, positive price, whole-number quantity and description. Vehicle listings must use the vehicle form so required vehicle details are captured.');const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)+'-'+Date.now().toString(36)+'-'+index;return {store_id:store.id,title:name,slug,description,category,price_zmw:price,quantity_available:quantity,condition:['new','pre_owned','refurbished'].includes(condition)?condition:'new',status:'draft',is_featured:false,published_at:null,attributes:{source:'seller_csv_import'}};});const {data:created,error:insertError}=await supabase.from('products').insert(payload).select('id,title,category,price_zmw,quantity_available');if(insertError)throw insertError;const imported=(created??[]).map((item,index)=>({id:Date.now()+index,remoteId:item.id,name:item.title,sellerId:store.id,seller:'Your store',town:'Zambia',category:item.category,subcategory:'Imported listing',price:Number(item.price_zmw),image:images.boutique,secondaryImage:images.boutique,note:'Seller CSV import',stock:item.quantity_available,verified:false,condition:'New' as const,description:'Seller-provided listing awaiting PURCHII review.',variations:[],rating:0,reviews:0,delivery:'Seller to confirm before purchase',returnPolicy:'Seller policy to be confirmed.'}));const next=[...sellerProducts,...imported];setSellerProducts(next);writeStorage('purchii-seller-products',next);}catch(err){setError(err instanceof Error?err.message:'CSV import failed.');}finally{setImporting(false);}};
  const exportCsv=()=>{const rows=[['Product','Category','Price ZMW','Stock','Status'],...sellerProducts.map(product=>[product.name,product.category,String(product.price),String(product.stock),'Draft'])];const csv=rows.map(row=>row.map(value=>'"'+value.replace(/"/g,'""')+'"').join(',')).join('\\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='purchii-inventory-drafts.csv';link.click();URL.revokeObjectURL(url);};
  return <><div className="workspace-actions"><div><p className="eyebrow">Your catalogue</p><h2>Products and inventory</h2><p className="workspace-lede">You control your own catalogue. Add products one by one or upload your own CSV. Every imported listing starts as a draft and is reviewed before publication.</p></div><Link className="button button-copper" to="/seller-portal/products/new"><Plus size={17}/> Add product</Link></div>
    {error&&<p className="form-error">{error}</p>}<div className="workspace-card table-card"><div className="table-toolbar"><span>{sellerProducts.length} saved listing(s) · draft until approved</span><div className="workspace-action-buttons"><button className="text-button" type="button" onClick={downloadTemplate}>CSV template <Download size={15}/></button><label className="text-button" style={{cursor:importing?'wait':'pointer'}}> {importing?'Importing…':'Upload your CSV'} <input type="file" accept=".csv,text/csv" disabled={importing} onChange={event=>{const file=event.target.files?.[0];if(file)void importCsv(file);event.currentTarget.value='';}} style={{display:'none'}}/></label><button className="text-button" type="button" onClick={exportCsv} disabled={!sellerProducts.length}>Export CSV <Download size={15}/></button></div></div>
      {sellerProducts.length ? <div className="seller-product-table"><div className="table-head"><span>Product</span><span>Price (ZMW)</span><span>Stock</span><span>Status</span><span/></div>{sellerProducts.map(product=><div className="table-row" key={product.id}><div className="table-product"><img src={product.image} alt=""/><span><strong>{product.name}</strong><small>{product.category}</small></span></div><label className="inventory-edit"><span className="sr-only">Price in kwacha</span><input aria-label={'Price for '+product.name} type="number" min="0" value={product.price} onChange={e=>update(product.id,'price',Number(e.target.value))}/></label><label className="inventory-edit"><span className="sr-only">Stock quantity</span><input aria-label={'Stock for '+product.name} type="number" min="0" value={product.stock} onChange={e=>update(product.id,'stock',Number(e.target.value))}/></label><span><b className="table-status">Draft</b></span><span className="row-actions"><button type="button" onClick={()=>archive(product.id)} aria-label={'Remove '+product.name} title="Remove draft"><Trash2 size={15}/></button></span></div>)}</div> : <EmptyState title="No listings yet." text="Add a product or upload your own CSV. Imported listings are private drafts until reviewed." action={<Link className="button button-copper" to="/seller-portal/products/new">Create first listing</Link>}/>}
    </div>
  </>;
}

function NewSellerProduct() {
  const navigate = useNavigate();
  const application = readStorage<{seller:string;store:string;phone:string;email:string;location:string;description:string}>('purchii-seller-application', {seller:'',store:'',phone:'',email:'',location:'',description:''});
  const [form, setForm] = useState({ name:'', price:'', stock:'1', category:'', description:'', make:'Toyota', model:'', year:'2020', mileage:'', fuel:'Petrol', transmission:'Automatic', bodyType:'Sedan', engineCapacity:'', colour:'', sizes:'', colours:'', condition:'New', imageUrl:'' });
  const [error, setError] = useState('');
  const [uploading,setUploading]=useState(false);
  const [imagePath,setImagePath]=useState('');
  const update = (key: string, value: string) => { if(key==='imageUrl'&&!uploading)setImagePath(''); setForm(current => ({...current,[key]:value})); };
  const uploadImage = async (file:File) => {
    setError('');
    const client=supabase;
    if(!client||!supabaseConfigured){setError('Secure image uploads are waiting for the dedicated PURCHII storage connection.');return;}
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){setError('Choose a JPG, PNG or WebP image under 10 MB.');return;}
    setUploading(true);
    try{
      const {data:{user},error:userError}=await client.auth.getUser();
      if(userError)throw userError;
      if(!user)throw new Error('Sign in before uploading a seller image.');
      const {data:store,error:storeError}=await client.from('stores').select('id').eq('owner_id',user.id).eq('status','active').maybeSingle();
      if(storeError)throw storeError;
      if(!store)throw new Error('Your seller store must be approved before uploading listing images.');
      const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
      const path=user.id+'/'+Date.now()+'-'+safeName;
      const {error:uploadError}=await client.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:false});
      if(uploadError)throw uploadError;
      const {data}=client.storage.from('product-images').getPublicUrl(path);
      setImagePath(path);
      update('imageUrl',data.publicUrl);
    }catch(err){setError(err instanceof Error?err.message:'Image upload failed.');}
    finally{setUploading(false);}
  };
  const isVehicle = form.category === 'Cars & Vehicles';
  const sizeOptions=[...new Set(form.sizes.split(',').map(value=>value.trim()).filter(Boolean))];
  const colourOptions=[...new Set(form.colours.split(',').map(value=>value.trim()).filter(Boolean))];
  const variations=isVehicle?[]:[...(sizeOptions.length?[{label:'Size',options:sizeOptions}]:[]),...(colourOptions.length?[{label:'Colour',options:colourOptions}]:[])];
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((supabaseConfigured&&form.imageUrl.trim()&&!imagePath) || !form.name.trim() || !form.category || !Number.isFinite(Number(form.price)) || Number(form.price) <= 0 || !form.description.trim() || !Number.isFinite(Number(form.stock)) || Number(form.stock) < 0 || (form.imageUrl.trim() && !/^https?:\/\//i.test(form.imageUrl.trim())) || (isVehicle && (!form.make.trim() || !form.model.trim() || !Number.isInteger(Number(form.year)) || Number(form.year) < 1950 || Number(form.year) > 2100 || (form.mileage.trim() && (!Number.isFinite(Number(form.mileage)) || Number(form.mileage) < 0)))) ) {
      setError(supabaseConfigured&&form.imageUrl.trim()&&!imagePath?'Upload images through the secure image uploader when the PURCHII backend is enabled.':'Check the product title, price, stock, image URL and required vehicle details.'); return;
    }
    if(!application.store.trim()){setError('Complete your seller application and add a store name before creating a listing draft.');return;}
    const sellerName = application.store;
    const sellerId = sellerName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'my-store';
    const image = form.imageUrl.trim() || (isVehicle ? images.car : images.boutique);
    let remoteId:string|undefined;
    const client=supabase;
    if(supabaseConfigured&&client){
      try{
        const {data:{user},error:userError}=await client.auth.getUser();
        if(userError)throw userError;
        if(user){
          const {data:store,error:storeError}=await client.from('stores').select('id').eq('owner_id',user.id).eq('status','active').maybeSingle();
          if(storeError)throw storeError;
          if(store){
            const slug=form.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)+'-'+Date.now().toString().slice(-6);
            const {data:created,error:createError}=await client.from('products').insert({
              store_id:store.id,title:form.name.trim(),slug,description:form.description.trim(),
              category:form.category,subcategory:isVehicle?'Cars':null,price_zmw:Number(form.price),
              quantity_available:Number(form.stock),condition:form.condition.toLowerCase().replace('-','_'),attributes:{variations},
              status:'draft',is_featured:false,published_at:null
            }).select('id').single();
            if(createError)throw createError;
            remoteId=created.id;
            try{
              if(isVehicle){
                const {error:vehicleError}=await client.from('vehicle_details').insert({
                  product_id:remoteId,make:form.make.trim(),model:form.model.trim(),year:Number(form.year),
                  mileage_km:form.mileage?Number(form.mileage):null,
                  fuel_type:form.fuel.toLowerCase(),transmission:form.transmission.toLowerCase(),
                  body_type:form.bodyType,engine_capacity:form.engineCapacity.trim()||null,
                  colour:form.colour.trim()||null,viewing_town:application.location.split(',')[0].trim()||'Zambia'
                });
                if(vehicleError)throw vehicleError;
              }
              if(imagePath){
                const {error:imageError}=await client.from('product_images').insert({product_id:remoteId,storage_path:imagePath,alt_text:form.name.trim(),sort_order:0});
                if(imageError)throw imageError;
              }
            }catch(detailError){
              await client.from('products').delete().eq('id',remoteId);
              throw detailError;
            }
          }
        }
      }catch(remoteError){
        if(imagePath)await client.storage.from('product-images').remove([imagePath]);
        setError(remoteError instanceof Error?remoteError.message:'Unable to sync this draft to PURCHII.');
        return;
      }
    }
    const newProduct: Product = {
      id: Date.now(), remoteId, storagePath:imagePath||undefined, name: form.name.trim(), sellerId, seller: sellerName,
      town: application.location || 'Zambia', category: form.category,
      subcategory: isVehicle ? 'Cars' : 'New listing', price: Number(form.price),
      image, secondaryImage: image, note: isVehicle ? form.year + ' · ' + form.transmission + ' · ' + form.fuel : 'Seller listing',
      stock: Math.max(0, Number(form.stock) || 0), verified: false, condition: form.condition as 'New'|'Pre-owned',
      description: form.description.trim(), variations, rating: 0, reviews: 0,
      delivery: isVehicle ? 'Viewing and collection arranged with seller' : 'Seller to confirm before purchase',
      returnPolicy: isVehicle ? 'Vehicle sale subject to independent inspection and written agreement.' : 'Seller policy to be confirmed before purchase.',
      ...(remoteId?{remoteId}:{}),...(imagePath?{storagePath:imagePath}:{}),
      ...(isVehicle ? { vehicle: { make: form.make.trim(), model: form.model.trim(), year: Number(form.year), mileageKm: form.mileage ? Number(form.mileage) : null, fuel: form.fuel as 'Petrol'|'Diesel'|'Hybrid'|'Electric'|'Other', transmission: form.transmission as 'Manual'|'Automatic'|'CVT'|'Other', bodyType: form.bodyType, ...(form.engineCapacity.trim()?{engineCapacity:form.engineCapacity.trim()}:{}), ...(form.colour.trim()?{colour:form.colour.trim()}:{}) } } : {})
    };
    const current = readStorage<Product[]>('purchii-seller-products', []);
    writeStorage('purchii-seller-products', [...current, newProduct]);
    writeStorage('purchii-listing-status', {...readStorage<Record<number,string>>('purchii-listing-status',{}),[newProduct.id]:remoteId?'Draft · synced to PURCHII, awaiting review':'Draft · local only'});
    navigate('/seller-portal/products');
  };
  return <>
    <Link className="back-link" to="/seller-portal/products"><ArrowLeft size={15}/> Back to products</Link>
    <div className="workspace-actions"><div><p className="eyebrow">Catalogue</p><h2>Add a product</h2><p className="workspace-lede">Listings created here are saved locally as drafts. They are not published to customers.</p></div><span className="status-pill">Draft listing</span></div>
    <form className="workspace-card product-editor" onSubmit={submit}>
      <div className="editor-grid"><div className="image-upload"><Plus size={22}/><strong>Product image</strong><span>Paste a direct image URL below. Secure uploads will be enabled with the dedicated storage backend.</span></div>
      <div>
        <Field label="Product name" value={form.name} onChange={v=>update('name',v)} placeholder="What are you selling?"/>
        <div className="field-grid"><Field label="Price in ZMW" value={form.price} onChange={v=>update('price',v)} placeholder="e.g. 2500"/><Field label="Quantity available" value={form.stock} onChange={v=>update('stock',v)} placeholder="1"/></div>
        <label className="field"><span>Category</span><select required value={form.category} onChange={e=>update('category',e.target.value)}><option value="">Choose a category</option>{categories.map(category=><option value={category.name} key={category.name}>{category.name}</option>)}</select></label><label className="field"><span>Condition</span><select value={form.condition} onChange={e=>update('condition',e.target.value)}>{['New','Pre-owned','Refurbished'].map(value=><option key={value}>{value}</option>)}</select></label>{!isVehicle&&<section className="variation-editor"><p className="eyebrow">Product options · optional</p><div className="field-grid"><Field label="Sizes (comma-separated)" value={form.sizes} onChange={v=>update('sizes',v)} placeholder="S, M, L, XL"/><Field label="Colours (comma-separated)" value={form.colours} onChange={v=>update('colours',v)} placeholder="Black, White, Blue"/></div><p className="prototype-note">Customers choose these options before adding the item to their bag.</p></section>}
        <Field label="Product image URL (optional)" value={form.imageUrl} onChange={v=>update('imageUrl',v)} placeholder="https://..."/><label className="field"><span>Or upload a product image</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={!supabaseConfigured||uploading} onChange={event=>{const file=event.target.files?.[0];if(file)void uploadImage(file);}}/></label><p className="prototype-note">{uploading?'Uploading image…':supabaseConfigured?'Uploads require a signed-in seller and the configured product-images bucket.':'Secure uploads are disabled until the dedicated PURCHII backend is confirmed.'}</p>
        <label className="field"><span>Description</span><textarea value={form.description} onChange={e=>update('description',e.target.value)} placeholder="Describe condition, features and what is included."/></label>
      </div></div>
      {isVehicle && <section className="vehicle-editor"><p className="eyebrow">Vehicle details · required</p><div className="field-grid"><Field label="Make" value={form.make} onChange={v=>update('make',v)} placeholder="Toyota"/><Field label="Model" value={form.model} onChange={v=>update('model',v)} placeholder="Corolla"/></div><div className="field-grid"><Field label="Year" value={form.year} onChange={v=>update('year',v)} placeholder="2020"/><Field label="Mileage (km)" value={form.mileage} onChange={v=>update('mileage',v)} placeholder="85000"/></div><div className="field-grid"><label className="field"><span>Fuel</span><select value={form.fuel} onChange={e=>update('fuel',e.target.value)}>{['Petrol','Diesel','Hybrid','Electric','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field"><span>Transmission</span><select value={form.transmission} onChange={e=>update('transmission',e.target.value)}>{['Automatic','Manual','CVT','Other'].map(x=><option key={x}>{x}</option>)}</select></label></div><Field label="Body type" value={form.bodyType} onChange={v=>update('bodyType',v)} placeholder="Sedan, SUV, pickup..."/><div className="field-grid"><Field label="Engine capacity (optional)" value={form.engineCapacity} onChange={v=>update('engineCapacity',v)} placeholder="e.g. 2.0L"/><Field label="Colour (optional)" value={form.colour} onChange={v=>update('colour',v)} placeholder="White"/></div><p className="prototype-note">Vehicle listings must be independently inspected and ownership documents checked before any deposit. This draft does not verify the vehicle or seller.</p></section>}
      {error && <p className="form-error">{error}</p>}
      <div className="editor-footer"><span>Saved in this browser · not published</span><button className="button button-copper" type="submit">Save as draft <Check size={16}/></button></div>
    </form>
  </>;
}

function SellerOrders() {
  const [storeId,setStoreId]=useState('');
  const [orders,setOrders]=useState<DemoOrder[]>([]);
  const [liveOrderIds,setLiveOrderIds]=useState<Record<string,string>>({});
  const [sellerStatuses,setSellerStatuses]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [updating,setUpdating]=useState('');
  const statusLabels:Record<string,string>={new:'Order placed',accepted:'Accepted',processing:'Processing',ready_for_pickup:'Ready for pickup',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled',disputed:'Disputed'};
  const nextStatus:Record<string,string>={new:'accepted',accepted:'processing',processing:'ready_for_pickup',ready_for_pickup:'shipped',shipped:'delivered'};
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setLoading(false);setError('Live order management is not connected.');return;}try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Sign in to view your store orders.');const {data:store,error:storeError}=await supabase.from('stores').select('id').eq('owner_id',user.id).eq('status','active').maybeSingle();if(storeError)throw storeError;if(!store)throw new Error('An approved active store is required.');const {data,error:queryError}=await supabase.from('order_sellers').select('order_id,store_id,seller_status,orders(id,order_number,status,total_zmw,payment_method,delivery_address,created_at,order_items(product_title,unit_price_zmw,quantity,selected_variations,store_id,products(product_images(storage_path))))').eq('store_id',store.id).order('updated_at',{ascending:false});if(queryError)throw queryError;const mapped=(data??[]).map((row:any)=>{const order=row.orders;if(!order)return null;const items=(order.order_items??[]).filter((item:any)=>item.store_id===store.id).map((item:any)=>{const path=item.products?.product_images?.[0]?.storage_path;const image=path?supabase!.storage.from('product-images').getPublicUrl(path).data.publicUrl:images.boutique;return {name:item.product_title,quantity:Number(item.quantity),price:Number(item.unit_price_zmw),image,sellerId:store.id,selectedVariations:item.selected_variations??{}};});if(!items.length)return null;const address=order.delivery_address??{};const status=statusLabels[row.seller_status]??row.seller_status;return {id:order.order_number,placedAt:new Date(order.created_at).toLocaleDateString('en-ZM',{day:'numeric',month:'long',year:'numeric'}),status,seller:'Your store',sellerId:store.id,sellerIds:[store.id],items,deliveryFee:0,total:items.reduce((sum:number,item:any)=>sum+item.price*item.quantity,0),address:address.address_line??'',city:address.town??'',province:address.province??'',payment:order.payment_method==='cash_on_delivery'?'Cash on delivery':order.payment_method};}).filter(Boolean) as DemoOrder[];const ids=Object.fromEntries((data??[]).filter((row:any)=>row.orders).map((row:any)=>[row.orders.order_number,row.order_id]));const statuses=Object.fromEntries((data??[]).filter((row:any)=>row.orders).map((row:any)=>[row.orders.order_number,row.seller_status]));if(active){setStoreId(store.id);setOrders(mapped);setLiveOrderIds(ids);setSellerStatuses(statuses);}}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load live store orders.');}finally{if(active)setLoading(false);}};void load();return()=>{active=false;};},[]);
  const advance=async(order:DemoOrder)=>{const current=sellerStatuses[order.id]??'new';const next=nextStatus[current];const orderId=liveOrderIds[order.id];if(!next||!orderId||!storeId)return;setUpdating(order.id);setError('');try{const {error:rpcError}=await supabase!.rpc('update_seller_order_status',{p_order_id:orderId,p_store_id:storeId,p_next_status:next});if(rpcError)throw rpcError;setSellerStatuses(old=>({...old,[order.id]:next}));setOrders(old=>old.map(item=>item.id===order.id?{...item,status:statusLabels[next]}:item));}catch(err){setError(err instanceof Error?err.message:'Could not update this order.');}finally{setUpdating('');}};
  return <><div className="workspace-actions"><div><p className="eyebrow">Fulfilment</p><h2>Orders</h2><p className="workspace-lede">Orders assigned to your store, with status changes saved to PURCHII and visible to customers.</p></div><span className="status-pill">{orders.length} live order(s)</span></div>{error&&<p className="form-error">{error}</p>}{loading?<p className="panel-lede">Loading your store orders…</p>:orders.length?<div className="seller-orders-list">{orders.map(order=>{const current=sellerStatuses[order.id]??'new';const next=nextStatus[current];const items=order.items;return <div className="seller-order-card" key={order.id}><div className="seller-order-main"><div className="order-number">{order.id}</div><div><strong>{items.map(formatOrderItem).join(', ')}</strong><span>{order.city}{order.province?', '+order.province:''} · {order.payment} · {formatPrice(order.total)}</span></div></div><span className="status-pill">{statusLabels[current]??current}</span><button className="button button-copper" type="button" disabled={!next||updating===order.id} onClick={()=>void advance(order)}>{updating===order.id?'Saving…':next? 'Update status':'Completed'} <ArrowUpRight size={15}/></button></div>;})}</div>:<EmptyState title="No live customer orders yet." text="Orders placed for your store will appear here. Seller updates are saved centrally and customers can see their progress." action={<Link className="button button-light" to="/seller-portal/products">Manage listings</Link>}/>}</>;
}

function SellerAnalytics() {
  const [stats,setStats]=useState({sales:0,orders:0,units:0,top:[] as {name:string;units:number;sales:number}[]});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Sign in to view seller analytics.');const {data:store,error:storeError}=await supabase.from('stores').select('id').eq('owner_id',user.id).eq('status','active').maybeSingle();if(storeError)throw storeError;if(!store)throw new Error('An active seller store is required.');const {data:links,error:linksError}=await supabase.from('order_sellers').select('order_id,orders(order_items(store_id,product_title,quantity,unit_price_zmw))').eq('store_id',store.id);if(linksError)throw linksError;const totals=new Map<string,{name:string;units:number;sales:number}>();let sales=0,units=0;for(const link of links??[]){for(const item of (link as any).orders?.order_items??[]){if(item.store_id!==store.id)continue;const qty=Number(item.quantity),value=qty*Number(item.unit_price_zmw);sales+=value;units+=qty;const current=totals.get(item.product_title)??{name:item.product_title,units:0,sales:0};current.units+=qty;current.sales+=value;totals.set(item.product_title,current);}}if(active)setStats({sales,orders:(links??[]).length,units,top:[...totals.values()].sort((a,b)=>b.sales-a.sales).slice(0,5)});}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load seller analytics.');}finally{if(active)setLoading(false);}};void load();return()=>{active=false;};},[]);
  return <><div className="workspace-actions"><div><p className="eyebrow">Live performance</p><h2>Understand your activity.</h2><p className="workspace-lede">Sales and order metrics are calculated from your store's own order items.</p></div><span className="status-pill">Live seller analytics</span></div>{error&&<p className="form-error">{error}</p>}<div className="stats-grid"><PortalStat label="Recorded item sales" value={loading?'…':formatPrice(stats.sales)} delta="Your store's items only" icon={<Wallet size={19}/>}/><PortalStat label="Orders received" value={loading?'…':String(stats.orders)} delta="Assigned to your store" icon={<ClipboardList size={19}/>}/><PortalStat label="Units ordered" value={loading?'…':String(stats.units)} delta="Your store's items only" icon={<Package size={19}/>}/></div><section className="workspace-card"><div className="card-heading"><div><p className="eyebrow">Top products</p><h3>Best-performing items by sales value</h3></div></div>{loading?<p className="panel-lede">Calculating your sales…</p>:stats.top.length?stats.top.map(item=><div className="activity-row" key={item.name}><span className="activity-dot activity-dot-0"/><div><strong>{item.name}</strong><small>{item.units} unit(s) · {formatPrice(item.sales)}</small></div></div>):<p className="panel-lede">No completed order activity is available yet. Your analytics will update as customers place orders.</p>}</section></>;
}

function SellerPayouts() {
  return <><div className="workspace-actions"><div><p className="eyebrow">Money movement</p><h2>Payouts</h2><p className="workspace-lede">Payment collection and seller payouts are not connected yet.</p></div><span className="status-pill">Not connected</span></div><section className="workspace-card"><div className="card-heading"><div><p className="eyebrow">Payout readiness</p><h3>No payout balances are available.</h3></div><Wallet size={22}/></div><p className="panel-lede">PURCHII will show pending, processing and completed payouts after a payment provider, settlement rules and seller verification process are configured. No demo money movements are displayed as real balances.</p><Link className="button button-light" to="/seller-portal/settings">Review store details <ArrowUpRight size={15}/></Link></section></>;
}

function SellerSettings() {
  type StoreSettings={seller:string;store:string;phone:string;email:string;location:string;description:string};
  const initial=readStorage<StoreSettings>('purchii-seller-application',{seller:'',store:'',phone:'',email:'',location:'',description:''});
  const [form,setForm]=useState(initial);
  const [saved,setSaved]=useState(false);
  const update=(key:keyof StoreSettings,value:string)=>{setForm(current=>({...current,[key]:value}));setSaved(false);};
  const save=()=>{writeStorage('purchii-seller-application',form);setSaved(true);};
  return <><div className="workspace-actions"><div><p className="eyebrow">Your shop</p><h2>Store settings</h2><p className="workspace-lede">Edit the seller details saved in this browser. Public changes require backend approval.</p></div><button className="button button-copper" type="button" onClick={save}>Save changes <Check size={16}/></button></div>
    <div className="workspace-card settings-form"><Field label="Owner name" value={form.seller} onChange={v=>update('seller',v)} placeholder="Full name"/><Field label="Store name" value={form.store} onChange={v=>update('store',v)} placeholder="Store name"/><Field label="Store description" value={form.description} onChange={v=>update('description',v)} placeholder="What does your shop sell?"/><div className="field-grid"><Field label="Phone" value={form.phone} onChange={v=>update('phone',v)} placeholder="+260..."/><Field label="Email" value={form.email} onChange={v=>update('email',v)} placeholder="you@example.com"/></div><Field label="Town and province" value={form.location} onChange={v=>update('location',v)} placeholder="Kitwe, Copperbelt"/>{saved&&<p className="saved-message"><CheckCircle2 size={16}/> Saved in this browser.</p>}<div className="settings-notice"><Store size={18}/><div><strong>Application status: {readStorage<{status?:string}>('purchii-seller-application',{}).status??'Draft'}</strong><p>Seller details are not verified. No public store is activated by saving these fields.</p></div><Link className="text-button" to="/sell/onboarding">Review application <ArrowUpRight size={14}/></Link></div></div>
  </>;
}

function AdminPortalRoutes() { return <Routes><Route path="*" element={<AdminPortal />} /></Routes>; }
function AdminPortal() { const location = useLocation(); const path = location.pathname; const [access,setAccess]=useState<'checking'|'allowed'|'denied'|'unavailable'>('checking'); useEffect(()=>{let active=true;const check=async()=>{if(!supabaseConfigured||!supabase){setAccess('unavailable');return;}try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError)throw userError;if(!user){if(active)setAccess('denied');return;}const {data,error}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(error)throw error;if(active)setAccess(data?.role==='admin'?'allowed':'denied');}catch{if(active)setAccess('denied');}};void check();return()=>{active=false;};},[]); const view = path.includes('/sellers') ? 'sellers' : path.includes('/products') ? 'products' : path.includes('/orders') ? 'orders' : path.includes('/disputes') ? 'disputes' : path.includes('/categories') ? 'categories' : path.includes('/content') ? 'content' : path.includes('/settings') ? 'settings' : 'dashboard'; if(access==='checking')return <PageContainer><p className="panel-lede">Checking administrator access…</p></PageContainer>; if(access!=='allowed')return <PageContainer><EmptyState title={access==='unavailable'?'Administrator access is unavailable.':'This area is restricted.'} text={access==='unavailable'?'The secure PURCHII account service is not connected.':'Only approved PURCHII administrators can access marketplace operations.'} action={<Link className="button button-dark" to="/account/sign-in">Sign in</Link>} /></PageContainer>; return <AdminLayout><div className="admin-portal-content">{view === 'dashboard' ? <AdminDashboard /> : view === 'sellers' ? <AdminSellerQueue /> : view === 'products' ? <AdminProductQueue /> : view === 'orders' ? <AdminOrderQueue /> : view === 'disputes' ? <AdminSupportQueue /> : <AdminManagementPage view={view} />}</div></AdminLayout>; }
function AdminLayout({ children }: { children: ReactNode }) { const [open, setOpen] = useState(false); const navigate=useNavigate(); const navItems = [['/admin', 'Overview', LayoutDashboard], ['/admin/sellers', 'Seller approvals', Users], ['/admin/products', 'Product moderation', Package], ['/admin/orders', 'Orders', ClipboardList], ['/admin/disputes', 'Returns & disputes', RotateCcw], ['/admin/categories', 'Categories', Tag], ['/admin/content', 'Homepage content', Store], ['/admin/settings', 'Platform settings', Settings]] as const; return <div className="workspace-shell admin-workspace"><aside className={`workspace-sidebar ${open ? 'is-open' : ''}`}><div className="workspace-brand"><Link className="wordmark" to="/">PURCHII<span>.</span></Link><span>ADMIN CONSOLE</span></div><nav>{navItems.map(([to, label, Icon]) => <Link to={to} key={to}><Icon size={17} /> {label}</Link>)}</nav><div className="workspace-sidebar-bottom"><Link to="/"><ExternalLink size={16} /> View marketplace</Link><button type="button" onClick={async()=>{if(supabase)await supabase.auth.signOut();navigate('/account/sign-in');}}>Sign out</button></div></aside><main className="workspace-main"><header className="workspace-header"><button className="workspace-menu" type="button" onClick={() => setOpen(!open)}><Menu size={20} /></button><div><p className="eyebrow">Admin console · Preview only</p><h1>Marketplace operations.</h1></div><div className="workspace-header-actions"><button type="button" disabled title="Notifications are not connected.">Notifications</button><div className="workspace-avatar admin-avatar">OP</div></div></header>{children}</main></div>; }
function AdminSellerQueue() {
  const [applications,setApplications]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}const {data,error:queryError}=await supabase.from('seller_applications').select('id,user_id,proposed_store_name,contact_phone,contact_email,town,province,business_description,document_status,payout_preference,created_at,seller_application_documents(id,document_type,file_name,storage_path,review_status,review_notes)').order('created_at',{ascending:false}).limit(100);if(queryError)throw queryError;setApplications(data??[]);};
  useEffect(()=>{let active=true;const run=async()=>{try{await load();}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load seller applications.');}finally{if(active)setLoading(false);}};void run();return()=>{active=false;};},[]);
  const reviewDocument=async(id:string,decision:'approve'|'reject')=>{if(!supabase)return;setBusy(id);setError('');try{const {error:rpcError}=await supabase.rpc('review_seller_application_document',{p_document_id:id,p_decision:decision,p_notes:null});if(rpcError)throw rpcError;await load();}catch(err){setError(err instanceof Error?err.message:'Document review failed.');}finally{setBusy('');}};
  const approveSeller=async(application:any)=>{if(!supabase)return;setBusy(application.id);setError('');const base=String(application.proposed_store_name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0, sixtyChars());const slug=(base||'purchii-seller')+'-'+String(application.id).slice(0,6);try{const {error:rpcError}=await supabase.rpc('approve_seller_application',{p_application_id:application.id,p_store_slug:slug});if(rpcError)throw rpcError;await load();}catch(err){setError(err instanceof Error?err.message:'Seller approval failed.');}finally{setBusy('');}};
  const openDocument=async(path:string)=>{if(!supabase)return;setError('');const {data,error:linkError}=await supabase.storage.from('seller-documents').createSignedUrl(path,300);if(linkError){setError(linkError.message);return;}if(data?.signedUrl)window.open(data.signedUrl,'_blank','noopener,noreferrer');};
  return <><div className="workspace-actions"><div><p className="eyebrow">Live marketplace operations</p><h2>Seller applications</h2><p className="workspace-lede">Review private seller documents before activating a store. Approval is checked again by the database.</p></div><span className="status-pill">Live review queue</span></div>{error&&<p className="form-error">{error}</p>}{loading?<p className="panel-lede">Loading seller applications…</p>:applications.length?applications.map(application=>{const docs=application.seller_application_documents??[];const canApprove=application.document_status==='submitted'&&docs.some((doc:any)=>doc.document_type==='nrc'&&doc.review_status==='approved')&&docs.some((doc:any)=>doc.document_type==='proof_of_address'&&doc.review_status==='approved')&&docs.every((doc:any)=>doc.review_status==='approved');return <section className="workspace-card" key={application.id}><div className="card-heading"><div><p className="eyebrow">{application.town}, {application.province}</p><h3>{application.proposed_store_name}</h3><p className="panel-lede">{application.contact_phone} · {application.contact_email||'No email supplied'}</p></div><span className="status-pill">{application.document_status.replace('_',' ')}</span></div><p>{application.business_description}</p><div className="seller-document-list">{docs.map((doc:any)=><div className="activity-row" key={doc.id}><span className="activity-dot activity-dot-0"/><div><strong>{doc.document_type.replaceAll('_',' ')} · {doc.file_name}</strong><small>{doc.review_status}{doc.review_notes?' · '+doc.review_notes:''}</small></div><button className="text-button" type="button" onClick={()=>void openDocument(doc.storage_path)}>View file <ExternalLink size={14}/></button>{doc.review_status!=='approved'&&<><button className="text-button" type="button" disabled={busy===doc.id} onClick={()=>void reviewDocument(doc.id,'approve')}>Approve</button><button className="text-button" type="button" disabled={busy===doc.id} onClick={()=>void reviewDocument(doc.id,'reject')}>Reject</button></>}</div>)}</div><div className="workspace-actions"><span className="panel-lede">{docs.length} document(s) · NRC and proof of address must be approved</span><button className="button button-copper" type="button" disabled={!canApprove||busy===application.id} onClick={()=>void approveSeller(application)}>{busy===application.id?'Approving…':'Approve and activate store'} <Check size={16}/></button></div></section>;}):<EmptyState title="No seller applications yet." text="New seller applications and private verification documents will appear here."/>}</>;
}
function sixtyChars(){return 60;}

function AdminOrderQueue() {
  const [orders,setOrders]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}try{const {data,error:queryError}=await supabase.from('orders').select('id,order_number,status,total_zmw,delivery_fee_zmw,payment_method,payment_status,created_at,delivery_address,order_sellers(store_id,stores(name)),order_items(product_title,quantity,unit_price_zmw)').order('created_at',{ascending:false}).limit(100);if(queryError)throw queryError;if(active)setOrders(data??[]);}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load orders.');}finally{if(active)setLoading(false);}};void load();return()=>{active=false;};},[]);
  return <><div className="workspace-actions"><div><p className="eyebrow">Live operations</p><h2>Customer orders</h2><p className="workspace-lede">Order totals and fulfilment status from the PURCHII database. Seller fulfilment updates are tracked per store.</p></div><span className="status-pill">Live order records</span></div>{error&&<p className="form-error">{error}</p>}{loading?<p className="panel-lede">Loading orders…</p>:orders.length?orders.map(order=><section className="workspace-card" key={order.id}><div className="card-heading"><div><p className="eyebrow">{new Date(order.created_at).toLocaleString('en-ZM')}</p><h3>{order.order_number}</h3><p className="panel-lede">{(order.order_sellers??[]).map((seller:any)=>seller.stores?.name??'Seller').join(' · ')}</p></div><span className="status-pill">{order.status}</span></div><p>{(order.order_items??[]).map((item:any)=>item.product_title+' × '+item.quantity).join(' · ')}</p><div className="summary-line"><span>{order.payment_method} · {order.payment_status}</span><strong>{formatPrice(Number(order.total_zmw))}</strong></div></section>):<EmptyState title="No orders yet." text="Live customer orders will appear here after checkout."/>}</>;
}

function AdminSupportQueue() {
  const [requests,setRequests]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}const {data,error:queryError}=await supabase.from('support_requests').select('id,subject,message,status,created_at,order_id,user_id').order('created_at',{ascending:false}).limit(100);if(queryError)throw queryError;setRequests(data??[]);};
  useEffect(()=>{let active=true;const run=async()=>{try{await load();}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load support requests.');}finally{if(active)setLoading(false);}};void run();return()=>{active=false;};},[]);
  const updateStatus=async(id:string,status:'in_progress'|'resolved'|'closed')=>{if(!supabase)return;setBusy(id);setError('');try{const {error:updateError}=await supabase.from('support_requests').update({status}).eq('id',id);if(updateError)throw updateError;await load();}catch(err){setError(err instanceof Error?err.message:'Unable to update support request.');}finally{setBusy('');}};
  return <><div className="workspace-actions"><div><p className="eyebrow">Customer care</p><h2>Support and disputes</h2><p className="workspace-lede">Review live requests and record the current handling status.</p></div><span className="status-pill">Live support queue</span></div>{error&&<p className="form-error">{error}</p>}{loading?<p className="panel-lede">Loading support requests…</p>:requests.length?requests.map(request=><section className="workspace-card" key={request.id}><div className="card-heading"><div><p className="eyebrow">{new Date(request.created_at).toLocaleString('en-ZM')}</p><h3>{request.subject}</h3></div><span className="status-pill">{request.status}</span></div><p>{request.message}</p><div className="workspace-action-buttons"><button className="button button-light" type="button" disabled={busy===request.id} onClick={()=>void updateStatus(request.id,'in_progress')}>In progress</button><button className="button button-light" type="button" disabled={busy===request.id} onClick={()=>void updateStatus(request.id,'resolved')}>Resolve</button><button className="button button-copper" type="button" disabled={busy===request.id} onClick={()=>void updateStatus(request.id,'closed')}>Close request</button></div></section>):<EmptyState title="No support requests." text="Customer enquiries and disputes will appear here when submitted."/>}</>;
}

function AdminProductQueue() {
  const [listings,setListings]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}const {data,error:queryError}=await supabase.from('products').select('id,title,category,subcategory,price_zmw,quantity_available,condition,status,created_at,stores(name,town,status)').in('status',['draft','pending_review','rejected']).order('created_at',{ascending:false}).limit(150);if(queryError)throw queryError;setListings(data??[]);};
  useEffect(()=>{let active=true;const run=async()=>{try{await load();}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load product listings.');}finally{if(active)setLoading(false);}};void run();return()=>{active=false;};},[]);
  const decide=async(id:string,decision:'publish'|'reject')=>{if(!supabase)return;setBusy(id);setError('');try{const {error:rpcError}=await supabase.rpc('review_product_listing',{p_product_id:id,p_decision:decision});if(rpcError)throw rpcError;await load();}catch(err){setError(err instanceof Error?err.message:'Listing review failed.');}finally{setBusy('');}};
  return <><div className="workspace-actions"><div><p className="eyebrow">Live marketplace operations</p><h2>Product moderation</h2><p className="workspace-lede">Only approved listings are published to the customer catalogue. Cars and ordinary products use the same review gate.</p></div><span className="status-pill">Live review queue</span></div>{error&&<p className="form-error">{error}</p>}{loading?<p className="panel-lede">Loading product drafts…</p>:listings.length?listings.map(product=><section className="workspace-card" key={product.id}><div className="card-heading"><div><p className="eyebrow">{product.category} · {product.subcategory||'General'}</p><h3>{product.title}</h3><p className="panel-lede">{product.stores?.name||'Seller'} · {product.stores?.town||'Zambia'}</p></div><span className="status-pill">{product.status}</span></div><p>{formatPrice(Number(product.price_zmw))} · {product.quantity_available} in stock · {product.condition.replace('_',' ')}</p><div className="workspace-actions"><button className="button button-light" type="button" disabled={busy===product.id} onClick={()=>void decide(product.id,'reject')}>Reject listing</button><button className="button button-copper" type="button" disabled={busy===product.id||product.stores?.status!=='active'} onClick={()=>void decide(product.id,'publish')}>Approve and publish <Check size={16}/></button></div></section>):<EmptyState title="No listings waiting for review." text="Seller-created product and vehicle drafts will appear here."/>}</>;
}

function AdminDashboard() {
  const [stats,setStats]=useState({applications:0,listings:0,orders:0,support:0});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setError('PURCHII database is not connected.');setLoading(false);return;}try{const [applications,listings,orders,support]=await Promise.all([supabase.from('seller_applications').select('id',{count:'exact',head:true}),supabase.from('products').select('id',{count:'exact',head:true}).in('status',['draft','pending_review']),supabase.from('orders').select('id',{count:'exact',head:true}),supabase.from('support_requests').select('id',{count:'exact',head:true}).in('status',['open','in_progress'])]);const failed=[applications.error,listings.error,orders.error,support.error].find(Boolean);if(failed)throw failed;if(active)setStats({applications:applications.count??0,listings:listings.count??0,orders:orders.count??0,support:support.count??0});}catch(err){if(active)setError(err instanceof Error?err.message:'Unable to load marketplace operations.');}finally{if(active)setLoading(false);}};void load();return()=>{active=false;};},[]);
  return <><div className="workspace-actions"><div><p className="eyebrow">Live operations</p><h2>Marketplace overview.</h2><p className="workspace-lede">Live counts from the PURCHII database. Every approval and listing publication is checked by server-side permissions.</p></div><span className="status-pill">Administrator workspace</span></div>{error&&<p className="form-error">{error}</p>}<div className="stats-grid"><PortalStat label="Seller applications" value={loading?'…':String(stats.applications)} delta="All submitted applications" icon={<Users size={19}/>}/><PortalStat label="Listings awaiting review" value={loading?'…':String(stats.listings)} delta="Draft and pending review" icon={<Package size={19}/>}/><PortalStat label="Customer orders" value={loading?'…':String(stats.orders)} delta="Live order records" icon={<ClipboardList size={19}/>}/><PortalStat label="Open support requests" value={loading?'…':String(stats.support)} delta="Awaiting response" icon={<CircleHelp size={19}/>}/></div><div className="admin-queues"><QueueCard title="Seller applications" count={String(stats.applications)} text="Review identity and business documents before activating a seller store." to="/admin/sellers" icon={<Users size={20}/>}/><QueueCard title="Product drafts" count={String(stats.listings)} text="Approve or reject seller-submitted product and vehicle listings." to="/admin/products" icon={<Package size={20}/>}/><QueueCard title="Customer orders" count={String(stats.orders)} text="Review marketplace orders and monitor seller fulfilment." to="/admin/orders" icon={<ClipboardList size={20}/>}/><QueueCard title="Support requests" count={String(stats.support)} text="Review open customer support and dispute cases." to="/admin/disputes" icon={<RotateCcw size={20}/>}/></div></>;
}

function QueueCard({ title, count, text, to, icon }: { title: string; count: string; text: string; to: string; icon: ReactNode }) { return <Link className="queue-card" to={to}><div className="queue-card-icon">{icon}</div><span>{count} to review</span><h3>{title}</h3><p>{text}</p><ArrowUpRight size={17} /></Link>; }
function AdminManagementPage({view}:{view:string}) {
  const application=readStorage<{store:string;location:string;status?:string}>('purchii-seller-application',{store:'',location:''});
  const listings=readStorage<Product[]>('purchii-seller-products',[]);
  const orders=readOrders();
  const support=readStorage<Array<{id:string;subject:string;message:string;createdAt:string}>>('purchii-support-requests',[]);
  const returnRequests=readStorage<Array<{id:string;orderId:string;reason:string;resolution:string;status:string}>>('purchii-return-requests',[]);
  const [search,setSearch]=useState('');
  const [reviewed,setReviewed]=useState<string[]>(()=>readStorage<string[]>('purchii-admin-reviewed',[]));
  const configs:Record<string,{eyebrow:string;title:string;description:string;columns:string[]}> = {
    sellers:{eyebrow:'Marketplace management',title:'Seller applications',description:'Local application drafts only. Review does not verify a seller or activate a store.',columns:['Seller','Location','Application status','Documents']},
    products:{eyebrow:'Marketplace management',title:'Product moderation',description:'Saved local listings only. Drafts are not visible in the public catalogue.',columns:['Listing','Seller','Category','Status']},
    orders:{eyebrow:'Marketplace management',title:'Order management',description:'Checkout records saved in this browser only. These are not live fulfilment instructions.',columns:['Order','Seller','Status','Value']},
    disputes:{eyebrow:'Marketplace management',title:'Support and disputes',description:'Messages recorded through the local support form. They have not been delivered to a support team.',columns:['Request','Topic','Message','Status']},
    categories:{eyebrow:'Marketplace management',title:'Categories',description:'Current catalogue category configuration.',columns:['Category','Subcategories','Products','State']},
    content:{eyebrow:'Marketplace management',title:'Homepage content',description:'Homepage campaign management will be enabled after the content service is connected.',columns:['Content','Placement','Owner','State']},
    settings:{eyebrow:'Administration',title:'Platform settings',description:'Configuration preview only. These values are not applied to a live platform.',columns:['Setting','Current value','Connection','State']}
  };
  const config=configs[view]??configs.sellers;
  let rows:string[][]=[];
  if(view==='sellers'&&application.store) rows=[[application.store,application.location||'Not supplied',application.status||'Draft · not submitted','Checklist prepared']];
  if(view==='products') rows=listings.map(p=>[p.name,p.seller,p.category,'Draft · not published']);
  if(view==='orders') rows=orders.map(o=>[o.id,o.seller,o.status,formatPrice(o.total)]);
  if(view==='disputes') rows=[...support.map(item=>[item.id,item.subject,item.message,'Saved locally']),...returnRequests.map(item=>[item.id,'Return request',item.orderId+' · '+item.reason+' · '+item.resolution,item.status||'Saved locally'])];
  if(view==='categories') rows=categories.map(category=>[category.name,String(category.subcategories.length),'—','Configured']);
  if(view==='settings') rows=[['Currency','ZMW','Local default','Preview'],['Payment provider','None','Not connected','Coming soon'],['Authentication','Supabase','Project not confirmed','Blocked'],['Image storage','Supabase Storage','Project not confirmed','Blocked'],['Secure checkout','place_order RPC','Drafted · not applied','Blocked'],['Seller fulfilment','update_seller_order_status','Drafted · not applied','Blocked'],['Listing moderation','Admin RPCs','Drafted · not applied','Blocked'],['Vehicle verification','Private records table','Schema staged · no documents','Blocked'],['Support notifications','None','Not connected','Coming soon']];
  const filtered=rows.filter(row=>row.join(' ').toLowerCase().includes(search.toLowerCase()));
  const markReviewed=(key:string)=>{const next=reviewed.includes(key)?reviewed.filter(item=>item!==key):[...reviewed,key];setReviewed(next);writeStorage('purchii-admin-reviewed',next);};
  return <><div className="workspace-actions"><div><p className="eyebrow">{config.eyebrow} · Preview</p><h2>{config.title}</h2><p className="workspace-lede">{config.description}</p></div><span className="status-pill">Demo workspace only</span></div>
    <div className="admin-filter-row"><span className="status-pill">{rows.length} local record(s)</span><label className="admin-search"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search this queue"/></label></div>
    <div className="workspace-card table-card"><div className="admin-table"><div className="table-head">{config.columns.map(column=><span key={column}>{column}</span>)}<span>Review</span></div>
      {filtered.length ? filtered.map(row=>{const key=view+':'+row[0];const isReviewed=reviewed.includes(key);return <div className="table-row" key={key}>{row.map((cell,i)=>i===0?<strong key={i}>{cell}</strong>:<span key={i}>{cell}</span>)}<button className="row-action-button" type="button" onClick={()=>markReviewed(key)} aria-label={isReviewed?'Undo local review':'Mark reviewed locally'}>{isReviewed?<CheckCircle2 size={15}/>:<Check size={15}/>}</button></div>;}) : <div className="empty-panel"><Package size={22}/><p>{rows.length?'No records match your search.':'No records are available in this browser yet.'}</p></div>}
    </div></div>
    <div className="audit-note"><Clock3 size={16}/><span>Review markers are stored locally for preview only. Real moderation, approvals, role permissions and audit logs require the live PURCHII backend.</span><Link to="/admin/settings">View setup <ArrowUpRight size={14}/></Link></div>
  </>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) { return <div className="page-empty-state"><div className="empty-state-icon"><ShoppingBag size={22} /></div><h2>{title}</h2><p>{text}</p>{action}</div>; }
