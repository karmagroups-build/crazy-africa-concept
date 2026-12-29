const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 901px) and (min-height: 640px)');
const root = document.documentElement;
const clamp = n => Math.min(1, Math.max(0, n));
const make = (tag, cls, html = '') => {
  const el = document.createElement(tag);
  el.className = cls;
  el.innerHTML = html;
  return el;
};
/* .js means "movement is allowed"; without it the page simply shows everything */
const moving = !calm.matches;
root.classList.toggle('js', moving);
calm.addEventListener('change', () => location.reload());

/* ---------- shared pieces ---------- */

/* the three burst lines from the logo, reused as the accent */
const rays = $$('.logo .b');
const box = rays.map(p => p.getBBox()).reduce((a, b) => ({
  x: Math.min(a.x, b.x), y: Math.min(a.y, b.y),
  r: Math.max(a.r, b.x + b.width), t: Math.max(a.t, b.y + b.height)
}), { x: 1e9, y: 1e9, r: -1e9, t: -1e9 });
function burst(parent) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${box.x} ${box.y} ${box.r - box.x} ${box.t - box.y}`);
  svg.setAttribute('class', 'burst');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'currentColor');
  rays.forEach(p => { const c = p.cloneNode(); c.removeAttribute('class'); svg.append(c); });
  parent.append(svg);
}

/* wrap each word so it can be struck through on its own */
function wordsOf(el, text) {
  const list = text.split(/\s+/).map(w => {
    const s = make('span', 's');
    s.textContent = w;
    return s;
  });
  el.replaceChildren(...list.flatMap(s => [s, ' ']));
  return list;
}

/* typewriter text: screen readers get the whole line, the eye gets it letter by letter.
   The untyped part keeps its space, so nothing on the page jumps. */
function typed(el, text, yellowFrom = text.length) {
  const full = make('span', 'vh');
  full.textContent = text;
  const seen = make('span', '');
  seen.setAttribute('aria-hidden', 'true');
  const parts = [text.slice(0, yellowFrom), text.slice(yellowFrom)].map((t, i) => {
    const on = make('span', i ? 'key' : ''), off = make('span', 'off');
    return { t, on, off };
  });
  const caret = make('span', 'caret');
  seen.append(parts[0].on, parts[0].off, parts[1].on, parts[1].off);
  el.replaceChildren(full, seen);
  let at = -1;
  return n => {
    if (n === at) return;
    at = n;
    let left = n;
    parts.forEach(p => {
      const k = Math.min(p.t.length, Math.max(0, left));
      p.on.textContent = p.t.slice(0, k);
      p.off.textContent = p.t.slice(k);
      left -= p.t.length;
    });
    if (n >= text.length) caret.remove();
    else (n > yellowFrom ? parts[1] : parts[0]).on.after(caret);
  };
}
const typing = new WeakMap();
function typeOut(el, text, now, done) {
  clearInterval(typing.get(el));
  el.dataset.text = text;
  if (now || !moving) { el.textContent = text; done?.(); return; }
  const to = typed(el, text);
  const start = performance.now();
  to(0);
  typing.set(el, setInterval(() => {
    const n = Math.floor((performance.now() - start) / 32);
    to(Math.min(n, text.length));
    if (n >= text.length) { clearInterval(typing.get(el)); done?.(); }
  }, 32));
}

/* run something once, the first time an element comes into view */
function seen(els, fn, amount = .25) {
  const io = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting && fn(e.target) !== false) io.unobserve(e.target);
  }), { threshold: amount });
  els.forEach(el => io.observe(el));
}

/* ---------- phone menu ---------- */
const menu = $('.menu'), sheet = $('.sheet');
function setMenu(open) {
  sheet.hidden = !open;
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Close' : 'Menu';
  document.body.style.overflow = open ? 'hidden' : '';
}
menu.addEventListener('click', e => { sheet.classList.toggle('anim', e.detail > 0 && moving); setMenu(sheet.hidden); });
sheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menu.focus(); } });
matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));

/* ---------- the statement, typed by the scrollbar ---------- */
const belief = $('.belief'), statement = $('.state', belief);
const statementText = statement.textContent.trim();
const typeStatement = moving && typed(statement, statementText, statementText.length - "shouldn't either.".length);

/* ---------- walkthrough: a danfo drives past four stops ---------- */
const walk = $('.walk'), walkBody = $('.walk-body'), stage = $('.stage');
const steps = $$('.step', walk), scenes = $$('.scene', walk), heads = steps.map(s => $('h3', s));
const rail = make('div', 'rail');
const fills = ['Message', 'Listening', 'Story', 'Report'].map((name, i) => {
  const b = make('button', 'stop', `<i></i>${name}`);
  b.type = 'button';
  b.addEventListener('click', e => {
    const gap = pinned() ? innerHeight * .4 : 160;
    scrollTo({ top: heads[i].getBoundingClientRect().top + scrollY - gap, behavior: e.detail ? 'smooth' : 'instant' });
  });
  rail.append(b);
  return b.firstChild;
});
const bus = make('button', 'bus', `<svg viewBox="0 0 120 69" aria-hidden="true">
  <g class="body"><path d="M8 58V18Q8 6 20 6H84Q94 6 99 14L111 32Q115 37 115 43V58Z" fill="#FEDC00" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
  <path d="M10 42H113M10 48H114" stroke="#111" stroke-width="2.5"/>
  <path d="M17 15H35V32H17ZM41 15H59V32H41ZM65 15H81V32H65ZM87 15H91L102 32H87Z" fill="#fff" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="50" cy="25" r="5" fill="#74432A"/><circle cx="74" cy="25" r="5" fill="#74432A"/></g>
  <g class="wheel"><circle cx="32" cy="58" r="10" fill="#111"/><path d="M32 52V64M26 58H38" stroke="#FAF8F2" stroke-width="2.5"/></g>
  <g class="wheel"><circle cx="91" cy="58" r="10" fill="#111"/><path d="M91 52V64M85 58H97" stroke="#FAF8F2" stroke-width="2.5"/></g>
