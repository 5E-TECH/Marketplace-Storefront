import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/backend-proxy";

// Eski `/api/cart` yo'li saqlanadi — endi BE-34 mehmon savatiga (x-session-id) yo'naltiriladi (SF-04).
export const dynamic = "force-dynamic";
export function GET(request: NextRequest) { return proxyBackend(request, "/storefront/cart"); }
export function DELETE(request: NextRequest) { return proxyBackend(request, "/storefront/cart"); }
