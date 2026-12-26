/**
 * Shared mobile bottom-sheet surface for dialogs, menus, and selects.
 * Desktop keeps the usual centered / anchored overlay; `md` and up opt out.
 */

/** Centered dialog → bottom sheet under `md`. */
export const mobileDialogSheetClassName = [
  // Mobile sheet (important max-width beats consumer `max-w-*` props)
  "inset-x-0 bottom-0 top-auto max-h-[min(92dvh,100%)] w-full max-md:!max-w-none translate-x-0 translate-y-0 rounded-t-lg rounded-b-none",
  "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
  "data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100",
  "pb-[max(1.5rem,env(safe-area-inset-bottom))]",
  // Desktop modal
  "md:inset-auto md:left-[50%] md:top-[50%] md:max-h-[calc(100dvh-2rem)] md:w-[calc(100%-2rem)] md:max-w-lg md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-lg md:pb-6",
  "md:data-[state=closed]:slide-out-to-left-1/2 md:data-[state=closed]:slide-out-to-top-[49%]",
  "md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=open]:slide-in-from-top-[49%]",
  "md:data-[state=closed]:zoom-out-[0.98] md:data-[state=open]:zoom-in-[0.98]",
].join(" ");

/** Alert dialogs are slightly narrower on desktop. */
export const mobileAlertDialogSheetClassName = [
  "inset-x-0 bottom-0 top-auto max-h-[min(92dvh,100%)] w-full max-md:!max-w-none translate-x-0 translate-y-0 rounded-t-lg rounded-b-none",
  "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
  "data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100",
  "pb-[max(1.5rem,env(safe-area-inset-bottom))]",
  "md:inset-auto md:left-[50%] md:top-[50%] md:w-[calc(100%-2rem)] md:max-w-md md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-lg md:pb-6",
  "md:data-[state=closed]:slide-out-to-left-1/2 md:data-[state=closed]:slide-out-to-top-[49%]",
  "md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=open]:slide-in-from-top-[49%]",
  "md:data-[state=closed]:zoom-out-[0.98] md:data-[state=open]:zoom-in-[0.98]",
].join(" ");

/**
 * Floating menus / selects → full-width bottom sheet under `md`.
 * `!` overrides Radix inline top/left/transform from the popper.
 * The popper *wrapper* still applies `transform` and `will-change: transform`,
 * which trap `position:fixed`; `globals.css` clears both under `md`.
 */
export const mobileFloatingSheetClassName = [
  "max-md:!fixed max-md:!inset-x-0 max-md:!bottom-0 max-md:!left-0 max-md:!right-0 max-md:!top-auto",
  "max-md:!z-50 max-md:!max-h-[min(85dvh,100%)] max-md:!w-full max-md:!min-w-full",
  "max-md:!translate-x-0 max-md:!translate-y-0 max-md:!transform-none",
  "max-md:rounded-t-lg max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0",
  "max-md:p-2 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]",
  "max-md:data-[state=open]:slide-in-from-bottom max-md:data-[state=closed]:slide-out-to-bottom",
  "max-md:data-[state=open]:zoom-in-100 max-md:data-[state=closed]:zoom-out-100",
  "max-md:overflow-y-auto",
].join(" ");

/**
 * Dimmer rendered *inside* Select/Dropdown content (not as a Portal sibling).
 *
 * Select's Portal always mounts its child; closed Content moves to a
 * DocumentFragment. A sibling overlay under Portal therefore stayed on screen
 * (Settings mobile). Keep the dimmer inside Content, pointer-events-none so
 * outside-click dismiss still works.
 */
export const mobileFloatingSheetOverlayClassName = [
  "pointer-events-none fixed inset-0 -z-10 bg-black/40 backdrop-blur-[2px]",
  "dark:bg-black/70 md:hidden",
].join(" ");

/** Drag-handle pill for mobile sheets. */
export const mobileSheetHandleClassName =
  "mx-auto mb-1 h-1 w-10 shrink-0 rounded-full bg-border-strong md:hidden";
