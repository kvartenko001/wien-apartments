// Grätzl Inserat — свои объявления: вход, профиль, мастер из 8 шагов, кабинет, проверка, просмотр. См. docs/23.
'use strict';
const CFG = window.APP_CONFIG;
const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
mapboxgl.accessToken = CFG.MAPBOX_TOKEN;
const FILES = `${CFG.SUPABASE_URL}/storage/v1/object/public/inserate/`;
const TH = {theme:'default',lightPreset:'dusk',colorLand:'#1c1f24',colorWater:'#121a24',colorRoads:'#2e333a',colorMotorways:'#3a4049',colorBuildings:'#3a3f46',colorPlaceLabels:'#8b9199',colorRoadLabels:'#5f666e',colorGreenspace:'#22262b',showPointOfInterestLabels:false,showTransitLabels:false};
const MAX_PHOTOS = 30, MAX_PLANS = 3;

const $ = (id) => document.getElementById(id);
const app = $('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = (v) => (v === '' || v == null || isNaN(+v)) ? null : +v;
const eur = (v, d = 0) => v == null ? '—' : new Intl.NumberFormat('de-AT', {style:'currency', currency:'EUR', maximumFractionDigits:d, minimumFractionDigits:d}).format(v);
const fmt = (v, d = 0) => v == null ? '—' : new Intl.NumberFormat('de-AT', {maximumFractionDigits:d}).format(v);
function toast(t, ms = 2600) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms); }

// ---------- справочники ----------
const KINDS = [
  ['apartment','🏢','Квартира','Wohnung'], ['house','🏡','Дом','Haus'], ['dg','🏙️','Мансарда','Dachgeschoss'],
  ['townhouse','🏘️','Таунхаус','Reihenhaus'], ['wg_whole','🛋️','WG целиком','ganze WG'], ['wg_room','🚪','Комната в WG','WG-Zimmer'], ['room','🛏️','Комната','Zimmer'],
];
const KIND = Object.fromEntries(KINDS.map((k) => [k[0], k[2]]));
const isWG = (l) => l.kind === 'wg_room' || l.kind === 'room';
const CONDITION = [['new','Новостройка'],['like_new','Как новое'],['good','Хорошее'],['renovated','После ремонта'],['needs','Требует ремонта']];
const HEATING = [['central','Центральное'],['district','Fernwärme'],['gas','Газовое этажное'],['heatpump','Тепловой насос'],['electric','Электро'],['floor','Тёплый пол'],['other','Другое']];
const ENERGY = ['A++','A+','A','B','C','D','E','F','G'];
const INCLUDED = [['heating','Отопление'],['hotwater','Горячая вода'],['electricity','Электричество'],['internet','Интернет'],['tv','ТВ'],['cleaning','Уборка общих зон'],['furniture','Мебель']];
const FURNITURE = [['kitchen','Кухня'],['fridge','Холодильник'],['stove','Плита'],['oven','Духовка'],['dishwasher','Посудомойка'],['washer','Стиральная'],['dryer','Сушильная'],['bed','Кровать'],['wardrobe','Шкаф'],['sofa','Диван'],['table','Стол и стулья'],['desk','Рабочий стол'],['shower','Душ'],['bathtub','Ванна'],['lamps','Свет']];
const FEATURES = [['lift','Лифт'],['bike','Велокомната'],['cellar','Подвал (Kellerabteil)'],['parking','Парковка'],['garage','Гараж'],['pool','Бассейн'],['gym','Спортзал'],['sauna','Сауна'],['concierge','Консьерж'],['roof','Общая терраса'],['garden_shared','Общий сад'],['laundry','Прачечная'],['barrierfree','Без барьеров'],['ac','Кондиционер'],['floorheat','Тёплый пол'],['fiber','Оптоволокно'],['alarm','Сигнализация'],['storage','Кладовая']];
const OUTDOOR = [['balcony','Балкон'],['terrace','Терраса'],['loggia','Лоджия'],['garden','Сад']];
const NEAR_CAT = [['transit','🚇 Транспорт'],['shop','🛒 Супермаркеты'],['pharmacy','💊 Аптеки'],['school','🎒 Школы'],['kiga','🧸 Детсады'],['doctor','🩺 Врачи'],['park','🌳 Парки'],['play','🛝 Площадки'],['sport','🏋️ Спорт']];
const REPORT = [['scam','Мошенничество'],['wrong','Неверные данные'],['gone','Уже сдано / продано'],['duplicate','Дубликат'],['other','Другое']];
const STATUS = {draft:'Черновик', review:'На проверке', live:'Опубликовано', rejected:'Отклонено', paused:'Снято', expired:'Истекло'};
const STEPS = [['what','Что выставляете'],['address','Адрес и дом'],['size','Площадь и комнаты'],['price','Цена'],['equip','Оснащение'],['near','Что рядом'],['photos','Фото и план'],['text','Описание и отправка']];

// ---------- состояние ----------
const S = {lang:'de', user:null, profile:null, admin:false, cur:null, step:0, dirty:false, saving:false, map:null, dmap:null};

// ---------- вход ----------
sb.auth.onAuthStateChange((ev, session) => {
  const was = S.user?.id; S.user = session?.user || null;
  if (ev === 'PASSWORD_RECOVERY') { location.hash = '#newpass'; }
  if ((S.user?.id || null) !== (was || null) && S.booted) boot();
});
async function boot() {
  S.booted = true;
  const { data } = await sb.auth.getSession(); S.user = data.session?.user || null;
  S.profile = null; S.admin = false;
  if (S.user) {
    const [p, a] = await Promise.all([
      sb.from('inserat_profiles').select('*').eq('user_id', S.user.id).maybeSingle(),
      sb.rpc('ins_is_admin'),
    ]);
    S.profile = p.data || null; S.admin = !!a.data;
  }
  $('navAdmin').hidden = !S.admin;
  if (S.user && S.profile) { try { const ret = sessionStorage.getItem('ins_ret'); if (ret) { sessionStorage.removeItem('ins_ret'); location.hash = ret; } } catch (e) {} }
  if (S.user) live(); else if (S.chan) { sb.removeChannel(S.chan); S.chan = null; }
  route();
}
$('logout').onclick = async () => { await sb.auth.signOut(); location.hash = '#search'; };
addEventListener('hashchange', route);
addEventListener('beforeunload', (e) => { if (S.dirty) { saveNow(); e.preventDefault(); } });

function route() {
  const [r, a, b] = location.hash.slice(1).split('/');
  document.querySelectorAll('[data-nav]').forEach((x) => x.classList.toggle('on', x.dataset.nav === r));
  if (S.map) { S.map.remove(); S.map = null; } if (S.dmap) { S.dmap.remove(); S.dmap = null; }
  S.thread = null; GZSEARCH.unmount();
  document.querySelectorAll('[data-auth]').forEach((x) => { x.hidden = x.dataset.auth === 'in' ? !S.user : !!S.user; });
  if (!r || r === 'search') return GZSEARCH.search();
  if (r === 'view' && a) return viewListing(a);
  if (r === 'newpass') return newPass();
  if (r === 'login') return S.user ? (location.hash = '#my') : login();
  if (!S.user) { try { sessionStorage.setItem('ins_ret', location.hash); } catch (e) {} return login(); }
  if (!S.profile || r === 'profile') return profile();
  if (r === 'plan') return plans();
  if (r === 'msg') return messages(a);
  if (r === 'new') return startNew();
  if (r === 'edit' && a) return edit(a, +b || 0);
  if (r === 'admin' && S.admin) return admin();
  return my();
}

function login(mode = 'in') {
  app.innerHTML = `<div class="auth stack">
    <div class="stack" style="gap:8px"><h1>Разместите объявление на <span class="am">3D-карте</span> Вены</h1>
    <p class="mute">Квартира, дом, WG или комната — в аренду или на продажу. Мы сами покажем, что рядом с домом: метро, магазины, школы, парки.</p></div>
    <div class="card stack">
      <div class="tabs"><button data-m="in" class="${mode === 'in' ? 'on' : ''}">Вход</button><button data-m="up" class="${mode === 'up' ? 'on' : ''}">Регистрация</button></div>
      <label class="f"><span>Почта</span><input type="email" id="aEmail" autocomplete="email" placeholder="name@mail.at"></label>
      <label class="f"><span>Пароль</span><input type="password" id="aPass" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" placeholder="${mode === 'up' ? 'не меньше 8 знаков' : ''}"></label>
      <button class="btn pri" id="aGo">${mode === 'in' ? 'Войти' : 'Создать аккаунт'}</button>
      <div class="row" style="justify-content:space-between"><button class="lnk small" id="aLink">Войти по ссылке на почту</button><button class="lnk small" id="aReset">Забыли пароль?</button></div>
      <p class="err" id="aErr"></p>
    </div>
    <p class="hint">Регистрируясь, вы соглашаетесь с правилами публикации: только реальные объекты, без предоплаты до просмотра, без чужих фото. Объявления проходят проверку.</p></div>`;
  app.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => login(b.dataset.m));
  const err = (t) => { $('aErr').textContent = t || ''; };
  const redirect = location.origin + location.pathname;
  $('aGo').onclick = async () => {
    const email = $('aEmail').value.trim(), password = $('aPass').value;
    if (!/^\S+@\S+\.\S+$/.test(email)) return err('Проверьте почту');
    if (password.length < 8) return err('Пароль — не меньше 8 знаков');
    $('aGo').disabled = true; err('');
    const r = mode === 'in' ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
    $('aGo').disabled = false;
    if (r.error) return err(r.error.message.includes('Invalid login') ? 'Неверная почта или пароль' : r.error.message);
    if (mode === 'up' && !r.data.session) { app.querySelector('.card').innerHTML = `<h2>Проверьте почту</h2><p class="mute">Мы отправили письмо на <b>${esc(email)}</b>. Нажмите ссылку в письме — и вы сразу попадёте сюда.</p>`; return; }
    let ret = '#my'; try { ret = sessionStorage.getItem('ins_ret') || '#my'; sessionStorage.removeItem('ins_ret'); } catch (e) {}
    if (location.hash === '#login' || !location.hash) location.hash = ret === '#login' ? '#my' : ret;
    boot();
  };
  $('aLink').onclick = async () => {
    const email = $('aEmail').value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return err('Введите почту');
    const r = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
    r.error ? err(r.error.message) : toast('Ссылка отправлена на почту');
  };
  $('aReset').onclick = async () => {
    const email = $('aEmail').value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return err('Введите почту');
    const r = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect + '#newpass' });
    r.error ? err(r.error.message) : toast('Письмо для смены пароля отправлено');
  };
}
function newPass() {
  app.innerHTML = `<div class="auth card stack"><h2>Новый пароль</h2><label class="f"><span>Пароль</span><input type="password" id="np" autocomplete="new-password"></label><button class="btn pri" id="npGo">Сохранить</button><p class="err" id="npErr"></p></div>`;
  $('npGo').onclick = async () => {
    const p = $('np').value; if (p.length < 8) { $('npErr').textContent = 'Не меньше 8 знаков'; return; }
    const r = await sb.auth.updateUser({ password: p }); if (r.error) { $('npErr').textContent = r.error.message; return; }
    toast('Пароль изменён'); location.hash = '#my';
  };
}

