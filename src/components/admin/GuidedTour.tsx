"use client";

import { useAuth, useConfig } from "@payloadcms/ui";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

import { tourSteps, type TourRoute } from "./tour-steps";

/**
 * A step-through tour of the admin, mounted on every admin screen.
 *
 * It spans two routes, so the current step is kept in session storage and
 * picked up again after navigation rather than restarting. Whether it has been
 * seen is kept in local storage, which is per browser: Andrea signing in on a
 * second machine will be offered it again, which is the right failure.
 *
 * Every target that is not ours belongs to Payload. A target that cannot be
 * found within a few seconds is not an error: the step shows centred and the
 * tour carries on.
 */

const SEEN_KEY = "kw-tour-seen";
const STEP_KEY = "kw-tour-step";
const DOC_KEY = "kw-tour-doc";

const CARD_WIDTH = 360;
const EDGE = 16;
const GAP = 14;
const SPOT_PAD = 6;
const TARGET_TIMEOUT = 5000;

type Box = { top: number; left: number; width: number; height: number };

const readStore = (store: "local" | "session", key: string) => {
  try {
    const value = (store === "local" ? localStorage : sessionStorage).getItem(key);
    return value;
  } catch {
    return null;
  }
};

const writeStore = (store: "local" | "session", key: string, value: string | null) => {
  try {
    const target = store === "local" ? localStorage : sessionStorage;
    if (value === null) target.removeItem(key);
    else target.setItem(key, value);
  } catch {
    // Private browsing and blocked storage are both fine. The tour still runs,
    // it just forgets, which is better than failing to open.
  }
};

