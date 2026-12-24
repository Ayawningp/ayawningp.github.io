// Ashton Peng's portfolio: loading screen, menu, raw/readable map, trip to Mars, picture sliders, fade-in on scroll.
const $ = (q) => document.querySelector(q);
const root = $('.root'), map = $('.mapbox'), headline = $('.say'), loader = $('.loader');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Map: raw data or readable, and the stages of the trip to Mars (0 at home, 1 lift-off, 2 at Mars, 3 zoomed in, 4 route drawn)
let raw = false, stage = 0, timers = [];
function draw() {
  const look = [raw ? 'raw' : 'read', stage > 0 && 'fly', stage > 1 && 'onmars', stage > 2 && 'zoom', stage > 3 && 'drawn'].filter(Boolean);
  map.className = ['mapbox', ...look].join(' ');
  headline.className = ['say', ...look].join(' ');
  $('#show-raw').setAttribute('aria-pressed', raw);
  $('#show-read').setAttribute('aria-pressed', !raw);
  document.querySelectorAll('.ship').forEach((ship) => ship.setAttribute('aria-disabled', stage > 0));
  $('.card h2').textContent = stage > 3 ? '6.9 km, 52 minutes' : 'Gale Crater, Mars';
  $('.card p').textContent = stage > 3 ? 'The drive our Mars Navigator planned.' : 'About 150 km across.';
}
function show(isRaw) { raw = isRaw; draw(); }

function stopTrip() { timers.forEach(clearTimeout); timers = []; }
function goTo(next) {
  stage = next;
  draw();
  if (stage === 2 || calm) {
    $('.pad').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    $('#mars-back').focus({ preventScroll: true });
  }
}
function launch() {
  if (stage > 0) return;
  raw = false;
  if (calm) { goTo(4); return; }
  goTo(1);
  timers = [[1000, 2], [2800, 3], [5000, 4]].map(([ms, next]) => setTimeout(goTo, ms, next));
}
function home() { stopTrip(); stage = 0; draw(); }

$('#show-raw').addEventListener('click', () => show(true));
$('#show-read').addEventListener('click', () => show(false));
document.querySelectorAll('.ship').forEach((ship) => ship.addEventListener('click', launch));
$('#mars-back').addEventListener('click', home);
$('#mars-more').addEventListener('click', home);
map.addEventListener('keydown', (e) => { if (e.key === 'Escape') home(); });

// Menu
function setMenu(open) {
  root.classList.toggle('menuopen', open);
  $('#menu-open').setAttribute('aria-expanded', open);
  $(open ? '#menu-close' : '#menu-open').focus({ preventScroll: true });
}
$('#menu-open').addEventListener('click', () => setMenu(true));
$('#menu-close').addEventListener('click', () => setMenu(false));
document.querySelectorAll('.biglinks a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menuopen')) setMenu(false); });

// Picture sliders
document.querySelectorAll('.slide').forEach((slide) => {
  const input = slide.querySelector('input'), move = () => slide.style.setProperty('--at', input.value + '%');
  input.addEventListener('input', move);
  move(); // browsers can restore an earlier position on reload
});

// Pictures and captions fade in the first time they are reached
if (!calm && window.IntersectionObserver) {
  const watcher = new IntersectionObserver((hits) => hits.filter((h) => h.isIntersecting).forEach((h) => {
    h.target.classList.add('seen');
    watcher.unobserve(h.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.proj .media, .proj .cap, #more > *, #about > *').forEach((e) => { e.classList.add('wait'); watcher.observe(e); });
}

// Loading screen. The count is real: it cannot pass the share of map pictures that have arrived, but it never holds anyone past 6 seconds.
if (root.classList.contains('loading')) {
  const maps = [...document.querySelectorAll('.cover img')], start = performance.now();
  let frame;
  const finish = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', onScroll);
    root.classList.remove('loading');
    show(false);
  };
  const onScroll = () => { if (window.scrollY > 40) finish(); };
  const tick = (now) => {
    const t = now - start, k = Math.min(1, Math.max(0, t) / 2600), eased = k * k * (3 - 2 * k);
    const arrived = t > 6000 ? 1 : (maps.filter((m) => m.complete).length + 1) / (maps.length + 1);
    const p = Math.round(Math.min(eased, arrived) * 1000) / 10;
    $('.pct').textContent = Math.floor(p) + '%';
    root.style.setProperty('--p', p + '%');
    loader.classList.toggle('late', p >= 50);
    if (p >= 100) finish(); else frame = requestAnimationFrame(tick);
  };
  show(true);
  window.addEventListener('scroll', onScroll);
  $('#skip').addEventListener('click', finish);
  frame = requestAnimationFrame(tick);
}
