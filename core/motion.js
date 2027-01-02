// Mouvements : un geste par icône, la couverture touchée qui devient la fiche, le contenu qui suit les onglets.
// Les animations elles-mêmes sont dans motion.css. Sans View Transitions, ou si la personne réduit les animations, tout marche sans.
const root = globalThis.document?.documentElement;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const top = () => [...document.querySelectorAll('.layer')].at(-1);

/* ---------- Icônes ---------- */
let last = null;
if (root) {
  if (!document.startViewTransition) root.classList.add('plain'); // simple apparition à la place. Jamais en permanence : elle rejouerait à la fin du passage
  addEventListener('click', (e) => {
    last = e.target;
    const b = e.target.closest?.('button,a,summary'), svg = b?.querySelector('svg[data-n]');
    if (!svg) return;
    const off = b.getAttribute('aria-pressed') === 'true';
    delete b.dataset.hit; void b.offsetWidth; // relance le geste si on retape vite
    b.dataset.hit = off ? 'off' : svg.dataset.n;
    clearTimeout(b.hit); b.hit = setTimeout(() => delete b.dataset.hit, 700);
  }, true);
}

/* ---------- Écrans ---------- */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const origins = new WeakMap(); // fiche ouverte : la couverture d'où elle vient
const coverOf = (el) => el?.closest?.('.tile,.slide,.mini,.reco')?.querySelector('.cover') ?? null;
const name = (el, n) => { if (el) el.style.viewTransitionName = n; };
const PARTS = { '.txt': 'txt', '.float button': 'shut', '.panel': 'panel' };
const tag = (l, on) => { if (!l) return; name(l, on ? 'layer' : ''); for (const [s, n] of Object.entries(PARTS)) name(l.querySelector(s), on ? n : ''); };
const visible = (el) => { if (!el?.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };

let busy = false;
/** kind : title, sheet ou push, suivi de -in ou -out. fn : ce qui change l'écran. must : à faire même si un autre écran arrive ; sinon un second appui trop rapide est ignoré. */
export function move(kind, fn, must) {
  if (busy) return must && fn();
  delete root.dataset.sub; delete root.dataset.dir;
  if (calm() || !document.startViewTransition || document.visibilityState !== 'visible') return fn();
  const out = kind.endsWith('-out'), old = out ? top() : null;
  let from = out ? origins.get(old) : kind === 'title-in' ? coverOf(last) : null, art = old?.querySelector('.art'), now = null;
  if (out && (!art || old.querySelector('.screen').scrollTop > 160)) from = null; // l'image n'est plus à l'écran
  tag(old, true);
  if (from) name(out ? art : from, 'hero');
  root.dataset.vt = kind; busy = true;
  const t = document.startViewTransition(async () => {
    try { fn(); await wait(0); } finally { busy = false; } // laisse Preact dessiner
    if (out) { if (visible(from)) name(from, 'hero'); return; }
    name(from, ''); now = top(); tag(now, true); art = now?.querySelector('.art');
    if (from && now) { origins.set(now, from); name(art, 'hero'); await Promise.race([art?.querySelector('img')?.decode().catch(() => {}), wait(80)]); }
  });
  t.ready.catch(() => {});
  t.finished.catch(() => {}).finally(() => { tag(old, false); tag(now, false); name(from, ''); name(art, ''); if (root.dataset.vt === kind) delete root.dataset.vt; });
}
let clean;
/** Onglets : le contenu arrive du côté où il se trouve. which : dir (barre du bas) ou sub (onglets d'une page). */
export function side(which, a, b) {
  delete root.dataset.dir; delete root.dataset.sub; clearTimeout(clean);
  if (a === b || a < 0) return;
  root.dataset[which] = b > a ? 'next' : 'prev';
  clean = setTimeout(() => { delete root.dataset[which]; }, 400);
}
