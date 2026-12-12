import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { MarketplaceRoutes } from './MarketplacePages';
import { supabase, supabaseConfigured } from './supabaseClient';
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  Heart,
  MapPin,
  Menu,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { CartLine, products as marketplaceProducts, readCart, writeCart } from './marketplace';

type Product = {
  id: number;
  name: string;
  seller: string;
  town: string;
  price: number;
  category: string;
  image: string;
  secondaryImage: string;
  note: string;
  remoteId?: string;
  sellerId?: string;
  stock?: number;
  condition?: 'New' | 'Pre-owned';
  verified?: boolean;
  variations?: {label:string;options:string[]}[];
};

type Category = {
  name: string;
  detail: string;
  image: string;
};

type Seller = {
  id?: string;
  isLive?: boolean;
  verified?: boolean;
  name: string;
  town: string;
  image: string;
  products: string;
  story: string;
};

const images = {
  car: 'https://images.unsplash.com/photo-1642130204821-74126d1cb88e?auto=format&fit=crop&w=1100&q=85',
  carAlt: 'https://images.unsplash.com/photo-1742697167580-af91e3ead35e?auto=format&fit=crop&w=1100&q=85',
  hero: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=90',
  phone: 'https://images.pexels.com/photos/18311088/pexels-photo-18311088.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  phoneAlt: 'https://images.pexels.com/photos/12935120/pexels-photo-12935120.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  laptop: 'https://images.pexels.com/photos/62689/pexels-photo-62689.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  laptopAlt: 'https://images.pexels.com/photos/18311089/pexels-photo-18311089.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  fashion: 'https://images.pexels.com/photos/34187112/pexels-photo-34187112.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  fashionAlt: 'https://images.pexels.com/photos/39929278/pexels-photo-39929278.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  appliance: 'https://images.pexels.com/photos/36573009/pexels-photo-36573009.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  applianceAlt: 'https://images.pexels.com/photos/35443238/pexels-photo-35443238.png?auto=compress&cs=tinysrgb&h=650&w=940',
  boutique: 'https://images.pexels.com/photos/6114329/pexels-photo-6114329.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  boutiqueAlt: 'https://images.pexels.com/photos/8387820/pexels-photo-8387820.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  textile: 'https://images.pexels.com/photos/15353838/pexels-photo-15353838.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  kitchen: 'https://images.pexels.com/photos/38609262/pexels-photo-38609262.png?auto=compress&cs=tinysrgb&h=650&w=940',
  furniture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1100&q=85',
  beauty: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1100&q=85',
  sports: 'https://images.unsplash.com/photo-1461896836934-28e4f4c8f4b5?auto=format&fit=crop&w=1100&q=85',
  groceries: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=85',
  tools: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1100&q=85',
  kids: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1100&q=85',
  property: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1100&q=85',
  office: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1100&q=85',
};

const categoryPhotoByKeyword: Array<[RegExp, string]> = [
  [/car|vehicle|auto|motor|transport/i, images.car],
  [/phone|tech|electronic|computer|laptop|gadget/i, images.phone],
  [/fashion|cloth|apparel|shoe|wear|accessor/i, images.fashion],
  [/home|kitchen|living|decor|appliance/i, images.kitchen],
  [/furniture|sofa|bedroom|chair/i, images.furniture],
  [/beauty|personal care|cosmetic|skin|hair/i, images.beauty],
  [/sport|fitness|outdoor|exercise/i, images.sports],
  [/grocery|food|market|supermarket/i, images.groceries],
  [/tool|hardware|building|construction|industrial/i, images.tools],
  [/baby|kid|child|toy|mother/i, images.kids],
  [/property|real estate|house|land/i, images.property],
  [/office|stationery|business|wholesale/i, images.office],
];

const categoryFallbackPhotos = [
  images.boutique, images.appliance, images.textile, images.furniture,
  images.beauty, images.sports, images.groceries, images.tools,
  images.kids, images.property, images.office, images.laptopAlt,
];

const getCategoryPhoto = (name: string, index = 0) =>
  categoryPhotoByKeyword.find(([pattern]) => pattern.test(name))?.[1]
  ?? categoryFallbackPhotos[index % categoryFallbackPhotos.length];

const categories: Category[] = [
  { name: 'Tech', detail: 'Phones & technology', image: images.phone },
  { name: 'Cars', detail: 'Find your next drive', image: images.car },
  { name: 'Fashion', detail: 'Made to be seen', image: images.fashion },
  { name: 'Home', detail: 'Live comfortably', image: images.kitchen },
  { name: 'Appliances', detail: 'Everyday upgrades', image: images.appliance },
  { name: 'Wholesale', detail: 'For growing shops', image: images.laptop },
];

