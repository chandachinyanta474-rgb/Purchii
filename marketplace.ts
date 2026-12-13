export type VehicleDetails = {
  make: string;
  model: string;
  year: number;
  mileageKm: number | null;
  fuel: 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric' | 'Other';
  transmission: 'Manual' | 'Automatic' | 'CVT' | 'Other';
  bodyType: string;
  engineCapacity?: string;
  colour?: string;
};

export type Product = {
  id: number;
  name: string;
  sellerId: string;
  seller: string;
  town: string;
  category: string;
  subcategory: string;
  price: number;
  image: string;
  secondaryImage: string;
  gallery?: string[];
  note: string;
  stock: number;
  verified: boolean;
  condition: 'New' | 'Pre-owned';
  description: string;
  variations: { label: string; options: string[] }[];
  rating: number;
  reviews: number;
  delivery: string;
  returnPolicy: string;
  remoteId?: string;
  storagePath?: string;
  listingStatus?: string;
  cartItemId?: string;
  vehicle?: VehicleDetails;
  vehicleVerified?: boolean;
};

export type SellerProfile = {
  id: string;
  name: string;
  town: string;
  province: string;
  image: string;
  coverImage: string;
  description: string;
  categories: string[];
  rating: number;
  reviews: number;
  verified: boolean;
  sellerType?: 'individual'|'business'|'dealership';
  websiteUrl?: string;
  whatsappPhone?: string;
  phone?: string;
  email?: string;
  brandSpecialties?: string[];
  serviceAreas?: string[];
  businessHours?: string;
  yearEstablished?: number;
  viewingByAppointment?: boolean;
  delivery: string;
  returnPolicy: string;
};

export type CartLine = Product & { quantity: number; cartLineKey?: string; selectedVariations?: Record<string, string> };

export type DemoOrder = {
  id: string;
  placedAt: string;
  status: string;
  seller: string;
  sellerId: string;
  sellerIds?: string[];
  items: { name: string; quantity: number; price: number; image: string; sellerId?: string; selectedVariations?: Record<string, string> }[];
  deliveryFee: number;
  total: number;
  address: string;
  city: string;
  province?: string;
  payment: string;
};

export const images = {
  car: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1100&q=85',
  carAlt: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1100&q=85',
  phone: 'https://images.unsplash.com/photo-1511709268805-4e7f1c1b1b8b?auto=format&fit=crop&w=1100&q=85',
  phoneAlt: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=1100&q=85',
  laptop: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1100&q=85',
  laptopAlt: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1100&q=85',
  fashion: 'https://images.unsplash.com/photo-1770777352618-194b731a811f?auto=format&fit=crop&w=1100&q=85',
  fashionAlt: 'https://images.unsplash.com/photo-1713747452001-2ecfa62a0b21?auto=format&fit=crop&w=1100&q=85',
  appliance: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1100&q=85',
  applianceAlt: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1100&q=85',
  boutique: 'https://images.unsplash.com/photo-1713746888221-2cc8dc37cad7?auto=format&fit=crop&w=1100&q=85',
  boutiqueAlt: 'https://images.unsplash.com/photo-1713747452001-2ecfa62a0b21?auto=format&fit=crop&w=1100&q=85',
  textile: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1100&q=85',
  kitchen: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85',
  decor: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1100&q=85',
  furniture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1100&q=85',
  kids: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1100&q=85',
  property: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1100&q=85',
  beauty: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1100&q=85',
  sports: 'https://images.unsplash.com/photo-1461896836934-28e4f4c8f4b5?auto=format&fit=crop&w=1100&q=85',
  groceries: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=85',
  tools: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1100&q=85',
  office: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1100&q=85',
  headphones: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1100&q=85',
};

