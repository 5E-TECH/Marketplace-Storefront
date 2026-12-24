import type { components } from "@/generated/api-types";

// Backend DTOs come only from the checked-in OpenAPI snapshot (BE-34 storefront API).
export type StorefrontProductDto = components["schemas"]["StorefrontProductDto"];
export type StorefrontProductDetailsDto = components["schemas"]["StorefrontProductDetailsDto"];
export type StorefrontProductsResponse = components["schemas"]["StorefrontProductsPageDto"];
export type StorefrontCartDto = components["schemas"]["StorefrontCartDto"];
export type CategoryTreeDto = components["schemas"]["CategoryTreeDto"];
export type StorefrontBannerDto = components["schemas"]["StorefrontBannerDto"];
// SF-11: bosh sahifa to‘plamlari (BE-136).
export type StorefrontCollectionDto = components["schemas"]["StorefrontCollectionDto"];
export type SiteOrderDto = components["schemas"]["SiteOrderDto"];
export type SiteOrderCreatedDto = components["schemas"]["SiteOrderCreatedDto"];
export type LeadRegionGroupDto = components["schemas"]["LeadRegionGroupDto"];

// SF-13: mijoz kabineti (BE-107).
export type OtpSendResultDto = components["schemas"]["OtpSendResultDto"];
export type CustomerOrdersPageDto = components["schemas"]["CustomerOrdersPageDto"];
export type CustomerOrderDto = components["schemas"]["CustomerOrderDto"];
export type CustomerOrderStatus = CustomerOrderDto["status"];
export type CustomerOrderRepeatedDto = components["schemas"]["CustomerOrderRepeatedDto"];
export type RepeatCustomerOrderDto = components["schemas"]["RepeatCustomerOrderDto"];
export type CustomerRepeatContactDto = components["schemas"]["CustomerRepeatContactDto"];

// SF-14: reklama roziligi va obunadan chiqish (BE-108).
export type MarketingConsentTextDto = components["schemas"]["MarketingConsentTextDto"];
export type MarketingUnsubscribeInfoDto = components["schemas"]["MarketingUnsubscribeInfoDto"];
export type MarketingUnsubscribeResultDto = components["schemas"]["MarketingUnsubscribeResultDto"];