const products: Product[] = [
  { id: 101, name: 'Toyota Corolla 1.8', seller: 'Copperbelt Motors', town: 'Kitwe', price: 185000, category: 'Cars', image: images.car, secondaryImage: images.car, note: '2018 · Automatic · Petrol · Used' },
  { id: 102, name: 'Premium SUV', seller: 'City Auto Zambia', town: 'Lusaka', price: 420000, category: 'Cars', image: images.carAlt, secondaryImage: images.carAlt, note: '2020 · Automatic · Diesel · Used' },
  {
    id: 1,
    name: 'Galaxy A55 5G',
    seller: 'Kabwe Mobile Hub',
    town: 'Lusaka',
    price: 4899,
    category: 'Tech',
    image: images.phone,
    secondaryImage: images.phone,
    note: '256GB · Navy',
  },
  {
    id: 2,
    name: 'Everyday Work Laptop',
    seller: 'Techline Zambia',
    town: 'Lusaka',
    price: 11250,
    category: 'Tech',
    image: images.laptop,
    secondaryImage: images.laptop,
    note: '16GB RAM · 512GB SSD',
  },
  {
    id: 3,
    name: 'Chitenge Weekend Set',
    seller: 'Mosi Studio',
    town: 'Kitwe',
    price: 680,
    category: 'Fashion',
    image: images.fashion,
    secondaryImage: images.fashion,
    note: 'Hand-finished · One size',
  },
  {
    id: 4,
    name: 'Compact Espresso Maker',
    seller: 'Homeground Living',
    town: 'Lusaka',
    price: 1290,
    category: 'Home',
    image: images.appliance,
    secondaryImage: images.appliance,
    note: 'Countertop · 1.2L',
  },
  {
    id: 5,
    name: 'Wholesale Desk Kit',
    seller: 'The Stockroom',
    town: 'Ndola',
    price: 3400,
    category: 'Wholesale',
    image: images.laptopAlt,
    secondaryImage: images.laptopAlt,
    note: '10 units · Office ready',
  },
];

const sellers: Seller[] = [
  {
    name: 'Mosi Studio',
    town: 'Kitwe, Copperbelt',
    image: images.boutique,
    products: 'Clothing · Accessories',
    story: 'Thoughtful pieces made in Zambia.',
  },
  {
    name: 'Kabwe Mobile Hub',
    town: 'Lusaka, Lusaka Province',
    image: images.boutiqueAlt,
    products: 'Phones · Tech accessories',
    story: 'Straightforward tech, clear warranties.',
  },
];

const formatPrice = (price: number) => `K ${price.toLocaleString('en-ZM')}`;

