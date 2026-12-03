// Telegram-бот Grätzl: приветствие, инструкции, кнопка мини-приложения.
// Токен бота читается из секретов функции; в ответах наружу не выдаётся.
const APP = "https://kvartenko001.github.io/wien-apartments/";
const IMG = APP + "assets/tg/";
const NAMES = ["TELEGRAM_BOT_TOKEN", "GRAETZL_BOT_TOKEN", "GRATZL_BOT_TOKEN", "TG_BOT_TOKEN", "BOT_TOKEN", "TELEGRAM_TOKEN"];
function token(): string | null {
  for (const n of NAMES) { const v = Deno.env.get(n); if (v) return v.trim(); }
  for (const [k, v] of Object.entries(Deno.env.toObject())) if (/^\d{6,}:[\w-]{30,}$/.test(v.trim()) && /BOT|TELEGRAM|TG|GR[AÄ]E?TZL/i.test(k)) return v.trim();
  return null;
}
async function hook(tok: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("graetzl-webhook:" + tok));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 48);
}
const api = (tok: string, m: string, body: unknown) =>
  fetch(`https://api.telegram.org/bot${tok}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch((e) => ({ ok: false, description: String(e) }));

const openBtn = { text: "🏠 Открыть Grätzl", web_app: { url: APP } };
const MENU = { inline_keyboard: [
  [openBtn],
  [{ text: "🔑 Аренда", callback_data: "rent" }, { text: "💶 Покупка", callback_data: "buy" }],
  [{ text: "⭐ Мои дома", callback_data: "houses" }, { text: "🧮 Расчёты", callback_data: "calc" }],
  [{ text: "🗺 Карта и слои", callback_data: "map" }, { text: "❓ Вход и доступ", callback_data: "login" }],
] };
const BACK = { inline_keyboard: [[openBtn], [{ text: "← Все разделы", callback_data: "menu" }]] };

const T: Record<string, { text: string; photo?: string }> = {
  start: { photo: "welcome.jpg", text:
    "<b>Grätzl — квартиры Вены на 3D-карте</b>\n\nВсе объявления по аренде и продаже — в одной ленте и на карте. Фильтры, слежение за домами, реальная цена аренды с учётом мебели, расчёт ипотеки.\n\nНажми «Открыть Grätzl» и войди своей почтой и паролем. Ниже — короткие инструкции по разделам." },
  menu: { text: "<b>Что показать?</b>\nВыбери раздел — пришлю короткую инструкцию." },
  rent: { photo: "ask.jpg", text:
    "<b>Аренда</b>\n\n1. Вверху выбери режим «Аренда» — откроется лента.\n2. Приложение спросит: показать все предложения или сначала отобрать по фильтрам.\n3. «Фильтры ленты» — цена, район, площадь, комнаты и другое. Жми «Сохранить и показать».\n4. На карте остаются только отобранные объявления. Нажми на точку или карточку — откроется объявление.\n5. ⭐ на карточке — в «Избранное»." },
  buy: { photo: "feed.jpg", text:
    "<b>Покупка</b>\n\n1. Вверху переключись на «Покупка» — своя лента, свои фильтры.\n2. Во вкладке «Расчёт» задай взнос, ставку и срок кредита — в каждой карточке появится платёж в месяц.\n3. Вкладка «Новостройки» — проекты застройщиков: сначала все, дальше отбор по типу (новый дом, мансарда, санированный альтбау) и сроку сдачи.\n4. Дома для покупки хранятся отдельно от домов для аренды." },
  houses: { text:
    "<b>Мои дома</b>\n\nНашёл дом, который нравится, — следи за ним:\n\n• в объявлении нажми «＋ Отслеживать этот дом»;\n• или «＋ Добавить дом» и введи название ЖК либо адрес.\n\nДом появится в «Наши дома» и подсветится на 3D-карте янтарным. В карточке дома — все квартиры, которые в нём сейчас сдаются или продаются, оценка локации и что рядом.\n\nВ карточке можно выбрать, следишь ты за домом для аренды, покупки или для обоих." },
  calc: { photo: "calc.jpg", text:
    "<b>Расчёты</b>\n\n<b>Аренда.</b> В карточке объявления есть блок «Мебель и реальная цена». Если квартира без мебели — выбери срок контракта, сумму на обустройство и сколько вернётся при переезде. Получишь доплату в месяц и реальную цену.\n\n<b>Покупка.</b> Вкладка «Расчёт»: взнос, ставка, срок, расходы при покупке. Платёж считается для каждой квартиры." },
  map: { text:
    "<b>Карта и слои</b>\n\n• Кнопки 2D / 3D и «Облёт» — справа на карте.\n• Вкладка «Слои»: метро, S-Bahn, трамваи, автобусы, велодорожки, шум (улицы, ж/д, самолёты), статистика районов, жара летом.\n• В карточке дома блок «Что рядом»: нажми на строку (магазин, врач, фитнес) — точки появятся на карте, можно построить маршрут." },
  login: { text:
    "<b>Вход и доступ</b>\n\nВход — по почте и паролю, которые тебе выдали. Один доступ рассчитан на одного человека: телефон и компьютер.\n\nНет доступа или забыл пароль — напиши тому, кто тебе его выдал." },
};

async function send(tok: string, chat: number, key: string) {
  const t = T[key] || T.menu, kb = key === "start" || key === "menu" ? MENU : BACK;
  if (t.photo) {
    const r = await api(tok, "sendPhoto", { chat_id: chat, photo: IMG + t.photo, caption: t.text, parse_mode: "HTML", reply_markup: kb });
    if (r.ok) return r;
  }
  return api(tok, "sendMessage", { chat_id: chat, text: t.text, parse_mode: "HTML", reply_markup: kb, disable_web_page_preview: true });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url), tok = token();
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (!tok) return json({ ok: false, error: "no bot token secret", looked_for: NAMES, env_names_like_bot: Object.keys(Deno.env.toObject()).filter((k) => /BOT|TELEGRAM|TG|TZL/i.test(k)) });
  const secret = await hook(tok);

  if (req.method === "GET") { // настройка: безвредна и идемпотентна (ставит вебхук на эту же функцию, команды и кнопку меню)
    if (url.searchParams.get("setup") !== "1") return json({ ok: true, bot: "graetzl" });
    const self = `https://nyxvpcrftzsoprhnethq.supabase.co/functions/v1/tg`;
    const out = {
      me: await api(tok, "getMe", {}),
      webhook: await api(tok, "setWebhook", { url: self, secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true }),
      commands: await api(tok, "setMyCommands", { commands: [
        { command: "start", description: "Открыть Grätzl и инструкции" }, { command: "rent", description: "Как искать аренду" },
        { command: "buy", description: "Как искать покупку" }, { command: "houses", description: "Слежение за домами" },
        { command: "calc", description: "Расчёты: мебель и ипотека" }, { command: "help", description: "Все разделы" } ] }),
      menu: await api(tok, "setChatMenuButton", { menu_button: { type: "web_app", text: "Открыть", web_app: { url: APP } } }),
    };
    return json(out);
  }

  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret) return json({ ok: false }, 401);
  let u: any = {}; try { u = await req.json(); } catch { /* */ }
  try {
    if (u.callback_query) {
      const c = u.callback_query; await api(tok, "answerCallbackQuery", { callback_query_id: c.id });
      if (c.message?.chat?.id) await send(tok, c.message.chat.id, String(c.data || "menu"));
    } else if (u.message?.chat?.id) {
      const txt = String(u.message.text || "").trim().toLowerCase().split(/[\s@]/)[0];
      const key = ({ "/start": "start", "/help": "menu", "/rent": "rent", "/buy": "buy", "/houses": "houses", "/calc": "calc" } as Record<string, string>)[txt] || "menu";
      await send(tok, u.message.chat.id, key);
    }
  } catch (e) { console.error("tg", e); }
  return json({ ok: true });
});
