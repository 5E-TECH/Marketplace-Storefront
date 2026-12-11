import type { components } from "@/generated/api-types";

// Backend DTOs come only from the checked-in OpenAPI snapshot (BE-34 storefront API).
export type StorefrontProductDto = components["schemas"]["StorefrontProductDto"];
export type StorefrontProductDetailsDto = components["schemas"]["StorefrontProductDetailsDto"];
export type StorefrontProductsResponse = components["schemas"]["StorefrontProductsPageDto"];
export type StorefrontCartDto = components["schemas"]["StorefrontCartDto"];
export type CategoryTreeDto = components["schemas"]["CategoryTreeDto"];
export type StorefrontBannerDto = components["schemas"]["StorefrontBannerDto"];
export type SiteOrderDto = components["schemas"]["SiteOrderDto"];
export type SiteOrderCreatedDto = components["schemas"]["SiteOrderCreatedDto"];
export type LeadRegionGroupDto = components["schemas"]["LeadRegionGroupDto"];
