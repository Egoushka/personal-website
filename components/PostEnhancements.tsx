"use client";

import { useEffect } from "react";

/**
 * The two behaviours of a post or docs page: the code blocks' Copy button and
 * the contents list's current-section mark. Renders nothing; both are decoration
 * over markup that already works — with this gone the code is still
 * selectable and the contents list is still a list of working links.
 *
 * Mounted once per post and keyed on the slug, so a soft navigation tears the
 * old listeners down before the next page installs its own. A plain inline
 * script did not: its listeners outlived the page they were written for.
 */
export default function PostEnhancements() {
  useEffect(() => {
    const timers = new Set<number>();

    // One delegated listener rather than one per block: it survives any
    // reconciliation of the code blocks and costs nothing per block.
    function onClick(e: MouseEvent) {
      const page = (e.target as Element | null)?.closest?.<HTMLElement>("[data-copy-md]");
      // Docs pages only: its code loads on the first click, so a post that has no
      // such button does not carry it in its first-load JS.
      if (page) return void import("@/lib/copy-page").then((m) => m.copyPage(page, timers));
      const button = (e.target as Element | null)?.closest?.(".copy-btn");
      const block = button?.closest("figure.code");
      const pre = block?.querySelector("pre");
      if (!button || !block || !pre) return;
      const status = block.querySelector(".copy-status");
      const code = pre.querySelector("code") ?? pre;
      const say = (text: string, ok: boolean) => {
        // The button shows it; the status span is what a screen reader hears.
        if (status) status.textContent = text;
        button.textContent = ok ? "Copied" : "Failed";
        button.classList.toggle("is-copied", ok);
        const t = window.setTimeout(() => {
          timers.delete(t);
          if (status) status.textContent = "";
          button.textContent = "Copy";
          button.classList.remove("is-copied");
        }, 1600);
        timers.add(t);
      };
      // The clipboard is undefined outside a secure context.
      if (!navigator.clipboard) return say("Copy failed", false);
      navigator.clipboard.writeText((code as HTMLElement).innerText).then(
        () => say("Copied", true),
        () => say("Copy failed", false),
      );
    }
    document.addEventListener("click", onClick);

    // A page with a rail renders its contents twice (components/Toc.tsx): the
    // rail and a disclosure, one of them displayed. Both are marked alike; the
    // headings are read once, from the first list.
    const lists = Array.from(document.querySelectorAll<HTMLOListElement>("[data-toc] .toc"));
    const heads = Array.from(lists[0]?.querySelectorAll("a") ?? []).map((a) => {
      try { return document.getElementById(decodeURIComponent(a.hash.slice(1))); }
      catch { return null; }
    });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cur = -1;
    let frame = 0;

    function mark() {
      frame = 0;
      if (lists.length === 0 || heads.length === 0) return;
      // The last heading whose top has passed the reading line.
      let i = 0;
      heads.forEach((h, j) => { if (h && h.getBoundingClientRect().top <= 140) i = j; });
      if (i === cur) return;
      cur = i;
      for (const ol of lists) {
        const links = Array.from(ol.querySelectorAll("a"));
        links.forEach((a, k) => {
          if (k === i) a.setAttribute("aria-current", "location");
          else a.removeAttribute("aria-current");
        });
        const li = links[i]?.parentElement;
        if (!li) continue;
        ol.style.setProperty("--toc-y", `${li.offsetTop}px`);
        ol.style.setProperty("--toc-h", `${li.offsetHeight}px`);
        // The rail scrolls on its own once the list outruns the viewport.
        const box = ol.closest<HTMLElement>("[data-toc]");
        if (box && box.scrollHeight > box.clientHeight + 1) {
          const top = ol.offsetTop + li.offsetTop - box.clientHeight / 2 + li.offsetHeight / 2;
          box.scrollTo({ top, behavior: still.matches ? "auto" : "smooth" });
        }
      }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(mark); };
    const onResize = () => { cur = -1; schedule(); };

    if (lists.length > 0) {
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
      mark();
    }

    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return null;
}
