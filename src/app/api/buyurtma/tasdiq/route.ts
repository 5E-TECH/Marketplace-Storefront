import { ApiError } from "@/lib/api";
import { CONFIRM_PARAM, failureState, isConfirmToken, PARAM_OF } from "@/lib/order-result";
import { orderService } from "@/services/site-order.service";

/**
 * JS siz tasdiqlash (sf-sayt-sorov-qabul sq-9): «Buyurtmani tasdiqlash» formasi shu yerga keladi, server BE-34
 * `POST /storefront/orders/confirm` ni chaqiradi va havola sahifasiga natija bilan qaytaradi (303, nisbiy manzil).
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!isConfirmToken(token)) return redirect("/", null);
  let state: keyof typeof PARAM_OF = "confirmed";
  // Backend proksisi kabi: mijoz manzili va brauzeri o‘zgarmasdan (`lib/backend-proxy.ts`).
  const headers = new Headers();
  for (const name of ["x-forwarded-for", "user-agent"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    await orderService.confirm(token, headers);
  } catch (error) {
    state = failureState(error instanceof ApiError ? error.status : undefined);
  }
  return redirect(`/buyurtma/tasdiq/${token}`, PARAM_OF[state]);
}

const redirect = (path: string, state: string | null) =>
  new Response(null, { status: 303, headers: { Location: state ? `${path}?${CONFIRM_PARAM}=${state}` : path, "Cache-Control": "no-store" } });
