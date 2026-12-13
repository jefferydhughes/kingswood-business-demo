"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};
/** True inside the live preview pane or any frame. The server assumes a frame, so nothing flashes. */
const readInFrame = () => window.parent !== window;
const serverInFrame = () => true;

/**
 * Shown on every public page while this browser is in draft mode.
 *
 * Draft mode is switched on by live preview and lasts for the browser session,
 * so without this an editor who opens the live site afterwards sees their
 * unpublished drafts and has no way to tell. Hidden inside the preview pane
 * itself, where drafts are the point and leaving would break the preview.
 */
export function DraftBanner() {
  const pathname = usePathname();
  const inPreviewPane = useSyncExternalStore(noSubscription, readInFrame, serverInFrame);

  if (inPreviewPane) return null;

  const exitHref = `/api/exit-preview?path=${encodeURIComponent(pathname || "/")}`;

  return (
    <div className="draft-banner" role="status">
      <p>
        You are seeing unpublished drafts. Visitors see the published version.
      </p>
      {/* A full navigation, because the exit route clears a cookie and redirects. */}
      <a className="draft-banner__exit" href={exitHref}>
        Leave draft view
      </a>
    </div>
  );
}
