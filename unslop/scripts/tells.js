// unslop / tells.js: the 20-tell detector. Runs inside the page and defines window.__unslop:
//   __unslop.pre()    once after load, before scrolling: records what is hidden below the fold
//   __unslop.audit()  after scrolling through the page and back to the top: returns the report
// audit.mjs injects it. Without it, paste this whole file into a browser tool's JavaScript runner,
// scroll the page, scroll back up, then run __unslop.audit().
// Each tell comes back 'found', 'check' (look at it yourself) or 'clear'. Heuristic: it helps, you judge.
(() => {
  'use strict';

  // ---------- helpers ----------
  const STYLE = new Map();
  const PSEUDO = new Map();
  const st = (el) => { let s = STYLE.get(el); if (!s) { s = getComputedStyle(el); STYLE.set(el, s); } return s; };
  const pseudo = (el, which) => {
    let p = PSEUDO.get(el);
    if (!p) { p = {}; PSEUDO.set(el, p); }
    return p[which] || (p[which] = getComputedStyle(el, which));
  };
  const px = (v) => parseFloat(v) || 0;
  const rect = (el) => el.getBoundingClientRect();
  const absTop = (el) => Math.round(rect(el).top + scrollY);
  const clip = (t, n = 72) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  const textOf = (el) => (el ? el.innerText || el.textContent || '' : '');
  const ownText = (el) => { let t = ''; for (const c of el.childNodes) if (c.nodeType === 3) t += c.nodeValue; return t.replace(/\s+/g, ' ').trim(); };
  const hasContent = (c) => c && c !== 'none' && c !== 'normal';
  function name(el) {
    if (!el || !el.tagName) return '?';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = (el.getAttribute('class') || '').trim().split(/\s+/).filter((c) => c && c.length < 32).slice(0, 2);
    if (cls.length) s += '.' + cls.join('.');
    return s;
  }
  const where = (el, what) => `${name(el)} y=${absTop(el)}${what ? ' — ' + clip(what) : ''}`;
  const around = (s, i, len, pad = 34) => {
    const a = Math.max(0, i - pad), b = Math.min(s.length, i + len + pad);
    return (a > 0 ? '…' : '') + s.slice(a, b).replace(/\s+/g, ' ').trim() + (b < s.length ? '…' : '');
  };

  // Any CSS colour (rgb, hex, hsl, oklch, color()) to rgba, through a 1×1 canvas.
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const COLOURS = new Map();
  function colour(c) {
    if (!c || c === 'transparent' || c === 'none') return null;
    if (COLOURS.has(c)) return COLOURS.get(c);
    let out = null;
    try {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0,0,0,0)';
      cx.fillStyle = c;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      out = d[3] === 0 ? null : { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    } catch { out = null; }
    COLOURS.set(c, out);
    return out;
  }
  const COLOUR_TOKEN = /(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi;
  const coloursIn = (v) => (String(v || '').match(COLOUR_TOKEN) || []).map(colour).filter(Boolean);
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('');
  function hsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return { h, s, l, chroma: d * 255 };
  }
  const differs = (a, b) => !!(a && b) && Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) > 18;
  const vivid = (c) => !!c && c.a > 0.05 && hsl(c).chroma > 25;
  function bgBehind(el) {
    for (let p = el.parentElement; p; p = p.parentElement) { const c = colour(st(p).backgroundColor); if (c && c.a > 0.5) return c; }
    return { r: 255, g: 255, b: 255, a: 1 };
  }
  function radiusPx(el, s = st(el), r = rect(el)) {
    const one = (v) => { const f = String(v).split(' ')[0]; return f.endsWith('%') ? (parseFloat(f) / 100) * Math.min(r.width, r.height) : px(f); };
    return Math.min(one(s.borderTopLeftRadius), one(s.borderTopRightRadius), one(s.borderBottomRightRadius), one(s.borderBottomLeftRadius));
  }
  function shadows(v) {
    if (!v || v === 'none') return [];
    const parts = []; let depth = 0, cur = '';
    for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { parts.push(cur); cur = ''; } else cur += ch; }
    if (cur.trim()) parts.push(cur);
    return parts.map((p) => {
      const col = colour((p.match(COLOUR_TOKEN) || [])[0]);
      const [x = 0, y = 0, blur = 0, spread = 0] = (p.replace(COLOUR_TOKEN, '').match(/-?[\d.]+px/g) || []).map(px);
      return { col, x, y, blur, spread, inset: /inset/.test(p) };
    }).filter((s) => s.col && s.col.a > 0.03 && (s.blur || s.spread || s.x || s.y));
  }
  function boxed(el) {
    const s = st(el);
    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    if (sides.every((k) => px(s[`border${k}Width`]) >= 1 && s[`border${k}Style`] !== 'none' && (colour(s[`border${k}Color`]) || { a: 0 }).a > 0.08)) return 'border';
    if (shadows(s.boxShadow).some((x) => !x.inset)) return 'shadow';
    const bg = colour(s.backgroundColor);
    if (bg && bg.a > 0.3 && radiusPx(el) >= 6 && differs(bg, bgBehind(el))) return 'fill';
    return null;
  }

  function shown(el) {
    const s = st(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse') return false;
    const r = rect(el);
    return r.width > 0 && r.height > 0;
  }
  let ALL = null, TEXTS = null;
  function all() {
    if (ALL) return ALL;
    ALL = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (el) => {
        if (/^(script|style|noscript|template|head|meta|link)$/i.test(el.tagName)) return NodeFilter.FILTER_REJECT;
        if (el.tagName.toLowerCase() !== 'svg' && el.closest('svg')) return NodeFilter.FILTER_REJECT;
        if (st(el).display === 'none') return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = w.nextNode()) && ALL.length < 9000) if (shown(n)) ALL.push(n);
    return ALL;
  }
  function texts() {
    if (TEXTS) return TEXTS;
    TEXTS = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (t) => {
        const p = t.parentElement;
        if (!p || !t.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (/^(script|style|noscript|template|title)$/i.test(p.tagName)) return NodeFilter.FILTER_REJECT;
        return shown(p) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    let t;
    while ((t = w.nextNode())) TEXTS.push(t);
    return TEXTS;
  }
  const headings = () => all().filter((el) => /^H[1-3]$/.test(el.tagName) || (px(st(el).fontSize) >= 30 && ownText(el).length >= 2));
  const uniq = (a) => [...new Set(a)];
  const result = (ev, foundIf, checkIf = () => false, note = '') => ({
    status: foundIf(ev) ? 'found' : checkIf(ev) ? 'check' : 'clear',
    count: ev.length, note, evidence: ev,
  });

  // ---------- the 20 tells ----------

  // 1. Arrows on every button
  const ARROW = /(→|↗|↘|➔|➜|➝|➞|⟶|⇢|⇾|⭢|->)/;
  const ARROW_ICON = /arrow|chevron-right|move-right|caret-right/i;
  function buttonLike(el) {
    if (el.matches('button, [role="button"], input')) return true;
    const s = st(el), bg = colour(s.backgroundColor);
    if (bg && bg.a > 0.2 && differs(bg, bgBehind(el))) return true;
    if (px(s.borderTopWidth) >= 1 && px(s.borderLeftWidth) >= 1 && px(s.paddingLeft) >= 8) return true;
    return /\b(btn|button|cta)\b/i.test(el.getAttribute('class') || '');
  }
  function hasArrow(el) {
    if (ARROW.test(el.innerText || el.value || '')) return true;
    for (const p of ['::before', '::after']) if (ARROW.test(hasContent(pseudo(el, p).content) ? pseudo(el, p).content : '')) return true;
    for (const ic of el.querySelectorAll('svg, i, img, [data-lucide], [data-icon]')) {
      const sig = [ic.getAttribute('class'), ic.getAttribute('data-lucide'), ic.getAttribute('data-icon'), ic.getAttribute('aria-label'),
        ic.getAttribute('src'), ic.getAttribute('alt'), ic.querySelector && ic.querySelector('use') && ic.querySelector('use').getAttribute('href')].filter(Boolean).join(' ');
      if (ARROW_ICON.test(sig)) return true;
    }
    return false;
  }
  function t01() {
    const btns = all().filter((el) => el.matches('a, button, [role="button"], input[type="submit"], input[type="button"]') && buttonLike(el));
    const hit = btns.filter(hasArrow);
    const r = result(hit.map((el) => where(el, el.innerText || el.value)), (e) => e.length >= 2 || (e.length && e.length / btns.length >= 0.5), (e) => e.length > 0);
    r.note = `${hit.length} of ${btns.length} buttons carry an arrow`;
    return r;
  }

  // 2. Little dots between words
  const DOTS = /^[\s·•∙⋅]+$/;
  const BETWEEN = /[^\s·•∙⋅]\s*[·•∙⋅]\s*[^\s·•∙⋅]/;
  function t02() {
    const ev = [];
    for (const t of texts()) {
      const v = t.nodeValue, p = t.parentElement;
      if (BETWEEN.test(v)) ev.push(where(p, textOf(p)));
      else if (DOTS.test(v)) {
        if (t.previousSibling && t.nextSibling) ev.push(where(p, textOf(p)));
        else if (!t.previousSibling && !t.nextSibling && p.previousSibling && p.nextSibling && p.parentElement) ev.push(where(p.parentElement, textOf(p.parentElement)));
      }
    }
    for (const el of all()) for (const p of ['::before', '::after']) {
      const c = pseudo(el, p).content;
      if (hasContent(c) && /^["']\s*[·•∙⋅]\s*["']$/.test(c) && el.previousElementSibling) { ev.push(where(el.parentElement || el, 'CSS separator in ' + textOf(el.parentElement || el))); break; }
    }
    return result(uniq(ev), (e) => e.length > 0);
  }

  // 3. Overusing eyebrows
  function t03() {
    const hs = headings();
    const ev = [];
    for (const el of all()) {
      if (el.closest('nav, button, a, label, th, td, dt, dd')) continue;
      const s = st(el), fs = px(s.fontSize), txt = ownText(el);
      if (fs < 8 || fs > 15 || txt.length < 2 || txt.length > 48 || txt.split(/\s+/).length > 7) continue;
      const upper = s.textTransform === 'uppercase' || (/[A-Z]{3}/.test(txt) && txt === txt.toUpperCase());
      const spaced = s.letterSpacing !== 'normal' && px(s.letterSpacing) >= fs * 0.04;
      if (!upper || !(spaced || /mono/i.test(s.fontFamily))) continue;
      const r = rect(el);
      const h = hs.find((h) => {
        if (h === el || h.contains(el) || el.contains(h)) return false;
        const hr = rect(h);
        return hr.top - r.bottom >= -4 && hr.top - r.bottom <= 120 && hr.left < r.right + 40 && hr.right > r.left - 40 && px(st(h).fontSize) >= fs * 1.6;
      });
      if (h) ev.push(where(el, `"${txt}" above "${clip(textOf(h), 40)}"`));
    }
    const r = result(ev, (e) => e.length >= 2, (e) => e.length === 1);
    if (ev.length === 1) r.note = 'one small, faint label above the hero title is allowed';
    return r;
  }

  // 4. Cream backgrounds
  function isCream(c) {
    if (!c || c.a < 0.5) return false;
    const { r, g, b } = c, { h, l } = hsl(c);
    return Math.min(r, g, b) >= 200 && r >= g && g >= b && r - b >= 6 && r - b <= 70 && h >= 15 && h <= 65 && l >= 0.84 && l < 0.995;
  }
  function t04() {
    const found = new Map();
    const big = all().filter((el) => { const r = rect(el); return r.width >= innerWidth * 0.5 && r.height >= 200; });
    for (const el of [document.documentElement, document.body, ...big]) {
      const s = st(el);
      for (const c of [colour(s.backgroundColor), ...coloursIn(s.backgroundImage)]) {
        if (isCream(c) && !found.has(hex(c))) found.set(hex(c), where(el, `background ${hex(c)}`));
      }
    }
    return result([...found.values()], (e) => e.length > 0);
  }

  // 5. One italic word in the headline
  const face = (s) => s.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
  function t05() {
    const ev = [];
    for (const h of headings()) {
      const hs = st(h), full = textOf(h).trim();
      if (!full || hs.fontStyle !== 'normal') continue;
      for (const d of h.querySelectorAll('*')) {
        if (!shown(d)) continue;
        const ds = st(d), part = textOf(d).trim();
        if (!part || part.length >= full.length * 0.7) continue;
        const italic = ds.fontStyle !== 'normal';
        if (italic || face(ds) !== face(hs)) { ev.push(where(h, `${italic ? 'italic' : 'second typeface'} "${clip(part, 30)}" in "${clip(full, 60)}"`)); break; }
      }
    }
    return result(ev, (e) => e.length > 0);
  }

  // 6. Sparkle icons
  const SPARK = /[✨✦✧❇✳✴✶✷✸✹✺❈❉❊⁂💫🌟]/u;
  const SPARK_ICON = /sparkle|\bstars\b|magic|wand/i;
  function t06() {
    const ev = [];
    for (const t of texts()) if (SPARK.test(t.nodeValue)) ev.push(where(t.parentElement, textOf(t.parentElement)));
    for (const el of document.querySelectorAll('svg, i, img, [data-lucide], [data-icon], [class*="icon" i]')) {
      if (!shown(el)) continue;
      const sig = [el.getAttribute('class'), el.getAttribute('data-lucide'), el.getAttribute('data-icon'), el.getAttribute('aria-label'), el.getAttribute('src'), el.getAttribute('alt')].filter(Boolean).join(' ');
      if (SPARK_ICON.test(sig)) ev.push(where(el, sig));
    }
    for (const el of all()) for (const p of ['::before', '::after']) { const c = pseudo(el, p).content; if (hasContent(c) && SPARK.test(c)) ev.push(where(el, 'CSS ' + c)); }
    return result(uniq(ev), (e) => e.length > 0);
  }

  // 7. Everything in a card
  function t07() {
    const ev = [];
    for (const el of all()) {
      if (el.matches('button, input, select, textarea, label, img, svg, video, canvas, iframe, picture, html, body')) continue;
      const r = rect(el);
      if (r.width < 100 || r.width > innerWidth * 0.9 || r.height < 56) continue;
      if (textOf(el).trim().length < 3) continue;
      const kind = boxed(el);
      if (kind) ev.push(where(el, `${kind}: ${textOf(el)}`));
    }
    const r = result(ev, (e) => e.length >= 6, (e) => e.length >= 3);
    r.note = `${ev.length} boxed blocks`;
    return r;
  }

  // 8. "quiet"  /  16. "real"
  function words(re, skip) {
    const ev = [];
    for (const t of texts()) {
      const v = t.nodeValue;
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(v))) {
        if (skip && skip.test(v.slice(m.index, m.index + 24))) continue;
        // a word alone in a <b> or <span>: quote the sentence around it instead
        const block = v.trim().length < 30 && t.parentElement.closest('p, li, h1, h2, h3, h4, h5, h6, blockquote, figcaption, td, dd, div');
        const ctx = block ? textOf(block) : v;
        const i = block ? ctx.toLowerCase().indexOf(m[0].toLowerCase()) : m.index;
        ev.push(where(block || t.parentElement, around(ctx, Math.max(0, i), m[0].length)));
      }
    }
    return result(ev, (e) => e.length > 0);
  }
  const t08 = () => words(/\bquiet(?:ly|er|est|ness)?\b/gi);
  const t16 = () => words(/\breal\b/gi, /^real[\s-]*(estate|time|madrid)/i);

  // 9. Numbered sections
  const NUM = /^[(\[]?0[1-9][)\].]?(?:\s*[\/.—–\-:|·]\s*\S.{0,40})?$/;
  function t09() {
    const ev = [], nums = new Set();
    for (const el of all()) {
      if (el.closest('nav, ol, header nav')) continue;
      const own = ownText(el);
      if (!own || own.length > 48 || !NUM.test(own)) continue;
      nums.add(own.match(/0[1-9]/)[0]);
      ev.push(where(el, own));
    }
    return result(ev, () => nums.size >= 2, (e) => e.length > 0);
  }

  // 10. Pulsing green dots
  function greenish(c) { if (!c || c.a < 0.3) return false; const { h, s, l } = hsl(c); return h >= 80 && h <= 170 && s >= 0.3 && l >= 0.2 && l <= 0.8; }
  const moving = (s) => s.animationName && s.animationName !== 'none';
  function dotLike(s, w, h) {
    if (w < 4 || w > 20 || Math.abs(w - h) > 3) return false;
    const v = String(s.borderTopLeftRadius).split(' ')[0];
    return (v.endsWith('%') ? (parseFloat(v) / 100) * w : px(v)) >= w / 2 - 1;
  }
  function t10() {
    const ev = [];
    for (const el of all()) {
      const s = st(el), r = rect(el);
      const fill = colour(s.backgroundColor) || coloursIn(s.backgroundImage)[0];
      if (dotLike(s, r.width, r.height) && greenish(fill)) {
        const parent = el.parentElement || el;
        const pulse = moving(s) || [...parent.children].some((x) => x !== el && moving(st(x))) || ['::before', '::after'].some((p) => moving(pseudo(el, p)));
        ev.push(where(parent, `${pulse ? 'pulsing' : 'static'} green dot by "${clip(textOf(parent), 40)}"`));
        continue;
      }
      for (const p of ['::before', '::after']) {
        const ps = pseudo(el, p);
        if (!hasContent(ps.content)) continue;
        if (dotLike(ps, px(ps.width), px(ps.height)) && greenish(colour(ps.backgroundColor))) {
          ev.push(where(el, `${moving(ps) ? 'pulsing' : 'static'} green dot (${p}) by "${clip(textOf(el), 40)}"`));
          break;
        }
      }
    }
    const e = uniq(ev);
    return result(e, (x) => x.some((v) => v.includes('pulsing')), (x) => x.length > 0);
  }

  // 11. Blurry glows behind the hero
  function t11() {
    const ev = [];
    for (const el of all()) {
      const s = st(el), r = rect(el);
      if (r.width < 120 || r.height < 120) continue;
      const blur = /blur\(\s*([\d.]+)px/.exec(s.filter || '');
      if (blur && +blur[1] >= 16 && textOf(el).trim().length < 3) { ev.push(where(el, `filter: blur(${blur[1]}px), ${Math.round(r.width)}×${Math.round(r.height)} blob`)); continue; }
      if (/radial-gradient/.test(s.backgroundImage) && coloursIn(s.backgroundImage).some(vivid)) { ev.push(where(el, 'coloured radial-gradient glow')); continue; }
      for (const p of ['::before', '::after']) {
        const ps = pseudo(el, p);
        if (hasContent(ps.content) && /radial-gradient/.test(ps.backgroundImage) && coloursIn(ps.backgroundImage).some(vivid)) { ev.push(where(el, `coloured radial-gradient glow (${p})`)); break; }
      }
      const glow = shadows(s.boxShadow).find((x) => x.blur >= 48 && vivid(x.col));
      if (glow) ev.push(where(el, `coloured box-shadow glow, blur ${glow.blur}px`));
    }
    return result(uniq(ev), (e) => e.length > 0);
  }

  // 12. Instrument Serif
  function t12() {
    const re = /instrument[\s_+-]*serif/i, ev = [];
    for (const el of all()) {
      const own = ownText(el);
      if (own && re.test(st(el).fontFamily.split(',')[0])) { ev.push(where(el, own)); if (ev.length >= 12) break; }
    }
    for (const l of document.querySelectorAll('link[href], style')) {
      if (re.test(l.getAttribute('href') || l.textContent.slice(0, 50000))) ev.push(`${l.tagName.toLowerCase()} loads Instrument Serif`);
    }
    return result(uniq(ev), (e) => e.length > 0);
  }

  // 13. Coloured left borders
  function t13() {
    const ev = [];
    for (const el of all()) {
      if (el.matches('td, th')) continue;
      const s = st(el), r = rect(el), L = px(s.borderLeftWidth);
      if (L >= 2 && s.borderLeftStyle !== 'none' && r.height >= 18 && Math.max(px(s.borderTopWidth), px(s.borderRightWidth), px(s.borderBottomWidth)) < L) {
        const c = colour(s.borderLeftColor);
        if (c && c.a >= 0.25) { ev.push(where(el, `${L}px ${hex(c)} left bar on "${clip(textOf(el), 40)}"`)); continue; }
      }
      for (const p of ['::before', '::after']) {
        const ps = pseudo(el, p);
        if (!hasContent(ps.content) || ps.position !== 'absolute') continue;
        const w = px(ps.width), h = px(ps.height), c = colour(ps.backgroundColor);
        if (w >= 2 && w <= 8 && h >= 24 && px(ps.left) <= 2 && c && c.a >= 0.25) { ev.push(where(el, `${w}px bar (${p}) on "${clip(textOf(el), 40)}"`)); break; }
      }
    }
    return result(ev, (e) => e.length > 0);
  }

  // 14. Three icon cards in a row
  function hasIcon(card) {
    for (const x of card.querySelectorAll('svg, img, i, span, div')) {
      if (!shown(x)) continue;
      const r = rect(x);
      if (r.width < 10 || r.width > 80 || r.height < 10 || r.height > 80) continue;
      if (/^(svg|img|i)$/i.test(x.tagName)) return true;
      if (/icon/i.test(x.getAttribute('class') || '')) return true;
      const t = (x.textContent || '').trim();
      if (t && t.length <= 2 && /\p{Extended_Pictographic}/u.test(t)) return true;
    }
    return false;
  }
  function t14() {
    const ev = [];
    for (const parent of all()) {
      const kids = [...parent.children].filter(shown);
      if (kids.length < 3 || kids.length > 8) continue;
      const rows = [];
      for (const k of kids) { const t = rect(k).top; let row = rows.find((g) => Math.abs(g.top - t) <= 8); if (!row) rows.push((row = { top: t, items: [] })); row.items.push(k); }
      const row = rows.find((g) => {
        if (g.items.length < 3 || g.items.length > 4) return false;
        const ws = g.items.map((k) => rect(k).width);
        return Math.min(...ws) >= 140 && Math.max(...ws) <= Math.min(...ws) * 1.3 && g.items.every((k) => hasIcon(k) && textOf(k).trim().length >= 15);
      });
      if (row) ev.push(where(parent, `${row.items.length} icon cards: ${row.items.map((k) => clip(textOf(k).split('\n')[0], 22)).join(' | ')}`));
    }
    return result(ev, (e) => e.length > 0);
  }

  // 15. Pills above the headline
  function t15() {
    const flagged = [];
    const heads = headings().filter((h) => (h.tagName === 'H1' || px(st(h).fontSize) >= 36) && rect(h).top + scrollY < innerHeight * 2.5);
    for (const h of heads) {
      const hr = rect(h);
      for (const el of all()) {
        if (el === h || el.contains(h) || h.contains(el)) continue;
        const r = rect(el);
        if (r.bottom > hr.top + 4 || hr.top - r.bottom > 140) continue;
        if (r.right < hr.left - 40 || r.left > hr.right + 40) continue;
        if (r.height > 48 || r.height < 14 || r.width > Math.max(hr.width * 0.75, 200)) continue;
        const txt = textOf(el).trim();
        if (!txt || txt.length > 70) continue;
        const s = st(el), bg = colour(s.backgroundColor);
        if (!((bg && bg.a > 0.1) || px(s.borderTopWidth) >= 1) || radiusPx(el, s, r) < r.height / 2 - 2) continue;
        if (el.matches('a, button') && /order|buy|shop|book|get|start|sign|contact|try/i.test(txt) && !/new|v\d|introduc|announc|launch|beta|here/i.test(txt)) continue;
        flagged.push({ el, text: `pill "${clip(txt, 50)}" above "${clip(textOf(h), 40)}"` });
      }
    }
    const outer = flagged.filter((f) => !flagged.some((g) => g !== f && g.el.contains(f.el)));
    return result(uniq(outer.map((f) => where(f.el, f.text))), (e) => e.length > 0);
  }

  // 17. Made-up stats
  const STAT_TILE = [
    /^[<>~≈+]?\d{1,3}(?:[.,]\d+)?\s?%\+?$/,
    /^\d(?:[.,]\d)?\s?(?:\/\s?5)?\s?[★⭐]$|^[★⭐]\s?\d(?:[.,]\d)?$|^\d[.,]\d\s?\/\s?5$/,
    /^[$€£]?\d+(?:[.,]\d+)?\s?[KMBkmb]\+?$/,
    /^\d{1,3}(?:[,.\s]\d{3})+\+?$/,
    /^\d+\+$/,
    /^\d+(?:\.\d+)?x$/i,
    /^24\/7$/,
    /^#1$/,
  ];
  const STAT_INLINE = /\b\d{1,3}(?:,\d{3})+\+|\b\d+(?:\.\d+)?[KMB]\+|\b\d[.,]\d\s?(?:\/\s?5|★|⭐|stars?\b)|\b99(?:\.\d+)?%|\b\d+\+\s(?:customers|clients|users|teams|companies|businesses|projects|reviews|countries|members)/i;
  function t17() {
    const ev = [], tiles = [];
    for (const el of all()) {
      const t = textOf(el).trim();
      if (!t || t.length > 10 || el.children.length > 2) continue;
      if (tiles.some((x) => x.contains(el))) continue;
      if (STAT_TILE.some((re) => re.test(t))) { tiles.push(el); ev.push(where(el, `stat ${t}`)); }
    }
    for (const t of texts()) {
      const v = t.nodeValue;
      if (v.trim().length <= 12) continue;
      const m = STAT_INLINE.exec(v);
      if (m) ev.push(where(t.parentElement, around(v, m.index, m[0].length)));
    }
    const r = result(ev, (e) => e.length > 0);
    if (ev.length) r.note = 'keep a number only if the client can say where it comes from';
    return r;
  }

  // 18. Two-word sentences
  function t18() {
    const ev = [], flagged = [];
    for (const el of all()) {
      if (el.closest('nav, button, a, label') || flagged.some((f) => f.contains(el))) continue;
      const isHead = /^H[1-6]$/.test(el.tagName) || px(st(el).fontSize) >= 24;
      const txt = (isHead ? textOf(el) : ownText(el)).replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 160 || !/[A-Za-z]/.test(txt)) continue;
      const parts = txt.split(/(?<=[.!?])\s+/).filter(Boolean);
      const short = parts.filter((p) => /[.!?]$/.test(p) && p.split(/\s+/).length <= 3 && /[A-Za-z]/.test(p));
      if (short.length >= 2 || (isHead && parts.length === 1 && short.length === 1 && /\.$/.test(txt))) { flagged.push(el); ev.push(where(el, txt)); }
    }
    return result(ev, (e) => e.length > 0);
  }

  // 19. Sections fading on scroll
  function hiddenBelow() {
    return all().filter((el) => {
      const r = rect(el);
      if (r.top + scrollY < innerHeight || r.height < 40 || textOf(el).trim().length < 10) return false;
      if (px(st(el).opacity) >= 0.15) return false;
      const p = el.parentElement;
      return !(p && px(getComputedStyle(p).opacity) < 0.15);
    }).map((el) => ({ el, op: px(st(el).opacity) }));
  }
  function t19() {
    const ev = [];
    const libs = ['AOS', 'ScrollReveal', 'sal', 'WOW', 'ScrollTrigger'].filter((k) => window[k]);
    if (libs.length) ev.push('scroll-animation library on the page: ' + libs.join(', '));
    const marked = document.querySelectorAll('[data-aos], [data-sal], [data-scroll], [data-reveal], [data-animate], [data-animation], .aos-init, .reveal, .fade-up, .fade-in-up, .fade-in, .scroll-reveal, .wow, .animate-on-scroll, .js-reveal');
    if (marked.length) ev.push(`${marked.length} elements marked for scroll animation, e.g. ${name(marked[0])}`);
    let revealed = [];
    if (window.__unslopPre) {
      revealed = window.__unslopPre.filter(({ el, op }) => el.isConnected && px(getComputedStyle(el).opacity) > op + 0.5);
      if (revealed.length) ev.push(`${revealed.length} blocks were invisible below the fold and appeared on scroll, e.g. ${revealed.slice(0, 3).map((x) => name(x.el)).join(', ')}`);
    } else {
      const hidden = hiddenBelow();
      if (hidden.length >= 2) ev.push(`${hidden.length} blocks below the fold are invisible right now, e.g. ${hidden.slice(0, 3).map((x) => name(x.el)).join(', ')}`);
    }
    const io = (window.__unslopIO || []).filter((el) => el.isConnected);
    if (io.length >= 3) ev.push(`${io.length} non-media elements watched by IntersectionObserver`);
    const strong = (libs.length && marked.length >= 2) || marked.length >= 3 || revealed.length >= 2;
    return result(ev, () => strong, (e) => e.length > 0);
  }

  // 20. Dithering
  function t20() {
    const ev = [], maybe = [];
    const RE = /dither|halftone|bayer|pixelat|ascii/i;
    for (const el of all()) {
      const s = st(el), r = rect(el);
      if (r.width < 80 || r.height < 80) continue;
      const sig = [el.getAttribute('class'), el.id, el.getAttribute('src'), el.getAttribute('alt'), el.getAttribute('data-effect')].filter(Boolean).join(' ');
      if (RE.test(sig)) { ev.push(where(el, sig)); continue; }
      if (/pixelated|crisp-edges/.test(s.imageRendering) && (el.matches('img, canvas, picture, video') || /url\(/.test(s.backgroundImage))) { ev.push(where(el, `image-rendering: ${s.imageRendering}`)); continue; }
      const sizes = String(s.backgroundSize).match(/[\d.]+px/g);
      if (/radial-gradient/.test(s.backgroundImage) && sizes && sizes.every((v) => px(v) <= 8) && r.width > 200) { ev.push(where(el, `dot pattern, background-size ${s.backgroundSize}`)); continue; }
      if (el.tagName === 'CANVAS' && r.width >= 200 && r.height >= 150) maybe.push(where(el, 'canvas effect: look at it'));
    }
    return result([...ev, ...maybe], () => ev.length > 0, (e) => e.length > 0);
  }

  // ---------- how full the first screen is ----------
  function firstScreenFill() {
    const W = innerWidth, H = innerHeight, cols = 96, rows = 60, grid = new Uint8Array(cols * rows);
    const span = (r) => ({
      x0: Math.max(0, Math.floor((r.left / W) * cols)), x1: Math.min(cols, Math.ceil((r.right / W) * cols)),
      y0: Math.max(0, Math.floor((r.top / H) * rows)), y1: Math.min(rows, Math.ceil((r.bottom / H) * rows)),
    });
    const mark = (r) => { const { x0, x1, y0, y1 } = span(r); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) grid[y * cols + x] = 1; };
    const inView = (r) => r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;
    const range = document.createRange();
    for (const t of texts()) {
      const fs = px(st(t.parentElement).fontSize);
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (!inView(r)) continue;
        // big display type: count the letters, not the empty line box around them
        const h = fs >= 40 ? Math.min(r.height, fs * 0.8) : r.height;
        const top = r.top + (r.height - h) / 2;
        mark({ left: r.left, right: r.right, top, bottom: top + h });
      }
    }
    for (const el of all()) {
      const r = rect(el);
      if (!inView(r)) continue;
      if (el.matches('img, video, canvas, svg, picture, iframe')) {
        if (px(st(el).opacity) <= 0.05) continue;
        if (el.tagName === 'IMG' && el.complete && el.naturalWidth && r.width >= 64) {
          // a transparent cutout only covers its opaque pixels
          const { x0, x1, y0, y1 } = span(r);
          try {
            const c = document.createElement('canvas');
            c.width = Math.max(1, x1 - x0); c.height = Math.max(1, y1 - y0);
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(el, (r.left / W) * cols - x0, (r.top / H) * rows - y0, (r.width / W) * cols, (r.height / H) * rows);
            const d = g.getImageData(0, 0, c.width, c.height).data;
            for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) grid[(y0 + y) * cols + x0 + x] = 1;
            continue;
          } catch { /* cross-origin image: count its whole box */ }
        }
        mark(r);
        continue;
      }
      const s = st(el), bg = colour(s.backgroundColor);
      if (r.width < W * 0.9 && ((bg && bg.a > 0.2 && differs(bg, bgBehind(el))) || boxed(el) === 'border')) mark(r);
      else if (/url\(/.test(s.backgroundImage) && r.width < W * 0.98) mark(r);
    }
    let n = 0;
    for (const v of grid) n += v;
    return Math.round((n / grid.length) * 100);
  }

  const TELLS = [
    [1, 'Arrows on every button', t01], [2, 'Little dots between words', t02], [3, 'Overusing eyebrows', t03],
    [4, 'Cream backgrounds', t04], [5, 'One italic word in the headline', t05], [6, 'Sparkle icons', t06],
    [7, 'Everything in a card', t07], [8, 'The word "quiet"', t08], [9, 'Numbered sections', t09],
    [10, 'Pulsing green dots', t10], [11, 'Blurry glows behind the hero', t11], [12, 'Instrument Serif', t12],
    [13, 'Coloured left borders', t13], [14, 'Three icon cards in a row', t14], [15, 'Pills above the headline', t15],
    [16, 'The word "real"', t16], [17, 'Made-up stats', t17], [18, 'Two-word sentences', t18],
    [19, 'Sections fading on scroll', t19], [20, 'Dithering', t20],
  ];
  function reset() { ALL = TEXTS = null; STYLE.clear(); PSEUDO.clear(); }

  window.__unslop = {
    pre() { reset(); window.__unslopPre = hiddenBelow(); return window.__unslopPre.length; },
    audit() {
      reset();
      const tells = TELLS.map(([n, title, fn]) => {
        let r;
        try { r = fn(); } catch (e) { r = { status: 'check', count: 0, note: 'detector error', evidence: [String(e && e.message || e)] }; }
        return { n, title, ...r };
      });
      let fill = null;
      try { fill = firstScreenFill(); } catch { /* leave it out */ }
      return {
        url: location.href,
        viewport: `${innerWidth}×${innerHeight}`,
        firstScreenFill: fill,
        found: tells.filter((t) => t.status === 'found').length,
        check: tells.filter((t) => t.status === 'check').length,
        tells,
      };
    },
  };
})();
