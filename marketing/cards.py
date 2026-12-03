import re,subprocess,os,shutil
R=(os.popen('ls -d /tmp/claude-tool-results/*/ 2>/dev/null').read().split() or [''])[0]
logo=open('c_neon.svg').read()
ldefs=re.search(r'<defs>.*?</defs>',logo,re.S).group(0)
lbody=logo[logo.index('</defs>')+7:].replace('</svg>','')
lbody=re.sub(r'<rect width="512" height="512" rx="112" fill="[^"]+"/>','',lbody).replace(' clip-path="url(#cp)"','')
for a,b in (('#343b4a','#3a3a3a'),('#232833','#242424'),('#1a1e27','#1a1a1a'),('#2c3240','#2e2e2e'),('#1e222b','#1c1c1c'),('#161920','#141414')): lbody=lbody.replace(a,b)
def f(k):
    if os.path.exists('shots/shot_'+k+'.jpg'): shutil.copy('shots/shot_'+k+'.jpg','shot_'+k+'.jpg'); return 'shot_'+k+'.jpg'
    n=[x for x in os.listdir(R) if k in x][0]; shutil.copy(R+n,'shot_'+k+'.jpg'); return 'shot_'+k+'.jpg'
def full(out, key, title, bullets, crop=(0,0,800,800), size=(800,800), ov=None, extra=''):
    W=1080; img=f(key); cx,cy,cw,ch=crop
    o=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {W}">{ldefs}'
    o+='<defs><linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050505" stop-opacity=".92"/><stop offset=".3" stop-color="#050505" stop-opacity="0"/><stop offset=".62" stop-color="#050505" stop-opacity="0"/><stop offset=".86" stop-color="#050505" stop-opacity=".93"/><stop offset="1" stop-color="#050505" stop-opacity=".98"/></linearGradient></defs>'
    o+=f'<svg x="0" y="0" width="{W}" height="{W}" viewBox="{cx} {cy} {cw} {ch}" preserveAspectRatio="xMidYMid slice"><image xlink:href="{img}" href="{img}" width="{size[0]}" height="{size[1]}"/></svg>'
    o+=f'<rect width="{W}" height="{W}" fill="url(#gt)"/>'
    if ov:
        pf,(ox,oy,ow,oh)=ov
        o+=f'<rect x="{ox+30}" y="{oy+40}" width="{ow-60}" height="{oh-80}" rx="40" fill="#ffffff" opacity=".10" filter="url(#bl)"/>'
        o+=f'<image xlink:href="{pf}" href="{pf}" x="{ox}" y="{oy}" width="{ow}" height="{oh}"/>'
    o+=extra
    o+=f'<text x="{W-16}" y="{W-12}" text-anchor="end" font-family="Inter" font-size="13" fill="#fff" fill-opacity=".38">© Mapbox © OpenStreetMap</text>'
    o+=f'<g transform="translate(40,30) scale(0.19)">{lbody}</g><text x="140" y="96" font-family="Unbounded" font-weight="700" font-size="36" letter-spacing="-1" fill="#fff">Gr<tspan fill="#ffb300">ä</tspan>tzl</text>'
    n=len(bullets); by=W-48-(n-1)*44; ty=by-58-(len(title)-1)*64
    for i,l in enumerate(title):
        o+=f'<text x="56" y="{ty+i*64}" font-family="Unbounded" font-weight="700" font-size="54" letter-spacing="-1.5" fill="{"#ffb300" if i==len(title)-1 and len(title)>1 else "#fff"}">{l}</text>'
    for i,l in enumerate(bullets):
        o+=('' if l.startswith('~') else f'<circle cx="66" cy="{by+i*44-10}" r="6" fill="#ffb300"/>')+f'<text x="88" y="{by+i*44}" font-family="Inter" font-weight="500" font-size="29" fill="#d6d6d6">{l.lstrip("~")}</text>'
    open(out+'.svg','w').write(o+'</svg>')
    subprocess.run(['rsvg-convert','-w','1080',out+'.svg','-o',out+'.png'],check=True)
    subprocess.run(['convert',out+'.png','-quality','94',out+'.jpg'],check=True)

