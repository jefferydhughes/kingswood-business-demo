/**
 * The guided tour, as data.
 *
 * Every selector that is not one of ours belongs to Payload and could move in
 * an upgrade, so a step whose target cannot be found still shows, centred,
 * rather than stopping the tour. Keeping the steps here makes that contract
 * easy to see and the wording easy to change without touching the mechanics.
 */

export type TourRoute = "dashboard" | "document" | "any";

export type TourStep = {
  id: string;
  /**
   * Where the step belongs. "any" shows wherever the tour happens to be, and
   * is also where it lands when there is no page document to visit.
   */
  route: TourRoute;
  /** Omit for a step that is about the screen as a whole. */
  target?: string;
  title: string;
  body: string;
  /** Run before the step is measured. Must be safe to run twice. */
  prepare?: () => void;
};

/** Opens the navigation if it is collapsed, so a nav step has something to point at. */
const openNavigation = () => {
  const nav = document.querySelector<HTMLElement>(".kw-nav");
  if (nav && nav.getClientRects().length > 0) return;
  document.querySelector<HTMLButtonElement>(".nav-toggler")?.click();
};

/** Opens live preview if it is closed, so the step shows the page it describes. */
const openLivePreview = () => {
  if (document.querySelector("iframe")) return;
  document.querySelector<HTMLButtonElement>(".live-preview-toggler")?.click();
};

export const tourSteps: TourStep[] = [
  {
    id: "welcome",
    route: "dashboard",
    title: "This is the back end of the site",
    body: "Ten short steps and you will know where everything is. Nothing you do while reading this reaches a visitor, so there is nothing to be careful about yet.",
  },
  {
    id: "start-panel",
    route: "dashboard",
    target: ".kw-start",
    title: "Start here",
    body: "The panel you land on. The pages on the left, the site-wide settings in the middle, and links out to the real site on the right.",
  },
  {
    id: "pages-list",
    route: "dashboard",
    target: ".kw-start__grid > .kw-start__group:nth-child(1)",
    title: "The four university pages",
    body: "Listed by name, with whether each one is published or still a draft. Clicking a name opens it for editing.",
  },
  {
    id: "see-the-site",
    route: "dashboard",
    target: ".kw-start__grid > .kw-start__group:nth-child(3)",
    title: "What a visitor sees",
    body: "These open the live site in a new tab. Useful for checking that a change came out the way you expected.",
  },
  {
    id: "navigation",
    route: "dashboard",
    target: ".kw-nav",
    title: "The same pages, from anywhere",
    body: "The menu lists the four pages wherever you are in the back end, so you never have to come back to this screen first.",
    prepare: openNavigation,
  },
  {
    id: "tutorial-link",
    route: "dashboard",
    target: ".kw-tutorial-link",
    title: "The tutorial stays here",
    body: "At the bottom of the menu, on every screen. It covers all of this in writing, for when the tour is long finished.",
    prepare: openNavigation,
  },
  {
    id: "fields",
    route: "document",
    target: "#field-title",
    title: "The page, as fields",
    body: "Every word a visitor reads is one of these. Change the words, and that is the whole of editing. The small grey line under a field says what it is for.",
  },
  {
    id: "switcher",
    route: "document",
    target: ".kw-switcher",
    title: "Moving between pages",
    body: "This dropdown jumps straight to another page without going back to a list.",
  },
  {
    id: "preview",
    route: "document",
    target: ".live-preview-toggler",
    title: "See it as a visitor would",
    body: "The eye icon opens the real page beside the form, updating as you type. The dropdown above it switches between phone, tablet and desktop. Most people arrive on a phone, so look at that width before publishing.",
    prepare: openLivePreview,
  },
  {
    id: "publish",
    route: "document",
    target: ".doc-controls__controls",
    title: "Draft now, publish when ready",
    body: "Save draft keeps your work to yourself. Publish changes puts it on the live site. Every publish is kept, and the Versions tab restores any earlier one, so nothing here is permanent.",
  },
  {
    id: "done",
    route: "any",
    title: "That is the whole thing",
    body: "Change some words, press the eye to see them, publish when you like them. The Tutorial link at the bottom of the menu has the written version and can start this tour again.",
  },
];
