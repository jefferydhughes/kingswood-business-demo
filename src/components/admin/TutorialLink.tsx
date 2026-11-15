import type { ServerProps } from "payload";

/**
 * A link to the tutorial, pinned below the collection links in the navigation.
 *
 * Help that lives only in a tour is help that disappears once the tour is
 * dismissed. This link is always in the same place, so an editor who forgets a
 * step has somewhere to go without asking anyone.
 */
export function TutorialLink({ payload, user }: ServerProps) {
  if (!user) return null;

  const adminRoute = payload.config.routes.admin ?? "/admin";

  return (
    <div className="kw-tutorial-link">
      <a className="kw-tutorial-link__anchor" href={`${adminRoute}/tutorial`}>
        <span aria-hidden="true" className="kw-tutorial-link__mark">
          ?
        </span>
        <span>Tutorial</span>
      </a>
    </div>
  );
}
