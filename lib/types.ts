export type ListingStatus = "draft" | "published";
export type Availability = "available" | "unavailable";
export type PhotoContentType = "image/jpeg" | "image/png" | "image/webp";
export type MarketZone = "Trade Fair" | "Balogun";
export type VerificationStatus = "unverified" | "verified";
export type OrderStatus = "pending" | "paid" | "failed" | "cancelled";
export type PriceTier = "retail" | "wholesale" | "carton";
export type PaymentOutcome = "paid" | "failed" | "cancelled";

export type ProductStatus = "draft" | "active" | "pending_review" | "archived";
export type SellerStatus = "active" | "suspended" | "pending_verification";

export type SellerRecord = {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string;
  userId: string | null;
  storeName: string | null;
  slug: string | null;
  payoutSubaccountCode: string | null;
  status: SellerStatus;
  createdAt: string;
};

export type PublicSeller = {
  id: string;
  displayName: string;
  email: string;
};

export type Seller = {
  id: string;
  displayName: string;
  email: string;
  storeName: string | null;
  slug: string | null;
  status: SellerStatus;
  createdAt: string;
};

export type Vendor = {
  id: string;
  displayName: string;
};

export type AdminRecord = {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string;
};

export type PublicAdmin = {
  id: string;
  displayName: string;
  email: string;
};

export type Admin = {
  id: string;
};

export type SpecificationDefinition = {
  key: string;
  label: string;
  required: boolean;
};

export type CategoryRecord = {
  id: string;
  name: string;
  parentId: string | null;
  specificationDefinitions: SpecificationDefinition[];
  createdAt: string;
  updatedAt: string;
};

export type CategoryPath = {
  names: string[];
};

export type ListingRecord = {
  id: string;
  ownerId: string;
  title: string | null;
  description: string | null;
  price: number | null;
  wholesalePrice: number | null;
  wholesaleMinQuantity: number | null;
  cartonPrice: number | null;
  cartonQuantity: number | null;
  currency: "NGN";
  availability: Availability | null;
  status: ListingStatus;
  categoryId: string | null;
  specifications: Record<string, string>;
  createdAt: string;
  updatedAt: string;
};

export type Listing = ListingRecord;

export type ListingPhotoRecord = {
  id: string;
  listingId: string;
  storageKey: string;
  contentType: PhotoContentType;
  byteSize: number;
  altText: string;
  sortOrder: number;
  createdAt: string;
};

export type ListingWithDetails = ListingRecord & {
  owner: PublicSeller;
  photos: ListingPhotoRecord[];
  categoryPath: CategoryPath;
  specificationDefinitions: SpecificationDefinition[];
  shop: ShopProfileRecord | null;
};

export type ShopProfileRecord = {
  id: string;
  vendorId: string;
  plazaName: string;
  shopNumber: string;
  zone: MarketZone;
  verificationStatus: VerificationStatus;
  whatsappNumber: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ShopProfile = ShopProfileRecord;

export type ShopProfileWithVendor = ShopProfileRecord & {
  vendor: Vendor;
};

export type ProductRecord = {
  id: string;
  sellerId: string;
  title: string;
  slug: string;
  sku: string;
  category: string;
  unitPriceKobo: number;
  currency: string;
  moq: number;
  packSizeLabel: string | null;
  stockQty: number;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
};

export type Product = ProductRecord;

export type ProductInput = {
  title: string;
  slug: string;
  sku: string;
  category: string;
  unitPriceKobo: number;
  currency?: string;
  moq: number;
  packSizeLabel?: string | null;
  stockQty?: number;
  status?: ProductStatus;
};

export type ProductWithSeller = ProductRecord & {
  seller: Seller;
};

export type ProductWithDetails = ProductRecord & {
  seller: Seller;
};

export type VerificationBadgeState = {
  visible: boolean;
  label: string;
};

export type Order = {
  id: string;
  listingId: string;
  sellerId: string;
  quantity: number;
  priceTier: PriceTier;
  unitPrice: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  currency: string;
  idempotencyKey: string | null;
  paystackReference: string | null;
  authorizationUrl: string | null;
  accessCode: string | null;
};

export type OrderRecord = Order;

export type Payment = {
  id: string;
  orderId: string;
  amount: number;
  outcome: PaymentOutcome;
  paidAt: string | null;
  reference?: string;
};

export type PaymentRecord = Payment & {
  reference: string;
};

export type SessionData = {
  vendorId?: string;
  adminId?: string;
  sellerId?: string;
};

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  listingId?: string;
  shopId?: string;
};
