// Grätzl Suche — своя лента: аренда и покупка (квартиры, дома, WG, комнаты) из объявлений площадки. Публичная, вход нужен только для избранного и сообщений.
'use strict';
(function () {
  const BEZ = ['', 'Innere Stadt', 'Leopoldstadt', 'Landstraße', 'Wieden', 'Margareten', 'Mariahilf', 'Neubau', 'Josefstadt', 'Alsergrund', 'Favoriten', 'Simmering', 'Meidling', 'Hietzing', 'Penzing', 'Rudolfsheim-Fünfhaus', 'Ottakring', 'Hernals', 'Währing', 'Döbling', 'Brigittenau', 'Floridsdorf', 'Donaustadt', 'Liesing'];
  const TYPES = { rent: [['apartment', 'Квартиры'], ['wg', 'WG и комнаты'], ['house', 'Дома'], ['dg', 'Мансарды']], buy: [['apartment', 'Квартиры'], ['house', 'Дома'], ['dg', 'Мансарды'], ['townhouse', 'Таунхаусы']] };
  const typeOf = (l) => ['wg_room', 'room', 'wg_whole'].includes(l.kind) ? 'wg' : l.kind;
  const MORE = [['furn', 'С мебелью'], ['pets', 'Можно с животными'], ['outdoor', 'Балкон / терраса / сад'], ['lift', 'Лифт'], ['new', 'Новые за 3 дня'], ['ubahn', 'U-Bahn до 10 мин'], ['photos', 'Есть фото']];
  const SORT = [['new', 'Сначала новые'], ['cheap', 'Сначала дешёвые'], ['exp', 'Сначала дорогие'], ['ppm', 'Дешевле за м²'], ['big', 'Больше площадь']];
  const DEF = () => ({ deal: 'rent', types: [], pmax: null, pmin: null, amin: null, rooms: 0, dist: [], more: [], sort: 'new', q: '' });
  let F = DEF();
  try { F = { ...DEF(), ...JSON.parse(localStorage.getItem('gz_search') || '{}') }; } catch (e) {}
  const save = () => { try { localStorage.setItem('gz_search', JSON.stringify(F)); } catch (e) {} };
  let ALL = [], FAV = new Set(), M = null, PINS = [], mapOn = innerWidth > 980;

  const total = (l) => l.deal === 'buy' ? +l.price || null : ([l.rent_net, l.bk, l.heating_cost, l.vat].reduce((a, b) => a + (+b || 0), 0) || +l.price || null);
  const ubahn = (l) => (l.nearby || []).filter((x) => x.cat === 'transit' && (x.type === 'U-Bahn' || x.type === 'S-Bahn')).sort((a, b) => a.m - b.m)[0];
  const isNew = (l) => l.published_at && Date.now() - new Date(l.published_at) < 3 * 864e5;
  function pass(l) {
    if (l.deal !== F.deal) return false;
    if (F.types.length && !F.types.includes(typeOf(l))) return false;
    const p = total(l);
    if (F.pmax && (!p || p > F.pmax)) return false;
    if (F.pmin && (!p || p < F.pmin)) return false;
    if (F.amin && (+l.area || 0) < F.amin) return false;
    if (F.rooms && typeOf(l) !== 'wg' && (+l.rooms || 0) < F.rooms) return false;
    if (F.dist.length && !F.dist.includes(l.district)) return false;
    const mo = new Set(F.more);
    if (mo.has('furn') && !['full', 'part'].includes(l.furnished)) return false;
    if (mo.has('pets') && l.pets === 'no') return false;
    if (mo.has('outdoor') && !Object.values(l.outdoor || {}).some((v) => +v > 0)) return false;
    if (mo.has('lift') && !(l.features || []).includes('lift')) return false;
    if (mo.has('new') && !isNew(l)) return false;
    if (mo.has('ubahn')) { const u = ubahn(l); if (!u || u.min > 10) return false; }
    if (mo.has('photos') && !(l.photos || []).length) return false;
    if (F.q) { const s = `${l.title} ${l.street} ${l.zip} ${BEZ[l.district] || ''} ${l.description || ''}`.toLowerCase(); if (!F.q.toLowerCase().split(/\s+/).every((w) => s.includes(w))) return false; }
    return true;
  }
  function sorted(xs) {
    const k = { new: (a, b) => new Date(b.published_at) - new Date(a.published_at), cheap: (a, b) => (total(a) || 9e9) - (total(b) || 9e9), exp: (a, b) => (total(b) || 0) - (total(a) || 0),
      ppm: (a, b) => ((total(a) || 9e9) / (+a.area || 1)) - ((total(b) || 9e9) / (+b.area || 1)), big: (a, b) => (+b.area || 0) - (+a.area || 0) }[F.sort];
    return [...xs].sort(k);
  }

  async function search() {
    app.innerHTML = `<div class="srch">
      <section class="shero"><div id="smap"></div>
        <div class="shov card">
          <span class="eyebrow">Grätzl · Вена</span>
          <h1>Квартиры, дома и WG — на 3D-карте Вены</h1>
          <p class="mute">Ищите прямо на карте: видно дом, дорогу до метро, школы и парки рядом.</p>
          <div class="tabs" id="sDeal"><button data-v="rent">Аренда</button><button data-v="buy">Покупка</button></div>
          <div class="chips" id="sTypeH"></div>
          <div class="row" style="gap:8px"><button class="btn pri" id="sGo">Показать <span id="sGoN"></span></button><a class="btn" href="../" id="s3d" title="Полная 3D-карта Grätzl: все объявления, транспорт, слои города — бесплатно">Полная 3D-карта ↗</a></div>
        </div></section>
      <div class="shead" id="sListTop"><div><h2>Объявления</h2><p class="mute" id="sCount">Загружаю…</p></div></div>
      <div class="sbar card" id="sBar"></div>
      <div class="slist" id="sList"></div></div>`;
    const deal = () => document.querySelectorAll('#sDeal button').forEach((b) => b.classList.toggle('on', b.dataset.v === F.deal));
    deal(); document.querySelectorAll('#sDeal button').forEach((b) => b.onclick = () => { F.deal = b.dataset.v; F.types = []; save(); deal(); bar(); render(); });
    $('sGo').onclick = () => $('sListTop').scrollIntoView({ behavior: 'smooth' });
    bar();
    const cols = 'id,deal,kind,title,description,street,house_no,show_exact,zip,district,lng,lat,area,rooms,floor,floors_total,price,rent_net,bk,heating_cost,vat,deposit_months,furnished,pets,outdoor,features,nearby,photos,published_at,reserved,pause_reason,wg,available_from,condition';
    const [r, f] = await Promise.all([sb.from('inserate').select(cols).eq('status', 'live').order('published_at', { ascending: false }).limit(2000),
      S.user ? sb.from('inserat_favorites').select('inserat_id') : Promise.resolve({ data: [] })]);
    if (r.error) { $('sList').innerHTML = `<div class="warn">Не удалось загрузить: ${esc(r.error.message)}</div>`; return; }
    ALL = r.data || []; FAV = new Set((f.data || []).map((x) => x.inserat_id));
    initMap();
    render();
  }

  function bar() {
    const tp = TYPES[F.deal];
    if ($('sTypeH')) {
      $('sTypeH').innerHTML = tp.map(([v, tt]) => `<button class="chip ${F.types.includes(v) ? 'on' : ''}" data-v="${v}">${tt}</button>`).join('');
      $('sTypeH').querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { const v = b.dataset.v; F.types = F.types.includes(v) ? F.types.filter((x) => x !== v) : [...F.types, v]; save(); bar(); render(); });
    }
    const _tp = tp, pr = F.deal === 'buy' ? [[200000, '200 тыс.'], [300000, '300 тыс.'], [400000, '400 тыс.'], [600000, '600 тыс.'], [900000, '900 тыс.']] : [[600, '600 €'], [900, '900 €'], [1200, '1 200 €'], [1600, '1 600 €'], [2200, '2 200 €']];
    $('sBar').innerHTML = `
      <div class="sq"><input type="text" id="sQ" placeholder="Улица, район, «Altbau», «Balkon»…" value="${esc(F.q)}"></div>
      <div class="row sf">
        <label class="f"><span>Цена до${F.deal === 'buy' ? '' : ' (всего в месяц)'}</span><select id="sPmax"><option value="">любая</option>${pr.map(([v, t]) => `<option value="${v}" ${F.pmax === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="f"><span>Площадь от</span><select id="sAmin"><option value="">любая</option>${[20, 35, 50, 65, 80, 100, 130].map((v) => `<option value="${v}" ${F.amin === v ? 'selected' : ''}>${v} м²</option>`).join('')}</select></label>
        <label class="f"><span>Комнат от</span><select id="sRooms"><option value="0">любое</option>${[1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${F.rooms === v ? 'selected' : ''}>${v}+</option>`).join('')}</select></label>
        <label class="f"><span>Сортировка</span><select id="sSort">${SORT.map(([v, t]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <button class="btn sm ghost" id="sMoreT">Ещё фильтры${F.more.length + F.dist.length ? ` · ${F.more.length + F.dist.length}` : ''}</button>
        ${F.types.length || F.pmax || F.amin || F.rooms || F.more.length || F.dist.length || F.q ? '<button class="lnk small" id="sReset">Сбросить</button>' : ''}
      </div>
      <div id="sMore" hidden class="stack" style="gap:10px">
        <div class="chips">${MORE.map(([v, t]) => `<button class="chip ${F.more.includes(v) ? 'on' : ''}" data-m="${v}">${t}</button>`).join('')}</div>
        <div class="stack" style="gap:6px"><span class="hint">Районы</span><div class="chips dchips">${BEZ.slice(1).map((n, i) => `<button class="chip ${F.dist.includes(i + 1) ? 'on' : ''}" data-d="${i + 1}" title="${esc(n)}">${i + 1}. ${esc(n)}</button>`).join('')}</div></div>
      </div>`;
    const ch = () => { save(); render(); };
    let qt; $('sQ').oninput = () => { clearTimeout(qt); qt = setTimeout(() => { F.q = $('sQ').value.trim(); ch(); }, 250); };
    $('sPmax').onchange = () => { F.pmax = +$('sPmax').value || null; ch(); };
    $('sAmin').onchange = () => { F.amin = +$('sAmin').value || null; ch(); };
    $('sRooms').onchange = () => { F.rooms = +$('sRooms').value || 0; ch(); };
    $('sSort').onchange = () => { F.sort = $('sSort').value; ch(); };
    $('sMoreT').onclick = () => { $('sMore').hidden = !$('sMore').hidden; };
    $('sMore').querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { const v = b.dataset.m; F.more = F.more.includes(v) ? F.more.filter((x) => x !== v) : [...F.more, v]; b.classList.toggle('on'); ch(); });
    $('sMore').querySelectorAll('[data-d]').forEach((b) => b.onclick = () => { const v = +b.dataset.d; F.dist = F.dist.includes(v) ? F.dist.filter((x) => x !== v) : [...F.dist, v]; b.classList.toggle('on'); ch(); });
    if ($('sReset')) $('sReset').onclick = () => { const d = F.deal; F = { ...DEF(), deal: d, sort: F.sort }; save(); bar(); render(); };
  }

  function card(l) {
    const p = total(l), u = ubahn(l), c = l.photos?.[0]?.p, wg = typeOf(l) === 'wg';
    const tags = [isNew(l) && '<span class="tg new">новое</span>', l.reserved && '<span class="tg res">резерв</span>', wg && '<span class="tg">WG</span>', l.furnished === 'full' && '<span class="tg">мебель</span>', l.pets === 'yes' && '<span class="tg">🐾</span>', Object.values(l.outdoor || {}).some((v) => +v > 0) && '<span class="tg">балкон/сад</span>'].filter(Boolean).join('');
    return `<a class="sc" href="#view/${l.id}" data-id="${l.id}">
      <div class="sci">${c ? `<img src="${esc(FILES + c)}" alt="" loading="lazy">` : '<span>нет фото</span>'}<button class="sfav ${FAV.has(l.id) ? 'on' : ''}" data-fav="${l.id}" aria-label="В избранное">★</button>${(l.photos || []).length > 1 ? `<em>📷 ${l.photos.length}</em>` : ''}${l.lng != null ? `<span class="s3d" data-3d="${l.id}" title="Открыть на 3D-карте">3D</span>` : ''}</div>
      <div class="scb"><div class="row" style="justify-content:space-between;gap:6px;flex-wrap:nowrap"><b class="price">${p ? eur(p) : '—'}${l.deal === 'buy' ? '' : '<small> / мес</small>'}</b>${p && l.area ? `<span class="hint">${fmt(p / l.area, l.deal === 'buy' ? 0 : 1)} €/м²</span>` : ''}</div>
        <div class="facts small">${[l.area && `${fmt(l.area, 1)} м²`, !wg && l.rooms && `${fmt(l.rooms, 1)} комн.`, wg && l.wg?.room_area && `комната ${fmt(l.wg.room_area)} м²`, l.floor != null && `${l.floor}-й эт.`].filter(Boolean).map((x) => `<span>${x}</span>`).join('')}</div>
        <span class="stl">${esc(l.title || '')}</span>
        <span class="hint">${esc([l.show_exact !== false ? [l.street, l.house_no].filter(Boolean).join(' ') : l.street, l.district ? `${l.district}. ${BEZ[l.district]}` : ''].filter(Boolean).join(' · '))}</span>
        ${u ? `<span class="hint">🚇 ${esc(u.type === 'U-Bahn' ? 'U' : 'S')} ${esc(u.name)} — ${u.min} мин</span>` : ''}
        ${tags ? `<div class="tgs">${tags}</div>` : ''}</div></a>`;
  }

  function render() {
    const xs = sorted(ALL.filter(pass)), list = $('sList'); if (!list) return;
    const n = xs.length;
    if ($('sGoN')) $('sGoN').textContent = ALL.length ? `${n}` : '';
    $('sCount').textContent = ALL.length ? `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'объявление' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'объявления' : 'объявлений'} · ${F.deal === 'buy' ? 'покупка' : 'аренда'} · только объявления, размещённые в Grätzl` : 'Загружаю…';
    list.innerHTML = n ? xs.map(card).join('') : `<div class="card empty stack" style="align-items:center;grid-column:1/-1"><h2>${ALL.length ? 'Ничего не нашли' : 'Пока объявлений немного'}</h2><p>${ALL.length ? 'Попробуйте ослабить фильтры или убрать районы.' : 'Grätzl только запускается. Сдаёте или продаёте сами — разместите объявление бесплатно, его увидят на 3D-карте.'}</p><a class="btn pri" href="#new">Разместить объявление</a></div>`;
    list.querySelectorAll('[data-3d]').forEach((b) => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); location.href = '../#gz=' + b.dataset['3d']; });
    list.querySelectorAll('[data-fav]').forEach((b) => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fav(b.dataset.fav, b); });
    list.querySelectorAll('.sc').forEach((a) => { a.onmouseenter = () => hl(a.dataset.id, true); a.onmouseleave = () => hl(a.dataset.id, false); });
    pins(xs);
  }
  async function fav(id, b) {
    if (!S.user) { try { sessionStorage.setItem('ins_ret', '#search'); } catch (e) {} toast('Войдите, чтобы сохранять в избранное'); location.hash = '#login'; return; }
    const on = FAV.has(id);
    const r = on ? await sb.from('inserat_favorites').delete().eq('inserat_id', id) : await sb.from('inserat_favorites').insert({ inserat_id: id });
    if (r.error) return toast(r.error.message, 4000);
    on ? FAV.delete(id) : FAV.add(id); b.classList.toggle('on', !on); toast(on ? 'Убрано из избранного' : 'В избранном ★', 1300);
  }

  // карта: тёмная 3D-Вена, цены капсулами; наведение на карточку подсвечивает капсулу
  function initMap() {
    if (M || !$('smap')) return;
    M = new mapboxgl.Map({ container: 'smap', style: 'mapbox://styles/mapbox/standard', center: [16.385, 48.2], zoom: 12.4, pitch: 58, bearing: -18, maxBounds: [[15.9, 47.95], [16.9, 48.45]], cooperativeGestures: true,
      config: { basemap: { ...TH, showPlaceLabels: true } } });
    M.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');
    M.on('load', () => pins(sorted(ALL.filter(pass))));
  }
  function pins(xs) {
    if (!M || !M.loaded()) return;
    PINS.splice(0).forEach((p) => p.m.remove());
    const b = new mapboxgl.LngLatBounds();
    xs.filter((l) => l.lng != null).forEach((l) => {
      const p = total(l), el = document.createElement('a'); el.className = 'spin'; el.href = '#view/' + l.id;
      el.textContent = p ? (l.deal === 'buy' ? (p >= 1e6 ? fmt(p / 1e6, 1) + ' млн' : fmt(p / 1e3) + ' тыс.') : fmt(p) + ' €') : '—';
      el.onmouseenter = () => document.querySelector(`.sc[data-id="${l.id}"]`)?.classList.add('hov'); el.onmouseleave = () => document.querySelector(`.sc[data-id="${l.id}"]`)?.classList.remove('hov');
      PINS.push({ id: l.id, m: new mapboxgl.Marker({ element: el }).setLngLat([l.lng, l.lat]).addTo(M) }); b.extend([l.lng, l.lat]);
    });
    if (PINS.length > 1) M.fitBounds(b, { padding: { top: 80, bottom: 80, left: innerWidth > 980 ? 460 : 40, right: 60 }, maxZoom: 15.5, duration: 900 });
    else if (PINS.length === 1) M.flyTo({ center: PINS[0].m.getLngLat(), zoom: 15.2, pitch: 60, offset: [innerWidth > 980 ? 180 : 0, 0], duration: 1400 });
  }
  function hl(id, on) { const p = PINS.find((x) => x.id === id); if (p) p.m.getElement().classList.toggle('on', on); }
  window.GZSEARCH = { search, unmount: () => { if (M) { M.remove(); M = null; } PINS = []; } };
})();
