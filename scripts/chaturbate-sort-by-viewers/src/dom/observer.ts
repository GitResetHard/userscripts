import { ALL_VIEW_CLASS, BAR_CLASS } from "../ui/styles";

const OWN_UI = `.${BAR_CLASS}, .${ALL_VIEW_CLASS}`;

/**
 * Calls `onChange` (at most once per animation frame) whenever the page's DOM or text
 * changes. The room list is a React SPA: pagination, filters and category switches swap
 * cards in place, and viewer counts refresh live. Attribute writes (our `order` styles)
 * and changes inside our own UI are ignored, so re-sorting cannot loop.
 */
export function observePage(onChange: () => void): void {
  let frame = 0;
  const schedule = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };

  new MutationObserver((records) => {
    for (const record of records) {
      const target =
        record.target instanceof Element
          ? record.target
          : record.target.parentElement;
      if (target?.closest(OWN_UI)) continue;
      schedule();
      return;
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}
