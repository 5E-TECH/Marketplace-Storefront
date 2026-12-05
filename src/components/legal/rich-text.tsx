import Link from "next/link";
import { Fragment } from "react";
import type { Rich } from "@/lib/legal-texts";

/** Matn va ichidagi havolalar (taxtada tagiga chizilgan, `text-underline-offset: 3px`) — sayt ichidagi sahifalar. */
export function RichText({ parts }: { parts: Rich }) {
  return <>{parts.map((part, index) => <Fragment key={index}>{typeof part === "string" ? part : <Link className="u-link" href={part.href}>{part.text}</Link>}</Fragment>)}</>;
}