// ---------- профиль ----------
function profile() {
  const p = S.profile || { kind: 'private' };
  const ver = { email: 'Почта подтверждена', phone: 'Телефон подтверждён', checked: 'Проверен Grätzl' }[p.verified || 'email'];
  app.innerHTML = `<div class="stack" style="max-width:640px;margin:auto">
    <h1>${S.profile ? 'Профиль' : 'Расскажите о себе'}</h1>
    ${S.profile ? `<p><span class="badge">✓ ${esc(ver)}</span></p>` : '<p class="mute">Это увидят люди, которые откроют ваше объявление. Почта и телефон не показываются без вашего согласия.</p>'}
    <div class="card stack">
      <div class="stack" style="gap:8px"><span class="hint">Я выставляю объявление как</span>
        <div class="tiles" id="pKind">${[['private','🙋','Частное лицо','владелец или съёмщик'],['agent','💼','Маклер','с Gewerbe'],['developer','🏗️','Застройщик','проект / фирма']].map(([v, i, t, s]) => `<button type="button" class="tile ${p.kind === v ? 'on' : ''}" data-v="${v}"><span class="ic">${i}</span><b>${t}</b><small>${s}</small></button>`).join('')}</div></div>
      <div class="grid2">
        <label class="f"><span>Имя для объявлений <b>*</b></span><input type="text" id="pName" maxlength="80" value="${esc(p.display_name)}" placeholder="Например, Анна или Hausverwaltung Müller"></label>
        <label class="f"><span>Телефон</span><input type="tel" id="pPhone" value="${esc(p.phone)}" placeholder="+43 …"></label>
      </div>
      <div class="grid2" id="pBiz" ${p.kind === 'private' ? 'hidden' : ''}>
        <label class="f"><span>Фирма</span><input type="text" id="pCompany" value="${esc(p.company)}"></label>
        <label class="f"><span>GISA-номер (Gewerbe) <b>*</b></span><input type="text" id="pGisa" value="${esc(p.gisa)}" placeholder="например 12345678"><span class="hint">Проверим по gisa.gv.at и поставим значок «Проверен».</span></label>
      </div>
      ${S.profile ? '' : `<label class="row small" style="gap:10px;align-items:flex-start"><input type="checkbox" id="pTerms"><span>Я публикую только реальные объекты, на которые имею право, не прошу предоплату до просмотра и договора и соглашаюсь с проверкой объявлений.</span></label>`}
      <p class="err" id="pErr"></p>
      <div class="row"><button class="btn pri" id="pSave">${S.profile ? 'Сохранить' : 'Продолжить'}</button>${S.profile ? '<a class="btn ghost" href="#my">Назад</a>' : ''}</div>
    </div>
    ${S.profile ? `<div class="card row" style="justify-content:space-between"><span>${esc(planLine())}</span><a class="btn sm" href="#plan">Тариф</a></div>` : ''}
    <p class="hint">Аккаунт: ${esc(S.user.email)}</p></div>`;
  let kind = p.kind;
  app.querySelectorAll('#pKind .tile').forEach((b) => b.onclick = () => { kind = b.dataset.v; app.querySelectorAll('#pKind .tile').forEach((x) => x.classList.toggle('on', x === b)); $('pBiz').hidden = kind === 'private'; });
  $('pSave').onclick = async () => {
    const row = { user_id: S.user.id, kind, display_name: $('pName').value.trim(), phone: $('pPhone').value.trim() || null,
      company: kind === 'private' ? null : $('pCompany').value.trim() || null, gisa: kind === 'agent' ? $('pGisa').value.trim() || null : null };
    if (row.display_name.length < 2) return ($('pErr').textContent = 'Укажите имя');
    if (kind === 'agent' && !row.gisa) return ($('pErr').textContent = 'Для маклера нужен GISA-номер');
    if (!S.profile) { if (!$('pTerms').checked) return ($('pErr').textContent = 'Подтвердите правила публикации'); row.terms_at = new Date().toISOString(); }
    const r = await sb.from('inserat_profiles').upsert(row).select().single();
    if (r.error) return ($('pErr').textContent = r.error.message);
    S.profile = r.data; toast('Сохранено'); location.hash = '#my'; route();
  };
}


// ---------- тарифы (решение 7.12: ищущим всё бесплатно, размещение — по тарифу; оплата пока вручную) ----------
const PLANS = [
  ['private', '🙋', 'Частный', 'до 3 активных объявлений', 'цена скоро'],
  ['agent', '💼', 'Маклер', 'без ограничения по количеству, значок «Проверен» после GISA', '50 € / мес'],
  ['developer', '🏗️', 'Застройщик', 'проекты целиком, импорт таблицы квартир', 'индивидуально'],
];
const PLAB2 = Object.fromEntries(PLANS.map((p) => [p[0], p[2]]));
function planActive(p = S.profile) { return !!(p?.plan && p.plan_until && p.plan_until >= new Date().toISOString().slice(0, 10)); }
function planLine(p = S.profile) {
  if (planActive(p)) return `Тариф «${PLAB2[p.plan]}» до ${new Date(p.plan_until).toLocaleDateString('de-AT')}${p.plan === 'private' ? ' · до 3 активных объявлений' : ' · без ограничения по количеству'}`;
  return p?.plan_until ? `Тариф закончился ${new Date(p.plan_until).toLocaleDateString('de-AT')} — объявления можно готовить, публикация после продления` : 'Тарифа пока нет — черновики можно готовить бесплатно, публикация по тарифу';
}
async function plans() {
  app.innerHTML = '<div class="loading"><span>Загружаю…</span></div>';
  const rq = await sb.from('inserat_plan_requests').select('*').eq('user_id', S.user.id).is('handled_at', null).order('created_at', { ascending: false }).limit(1);
  const open = rq.data?.[0];
  const want = S.profile.plan || S.profile.kind || 'private';
  app.innerHTML = `<div class="stack" style="max-width:760px;margin:auto">
    <h1>Тариф для размещения</h1>
    <p class="mute">Искать жильё и смотреть 3D-карту Grätzl — бесплатно для всех. Тариф нужен только тем, кто публикует объявления.</p>
    <div class="card"><b>${esc(planLine())}</b></div>
    <div class="plans">${PLANS.map(([v, i, t, d, pr]) => `<div class="card plan ${v === want ? 'on' : ''}"><span class="ic">${i}</span><h3>${t}</h3><div class="price">${pr}</div><p class="hint">${d}</p>
      <button class="btn ${v === want ? 'pri' : ''}" data-plan="${v}" ${open ? 'disabled' : ''}>${open && open.plan === v ? 'Заявка отправлена' : planActive() && S.profile.plan === v ? 'Продлить' : 'Выбрать'}</button></div>`).join('')}</div>
    <label class="f"><span>Комментарий (необязательно)</span><input type="text" id="plNote" maxlength="500" placeholder="Например: нужен счёт на фирму"></label>
    <p class="hint">Онлайн-оплата появится позже. Сейчас после заявки мы пришлём счёт на почту ${esc(S.user.email)} и включим тариф вручную, обычно в течение дня.</p>
    <div class="row"><a class="btn ghost" href="#my">← Мои объявления</a></div></div>`;
  app.querySelectorAll('[data-plan]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    const r = await sb.from('inserat_plan_requests').insert({ plan: b.dataset.plan, period: 'month', note: $('plNote').value.trim() || null });
    if (r.error) { b.disabled = false; return toast(r.error.message, 4000); }
    toast('Заявка отправлена — пришлём счёт на почту', 4000); plans();
  });
}

// ---------- кабинет ----------
const cover = (l) => l.photos?.[0]?.p ? FILES + l.photos[0].p : null;
function headline(l) {
  if (l.deal === 'buy') return l.price != null ? eur(l.price) : 'Цена не указана';
  const w = warm(l); return w != null ? `${eur(w)} <small class="mute" style="font:500 13px Inter">/ мес</small>` : 'Цена не указана';
}
function warm(l) { const parts = [l.rent_net, l.bk, l.heating_cost, l.vat].map(num); return parts.every((x) => x == null) ? (num(l.price)) : parts.reduce((a, b) => a + (b || 0), 0); }
function addr(l, exact = true) { const s = [l.street, exact && l.show_exact !== false ? l.house_no : ''].filter(Boolean).join(' '); return [s, l.zip ? `${l.zip} Wien` : ''].filter(Boolean).join(', ') || 'Адрес не указан'; }
function factsLine(l) { return [l.area ? `${fmt(l.area, 1)} м²` : '', l.rooms ? `${fmt(l.rooms, 1)} комн.` : '', l.floor != null ? `${l.floor === 0 ? 'первый' : l.floor + '-й'} этаж` : '', l.district ? `${l.district}. Bezirk` : ''].filter(Boolean); }

