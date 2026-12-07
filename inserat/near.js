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
    if (onHover) root.querySelectorAll('[data-k]').forEach((el) => { el.addEventListener('mouseenter', () => onHover(el.dataset.k)); el.addEventListener('mouseleave', () => onHover(null)); });
  }

  // точки на карте + фильтр категорий + подсветка при наведении на строку списка
  function map(m, list, home, filterBox) {
    const feats = list.filter((x) => x.lng != null).map((x, i) => ({ type: 'Feature', id: i + 1, properties: { k: key(x), cat: x.cat, name: x.name, type: x.type, min: x.min, col: x.cat === 'transit' ? TCOL[x.type] || COL.transit : COL[x.cat] }, geometry: { type: 'Point', coordinates: [x.lng, x.lat] } }));
    const ring = []; for (let a = 0; a <= 72; a++) { const t = a / 72 * 2 * Math.PI; ring.push([home[0] + 500 / 74000 * Math.cos(t), home[1] + 500 / 111200 * Math.sin(t)]); }
    m.addSource('ring', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: ring } } });
    m.addLayer({ id: 'ring', type: 'line', source: 'ring', slot: 'top', paint: { 'line-color': '#ffb300', 'line-opacity': .5, 'line-width': 1.2, 'line-dasharray': [2, 2], 'line-emissive-strength': 1 } });
    m.addSource('nb', { type: 'geojson', data: { type: 'FeatureCollection', features: feats } });
    m.addLayer({ id: 'nb', type: 'circle', source: 'nb', slot: 'top', paint: {
      'circle-color': ['get', 'col'], 'circle-radius': ['case', ['boolean', ['feature-state', 'hl'], false], 11, 7],
      'circle-stroke-color': '#0b0d10', 'circle-stroke-width': 2, 'circle-emissive-strength': 1 } });
    m.addLayer({ id: 'nb-l', type: 'symbol', source: 'nb', slot: 'top', layout: { 'text-field': ['get', 'name'], 'text-size': 11, 'text-offset': [0, 1.3], 'text-anchor': 'top', 'text-optional': true },
      paint: { 'text-color': '#e5e7eb', 'text-halo-color': '#0b0d10', 'text-halo-width': 1.4, 'text-opacity': ['case', ['boolean', ['feature-state', 'hl'], false], 1, 0], 'text-emissive-strength': 1 } });
    const pop = new mapboxgl.Popup({ closeButton: false, offset: 10, className: 'nbpop' });
    m.on('mouseenter', 'nb', (e) => { m.getCanvas().style.cursor = 'pointer'; const p = e.features[0].properties; pop.setLngLat(e.features[0].geometry.coordinates).setHTML(`<b>${esc(p.name)}</b><br><span>${esc(p.type)} · ${p.min} мин пешком</span>`).addTo(m); });
    m.on('mouseleave', 'nb', () => { m.getCanvas().style.cursor = ''; pop.remove(); });
    m.on('click', 'nb', (e) => { const p = e.features[0].properties; pop.setLngLat(e.features[0].geometry.coordinates).setHTML(`<b>${esc(p.name)}</b><br><span>${esc(p.type)} · ${p.min} мин пешком</span>`).addTo(m); });
    // уместить все точки
    if (feats.length) { const b = new mapboxgl.LngLatBounds(home, home); feats.forEach((f) => b.extend(f.geometry.coordinates)); m.fitBounds(b, { padding: 40, maxZoom: 16.8, duration: 0 }); if (m.getZoom() < 16.1) m.jumpTo({ center: home, zoom: 16.1 }); }
    let hl = null;
    const highlight = (k) => { if (hl) m.setFeatureState({ source: 'nb', id: hl }, { hl: false }); hl = null; if (!k) return; const f = feats.find((x) => x.properties.k === k); if (f) { hl = f.id; m.setFeatureState({ source: 'nb', id: hl }, { hl: true }); } };
    if (filterBox) {
      const cats = CAT.filter(([c]) => feats.some((f) => f.properties.cat === c)), on = new Set(cats.map((c) => c[0]));
      filterBox.innerHTML = cats.map(([c, t]) => `<button type="button" class="chip on" data-c="${c}"><span class="cd" style="background:${COL[c]}"></span>${t}</button>`).join('');
      filterBox.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { on.has(b.dataset.c) ? on.delete(b.dataset.c) : on.add(b.dataset.c); b.classList.toggle('on'); const f = ['in', ['get', 'cat'], ['literal', [...on]]]; m.setFilter('nb', f); m.setFilter('nb-l', f); });
    }
    return highlight;
  }
  window.GZNEAR = { html, bind, map, key };
})();
