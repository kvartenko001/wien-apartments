# Ставит ?v=<время> ко всем картинкам в assets/tg/guide.json.
# Telegram запоминает картинку по адресу: без новой версии бот показывает старую, даже если файл заменён.
import json,time,os
p='assets/tg/guide.json'; G=json.load(open(p)); v=str(int(time.time()))
for k,n in G.items():
    if n.get('photo'):
        f=n['photo'].split('?')[0]; assert os.path.exists('assets/tg/'+f),f
        n['photo']=f+'?v='+v
json.dump(G,open(p,'w'),ensure_ascii=False,indent=1); print('photos stamped',v)
