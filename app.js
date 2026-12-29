// Progressive enhancement only: every page also works without this file.
const calm = () => document.documentElement.dataset.motion === 'less';
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

for (const b of $$('[data-copy]')) {
  b.hidden = false;
  const label = b.querySelector('span'), old = label.textContent;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); }
    catch { // clipboard API needs https; fall back for plain http
      const t = Object.assign(document.createElement('textarea'), { value: b.dataset.copy, readOnly: true });
      document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); b.focus();
    }
    label.textContent = 'تم النسخ'; b.classList.add('copied');
    setTimeout(() => { label.textContent = old; b.classList.remove('copied'); }, 1800);
  });
}
for (const f of $$('form[data-confirm]')) f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); });

// Roster: narrow the list while typing. Arabic letters people swap (أ/ا, ة/ه, ى/ي) count as the same.
const fold = (x) => x.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(\d) (?=\d)/g, '$1');
for (const i of $$('[data-filter]')) {
  const rows = $$(`${i.dataset.filter} [data-find]`), none = document.querySelector('[data-none]');
  i.addEventListener('input', () => { const w = fold(i.value).split(/\s+/).filter(Boolean); let n = 0; for (const r of rows) { const on = w.every((x) => fold(r.dataset.find).includes(x)); r.hidden = !on; n += on; } if (none) none.hidden = n > 0; });
}
if (!document.querySelector('[data-ticket]')) for (const b of $$('[data-print]')) { b.hidden = false; b.addEventListener('click', () => print()); }

const form = document.querySelector('form[data-reg]');
if (form) {
  const steps = $$('[data-step]', form), prog = document.querySelector('[data-prog]');
  const key = `reg-${form.dataset.reg}`, last = steps.length - 1;
  const file = form.elements.receipt, submit = form.querySelector('[data-submit]');
  const store = { get: () => { try { return JSON.parse(sessionStorage.getItem(key)) || {}; } catch { return {}; } }, set: (v) => { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } } };
  const FIELDS = ['full_name', 'phone', 'grade'].filter((n) => form.elements[n]);
  let step = 0;

  const setErr = (k, msg) => {
    const p = form.querySelector(`[data-err="${k}"]`);
    if (p) { p.textContent = msg || ''; p.hidden = !msg; }
    if (form.elements[k]) form.elements[k].setAttribute('aria-invalid', String(!!msg));
  };
  const check = {
    full_name: (v) => (v.trim().length < 5 || !v.trim().includes(' ') ? 'اكتب الاسم واللقب كاملين.' : ''),
    phone: (v) => {
      const d = v.replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, '').replace(/^(00)?213(?=0?[567]\d{8}$)/, '').replace(/^0?/, '0');
      return /^0[567]\d{8}$/.test(d) ? '' : 'اكتب رقم هاتف محمول صحيحا يبدأ بـ 05 أو 06 أو 07.';
    },
    grade: (v) => (v ? '' : 'اختر من القائمة.'),
  };
  const validInfo = () => {
    let first;
    for (const n of FIELDS) { const m = check[n](form.elements[n].value); setErr(n, m); if (m) first ||= form.elements[n]; }
    first?.focus();
    return !first;
  };
  const save = () => store.set({ step, ...Object.fromEntries(FIELDS.map((n) => [n, form.elements[n].value])) });

  const show = (i, move = true) => {
    form.classList.toggle('going-back', i < step);
    step = i;
    steps.forEach((s, j) => { s.hidden = j !== i; });
    [...prog.children].forEach((li, j) => { li.classList.toggle('on', j <= i); if (j === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    if (i === last) {
      const dl = form.querySelector('[data-review]');
      dl.replaceChildren(...FIELDS.map((n) => {
        const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd');
        t.textContent = { full_name: 'الاسم', phone: 'الهاتف' }[n] || form.elements[n].closest('label').firstChild.textContent; v.textContent = form.elements[n].value; if (n === 'phone') v.dir = 'ltr';
        d.append(t, v); return d;
      }));
      dl.hidden = false;
    }
    save();
    if (move) { const l = steps[i].querySelector('legend'); l.tabIndex = -1; l.focus({ preventScroll: true }); prog.scrollIntoView({ block: 'start' }); }
  };

  prog.hidden = false;
  for (const b of $$('[data-next],[data-back]', form)) {
    b.hidden = false;
    b.addEventListener('click', () => { if ('back' in b.dataset) show(step - 1); else if (step > 0 || validInfo()) show(step + 1); });
  }
  // Phones often reload this tab after the switch to the BaridiMob app: restore what was typed.
  const saved = store.get();
  for (const n of FIELDS) if (saved[n] && !form.elements[n].value) form.elements[n].value = saved[n];
  form.addEventListener('input', save);
  const ready = FIELDS.every((n) => !check[n](form.elements[n].value));
  show(ready && saved.step > 0 && saved.step <= last ? saved.step : 0, false);

  let receipt = null;
  const shrink = async (f) => {
    if (!f.type.startsWith('image/') || f.size < 1.2e6) return f;
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
      return blob && blob.size < f.size ? new File([blob], 'receipt.jpg', { type: 'image/jpeg' }) : f;
    } catch { return f; }
  };
  const pick = async (f) => {
    const img = form.querySelector('[data-preview]'), name = form.querySelector('[data-file]');
    receipt = null; img.hidden = true;
    if (!f) { name.textContent = 'اختر صورة الوصل'; return; }
    submit.disabled = true;
    const g = await shrink(f);
    submit.disabled = false;
    if (!/^image\/(jpeg|png|webp)$|^application\/pdf$/.test(g.type)) { name.textContent = 'اختر صورة الوصل'; return setErr('receipt', 'الملف يجب أن يكون صورة أو PDF.'); }
    if (g.size > 8 * 1024 * 1024) { name.textContent = 'اختر صورة الوصل'; return setErr('receipt', 'الملف أكبر من 8 ميغا.'); }
    receipt = g; setErr('receipt', ''); name.textContent = f.name;
    if (g.type.startsWith('image/')) { URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(g); img.hidden = false; }
  };
  if (file) {
    file.addEventListener('change', () => pick(file.files[0]));
    const drop = form.querySelector('[data-drop]');
    for (const t of ['dragover', 'dragleave', 'drop']) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); if (t === 'drop' && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (step !== last) { if (step > 0 || validInfo()) show(step + 1); return; }
    if (submit.disabled) return;
    setErr('form', '');
    if (file && !receipt) { setErr('receipt', 'ارفع صورة وصل الدفع.'); file.focus(); return; }
    const data = new FormData();
    for (const n of FIELDS) data.set(n, form.elements[n].value);
    if (receipt) data.set('receipt', receipt, receipt.name);
    const old = submit.textContent;
    submit.disabled = true; submit.setAttribute('aria-busy', 'true'); submit.textContent = 'جار الإرسال...';
    try {
      const r = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const j = await r.json();
      if (j.to) { try { sessionStorage.removeItem(key); } catch { /* private mode */ } location.replace(j.to); return; }
      if (FIELDS.some((n) => j.errors[n])) show(0);
      for (const [k, m] of Object.entries(j.errors)) setErr(k, m);
      if (j.errors.form) form.querySelector('[data-err="form"]').scrollIntoView({ block: 'center' });
    } catch { setErr('form', 'لم يصل الطلب. راجع الإنترنت ثم اضغط «أكد التسجيل» مرة أخرى. معلوماتك محفوظة.'); form.querySelector('[data-err="form"]').scrollIntoView({ block: 'center' }); }
    submit.disabled = false; submit.removeAttribute('aria-busy'); submit.textContent = old;
  });
}