def persp(key, crop, out, w=460, tilt=0.035):
    """скриншот → карточка со скруглением, в перспективе и с тенью"""
    src=f(key); x,y,cw,ch=crop; h=round(w*ch/cw)
    subprocess.run(['convert',src,'-crop',f'{cw}x{ch}+{x}+{y}','+repage','-resize',f'{w}x{h}!','(','+clone','-alpha','extract','-draw',f'fill black polygon 0,0 0,26 26,0 fill white circle 26,26 26,0','(','+clone','-flip',')','-compose','Multiply','-composite','(','+clone','-flop',')','-compose','Multiply','-composite',')','-alpha','off','-compose','CopyOpacity','-composite','tmp_r.png'],check=True)
    d=round(h*tilt)
    subprocess.run(['convert','tmp_r.png','-background','none','-virtual-pixel','transparent','-extent',f'{w}x{h}','+distort','Perspective',f'0,0 0,{d}  {w},0 {round(w*0.965)},0  {w},{h} {round(w*0.965)},{h}  0,{h} 0,{h-d}','+repage','(','+clone','-background','black','-shadow','70x18+0+14',')','+swap','-background','none','-layers','merge','+repage',out],check=True)
    import struct
    with open(out,'rb') as fh: fh.read(16); W_,H_=struct.unpack('>II',fh.read(8))
    return out,W_,H_
def withcard(out,key,title,bullets,pk,pcrop,mw=400,mh=560,**kw):
    pf,pw,ph=persp(pk,pcrop,'ov_'+out+'.png')
    sc=min(1.0,mh/ph, mw/pw); ow,oh=round(pw*sc),round(ph*sc)
    full(out,key,title,bullets,ov=(pf,(1080-ow-34,150,ow,oh)),**kw)