async function my() {
  app.innerHTML = '<div class="loading"><span>Загружаю ваши объявления…</span></div>';
  const [ls, rq] = await Promise.all([
    sb.from('inserate').select('*').eq('owner', S.user.id).order('updated_at', { ascending: false }),
    sb.from('inserat_requests').select('*, inserate!inner(owner,title)').eq('inserate.owner', S.user.id).order('created_at', { ascending: false }).limit(50),
  ]);
  const L = ls.data || [], R = rq.data || [];
  app.innerHTML = `<div class="stack">
    <div class="row" style="justify-content:space-between"><div class="stack" style="gap:4px"><h1>Мои объявления</h1><p class="mute">${esc(planLine())} · <a href="#plan">${planActive() ? 'тариф' : 'выбрать тариф'}</a></p></div>
    <a class="btn pri" href="#new">＋ Новое объявление</a></div>
    ${L.length ? L.map(lcard).join('') : `<div class="card empty stack" style="align-items:center"><h2>Пока пусто</h2><p>Разместите первое объявление — это займёт 5–10 минут. Черновик сохраняется сам.</p><a class="btn pri" href="#new">Разместить объявление</a></div>`}
    ${R.length ? `<div class="card stack"><h2>Запросы (${R.length})</h2>${R.map((r) => `<div class="rq stack" style="gap:4px"><div class="row" style="justify-content:space-between"><b>${esc(r.name)}</b><span class="hint">${new Date(r.created_at).toLocaleString('de-AT')}</span></div><span class="hint">по объявлению «${esc(r.inserate?.title || '—')}»</span><p>${esc(r.message)}</p><p class="small"><a href="mailto:${esc(r.email)}">${esc(r.email)}</a>${r.phone ? ' · ' + esc(r.phone) : ''}</p></div>`).join('')}</div>` : ''}
  </div>`;
  app.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => act(b.dataset.act, b.dataset.id, L.find((x) => x.id === b.dataset.id)));
  app.querySelectorAll('[data-ai]').forEach((b) => b.onclick = () => openAI(L.find((x) => x.id === b.dataset.ai)));
  S.ai = {}; aiBanners(L);
}
const PAUSE = [['rented', '🔑', 'Сдана', 'нашёлся арендатор'], ['sold', '🤝', 'Продана', 'сделка состоялась'], ['reserved', '⏳', 'Зарезервирована', 'ждём подписания'], ['deposit', '💶', 'Под задатком', 'получен задаток'], ['no_response', '📭', 'Нет откликов', 'никто не пишет'], ['few_requests', '📉', 'Мало обращений', 'пишут, но не те'], ['owner_changed', '🔄', 'Передумал(а)', 'не сдаю / не продаю'], ['other', '✏️', 'Другое', 'своя причина']];
const PLAB = Object.fromEntries(PAUSE.map((p) => [p[0], p[2]]));
function lcard(l) {
  const c = cover(l), facts = factsLine(l), canAI = ['live', 'paused', 'review'].includes(l.status);
  const acts = {
    draft: `<a class="btn sm pri" href="#edit/${l.id}">Продолжить</a>`,
    review: `<a class="btn sm" href="#edit/${l.id}">Изменить</a>`,
    live: `<a class="btn sm" href="#view/${l.id}">Открыть</a><a class="btn sm" href="#edit/${l.id}">Изменить</a>${l.reserved ? `<button class="btn sm" data-act="unreserve" data-id="${l.id}">Снять пометку «резерв»</button>` : ''}<button class="btn sm ghost" data-act="pause" data-id="${l.id}">Снять</button>`,
    rejected: `<a class="btn sm pri" href="#edit/${l.id}">Исправить</a>`,
    paused: `<button class="btn sm" data-act="resume" data-id="${l.id}">Вернуть</button><a class="btn sm" href="#edit/${l.id}">Изменить</a>`,
    expired: `<button class="btn sm pri" data-act="renew" data-id="${l.id}">Продлить</button>`,
  }[l.status] || '';
  return `<div class="card lc" id="lc-${l.id}">
    <div class="cov ${c ? '' : 'empty'}">${c ? `<img src="${esc(c)}" alt="" loading="lazy">` : 'нет фото'}</div>
    <div class="stack" style="gap:8px;min-width:0">
      <div class="row" style="justify-content:space-between"><span class="row" style="gap:6px"><span class="st ${l.status}">${STATUS[l.status]}${l.status === 'paused' && l.pause_reason ? ' · ' + esc(PLAB[l.pause_reason]) : ''}</span>${l.reserved && l.status === 'live' ? `<span class="st review">${esc(PLAB[l.pause_reason] || 'Зарезервирована')}</span>` : ''}</span><span class="hint">${l.status === 'live' ? `👁 ${l.views} · до ${new Date(l.expires_at).toLocaleDateString('de-AT')}` : 'изменено ' + new Date(l.updated_at).toLocaleDateString('de-AT')}</span></div>
      <h3 style="font-size:17px">${esc(l.title || (KIND[l.kind] || 'Новое объявление') + (l.deal === 'buy' ? ' — продажа' : l.deal === 'rent' ? ' — аренда' : ''))}</h3>
      <div class="price">${headline(l)}</div>
      <div class="facts">${facts.map(esc).map((f) => `<span>${f}</span>`).join('')}</div>
      <p class="hint">${esc(addr(l))}</p>
      ${l.status === 'rejected' && l.reject_reason ? `<div class="warn">Причина: ${esc(l.reject_reason)}</div>` : ''}
      ${l.status === 'paused' && l.pause_note ? `<p class="hint">Заметка: ${esc(l.pause_note)}</p>` : ''}
      <div class="aiban" id="aib-${l.id}" hidden></div>
      <div class="row">${acts}${canAI ? `<button class="btn sm ai" data-ai="${l.id}">✨ Grätzl AI</button>` : ''}<button class="btn sm danger" data-act="del" data-id="${l.id}">Удалить</button></div>
      <div id="pz-${l.id}"></div><div class="aibox" id="ai-${l.id}" hidden></div>
    </div></div>`;
}
function pausePanel(l) {
  const box = $('pz-' + l.id); if (box.innerHTML) { box.innerHTML = ''; return; }
  const rent = l.deal !== 'buy', list = PAUSE.filter(([k]) => rent ? k !== 'sold' : k !== 'rented');
  let reason = null;
  box.innerHTML = `<div class="pz stack"><b>Почему снимаете?</b><div class="tiles pzt">${list.map(([k, i, t, s]) => `<button type="button" class="tile" data-r="${k}"><span class="ic">${i}</span><b>${t}</b><small>${s}</small></button>`).join('')}</div>
    <div id="pzMore-${l.id}"></div></div>`;
  box.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => {
    reason = b.dataset.r; box.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b));
    const more = $('pzMore-' + l.id), hold = reason === 'reserved' || reason === 'deposit', weak = reason === 'no_response' || reason === 'few_requests';
    more.innerHTML = `${weak ? `<div class="note">Перед тем как снять, посмотрите разбор <b>Grätzl AI</b> — часто дело в цене, фото или пустых полях, и это исправляется за 10 минут. <button type="button" class="lnk am" id="pzAi-${l.id}">Открыть разбор →</button></div>` : ''}
      <label class="f"><span>Заметка для себя (по желанию)</span><input type="text" id="pzN-${l.id}" maxlength="500" placeholder="${hold ? 'до какого числа резерв, кто' : 'что случилось'}"></label>
      <div class="row">${hold ? `<button class="btn sm pri" data-go="mark">Оставить на карте с пометкой «${esc(PLAB[reason])}»</button><button class="btn sm" data-go="pause">Снять с публикации</button>` : `<button class="btn sm pri" data-go="pause">Снять с публикации</button>`}<button class="btn sm ghost" data-go="cancel">Отмена</button></div>`;
    const ai = $('pzAi-' + l.id); if (ai) ai.onclick = () => { box.innerHTML = ''; openAI(l, true); };
    more.querySelectorAll('[data-go]').forEach((g) => g.onclick = async () => {
      if (g.dataset.go === 'cancel') { box.innerHTML = ''; return; }
      const note = $('pzN-' + l.id).value.trim() || null;
      const row = g.dataset.go === 'mark' ? { reserved: true, pause_reason: reason, pause_note: note } : { status: 'paused', reserved: false, pause_reason: reason, pause_note: note, paused_at: new Date().toISOString() };
      const r = await sb.from('inserate').update(row).eq('id', l.id); if (r.error) return toast(r.error.message, 4000);
      toast(g.dataset.go === 'mark' ? `Отмечено: ${PLAB[reason]}` : 'Снято с публикации'); my();
    });
  });
}
async function act(a, id, l) {
  let r;
  if (a === 'pause') return pausePanel(l);
  if (a === 'del') {
    if (!confirm('Удалить объявление вместе с фото? Это нельзя отменить.')) return;
    const paths = [...(l.photos || []), ...(l.plans || [])].map((x) => x.p).filter(Boolean);
    if (paths.length) await sb.storage.from('inserate').remove(paths);
    r = await sb.from('inserate').delete().eq('id', id);
  } else if (a === 'resume') r = await sb.from('inserate').update({ status: l.expires_at && new Date(l.expires_at) > new Date() ? 'live' : 'review', reserved: false, pause_reason: null, pause_note: null }).eq('id', id);
  else if (a === 'unreserve') r = await sb.from('inserate').update({ reserved: false, pause_reason: null, pause_note: null }).eq('id', id);
  else if (a === 'renew') r = await sb.from('inserate').update({ status: 'review' }).eq('id', id);
  if (r?.error) return toast(r.error.message, 4000);
  toast({ del: 'Удалено', resume: 'Готово', unreserve: 'Пометка снята', renew: 'Отправлено на проверку' }[a]); my();
}
// ---------- Grätzl AI ----------
async function aiData(l) {
  S.ai = S.ai || {}; if (S.ai[l.id]) return S.ai[l.id];
  const r = await sb.rpc('inserat_insights', { p_id: l.id });
  const res = GZAI.analyze({ ...l, owner_kind: S.profile.kind, owner_verified: S.profile.verified }, r.data || null);
  res.m = r.data; return (S.ai[l.id] = res);
}
async function openAI(l, force = false) {
  const box = $('ai-' + l.id); if (!force && !box.hidden) { box.hidden = true; return; }
  box.hidden = false; box.innerHTML = '<div class="loading" style="padding:20px 0"><span>Grätzl AI разбирает объявление…</span></div>';
  const a = await aiData(l), m = a.m || {};
  const col = a.score >= 80 ? 'var(--green)' : a.score >= 60 ? 'var(--amber)' : 'var(--red)';
  const lv = { bad: ['🔴', 'Важно'], warn: ['🟡', 'Можно улучшить'], good: ['🟢', 'Хорошо'] };
  box.innerHTML = `<div class="aip stack">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div class="row" style="gap:14px;flex-wrap:nowrap"><div class="ring" style="--v:${a.score};--c:${col}"><b>${a.score}</b></div><div><b style="font-size:16px">Grätzl AI</b><p class="hint">Оценка объявления: что мешает откликам и что сделать в первую очередь.</p></div></div><button class="lnk small" data-x>Скрыть</button></div>
    ${m.comp_n ? `<div class="kv"><div><small>Ваша цена за м²</small><b>${m.ppm != null ? fmt(m.ppm, 1) + ' €' : '—'}</b></div><div><small>Похожие в районе (медиана)</small><b>${m.comp_med != null ? fmt(m.comp_med, 1) + ' €' : '—'}</b></div><div><small>Обычный диапазон</small><b>${m.comp_p25 != null ? fmt(m.comp_p25, 1) + '–' + fmt(m.comp_p75, 1) + ' €' : '—'}</b></div><div><small>Отклик</small><b>👁 ${m.views} · 💬 ${m.msgs_in} · ★ ${m.favs}</b></div></div>` : ''}
    ${a.items.map((x) => `<div class="aii ${x.lvl}"><div class="row" style="justify-content:space-between;gap:8px"><b>${lv[x.lvl][0]} ${esc(x.title)}</b><span class="hint">${esc(x.area)}</span></div><p>${esc(x.text)}</p>${x.step != null && x.lvl !== 'good' ? `<a class="lnk am small" href="#edit/${l.id}/${x.step}" style="padding:0">Исправить →</a>` : ''}</div>`).join('')}
    <p class="hint">Сравнение — с похожими объявлениями в вашем районе (±30 % площади) за последнее время. Качество фото оцениваем по разрешению и формату; разбор содержимого фото нейросетью — следующий шаг.</p></div>`;
  box.querySelector('[data-x]').onclick = () => { box.hidden = true; };
}
async function aiBanners(L) {
  for (const l of L.filter((x) => x.status === 'live')) {
    const a = await aiData(l), days = a.m?.days || 0, el = $('aib-' + l.id); if (!el) continue;
    const bad = a.items.filter((x) => x.lvl === 'bad').length;
    if ((days >= 7 && a.score < 85) || bad) {
      el.hidden = false;
      el.innerHTML = `<span>✨ <b>Grätzl AI ${a.score}/100</b> — ${days >= 7 ? `объявлению ${days} дн.` : 'есть что улучшить'}: ${a.tips} ${a.tips === 1 ? 'совет' : a.tips < 5 ? 'совета' : 'советов'}${bad ? `, ${bad} важн.` : ''}</span><button class="btn sm ai">Посмотреть</button>`;
      el.querySelector('button').onclick = () => openAI(l, true);
    }
  }
}

// ---------- мастер ----------
async function startNew() {
  S.cur = { deal: null, kind: null, status: 'draft', photos: [], plans: [], features: [], furniture: [], included: [], nearby: [], outdoor: {}, wg: {}, rooms_detail: [], show_exact: true };
  S.step = 0; renderWizard();
}
async function edit(id, step) {
  const r = await sb.from('inserate').select('*').eq('id', id).single();
  if (r.error || r.data.owner !== S.user.id && !S.admin) { toast('Объявление не найдено'); location.hash = '#my'; return; }
  S.cur = r.data; S.step = Math.min(step, STEPS.length - 1); renderWizard();
}
function go(step) { collect(); saveNow(); S.step = step; history.replaceState(null, '', S.cur.id ? `#edit/${S.cur.id}/${step}` : '#new'); renderWizard(); scrollTo({ top: 0, behavior: 'smooth' }); }

function stepDone(i, l = S.cur) {
  return [
    () => l.deal && l.kind,
    () => l.lng != null && l.street,
    () => l.area > 0 && (isWG(l) || l.rooms > 0),
    () => l.deal === 'buy' ? l.price > 0 : (num(l.rent_net) > 0 || num(l.price) > 0),
    () => !!l.furnished,
    () => (l.nearby || []).length > 0,
    () => (l.photos || []).length >= 3,
    () => (l.title || '').length >= 10 && (l.description || '').length >= 80,
  ][i]();
}
function renderWizard() {
  if (S.map) { S.map.remove(); S.map = null; }
  const l = S.cur, i = S.step;
  app.innerHTML = `<div class="stack" style="gap:18px">
    <div class="row" style="justify-content:space-between"><h1>${l.id ? 'Объявление' : 'Новое объявление'}</h1>${l.status && l.status !== 'draft' ? `<span class="st ${l.status}">${STATUS[l.status]}</span>` : ''}</div>
    <div class="wiz">
      <aside class="steps">${STEPS.map(([k, t], n) => `<button type="button" data-s="${n}" class="${n === i ? 'on' : ''} ${stepDone(n) ? 'ok' : ''}"><i>${stepDone(n) && n !== i ? '✓' : n + 1}</i><span>${t}</span></button>`).join('')}<div class="save" id="saveSt">${l.id ? 'Черновик сохранён' : 'Сохраним после первого шага'}</div></aside>
      <section class="card stack" id="stepBox"><h2>${i + 1}. ${STEPS[i][1]}</h2>${STEP_HTML[STEPS[i][0]](l)}</section>
    </div>
    <div class="wfoot"><button class="btn ghost" id="wBack" ${i === 0 ? 'disabled' : ''}>← Назад</button>${i < STEPS.length - 1 ? '<button class="btn pri" id="wNext">Дальше →</button>' : ''}</div>
  </div>`;
  app.querySelectorAll('.steps [data-s]').forEach((b) => b.onclick = () => go(+b.dataset.s));
  $('wBack').onclick = () => go(i - 1);
  if ($('wNext')) $('wNext').onclick = () => { if (i === 0 && !stepDone(0)) return toast('Выберите сделку и тип объекта'); go(i + 1); };
  bindInputs($('stepBox'));
  (STEP_INIT[STEPS[i][0]] || (() => {}))(l);
}