export const categories = [
  { name: 'Phones & Technology', shortName: 'Tech', image: images.phoneAlt, subcategories: ['Phones', 'Laptops', 'Accessories'] },
  { name: 'Electronics & Appliances', shortName: 'Appliances', image: images.applianceAlt, subcategories: ['Kitchen appliances', 'Audio', 'Home office'] },
  { name: 'Fashion & Clothing', shortName: 'Fashion', image: images.fashionAlt, subcategories: ['Women', 'Men', 'Traditional wear'] },
  { name: 'Home & Living', shortName: 'Home', image: images.furniture, subcategories: ['Furniture', 'Decor', 'Kitchen'] },
  { name: 'Cars & Vehicles', shortName: 'Cars', image: images.carAlt, subcategories: ['Cars', 'SUVs', 'Pickup trucks', 'Commercial vehicles', 'Motorcycles'] },
  { name: 'Beauty & Personal Care', shortName: 'Beauty', image: images.beauty, subcategories: ['Skincare', 'Haircare', 'Fragrance'] },
  { name: 'Sports & Outdoors', shortName: 'Sports', image: images.sports, subcategories: ['Fitness', 'Outdoor', 'Team sports'] },
  { name: 'Automotive', shortName: 'Auto', image: images.tools, subcategories: ['Parts', 'Accessories', 'Care'] },
  { name: 'Groceries & Essentials', shortName: 'Essentials', image: images.groceries, subcategories: ['Pantry', 'Household', 'Baby'] },
  { name: 'Business & Wholesale', shortName: 'Wholesale', image: images.laptopAlt, subcategories: ['Office', 'Stock lots', 'Packaging'] },
];

export const categoryImageFor = (category: string) => {
  const value = category.toLowerCase();
  if (/automotive|auto parts|spare parts|vehicle parts/.test(value)) return images.tools;
  if (/car|vehicle|motor|transport/.test(value)) return images.car;
  if (/laptop|computer/.test(value)) return images.laptop;
  if (/phone|tech|gadget/.test(value)) return images.phoneAlt;
  if (/headphone|audio|speaker/.test(value)) return images.headphones;
  if (/appliance|washing machine|fridge|refrigerator|oven|electronics/.test(value)) return images.appliance;
  if (/fashion|cloth|apparel|shoe|wear|accessor|textile/.test(value)) return images.fashionAlt;
  if (/beauty|personal care|cosmetic|skin|hair/.test(value)) return images.beauty;
  if (/sport|fitness|outdoor|exercise/.test(value)) return images.sports;
  if (/grocery|food|market|supermarket|essentials|pantry/.test(value)) return images.groceries;
  if (/tool|hardware|building|construction|industrial/.test(value)) return images.tools;
  if (/baby|kid|child|toy|mother/.test(value)) return images.kids;
  if (/property|real estate|house|land/.test(value)) return images.property;
  if (/furniture|sofa|bedroom|chair/.test(value)) return images.furniture;
  if (/home|living|kitchen|decor/.test(value)) return images.kitchen;
  if (/office|stationery|business|wholesale|packaging/.test(value)) return images.office;
  return images.decor;
};