</svg><span class="beep" aria-hidden="true">Beep!</span>`);
bus.type = 'button';
bus.setAttribute('aria-label', 'Honk the bus');
let honking;
bus.addEventListener('click', () => {
  bus.classList.remove('honk');
  void bus.offsetWidth;
  bus.classList.add('honk');
  clearTimeout(honking);
  honking = setTimeout(() => bus.classList.remove('honk'), 900);
});
rail.append(bus);
const wheels = $$('.wheel', bus);

const pinned = () => walk.classList.contains('pinned');
const play = scene => $('.card', scene).classList.add('play');
let active = -1;
function show(i) {
  if (i === active) return;
  active = i;
  const pin = pinned();
  steps.forEach((s, n) => s.classList.toggle('on', n === i));
  scenes.forEach((s, n) => { s.classList.toggle('on', n === i); s.inert = pin && n !== i; });
  $$('.stop', rail).forEach((b, n) => b.setAttribute('aria-current', n === i ? 'step' : 'false'));
}
function layoutWalk() {
  const pin = wide.matches && moving;
  walk.classList.toggle('pinned', pin);
  scenes.forEach((s, i) => { (pin ? stage : steps[i]).append(s); s.style.clipPath = ''; $('img', s).style.transform = ''; });
  if (pin) stage.prepend(rail); else walkBody.prepend(rail);
  active = -1;
  onScroll();
}

/* the chat reply is typed before it lands */
const dots = make('span', 'dots', '<i></i><i></i><i></i>');
dots.setAttribute('aria-hidden', 'true');
$('.msg:not(.you)').before(dots);

/* ---------- step three: the visitor decides, and the line is retyped ---------- */
const line = $('.card .line'), card3 = line.closest('.card');
const first = line.textContent.trim();
line.dataset.text = first;
const lineBox = make('div', 'line-box');
line.before(lineBox);
lineBox.append(line);
burst(lineBox);
const choices = {
  approve: { line: first, say: 'Good. We start on the posts and the press list.' },
  change: { line: 'Made the way your aunty makes it.', say: 'Here is another way to say it. Tell us which is closer.' },
  reject: { line: 'The ginger you drink at home.', say: 'Fair enough. We cross it out and start again from what people told us.' }
};
let timers = [];
$$('[data-pick]').forEach(b => b.addEventListener('click', e => {
  const next = choices[b.dataset.pick], now = !e.detail || !moving;
  timers.forEach(clearTimeout);
  timers = [];
  $$('[data-pick]').forEach(o => o.setAttribute('aria-pressed', o === b));
  $('.reply').textContent = next.say;
  card3.classList.toggle('instant', now);
  card3.classList.remove('yes');
  const finish = () => { if (b.dataset.pick === 'approve') card3.classList.add('yes'); };
  if (line.dataset.text === next.line) { typeOut(line, next.line, true, finish); return; }
  if (b.dataset.pick === 'reject' && !now) {
    clearInterval(typing.get(line));
    wordsOf(line, line.dataset.text).forEach((w, i) => timers.push(setTimeout(() => w.classList.add('x'), 20 + i * 45)));
    timers.push(setTimeout(() => typeOut(line, next.line), 700));
  } else typeOut(line, next.line, now, finish);
}));

/* ---------- aunty reads the press release ---------- */
const ba = $('.ba'), nowLine = $('.now', ba), aunty = $('.aunty'), bubble = $('.bubble');
const release = $('.was p', ba);
const struck = moving ? wordsOf(release, release.textContent.trim()) : [];
const typeNow = moving && typed(nowLine, nowLine.textContent.trim());
const nowLength = nowLine.firstChild.textContent.length;
burst(nowLine);
const quips = {
  before: ['Unparalleled what?', 'Who talks like this?', 'Is it a drink or a spaceship?'],
  after: ["Now you're talking.", 'But mine is still better.', 'Add more ginger.', 'Have you eaten?']
};
let mood = moving ? 'before' : 'after', quip = 0;
function speak(now) {
  aunty.classList.toggle('happy', mood === 'after');
  typeOut(bubble, quips[mood][quip % quips[mood].length], now);
  if (now || !moving) return;
  aunty.classList.add('nod');
  setTimeout(() => aunty.classList.remove('nod'), 260);
}
function askAunty(e) { quip++; speak(!e.detail); }
$('.says .pick').addEventListener('click', askAunty);
aunty.addEventListener('click', askAunty);
speak(true);

/* ---------- the letter and the typewriter ---------- */
const form = $('form'), sent = $('.sent'), ask = $('.ask');
const blanks = $$('.blank input, .blank textarea', form);
const rules = {
  name: 'Write your name so we know who to reply to.',
  work: 'Tell us what you do or make.',
  people: 'Tell us who you want to reach.',
  story: 'Tell us what you want them to know.',
  contact: 'Write an email address or a WhatsApp number.'
};
const says = ['Hello Crazy Africa, my name is ', ". I'm behind ", ' and I want ', ' to know that ', '. Write back to me on '];
const paper = $('.sheet-paper p'), carriage = $('.carriage');
let current = blanks[0], begun = false;

/* the sheet shows the letter up to the blank you have reached */
function printLetter() {
  let last = blanks.indexOf(current);
  blanks.forEach((b, i) => { if (b.value) last = Math.max(last, i); });
  if (!begun) last = 0;
  paper.replaceChildren();
  for (let i = 0; i <= last; i++) {
    const b = make('b', '');
    b.textContent = blanks[i].value || (blanks[i] === current ? '' : '____');
    paper.append(says[i], b);
    if (blanks[i] === current) paper.append(make('span', 'caret'));
  }
  const typedSoFar = paper.textContent.length % 24;
  if (moving) carriage.style.transform = `translateX(${12 - typedSoFar}px)`;
}
const fit = b => { b.nextElementSibling.textContent = (b.value || b.dataset.eg) + '\u200b'; };

/* keys: they press as you type, and clicking one types into the blank you are on */
const keyGroup = $('.keys'), keys = {};
['qwertyuiop', 'asdfghjkl', 'zxcvbnm', ' '].forEach((row, r) => [...row].forEach((k, i) => {
  const x = 260 + (i - (row.length - 1) / 2) * 32, y = 174 + r * 27;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = k === ' '
    ? '<rect x="170" y="248" width="180" height="16" rx="8" fill="#FAF8F2"/>'
    : `<circle cx="${x}" cy="${y}" r="12" fill="#FAF8F2"/><text x="${x}" y="${y + 5}">${k}</text>`;
  keyGroup.append(g);
  keys[k] = g;
  g.addEventListener('pointerdown', e => {
    e.preventDefault();
    current.value += k;
    begun = true;
    current.dispatchEvent(new Event('input', { bubbles: true }));
    press(k);
  });
}));
function press(k) {
  const g = keys[k.toLowerCase()] || keys['asdfghjkl'[k.charCodeAt(0) % 9]];
  if (!moving) return;
  g.classList.add('down');
  setTimeout(() => g.classList.remove('down'), 90);
}
function check(f) {
  const v = f.value.trim();
  const ok = v !== '' && (f.name !== 'contact' || /^\S+@\S+\.\S+$|^\+?[\d\s()-]{7,}$/.test(v));
  f.setAttribute('aria-invalid', !ok);
  $('#' + f.name + '-err').textContent = ok ? '' : rules[f.name];
  return ok;
}
blanks.forEach(b => {
  fit(b);
  b.addEventListener('focus', () => { current = b; begun = true; stopDemo(); printLetter(); lookAt(b); });
});
form.addEventListener('input', e => {
  const b = e.target;
  if (e.data) press(e.data.slice(-1));
  if (b.getAttribute('aria-invalid') === 'true') check(b);
  fit(b);
  current = b;
  begun = true;
  stopDemo();
  printLetter();
  sent.hidden = true;
  ask.classList.remove('done');
});
let pointer = false;
$('form .btn').addEventListener('click', e => { pointer = e.detail > 0; });
form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = blanks.filter(f => !check(f));
  sent.classList.toggle('anim', pointer && moving);
  sent.hidden = bad.length > 0;
  ask.classList.toggle('done', !bad.length);
  if (bad.length) { bad[0].focus(); return; }
  sent.focus({ preventScroll: true });
  sent.scrollIntoView({ block: 'nearest', behavior: pointer && moving ? 'smooth' : 'instant' });
});
burst($('.machine'));
printLetter();

/* the first time the letter is seen, the examples type themselves into the gaps, once */
let demo;
function stopDemo() {
  clearInterval(demo);
  blanks.forEach(b => { b.placeholder = b.dataset.eg; });
}
if (moving) {
  blanks.forEach(b => { b.placeholder = ''; });
  seen([form], () => {
    if (begun) return stopDemo();
    const start = performance.now();
    demo = setInterval(() => {
      let left = Math.floor((performance.now() - start) / 38);
      blanks.forEach(b => {
        const eg = b.dataset.eg, part = eg.slice(0, Math.max(0, left));
        if (part !== b.placeholder && left > 0 && left <= eg.length) press(part.slice(-1));
        b.placeholder = part;
        left -= eg.length + 6;
      });
      if (left >= 0) stopDemo();
    }, 38);
  }, .3);
}

/* ---------- eyes follow the pointer, or the blank being filled ---------- */
const eyes = $$('.eyes').map(el => ({ el, pupils: $('.pupils', el) }));
function look(x, y) {
  if (!moving) return;
  eyes.forEach(({ el, pupils }) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, d / 120) * 7;
    pupils.style.transform = `translate(${dx / d * reach}px,${dy / d * reach * .8}px)`;
  });
}
function lookAt(el) { const r = el.getBoundingClientRect(); look(r.left + r.width / 2, r.top + r.height / 2); }
let looking = false;
addEventListener('pointermove', e => {
  if (looking) return;
  looking = true;
  requestAnimationFrame(() => { looking = false; look(e.clientX, e.clientY); });
}, { passive: true });

/* ---------- everything tied to the scrollbar ---------- */
const topBar = $('.top'), navLinks = $$('.nav ul a');
const heroPic = $('.hero-pic'), heroImg = $('img', heroPic);
const frames = $$('.svc .frame'), city = $('.who-pic'), closePic = $('.close-pic'), closeImg = $('img', closePic);
if (moving) $$('.frame img, .who-pic img, .scene img').forEach(i => { i.loading = 'eager'; });
let ticking = false;
function onScroll() {
  ticking = false;
  const h = innerHeight, y = scrollY;
  topBar.classList.toggle('scrolled', y > 8);
  navLinks.forEach(a => {
    const r = $(a.hash).getBoundingClientRect();
    a.setAttribute('aria-current', r.top < h * .4 && r.bottom > h * .4 ? 'true' : 'false');
  });
  if (!moving) return;

  /* opening photo leans in as you leave it */
  if (y < h * 1.2) heroImg.style.transform = `scale(${1 + clamp(y / h) * .12})`;

  /* statement */
  const b = belief.getBoundingClientRect();
  typeStatement(Math.round(clamp((h * .45 - b.top) / (b.height - h * .75)) * statementText.length));

  /* service photos rise with the scroll, one after the other */
  frames.forEach((f, i) => {
    const p = clamp((h * (.98 - (wide.matches ? i * .07 : 0)) - f.getBoundingClientRect().top) / (h * .4));
    f.style.clipPath = p < 1 ? `inset(${(1 - p) * 100}% 0 0 0)` : '';
  });

  /* walkthrough: each photo slides up over the last, and the danfo keeps pace */
  const pin = pinned(), tops = heads.map(t => t.getBoundingClientRect().top);
  const mark = pin ? h * .62 : h * .5;
  let i = 0;
  tops.forEach((t, n) => { if (t < mark) i = n; });
  show(i);
  const end = walkBody.getBoundingClientRect().bottom;
  const parts = tops.map((t, n) => clamp((mark - t) / (n < 3 ? tops[n + 1] - t : pin ? h * .35 : Math.max(1, end - t - h * .3))));
  fills.forEach((f, n) => { f.style.transform = `scaleX(${parts[n]})`; });
  const road = pin ? rail.clientWidth : rail.clientWidth - 2 * parseFloat(getComputedStyle(rail).paddingLeft);
  const drive = parts.reduce((a, p) => a + p, 0) / 4 * (road - bus.offsetWidth);
  bus.style.transform = `translateX(${drive}px)`;
  bus.classList.toggle('flip', drive > road * .5);
  wheels.forEach(w => { w.style.transform = `rotate(${drive * 6}deg)`; });
  if (pin) {
    scenes.forEach((s, n) => {
      const p = n ? clamp((h * .9 - tops[n]) / (h * .42)) : 1;
      const over = n < 3 ? clamp((h * .9 - tops[n + 1]) / (h * .42)) : 0;
      s.style.clipPath = p < 1 ? `inset(${(1 - p) * 100}% 0 0 0)` : '';
      $('img', s).style.transform = `translateY(${-over * 8}%) scale(${1 + over * .16})`;
    });
    const r = stage.getBoundingClientRect();
    if (r.top < h * .7 && r.bottom > h * .3) play(scenes[i]);
  }

  /* the press release is crossed out, then our line is typed */
  const t = ba.getBoundingClientRect().top;
  const cross = clamp((h * .8 - t) / (h * .3)), write = clamp((h * .5 - t) / (h * .3));
  struck.forEach((w, n) => w.classList.toggle('x', n < Math.round(cross * struck.length)));
  typeNow(Math.round(write * nowLength));
  ba.classList.toggle('in', write === 1);
  const feeling = write === 1 ? 'after' : 'before';
  if (feeling !== mood) { mood = feeling; quip = 0; speak(); }

  /* the city opens out to full width */
  const c = clamp((h * .95 - city.getBoundingClientRect().top) / (h * .65));
  city.style.clipPath = c < 1 ? `inset(${(1 - c) * 18}% ${(1 - c) * 24}%)` : '';

  /* the closing street drifts inside its frame */
  const r = closePic.getBoundingClientRect();
  if (wide.matches && r.top < h && r.bottom > 0) {
    closeImg.style.transform = `translate3d(0,${(clamp((h - r.top) / (h + r.height)) - .5) * 7}%,0) scale(1.09)`;
  }
}
const askScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', askScroll, { passive: true });
addEventListener('resize', askScroll);
wide.addEventListener('change', layoutWalk);
layoutWalk();
seen(scenes, s => { if (pinned()) return false; play(s); }, .5);

/* ---------- questions ease open, and close a little faster ---------- */
$$('details').forEach(d => {
  const head = $('summary', d);
  let anim, open = d.open;
  head.addEventListener('click', e => {
    if (!e.detail || !moving) { anim?.cancel(); d.style.overflow = ''; d.classList.remove('closing'); open = !d.open; return; }
    e.preventDefault();
    const from = d.offsetHeight;
    anim?.cancel();
    open = !open;
    d.open = true;
    const full = d.offsetHeight, shut = head.offsetHeight + d.offsetHeight - d.clientHeight;
    d.classList.toggle('closing', !open);
    d.style.overflow = 'hidden';
    anim = d.animate({ height: [from + 'px', (open ? full : shut) + 'px'] }, { duration: open ? 260 : 180, easing: 'cubic-bezier(.23,1,.32,1)' });
    anim.onfinish = () => { d.open = open; d.style.overflow = ''; d.classList.remove('closing'); };
  });
});

/* ---------- Maureen's A, and the burst beside each button ---------- */
const icon = $('.maureen svg'), markBox = make('div', 'mark');
icon.before(markBox);
markBox.append(icon);
burst(markBox);
seen([$('.maureen')], el => el.classList.add('in'));
$$('.btn').forEach(burst);
