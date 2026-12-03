# Собирает docs/19-feature-guide.md из assets/tg/guide.json (хвост «Правила съёмки» сохраняется)
import json,re
G=json.load(open('assets/tg/guide.json'))
old=open('docs/19-feature-guide.md').read(); tail=old[old.index('## Правила съёмки карточек'):]
order=['start','rent','feed','filters','feedmap','listing','calc_rent','buy','calc_buy','neubau','neubau2','houses','house','houselist','what','score','commute','map3d','map3d2','layers','l_transport','l_metro3d','l_bike','l_noise','l_noise3d','l_districts','l_crime','l_cit','l_heat','l_near','l_kids','l_sport','l_health','l_city','l_green','l_sun','l_points','tariffs','login']
md=["# 19. Полный гид по функциям Grätzl\n","Источник: `assets/tg/guide.json` (бот). Тот же материал одним документом — для инструкций, лендинга, сторис Instagram и сценариев роликов (один раздел = один ролик).\n","Карточки 1080×1080: `assets/tg/g_*.jpg`; исходники (скриншоты, генератор, логотип) — `marketing/`. Скриншоты сняты из тестового аккаунта с демо-точками; личных данных нет.\n"]
for k in order:
    v=G[k]; t=re.sub(r'<b>(.*?)</b>',lambda m:'**'+m.group(1)+'**',v['text'])
    m=re.match(r'\*\*(.*?)\*\*',t); title=m.group(1); body=t[m.end():].strip()
    md.append(f"\n## {title}\n"+(f"Картинка: `assets/tg/{v['photo'].split('?')[0]}`\n\n" if v.get('photo') else "\n")+body+"\n")
open('docs/19-feature-guide.md','w').write(''.join(md)+"\n"+tail)