full('g_dmap','hqdmap1',['Районы:','криминал на 1000 жителей'],['Все 23 района — по числу заявлений в полицию','С учётом числа жителей — честное сравнение'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_cit','hqcit1',['Районы:','гражданство'],['Доля иностранцев по районам и топ стран','Нажми на район — цифры по нему'],crop=(0,0,1600,1600),size=(1600,1600))
withcard('g_transport','hqtransport1',['Транспорт:','все линии города'],['Метро, S-Bahn, трамваи, автобусы','Строящиеся ветки и велодорожки'],'ej2pwh',(0,196,750,960),mw=320,mh=430,crop=(0,0,1600,1600),size=(1600,1600))
full('g_metro3d','hqmetro3d1',['Строящиеся','U5 и новая U2'],['Будущие линии — пунктиром, со сроками','Понятно, что будет у дома через пару лет'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_bike','hqbike1',['Трамваи и','велодорожки'],['Зелёные — отдельные, жёлтые — общие','Новые трамвайные линии выделены'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_noise','hqnoise1',['Карта шума:','улицы и ж/д'],['Яркое — громко, тёмное — тихий двор','Режимы «сутки» и «ночь»'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_noise3d','hqnoise3d1',['Шум в 3D:','твой дом и вокзал'],['Видно, какая сторона дома шумная','Улицы, ж/д, заводы, самолёты — по отдельности'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_heat','hqheat1',['Жара летом','со спутника'],['Синее — парки и вода, красное — асфальт','Температура поверхности в самый жаркий день'],crop=(120,170,1200,1200),size=(1600,1600))
full('g_green','hqgreen1',['Зелёные зоны:','Пратер в 3D'],['Парки и лес подсвечены зелёным','Сразу видно, сколько зелени у дома'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_3d2','hqtriiiple1',['3D-карта:','настоящая форма'],['Башни, ступени, корпуса — как в жизни','Твой дом светится янтарём с любого ракурса'],crop=(145,140,1000,1000),size=(1600,1600))
full('g_3d','hqdanube1',['Твой дом','подсвечивается'],['Янтарным — по настоящей форме здания','Выбрал дом — подсвечен только он'],crop=(465,75,1000,1000),size=(1600,1600))
full('g_shops','hqshops1',['Что находится рядом:','магазины, аптеки, почта'],['Супермаркеты: Billa, Spar, Hofer, Penny, Lidl','Почта, пункты выдачи, аптеки и дежурные ночные аптеки'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_kids','hqkids1',['Дети:','школы, садики, площадки'],['Государственные и частные — разным цветом','Нажми на точку: тип школы, число мест в саду'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_sport','hqsport1',['Спорт:','площадки, залы, фитнес'],['Фитнес-клубы, бассейны, корты, площадки','Видно, что в пешей доступности от дома'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_health','hqhealth1',['Здоровье:','врачи и аптеки рядом'],['Hausarzt, детские врачи, гинекологи, специалисты','Аптеки и больницы — на той же карте'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_city','hqcity1',['Город:','собаки, заправки, парки'],['Зоны для собак, заправки, Coole Zonen','Зелёные зоны и границы районов'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_what','thmyud',['Что рядом','с домом'],['Нажми строку в карточке дома — точки на карте','Пунктир до ближайшего, маршрут — одной кнопкой'])
full('g_points','hqpoints1',['Мои точки:','работа, школа, спортзал'],['У каждой точки свой цвет и выбранная подпись','Видно, как далеко находится дом от ежедневных локаций'],crop=(0,0,1600,1600),size=(1600,1600))
full('g_neubau','6y0opa',['Новостройки','на карте'],['600+ проектов застройщиков по всей Вене','Цвет точки — год сдачи'])
withcard('g_neubau2','6y0opa',['Новостройки:','тип и срок сдачи'],['Новый дом, мансарда, санированный альтбау','Сдан, 2026, 2027, 2028+'],'3ybkfn',(0,320,750,960))
full('g_feedmap','sdk1jj',['Лента на карте:','только твой отбор'],['Фильтры: 2-й и 3-й район, до 1500 €','Точек на карте столько же, сколько в ленте'])
withcard('g_house','hqtriiiple1',['Карточка дома:','всё в одном месте'],['Год, высота, удобства, фото','Все квартиры в доме и оценка локации'],'75m9xt',(0,200,750,1240),mw=350,mh=540,crop=(350,140,1000,1000),size=(1600,1600))
withcard('g_houselist','hqtriiiple1',['Квартиры в доме','списком'],['Цена, площадь, комнаты, этаж, источник','Новые объявления появляются сами'],'r3q6to',(0,250,750,1080),mw=350,mh=520,crop=(350,140,1000,1000),size=(1600,1600))
withcard('g_score','hqparkap1',['Оценка локации','от 0 до 100'],['Транспорт · быт · дети · зелень · спорт и больница','Тишина · климат летом · безопасность района'],'tzm8ks',(0,330,750,1170),mw=350,mh=540,crop=(300,100,1100,1100),size=(1600,1600))
withcard('g_mortgage','hqtriiiple1',['Покупка:','расчёт ипотеки'],['Взнос, ставка, срок — один раз','Платёж считается для каждой квартиры'],'mjjh61',(0,300,750,1200),crop=(350,140,1000,1000),size=(1600,1600))
full('g_commute','hqcommute1',['Дорога от дома','до твоих точек'],['Можно просчитать, сколько ехать от вашего дома','~до работы, школы, спортзала — по навигатору Wiener Linien'],crop=(0,0,1600,1600),size=(1600,1600),extra='<rect x="372" y="269" width="171" height="41" rx="20" fill="#a862a4" stroke="#000" stroke-opacity=".5" stroke-width="2"/><text x="458" y="299" text-anchor="middle" font-family="Inter" font-weight="700" font-size="22" fill="#fff">U2 · 12 мин</text><rect x="283" y="545" width="158" height="41" rx="20" fill="#ef7c00" stroke="#000" stroke-opacity=".5" stroke-width="2"/><text x="362" y="575" text-anchor="middle" font-family="Inter" font-weight="700" font-size="22" fill="#fff">U3 · 4 мин</text><rect x="640" y="150" width="400" height="150" rx="26" fill="#0b0b0b" fill-opacity=".92" stroke="#ffb300" stroke-width="2.5"/><text x="668" y="232" font-family="Unbounded" font-weight="700" font-size="64" fill="#ffb300">27</text><text x="780" y="232" font-family="Unbounded" font-weight="700" font-size="34" fill="#fff">мин</text><text x="668" y="275" font-family="Inter" font-weight="500" font-size="23" fill="#cfcfcf">1 пересадка · пешком 7 мин</text>')
withcard('g_myhouses','hqgreen1',['Мои дома:','список и карта'],['Добавил дом — он в списке и светится на карте','Цена «от» и число объявлений по каждому'],'zcc6qg',(0,790,750,834),mw=380,mh=440,crop=(250,250,1100,1100),size=(1600,1600))
withcard('g_calc','sdk1jj',['Расчёт детальной','цены аренды'],['Мебель: есть, нет или частично','Доплата в месяц и реальная цена'],'kyqf2w',(0,236,750,850))
withcard('g_filters','sdk1jj',['Фильтры','ленты'],['Цена, площадь, комнаты, районы','«Сохранить и показать» — и карта обновилась'],'q4vf5n',(0,200,712,1200))
withcard('g_layers','hqtransport1',['Слои карты:','40+ слоёв'],['Транспорт, шум, районы, жара','Магазины, школы, спорт, врачи, город'],'ej2pwh',(0,196,750,1400),mw=340,mh=560,crop=(0,0,1600,1600),size=(1600,1600))
full('g_sun','hqsun1',['Солнце:','восход и закат у дома'],['Линии восхода и заката: лето, зима, сегодня','Понятно, куда выходят окна'],crop=(0,0,1600,1600),size=(1600,1600))