export function GuidedTour({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { config } = useConfig();
  const { user } = useAuth();

  const adminRoute = config?.routes?.admin ?? "/admin";
  const [index, setIndex] = useState<number | null>(null);
  const [measured, setMeasured] = useState<Box | null>(null);
  const [cardSize, setCardSize] = useState({ width: CARD_WIDTH, height: 220 });
  const cardRef = useRef<HTMLDivElement>(null);

  /** The portal needs a document, so nothing renders until after hydration. */
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const step = index === null ? null : tourSteps[index];
  /** A step without a target is never highlighted, whatever was measured before. */
  const box = step?.target ? measured : null;

  const currentRoute: TourRoute | null = useMemo(() => {
    if (pathname === adminRoute) return "dashboard";
    const escaped = adminRoute.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`^${escaped}/collections/pages/[^/]+$`).test(pathname)
      ? "document"
      : null;
  }, [adminRoute, pathname]);

  const end = useCallback(() => {
    setIndex(null);
    setMeasured(null);
    writeStore("session", STEP_KEY, null);
    writeStore("local", SEEN_KEY, "1");
  }, []);

  /** The page document the tour uses for its second half. */
  const documentHref = useCallback(() => {
    const stored = readStore("session", DOC_KEY);
    if (stored) return stored;
    const link = document.querySelector<HTMLAnchorElement>(
      `a[href*="${adminRoute}/collections/pages/"]`,
    );
    const href = link?.getAttribute("href") ?? null;
    if (href && /\/collections\/pages\/[^/]+$/.test(href)) {
      writeStore("session", DOC_KEY, href);
      return href;
    }
    return null;
  }, [adminRoute]);

  const goTo = useCallback(
    (next: number) => {
      if (next < 0) return;
      if (next >= tourSteps.length) return end();

      const requested = tourSteps[next];
      if (!requested) return end();

      let target = requested;
      let resolved = next;

      // No page document means the second half has nothing to point at. Skip to
      // the closing step rather than navigating nowhere.
      if (target.route === "document" && !documentHref()) {
        const fallbackIndex = tourSteps.findIndex((candidate) => candidate.route === "any");
        const fallbackStep = fallbackIndex >= 0 ? tourSteps[fallbackIndex] : undefined;
        if (!fallbackStep) return end();
        resolved = fallbackIndex;
        target = fallbackStep;
      }

      setMeasured(null);
      setIndex(resolved);
      writeStore("session", STEP_KEY, String(resolved));

      if (target.route === "any" || target.route === currentRoute) return;
      if (target.route === "dashboard") router.push(adminRoute);
      else {
        const href = documentHref();
        if (href) router.push(href);
      }
    },
    [adminRoute, currentRoute, documentHref, end, router],
  );

  // Resume after navigation, and offer the tour once to a new signed-in user.
  useEffect(() => {
    if (!user || currentRoute === null) return;

    let frame = 0;
    const started = Date.now();

    const resume = () => {
      const stored = readStore("session", STEP_KEY);
      if (stored !== null) {
        const parsed = Number(stored);
        if (Number.isInteger(parsed) && parsed >= 0 && parsed < tourSteps.length) {
          setIndex((current) => (current === null ? parsed : current));
          return;
        }
        writeStore("session", STEP_KEY, null);
      }

      if (readStore("local", SEEN_KEY) || currentRoute !== "dashboard") return;

      // Wait for our own dashboard panel, which renders only for a signed-in
      // user, rather than opening over a half-built screen.
      if (document.querySelector(".kw-start")) {
        setIndex((current) => (current === null ? 0 : current));
        writeStore("session", STEP_KEY, "0");
        return;
      }
      if (Date.now() - started > TARGET_TIMEOUT) return;
      frame = requestAnimationFrame(resume);
    };

    frame = requestAnimationFrame(resume);
    return () => cancelAnimationFrame(frame);
  }, [currentRoute, user]);

  // Allow anything in the admin to start the tour.
  useEffect(() => {
    const start = () => {
      writeStore("session", DOC_KEY, null);
      goTo(0);
    };
    window.addEventListener("kw-tour:start", start);
    return () => window.removeEventListener("kw-tour:start", start);
  }, [goTo]);

  // Find and follow the current target.
  useEffect(() => {
    if (!step?.target) return;

    try {
      step.prepare?.();
    } catch {
      // A preparation step is a convenience. If Payload has moved the control
      // it tries to press, the step still has something to say.
    }

    let frame = 0;
    let scrolled = false;
    const started = Date.now();

    const follow = () => {
      const element = document.querySelector<HTMLElement>(step.target ?? "");
      const rect = element?.getBoundingClientRect();

      if (rect && (rect.width > 0 || rect.height > 0)) {
        if (!scrolled) {
          scrolled = true;
          element?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        setMeasured({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
      } else if (Date.now() - started > TARGET_TIMEOUT) {
        setMeasured(null);
        return;
      }

      frame = requestAnimationFrame(follow);
    };

    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  // Measure the card so it can be placed against the highlight.
  useEffect(() => {
    if (!cardRef.current) return;
    const element = cardRef.current;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setCardSize((current) =>
        Math.abs(current.height - rect.height) < 1 && Math.abs(current.width - rect.width) < 1
          ? current
          : { width: rect.width, height: rect.height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [step]);

  useEffect(() => {
    if (!step) return;
    cardRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        end();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [end, goTo, index]);

  const placement = useMemo(() => {
    if (typeof window === "undefined") return null;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(CARD_WIDTH, viewportWidth - EDGE * 2);

    if (!box) {
      return {
        left: Math.max(EDGE, (viewportWidth - width) / 2),
        top: Math.max(EDGE, (viewportHeight - cardSize.height) / 2),
        width,
      };
    }

    const fitsBelow = box.top + box.height + GAP + cardSize.height <= viewportHeight - EDGE;
    const fitsAbove = box.top - GAP - cardSize.height >= EDGE;
    const fitsRight = box.left + box.width + GAP + width <= viewportWidth - EDGE;

    let top: number;
    let left: number;

    if (fitsBelow || fitsAbove) {
      top = fitsBelow ? box.top + box.height + GAP : box.top - GAP - cardSize.height;
      left = box.left + box.width / 2 - width / 2;
    } else if (fitsRight) {
      top = box.top;
      left = box.left + box.width + GAP;
    } else {
      top = box.top;
      left = box.left - GAP - width;
    }

    return {
      width,
      left: Math.min(Math.max(EDGE, left), viewportWidth - width - EDGE),
      top: Math.min(Math.max(EDGE, top), Math.max(EDGE, viewportHeight - cardSize.height - EDGE)),
    };
  }, [box, cardSize.height]);

  if (!user || !mounted || index === null || !step || !placement) return <>{children}</>;

  const isLast = index === tourSteps.length - 1;

  return (
    <>
      {children}
      {createPortal(
        <div
          aria-labelledby="kw-tour-title"
          aria-modal="true"
          className="kw-tour"
          role="dialog"
        >
          <div className={`kw-tour__scrim${box ? " kw-tour__scrim--clear" : ""}`} />
          {box ? (
            <div
              className="kw-tour__spot"
              style={{
                top: box.top - SPOT_PAD,
                left: box.left - SPOT_PAD,
                width: box.width + SPOT_PAD * 2,
                height: box.height + SPOT_PAD * 2,
              }}
            />
          ) : null}

          <div
            className="kw-tour__card"
            ref={cardRef}
            style={{ top: placement.top, left: placement.left, width: placement.width }}
            tabIndex={-1}
          >
            <p className="kw-tour__count">
              Step {index + 1} of {tourSteps.length}
            </p>
            <h2 className="kw-tour__title" id="kw-tour-title">
              {step.title}
            </h2>
            <p className="kw-tour__body">{step.body}</p>

            <div className="kw-tour__actions">
              <button className="kw-tour__skip" onClick={end} type="button">
                {isLast ? "Close" : "Skip"}
              </button>
              <div className="kw-tour__moves">
                {index > 0 ? (
                  <button
                    className="kw-tour__back"
                    onClick={() => goTo(index - 1)}
                    type="button"
                  >
                    Back
                  </button>
                ) : null}
                <button
                  className="kw-tour__next"
                  onClick={() => goTo(index + 1)}
                  type="button"
                >
                  {isLast ? "Done" : "Next"}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
