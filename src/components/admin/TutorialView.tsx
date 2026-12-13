import type { AdminViewServerProps } from "payload";

import { Gutter, SetStepNav } from "@payloadcms/ui";

import { loadPageEntries } from "./page-entries";
import { TourButton } from "./TourButton";

/**
 * The tutorial, at /admin/tutorial.
 *
 * Written for someone publishing content, not administering a CMS. It covers
 * the editing and publishing cycle and stops there, because the other
 * collections are not part of that job.
 */
export async function TutorialView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult;
  const { payload, user } = req;
  const adminRoute = payload.config.routes.admin ?? "/admin";
  const pages = await loadPageEntries(payload, user ?? undefined);
  const firstPage = pages?.find((page) => page.href !== null);

  return (
    <Gutter>
      <SetStepNav nav={[{ label: "Tutorial" }]} />

      <article className="kw-doc">
        <header className="kw-doc__header">
          <h1 className="kw-doc__title">Editing the Kingswood site</h1>
          <p className="kw-doc__lede">
            Everything on the four university pages is editable here. Nothing an editor
            changes reaches a visitor until it is published, so there is no way to break
            the live site by trying something.
          </p>
          <TourButton>Walk me through it</TourButton>
        </header>

        <section className="kw-doc__section">
          <h2>The short version</h2>
          <ol className="kw-doc__steps">
            <li>Open a page from the menu on the left or from the dashboard.</li>
            <li>Change the words in the fields.</li>
            <li>
              Press the eye icon, beside the publish button, to see the real page beside the
              form.
            </li>
            <li>
              Press <strong>Save draft</strong> while you are still deciding, or{" "}
              <strong>Publish changes</strong> when it reads the way you want.
            </li>
          </ol>
        </section>

        <section className="kw-doc__section">
          <h2>Draft and published are two different things</h2>
          <p>
            Every page has a published version, which is what visitors see, and a working
            draft, which only signed-in people see. Saving a draft changes nothing on the
            live site. Publishing replaces the live version with your draft.
          </p>
          <p>
            Each publish is kept. The <strong>Versions</strong> tab at the top of a page
            lists them, and any earlier version can be restored, so a change you regret
            takes about ten seconds to undo.
          </p>
        </section>

        <section className="kw-doc__section">
          <h2>Seeing it before anyone else does</h2>
          <p>
            The eye icon beside the publish button opens live preview: the real page on the
            right, the form on the left. The page refreshes a couple of seconds after you
            stop typing, once your draft has saved itself. The dropdown above it
            switches between phone, tablet and desktop widths. Most visitors arrive on a
            phone, so it is worth looking at that width before publishing.
          </p>
          <p>
            After using preview, your own browser may keep showing drafts on the live
            pages. A red bar at the top of the page says so whenever that is the case.
            Press <strong>Leave draft view</strong> on it to see exactly what visitors see.
          </p>
        </section>

        <section className="kw-doc__section">
          <h2>Moving between pages</h2>
          <p>
            The <strong>Page</strong> dropdown above the publish button moves straight to
            another page. The menu on the left lists the same four pages from anywhere in
            the back end, with the publication state of each beside it.
          </p>
        </section>

        <section className="kw-doc__section">
          <h2>Links</h2>
          <p>
            A link to another page on this site starts with a slash, for example{" "}
            <code>/admissions</code>. A link to a point further down the same page starts
            with a hash. A link to the current university website is a full address
            beginning with <code>https://</code>, and its label should say so, because the
            two sites look different and visitors notice.
          </p>
        </section>

        <section className="kw-doc__section">
          <h2>What is not editable, and why</h2>
          <p>
            Layout, colour, type, spacing and pictures are fixed. They come from the brand guide, and
            the colour combinations have been checked for contrast so the site stays legible
            to people with low vision. An editor cannot change those by accident, which is
            deliberate. Layout and picture changes are a development request, and so are
            the site header, the footer and the program listings.
          </p>
        </section>

        <section className="kw-doc__section">
          <h2>Who can do what</h2>
          <ul className="kw-doc__list">
            <li>
              <strong>Editor</strong> writes and saves drafts, and cannot publish.
            </li>
            <li>
              <strong>Publisher</strong> writes, saves and publishes.
            </li>
            <li>
              <strong>Administrator</strong> does all of that and manages accounts.
            </li>
          </ul>
        </section>

        <section className="kw-doc__section">
          <h2>If something looks wrong</h2>
          <p>
            Check the <strong>Versions</strong> tab first and restore the last version that
            was right. If the live site and the preview disagree, give it a minute: a
            published page is rebuilt in the background and the old one can be served for a
            short time afterwards.
          </p>
        </section>

        <footer className="kw-doc__footer">
          {firstPage ? (
            <a className="kw-doc__cta" href={firstPage.href ?? `${adminRoute}`}>
              Open the {firstPage.label} page
            </a>
          ) : null}
          <TourButton variant="quiet">Start the tour again</TourButton>
        </footer>
      </article>
    </Gutter>
  );
}