function HomePage() {
  const navigate = useNavigate();
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [liveHomeProducts,setLiveHomeProducts]=useState<Product[]>([]);
  const [liveSellers,setLiveSellers]=useState<Seller[]>([]);
  const [homepageContent,setHomepageContent]=useState<{announcement_text:string;hero_eyebrow:string;hero_description:string;primary_cta_text:string;secondary_cta_text:string;starts_at?:string|null;ends_at?:string|null}|null>(null);
  const [homeCategories,setHomeCategories]=useState<Category[]>(categories);
  const [activeCategory, setActiveCategory] = useState('All');
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setLiveHomeProducts([]);return;}try{const {data,error}=await supabase!.from('products').select('id,title,category,price_zmw,description,quantity_available,condition,attributes,stores(id,name,town,status,verified_at),product_images(storage_path,sort_order)').eq('status','published').order('is_featured',{ascending:false}).order('published_at',{ascending:false}).limit(60);if(error)throw error;const rows=(data??[]).map((row:any)=>{const store=Array.isArray(row.stores)?row.stores[0]:row.stores;if(!store||store.status!=='active')return null;const photo=(row.product_images??[]).sort((x:any,y:any)=>x.sort_order-y.sort_order)[0];const image=photo?.storage_path?supabase!.storage.from('product-images').getPublicUrl(photo.storage_path).data.publicUrl:row.attributes?.image_url||marketplaceProducts[0].image;return {id:parseInt(String(row.id).replace(/-/g,'').slice(0,8),16),remoteId:row.id,sellerId:store.id,stock:Number(row.quantity_available),verified:Boolean(store.verified_at),condition:row.condition==='new'?'New':'Pre-owned',name:row.title,seller:store.name??'PURCHII seller',town:store.town??'Zambia',price:Number(row.price_zmw),category:row.category,image,secondaryImage:image,note:row.description?.slice(0,90)??'',variations:row.attributes?.variations??[]} as Product;}).filter(Boolean) as Product[];if(active)setLiveHomeProducts(rows);}catch(error){console.error('PURCHII homepage catalogue could not load',error);if(active)setLiveHomeProducts([]);}};void load();return()=>{active=false;};},[]);
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setLiveSellers([]);return;}try{const {data,error}=await supabase.from('stores').select('id,name,town,description,logo_url,verified_at,products(count)').eq('status','active').order('created_at',{ascending:false}).limit(12);if(error)throw error;const rows=(data??[]).map((store:any)=>({id:store.id,isLive:true,verified:Boolean(store.verified_at),name:store.name,town:store.town,image:store.logo_url||marketplaceProducts[0].image,products:(store.products?.[0]?.count??0)+' published listings',story:store.description||'An independent seller on PURCHII.'} as Seller));if(active)setLiveSellers(rows);}catch(error){console.error('PURCHII seller directory could not load',error);if(active)setLiveSellers([]);}};void load();return()=>{active=false;};},[]);
  useEffect(()=>{let active=true;const load=async()=>{if(!supabaseConfigured||!supabase){setHomeCategories(categories);return;}try{const {data,error}=await supabase.from('marketplace_categories').select('name,short_name,subcategories').eq('is_active',true).order('sort_order',{ascending:true});if(error)throw error;const aliasNames:Record<string,string>={Tech:'Phones & Technology',Cars:'Cars & Vehicles',Fashion:'Fashion & Clothing',Home:'Home & Living',Appliances:'Electronics & Appliances',Wholesale:'Business & Wholesale'};const rows=(data??[]).map((row:any,index:number)=>{const fallback=categories.find(item=>item.name.toLowerCase()===String(row.name).toLowerCase()||item.name===aliasNames[row.short_name]);return {name:row.name,detail:(row.subcategories??[]).slice(0,2).join(' · ')||'Explore this category',image:fallback?.image??getCategoryPhoto(String(row.name??''),index)};});if(active)setHomeCategories(rows);}catch(error){console.error('PURCHII managed homepage categories could not load',error);if(active)setHomeCategories([]);}};void load();return()=>{active=false;};},[]);
  useEffect(()=>{let active=true;let boundaryTimer:number|undefined;const load=async()=>{if(!supabaseConfigured||!supabase)return;try{const {data,error}=await supabase.from('marketplace_homepage_content').select('announcement_text,hero_eyebrow,hero_description,primary_cta_text,secondary_cta_text,starts_at,ends_at').eq('id','main').eq('is_active',true).maybeSingle();if(error)throw error;const now=Date.now();const starts=data?.starts_at?Date.parse(data.starts_at):null;const ends=data?.ends_at?Date.parse(data.ends_at):null;const isWithinSchedule=(!starts||starts<=now)&&(!ends||ends>now);if(active)setHomepageContent(data&&isWithinSchedule?data:null);const nextBoundary=starts&&starts>now?starts:ends&&ends>now?ends:null;if(active&&nextBoundary)boundaryTimer=window.setTimeout(()=>void load(),Math.max(250,nextBoundary-Date.now()+250));}catch(error){console.error('PURCHII homepage content could not load',error);}};void load();return()=>{active=false;if(boundaryTimer)window.clearTimeout(boundaryTimer);};},[]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [cartItems, setCartItems] = useState<CartLine[]>(() => readCart());
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  
  const { scrollY } = useScroll();
  const heroImageY = useTransform(scrollY, [0, 600], [0, 24]);

  const visibleProducts = useMemo(() => {
    const categoryAliases: Record<string, string> = {
      Cars: 'Cars & Vehicles',
      Tech: 'Phones & Technology',
      Fashion: 'Fashion & Clothing',
      Home: 'Home & Living',
      Appliances: 'Electronics & Appliances',
      Wholesale: 'Business & Wholesale',
    };
    const selectedCategory = categoryAliases[activeCategory] ?? activeCategory;
    const sourceProducts = supabaseConfigured ? liveHomeProducts : products;
    const filteredByCategory = selectedCategory === 'All'
      ? sourceProducts
      : sourceProducts.filter((product) => product.category === selectedCategory);

    if (!searchQuery.trim()) return filteredByCategory;

    return filteredByCategory.filter((product) =>
      `${product.name} ${product.seller} ${product.category}`.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [activeCategory, searchQuery, liveHomeProducts]);

  const featuredProducts = useMemo(() => [...visibleProducts].sort((a, b) => {
    const aVehicle = a.category === 'Cars' || a.category === 'Cars & Vehicles' ? 1 : 0;
    const bVehicle = b.category === 'Cars' || b.category === 'Cars & Vehicles' ? 1 : 0;
    return aVehicle - bVehicle;
  }), [visibleProducts]);
  const featuredProduct = featuredProducts.length ? featuredProducts[heroIndex % featuredProducts.length] : supabaseConfigured ? {id:-1,name:'',seller:'',town:'Zambia',price:0,category:'',image:'',secondaryImage:'',note:''} as Product : products.find(product=>product.category==='Phones & Technology')??products[0];
  const hasFeaturedProduct = featuredProducts.length > 0 || !supabaseConfigured;
  const featuredIsLive=Boolean(featuredProducts.length&&featuredProduct.remoteId);
  const handleProductHover = (product: Product) => { const index=featuredProducts.findIndex(item => item.remoteId && product.remoteId ? item.remoteId===product.remoteId : item.id===product.id); if(index>=0){setHeroIndex(index);setHeroPaused(true);} };
  const handleProductLeave = () => setHeroPaused(false);

  useEffect(() => {
    setHeroIndex(0);
  }, [activeCategory, searchQuery]);

  useEffect(() => {
    if (featuredProducts.length < 2 || heroPaused) return;
    const rotation = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % featuredProducts.length);
    }, 5000);
    return () => window.clearInterval(rotation);
  }, [featuredProducts.length, heroPaused]);

  const cartTotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const cartCount = cartItems.reduce((total,item)=>total+item.quantity,0);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  };

  const addToCart = (product: Product) => {
    if(product.variations?.length){navigate(`/product/${product.remoteId??product.id}`);showToast('Choose the available options before adding this item.');return;}
    if (product.category === 'Cars' || product.category === 'Cars & Vehicles') {
      showToast('Vehicle listings are handled by seller enquiry, not the shopping bag.');
      return;
    }
    const source=!product.remoteId?marketplaceProducts.find(item=>item.id===product.id):undefined;
    const current=readCart();
    if(source){
      const lineKey=String(source.id)+':';
      if(source.stock<1){showToast('This listing is currently out of stock.');return;}
      const existing=current.find(item=>item.cartLineKey===lineKey);
      if(existing&&existing.quantity>=source.stock){showToast('Only '+source.stock+' unit(s) are available for this listing.');return;}
      const next=existing?current.map(item=>item.cartLineKey===lineKey?{...item,quantity:item.quantity+1}:item):[...current,{...source,quantity:1,cartLineKey:lineKey,selectedVariations:{}}];
      writeCart(next);setCartItems(next);showToast(`${product.name} added to your bag`);return;
    }
    if(!product.remoteId||!product.sellerId){showToast('This sample listing cannot be purchased.');return;}
    const stock=product.stock??0;const lineKey=product.remoteId+':';
    if(stock<1){showToast('This listing is currently out of stock.');return;}
    const existing=current.find(item=>item.cartLineKey===lineKey);
    if(existing&&existing.quantity>=stock){showToast('Only '+stock+' unit(s) are available for this listing.');return;}
    const liveLine:Omit<CartLine,'quantity'>={id:product.id,remoteId:product.remoteId,sellerId:product.sellerId,seller:product.seller,town:product.town,name:product.name,category:product.category,subcategory:product.category,price:product.price,image:product.image,secondaryImage:product.secondaryImage,note:product.note,stock,verified:Boolean(product.verified),condition:product.condition??'New',description:product.note,variations:[],rating:0,reviews:0,delivery:'Confirm delivery with the seller',returnPolicy:'Review the seller policy before ordering'};
    const next=existing?current.map(item=>item.cartLineKey===lineKey?{...item,quantity:item.quantity+1}:item):[...current,{...liveLine,quantity:1,cartLineKey:lineKey,selectedVariations:{}}];
    writeCart(next);setCartItems(next);showToast(`${product.name} added to your bag`);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setIsMenuOpen(false);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchFocused(false);
    navigate(searchQuery.trim() ? `/search?q=${encodeURIComponent(searchQuery.trim())}` : '/browse');
  };

  const setCategory = (category: string) => {
    setActiveCategory(category);
    const routeCategory: Record<string, string> = { Cars: 'Cars & Vehicles', Tech: 'Phones & Technology', Fashion: 'Fashion & Clothing', Home: 'Home & Living', Appliances: 'Electronics & Appliances', Wholesale: 'Business & Wholesale' };
    navigate(category === 'All' ? '/browse' : `/category/${encodeURIComponent(routeCategory[category] ?? category)}`);
  };

  return (
    <div className="app-shell">
      <div className="announcement-bar">
        <span>{homepageContent?.announcement_text??(supabaseConfigured?(liveHomeProducts.length?'PURCHII marketplace · Published seller listings · Nationwide discovery':'PURCHII is welcoming sellers · Live listings appear as stores are approved'):'PURCHII preview · Sample listings and prices · Vehicles and products across Zambia.')}</span>
        <button type="button" onClick={() => scrollTo('trust')}>Why PURCHII <ArrowUpRight size={14} /></button>
      </div>

      <header className="site-header">
        <div className="header-main container">
          <button className="wordmark" type="button" onClick={() => scrollTo('top')} aria-label="PURCHII home">PURCHII<span>.</span></button>
          <form className="search-form" onSubmit={handleSearch}>
            <Search size={18} strokeWidth={1.8} />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 120)}
              placeholder="Search cars, phones, fashion, sellers"
              aria-label="Search products and sellers"
            />
            <span className="search-shortcut">⌘ K</span>
            <AnimatePresence>
              {searchFocused && (
                <motion.div
                  className="search-suggestions"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                >
                  <p className="suggestion-label">Popular searches</p>
                  {['Samsung phones', 'Made in Zambia', 'Home appliances'].map((suggestion) => (
                    <button key={suggestion} type="button" onMouseDown={() => setSearchQuery(suggestion)}>
                      <Search size={15} /> {suggestion} <ArrowUpRight size={14} />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </form>
          <div className="header-location"><MapPin size={16} /><span>Marketplace<br /><strong>Zambia-wide</strong></span></div>
          <nav className="desktop-nav" aria-label="Primary navigation">
            <button type="button" onClick={() => scrollTo('categories')}>Categories</button>
            <button type="button" onClick={() => scrollTo('sell')}>Sell</button>
            <button type="button" onClick={() => navigate('/account')}>Account</button>
            <button className="cart-link" type="button" onClick={() => navigate('/cart')}>Cart <span>{cartCount}</span></button>
          </nav>
          <button className="mobile-menu-button" type="button" onClick={() => setIsMenuOpen((open) => !open)} aria-label="Toggle menu">
            {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        <form className="mobile-search container" onSubmit={handleSearch}>
          <Search size={18} strokeWidth={1.8} />
          <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onFocus={() => setSearchFocused(true)} placeholder="Search PURCHII" aria-label="Search PURCHII" />
          <button type="submit" aria-label="Submit search"><ArrowUpRight size={18} /></button>
        </form>
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div className="mobile-menu" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <button type="button" onClick={() => setCategory('Cars')}>Shop cars & vehicles</button>
              <button type="button" onClick={() => setCategory('Tech')}>Shop tech</button>
              <button type="button" onClick={() => setCategory('Fashion')}>Shop fashion</button>
              <button type="button" onClick={() => navigate('/sell')}>Sell on PURCHII</button>
              <button type="button" onClick={() => navigate('/cart')}>Your bag ({cartCount})</button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        <section className="hero container">
          <div className="hero-copy">
            <p className="eyebrow light"><span className="eyebrow-dot" /> {homepageContent?.hero_eyebrow??"Zambia's considered marketplace"}</p>
            <h1>Know who<br />you&apos;re buying<br /><em>from.</em></h1>
            <p className="hero-description">{homepageContent?.hero_description??'Shop phones, electronics, fashion, home essentials and vehicles from Zambian sellers.'}</p>
            <div className="hero-actions">
              <button className="button button-copper" type="button" onClick={() => navigate('/browse')}>{homepageContent?.primary_cta_text??'Shop now'} <ArrowUpRight size={18} /></button>
              <button className="button button-light" type="button" onClick={() => navigate('/sell')}>{homepageContent?.secondary_cta_text??'Sell on PURCHII'}</button>
            </div>
            <div className="hero-proof"><BadgeCheck size={18} /><span>{featuredIsLive?`Published seller listings · availability confirmed by each seller`:supabaseConfigured?`No published seller listings yet · seller registration is open`:`Preview catalogue · sellers not yet verified`}</span></div>
          </div>
          <div className="hero-visual">
            {hasFeaturedProduct ? <AnimatePresence mode="sync" initial={false}>
              <motion.img
                key={featuredProduct.remoteId??featuredProduct.id}
                style={{ y: heroImageY, position: 'absolute', inset: 0 }}
                src={featuredProduct.image}
                alt={featuredProduct.name}
                initial={{ opacity: 0, scale: 1.035 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.015 }}
                transition={{ opacity: { duration: 1.05, ease: [0.22, 1, 0.36, 1] }, scale: { duration: 1.35, ease: [0.22, 1, 0.36, 1] } }}
              />
            </AnimatePresence> : <div className="hero-empty-state"><span>SELLER SPOTLIGHT</span><strong>Great finds start with trusted sellers.</strong><p>New product and vehicle listings will appear here as approved sellers join PURCHII.</p><button type="button" onClick={() => navigate('/sell')}>Become a seller <ArrowUpRight size={16}/></button></div>}
            <div className="hero-visual-overlay" />
            {hasFeaturedProduct && <button className="hero-product-tag" type="button" onClick={() => navigate(featuredProduct.remoteId?`/product/${featuredProduct.remoteId}`:`/browse`)}><span>{featuredIsLive?`Featured ${featuredProduct.category}`:`Preview example · ${featuredProduct.category}`}</span><strong>{featuredProduct.name}</strong><small>{formatPrice(featuredProduct.price)} · {featuredProduct.town}</small></button>}
            <div className="hero-location-tag"><MapPin size={14} /> Zambia marketplace</div>
            {featuredProducts.length > 1 && (
              <div className="hero-carousel-controls" aria-label="Featured products">
                <button type="button" onClick={() => setHeroIndex((current) => (current - 1 + featuredProducts.length) % featuredProducts.length)} aria-label="Previous featured product">‹</button>
                <span>{(heroIndex % featuredProducts.length) + 1} / {featuredProducts.length}</span>
                <button type="button" onClick={() => setHeroIndex((current) => (current + 1) % featuredProducts.length)} aria-label="Next featured product">›</button>
              </div>
            )}
            <div className="hero-circle-text">LOCAL<br />FINDS<br /><span>✳</span></div>
          </div>
        </section>

        <section className="category-section container section-spacing" id="categories">
          <div className="section-heading">
            <div><p className="eyebrow">Start with a category</p><h2>Shop by category</h2></div>
            <button className="text-button" type="button" onClick={() => setCategory('All')}>View all <ArrowUpRight size={16} /></button>
          </div>
          <div className="category-grid">
            {homeCategories.map((category, index) => (
              <motion.button
                className={`category-card ${activeCategory === category.name ? 'is-active' : ''}`}
                key={category.name}
                type="button"
                onClick={() => setCategory(category.name)}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.22 }}
              >
                <img src={category.image} alt={`${category.name} products`} />
                <div className="category-shade" />
                <div className="category-content"><span>0{index + 1}</span><strong>{category.name}</strong><small>{category.detail}</small></div>
                <ChevronRight className="category-arrow" size={18} />
              </motion.button>
            ))}
          </div>
        </section>

        <section className="trending-section container section-spacing" id="trending">
          <div className="section-heading">
            <div><p className="eyebrow">Discover the catalogue</p><h2>{activeCategory === 'All' ? (supabaseConfigured?'Featured and recently added':'Preview catalogue') : `Browse ${activeCategory}`}</h2></div>
            <div className="section-controls">
              <div className="filter-pills" aria-label="Product category filters">
                {['All', 'Cars', 'Tech', 'Fashion', 'Home'].map((filter) => <button key={filter} className={activeCategory === filter ? 'is-active' : ''} type="button" onClick={() => setCategory(filter)}>{filter}</button>)}
              </div>
              <button className="circle-button" type="button" onClick={() => scrollTo('trending')} aria-label="View more products"><ArrowUpRight size={18} /></button>
            </div>
          </div>
          {visibleProducts.length > 0 ? (
            <div className="product-grid">
              {visibleProducts.map((product, index) => <ProductCard key={product.remoteId??product.id} product={product} index={index} onSelect={(product) => navigate(`/product/${product.remoteId??product.id}`)} onAdd={addToCart} onHover={handleProductHover} onLeave={handleProductLeave} />)}
            </div>
          ) : (
            <div className="empty-state"><Search size={24} /><h3>No products found yet</h3><p>Try searching another product or browse all categories.</p><button className="button button-dark" type="button" onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}>Clear filters</button></div>
          )}
        </section>

        <section className="feature-section container section-spacing">
          <div className="section-heading"><div><p className="eyebrow">Explore with intention</p><h2>Collections and sellers</h2></div><button className="text-button" type="button" onClick={() => navigate('/browse')}>See all <ArrowUpRight size={16} /></button></div>
          <div className="feature-grid">
            <button className="collection-card collection-campus" type="button" onClick={() => setCategory('Fashion')}>
              <img src={images.textile} alt="Bright African textile and fashion" /><div className="collection-shade" /><div className="collection-copy"><span>01 · Collection</span><strong>Back to campus</strong><small>Fresh starts, made local <ArrowUpRight size={14} /></small></div>
            </button>
            <button className="collection-card collection-seller" type="button" onClick={() => scrollTo('sell')}>
              <img src={images.boutiqueAlt} alt="Seller browsing a clothing boutique" /><div className="collection-shade" /><div className="collection-copy"><span>02 · Seller story</span><strong>Made in Zambia</strong><small>Meet the people behind the pieces <ArrowUpRight size={14} /></small></div>
            </button>
          </div>
        </section>

        <section className="seller-section container section-spacing" id="sell">
          <div className="seller-intro"><p className="eyebrow">The people behind the products</p><h2>Good things come<br />with a name.</h2><p>{supabaseConfigured?(liveSellers.length?'Meet approved sellers with active PURCHII stores. Open a store profile to explore its live listings.':'Seller profiles will appear here as approved vendors join and publish their catalogues.'):'Sample seller stories are shown for the design preview; they are not live stores or verified businesses.'}</p><button className="button button-copper" type="button" onClick={() => navigate('/sell')}>Start selling <ArrowUpRight size={18} /></button></div>
          <div className="seller-list">{(supabaseConfigured?liveSellers:sellers).length?(supabaseConfigured?liveSellers:sellers).map((seller, index) => <SellerCard key={seller.id??seller.name} seller={seller} index={index} />):<p className="panel-lede">No active seller stores yet. Approved sellers will appear here.</p>}</div>
        </section>

        <section className="trust-section" id="trust">
          <div className="trust-grid container">
            <TrustItem icon={<Store size={21} />} title="Seller information" text={supabaseConfigured?(liveSellers.length?'Explore approved stores and their published seller listings.':'Seller profiles appear after vendor verification and store activation.'):'Sample seller profiles are illustrative and are not yet verified.'} />
            <TrustItem icon={<Truck size={21} />} title="Delivery details" text="Delivery fees, coverage and timelines are confirmed with each seller before an order is placed." />
            <TrustItem icon={<RotateCcw size={21} />} title="Returns in writing" text="Return and refund requests are handled through PURCHII support; any remedy is confirmed after review." />
          </div>
        </section>

        <section className="sell-banner container section-spacing">
          <div><p className="eyebrow">For independent sellers</p><h2>Put your best work<br /><em>in the right hands.</em></h2></div>
          <div><p>Join a marketplace built to make local commerce feel considered, clear and easy to grow.</p><button className="button button-dark" type="button" onClick={() => navigate('/sell')}>Sell on PURCHII <ArrowUpRight size={18} /></button></div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main container">
          <div className="footer-brand"><button className="wordmark wordmark-light" type="button" onClick={() => scrollTo('top')}>PURCHII<span>.</span></button><p>Discover. Shop. Enjoy.</p><small>Made for Zambia, with room to go further.</small></div>
          <div className="footer-column"><strong>Shop</strong><button type="button" onClick={() => scrollTo('categories')}>Categories</button><button type="button" onClick={() => scrollTo('trending')}>Trending</button><button type="button" onClick={() => navigate('/browse')}>Collections</button></div>
          <div className="footer-column"><strong>Sell</strong><button type="button" onClick={() => navigate('/sell')}>Register</button><button type="button" onClick={() => navigate('/sell')}>Seller guide</button><button type="button" onClick={() => navigate('/sell')}>Fees</button></div>
          <div className="footer-column"><strong>Help</strong><button type="button" onClick={() => navigate('/account/orders')}>Track order</button><button type="button" onClick={() => navigate('/policies')}>Returns</button><button type="button" onClick={() => navigate('/support')}>Contact</button></div>
        </div>
        <div className="footer-bottom container"><span>© 2026 PURCHII</span><span>Prices in Zambian Kwacha</span><span>Built for local commerce</span></div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button type="button" onClick={() => scrollTo('top')}><Store size={19} /><span>Home</span></button>
        <button type="button" onClick={() => scrollTo('categories')}><Search size={19} /><span>Browse</span></button>
        <button type="button" onClick={() => navigate('/cart')}><ShoppingBag size={19} /><span>Cart {cartCount > 0 && `(${cartCount})`}</span></button>
        <button type="button" onClick={() => navigate('/account/orders')}><Truck size={19} /><span>Orders</span></button>
        <button type="button" onClick={() => navigate('/account')}><UserRound size={19} /><span>Me</span></button>
      </nav>

      <AnimatePresence>
        {toast && <motion.div className="toast" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}><BadgeCheck size={17} /> {toast}</motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {selectedProduct && <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAdd={addToCart} />}
      </AnimatePresence>

      <AnimatePresence>
        {isCartOpen && <CartDrawer items={cartItems} total={cartTotal} onClose={() => setIsCartOpen(false)} onRemove={(lineKey) => {const next=cartItems.filter(item=>item.cartLineKey!==lineKey);setCartItems(next);writeCart(next);}} onCheckout={() => { setIsCartOpen(false); navigate('/cart'); }} />}
      </AnimatePresence>
    </div>
  );
}

function ProductCard({ product, index, onSelect, onAdd, onHover, onLeave }: { product: Product; index: number; onSelect: (product: Product) => void; onAdd: (product: Product) => void; onHover?: (product: Product) => void; onLeave?: () => void }) {
  return (
    <motion.article className="product-card" onMouseEnter={() => onHover?.(product)} onMouseLeave={() => onLeave?.()} onFocus={() => onHover?.(product)} onBlur={() => onLeave?.()} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.4, delay: index * 0.06 }}>
      <button className="product-image-wrap" type="button" onClick={() => onSelect(product)} aria-label={`View ${product.name}`}>
        <img className="product-image-primary" src={product.image} alt={product.name} />
        <span className="product-badge">{product.remoteId?'Live seller listing':'Sample listing'}</span>
        <span className="product-heart"><Heart size={16} /></span>
      </button>
      <div className="product-info">
        <div className="product-meta"><span>{product.category}</span><span><Store size={14} /> Seller profile</span></div>
        <button className="product-name" type="button" onClick={() => onSelect(product)}>{product.name}</button>
        <p className="product-seller">{product.seller} · {product.town}</p>
        <div className="product-bottom"><div><strong>{formatPrice(product.price)}</strong><small>{product.note}</small></div>{product.category === 'Cars' || product.category === 'Cars & Vehicles' ? <button className="add-button" type="button" onClick={() => onSelect(product)} aria-label={`View ${product.name}`}><ArrowUpRight size={18} /></button> : <button className="add-button" type="button" onClick={() => onAdd(product)} aria-label={product.variations?.length?`Choose options for ${product.name}`:`Add ${product.name} to cart`}><Plus size={18} /></button>}</div>
      </div>
    </motion.article>
  );
}

