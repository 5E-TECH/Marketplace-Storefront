import { headers } from "next/headers";

/**
 * Faqat serverda (SSR va route handler): ochiq havola sahifalari backendga mijozning `x-forwarded-for` va `user-agent`
 * ini o‘zgarmasdan beradi (proksi kabi — `lib/backend-proxy.ts`): backend chegaralari mijoz IP si bo‘yicha ishlaydi.
 */
export async function clientHeaders(source?: Headers): Promise<Headers> {
  const from = source ?? await headers();
  const forwarded = new Headers();
  for (const name of ["x-forwarded-for", "user-agent"]) {
    const value = from.get(name);
    if (value) forwarded.set(name, value);
  }
  return forwarded;
}
