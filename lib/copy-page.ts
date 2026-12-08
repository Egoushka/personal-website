/**
 * "Copy as Markdown" on a docs page: the page's own .md file, which is what an
 * agent would be given, to the clipboard. The button's label says what happened;
 * a live region announces it. Loaded on the first click (components/PostEnhancements.tsx),
 * so no page pays for it in first-load JS. Timers go in the caller's set, which
 * it clears when the page goes away.
 */
export function copyPage(button: HTMLElement, timers: Set<number>) {
  const label = button.querySelector(".copy-md-label");
  const status = button.parentElement?.querySelector(".copy-md-status");
  const say = (text: string, short: string) => {
    if (status) status.textContent = text;
    if (label) label.textContent = short;
    const t = window.setTimeout(() => {
      timers.delete(t);
      if (status) status.textContent = "";
      if (label) label.textContent = "Copy as Markdown";
    }, 1800);
    timers.add(t);
  };
  if (!navigator.clipboard) return say("Copy failed", "Copy failed");
  fetch(button.dataset.copyMd!)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then((text) => navigator.clipboard.writeText(text))
    .then(
      () => say("Page copied as Markdown", "Copied"),
      () => say("Copy failed", "Copy failed"),
    );
}