// ---- header: dark mode, small-screen menu, active section
const themeBtn = document.querySelector('[data-theme-btn]');
if (themeBtn) {
  const root = document.documentElement;
  const sync = () => themeBtn.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  themeBtn.hidden = false; sync();
  const flip = () => {
    if (root.dataset.theme === 'dark') delete root.dataset.theme; else root.dataset.theme = 'dark';
    try { localStorage.setItem('theme', root.dataset.theme || 'light'); } catch { /* storage blocked */ }
    sync();
  };
  themeBtn.addEventListener('click', () => {
    if (!document.startViewTransition) return flip();
    const b = themeBtn.getBoundingClientRect(); // the new theme spreads from the button
    root.style.setProperty('--tx', `${b.x + b.width / 2}px`); root.style.setProperty('--ty', `${b.y + b.height / 2}px`);
    root.classList.add('theming');
    document.startViewTransition(flip).finished.finally(() => root.classList.remove('theming'));
  });
}
const bar = document.querySelector('[data-top]'), menu = document.querySelector('[data-menu]');
if (menu) {
  const open = (on) => { bar.classList.toggle('open', on); menu.setAttribute('aria-expanded', String(on)); };
  menu.addEventListener('click', () => open(!bar.classList.contains('open')));
  bar.addEventListener('click', (e) => { if (e.target.closest('nav a')) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { open(false); menu.focus(); } });
}
const spies = $$('[data-spy]').map((a) => [a, document.querySelector('.home') && document.getElementById(a.dataset.spy)]).filter(([, s]) => s);
if (spies.length) {
  const io = new IntersectionObserver((es) => { for (const e of es) for (const [a, s] of spies) if (s === e.target) { if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } }, { rootMargin: '-45% 0px -50%' });
  spies.forEach(([, s]) => io.observe(s));
}

const motionBtn = document.querySelector('[data-motion-btn]');
if (motionBtn) {
  const label = () => { motionBtn.textContent = calm() ? 'شغل كل الحركات' : 'خفف الحركات'; };
  motionBtn.hidden = false; label();
  motionBtn.addEventListener('click', () => {
    document.documentElement.dataset.motion = calm() ? 'full' : 'less';
    try { localStorage.setItem('motion', document.documentElement.dataset.motion); } catch { /* storage blocked */ }
    label();
  });
}

