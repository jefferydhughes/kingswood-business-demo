"use client";

/**
 * Starts the guided tour. The tour listens on the window rather than being
 * imported here, so a button can sit anywhere in the admin, including inside a
 * server component, without the two needing to know about each other.
 */
export function TourButton({
  children = "Start the tour",
  variant = "primary",
}: {
  children?: string;
  variant?: "primary" | "quiet";
}) {
  return (
    <button
      className={`kw-tour-button kw-tour-button--${variant}`}
      onClick={() => window.dispatchEvent(new CustomEvent("kw-tour:start"))}
      type="button"
    >
      {children}
    </button>
  );
}
