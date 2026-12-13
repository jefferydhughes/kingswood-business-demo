import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

import { institutionalPageSlugs } from "@/content/types";

/**
 * Turns draft mode off and returns to the page the editor was on.
 *
 * The return path is matched against the known pages rather than taken from
 * the query, so this cannot be used as an open redirect.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const draft = await draftMode();
  draft.disable();

  const requested = new URL(request.url).searchParams.get("path") ?? "/";
  const slug = requested.replace(/^\/+/, "");
  const known = institutionalPageSlugs.find((candidate) => candidate === slug);
  redirect(known ? `/${known}` : "/");
}
