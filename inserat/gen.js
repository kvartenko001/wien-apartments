// Помощник текста: заголовки и описание из того, что человек уже заполнил (без ИИ-сервиса, работает в браузере).
'use strict';
(function () {
  const BEZ = ['', 'Innere Stadt', 'Leopoldstadt', 'Landstraße', 'Wieden', 'Margareten', 'Mariahilf', 'Neubau', 'Josefstadt', 'Alsergrund', 'Favoriten', 'Simmering', 'Meidling', 'Hietzing', 'Penzing', 'Rudolfsheim-Fünfhaus', 'Ottakring', 'Hernals', 'Währing', 'Döbling', 'Brigittenau', 'Floridsdorf', 'Donaustadt', 'Liesing'];
  const T = {
    de: {
      kind: { apartment: 'Wohnung', house: 'Haus', dg: 'Dachgeschosswohnung', townhouse: 'Reihenhaus', wg_whole: 'WG-Wohnung', wg_room: 'WG-Zimmer', room: 'Zimmer' },
      rooms: (n) => `${n}-Zimmer-`, m2: 'm²', min: 'Min.', in: 'in', to: 'zur', near: 'nahe',
      adj: { new: 'Neubau', like_new: 'Neuwertige', good: 'Gepflegte', renovated: 'Sanierte', needs: 'Renovierungsbedürftige' },
      bright: 'Helle', cosy: 'Gemütliche', modern: 'Moderne', quiet: 'Ruhige',
      out: { balcony: 'Balkon', terrace: 'Terrasse', loggia: 'Loggia', garden: 'Garten' }, with: 'mit', and: 'und',
      furn: { full: 'möbliert', part: 'teilmöbliert' }, pets: 'haustierfreundlich', lift: 'Lift',
      rent: 'zur Miete', buy: 'zum Kauf', wgRoom: 'WG-Zimmer',
      p1: (o) => `Zur ${o.deal === 'buy' ? 'Kauf' : 'Miete'} steht ${o.what} in ${o.where}.`,
      size: (o) => `Die Wohnfläche beträgt ${o.area} m²${o.rooms ? `, aufgeteilt auf ${o.rooms} Zimmer` : ''}${o.bed ? ` (davon ${o.bed} Schlafzimmer)` : ''}.`,
      floor: (o) => `Die Einheit liegt im ${o.floor === 0 ? 'Erdgeschoss' : o.floor + '. Stock'}${o.of ? ` von ${o.of}` : ''}${o.lift ? ', ein Lift ist vorhanden' : ''}.`,
      outd: (s) => `Freifläche: ${s}.`, built: (y, c) => `Das Haus wurde ${y} errichtet${c ? ` und befindet sich in ${c} Zustand` : ''}.`,
      cond: { new: 'neuem', like_new: 'neuwertigem', good: 'gutem', renovated: 'saniertem', needs: 'renovierungsbedürftigem' },
      heat: (h) => `Beheizt wird über ${h}.`, heatN: { central: 'Zentralheizung', district: 'Fernwärme', gas: 'Gasetagenheizung', heatpump: 'Wärmepumpe', electric: 'Elektroheizung', floor: 'Fußbodenheizung', other: 'eine andere Heizung' },
      energy: (c, h) => `Energieklasse ${c}${h ? ` (HWB ${h} kWh/m²a)` : ''}.`,
      furnL: { full: 'Die Wohnung wird voll möbliert übergeben', part: 'Die Wohnung ist teilmöbliert', no: 'Die Wohnung ist unmöbliert' }, furnHas: 'vorhanden', 
      feat: 'Ausstattung im Haus: ', petsL: { yes: 'Haustiere sind erlaubt.', ask: 'Haustiere nach Absprache.', no: 'Keine Haustiere.' },
      paintL: { yes: 'Ausmalen ist erlaubt.', ask: 'Ausmalen nach Absprache.' },
      loc: (o) => `Lage: ${o.list}.`, walk: 'zu Fuß',
      cost: (o) => `Gesamtmiete ${o.warm} pro Monat${o.inc ? ` (inkl. ${o.inc})` : ''}${o.dep ? `, Kaution ${o.dep}` : ''}${o.prov ? `, ${o.prov}` : ', provisionsfrei'}.`,
      price: (o) => `Kaufpreis ${o.p}${o.pm2 ? ` (${o.pm2}/m²)` : ''}.`,
      avail: (d) => `Verfügbar ab ${d}.`, lease: { open: 'Unbefristeter Mietvertrag.', fixed: (d) => `Befristeter Mietvertrag${d ? ` bis ${d}` : ''}.` },
      wg: (o) => `In der WG wohnen ${o.n} Mitbewohner:innen${o.ages ? ` (${o.ages} Jahre)` : ''}${o.lang ? `, Sprachen: ${o.lang}` : ''}. Das Zimmer hat ${o.room} m².`,
      end: 'Besichtigung nach Vereinbarung – wir freuen uns auf Ihre Nachricht über Grätzl.',
    },
    en: {
      kind: { apartment: 'apartment', house: 'house', dg: 'top-floor apartment', townhouse: 'townhouse', wg_whole: 'shared flat', wg_room: 'room in a shared flat', room: 'room' },
      rooms: (n) => `${n}-room `, m2: 'm²', min: 'min', in: 'in', to: 'to', near: 'near',
      adj: { new: 'New-build', like_new: 'As-new', good: 'Well-kept', renovated: 'Renovated', needs: 'Fixer-upper' },
      bright: 'Bright', cosy: 'Cosy', modern: 'Modern', quiet: 'Quiet',
      out: { balcony: 'balcony', terrace: 'terrace', loggia: 'loggia', garden: 'garden' }, with: 'with', and: 'and',
      furn: { full: 'furnished', part: 'part-furnished' }, pets: 'pet-friendly', lift: 'lift',
      rent: 'for rent', buy: 'for sale', wgRoom: 'room in shared flat',
      p1: (o) => `${o.What} ${o.deal === 'buy' ? 'for sale' : 'for rent'} in ${o.where}.`,
      size: (o) => `${o.area} m² of living space${o.rooms ? ` with ${o.rooms} rooms` : ''}${o.bed ? ` (${o.bed} bedrooms)` : ''}.`,
      floor: (o) => `Located on the ${o.floor === 0 ? 'ground floor' : ord(o.floor) + ' floor'}${o.of ? ` of ${o.of}` : ''}${o.lift ? ', with a lift' : ''}.`,
      outd: (s) => `Outdoor space: ${s}.`, built: (y, c) => `The building dates from ${y}${c ? ` and is in ${c} condition` : ''}.`,
      cond: { new: 'brand-new', like_new: 'as-new', good: 'good', renovated: 'renovated', needs: 'need-of-renovation' },
      heat: (h) => `Heating: ${h}.`, heatN: { central: 'central heating', district: 'district heating', gas: 'gas heating', heatpump: 'heat pump', electric: 'electric heating', floor: 'underfloor heating', other: 'other' },
      energy: (c, h) => `Energy class ${c}${h ? ` (HWB ${h} kWh/m²a)` : ''}.`,
      furnL: { full: 'The flat comes fully furnished', part: 'The flat is partly furnished', no: 'The flat is unfurnished' }, furnHas: 'included',
      feat: 'Building amenities: ', petsL: { yes: 'Pets welcome.', ask: 'Pets on request.', no: 'No pets.' },
      paintL: { yes: 'You may repaint.', ask: 'Repainting on request.' },
      loc: (o) => `Location: ${o.list}.`, walk: 'on foot',
      cost: (o) => `Total rent ${o.warm} per month${o.inc ? ` (incl. ${o.inc})` : ''}${o.dep ? `, deposit ${o.dep}` : ''}${o.prov ? `, ${o.prov}` : ', no agent fee'}.`,
      price: (o) => `Price ${o.p}${o.pm2 ? ` (${o.pm2}/m²)` : ''}.`,
      avail: (d) => `Available from ${d}.`, lease: { open: 'Open-ended lease.', fixed: (d) => `Fixed-term lease${d ? ` until ${d}` : ''}.` },
      wg: (o) => `${o.n} flatmates live here${o.ages ? ` (aged ${o.ages})` : ''}${o.lang ? `, languages: ${o.lang}` : ''}. The room is ${o.room} m².`,
      end: 'Viewings by appointment – send us a message via Grätzl.',
    },
    ru: {
      kind: { apartment: 'квартира', house: 'дом', dg: 'мансардная квартира', townhouse: 'таунхаус', wg_whole: 'квартира под WG', wg_room: 'комната в WG', room: 'комната' },
      rooms: (n) => `${n}-комнатная `, m2: 'м²', min: 'мин', in: 'в', to: 'до', near: 'у',
      adj: { new: 'Новая', like_new: 'Как новая', good: 'Ухоженная', renovated: 'Отремонтированная', needs: 'Требующая ремонта' },
      bright: 'Светлая', cosy: 'Уютная', modern: 'Современная', quiet: 'Тихая',
      out: { balcony: 'балкон', terrace: 'терраса', loggia: 'лоджия', garden: 'сад' }, with: 'с', and: 'и',
      furn: { full: 'с мебелью', part: 'частично с мебелью' }, pets: 'можно с животными', lift: 'лифт',
      rent: 'в аренду', buy: 'на продажу', wgRoom: 'комната в WG',
      p1: (o) => `${o.What} ${o.deal === 'buy' ? 'на продажу' : 'в аренду'}: ${o.where}.`,
      size: (o) => `Площадь ${o.area} м²${o.rooms ? `, ${o.rooms} комн.` : ''}${o.bed ? ` (спален: ${o.bed})` : ''}.`,
      floor: (o) => `${o.floor === 0 ? 'Первый этаж' : `${o.floor}-й этаж`}${o.of ? ` из ${o.of}` : ''}${o.lift ? ', есть лифт' : ''}.`,
      outd: (s) => `Наружная площадь: ${s}.`, built: (y, c) => `Дом ${y} года${c ? `, состояние — ${c}` : ''}.`,
      cond: { new: 'новостройка', like_new: 'как новое', good: 'хорошее', renovated: 'после ремонта', needs: 'требует ремонта' },
      heat: (h) => `Отопление: ${h}.`, heatN: { central: 'центральное', district: 'Fernwärme', gas: 'газовое этажное', heatpump: 'тепловой насос', electric: 'электрическое', floor: 'тёплый пол', other: 'другое' },
      energy: (c, h) => `Энергокласс ${c}${h ? ` (HWB ${h} кВт·ч/м² в год)` : ''}.`,
      furnL: { full: 'Квартира полностью меблирована', part: 'Квартира частично меблирована', no: 'Квартира без мебели' }, furnHas: 'есть',
      feat: 'В доме: ', petsL: { yes: 'Можно с животными.', ask: 'Животные — по договорённости.', no: 'Без животных.' },
      paintL: { yes: 'Можно перекрасить стены.', ask: 'Покраска — по договорённости.' },
      loc: (o) => `Рядом: ${o.list}.`, walk: 'пешком',
      cost: (o) => `Всего ${o.warm} в месяц${o.inc ? ` (включая ${o.inc})` : ''}${o.dep ? `, залог ${o.dep}` : ''}${o.prov ? `, ${o.prov}` : ', без провизии'}.`,
      price: (o) => `Цена ${o.p}${o.pm2 ? ` (${o.pm2} за м²)` : ''}.`,
      avail: (d) => `Свободно с ${d}.`, lease: { open: 'Бессрочный договор.', fixed: (d) => `Срочный договор${d ? ` до ${d}` : ''}.` },
      wg: (o) => `В WG живут ${o.n} чел.${o.ages ? ` (${o.ages} лет)` : ''}${o.lang ? `, языки: ${o.lang}` : ''}. Комната — ${o.room} м².`,
      end: 'Просмотр по договорённости — пишите через Grätzl.',
    },
  };
  const FEAT = {
    de: { lift: 'Lift', bike: 'Fahrradraum', cellar: 'Kellerabteil', parking: 'Parkplatz', garage: 'Garage', pool: 'Pool', gym: 'Fitnessraum', sauna: 'Sauna', concierge: 'Concierge', roof: 'Gemeinschaftsterrasse', garden_shared: 'Gemeinschaftsgarten', laundry: 'Waschküche', barrierfree: 'barrierefrei', ac: 'Klimaanlage', floorheat: 'Fußbodenheizung', fiber: 'Glasfaser', alarm: 'Alarmanlage', storage: 'Abstellraum' },
    en: { lift: 'lift', bike: 'bike room', cellar: 'cellar storage', parking: 'parking', garage: 'garage', pool: 'pool', gym: 'gym', sauna: 'sauna', concierge: 'concierge', roof: 'shared roof terrace', garden_shared: 'shared garden', laundry: 'laundry room', barrierfree: 'step-free access', ac: 'air conditioning', floorheat: 'underfloor heating', fiber: 'fibre internet', alarm: 'alarm system', storage: 'storage room' },
  };
  const FURN = {
    de: { kitchen: 'Küche', fridge: 'Kühlschrank', stove: 'Herd', oven: 'Backofen', dishwasher: 'Geschirrspüler', washer: 'Waschmaschine', dryer: 'Trockner', bed: 'Bett', wardrobe: 'Kleiderschrank', sofa: 'Sofa', table: 'Esstisch', desk: 'Schreibtisch', shower: 'Dusche', bathtub: 'Badewanne', lamps: 'Lampen' },
    en: { kitchen: 'kitchen', fridge: 'fridge', stove: 'hob', oven: 'oven', dishwasher: 'dishwasher', washer: 'washing machine', dryer: 'dryer', bed: 'bed', wardrobe: 'wardrobe', sofa: 'sofa', table: 'dining table', desk: 'desk', shower: 'shower', bathtub: 'bathtub', lamps: 'lighting' },
  };
  const INC = { de: { heating: 'Heizung', hotwater: 'Warmwasser', electricity: 'Strom', internet: 'Internet', tv: 'TV', cleaning: 'Reinigung', furniture: 'Möbel' }, en: { heating: 'heating', hotwater: 'hot water', electricity: 'electricity', internet: 'internet', tv: 'TV', cleaning: 'cleaning', furniture: 'furniture' } };
  const NEAR = { de: { 'U-Bahn': 'U-Bahn', 'S-Bahn': 'S-Bahn', 'Straßenbahn': 'Straßenbahn', Bus: 'Bus', park: 'Park', school: 'Schule', kiga: 'Kindergarten', shop: 'Supermarkt' }, en: { 'U-Bahn': 'U-Bahn', 'S-Bahn': 'S-Bahn', 'Straßenbahn': 'tram', Bus: 'bus', park: 'park', school: 'school', kiga: 'kindergarten', shop: 'supermarket' }, ru: { 'U-Bahn': 'U-Bahn', 'S-Bahn': 'S-Bahn', 'Straßenbahn': 'трамвай', Bus: 'автобус', park: 'парк', school: 'школа', kiga: 'детсад', shop: 'супермаркет' } };
  function ord(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
  const nf = (v, d = 0) => new Intl.NumberFormat('de-AT', { maximumFractionDigits: d }).format(v);
  const eur = (v) => new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);
  const date = (d, lang) => new Date(d).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ru' ? 'ru-RU' : 'de-AT', { day: 'numeric', month: 'long', year: 'numeric' });
  const list = (a, lang) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${T[lang].and} ` + a.at(-1);
  const RU_FEAT = { lift: 'лифт', bike: 'велокомната', cellar: 'подвал', parking: 'парковка', garage: 'гараж', pool: 'бассейн', gym: 'спортзал', sauna: 'сауна', concierge: 'консьерж', roof: 'общая терраса', garden_shared: 'общий сад', laundry: 'прачечная', barrierfree: 'без барьеров', ac: 'кондиционер', floorheat: 'тёплый пол', fiber: 'оптоволокно', alarm: 'сигнализация', storage: 'кладовая' };
  const RU_FURN = { kitchen: 'кухня', fridge: 'холодильник', stove: 'плита', oven: 'духовка', dishwasher: 'посудомойка', washer: 'стиральная машина', dryer: 'сушильная машина', bed: 'кровать', wardrobe: 'шкаф', sofa: 'диван', table: 'стол', desk: 'рабочий стол', shower: 'душ', bathtub: 'ванна', lamps: 'свет' };
  const RU_INC = { heating: 'отопление', hotwater: 'горячую воду', electricity: 'электричество', internet: 'интернет', tv: 'ТВ', cleaning: 'уборку', furniture: 'мебель' };
  const fx = (lang) => lang === 'ru' ? RU_FEAT : FEAT[lang];
  const fu = (lang) => lang === 'ru' ? RU_FURN : FURN[lang];
  const ic = (lang) => lang === 'ru' ? RU_INC : INC[lang];
  const wgK = (l) => l.kind === 'wg_room' || l.kind === 'room';

  function where(l, lang, short = false) {
    const b = l.district ? BEZ[l.district] : '';
    if (short) return b || 'Wien';
    if (lang === 'ru') return [l.street, b ? `${l.district}-й район (${b})` : ''].filter(Boolean).join(', ');
    const st = l.street && lang === 'de' && /(straße|gasse|zeile|allee|lände|promenade)$/i.test(l.street) ? 'der ' + l.street : l.street;
    return [st, l.district ? `${l.zip || ''} Wien${b ? ` (${b})` : ''}`.trim() : 'Wien'].filter(Boolean).join(', ');
  }
  function bestU(l) { return (l.nearby || []).filter((x) => x.cat === 'transit' && (x.type === 'U-Bahn' || x.type === 'S-Bahn')).sort((a, b) => a.m - b.m)[0]; }
  function outdoorList(l, lang) { return Object.entries(l.outdoor || {}).filter(([, v]) => +v > 0).map(([k, v]) => `${T[lang].out[k]} ${nf(v, 1)} m²`); }

  // три варианта заголовка
  function titles(l, lang = 'de') {
    const t = T[lang], k = t.kind[l.kind] || t.kind.apartment, u = bestU(l), out = Object.entries(l.outdoor || {}).find(([, v]) => +v > 0);
    const outW = out ? t.out[out[0]] : null, area = l.area ? `${nf(l.area)} ${t.m2}` : '', rooms = !wgK(l) && l.rooms && l.kind !== 'house' ? t.rooms(nf(l.rooms, 1)) : '';
    const adj = l.condition && t.adj[l.condition] ? t.adj[l.condition] : (l.outdoor && out ? t.bright : t.cosy);
    const bez = where(l, lang, true), furn = l.furnished && t.furn[l.furnished];
    const goodPrice = l.deal !== 'buy';
    let a, b, c;
    if (lang === 'de') {
      const kk = rooms ? rooms + k : k;
      a = `${adj} ${kk}${outW ? ` mit ${outW}` : ''} in ${bez}`;
      b = `${area ? area + ' · ' : ''}${kk}${furn ? ', ' + furn : ''}${u ? ` · ${u.min} Min. zur ${u.type} ${u.name}` : ` in ${bez}`}`;
      c = `${cap(kk)} ${l.deal === 'buy' ? 'zum Kauf' : 'zur Miete'} – ${l.street || bez}${l.features?.includes('lift') ? ', Lift' : ''}${l.pets === 'yes' ? ', haustierfreundlich' : ''}`;
    } else if (lang === 'en') {
      const kk = rooms ? rooms + k : k;
      a = `${adj} ${kk}${outW ? ` with ${outW}` : ''} in ${bez}`;
      b = `${area ? area + ' · ' : ''}${furn ? cap(furn) + ' ' : ''}${kk}${u ? ` · ${u.min} min to ${u.type} ${u.name}` : ` in ${bez}`}`;
      c = `${cap(kk)} ${l.deal === 'buy' ? 'for sale' : 'to let'} – ${l.street || bez}${l.pets === 'yes' ? ', pets welcome' : ''}`;
    } else {
      const kk = rooms ? rooms + k : k;
      a = `${adj} ${kk}${outW ? ` с ${outW === 'терраса' ? 'террасой' : outW === 'лоджия' ? 'лоджией' : outW === 'сад' ? 'садом' : 'балконом'}` : ''} — ${bez}`;
      b = `${cap(kk)}${area ? ' ' + area : ''}${furn ? ', ' + furn : ''}${u ? ` · ${u.min} мин до ${u.type} ${u.name}` : ''}`;
      c = `${cap(kk)} ${l.deal === 'buy' ? 'на продажу' : 'в аренду'}: ${l.street || bez}${l.pets === 'yes' ? ', можно с животными' : ''}`;
    }
    void goodPrice;
    return [...new Set([a, b, c].map((s) => s.replace(/\s+/g, ' ').trim().slice(0, 90)))];
  }

  // описание: абзацы о квартире, доме, оснащении, районе, условиях
  function description(l, lang = 'de') {
    const t = T[lang], k = t.kind[l.kind] || t.kind.apartment, P = [];
    const what = (!wgK(l) && l.rooms && l.kind !== 'house' ? t.rooms(nf(l.rooms, 1)) : '') + k;
    const adj = l.condition && t.adj[l.condition] ? t.adj[l.condition] : t.bright;
    const W = lang === 'de' ? `eine ${adj.toLowerCase().replace(/e$/, 'e')} ${what}` : what;
    let a = t.p1({ deal: l.deal, what: lang === 'de' ? `${adj.endsWith('e') ? 'eine ' + adj.toLowerCase() : 'ein ' + adj.toLowerCase()} ${what}` : W, What: cap(lang === 'en' ? `${adj.toLowerCase()} ${what}` : `${adj.toLowerCase()} ${what}`), where: where(l, lang) });
    if (lang === 'de') a = `Zur ${l.deal === 'buy' ? 'Kauf' : 'Miete'} steht eine ${adj.toLowerCase()} ${what} in ${where(l, lang)}.`.replace('Zur Kauf', 'Zum Kauf');
    const s1 = [a];
    if (l.area) s1.push(t.size({ area: nf(l.area, 1), rooms: !wgK(l) && l.rooms ? nf(l.rooms, 1) : null, bed: l.bedrooms }));
    if (l.floor != null) s1.push(t.floor({ floor: l.floor, of: l.floors_total, lift: (l.features || []).includes('lift') }));
    const od = outdoorList(l, lang); if (od.length) s1.push(t.outd(list(od, lang)));
    if ((l.rooms_detail || []).some((r) => r.name && r.m2)) s1.push((lang === 'de' ? 'Raumaufteilung: ' : lang === 'en' ? 'Layout: ' : 'Комнаты: ') + l.rooms_detail.filter((r) => r.name && r.m2).map((r) => `${r.name} ${nf(r.m2, 1)} m²`).join(', ') + '.');
    P.push(s1.join(' '));
    if (wgK(l) && (l.wg?.flatmates || l.wg?.room_area)) P.push(t.wg({ n: l.wg.flatmates || '?', ages: l.wg.ages, lang: l.wg.languages, room: l.wg.room_area ? nf(l.wg.room_area, 1) : '?' }));
    const s2 = [];
    if (l.year_built) s2.push(t.built(l.year_built, l.condition ? t.cond[l.condition] : null));
    if (l.heating) s2.push(t.heat(t.heatN[l.heating]));
    if (l.energy_class) s2.push(t.energy(l.energy_class, l.hwb ? nf(l.hwb) : null));
    if (l.furnished) { const has = (l.furniture || []).map((x) => fu(lang)[x]).filter(Boolean); s2.push(t.furnL[l.furnished] + (has.length && l.furnished !== 'no' ? (lang === 'ru' ? `: ${has.join(', ')}.` : `: ${list(has, lang)}.`) : '.')); }
    const f = (l.features || []).filter((x) => x !== 'lift' || l.floor == null).map((x) => fx(lang)[x]).filter(Boolean);
    if (f.length) s2.push(t.feat + list(f, lang) + '.');
    if (l.pets && t.petsL[l.pets]) s2.push(t.petsL[l.pets]);
    if (l.painting && t.paintL[l.painting]) s2.push(t.paintL[l.painting]);
    if (s2.length) P.push(s2.join(' '));
    const nb = l.nearby || [], pick = [];
    const tr = nb.filter((x) => x.cat === 'transit').sort((a, b) => a.m - b.m);
    const tU = tr.find((x) => x.type === 'U-Bahn') || tr.find((x) => x.type === 'S-Bahn'); if (tU) pick.push(`${tU.type} ${tU.name} (${tU.min} ${t.min})`);
    const tT = tr.find((x) => x.type === 'Straßenbahn'); if (tT) pick.push(`${NEAR[lang]['Straßenbahn']} ${tT.name} (${tT.min} ${t.min})`);
    const shops = [...new Set(nb.filter((x) => x.cat === 'shop').map((x) => x.type))].filter((x) => x !== 'Supermarkt').slice(0, 4);
    if (shops.length) pick.push(shops.join(', '));
    for (const c of ['park', 'school', 'kiga']) { const x = nb.find((y) => y.cat === c); if (x) pick.push(`${NEAR[lang][c]} ${x.name} (${x.min} ${t.min})`); }
    if (pick.length) P.push(t.loc({ list: pick.join('; ') }));
    const s4 = [];
    if (l.deal === 'buy') { if (l.price) s4.push(t.price({ p: eur(l.price), pm2: l.area ? eur(l.price / l.area) : null })); }
    else {
      const w = [l.rent_net, l.bk, l.heating_cost, l.vat].reduce((a, b) => a + (+b || 0), 0) || +l.price;
      if (w) {
        const dep = l.deposit_months ? (lang === 'de' ? `${nf(l.deposit_months, 1)} Bruttomonatsmieten` : lang === 'en' ? `${nf(l.deposit_months, 1)} months' rent` : `${nf(l.deposit_months, 1)} мес.`) : l.deposit ? eur(l.deposit) : null;
        const prov = +l.commission ? (lang === 'de' ? `Provision ${eur(l.commission)}` : lang === 'en' ? `agent fee ${eur(l.commission)}` : `провизия ${eur(l.commission)}`) : null;
        s4.push(t.cost({ warm: eur(w), inc: (l.included || []).map((x) => ic(lang)[x]).filter(Boolean).join(', '), dep, prov }));
      }
      if (l.lease === 'open') s4.push(t.lease.open); else if (l.lease === 'fixed') s4.push(t.lease.fixed(l.lease_until ? date(l.lease_until, lang) : ''));
    }
    if (l.available_from) s4.push(t.avail(date(l.available_from, lang)));
    if (s4.length) P.push(s4.join(' '));
    P.push(t.end);
    return P.join('\n\n').replace(/\.\./g, '.').replace(/ m²/g, lang === 'ru' ? ' м²' : ' m²');
  }
  window.GZGEN = { titles, description };
})();
