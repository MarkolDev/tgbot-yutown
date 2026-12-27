# Yutown Telegram Worker

Telegram bot / Cloudflare Worker for **@YutownGameBot**.

- Game: https://tggame.markol.fun/
- Cloudflare Worker: `yutown-game-bot`, webhook path `/telegram`
- Commands: `/start`, `/play`, `/help`
- Configure Cloudflare **Secrets** `BOT_TOKEN` and `WEBHOOK_SECRET` (never commit these).
- Companion game repository: https://github.com/MarkolDev/gamelogic-yutown

Install with `npm install`, then `npm run check` and `npm run deploy`.
The original release archive contains a full pinned dependency lockfile which has not been published here yet.
