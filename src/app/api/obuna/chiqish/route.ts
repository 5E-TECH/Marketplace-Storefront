import { ApiError } from "@/lib/api";
import { clientHeaders } from "@/lib/client-headers";
import { isUnsubscribeToken, resultState, unsubscribeFailure, UNSUBSCRIBE_PARAM, UNSUBSCRIBE_PARAM_OF, type UnsubscribeState } from "@/lib/marketing";
import { marketingService } from "@/services/marketing.service";

/**
 * JS siz obunadan chiqish (№26): «Obunadan chiqish» formasi shu yerga keladi, server BE-108
 * `POST /marketing-consent/unsubscribe/{token}` ni chaqiradi va havola sahifasiga natija bilan qaytaradi (303, nisbiy).
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!isUnsubscribeToken(token)) return redirect("/", null);
  let state: Exclude<UnsubscribeState, "ask">;
  try {
    const result = await marketingService.unsubscribe(token, await clientHeaders(request.headers));
    state = resultState(result.alreadyUnsubscribed);
  } catch (error) {
    state = unsubscribeFailure(error instanceof ApiError ? error.status : undefined);
  }
  return redirect(`/obunadan-chiqish/${token}`, UNSUBSCRIBE_PARAM_OF[state]);
}

const redirect = (path: string, state: string | null) =>
  new Response(null, { status: 303, headers: { Location: state ? `${path}?${UNSUBSCRIBE_PARAM}=${state}` : path, "Cache-Control": "no-store" } });
