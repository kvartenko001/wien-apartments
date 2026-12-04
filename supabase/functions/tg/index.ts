// Telegram-бот Grätzl. Тексты и меню лежат в assets/tg/guide.json на сайте — правятся без передеплоя функции.
// Токен бота читается из секретов функции; наружу не выдаётся.
const APP = "https://kvartenko001.github.io/wien-apartments/";
const IMG = APP + "assets/tg/";
const SITE = APP + "site/";
const NAMES = ["TELEGRAM_BOT_TOKEN", "GRAETZL_BOT_TOKEN", "GRATZL_BOT_TOKEN", "TG_BOT_TOKEN", "BOT_TOKEN", "TELEGRAM_TOKEN"];
function token(): string | null {
  for (const n of NAMES) { const v = Deno.env.get(n); if (v) return v.trim(); }
  for (const [k, v] of Object.entries(Deno.env.toObject())) if (/^\d{6,}:[\w-]{30,}$/.test(v.trim()) && /BOT|TELEGRAM|TG|TZL/i.test(k)) return v.trim();
  return null;
}
async function hook(tok: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("graetzl-webhook:" + tok));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 48);
}
const api = (tok: string, m: string, body: unknown) =>
  fetch(`https://api.telegram.org/bot${tok}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch((e) => ({ ok: false, description: String(e) }));

type Node = { text: string; photo?: string; kb?: string | [string, string][][] };
let cache: { at: number; g: Record<string, Node> } | null = null;
async function guide(): Promise<Record<string, Node>> {
  if (cache && Date.now() - cache.at < 60_000) return cache.g;
  try { const r = await fetch(IMG + "guide.json?t=" + Date.now()); if (r.ok) { cache = { at: Date.now(), g: await r.json() }; return cache.g; } } catch { /* */ }
  return cache?.g || { start: { text: "<b>Grätzl — квартиры Вены на 3D-карте</b>\nНажми «Открыть Grätzl».", kb: [[["🏠 Открыть Grätzl", "open"]]] } };
}
function markup(g: Record<string, Node>, n: Node) {
  let kb = n.kb; if (typeof kb === "string") kb = g[kb]?.kb as [string, string][][];
  if (!Array.isArray(kb)) kb = [[["🏠 Открыть Grätzl", "open"]], [["← Все разделы", "menu"]]];
  return { inline_keyboard: kb.map((row) => row.map(([text, key]) => key === "open" ? { text, web_app: { url: APP } } : key === "site" ? { text, url: SITE } : /^https:\/\//.test(key) ? { text, url: key } : { text, callback_data: key })) };
}
async function send(tok: string, chat: number, key: string) {
  const g = await guide(), n = g[key] || g.menu || g.start, kb = markup(g, n);
  if (n.photo) {
    const r = await api(tok, "sendPhoto", { chat_id: chat, photo: IMG + n.photo, caption: n.text, parse_mode: "HTML", reply_markup: kb });
    if (r.ok) return r;
  }
  return api(tok, "sendMessage", { chat_id: chat, text: n.text, parse_mode: "HTML", reply_markup: kb, disable_web_page_preview: true });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url), tok = token();
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (!tok) return json({ ok: false, error: "no bot token secret", looked_for: NAMES });
  const secret = await hook(tok);
  if (req.method === "GET") { // настройка: идемпотентна — вебхук на эту функцию, команды, кнопка меню
    if (url.searchParams.get("setup") !== "1") return json({ ok: true, bot: "graetzl" });
    return json({
      webhook: await api(tok, "setWebhook", { url: "https://nyxvpcrftzsoprhnethq.supabase.co/functions/v1/tg", secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true }),
      commands: await api(tok, "setMyCommands", { commands: [
        { command: "start", description: "Открыть Grätzl и инструкции" }, { command: "rent", description: "Аренда: лента и фильтры" },
        { command: "buy", description: "Покупка и новостройки" }, { command: "houses", description: "Мои дома" },
        { command: "map", description: "3D-карта" }, { command: "layers", description: "Слои карты" },
        { command: "calc", description: "Расчёты: мебель и ипотека" }, { command: "site", description: "Сайт Grätzl: всё о сервисе" },
        { command: "help", description: "Все разделы" } ] }),
      menu: await api(tok, "setChatMenuButton", { menu_button: { type: "web_app", text: "Открыть", web_app: { url: APP } } }),
    });
  }
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret) return json({ ok: false }, 401);
  let u: any = {}; try { u = await req.json(); } catch { /* */ }
  try {
    if (u.callback_query) {
      const c = u.callback_query; await api(tok, "answerCallbackQuery", { callback_query_id: c.id });
      if (c.message?.chat?.id) await send(tok, c.message.chat.id, String(c.data || "menu"));
    } else if (u.message?.chat?.id) {
      const txt = String(u.message.text || "").trim().toLowerCase().split(/[\s@]/)[0];
      const key = ({ "/start": "start", "/help": "menu", "/rent": "rent", "/buy": "buy", "/houses": "houses", "/calc": "calc", "/map": "map3d", "/layers": "layers", "/site": "site" } as Record<string, string>)[txt] || "menu";
      await send(tok, u.message.chat.id, key);
    }
  } catch (e) { console.error("tg", e); }
  return json({ ok: true });
});
