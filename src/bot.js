export const GAME = "https://tggame.markol.fun/";
export const PROXY = "https://pr-tggame.markol.fun/";
export const BOT = "YutownGameBot";
export const menu = { type: "web_app", text: "Играть", web_app: { url: GAME } };
export const webhookPath = "/telegram";

export function reply(update) {
  const m = update?.message;
  if (
    m?.chat?.type !== "private" ||
    !Number.isSafeInteger(m.chat.id) ||
    m.chat.id <= 0 ||
    m.from?.is_bot ||
    typeof m.text !== "string"
  )
    return;
  const command = m.text.trim().split(/\s/)[0].toLowerCase().split("@");
  if (command.length > 1 && command[1] !== BOT.toLowerCase()) return;
  if (!["/start", "/play", "/help"].includes(command[0])) return;
  return {
    chat_id: m.chat.id,
    text:
      command[0] === "/help"
        ? "В игре открой телефон и загляни в «Марки». За три дела дня ты получишь марку и монеты. Дома, наряды и украшения сохраняются в твоём профиле Telegram."
        : "🎄 Добро пожаловать в Yutown!\n\nУкрась свой дом, выбери зимний наряд и вместе с соседями зажги огни на площади.",
    reply_markup: {
      inline_keyboard: [
        [{ text: "🎮 Играть в Yutown", web_app: menu.web_app }],
      ],
    },
  };
}
async function healthy(base) {
  try {
    const response = await fetch(new URL("api/health", base), {
      signal: AbortSignal.timeout(2500),
      redirect: "error",
      headers: { "Cache-Control": "no-cache" },
    });
    if (!response.ok) return false;
    const data = await response.json();
    return data.ok === true && data.mode === "telegram";
  } catch {
    return false;
  }
}
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (path === "/health" && req.method === "GET")
      return Response.json({ ok: !!env.BOT_TOKEN && !!env.WEBHOOK_SECRET });
    if (path !== webhookPath || req.method !== "POST")
      return new Response(null, { status: 404 });
    if (
      !env.WEBHOOK_SECRET ||
      !env.BOT_TOKEN ||
      req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET
    )
      return new Response(null, { status: 403 });
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length")) > 262144
    )
      return new Response(null, { status: 400 });
    let update;
    try {
      update = await req.json();
    } catch {
      return new Response(null, { status: 400 });
    }
    const payload = reply(update);
    if (!payload) return new Response(null, { status: 204 });
    const [proxyOK, directOK] = await Promise.all([healthy(PROXY), healthy(GAME)]);
    const selected = proxyOK ? PROXY : directOK ? GAME : PROXY;
    const alternate = selected === PROXY ? GAME : PROXY;
    payload.reply_markup.inline_keyboard = [
      [{ text: "🎮 Играть в Yutown", web_app: { url: selected } }],
      [{ text: "🔄 Другой адрес", web_app: { url: alternate } }],
    ];
    if (!proxyOK && !directOK)
      payload.text += "\n\n⚠️ Сервер временно не отвечает. Попробуй чуть позже.";
    try {
      const result = await fetch(
        "https://api.telegram.org/bot" + env.BOT_TOKEN + "/sendMessage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (result.ok) {
        try {
          await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/setChatMenuButton", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: payload.chat_id, menu_button: { ...menu, web_app: { url: selected } } }),
            signal: AbortSignal.timeout(2500),
          });
        } catch {}
        return new Response(null, { status: 204 });
      }
      if (result.status === 403 || result.status === 400)
        return new Response(null, { status: 204 });
    } catch {}
    return new Response(null, { status: 503 });
  },
};