// поля: data-k (значение), чипы data-k + data-v (одно значение) или data-arr (несколько)
function bindInputs(root) {
  root.querySelectorAll('input[data-k],select[data-k],textarea[data-k]').forEach((el) => {
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => { collect(); touch(); if (el.dataset.re) rerenderPart(el.dataset.re); });
  });
  root.querySelectorAll('.chips[data-k] .chip,.tiles[data-k] .tile').forEach((b) => b.onclick = () => {
    const box = b.closest('[data-k]'), k = box.dataset.k;
    if (box.dataset.arr != null) { const a = new Set(getPath(S.cur, k) || []); a.has(b.dataset.v) ? a.delete(b.dataset.v) : a.add(b.dataset.v); setPath(S.cur, k, [...a]); b.classList.toggle('on'); }
    else { const v = b.dataset.v === 'true' ? true : b.dataset.v === 'false' ? false : b.dataset.v; setPath(S.cur, k, v); box.querySelectorAll('.chip,.tile').forEach((x) => x.classList.toggle('on', x === b)); }
    touch(); if (box.dataset.re) rerenderPart(box.dataset.re);
  });
}
function getPath(o, k) { return k.split('.').reduce((a, p) => a?.[p], o); }
function setPath(o, k, v) { const ps = k.split('.'); let t = o; ps.slice(0, -1).forEach((p) => { t[p] = t[p] && typeof t[p] === 'object' ? t[p] : {}; t = t[p]; }); t[ps.at(-1)] = v; }
function collect() {
  const box = $('stepBox'); if (!box) return;
  box.querySelectorAll('input[data-k],select[data-k],textarea[data-k]').forEach((el) => {
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'number') v = num(v); else if (typeof v === 'string') { v = v.trim(); if (v === '') v = null; }
    if (el.dataset.int != null && v != null) v = Math.round(v);
    setPath(S.cur, el.dataset.k, v);
  });
}
function touch() { S.dirty = true; $('saveSt') && ($('saveSt').textContent = 'Сохраняю…'); clearTimeout(touch.t); touch.t = setTimeout(saveNow, 1200); }
const COLS = ['deal','kind','title','description','street','house_no','zip','district','lng','lat','show_exact','top','floor','floors_total','area','rooms','bedrooms','bathrooms','toilets','wc_separate','rooms_detail','outdoor','year_built','condition','energy_class','hwb','fgee','heating','price','rent_net','bk','heating_cost','vat','included','deposit','deposit_months','commission','commission_note','abloese','reserve','lease','lease_until','available_from','min_months','wg','furnished','furniture','pets','painting','smoking','features','nearby','photos','plans','show_phone','status'];
async function saveNow() {
  if (!S.cur || S.saving || (!S.dirty && S.cur.id)) return;
  if (!S.cur.deal || !S.cur.kind) return;
  if (isWG(S.cur) && S.cur.deal === 'buy') S.cur.deal = 'rent';
  S.saving = true; S.dirty = false;
  const row = Object.fromEntries(COLS.filter((k) => k in S.cur).map((k) => [k, S.cur[k]]));
  if (row.status === 'rejected') delete row.status;
  const r = S.cur.id ? await sb.from('inserate').update(row).eq('id', S.cur.id).select().single() : await sb.from('inserate').insert(row).select().single();
  S.saving = false;
  if (r.error) { if (/нужен тариф/.test(r.error.message)) { S.cur.status = 'draft'; toast('Черновик сохранён. Чтобы опубликовать, выберите тариф', 4500); location.hash = '#plan'; return; } S.dirty = true; $('saveSt') && ($('saveSt').textContent = 'Не сохранилось'); toast(r.error.message, 4000); return; }
  const wasNew = !S.cur.id; S.cur.id = r.data.id; S.cur.status = r.data.status; S.cur.owner = r.data.owner;
  if (wasNew) history.replaceState(null, '', `#edit/${S.cur.id}/${S.step}`);
  $('saveSt') && ($('saveSt').textContent = 'Черновик сохранён');
  if (S.dirty) saveNow();
}
function rerenderPart(name) { const el = document.querySelector(`[data-part="${name}"]`); if (el) { el.innerHTML = PARTS[name](S.cur); bindInputs(el); } }

// ---------- шаги ----------
const opt = (list, v, empty = '—') => `<option value="">${empty}</option>` + list.map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('');
const chips = (k, list, cur, multi = false, re = '') => `<div class="chips" data-k="${k}" ${multi ? 'data-arr' : ''} ${re ? `data-re="${re}"` : ''}>${list.map(([v, t]) => `<button type="button" class="chip ${(multi ? (cur || []).includes(v) : cur === v || String(cur) === v) ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>`;
const field = (label, k, v, { type = 'number', unit = '', ph = '', req = false, int = false, step = 'any', min = 0, re = '' } = {}) =>
  `<label class="f"><span>${label}${req ? ' <b>*</b>' : ''}</span><span class="${unit ? 'unit' : ''}"><input type="${type}" data-k="${k}" ${int ? 'data-int' : ''} ${re ? `data-re="${re}"` : ''} ${type === 'number' ? `inputmode="decimal" step="${step}" min="${min}"` : ''} value="${esc(v ?? '')}" placeholder="${esc(ph)}">${unit ? `<i>${unit}</i>` : ''}</span></label>`;

const PARTS = {
  warm: (l) => {
    const w = warm(l), dep = num(l.deposit_months) != null && w != null ? num(l.deposit_months) * w : num(l.deposit);
    return `<div class="sum"><span>Warmmiete (всё вместе)</span><b>${w != null ? eur(w, 2) : '—'}</b></div>${dep != null ? `<p class="hint">Kaution ≈ ${eur(dep)}</p>` : ''}`;
  },
  furn: (l) => l.furnished === 'part' || l.furnished === 'full' ? `<div class="stack" style="gap:8px"><span class="hint">Что есть в квартире</span>${chips('furniture', FURNITURE, l.furniture, true)}</div>` : '',
  lease: (l) => l.lease === 'fixed' ? field('Срок до', 'lease_until', l.lease_until, { type: 'date' }) : '',
};