// ---- press feedback on anything interactive: the element springs, a ring and sparks leave the pointer
{
  const HIT = 'a, button, summary, label, select, input, textarea, .card, .row, .tile, .coin, .poster, .orbit, .rail, .quote, .cap, .books, .openbook, .steps li, .facts > div';
  const put = (cls, x, y, vars = {}) => {
    const s = document.createElement('i'); s.className = cls; s.setAttribute('aria-hidden', 'true');
    s.style.left = `${x}px`; s.style.top = `${y}px`; for (const k in vars) s.style.setProperty(k, vars[k]);
    s.addEventListener('animationend', () => s.remove()); document.body.append(s);
  };
  const press = (el, x, y) => {
    const typing = el.matches('input:not([type=checkbox],[type=radio],[type=file]), textarea, select');
    if (!typing) el.animate([{ scale: 1 }, { scale: 0.94, offset: 0.3 }, { scale: 1.035, offset: 0.7 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
    put('burst', x, y);
    if (!typing && !calm()) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + Math.random() * 0.6, d = 38 + Math.random() * 34; put('spark', x, y, { '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px` }); }
  };
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest?.(HIT); if (el && !el.disabled && e.button === 0) press(el, e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    const el = e.target.closest?.('a, button, summary, input[type=checkbox], input[type=radio]'); if (!el) return;
    const b = el.getBoundingClientRect(); press(el, b.x + b.width / 2, b.y + b.height / 2);
  });
}

// ---- hero carousel: native scroll-snap, dots only jump to a slide
const slider = document.querySelector('[data-slider]');
if (slider) {
  const track = slider.querySelector('.slides'), slides = [...track.children], dots = slider.querySelector('[data-dots]');
  const btns = slides.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', `الشريحة ${i + 1} من ${slides.length}`);
    b.addEventListener('click', () => track.scrollBy({ left: s.getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: calm() ? 'auto' : 'smooth' }));
    dots.append(b); return b;
  });
  dots.hidden = false; btns[0].setAttribute('aria-current', 'true');
  const io = new IntersectionObserver((es) => { for (const e of es) { const i = slides.indexOf(e.target); if (e.isIntersecting) btns[i].setAttribute('aria-current', 'true'); else btns[i].removeAttribute('aria-current'); e.target.inert = !e.isIntersecting; } }, { root: track, threshold: 0.6 });
  slides.forEach((s) => io.observe(s));
}

// ---- reveal on scroll, and a skeleton while posters load
const hidden = $$('[data-reveal]').filter((e) => e.getBoundingClientRect().top > innerHeight);
if (hidden.length && !calm()) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -6%' });
  hidden.forEach((e) => { e.classList.add('wait'); io.observe(e); });
}
for (const img of $$('.card-pic>img')) if (!img.complete) {
  const c = img.closest('.card'); c.classList.add('loading');
  for (const t of ['load', 'error']) img.addEventListener(t, () => c.classList.remove('loading'), { once: true });
}

// Liquid glass: bend what is behind the rim of a panel, as a thick lens would.
// Only Chromium accepts SVG filters in backdrop-filter; elsewhere the CSS blur stays.
const lens = [...document.querySelectorAll('[data-lens]')];
if (lens.length && navigator.userAgentData?.brands.some((b) => b.brand === 'Chromium')
  && matchMedia('(min-width: 900px) and (hover: hover)').matches && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', 0); svg.setAttribute('height', 0);
  svg.style.position = 'absolute';
  document.body.append(svg);
  const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); parent.append(e); return e; };

  const map = (w, h, r, rim) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2, py = j + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
      const inside = r - len - Math.min(Math.max(qx, qy), 0); // distance to the edge
      let nx = 0, ny = 0;
      if (len) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
      const m = inside < rim ? (1 - Math.max(0, inside) / rim) ** 2 : 0, o = (j * w + i) * 4;
      d[o] = 128 - 127 * m * nx * Math.sign(px); d[o + 1] = 128 - 127 * m * ny * Math.sign(py); d[o + 2] = 128; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL();
  };
  const apply = (el, n) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h || el.dataset.size === `${w}x${h}`) return;
    el.dataset.size = `${w}x${h}`;
    const css = getComputedStyle(el), r0 = parseFloat(css.borderTopLeftRadius);
    const r = Math.min(css.borderTopLeftRadius.endsWith('%') ? (r0 / 100) * w : r0, w / 2, h / 2), rim = Math.min(34, h / 3);
    svg.querySelector(`#lens-${n}`)?.remove();
    const f = mk('filter', { id: `lens-${n}`, filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB' }, svg);
    mk('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: el.classList.contains('top-in') ? 7 : 2.5, result: 'b' }, f);
    mk('feImage', { href: map(w, h, r, rim), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }, f);
    mk('feDisplacementMap', { in: 'b', in2: 'm', scale: 90, xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    el.style.backdropFilter = `url(#lens-${n}) saturate(1.5)`;
  };
  let t;
  const seen = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => lens.forEach(apply), 120); });
  lens.forEach((el) => seen.observe(el));
}
