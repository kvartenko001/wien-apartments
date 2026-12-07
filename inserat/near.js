// «Что рядом»: значки остановок, линии и направления, точки на карте. Используется в мастере (шаг 6) и на странице объявления.
'use strict';
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // собственные значки (не логотипы перевозчика): трамвай и автобус — белый силуэт на цветной плашке
  const TRAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#c8102e"/><path fill="#fff" d="M9 3.5h6v1.4h-2.3l-.4 1.1H15a2 2 0 0 1 2 2v7.5a2 2 0 0 1-1.3 1.9l1.3 1.9h-1.7l-1.1-1.6h-4.4L8.7 19.3H7l1.3-1.9A2 2 0 0 1 7 15.5V8a2 2 0 0 1 2-2h2.7l.4-1.1H9zM9 8.2v3.6h6V8.2zm.6 5.6a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8zm4.8 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z"/></svg>';
  const BUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#0a295d"/><path fill="#fff" d="M7.5 4h9A2.5 2.5 0 0 1 19 6.5v9.8a1.7 1.7 0 0 1-1 1.5V19a1 1 0 0 1-1 1h-.8a1 1 0 0 1-1-1v-1H8.8v1a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-1.2a1.7 1.7 0 0 1-1-1.5V6.5A2.5 2.5 0 0 1 7.5 4zM7 7.2v4.3h10V7.2zm.9 6.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm8.2 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM9 5.2v1h6v-1z"/></svg>';
  const IMG = (base) => ({ 'U-Bahn': `<img src="${base}img/ubahn.png" alt="U">`, 'S-Bahn': `<img src="${base}img/sbahn.png" alt="S">`, 'Straßenbahn': TRAM, Bus: BUS });
  const CAT = [['transit', 'Транспорт'], ['shop', 'Супермаркеты'], ['pharmacy', 'Аптеки'], ['school', 'Школы'], ['kiga', 'Детсады'], ['doctor', 'Врачи'], ['park', 'Парки'], ['play', 'Площадки'], ['sport', 'Спорт']];
  const COL = { transit: '#ef7c00', shop: '#22c55e', pharmacy: '#f43f5e', school: '#60a5fa', kiga: '#f472b6', doctor: '#2dd4bf', park: '#16a34a', play: '#facc15', sport: '#a78bfa' };
  const ICO = { shop: '🛒', pharmacy: '💊', school: '🎒', kiga: '🧸', doctor: '🩺', park: '🌳', play: '🛝', sport: '🏋️' };
  const TCOL = { 'U-Bahn': '#ef7c00', 'S-Bahn': '#159dd9', 'Straßenbahn': '#c8102e', Bus: '#0a295d' };
  const key = (x) => x.cat + '|' + x.type + '|' + x.name;
  const chip = (ln, type) => `<span class="ln" style="background:${esc(ln.colour || TCOL[type] || '#555')}">${esc(ln.ref)}</span>`;

  // объединяем одну станцию разных видов (U3 + 18 на «Schlachthausgasse») в одну строку
  function stations(xs) {
    const by = new Map();
    for (const x of xs) {
      const k = x.name; const s = by.get(k) || { name: x.name, m: x.m, min: x.min, lng: x.lng, lat: x.lat, parts: [] };
      s.parts.push(x); if (x.m < s.m) Object.assign(s, { m: x.m, min: x.min, lng: x.lng, lat: x.lat }); by.set(k, s);
    }
    const rank = { 'U-Bahn': 0, 'S-Bahn': 1, 'Straßenbahn': 2, Bus: 3 };
    return [...by.values()].map((s) => (s.parts.sort((a, b) => rank[a.type] - rank[b.type]), s)).sort((a, b) => a.m - b.m);
  }

  // HTML блока; opts.pick: Set ключей (режим выбора с галочками), opts.base: путь к img/
  function html(list, opts = {}) {
    const ic = IMG(opts.base || '../'), pick = opts.pick;
    const box = (x, inner) => pick ? `<label class="nr" data-k="${esc(key(x))}"><input type="checkbox" data-id="${esc(key(x))}" ${pick.has(key(x)) ? 'checked' : ''}>${inner}</label>` : `<div class="nr" data-k="${esc(key(x))}">${inner}</div>`;
    const tr = list.filter((x) => x.cat === 'transit');
    const st = stations(tr).map((s) => {
      const lines = s.parts.flatMap((p) => (p.lines || []).map((ln) => ({ ...ln, type: p.type })));
      const kids = s.parts.map((p) => box(p, `<span class="ti2">${ic[p.type] || ''}</span><span class="nm">${esc(p.type)}</span><span class="lns">${(p.lines || []).map((ln) => chip(ln, p.type)).join('') || '<span class="hint">—</span>'}</span><em>${p.min} мин</em>`)).join('');
      return `<div class="stn" data-k="${esc(key(s.parts[0]))}">
        <button type="button" class="sth"><span class="ics">${[...new Set(s.parts.map((p) => p.type))].map((t) => `<span class="ti2">${ic[t] || ''}</span>`).join('')}</span>
          <span class="snm"><b>${esc(s.name)}</b><span class="lns">${lines.map((ln) => chip(ln, ln.type)).join('')}</span></span><em>${s.min} мин · ${s.m} м</em><i class="chev">▾</i></button>
        ${pick ? `<div class="kids">${kids}</div>` : ''}<div class="std" hidden>${lines.length ? lines.map((ln) => `<div class="dir">${chip(ln, ln.type)}<span>${esc(ln.a || '—')} ⇄ ${esc(ln.b || '—')}</span></div>`).join('') : '<p class="hint">Линии этой остановки пока не определили.</p>'}
          <p class="hint">Конечные — приблизительно, по схеме линий. Точное расписание — в приложении WienMobil.</p></div></div>`;
    }).join('');
    const rest = CAT.filter(([c]) => c !== 'transit').map(([c, t]) => {
      const xs = list.filter((x) => x.cat === c); if (!xs.length) return '';
      return `<div class="grp"><h4><span class="cd" style="background:${COL[c]}"></span>${ICO[c]} ${t}</h4>${xs.map((x) => box(x, `<span class="nm">${c === 'shop' && x.type !== x.name && !x.name.startsWith(x.type) ? `<b>${esc(x.type)}</b> ` : ''}${esc(x.name)}</span><em>${x.min} мин</em>`)).join('')}</div>`;
    }).join('');
    return `${st ? `<div class="grp tr"><h4><span class="cd" style="background:${COL.transit}"></span>🚇 Транспорт</h4>${st}</div>` : ''}<div class="near">${rest}</div>`;
  }
  function bind(root, onHover) {
    root.querySelectorAll('.sth').forEach((b) => b.onclick = (e) => { e.preventDefault(); const d = b.nextElementSibling; d.hidden = !d.hidden; b.classList.toggle('open', !d.hidden); });
    if (onHover) {
      root.querySelectorAll('[data-k]').forEach((el) => { el.addEventListener('mouseenter', () => onHover(el.dataset.k)); el.addEventListener('mouseleave', () => onHover(null)); });
      root.querySelectorAll('.near .nr').forEach((el) => { el.style.cursor = 'pointer'; el.onclick = () => onHover(el.dataset.k, 'click'); });
      root.querySelectorAll('.sth').forEach((b) => b.addEventListener('click', () => onHover(b.closest('.stn').dataset.k, 'click')));
    }
  }

  // монохромные значки категорий (свои, белые линии)
  const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const GL = {
    shop: SV('<path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'),
    pharmacy: SV('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'),
    school: SV('<path d="M3 9l9-4.5L21 9l-9 4.5z"/><path d="M7 11v4.5c1.5 1.5 3.2 2 5 2s3.5-.5 5-2V11"/>'),
    kiga: SV('<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3"/><path d="M9 14l-3-2M15 14l3-2"/>'),
    doctor: SV('<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/>'),
    park: SV('<path d="M12 21v-6"/><path d="M12 3c-3.5 0-6 2.7-6 6 0 2.8 2.2 5 5 5h2c2.8 0 5-2.2 5-5 0-3.3-2.5-6-6-6z"/>'),
    play: SV('<path d="M5 21V5h4l8 16"/><path d="M5 9h5"/><path d="M15 21h5"/>'),
    sport: SV('<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>'),
  };

  // карта: дом светится янтарём на любом зуме; категории — плашки поверх карты; маркеры — аккуратные значки; станция → линии на карте
  function map(m, list, home, bar, base = '../', exact = true) {
    const ic = IMG(base), mk = [], on = new Set();
    // 1) дом: берём контур здания из карты и рисуем свой слой с неоновым свечением
    const ring = (r) => { const c = []; for (let a = 0; a <= 48; a++) { const q = a / 48 * 2 * Math.PI; c.push([home[0] + r / 74000 * Math.cos(q), home[1] + r / 111200 * Math.sin(q)]); } return c; };
    const addHome = (geom) => {
      if (m.getSource('home')) return;
      m.addSource('home', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: geom || { type: 'Polygon', coordinates: [ring(9)] } } });
      m.addLayer({ id: 'home-glow', type: 'line', source: 'home', slot: 'top', paint: { 'line-color': '#ffb300', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 14, 17, 22], 'line-blur': 12, 'line-opacity': .55, 'line-emissive-strength': 1 } });
      m.addLayer({ id: 'home-fill', type: 'fill', source: 'home', slot: 'top', paint: { 'fill-color': '#ffb300', 'fill-opacity': .95, 'fill-emissive-strength': 1 } });
      m.addLayer({ id: 'home-edge', type: 'line', source: 'home', slot: 'top', paint: { 'line-color': '#ffd166', 'line-width': 1.5, 'line-emissive-strength': 1 } });
      // при отдалении контур становится крошечным — добавляем светящуюся точку
      m.addLayer({ id: 'home-dot', type: 'circle', source: 'home', slot: 'top', maxzoom: 15, paint: { 'circle-radius': 6, 'circle-color': '#ffb300', 'circle-blur': .2, 'circle-stroke-color': 'rgba(255,179,0,.35)', 'circle-stroke-width': 8, 'circle-emissive-strength': 1 } });
    };
    const findHome = () => {
      let g = null;
      try {
        const fs = m.queryRenderedFeatures(m.project(home), { target: { featuresetId: 'buildings', importId: 'basemap' } });
        g = fs[0]?.geometry; if (fs[0]) m.setFeatureState(fs[0], { select: true });
      } catch (e) {}
      if (g && /Polygon/.test(g.type)) return addHome(g);
      if (tries++ < 6) return setTimeout(findHome, 500); // плитки ещё грузятся
      addHome(null);
    };
    let tries = 0;
    if (exact) { if (m.loaded() && m.areTilesLoaded()) findHome(); else m.once('idle', findHome); }

    // 2) плашки категорий
    const cats = CAT.filter(([c]) => list.some((x) => x.cat === c && x.lng != null));
    if (bar) {
      bar.innerHTML = cats.map(([c, t]) => `<button type="button" class="mc" data-c="${c}"><span class="mi">${c === 'transit' ? ic['U-Bahn'] : GL[c]}</span>${t}</button>`).join('');
      bar.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { const c = b.dataset.c; on.has(c) ? on.delete(c) : on.add(c); b.classList.toggle('on', on.has(c)); draw(); });
    }
    // 3) маркеры
    const pin = (x) => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'pmk' + (x.cat === 'transit' ? ' tr' : '');
      el.innerHTML = `<span class="mi">${x.cat === 'transit' ? ic[x.type] || '' : GL[x.cat]}</span><span class="pl">${esc(x.name)}<small>${x.min} мин</small></span>`;
      el.title = `${x.name} · ${x.min} мин пешком`;
      el.onclick = (e) => { e.stopPropagation(); x.cat === 'transit' ? station(x) : focus(x); };
      return new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat([x.lng, x.lat]);
    };
    function draw() {
      mk.splice(0).forEach((q) => q.m.remove());
      const xs = list.filter((x) => on.has(x.cat) && x.lng != null);
      // одна станция разных видов — один маркер (ближайший вид)
      const seen = new Set();
      xs.forEach((x) => { const k = x.cat === 'transit' ? 'st' + x.name : key(x); if (seen.has(k)) return; seen.add(k); const q = pin(x).addTo(m); mk.push({ k: key(x), name: x.name, m: q }); });
      if (xs.length) { const b = new mapboxgl.LngLatBounds(home, home); xs.forEach((x) => b.extend([x.lng, x.lat])); m.fitBounds(b, { padding: 70, maxZoom: 17, duration: 700 }); }
      else m.easeTo({ center: home, zoom: 17, duration: 600 });
      if (!on.has('transit')) clearLines();
    }
    // 4) станция: линии на карте + карточка
    const card = document.createElement('div'); card.className = 'mcard2'; card.hidden = true; m.getContainer().appendChild(card);
    function clearLines() { if (m.getLayer('tl')) { m.removeLayer('tl'); m.removeLayer('tl-glow'); m.removeSource('tl'); } card.hidden = true; }
    async function station(x) {
      const all = list.filter((y) => y.cat === 'transit' && y.name === x.name);
      card.hidden = false;
      card.innerHTML = `<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:nowrap"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="ics">${[...new Set(all.map((p) => p.type))].map((tt) => `<span class="ti2">${ic[tt] || ''}</span>`).join('')}</span><b>${esc(x.name)}</b></div><button type="button" class="lnk" data-x>✕</button></div>
        <span class="hint">${x.min} мин пешком · ${x.m} м</span>
        ${all.flatMap((p) => (p.lines || []).map((ln) => `<div class="dir">${chip(ln, p.type)}<span>${esc(ln.a || '—')} ⇄ ${esc(ln.b || '—')}</span></div>`)).join('') || '<p class="hint">Линии не определены.</p>'}`;
      card.querySelector('[data-x]').onclick = clearLines;
      const fc = { type: 'FeatureCollection', features: [] };
      for (const p of all) { const r = await sb.rpc('transit_lines_near', { p_lng: p.lng, p_lat: p.lat, p_type: p.type }); if (!r.error && r.data) fc.features.push(...(r.data.features || []).map((f) => ({ ...f, properties: { ...f.properties, colour: f.properties.colour || TCOL[p.type] } }))); }
      if (m.getSource('tl')) m.getSource('tl').setData(fc);
      else {
        m.addSource('tl', { type: 'geojson', data: fc });
        m.addLayer({ id: 'tl-glow', type: 'line', source: 'tl', slot: 'middle', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'colour'], 'line-width': 12, 'line-blur': 8, 'line-opacity': .35, 'line-emissive-strength': 1 } });
        m.addLayer({ id: 'tl', type: 'line', source: 'tl', slot: 'middle', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'colour'], 'line-width': 4, 'line-emissive-strength': 1 } });
      }
      const b = new mapboxgl.LngLatBounds(home, home); b.extend([x.lng, x.lat]);
      m.fitBounds(b, { padding: { top: 70, bottom: 150, left: 60, right: 60 }, maxZoom: 16, duration: 700 });
      mk.forEach((q) => q.m.getElement().classList.toggle('act', q.name === x.name));
    }
    function focus(x) {
      m.easeTo({ center: [(x.lng + home[0]) / 2, (x.lat + home[1]) / 2], zoom: Math.min(m.getZoom(), 16.5), duration: 600 });
      mk.forEach((q) => q.m.getElement().classList.toggle('act', q.k === key(x)));
    }
    // 5) из списка: показать на карте
    return (k, how) => {
      if (!k) { if (how !== 'click') mk.forEach((q) => q.m.getElement().classList.remove('hov')); return; }
      const x = list.find((y) => key(y) === k); if (!x || x.lng == null) return;
      if (how === 'click') {
        if (!on.has(x.cat)) { on.add(x.cat); bar?.querySelector(`[data-c="${x.cat}"]`)?.classList.add('on'); draw(); }
        x.cat === 'transit' ? station(x) : focus(x);
        m.getContainer().scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else mk.forEach((q) => q.m.getElement().classList.toggle('hov', q.k === k || (x.cat === 'transit' && q.name === x.name)));
    };
  }
  window.GZNEAR = { html, bind, map, key };
})();