function SellerCard({ seller, index }: { seller: Seller; index: number }) {
  const navigate=useNavigate();
  return <motion.article className="seller-card" role={seller.id?'link':undefined} tabIndex={seller.id?0:undefined} onClick={()=>seller.id&&navigate('/seller/'+seller.id)} onKeyDown={event=>{if(seller.id&&(event.key==='Enter'||event.key===' ')){event.preventDefault();navigate('/seller/'+seller.id);}}} initial={{ opacity: 0, x: index === 0 ? -18 : 18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.45 }}><img src={seller.image} alt={`${seller.name} seller story`} /><div className="seller-card-overlay" /><div className="seller-card-content"><div className="seller-avatar">{seller.name.slice(0, 1)}</div><div><h3>{seller.name}</h3><p>{seller.town}</p><small>{seller.products}</small></div><span className="seller-sample-label">{seller.isLive?(seller.verified?'Verified seller':'Active seller'):'Sample seller'}</span></div><div className="seller-story">{seller.story} <ArrowUpRight size={15} /></div></motion.article>;
}

function TrustItem({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="trust-item"><div className="trust-icon">{icon}</div><div><h3>{title}</h3><p>{text}</p></div></div>;
}

function ProductModal({ product, onClose, onAdd }: { product: Product; onClose: () => void; onAdd: (product: Product) => void }) {
  const navigate = useNavigate();
  const isVehicle = product.category === 'Cars & Vehicles' || product.category === 'Cars';
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}><motion.div className="product-modal" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} onClick={(event) => event.stopPropagation()}><button className="modal-close" type="button" onClick={onClose} aria-label="Close product details"><X size={20} /></button><div className="modal-image"><img src={product.image} alt={product.name} /></div><div className="modal-content"><p className="eyebrow">{product.category} · Zambia marketplace preview</p><h2>{product.name}</h2><div className="modal-price">{formatPrice(product.price)}</div><p className="modal-description">A considered find from {product.seller}. This is a sample listing. Seller identity, availability and delivery have not been independently confirmed.</p><div className="modal-details"><span><Store size={16} /> Sample seller profile</span><span><Truck size={16} /> Delivery to be confirmed</span><span><RotateCcw size={16} /> Sample return terms</span></div>{isVehicle ? <button className="button button-copper full-button" type="button" onClick={() => { onClose(); navigate('/product/' + product.id); }}>View vehicle details <ArrowUpRight size={18}/></button> : <button className="button button-copper full-button" type="button" onClick={() => { onAdd(product); onClose(); }}>Add to bag <ShoppingBag size={18}/></button>}</div></motion.div></motion.div>;
}