const STEP_HTML = {
  what: (l) => `
    <div class="sec"><h3>Сделка</h3>${chips('deal', [['rent', 'Сдать в аренду'], ['buy', 'Продать']], l.deal)}</div>
    <div class="sec"><h3>Тип объекта</h3><div class="tiles" data-k="kind">${KINDS.map(([v, i, t, de]) => `<button type="button" class="tile ${l.kind === v ? 'on' : ''}" data-v="${v}"><span class="ic">${i}</span><b>${t}</b><small>${de}</small></button>`).join('')}</div></div>
    <p class="hint">Комнату в WG или отдельную комнату — только в аренду. Объявление сохраняется как черновик, пока вы не отправите его на проверку.</p>`,
  address: (l) => `
    <div class="sugg"><label class="f"><span>Улица и номер дома <b>*</b></span><input type="text" id="adr" autocomplete="off" placeholder="Например, Lassallestraße 7" value="${esc([l.street, l.house_no].filter(Boolean).join(' '))}"></label><ul id="adrList" hidden></ul></div>
    <div id="adrConfirm"></div>
    <div class="amap" id="amap"></div>
    <p class="hint">Нажмите на карте на свой дом, если точка стоит не там. Дом подсветится янтарным.</p>
    <div class="grid3">
      ${field('Этаж', 'floor', l.floor, { int: true, ph: '0 = первый', min: -2 })}
      ${field('Этажей в доме', 'floors_total', l.floors_total, { int: true })}
      ${field('Номер квартиры (Top)', 'top', l.top, { type: 'text', ph: 'видим только мы' })}
    </div>
    <label class="row small" style="gap:10px"><input type="checkbox" data-k="show_exact" ${l.show_exact !== false ? 'checked' : ''}><span>Показывать точный адрес. Если выключить — покажем только улицу и круг ~150 м.</span></label>`,
  size: (l) => `
    <div class="grid3">
      ${field('Площадь', 'area', l.area, { unit: 'м²', req: true })}
      ${isWG(l) ? '' : field('Комнат', 'rooms', l.rooms, { req: true, step: '0.5' })}
      ${isWG(l) ? '' : field('Спален', 'bedrooms', l.bedrooms, { int: true })}
      ${field('Ванных', 'bathrooms', l.bathrooms, { int: true })}
      ${field('Туалетов', 'toilets', l.toilets, { int: true })}
    </div>
    <label class="row small" style="gap:10px"><input type="checkbox" data-k="wc_separate" ${l.wc_separate ? 'checked' : ''}><span>Туалет отдельно от ванной</span></label>
    ${isWG(l) ? `<div class="sec"><h3>WG</h3><div class="grid3">
      ${field('Комната', 'wg.room_area', l.wg?.room_area, { unit: 'м²' })}
      ${field('Соседей', 'wg.flatmates', l.wg?.flatmates, { int: true })}
      ${field('Возраст соседей', 'wg.ages', l.wg?.ages, { type: 'text', ph: '22–30' })}</div>
      <div class="stack" style="gap:6px"><span class="hint">Кого ищете</span>${chips('wg.looking', [['any', 'Любой'], ['f', 'Девушку'], ['m', 'Парня'], ['student', 'Студента'], ['worker', 'Работающего']], l.wg?.looking)}</div>
      ${field('Языки в WG', 'wg.languages', l.wg?.languages, { type: 'text', ph: 'Deutsch, English' })}</div>` : ''}
    <div class="sec"><h3>Наружная площадь</h3><div class="grid3">${OUTDOOR.map(([k, t]) => field(t, `outdoor.${k}`, l.outdoor?.[k], { unit: 'м²' })).join('')}</div></div>
    <div class="sec"><h3>Дом и состояние</h3><div class="grid3">
      ${field('Год постройки', 'year_built', l.year_built, { int: true, ph: '1905' })}
      <label class="f"><span>Состояние</span><select data-k="condition">${opt(CONDITION, l.condition)}</select></label>
      <label class="f"><span>Отопление</span><select data-k="heating">${opt(HEATING, l.heating)}</select></label>
      <label class="f"><span>Энергокласс</span><select data-k="energy_class">${opt(ENERGY.map((x) => [x, x]), l.energy_class)}</select></label>
      ${field('HWB', 'hwb', l.hwb, { unit: 'кВт·ч', ph: 'из Energieausweis' })}
      ${field('fGEE', 'fgee', l.fgee, { step: '0.01' })}</div>
      <p class="hint">HWB и fGEE — из энергетического паспорта (Energieausweis). При продаже и сдаче в аренду его обязательно показывают.</p></div>
    <div class="sec"><h3>Площади комнат <span class="hint">(по желанию)</span></h3><div id="roomsBox" class="stack" style="gap:8px"></div><button type="button" class="btn sm" id="roomAdd" style="align-self:flex-start">＋ Комната</button></div>`,
  price: (l) => l.deal === 'buy' ? `
    <div class="grid3">
      ${field('Цена', 'price', l.price, { unit: '€', req: true })}
      ${field('Betriebskosten', 'bk', l.bk, { unit: '€/мес' })}
      ${field('Rücklage', 'reserve', l.reserve, { unit: '€/мес', ph: 'фонд ремонта' })}
      ${field('Провизия маклера', 'commission', l.commission, { unit: '%', ph: S.profile.kind === 'private' ? '0' : '3' })}
    </div>
    ${l.area > 0 && l.price > 0 ? `<div class="sum"><span>Цена за м²</span><b>${eur(l.price / l.area)}</b></div>` : ''}
    ${field('Свободно с', 'available_from', l.available_from, { type: 'date' })}` : `
    <div class="grid3">
      ${field('Чистая аренда (Hauptmietzins)', 'rent_net', l.rent_net, { unit: '€', req: true, re: 'warm' })}
      ${field('Betriebskosten', 'bk', l.bk, { unit: '€', re: 'warm' })}
      ${field('Отопление', 'heating_cost', l.heating_cost, { unit: '€', re: 'warm' })}
      ${field('НДС (USt)', 'vat', l.vat, { unit: '€', re: 'warm' })}
    </div>
    <div data-part="warm">${PARTS.warm(l)}</div>
    <p class="hint">Если знаете только общую сумму — впишите её в «Чистая аренда», остальное оставьте пустым.</p>
    <div class="sec"><h3>Что входит в аренду</h3>${chips('included', INCLUDED, l.included, true)}</div>
    <div class="sec"><h3>Залог и платежи</h3><div class="grid3">
      ${field('Kaution', 'deposit_months', l.deposit_months, { unit: 'мес.', step: '0.5', re: 'warm', ph: '3' })}
      ${field('или суммой', 'deposit', l.deposit, { unit: '€', re: 'warm' })}
      ${field('Провизия', 'commission', l.commission, { unit: '€', ph: S.profile.kind === 'private' ? '0' : '' })}
      ${field('Ablöse (мебель/кухня)', 'abloese', l.abloese, { unit: '€' })}</div>
      ${S.profile.kind === 'agent' ? '<p class="hint">С 1.7.2023 при аренде действует Bestellerprinzip: провизию платит тот, кто заказал маклера (обычно арендодатель).</p>' : ''}</div>
    <div class="sec"><h3>Срок</h3>${chips('lease', [['open', 'Бессрочно'], ['fixed', 'Срочный договор']], l.lease, false, 'lease')}
      <div class="grid3"><div data-part="lease">${PARTS.lease(l)}</div>
      ${field('Свободно с', 'available_from', l.available_from, { type: 'date' })}
      ${field('Минимальный срок', 'min_months', l.min_months, { unit: 'мес.', int: true })}</div>
      <p class="hint">В Австрии срочный договор аренды квартиры по закону (MRG) обычно не короче 3 лет.</p></div>`,
  equip: (l) => `
    <div class="sec"><h3>Мебель</h3>${chips('furnished', [['no', 'Без мебели'], ['part', 'Частично'], ['full', 'Полностью']], l.furnished, false, 'furn')}<div data-part="furn">${PARTS.furn(l)}</div></div>
    <div class="sec"><h3>Правила</h3><div class="grid2">
      <div class="stack" style="gap:6px"><span class="hint">Животные</span>${chips('pets', [['yes', 'Можно'], ['ask', 'По договорённости'], ['no', 'Нельзя']], l.pets)}</div>
      <div class="stack" style="gap:6px"><span class="hint">Косметический ремонт (покраска)</span>${chips('painting', [['yes', 'Можно'], ['ask', 'По договорённости'], ['no', 'Нельзя']], l.painting)}</div>
      <div class="stack" style="gap:6px"><span class="hint">Курение</span>${chips('smoking', [['true', 'Можно'], ['false', 'Нельзя']], l.smoking == null ? null : String(l.smoking))}</div></div></div>
    <div class="sec"><h3>В доме и квартире</h3>${chips('features', FEATURES, l.features, true)}</div>`,
  near: () => `<p class="mute">Мы нашли, что рядом с домом, по открытым данным города Вены и OpenStreetMap. Снимите галочки с лишнего.</p><div id="nearBox"><div class="loading" style="padding:40px 0"><span>Ищу, что рядом…</span></div></div>`,
  photos: (l) => `
    <div class="drop" id="drop"><b>Перетащите фото сюда</b> или нажмите, чтобы выбрать<br><span class="small">до ${MAX_PHOTOS} фото · JPG, PNG, WebP, HEIC с iPhone — сожмём сами · первое фото = обложка</span></div>
    <input type="file" id="phIn" accept="image/*" multiple hidden>
    <div class="ph" id="phGrid"></div>
    <p class="hint">Перетаскивайте фото, чтобы поменять порядок. Геометки и данные камеры удаляем.</p>
    <div class="sec"><h3>План квартиры</h3>
      <div class="row"><button type="button" class="btn sm" id="plBtn">＋ Добавить план</button><span class="hint">до ${MAX_PLANS} файлов · JPG, PNG или PDF</span></div>
      <input type="file" id="plIn" accept="image/*,application/pdf" multiple hidden><div class="ph" id="plGrid"></div></div>`,
  text: (l) => `
    <div class="gen"><h3>✨ Помощник текста</h3><p class="hint">Составим заголовок и описание из того, что вы уже заполнили: площадь, этаж, оснащение, что рядом, цена. Потом можно поправить своими словами.</p>
      <div class="row"><span class="hint">Язык объявления:</span><div class="chips" id="gLang">${[['de', 'Deutsch'], ['en', 'English'], ['ru', 'Русский']].map(([v, t]) => `<button type="button" class="chip ${S.lang === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div></div>
      <div class="row"><button type="button" class="btn sm" id="gTitle">Предложить заголовок</button><button type="button" class="btn sm" id="gDesc">Составить описание</button></div>
      <div id="gOut"></div></div>
    <label class="f"><span>Заголовок <b>*</b></span><input type="text" data-k="title" maxlength="90" value="${esc(l.title)}" placeholder="${esc(suggestTitle(l))}"></label>
    <label class="f"><span>Описание <b>*</b> <span class="hint">(не меньше 80 знаков)</span></span><textarea data-k="description" maxlength="6000" placeholder="Расскажите о квартире, доме и районе: свет, вид, тишина, соседи, что недавно обновили, когда можно посмотреть.">${esc(l.description)}</textarea></label>
    <label class="row small" style="gap:10px"><input type="checkbox" data-k="show_phone" ${l.show_phone ? 'checked' : ''}><span>Показывать мой телефон в объявлении${S.profile.phone ? '' : ' (сначала укажите его в профиле)'}</span></label>
    <div class="sec"><h3>Так объявление увидят на карте</h3><div id="pv"></div></div>
    <div class="note">Перед публикацией мы проверим объявление — обычно в течение суток. Никогда не просите предоплату до просмотра и подписания договора: такие объявления удаляются.</div>
    <div id="missing"></div>
    <button class="btn pri" id="submit">${S.cur.status === 'live' ? 'Сохранить изменения' : 'Отправить на проверку'}</button>`,
};

const STEP_INIT = {
  address: initAddress,
  size: (l) => {
    const box = $('roomsBox');
    const draw = () => {
      box.innerHTML = (l.rooms_detail || []).map((r, n) => `<div class="row" style="flex-wrap:nowrap"><input type="text" data-r="${n}" data-f="name" value="${esc(r.name)}" placeholder="Гостиная"><span class="unit" style="flex:0 0 130px"><input type="number" inputmode="decimal" data-r="${n}" data-f="m2" value="${esc(r.m2 ?? '')}"><i>м²</i></span><button type="button" class="btn sm ghost" data-del="${n}">✕</button></div>`).join('');
      box.querySelectorAll('input').forEach((el) => el.oninput = () => { l.rooms_detail[+el.dataset.r][el.dataset.f] = el.dataset.f === 'm2' ? num(el.value) : el.value; touch(); });
      box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { l.rooms_detail.splice(+b.dataset.del, 1); draw(); touch(); });
    };
    $('roomAdd').onclick = () => { l.rooms_detail = [...(l.rooms_detail || []), { name: '', m2: null }]; draw(); touch(); };
    draw();
  },
  near: initNear,
  photos: initPhotos,
  text: (l) => {
    const pv = () => { $('pv').innerHTML = previewCard(S.cur); };
    pv(); $('stepBox').addEventListener('input', pv);
    const setField = (k, v) => { const el = $('stepBox').querySelector(`[data-k="${k}"]`); el.value = v; l[k] = v; touch(); pv(); };
    $('gLang').querySelectorAll('.chip').forEach((b) => b.onclick = () => { S.lang = b.dataset.v; $('gLang').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); $('gOut').innerHTML = ''; });
    $('gTitle').onclick = () => {
      collect(); const vs = GZGEN.titles(l, S.lang);
      $('gOut').innerHTML = `<div class="tvar"><span class="hint">Нажмите на вариант, чтобы взять его:</span>${vs.map((v, n) => `<button type="button" data-n="${n}">${esc(v)}</button>`).join('')}</div>`;
      $('gOut').querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { setField('title', vs[+b.dataset.n]); $('gOut').innerHTML = ''; toast('Заголовок вставлен'); });
    };
    $('gDesc').onclick = () => {
      collect(); const d = GZGEN.description(l, S.lang), mine = (l.description || '').trim();
      if (!mine) { setField('description', d); toast('Описание составлено — проверьте и допишите своё'); return; }
      $('gOut').innerHTML = `<div class="stack" style="gap:8px"><span class="hint">У вас уже есть текст. Что сделать с предложенным?</span><div class="dprev">${esc(d)}</div><div class="row"><button type="button" class="btn sm pri" id="gRep">Заменить мой текст</button><button type="button" class="btn sm" id="gAdd">Добавить после моего</button><button type="button" class="btn sm ghost" id="gNo">Не нужно</button></div></div>`;
      $('gRep').onclick = () => { setField('description', d); $('gOut').innerHTML = ''; };
      $('gAdd').onclick = () => { setField('description', (mine + '\n\n' + d).slice(0, 6000)); $('gOut').innerHTML = ''; };
      $('gNo').onclick = () => { $('gOut').innerHTML = ''; };
    };
    const miss = STEPS.map((s, n) => !stepDone(n, l) && n < 7 ? `<a href="#edit/${l.id}/${n}">${s[1]}</a>` : '').filter(Boolean);
    $('missing').innerHTML = miss.length ? `<div class="warn">Чтобы отправить, заполните: ${miss.join(', ')}</div>` : '';
    $('submit').onclick = submit;
  },
};

function suggestTitle(l) {
  const k = KIND[l.kind] || 'Объект', a = l.area ? ` ${fmt(l.area)} м²` : '', r = !isWG(l) && l.rooms ? `, ${fmt(l.rooms, 1)} комн.` : '';
  const near = (l.nearby || []).find((x) => x.cat === 'transit' && x.type === 'U-Bahn');
  return `${k}${a}${r}${l.district ? ` в ${l.district}-м районе` : ''}${near ? ` · ${near.min} мин до U ${near.name}` : ''}`.slice(0, 90);
}
async function submit() {
  collect(); for (let n = 0; n < STEPS.length; n++) if (!stepDone(n, S.cur)) { toast(`Не заполнен шаг «${STEPS[n][1]}»`); return; }
  if (!S.cur.title) S.cur.title = suggestTitle(S.cur);
  if (S.cur.status !== 'live' && !S.admin && !planActive()) { collect(); await saveNow(); toast('Черновик сохранён. Чтобы опубликовать, выберите тариф', 4500); location.hash = '#plan'; return; }
  S.dirty = true; if (S.cur.status !== 'live') S.cur.status = 'review';
  await saveNow();
  if (S.dirty) return;
  toast(S.cur.status === 'review' ? 'Отправлено на проверку' : 'Сохранено', 3200); location.hash = '#my';
}

// ---------- шаг 2: адрес, карта, дом ----------
function initAddress(l) {
  const m = S.map = new mapboxgl.Map({ container: 'amap', accessToken: CFG.MAPBOX_TOKEN, style: 'mapbox://styles/mapbox/standard',
    center: l.lng != null ? [l.lng, l.lat] : [16.3738, 48.2082], zoom: l.lng != null ? 17.2 : 11.5, pitch: l.lng != null ? 58 : 0, bearing: l.lng != null ? -18 : 0,
    maxBounds: [[15.9, 47.95], [16.9, 48.45]], cooperativeGestures: innerWidth < 860,
    config: { basemap: { ...TH, colorBuildingSelect: '#ffb300', colorBuildingHighlight: '#ffcf66' } } });
  m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');
  const el = document.createElement('div'); el.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#ffb300;border:3px solid #111;box-shadow:0 0 0 6px rgba(255,179,0,.25)';
  const mk = new mapboxgl.Marker({ element: el });
  let sel = null;
  const pick = () => {
    if (l.lng == null) return;
    mk.setLngLat([l.lng, l.lat]).addTo(m);
    if (sel) { try { m.setFeatureState(sel, { select: false }); } catch (e) {} sel = null; }
    try { const fs = m.queryRenderedFeatures(m.project([l.lng, l.lat]), { target: { featuresetId: 'buildings', importId: 'basemap' } }); if (fs.length) { sel = fs[0]; m.setFeatureState(sel, { select: true }); } } catch (e) {}
    confirmBox();
  };
  const confirmBox = () => { $('adrConfirm').innerHTML = l.lng == null ? '' : `<div class="confirm ${l.house_ok ? 'ok' : ''}"><span style="font-size:22px">${l.house_ok ? '✅' : '🏠'}</span><div style="flex:1"><b>${esc(addr(l))}</b><div class="hint">${l.district ? l.district + '. Bezirk · ' : ''}${l.house_ok ? 'Дом подтверждён' : 'Это ваш дом? Он подсвечен на карте.'}</div></div>${l.house_ok ? '' : '<button class="btn sm pri" id="hOk">Да, это мой дом</button>'}</div>`; const b = $('hOk'); if (b) b.onclick = () => { l.house_ok = true; confirmBox(); touch(); }; };
  m.on('style.load', () => { if (l.lng != null) m.once('idle', pick); });
  const setFrom = (f) => {
    const c = f.properties.context || {}, a = c.address || {};
    l.street = a.street_name || c.street?.name || f.properties.name; l.house_no = a.address_number || null;
    l.zip = c.postcode?.name || null; l.district = l.zip && /^1\d\d0$/.test(l.zip) ? +l.zip.slice(1, 3) : null;
    [l.lng, l.lat] = f.geometry.coordinates; l.house_ok = false; l.nearby = []; touch();
  };
  const fly = () => { m.flyTo({ center: [l.lng, l.lat], zoom: 17.4, pitch: 58, bearing: -18, duration: 1800 }); m.once('idle', pick); };
  const inp = $('adr'), list = $('adrList');
  inp.oninput = () => {
    clearTimeout(inp.t); const q = inp.value.trim(); if (q.length < 3) { list.hidden = true; return; }
    inp.t = setTimeout(async () => {
      const u = `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(q + ', Wien')}&autocomplete=true&types=address&proximity=16.3738,48.2082&bbox=16.18,48.11,16.58,48.33&language=de&limit=6&access_token=${CFG.MAPBOX_TOKEN}`;
      const j = await fetch(u).then((r) => r.json()).catch(() => ({ features: [] }));
      const fs = (j.features || []).filter((f) => f.properties.context?.address?.address_number);
      list.innerHTML = fs.length ? fs.map((f, n) => `<li><button type="button" data-n="${n}">${esc(f.properties.full_address || f.properties.name)}</button></li>`).join('') : '<li class="hint" style="padding:10px">Не нашли. Укажите улицу и номер дома в Вене.</li>';
      list.hidden = false;
      list.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { setFrom(fs[+b.dataset.n]); inp.value = [l.street, l.house_no].join(' '); list.hidden = true; fly(); });
    }, 280);
  };
  inp.onblur = () => setTimeout(() => (list.hidden = true), 200);
  m.on('click', async (e) => {
    l.lng = +e.lngLat.lng.toFixed(6); l.lat = +e.lngLat.lat.toFixed(6); l.house_ok = false; l.nearby = [];
    const j = await fetch(`https://api.mapbox.com/search/geocode/v6/reverse?longitude=${l.lng}&latitude=${l.lat}&types=address&language=de&access_token=${CFG.MAPBOX_TOKEN}`).then((r) => r.json()).catch(() => null);
    const f = j?.features?.[0];
    if (f) { const c = f.properties.context || {}; l.street = c.address?.street_name || l.street; l.house_no = c.address?.address_number || l.house_no; l.zip = c.postcode?.name || l.zip; l.district = l.zip && /^1\d\d0$/.test(l.zip) ? +l.zip.slice(1, 3) : l.district; inp.value = [l.street, l.house_no].filter(Boolean).join(' '); }
    touch(); pick();
  });
  confirmBox();
}

