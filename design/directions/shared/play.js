const C = [0, 140, 150, 170, 180, 190, 200, 220, 230, 240];
const on = (sel, fn) => document.querySelectorAll(`[data-play="${sel}"]`).forEach(fn);
on("oven", (el) => {
  const r = el.querySelector("input"), knob = el.querySelector(".knob");
  const set = () => { const v = +r.value; el.style.setProperty("--mark", v); el.querySelector("[data-m]").textContent = v; el.querySelector("[data-c]").textContent = C[v]; r.setAttribute("aria-valuetext", `Mark ${v}, ${C[v]} degrees`); };
  r.addEventListener("input", set);
  const aim = (e) => { const b = knob.getBoundingClientRect(); let a = Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI; r.value = Math.max(1, Math.min(9, Math.round((a + 135) / 33.75) + 1)); set(); };
  knob.addEventListener("pointerdown", (e) => { e.preventDefault(); r.focus({ preventScroll: true }); knob.setPointerCapture(e.pointerId); aim(e); });
  knob.addEventListener("pointermove", (e) => knob.hasPointerCapture(e.pointerId) && aim(e));
});
on("vat", (el) => {
  const i = el.querySelector("input"), o = el.querySelector("output");
  const set = () => {
    const d = i.value.replace(/[^0-9]/g, "");
    if (d.length !== 10) { o.dataset.ok = "wait"; o.textContent = `Ten digits needed, this has ${d.length}.`; return; }
    if (!/^[01]/.test(d)) { o.dataset.ok = "no"; o.textContent = "Belgian numbers start with 0 or 1."; return; }
    const want = String(97 - (+d.slice(0, 8) % 97)).padStart(2, "0"), good = want === d.slice(8);
    o.dataset.ok = good ? "yes" : "no"; o.textContent = good ? "Well formed. Safe to store." : `Mistyped. The last two digits should be ${want}.`;
  };
  i.addEventListener("input", set); el.addEventListener("submit", (e) => e.preventDefault());
});
on("ok", (el) => { const b = el.querySelector("button"); b.addEventListener("click", () => { const p = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", p); el.classList.toggle("clean", p); }); });
on("approve", (el) => el.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { const y = b.dataset.a === "yes"; el.dataset.done = b.dataset.a; el.querySelector(".after").textContent = y ? "Alarm set for 07:30." : "Fine. Nothing changed."; })));
on("panels", (el) => el.querySelectorAll(".pane").forEach((p) => {
  const room = el.querySelector(".room"); let s;
  const put = (x, y) => { p.style.setProperty("--x", Math.max(0, Math.min(56, x))); p.style.setProperty("--y", Math.max(0, Math.min(52, y))); };
  const at = () => [+p.style.getPropertyValue("--x"), +p.style.getPropertyValue("--y")];
  p.addEventListener("pointerdown", (e) => { p.setPointerCapture(e.pointerId); s = [e.clientX, e.clientY, ...at()]; });
  p.addEventListener("pointermove", (e) => { if (!s || !p.hasPointerCapture(e.pointerId)) return; const b = room.getBoundingClientRect(); put(s[2] + (e.clientX - s[0]) / b.width * 100, s[3] + (e.clientY - s[1]) / b.height * 100); });
  p.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!k) return; e.preventDefault(); const [x, y] = at(); put(x + k[0], y + k[1]); });
}));
document.querySelectorAll("[data-open]").forEach((b) => {
  const flip = (e) => {
    e.preventDefault(); const was = b.getAttribute("aria-expanded") === "true";
    document.querySelectorAll("[data-open]").forEach((o) => { const is = o === b && !was; o.setAttribute("aria-expanded", is); document.getElementById(o.getAttribute("aria-controls")).hidden = !is; });
  };
  b.addEventListener("click", (e) => { if (!e.metaKey && !e.ctrlKey) flip(e); });
  b.addEventListener("keydown", (e) => { if (e.key === " ") flip(e); });
});
