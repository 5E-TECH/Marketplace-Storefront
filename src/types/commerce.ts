export type ID = string | number;

/** Mahsulot xususiyati (BE-34 `StorefrontAttributeDto`). */
export type ProductAttribute = { name: string; value: string };

/**
 * Sayt mahsuloti (BE-34 `StorefrontProductDto`). Do‘kon, variant, reyting va eski narx yo‘q (SF-04):
 * narx — tasdiqlangan narx, hamma tovar bitta posilkada yetkaziladi.
 */
export type Product = {
  id: ID;
  name: string;
  subtitle?: string;
  category: string;
  categoryInfo?: { id: ID; name: string };
  price: number;
  image: string;
  images: string[];
  videoUrl?: string;
  description: string;
  attributes: ProductAttribute[];
  /** Biologik faol qo‘shimcha — «Dori vositasi emas» yozuvi. */
  isBad: boolean;
  /** `null` — ombor javob bermadi (noma’lum), sotuvdan chiqarilmaydi. */
  inStock: boolean | null;
  deliveryToCenter?: number;
  deliveryToAddress?: number;
  /** Og‘irlik, gramm [taklif — BE-34 da yo‘q]: 3 kg dan og‘ir tovarda kartada «· 5.6 kg» (sf-karkas, NRX-7). */
  weightGrams?: number;
};

/** Mehmon savati qatori (BE-34 `StorefrontCartLineDto`): nom, rasm va narx savatga qo‘shilgandagi surat. */
export type CartItem = {
  id: string;
  productId: ID;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

/**
 * Butun posilka hisobi — savat javobidan (BE-131 `StorefrontCartDto`): `delivery` — `delivery.options` (markazgacha va
 * eshikkacha, katalog `combinedDelivery`), `weightGrams` — posilkaning jami og‘irligi, `grandTotal` — backend «Jami»
 * (`goods` — o‘sha paytdagi tovarlar summasi + `whereDeliver` turidagi yetkazish). Operator kartasi va SMS dagi summa
 * shu hisobdan. Backend bermagan qiymat — `null`.
 */
export type CartParcel = {
  delivery: { center: number; address: number } | null;
  weightGrams: number | null;
  grandTotal: { whereDeliver: "CENTER" | "ADDRESS"; goods: number; amount: number } | null;
};
/** `parcel` — backend savat javobida posilka hisobi bo‘lmasa (bo‘sh savat, katalog javob bermadi) `null`. */
export type Cart = { items: CartItem[]; totalAmount: number; totalQuantity: number; parcel: CartParcel | null };
/** Savatga faqat tovar `id` si yuboriladi (SF-13 «Qayta buyurtma» to‘liq mahsulotsiz qo‘shadi). */
export type AddCartInput = { product: Pick<Product, "id">; quantity: number };
export type ProductSort = "createdAt:asc" | "createdAt:desc" | "price:asc" | "price:desc" | "name:asc" | "name:desc";
export type ProductQuery = { search?: string; categoryId?: ID; collectionId?: string; minPrice?: number; maxPrice?: number; inStock?: boolean; sort?: ProductSort; page?: number; limit?: number };
export type Paginated<T> = { data: T[]; total: number; page: number; limit: number };
export type CatalogResult = Paginated<Product> & { totalPages: number; source: "api" | "unavailable"; error?: string };
export type CatalogCategory = { id: ID; name: string; slug: string; parentId?: ID | null; iconUrl?: string; icon: string; children: CatalogCategory[] };
export type CategoryResult = { data: CatalogCategory[]; source: "api" | "unavailable"; error?: string };
export type Banner = { id: string; title: string; imageUrl: string; linkUrl?: string; sortOrder: number };
export type BannerResult = { data: Banner[]; source: "api" | "unavailable"; error?: string };

/**
 * Bosh sahifa banneri slaydi (S2-bosh «Takliflar»). BE-34 bannerida faqat `title, imageUrl, linkUrl` —
 * yorliq, narx va mini rasmlar havola mahsulot yoki bo‘limga olib borsa o‘sha yerdan olinadi [taklif, E3].
 */
export type HomeSlide = { id: string; href?: string; external?: boolean; kicker?: string; title: string; value?: string; image?: string; images: { src: string; alt: string }[] };
/** To‘plam bloki: admin «Sayt kontenti» dagi to‘plam (BE-136); `href` — katalog shu to‘plam filtri bilan. */
export type HomeCollection = { id: string; title: string; href: string; total: number; products: Product[] };