// ---------- шаг 6: рядом ----------
async function initNear(l) {
  const box = $('nearBox');
  if (l.lng == null) { box.innerHTML = `<div class="warn">Сначала укажите адрес на шаге 2.</div>`; return; }
  if (!l.near_all || l.near_at !== `${l.lng},${l.lat}`) {
    const r = await sb.rpc('inserat_nearby', { p_lng: l.lng, p_lat: l.lat });
    if (r.error) { box.innerHTML = `<div class="warn">Не удалось найти: ${esc(r.error.message)}</div>`; return; }
    l.near_all = r.data || []; l.near_at = `${l.lng},${l.lat}`;
    if (!(l.nearby || []).length) { l.nearby = l.near_all; touch(); }
  }
  const K = GZNEAR.key, on = new Set((l.nearby || []).map(K));
  box.innerHTML = GZNEAR.html(l.near_all, { pick: on }) + `<p class="hint" style="margin-top:10px">Нажмите на остановку — покажем линии и направления. Расстояние — по прямой, минуты — пешком (≈80 м в минуту). Источники: Stadt Wien – data.wien.gv.at, Wiener Linien Open Data, © OpenStreetMap contributors.</p>`;
  GZNEAR.bind(box);
  box.querySelectorAll('input[data-id]').forEach((el) => el.onchange = () => {
    const ids = new Set([...box.querySelectorAll('input[data-id]:checked')].map((x) => x.dataset.id));
    l.nearby = l.near_all.filter((x) => ids.has(K(x))); touch();
  });
}

