"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Makes the Payload live preview pane follow the form.
 *
 * Payload only sends updates to a preview that has announced it is ready, and
 * the pages here render on the server, so the pane needs two things: the ready
 * message, and a server refresh whenever Payload reports that the document was
 * saved, which autosave does every couple of seconds while someone types.
 *
 * This is the same contract as RefreshRouteOnSave in
 * @payloadcms/live-preview-react, written here so the site does not take on
 * another dependency for a few lines. Messages are accepted only from this
 * site's own origin, where the admin runs.
 */
export function LivePreviewListener() {
  const router = useRouter();

  useEffect(() => {
    // Only meaningful inside the preview pane or a preview popup.
    const parent = window.parent !== window ? window.parent : window.opener;
    if (!parent) return;

    const origin = window.location.origin;

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin) return;
      const data = event.data as { type?: unknown } | null;
      if (data && typeof data === "object" && data.type === "payload-document-event") {
        router.refresh();
      }
    };

    window.addEventListener("message", onMessage);
    parent.postMessage({ type: "payload-live-preview", ready: true }, origin);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  return null;
}
