import { formatPrice } from "@/lib/format";
import type { Banner, CatalogCategory, HomeCollection, HomeSlide } from "@/types/commerce";
import { findCategoryBySlug } from "./category.service";
import { COLLECTION_BLOCK_SIZE, collectionService } from "./collection.service";
import { productService } from "./product.service";

const PLACEHOLDER = "/placeholder-product.svg";
const COLLECTION_SIZE = 4;
const PRODUCT_LINK = /^\/product\/([^/?#]+)\/?(?:[?#].*)?$/;
const CATEGORY_LINK = /^\/katalog\/([^/?#]+)\/?(?:[?#].*)?$/;
const decode = (value: string) => { try { return decodeURIComponent(value); } catch { return value; } };

/**
 * Banner → slayd. Havola mahsulotga olib borsa — yorliq (bo‘lim nomi) va narx o‘sha mahsulotdan; bo‘limga olib borsa —
 * «Bo‘lim», tovarlar soni va rasm bo‘lmasa 4 ta mini rasm (S2-bosh 2-slayd). Mahsulot topilmasa yoki backend javob
 * bermasa slayd faqat banner sarlavhasi va rasmi bilan chiqadi — bosh sahifa yiqilmaydi.
 */
async function toSlide(banner: Banner, categories: CatalogCategory[]): Promise<HomeSlide> {
  const image = banner.imageUrl && banner.imageUrl !== PLACEHOLDER ? banner.imageUrl : undefined;
  const slide: HomeSlide = { id: banner.id, href: banner.linkUrl, external: Boolean(banner.linkUrl && !banner.linkUrl.startsWith("/")), title: banner.title, image, images: [] };
  const href = banner.linkUrl ?? "";
  try {
    const product = PRODUCT_LINK.exec(href);
    if (product) {
      const details = await productService.getById(decode(product[1]));
      if (!details) return slide;
      return { ...slide, kicker: details.product.categoryInfo?.name, value: `${formatPrice(details.product.price)} so‘m`, image: image ?? details.product.image };
    }
    const section = CATEGORY_LINK.exec(href);
    const category = section ? findCategoryBySlug(categories, decode(section[1])) : undefined;
    if (category) {
      const list = await productService.list({ categoryId: category.id, inStock: true, sort: "createdAt:desc", page: 1, limit: COLLECTION_SIZE });
      if (list.error) return slide;
      return { ...slide, kicker: "Bo‘lim", value: `${list.total} tovar`, images: image ? [] : list.data.map((item) => ({ src: item.image, alt: item.name })) };
    }
  } catch { /* Boyitish ixtiyoriy: banner o‘zicha chiqadi. */ }
  return slide;
}

export const homeService = {
  slides: (banners: Banner[], categories: CatalogCategory[]): Promise<HomeSlide[]> => Promise.all(banners.map((banner) => toSlide(banner, categories))),
  /**
   * To‘plamlar (S2-bosh «Oshxona uchun», «Sovg‘a uchun»): admin «Sayt kontenti» dan (BE-136), admin tartibida.
   * Blokda 4 ta tovar, sonida esa to‘plamdagi sotuvdagilar jami. Ro‘yxat bo‘sh yoki API xato — blok chiqmaydi
   * (S2-bosh «Bo‘sh holatlar»).
   */
  async collections(): Promise<HomeCollection[]> {
    const result = await collectionService.list();
    return result.data.map((collection) => ({ ...collection, products: collection.products.slice(0, COLLECTION_BLOCK_SIZE) }));
  },
};
