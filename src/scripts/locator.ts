import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

type Outlet = {
  id: string; name: string; type: string; address: string; city: string; state: string; pincode: string;
  lat: number; lng: number; phone?: string; hours?: string; maps?: string; approx?: boolean; verified: boolean; dist?: number;
};

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const pinSvg = `<svg viewBox="0 0 38 46" aria-hidden="true"><path d="M19 45C19 45 3 28.5 3 17a16 16 0 1 1 32 0c0 11.5-16 28-16 28Z" fill="#f26a36" stroke="#fff6ea" stroke-width="2"/><circle cx="19" cy="17" r="6.5" fill="#fff6ea"/></svg>`;

function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtKm = (d: number) => (d < 1 ? `${Math.round(d * 1000)} m` : d < 10 ? `${d.toFixed(1)} km` : `${Math.round(d)} km`);

/** Minimal CSV parser (quoted fields, commas, newlines). Header row maps to Outlet keys. */
function parseCsv(text: string): Outlet[] {
  const rows: string[][] = []; let row: string[] = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift()?.map((h) => h.trim().toLowerCase()) ?? [];
  return rows.filter((r) => r.some(Boolean)).map((r, i) => {
    const g = (k: string) => (r[head.indexOf(k)] ?? '').trim();
    return {
      id: g('id') || `sheet-${i}`, name: g('name'), type: g('type') || 'Cafe', address: g('address'), city: g('city'), state: g('state'),
      pincode: g('pincode'), lat: parseFloat(g('lat')), lng: parseFloat(g('lng')), phone: g('phone'), hours: g('hours'), maps: g('maps'), approx: /^(true|yes|1|y)$/i.test(g('approx')),
      verified: /^(true|yes|1|y)$/i.test(g('verified')),
    };
  }).filter((o) => o.name && Number.isFinite(o.lat) && Number.isFinite(o.lng));
}

let map: L.Map | undefined;