function CartDrawer({ items, total, onClose, onRemove, onCheckout }: { items: CartLine[]; total: number; onClose: () => void; onRemove: (lineKey: string) => void; onCheckout: () => void }) {
  const count=items.reduce((sum,item)=>sum+item.quantity,0);
  return <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}><motion.aside className="cart-drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.28 }} onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><p className="eyebrow">Your bag</p><h2>{count} {count === 1 ? 'item' : 'items'}</h2></div><button className="modal-close" type="button" onClick={onClose} aria-label="Close cart"><X size={20} /></button></div>{items.length > 0 ? <><div className="cart-items">{items.map((item) => <div className="cart-item" key={item.cartLineKey??String(item.id)}><img src={item.image} alt="" /><div><strong>{item.name}</strong><span>{item.seller} · Qty {item.quantity}</span>{Object.entries(item.selectedVariations??{}).map(([key,value])=><small key={key}>{key}: {value}</small>)}<b>{formatPrice(item.price*item.quantity)}</b></div><button type="button" onClick={() => onRemove(item.cartLineKey??String(item.id)+':')} aria-label={`Remove ${item.name}`}><X size={15} /></button></div>)}</div><div className="cart-summary"><div><span>Subtotal</span><strong>{formatPrice(total)}</strong></div><div><span>Delivery</span><span>Calculated at checkout</span></div><div className="cart-total"><span>Total</span><strong>{formatPrice(total)}</strong></div><button className="button button-copper full-button" type="button" onClick={onCheckout}>Continue to checkout <ArrowUpRight size={18} /></button><small>Airtel Money and MTN MoMo are planned for checkout.</small></div></> : <div className="cart-empty"><ShoppingBag size={30} /><h3>Your bag is waiting.</h3><p>Add something you love and it will appear here.</p><button className="button button-dark" type="button" onClick={onClose}>Continue shopping</button></div>}</motion.aside></motion.div>;
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/*" element={<MarketplaceRoutes />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