// ---------- шаг 7: фото ----------
async function shrink(file, max = 2000) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  let b = await new Promise((r) => cv.toBlob(r, 'image/webp', 0.85));
  if (!b || b.type !== 'image/webp') b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.86));
  return { blob: b, w, h, ext: b.type === 'image/webp' ? 'webp' : 'jpg' };
}
function initPhotos(l) {
  if (!l.id) { S.dirty = true; saveNow(); }
  const drawPh = () => {
    $('phGrid').innerHTML = (l.photos || []).map((p, n) => `<figure draggable="true" data-n="${n}" class="${n === 0 ? 'cover' : ''}"><img src="${esc(FILES + p.p)}" alt="" loading="lazy">${n === 0 ? '<span class="tag">Обложка</span>' : ''}<div class="ops">${n ? `<button type="button" data-mv="${n}" title="Сделать обложкой">★</button>` : ''}<button type="button" data-rm="${n}" title="Удалить">✕</button></div></figure>`).join('') + (up.n ? `<figure class="up">Загружаю ${up.n}…</figure>` : '');
    $('phGrid').querySelectorAll('[data-rm]').forEach((b) => b.onclick = async () => { const [p] = l.photos.splice(+b.dataset.rm, 1); drawPh(); touch(); await sb.storage.from('inserate').remove([p.p]); });
    $('phGrid').querySelectorAll('[data-mv]').forEach((b) => b.onclick = () => { const [p] = l.photos.splice(+b.dataset.mv, 1); l.photos.unshift(p); drawPh(); touch(); });
    let from = null;
    $('phGrid').querySelectorAll('figure[draggable]').forEach((f) => {
      f.ondragstart = () => { from = +f.dataset.n; }; f.ondragover = (e) => e.preventDefault();
      f.ondrop = (e) => { e.preventDefault(); const to = +f.dataset.n; if (from == null || from === to) return; const [p] = l.photos.splice(from, 1); l.photos.splice(to, 0, p); from = null; drawPh(); touch(); };
    });
  };
  const drawPl = () => {
    $('plGrid').innerHTML = (l.plans || []).map((p, n) => `<figure class="${p.pdf ? 'pdf' : ''}">${p.pdf ? 'PDF' : `<img src="${esc(FILES + p.p)}" alt="">`}<div class="ops"><a class="btn sm" style="padding:4px 8px" href="${esc(FILES + p.p)}" target="_blank" rel="noopener">↗</a><button type="button" data-rm="${n}">✕</button></div></figure>`).join('');
    $('plGrid').querySelectorAll('[data-rm]').forEach((b) => b.onclick = async () => { const [p] = l.plans.splice(+b.dataset.rm, 1); drawPl(); touch(); await sb.storage.from('inserate').remove([p.p]); });
  };
  const up = { n: 0 };
  const waitId = async () => { for (let k = 0; k < 40 && !l.id; k++) { if (!S.saving) { S.dirty = true; await saveNow(); } await new Promise((r) => setTimeout(r, 150)); } return l.id; };
  const add = async (files, plan = false) => {
    if (!(await waitId())) return toast('Сначала заполните шаг 1');
    const list = [...files].filter((f) => plan ? /^image\/|pdf$/.test(f.type) : /^image\//.test(f.type) || /\.hei[cf]$/i.test(f.name));
    const room = plan ? MAX_PLANS - (l.plans || []).length : MAX_PHOTOS - (l.photos || []).length;
    if (list.length > room) toast(`Можно добавить ещё ${Math.max(room, 0)}`);
    for (const f of list.slice(0, Math.max(room, 0))) {
      up.n++; plan || drawPh();
      try {
        let blob = f, ext = 'pdf', w = null, h = null;
        if (f.type !== 'application/pdf') ({ blob, w, h, ext } = await shrink(f, plan ? 2600 : 2000));
        const path = `${S.user.id}/${l.id}/${plan ? 'plan-' : ''}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
        const r = await sb.storage.from('inserate').upload(path, blob, { contentType: blob.type || 'application/pdf', cacheControl: '31536000' });
        if (r.error) throw r.error;
        (plan ? (l.plans = l.plans || []) : (l.photos = l.photos || [])).push(plan ? { p: path, pdf: ext === 'pdf' } : { p: path, w, h });
        touch();
      } catch (e) { toast(`${f.name}: ${e.message || 'не удалось загрузить'}`, 4000); }
      up.n--; plan ? drawPl() : drawPh();
    }
  };
  const drop = $('drop'), inp = $('phIn');
  drop.onclick = () => inp.click(); inp.onchange = () => { const fs = [...inp.files]; inp.value = ''; add(fs); };
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files]); };
  $('plBtn').onclick = () => $('plIn').click(); $('plIn').onchange = () => { const fs = [...$('plIn').files]; $('plIn').value = ''; add(fs, true); };
  drawPh(); drawPl();
}

// ---------- карточка и просмотр ----------
function previewCard(l) {
  const c = cover(l), f = factsLine(l);
  return `<div class="pv"><div class="img">${c ? `<img src="${esc(c)}" alt="">` : ''}</div><div class="b">
    <div class="row" style="justify-content:space-between"><span class="badge">Grätzl</span><span class="hint">${l.deal === 'buy' ? 'Продажа' : 'Аренда'} · ${esc(KIND[l.kind] || '')}</span></div>
    <div class="price">${headline(l)}</div><b>${esc(l.title || suggestTitle(l))}</b>
    <div class="facts small">${f.map((x) => `<span>${esc(x)}</span>`).join('')}</div><span class="hint">${esc(addr(l, l.show_exact !== false))}</span></div></div>`;
}
async function viewListing(id) {
  app.innerHTML = '<div class="loading"><span>Загружаю объявление…</span></div>';
  const [r, o] = await Promise.all([sb.from('inserate').select('*').eq('id', id).maybeSingle(), sb.rpc('inserat_owner_info', { p_id: id })]);
  const l = r.data; if (!l) { app.innerHTML = '<div class="card empty"><h2>Объявление не найдено</h2><p>Возможно, его сняли с публикации.</p></div>'; return; }
  if (l.status === 'live') sb.rpc('inserat_view', { p_id: id });
  const own = o.data || {}, rent = l.deal !== 'buy', w = warm(l);
  const kv = [['Площадь', l.area && `${fmt(l.area, 1)} м²`], ['Комнат', l.rooms && fmt(l.rooms, 1)], ['Этаж', l.floor != null && `${l.floor}${l.floors_total ? ' из ' + l.floors_total : ''}`], ['Год постройки', l.year_built], ['Состояние', CONDITION.find((x) => x[0] === l.condition)?.[1]], ['Отопление', HEATING.find((x) => x[0] === l.heating)?.[1]], ['Энергокласс', l.energy_class && `${l.energy_class}${l.hwb ? ` · HWB ${fmt(l.hwb)}` : ''}`], ['Свободно с', l.available_from && new Date(l.available_from).toLocaleDateString('de-AT')], ...OUTDOOR.filter(([k]) => l.outdoor?.[k]).map(([k, t]) => [t, `${fmt(l.outdoor[k], 1)} м²`])].filter((x) => x[1]);
  const lab = (list, v) => list.find((x) => x[0] === v)?.[1];
  const yn = { yes: 'можно', no: 'нельзя', ask: 'по договорённости' };
  app.innerHTML = `<div class="stack" style="gap:20px">
    ${l.reserved && l.status === 'live' ? `<div class="note">⏳ <b>${esc(PLAB[l.pause_reason] || 'Зарезервирована')}</b> — квартира пока не свободна, но можно написать автору и встать в очередь.</div>` : ''}
    ${l.status !== 'live' ? `<div class="note">Предпросмотр · статус: <b>${STATUS[l.status]}</b>. Другие люди увидят объявление после проверки.</div>` : ''}
    <div class="gal">${(l.photos || []).map((p) => `<img src="${esc(FILES + p.p)}" alt="" loading="lazy">`).join('') || '<div class="card empty" style="flex:1">Нет фото</div>'}</div>
    <div class="grid2" style="grid-template-columns:minmax(0,2fr) minmax(260px,1fr);align-items:start">
      <div class="stack">
        <div class="stack" style="gap:6px"><span class="hint">${rent ? 'Аренда' : 'Продажа'} · ${esc(KIND[l.kind] || '')} · ${esc(addr(l, l.show_exact !== false))}</span><h1 class="dh1">${esc(l.title)}</h1><div class="price" style="font-size:26px">${headline(l)}</div></div>
        <div class="kv">${kv.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
        <div class="card stack"><h3>Описание</h3><p style="white-space:pre-wrap">${esc(l.description)}</p></div>
        ${rent ? `<div class="card stack"><h3>Стоимость</h3><table class="tbl">
          ${l.rent_net != null ? `<tr><td>Чистая аренда</td><td>${eur(l.rent_net, 2)}</td></tr>` : ''}${l.bk != null ? `<tr><td>Betriebskosten</td><td>${eur(l.bk, 2)}</td></tr>` : ''}${l.heating_cost != null ? `<tr><td>Отопление</td><td>${eur(l.heating_cost, 2)}</td></tr>` : ''}${l.vat != null ? `<tr><td>НДС</td><td>${eur(l.vat, 2)}</td></tr>` : ''}
          <tr class="tot"><td>Всего в месяц</td><td>${eur(w, 2)}</td></tr></table>
          <p class="small mute">${[(l.included || []).length && 'Входит: ' + l.included.map((x) => lab(INCLUDED, x)).join(', '), (l.deposit_months || l.deposit) && `Kaution: ${l.deposit_months ? fmt(l.deposit_months, 1) + ' мес.' : eur(l.deposit)}`, `Провизия: ${l.commission ? eur(l.commission) : 'нет'}`, l.abloese && `Ablöse: ${eur(l.abloese)}`, l.lease === 'fixed' ? `Срочный договор${l.lease_until ? ' до ' + new Date(l.lease_until).toLocaleDateString('de-AT') : ''}` : l.lease === 'open' ? 'Бессрочно' : ''].filter(Boolean).join(' · ')}</p></div>`
        : `<div class="card stack"><h3>Стоимость</h3><table class="tbl"><tr><td>Цена</td><td>${eur(l.price)}</td></tr>${l.area ? `<tr><td>За м²</td><td>${eur(l.price / l.area)}</td></tr>` : ''}${l.bk ? `<tr><td>Betriebskosten / мес</td><td>${eur(l.bk, 2)}</td></tr>` : ''}${l.reserve ? `<tr><td>Rücklage / мес</td><td>${eur(l.reserve, 2)}</td></tr>` : ''}<tr><td>Провизия</td><td>${l.commission ? fmt(l.commission, 1) + ' %' : 'нет'}</td></tr></table></div>`}
        <div class="card stack"><h3>Оснащение и правила</h3>
          <p class="small">Мебель: <b>${{ no: 'без мебели', part: 'частично', full: 'полностью' }[l.furnished] || '—'}</b>${(l.furniture || []).length ? ' — ' + l.furniture.map((x) => lab(FURNITURE, x)).join(', ') : ''}</p>
          <p class="small">Животные: <b>${yn[l.pets] || '—'}</b> · Покраска: <b>${yn[l.painting] || '—'}</b> · Курение: <b>${l.smoking == null ? '—' : l.smoking ? 'можно' : 'нельзя'}</b></p>
          ${(l.features || []).length ? `<div class="chips">${l.features.map((x) => `<span class="chip">${esc(lab(FEATURES, x))}</span>`).join('')}</div>` : ''}</div>
        <div class="card stack"><h3>Что рядом</h3>
          <div class="mwrap"><div class="amap" id="dmap" style="height:440px"></div><div class="mbar" id="nbF"></div><a class="m3d" href="../#gz=${l.id}" title="Открыть на 3D-карте Grätzl: шум, зелень, дорога на работу">3D-карта ↗</a></div>
          <div id="nearList">${GZNEAR.html(l.nearby || [])}</div><p class="hint">Stadt Wien – data.wien.gv.at · Wiener Linien Open Data · © OpenStreetMap contributors · © Mapbox</p></div>
        ${(l.plans || []).length ? `<div class="card stack"><h3>План</h3><div class="ph">${l.plans.map((p) => `<a href="${esc(FILES + p.p)}" target="_blank" rel="noopener"><figure class="${p.pdf ? 'pdf' : ''}">${p.pdf ? 'PDF' : `<img src="${esc(FILES + p.p)}" alt="План">`}</figure></a>`).join('')}</div></div>` : ''}
      </div>
      <aside class="stack" style="position:sticky;top:80px">
        <div class="card stack"><div class="stack" style="gap:2px"><b>${esc(own.name || '—')}</b><span class="hint">${{ private: 'Частное лицо', agent: 'Маклер', developer: 'Застройщик' }[own.kind] || ''}${own.company ? ' · ' + esc(own.company) : ''}</span></div>
          ${own.verified === 'checked' ? '<span class="badge">✓ Проверен Grätzl</span>' : ''}${own.phone ? `<a class="btn" href="tel:${esc(own.phone)}">📞 ${esc(own.phone)}</a>` : ''}
          ${S.user ? (S.user.id === l.owner ? '<p class="hint">Это ваше объявление — кнопка «Написать» видна другим людям. Их сообщения приходят вам сюда:</p><a class="btn" href="#msg">💬 Мои сообщения</a>' : `<label class="f"><span>Сообщение ${esc(own.kind === 'agent' ? 'маклеру' : own.kind === 'developer' ? 'застройщику' : 'автору')}</span><textarea id="cMsg" style="min-height:110px">Здравствуйте! Объявление ещё актуально? Когда можно посмотреть?</textarea></label><button class="btn pri" id="cGo">Написать в Grätzl</button><p class="hint">Переписка — в разделе «Сообщения». Ваша почта не видна автору.</p>`) : `<a class="btn pri" href="#login" id="cLogin">Войти, чтобы написать</a>`}
        </div>
        <div class="warn">Никогда не платите до просмотра и подписания договора. Не отправляйте документы незнакомым.</div>
        <button class="lnk small" id="rep" style="align-self:flex-start">⚑ Пожаловаться на объявление</button><div id="repBox"></div>
      </aside>
    </div></div>`;
  GZNEAR.bind($('nearList'));
  if (l.lng != null) {
    const m = S.dmap = new mapboxgl.Map({ container: 'dmap', accessToken: CFG.MAPBOX_TOKEN, style: 'mapbox://styles/mapbox/standard', center: [l.lng, l.lat], zoom: l.show_exact !== false ? 17.3 : 15, pitch: 0, bearing: 0, maxPitch: 0, dragRotate: false, cooperativeGestures: true, config: { basemap: { ...TH, colorBuildingSelect: '#ffb300' } } });
    m.on('load', async () => {
      // свежие точки с координатами и линиями; показываем только то, что автор оставил в объявлении
      let list = l.nearby || [];
      const fr = await sb.rpc('inserat_nearby', { p_lng: l.lng, p_lat: l.lat });
      if (S.dmap !== m) return; // страницу успели перерисовать — эта карта уже не на экране
      if (!fr.error && fr.data?.length) { const keep = new Set(list.map(GZNEAR.key)); const f = fr.data.filter((x) => keep.has(GZNEAR.key(x))); if (f.length) list = f; }
      $('nearList').innerHTML = GZNEAR.html(list);
      const hl = GZNEAR.map(m, list, [l.lng, l.lat], $('nbF'), '../', l.show_exact !== false);
      GZNEAR.bind($('nearList'), hl);
      if (l.show_exact !== false) { m.once('idle', () => { try { const fs = m.queryRenderedFeatures(m.project([l.lng, l.lat]), { target: { featuresetId: 'buildings', importId: 'basemap' } }); if (fs[0]) m.setFeatureState(fs[0], { select: true }); } catch (e) {} }); }
      else { const c = []; for (let a = 0; a <= 64; a++) { const t = a / 64 * 2 * Math.PI; c.push([l.lng + 150 / 73000 * Math.cos(t), l.lat + 150 / 111000 * Math.sin(t)]); } m.addSource('c', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [c] } } }); m.addLayer({ id: 'c', type: 'fill', source: 'c', slot: 'top', paint: { 'fill-color': '#ffb300', 'fill-opacity': .18, 'fill-emissive-strength': 1 } }); }
    });
  }
  if ($('cLogin')) $('cLogin').onclick = () => { try { sessionStorage.setItem('ins_ret', '#view/' + id); } catch (e) {} };
  if ($('cGo')) $('cGo').onclick = async () => {
    const body = $('cMsg').value.trim(); if (body.length < 2) return toast('Напишите сообщение');
    $('cGo').disabled = true;
    const th = await sb.rpc('inserat_start_thread', { p_inserat: id });
    if (th.error) { $('cGo').disabled = false; return toast(th.error.message, 4000); }
    const m = await sb.from('inserat_messages').insert({ thread_id: th.data, body });
    if (m.error) { $('cGo').disabled = false; return toast(m.error.message, 4000); }
    location.hash = '#msg/' + th.data;
  };
  $('rep').onclick = () => {
    $('repBox').innerHTML = `<div class="card stack"><select id="rR">${opt(REPORT, null, 'Причина')}</select><textarea id="rN" style="min-height:80px" placeholder="Что не так?"></textarea><button class="btn sm" id="rGo">Отправить жалобу</button></div>`;
    $('rGo').onclick = async () => { const reason = $('rR').value; if (!reason) return toast('Выберите причину'); const r3 = await sb.from('inserat_reports').insert({ inserat_id: id, reason, note: $('rN').value.trim() || null }); if (r3.error) return toast(r3.error.message); $('repBox').innerHTML = '<p class="hint">Спасибо, мы проверим.</p>'; };
  };
}

// ---------- проверка (админ) ----------
async function admin() {
  app.innerHTML = '<div class="loading"><span>Загружаю очередь…</span></div>';
  const [q, rp, pr, pq] = await Promise.all([
    sb.from('inserate').select('*').eq('status', 'review').order('submitted_at'),
    sb.from('inserat_reports').select('*, inserate(title,status)').is('handled_at', null).order('created_at'),
    sb.from('inserat_profiles').select('*').neq('verified', 'checked').neq('kind', 'private'),
    sb.from('inserat_plan_requests').select('*').is('handled_at', null).order('created_at'),
  ]);
  const Q = q.data || [], RP = rp.data || [], PR = pr.data || [], PRQ = pq.data || [];
  const PP = PRQ.length ? Object.fromEntries(((await sb.from('inserat_profiles').select('*').in('user_id', PRQ.map((x) => x.user_id))).data || []).map((p) => [p.user_id, p])) : {};
  app.innerHTML = `<div class="stack"><h1>Проверка</h1>
    <h2>На проверке (${Q.length})</h2>
    ${Q.map((l) => `<div class="card lc"><div class="cov ${cover(l) ? '' : 'empty'}">${cover(l) ? `<img src="${esc(cover(l))}" alt="">` : 'нет фото'}</div><div class="stack" style="gap:8px">
      <h3 style="font-size:17px">${esc(l.title)}</h3><div class="price">${headline(l)}</div><div class="facts">${factsLine(l).map((x) => `<span>${esc(x)}</span>`).join('')}</div><p class="hint">${esc(addr(l))} · фото: ${(l.photos || []).length}</p>
      <div class="row"><a class="btn sm" href="#view/${l.id}">Открыть</a><button class="btn sm pri" data-ok="${l.id}">Одобрить</button><input type="text" placeholder="Причина отказа" data-why="${l.id}" style="flex:1;min-width:180px"><button class="btn sm danger" data-no="${l.id}">Отклонить</button></div></div></div>`).join('') || '<p class="mute">Очередь пуста.</p>'}
    <h2>Жалобы (${RP.length})</h2>
    ${RP.map((r) => `<div class="card row" style="justify-content:space-between"><div><b>${esc(REPORT.find((x) => x[0] === r.reason)?.[1])}</b> · <a href="#view/${r.inserat_id}">${esc(r.inserate?.title || 'объявление')}</a><p class="hint">${esc(r.note || '')}</p></div><div class="row"><button class="btn sm" data-rh="${r.id}" data-d="ok">Всё в порядке</button><button class="btn sm danger" data-rh="${r.id}" data-d="removed" data-l="${r.inserat_id}">Снять объявление</button></div></div>`).join('') || '<p class="mute">Жалоб нет.</p>'}
    <h2>Заявки на тариф (${PRQ.length})</h2>
    ${PRQ.map((r) => { const p = PP[r.user_id] || {}; return `<div class="card row" style="justify-content:space-between"><div><b>${esc(p.display_name || '—')}</b> · ${PLAB2[r.plan]}${p.company ? ' · ' + esc(p.company) : ''}<p class="hint">${new Date(r.created_at).toLocaleString('de-AT')} · сейчас: ${esc(planLine(p))}${r.note ? ' · «' + esc(r.note) + '»' : ''}</p></div><div class="row"><button class="btn sm pri" data-pg="${r.id}" data-d="30">Включить на 30 дней</button><button class="btn sm" data-pg="${r.id}" data-d="365">на год</button><button class="btn sm ghost" data-pg="${r.id}" data-d="0">Отклонить</button></div></div>`; }).join('') || '<p class="mute">Заявок нет.</p>'}
    <h2>Маклеры и застройщики без проверки (${PR.length})</h2>
    ${PR.map((p) => `<div class="card row" style="justify-content:space-between"><div><b>${esc(p.display_name)}</b> · ${p.kind === 'agent' ? 'маклер' : 'застройщик'}${p.company ? ' · ' + esc(p.company) : ''}<p class="hint">GISA: ${esc(p.gisa || '—')}</p></div><button class="btn sm pri" data-ver="${p.user_id}">Проверен</button></div>`).join('') || '<p class="mute">Все проверены.</p>'}
  </div>`;
  const done = (r) => { if (r.error) toast(r.error.message, 4000); else { toast('Готово'); admin(); } };
  app.querySelectorAll('[data-ok]').forEach((b) => b.onclick = async () => done(await sb.from('inserate').update({ status: 'live', reject_reason: null }).eq('id', b.dataset.ok)));
  app.querySelectorAll('[data-no]').forEach((b) => b.onclick = async () => { const why = app.querySelector(`[data-why="${b.dataset.no}"]`).value.trim(); if (!why) return toast('Напишите причину — её увидит автор'); done(await sb.from('inserate').update({ status: 'rejected', reject_reason: why }).eq('id', b.dataset.no)); });
  app.querySelectorAll('[data-rh]').forEach((b) => b.onclick = async () => { if (b.dataset.l) await sb.from('inserate').update({ status: 'paused', reject_reason: 'Снято после жалобы' }).eq('id', b.dataset.l); done(await sb.from('inserat_reports').update({ handled_at: new Date().toISOString(), decision: b.dataset.d }).eq('id', b.dataset.rh)); });
  app.querySelectorAll('[data-ver]').forEach((b) => b.onclick = async () => done(await sb.from('inserat_profiles').update({ verified: 'checked' }).eq('user_id', b.dataset.ver)));
  app.querySelectorAll('[data-pg]').forEach((b) => b.onclick = async () => {
    const r = PRQ.find((x) => x.id === b.dataset.pg), p = PP[r.user_id] || {}, d = +b.dataset.d;
    if (d) {
      const from = planActive(p) && p.plan === r.plan ? new Date(p.plan_until) : new Date();
      from.setDate(from.getDate() + d);
      const u = await sb.from('inserat_profiles').update({ plan: r.plan, plan_until: from.toISOString().slice(0, 10) }).eq('user_id', r.user_id);
      if (u.error) return toast(u.error.message, 4000);
    }
    done(await sb.from('inserat_plan_requests').update({ handled_at: new Date().toISOString() }).eq('id', r.id));
  });
}

// ---------- сообщения ----------
async function badge() {
  if (!S.user) return; const r = await sb.rpc('inserat_unread'); const n = r.data || 0, b = $('msgBadge');
  b.textContent = n > 99 ? '99+' : n; b.hidden = !n; document.title = (n ? `(${n}) ` : '') + 'Grätzl · Inserat';
}
function live() {
  badge(); clearInterval(S.poll); S.poll = setInterval(badge, 30000);
  if (S.chan) return;
  S.chan = sb.channel('ins-msg-' + S.user.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inserat_messages' }, (p) => {
    const m = p.new;
    if (S.thread && m.thread_id === S.thread.id) { if (!S.thread.seen.has(m.id)) { S.thread.seen.add(m.id); appendMsg(m); if (m.sender !== S.user.id) markRead(m.thread_id); } }
    else if (m.sender !== S.user.id) { badge(); if (location.hash.startsWith('#msg')) refreshList(); else toast('Новое сообщение'); }
  }).subscribe();
}
const ago = (d) => { const x = new Date(d), now = new Date(); return x.toDateString() === now.toDateString() ? x.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }) : x.toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit' }); };
function threadItem(t, on) {
  return `<a class="ti ${on ? 'on' : ''} ${t.unread ? 'unr' : ''}" href="#msg/${t.id}">
    <span class="tc">${t.cover ? `<img src="${esc(FILES + t.cover)}" alt="">` : ''}</span>
    <span class="tb"><span class="row" style="justify-content:space-between;gap:6px;flex-wrap:nowrap"><b>${esc(t.other)}${t.other_verified === 'checked' ? ' <span class="am">✓</span>' : ''}</b><em>${ago(t.last_at)}</em></span>
    <span class="tt">${esc(t.title || 'Объявление')}</span><span class="tl">${esc(t.last_text || '')}</span></span>${t.unread ? `<i>${t.unread}</i>` : ''}</a>`;
}
async function refreshList() { const box = $('tlist'); if (!box) return; const r = await sb.rpc('inserat_my_threads'); S.threads = r.data || []; box.innerHTML = S.threads.map((t) => threadItem(t, S.thread && t.id === S.thread.id)).join('') || '<p class="hint" style="padding:16px">Пока нет переписок.</p>'; }
async function messages(tid) {
  app.innerHTML = '<div class="loading"><span>Загружаю сообщения…</span></div>';
  const r = await sb.rpc('inserat_my_threads'); S.threads = r.data || [];
  if (!tid && innerWidth > 860 && S.threads[0]) tid = S.threads[0].id;
  const t = S.threads.find((x) => x.id === tid);
  app.innerHTML = `<div class="stack"><h1>Сообщения</h1>
    <div class="msgs ${t ? 'open' : ''}"><aside class="tlist card" id="tlist">${S.threads.map((x) => threadItem(x, x.id === tid)).join('') || `<div class="empty"><p>Пока нет переписок.</p><p class="hint">Напишите автору со страницы объявления — переписка появится здесь. Сообщения от интересующихся вашими объявлениями тоже приходят сюда.</p></div>`}</aside>
    <section class="chat card" id="chat">${t ? '' : '<div class="empty">Выберите переписку слева.</div>'}</section></div></div>`;
  if (!t) return;
  S.thread = { id: t.id, seen: new Set() };
  $('chat').innerHTML = `<header class="ch"><a class="lnk back" href="#msg">←</a><span class="tc">${t.cover ? `<img src="${esc(FILES + t.cover)}" alt="">` : ''}</span>
      <div style="flex:1;min-width:0"><b>${esc(t.other)}</b><span class="hint">${t.role === 'owner' ? 'интересуется вашим объявлением' : { agent: 'маклер', developer: 'застройщик' }[t.other_kind] || 'автор объявления'}</span>
      <a class="tt" href="#view/${t.inserat_id}">${esc(t.title || 'Объявление')}${t.price ? ' · ' + eur(t.price) + (t.deal === 'buy' ? '' : '/мес') : ''}</a></div></header>
    <div class="mlist" id="mlist"><div class="loading" style="padding:30px 0"><span>…</span></div></div>
    <div class="mwarn">Не переводите деньги до просмотра и договора. Не отправляйте фото документов.</div>
    <form class="mform" id="mform"><textarea id="mtext" rows="1" placeholder="Сообщение…" maxlength="4000"></textarea><button class="btn pri" type="submit" aria-label="Отправить">➤</button></form>`;
  const ms = await sb.from('inserat_messages').select('*').eq('thread_id', t.id).order('id').limit(500);
  $('mlist').innerHTML = (ms.data || []).length ? '' : '<p class="hint" style="text-align:center;padding:20px">Напишите первое сообщение.</p>';
  (ms.data || []).forEach((m) => { S.thread.seen.add(m.id); appendMsg(m, false); });
  scrollChat(); markRead(t.id);
  const ta = $('mtext');
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'; };
  ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && innerWidth > 860) { e.preventDefault(); $('mform').requestSubmit(); } };
  $('mform').onsubmit = async (e) => {
    e.preventDefault(); const body = ta.value.trim(); if (!body) return;
    ta.value = ''; ta.oninput();
    const res = await sb.from('inserat_messages').insert({ thread_id: t.id, body }).select().single();
    if (res.error) { ta.value = body; return toast(res.error.message, 4000); }
    if (!S.thread.seen.has(res.data.id)) { S.thread.seen.add(res.data.id); appendMsg(res.data); }
    refreshList();
  };
  if (innerWidth > 860) ta.focus();
}
let lastDay = '';
function appendMsg(m, scroll = true) {
  const box = $('mlist'); if (!box) return;
  if (box.querySelector('.hint')) box.innerHTML = '';
  const d = new Date(m.created_at), day = d.toLocaleDateString('de-AT', { day: 'numeric', month: 'long' });
  if (!box.lastElementChild || box.dataset.day !== day) { box.dataset.day = day; box.insertAdjacentHTML('beforeend', `<div class="mday">${esc(day)}</div>`); }
  box.insertAdjacentHTML('beforeend', `<div class="mb ${m.sender === S.user.id ? 'me' : ''}"><p>${esc(m.body)}</p><time>${d.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })}</time></div>`);
  if (scroll) scrollChat();
}
function scrollChat() { const b = $('mlist'); if (b) b.scrollTop = b.scrollHeight; }
async function markRead(tid) {
  await sb.from('inserat_messages').update({ read_at: new Date().toISOString() }).eq('thread_id', tid).neq('sender', S.user.id).is('read_at', null);
  badge(); const it = document.querySelector(`.ti[href="#msg/${tid}"]`); if (it) { it.classList.remove('unr'); it.querySelector('i')?.remove(); }
}

boot();