async function init() {
  const root = $('#locator');
  if (!root) return;
  map?.remove(); map = undefined;

  const params = new URLSearchParams(location.search);
  const demo = params.get('demo') === '1';
  let all: Outlet[] = JSON.parse($('#outlets-json')!.textContent || '[]');
  const csv = root.dataset.csv;
  if (csv) {
    try { const r = await fetch(csv, { cache: 'no-cache' }); if (r.ok) { const parsed = parseCsv(await r.text()); if (parsed.length) all = parsed; } } catch { /* keep bundled list */ }
  }
  all = all.filter((o) => o.verified || demo);

  const list = $('#loc-list')!, status = $('#loc-status')!, chips = $('#loc-chips')!, detail = $('#detail')!;
  const shell = $('#map-shell')!, frame = $<HTMLIFrameElement>('.gframe', shell)!;
  const input = $<HTMLInputElement>('#loc-q')!;
  let user: { lat: number; lng: number } | null = null;
  let userMarker: L.Marker | undefined;
  let stateFilter = '';
  let view: Outlet[] = [];
  let activeId = '';
  const markers = new Map<string, L.Marker>();

  map = L.map('map', { zoomControl: false, attributionControl: true, scrollWheelZoom: false, tap: true } as L.MapOptions).setView([20.5, 78.9], 5);
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  map.on('focus', () => map!.scrollWheelZoom.enable());
  map.on('blur', () => map!.scrollWheelZoom.disable());

  all.forEach((o) => {
    const icon = L.divIcon({ className: 'pc-pin', html: pinSvg, iconSize: [38, 46], iconAnchor: [19, 46] });
    const m = L.marker([o.lat, o.lng], { icon, title: o.name, keyboard: true }).addTo(map!);
    m.on('click', () => select(o.id, false));
    markers.set(o.id, m);
  });

  // An outlet whose pin is only approximate sends people to its written address instead of the pin.
  const where = (o: Outlet) => (o.approx ? encodeURIComponent(`Pandit Chai, ${[o.address, o.city, o.state, o.pincode].filter(Boolean).join(', ')}`) : `${o.lat},${o.lng}`);
  const mapsUrl = (o: Outlet) => o.maps || `https://www.google.com/maps/search/?api=1&query=${where(o)}`;
  const dirUrl = (o: Outlet) => `https://www.google.com/maps/dir/?api=1&destination=${where(o)}&travelmode=driving`;
  const gEmbed = (o: Outlet) => `https://www.google.com/maps?q=${where(o)}&z=16&output=embed`;

  function renderChips() {
    const states = [...new Set(all.map((o) => o.state).filter(Boolean))].sort();
    chips.hidden = states.length < 2;
    chips.innerHTML = ['All', ...states].map((s) => `<button type="button" class="tab" aria-pressed="${(s === 'All' ? '' : s) === stateFilter}" data-state="${s === 'All' ? '' : esc(s)}">${esc(s)}</button>`).join('');
    chips.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      const on = (b.dataset.state ?? '') === stateFilter;
      b.setAttribute('aria-selected', String(on));
      b.addEventListener('click', () => { stateFilter = b.dataset.state ?? ''; apply(); });
    });
  }

  function sorted(arr: Outlet[]) {
    if (user) arr.forEach((o) => (o.dist = km(user!, o)));
    return [...arr].sort((a, b) => (user ? a.dist! - b.dist! : a.state.localeCompare(b.state) || a.city.localeCompare(b.city) || a.name.localeCompare(b.name)));
  }

  function renderList() {
    if (!view.length) {
      list.innerHTML = `<div class="empty" style="padding:2rem 0.5rem">No café found here yet.<br><a class="link-arrow" style="margin-top:.8rem;display:inline-flex" href="${location.pathname.replace(/find-a-cafe\/?$/, '')}franchise#enquire">Bring Pandit Chai to your area</a></div>`;
      return;
    }
    list.innerHTML = view.map((o) => `
      <button type="button" class="loc-item" data-id="${esc(o.id)}" aria-pressed="${o.id === activeId}">
        <span class="ty">${esc(o.type)}</span>
        <span class="nm"><span>${esc(o.name)}</span>${o.dist != null && user ? `<em>${fmtKm(o.dist)}</em>` : ''}</span>
        <span class="ad">${esc([o.address, o.city, o.pincode].filter(Boolean).join(', '))}</span>
      </button>`).join('');
    list.querySelectorAll<HTMLButtonElement>('.loc-item').forEach((b) => b.addEventListener('click', () => select(b.dataset.id!, true)));
  }

  function renderMarkers() {
    const ids = new Set(view.map((o) => o.id));
    markers.forEach((m, id) => { const el = m.getElement(); if (el) el.style.display = ids.has(id) ? '' : 'none'; });
  }

  function fit() {
    if (!map) return;
    const pts: L.LatLngExpression[] = (user ? view.slice(0, 3) : view).map((o) => [o.lat, o.lng]);
    if (user) pts.push([user.lat, user.lng]);
    if (!pts.length) return;
    if (pts.length === 1) map.flyTo(pts[0], 15, { duration: 0.9 });
    else map.flyToBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 15, duration: 0.9 });
  }

  function select(id: string, fly: boolean) {
    const o = all.find((x) => x.id === id);
    if (!o) return;
    activeId = id;
    markers.forEach((m, k) => m.getElement()?.classList.toggle('is-active', k === id));
    list.querySelectorAll<HTMLButtonElement>('.loc-item').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    if (fly && map) map.flyTo([o.lat, o.lng], Math.max(map.getZoom(), 15), { duration: 0.8 });
    const tel = (o.phone || '').replace(/\s/g, '');
    const share = `https://wa.me/?text=${encodeURIComponent(`${o.name}\n${[o.address, o.city, o.pincode].filter(Boolean).join(', ')}\n${mapsUrl(o)}`)}`;
    detail.innerHTML = `
      <div><h3>${esc(o.name)}</h3><p>${esc([o.address, o.city, o.state, o.pincode].filter(Boolean).join(', '))}${o.hours ? ` · ${esc(o.hours)}` : ''}${user && o.dist != null ? ` · ${fmtKm(o.dist)} away` : ''}</p></div>
      <div class="acts">
        <a class="btn btn--sm" target="_blank" rel="noopener noreferrer" href="${dirUrl(o)}">Directions</a>
        <a class="btn btn--sm btn--ghost" target="_blank" rel="noopener noreferrer" href="${mapsUrl(o)}">Open in Google Maps</a>
        ${tel ? `<a class="btn btn--sm btn--ghost" href="tel:${esc(tel)}">Call</a>` : ''}
        <a class="btn btn--sm btn--ghost" target="_blank" rel="noopener noreferrer" href="${share}">Share</a>
      </div>`;
    detail.classList.add('is-open');
    if (shell.classList.contains('is-google')) frame.src = gEmbed(o);
    const url = new URL(location.href); url.searchParams.set('id', id); history.replaceState(null, '', url);
  }

  function apply(opts: { fit?: boolean } = {}) {
    view = sorted(all.filter((o) => !stateFilter || o.state === stateFilter));
    renderChips(); renderList(); renderMarkers();
    if (opts.fit !== false) fit();
  }

  /* ── geocoding fallback (OpenStreetMap Nominatim) for pincodes / places we have no outlet for ── */
  async function geocode(q: string) {
    const u = /^\d{6}$/.test(q)
      ? `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&postalcode=${q}`
      : `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`;
    try { const r = await fetch(u, { headers: { Accept: 'application/json' } }); const j = await r.json(); if (j[0]) return { lat: parseFloat(j[0].lat), lng: parseFloat(j[0].lon), label: String(j[0].display_name).split(',').slice(0, 2).join(',') }; } catch { /* offline or blocked */ }
    return null;
  }

  function setUser(p: { lat: number; lng: number }, label: string) {
    user = p; stateFilter = '';
    userMarker?.remove();
    userMarker = L.marker([p.lat, p.lng], { interactive: false, icon: L.divIcon({ className: '', html: '<span style="display:block;width:18px;height:18px;border-radius:50%;background:#4aa3ff;border:3px solid #fff;box-shadow:0 0 0 8px rgba(74,163,255,.25)"></span>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(map!);
    apply();
    const n = view[0];
    status.textContent = n ? `Nearest to ${label}: ${n.name}, ${fmtKm(n.dist!)} away.` : '';
    if (n) select(n.id, false);
  }

  async function search(raw: string) {
    const q = raw.trim();
    if (!q) { user = null; userMarker?.remove(); stateFilter = ''; status.textContent = ''; apply(); return; }
    const t = q.toLowerCase();
    const hits = all.filter((o) => [o.name, o.city, o.state, o.address, o.pincode].join(' ').toLowerCase().includes(t));
    if (hits.length) {
      user = null; userMarker?.remove(); stateFilter = '';
      view = sorted(hits); renderChips(); renderList(); renderMarkers(); fit();
      status.textContent = `${hits.length} café${hits.length > 1 ? 's' : ''} found for “${q}”.`;
      select(view[0].id, false);
      return;
    }
    status.textContent = 'Looking up that place…';
    const g = await geocode(q);
    if (g) { setUser(g, g.label || q); return; }
    view = []; renderList(); renderMarkers();
    status.textContent = `No café found for “${q}”. Try a nearby city or pincode.`;
  }

  function locate() {
    if (!navigator.geolocation) { status.textContent = 'Your browser cannot share its location. Try a pincode instead.'; return; }
    status.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(
      (pos) => setUser({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 'you'),
      () => { status.textContent = 'Location is blocked. Allow it in your browser, or search by pincode instead.'; },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  $('#loc-form')!.addEventListener('submit', (e) => { e.preventDefault(); search(input.value); });
  $('#loc-near')!.addEventListener('click', locate);
  shell.querySelectorAll<HTMLButtonElement>('.map-toggle button').forEach((b) => b.addEventListener('click', () => {
    const g = b.dataset.mode === 'google';
    shell.classList.toggle('is-google', g);
    shell.querySelectorAll('.map-toggle button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (g) { const o = all.find((x) => x.id === activeId) ?? view[0]; if (o) { if (!activeId) select(o.id, false); frame.src = gEmbed(o); } }
    else setTimeout(() => map?.invalidateSize(), 50);
  }));

  apply({ fit: false });
  if (all.length) map.fitBounds(L.latLngBounds(all.map((o) => [o.lat, o.lng] as L.LatLngTuple)), { padding: [70, 70], maxZoom: 15 });

  const q = params.get('q'), id = params.get('id');
  if (q) { input.value = q; search(q); }
  else if (params.get('near') === '1') locate();
  else if (id) select(id, true);
  else if (view.length === 1) select(view[0].id, true);
}

document.addEventListener('astro:page-load', init);