export const products: Product[] = [
  { id: 101, name: 'Toyota Corolla 1.8', sellerId: 'copperbelt-motors', seller: 'Copperbelt Motors', town: 'Kitwe', category: 'Cars & Vehicles', subcategory: 'Cars', price: 185000, image: images.car, secondaryImage: images.car, note: '2018 · Automatic · Petrol · Used', stock: 1, verified: false, condition: 'Pre-owned', description: 'Example vehicle listing. Confirm registration, ownership, service history, inspection status and all fees directly with the seller before making payment.', variations: [], rating: 0, reviews: 0, delivery: 'Viewing and collection arranged with seller', returnPolicy: 'Vehicle sales are subject to a written agreement and inspection; marketplace sample listing only.', vehicle: { make: 'Toyota', model: 'Corolla', year: 2018, mileageKm: 86000, fuel: 'Petrol', transmission: 'Automatic', bodyType: 'Sedan', engineCapacity: '1.8L', colour: 'White' } },
  { id: 102, name: 'Premium SUV', sellerId: 'city-auto', seller: 'City Auto Zambia', town: 'Lusaka', category: 'Cars & Vehicles', subcategory: 'SUVs', price: 420000, image: images.carAlt, secondaryImage: images.carAlt, note: '2020 · Automatic · Diesel · Used', stock: 1, verified: false, condition: 'Pre-owned', description: 'Example SUV listing. Arrange an independent inspection and verify the vehicle identity and seller documentation before any deposit.', variations: [], rating: 0, reviews: 0, delivery: 'Viewing and collection arranged with seller', returnPolicy: 'Vehicle sales are subject to a written agreement and inspection; marketplace sample listing only.', vehicle: { make: 'Toyota', model: 'Fortuner', year: 2020, mileageKm: 54000, fuel: 'Diesel', transmission: 'Automatic', bodyType: 'SUV', engineCapacity: '2.8L', colour: 'Silver' } },
  { id: 1, name: 'Galaxy A55 5G', sellerId: 'kab-mobile', seller: 'Kabwe Mobile Hub', town: 'Lusaka', category: 'Phones & Technology', subcategory: 'Phones', price: 4899, image: images.phone, secondaryImage: images.phone, note: '256GB · Navy', stock: 8, verified: false, condition: 'New', description: 'A dependable everyday phone with a bright display, long battery life and enough storage for work and play.', variations: [{ label: 'Colour', options: ['Navy', 'Iceblue'] }, { label: 'Storage', options: ['128GB', '256GB'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 2, name: 'Everyday Work Laptop', sellerId: 'techline', seller: 'Techline Zambia', town: 'Lusaka', category: 'Phones & Technology', subcategory: 'Laptops', price: 11250, image: images.laptop, secondaryImage: images.laptop, note: '16GB RAM · 512GB SSD', stock: 4, verified: false, condition: 'New', description: 'A focused workstation for business, study and creative work, selected for reliable everyday performance.', variations: [{ label: 'Memory', options: ['8GB', '16GB'] }, { label: 'Finish', options: ['Silver'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 3, name: 'Chitenge Weekend Set', sellerId: 'mosi-studio', seller: 'Mosi Studio', town: 'Kitwe', category: 'Fashion & Clothing', subcategory: 'Traditional wear', price: 680, image: images.fashion, secondaryImage: images.fashion, note: 'Hand-finished · One size', stock: 12, verified: false, condition: 'New', description: 'A vibrant, easy silhouette cut from expressive printed fabric and finished by hand in the Copperbelt.', variations: [{ label: 'Size', options: ['S/M', 'L/XL'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 4, name: 'Compact Espresso Maker', sellerId: 'homeground', seller: 'Homeground Living', town: 'Lusaka', category: 'Electronics & Appliances', subcategory: 'Kitchen appliances', price: 1290, image: images.appliance, secondaryImage: images.appliance, note: 'Countertop · 1.2L', stock: 6, verified: false, condition: 'New', description: 'A compact countertop machine for a calmer morning ritual, with a simple footprint for smaller kitchens.', variations: [{ label: 'Colour', options: ['Cream', 'Black'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 5, name: 'Wholesale Desk Kit', sellerId: 'stockroom', seller: 'The Stockroom', town: 'Ndola', category: 'Business & Wholesale', subcategory: 'Office', price: 3400, image: images.office, secondaryImage: images.office, note: '10 units · Office ready', stock: 18, verified: false, condition: 'New', description: 'A useful starter bundle for growing teams, with ten practical desk essentials in one clear price.', variations: [{ label: 'Pack size', options: ['10 units', '25 units'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 6, name: 'Linen Wrap Top', sellerId: 'mosi-studio', seller: 'Mosi Studio', town: 'Kitwe', category: 'Fashion & Clothing', subcategory: 'Women', price: 420, image: images.textile, secondaryImage: images.textile, note: 'Natural linen · Clay', stock: 5, verified: false, condition: 'New', description: 'An easy, breathable layer with a softly structured shape for workdays and weekends.', variations: [{ label: 'Size', options: ['S', 'M', 'L'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 7, name: 'Stoneware Serving Bowl', sellerId: 'homeground', seller: 'Homeground Living', town: 'Lusaka', category: 'Home & Living', subcategory: 'Kitchen', price: 260, image: images.kitchen, secondaryImage: images.kitchen, note: 'Hand-finished · 28cm', stock: 14, verified: false, condition: 'New', description: 'A tactile serving piece for everyday tables, finished with a quiet matte glaze.', variations: [{ label: 'Colour', options: ['Chalk', 'Ink'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 8, name: 'Wireless Headphones', sellerId: 'kab-mobile', seller: 'Kabwe Mobile Hub', town: 'Lusaka', category: 'Electronics & Appliances', subcategory: 'Audio', price: 890, image: images.headphones, secondaryImage: images.headphones, note: 'Noise control · Black', stock: 9, verified: false, condition: 'New', description: 'Comfortable wireless listening with simple controls and a travel-ready charging case.', variations: [{ label: 'Colour', options: ['Black', 'Sand'] }], rating: 0, reviews: 0, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
];

export const sellers: SellerProfile[] = [
  { id: 'mosi-studio', name: 'Mosi Studio', town: 'Kitwe', province: 'Copperbelt', image: images.boutique, coverImage: images.textile, description: 'Example seller profile for the PURCHII preview. This is not a verified business account.', categories: ['Fashion & Clothing'], rating: 0, reviews: 0, verified: false, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 'kab-mobile', name: 'Kabwe Mobile Hub', town: 'Lusaka', province: 'Lusaka', image: images.phone, coverImage: images.phone, description: 'Example seller profile for the PURCHII preview. This is not a verified business account.', categories: ['Phones & Technology', 'Electronics & Appliances'], rating: 0, reviews: 0, verified: false, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 'homeground', name: 'Homeground Living', town: 'Lusaka', province: 'Lusaka', image: images.kitchen, coverImage: images.appliance, description: 'Example seller profile for the PURCHII preview. This is not a verified business account.', categories: ['Home & Living', 'Electronics & Appliances'], rating: 0, reviews: 0, verified: false, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 'techline', name: 'Techline Zambia', town: 'Lusaka', province: 'Lusaka', image: images.laptop, coverImage: images.laptopAlt, description: 'Example seller profile for the PURCHII preview. This is not a verified business account.', categories: ['Phones & Technology'], rating: 0, reviews: 0, verified: false, delivery: 'Seller to confirm delivery timing and fee before purchase', returnPolicy: 'Confirm the seller’s written return policy before payment.' },
  { id: 'copperbelt-motors', name: 'Copperbelt Motors', town: 'Kitwe', province: 'Copperbelt', image: images.car, coverImage: images.carAlt, description: 'Sample vehicle seller profile for the PURCHII cars and vehicles experience. Seller identity and vehicle documents have not been verified.', categories: ['Cars & Vehicles'], rating: 0, reviews: 0, verified: false, delivery: 'Arrange viewing and collection directly with the seller after verification.', returnPolicy: 'Vehicle sale terms must be confirmed in a written agreement.' },
  { id: 'city-auto', name: 'City Auto Zambia', town: 'Lusaka', province: 'Lusaka', image: images.carAlt, coverImage: images.car, description: 'Sample vehicle seller profile for the PURCHII cars and vehicles experience. Seller identity and vehicle documents have not been verified.', categories: ['Cars & Vehicles'], rating: 0, reviews: 0, verified: false, delivery: 'Arrange viewing and collection directly with the seller after verification.', returnPolicy: 'Vehicle sale terms must be confirmed in a written agreement.' },
];

export const demoOrders: DemoOrder[] = [
  { id: 'PUR-10482', placedAt: '12 June 2026', status: 'With delivery partner', seller: 'Kabwe Mobile Hub', sellerId: 'kab-mobile', items: [{ name: 'Galaxy A55 5G', quantity: 1, price: 4899, image: images.phone }], deliveryFee: 120, total: 5019, address: 'Plot 18, Kabulonga Road', city: 'Lusaka', payment: 'Cash on delivery' },
  { id: 'PUR-10391', placedAt: '04 June 2026', status: 'Delivered', seller: 'Mosi Studio', sellerId: 'mosi-studio', items: [{ name: 'Chitenge Weekend Set', quantity: 1, price: 680, image: images.fashion }], deliveryFee: 80, total: 760, address: 'Kitwe Central', city: 'Kitwe', payment: 'Cash on delivery' },
];

export const formatPrice = (price: number) => `K ${price.toLocaleString('en-ZM')}`;

export const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
};

export const writeStorage = <T,>(key: string, value: T) => localStorage.setItem(key, JSON.stringify(value));

const makeCartLineKey = (item: Pick<CartLine, 'id' | 'selectedVariations'>) => {
  const variantKey = Object.entries(item.selectedVariations ?? {}).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>key+'='+value).join('&');
  return String(item.id)+':'+variantKey;
};

export const readCart = (): CartLine[] => {
  const stored = readStorage<Partial<CartLine>[]>('purchii-cart', []);
  return stored.filter((item) => !item.vehicle).map((item) => {
    const line = { ...item, quantity: item.quantity ?? 1 } as CartLine;
    return { ...line, cartLineKey: line.cartLineKey ?? makeCartLineKey(line) };
  });
};

export const writeCart = (cart: CartLine[]) => {
  writeStorage('purchii-cart', cart.map(item=>({...item,cartLineKey:item.cartLineKey??makeCartLineKey(item)})));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('purchii-cart-updated'));
};

export const readOrders = () => readStorage<DemoOrder[]>('purchii-orders', []);
export const writeOrders = (orders: DemoOrder[]) => writeStorage('purchii-orders', orders);
