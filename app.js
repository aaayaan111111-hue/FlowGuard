'use strict';
const API_URL = 'https://script.google.com/macros/s/AKfycbwcG2A1AEA0wI2XjRUFx-aFwUq1GTNEvoqmUEgROSU8VY7ms0ydhUYgoFuFHOp9XRNG/exec'; // paste your Apps Script /exec URL here
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let data = { reports: [], queue: [] }, point = null, image = '', toastTimer;
const toast = m => { $('#toast').textContent = m; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').textContent = '', 5000); };

// Theme
const setTheme = t => document.documentElement.dataset.theme = t;
setTheme(store.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('#theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; setTheme(t); store.set('theme', t); });

// Logo fallback
function fallback(img) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48'); svg.setAttribute('class', img.className);
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'FlowGuard Logo');
  [['M24 2 44 9v14c0 12-9 20-20 23C13 43 4 35 4 23V9Z', '#1A365D'], ['M24 10c8 10 11 14 11 19a11 11 0 0 1-22 0c0-5 3-9 11-19Z', '#0EA5E9']].forEach(([d, f]) => {
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', f); svg.append(p); });
  img.replaceWith(svg);
}
$$('img.logo').forEach(i => i.complete && !i.naturalWidth ? fallback(i) : i.addEventListener('error', () => fallback(i)));

// Map
const map = L.map('map').setView([24.8607, 67.0011], 11);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
const layer = L.layerGroup().addTo(map); let pin;
function setPoint(lat, lng) {
  point = { lat, lng };
  if (pin) pin.setLatLng(point); else pin = L.marker(point, { icon: L.divIcon({ className: 'pin u' }) }).addTo(map);
  $$('.loc').forEach(o => o.textContent = `Pinned: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
}
map.on('click', e => { const p = e.latlng.wrap(); setPoint(p.lat, p.lng); });
const locate = () => navigator.geolocation
  ? navigator.geolocation.getCurrentPosition(p => { setPoint(p.coords.latitude, p.coords.longitude); map.setView(point, 16); }, () => toast('Location unavailable. Tap the map instead.'), { timeout: 10000 })
  : toast('Tap the map to set your location.');
$$('.gps').forEach(b => b.addEventListener('click', locate));
locate();

// Render
const cls = { 'New': 's-new', 'In Progress': 's-progress', 'Fixed': 's-fixed' };
function card(r) {
  const c = el('article', null, 'card');
  if (/^[\w-]+$/.test(r.imageId)) { const i = el('img', null, 'photo'); i.src = `https://drive.google.com/thumbnail?id=${r.imageId}&sz=w800`; i.alt = `Photo of ${r.type}`; i.loading = 'lazy'; c.append(i); }
  c.append(el('h3', r.type), el('span', r.status, 'badge ' + (cls[r.status] || '')), el('span', r.urgency + ' urgency', 'badge u'),
    el('p', r.description), el('p', r.reason), el('small', `${r.area || 'Area not given'}, ${new Date(r.createdAt).toLocaleString()}, ID ${r.id}`));
  return c;
}
function render() {
  const s = $('#fStatus').value, u = $('#fUrgency').value;
  const shown = data.reports.filter(r => (!s || r.status === s) && (!u || r.urgency === u)).reverse();
  layer.clearLayers(); $('#list').replaceChildren(...shown.map(card));
  shown.forEach(r => L.marker([r.lat, r.lng], { title: `${r.type}, ${r.status}`, icon: L.divIcon({ className: 'pin ' + (cls[r.status] || '') }) }).bindPopup(card(r), { maxWidth: 260 }).addTo(layer));
  if (!shown.length) $('#list').append(el('p', 'No reports match. Send the first one below.'));
  renderQueue();
}
function renderQueue() {
  const q = $('#search').value.toLowerCase();
  $('#queue').replaceChildren(...data.queue.filter(x => `${x.id} ${x.name} ${x.area}`.toLowerCase().includes(q)).map(x => {
    const tr = el('tr'); [x.position, x.id, x.name, x.area, x.size, x.phone, x.status].forEach(v => tr.append(el('td', v))); return tr; }));
  const me = data.queue.find(x => x.id === store.get('tankerId'));
  $('#mine').hidden = !me;
  // Estimate assumes about 2 deliveries per hour
  if (me) $('#mine').textContent = `Your position is ${me.position} (${me.status}). Rough wait: ${me.status === 'Dispatched' ? 'on the way' : Math.ceil(me.position / 2) + ' hour(s)'}.`;
}
['#fStatus', '#fUrgency'].forEach(s => $(s).addEventListener('change', render));
$('#search').addEventListener('input', renderQueue);

// API
async function api(body) {
  if (!API_URL) throw new Error('Set API_URL in app.js first.');
  let json;
  try {
    const res = await fetch(API_URL, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) } : {});
    json = await res.json();
  } catch { throw new Error('Network problem. Check your connection and try again.'); }
  if (!json.ok) throw new Error(json.error);
  return json;
}
async function load() {
  $('#list').replaceChildren(el('div', null, 'card skeleton'));
  try { data = await api(); } catch (e) { toast(e.message); }
  render();
}
$('#refresh').addEventListener('click', load);

// Photo compression
$('#photo').addEventListener('change', async e => {
  image = ''; $('#preview').hidden = true;
  const f = e.target.files[0]; if (!f) return;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 8e6) throw new Error();
    const bmp = await createImageBitmap(f), k = Math.min(1, 800 / bmp.width), c = el('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    image = c.toDataURL('image/jpeg', 0.6); $('#preview').src = image; $('#preview').hidden = false;
  } catch { e.target.value = ''; toast('Choose a JPG, PNG or WebP photo under 8 MB.'); }
});

// Forms
const client = store.get('client') || crypto.randomUUID(); store.set('client', client);
function handle(id, action, done) {
  const form = $(id);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(form)), action, client };
    if (action !== 'admin') Object.assign(body, point);
    if (action === 'report') { if (!image || !point) return toast('Add a photo and a location.'); body.image = image; }
    const btn = form.querySelector('.primary'); btn.disabled = true;
    try { const res = await api(body); done(res); form.reset(); if (action === 'report') { image = ''; $('#preview').hidden = true; } await load(); }
    catch (err) { toast(err.message); }
    finally { btn.disabled = false; }
  });
}
handle('#report', 'report', r => toast(`Report ${r.id} sent. Urgency: ${r.urgency}.`));
handle('#tanker', 'tanker', r => { store.set('tankerId', r.id); toast(`You are number ${r.position} in the queue. ID ${r.id}`); });
handle('#admin', 'admin', () => toast('Status updated.'));
load();
