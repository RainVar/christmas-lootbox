<h1 align="center">
  <img src="docs/readme-cover.png" width="880" alt="Manito Manita in gold and cream pixel lettering beside a red Christmas gift">
</h1>

<p align="center"><strong>A pixel-art Manito Manita draw for your Christmas party.</strong></p>

<p align="center">
  <a href="#try-it-locally"><img src="docs/buttons/try-it.png" width="90" height="40" alt="Try it locally"></a>
  <a href="#host-an-exchange"><img src="docs/buttons/host-a-draw.png" width="134" height="40" alt="Host a draw"></a>
  <a href="#how-the-draw-works"><img src="docs/buttons/draw-rules.png" width="110" height="40" alt="Draw rules"></a>
</p>

Pick your name, put on a ridiculous hat, and leave a few gift ideas. When the organizer opens the draw, unwrap the gift to see who you’re shopping for.

<p align="center">
  <img src="docs/exchange-preview.png" width="740" alt="Pixel-avatar guest picker next to a revealed recipient and their three-item wishlist">
  <br>
  <em>Guest picker and reveal with a fictional roster.</em>
</p>

## Try it locally

Use Node.js 24 and npm. Install the dependencies from the repository root.

```sh
npm install
```

For a local practice draw, add this line to `.env.local` and leave the Redis settings blank.

```dotenv
SANTA_SHUFFLE_DRAW_OPEN=true
```

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000) and click **Enter**. The demo comes with six fictional guests. Demo edits and matches last for the current page session.

## Host an exchange

1. **Connect storage.** Create an [Upstash Redis database](https://upstash.com/docs/redis/quickstarts/vercel-functions-app-router). Copy [`.env.example`](.env.example) to `.env.local` for local development, or set the variables on your deployment.
2. **Configure organizer access.** Set `MANITO_MANITA_ADMIN_PIN` to a random PIN of 8 to 12 digits. Set `MANITO_MANITA_DRAW_ADMIN_KEY` to a separate random session signing key, and keep `SANTA_SHUFFLE_DRAW_OPEN=false`. This command generates a signing key.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. **Make the guest list.** Sign in at `/admin` to add guests or import a roster JSON file. Guests visit `/`, pick their name, and can add gift ideas to their wishlist. You can export a roster backup with names, avatars, and wishlists from the organizer page.
4. **Open the draw.** Press **Open draw** twice at `/admin` when the roster has at least two guests. Wishlists are optional. Press **Reset draw** twice to close the draw and clear assignments, pull history, and draw codes. The roster, avatars, and wishlists stay available for the next draw.

| Environment variable | Used for |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Redis HTTPS endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Redis token with write access |
| `MANITO_MANITA_ADMIN_PIN` | Private PIN for `/admin` |
| `MANITO_MANITA_DRAW_ADMIN_KEY` | Random key of at least 32 characters for signing organizer sessions |
| `SANTA_SHUFFLE_DRAW_OPEN` | Legacy draw switch. Use `true` for the local demo and `false` for organizer-led draws. |

With [Vercel’s Upstash integration](https://upstash.com/docs/redis/howto/vercelintegration), the injected `KV_REST_API_URL` and `KV_REST_API_TOKEN` also work. The app can read a single complete credential pair with a custom Vercel prefix. Redeploy after changing production variables.

The app is designed for one group per Redis database. Use a separate database for each exchange. Guests identify themselves by picking a name. The organizer PIN protects guest management and draw controls. Put your deployment behind an access gate if you need to limit who can see the roster or use guest tools.

## How the draw works

The server shuffles the guest list into a circle. Each person gives to the next person in the circle, and the final person gives to the first. Odd and even group sizes both work. Every guest has one recipient and one giver, and nobody draws themselves.

Opening the draw saves the whole assignment in Redis. The first successful pull locks the guest list. Each guest sees their recipient and a four-digit code on their first pull. To see the same result again, they select their name, choose **View my draw**, and enter their code. In `/admin`, the organizer can select a guest and choose **Allow one view** so that guest can reopen their result once without entering a code. Guests can download their result as a PNG and can still update avatars and wishlists.

## Source notes

- [`app/exchange.tsx`](app/exchange.tsx) handles the guest picker, customization, and gift reveal.
- [`app/draw.ts`](app/draw.ts) shuffles the roster into a circle. [`app/roster-storage.ts`](app/roster-storage.ts) stores the roster and draw in Upstash Redis.
- [`app/pixel-art.ts`](app/pixel-art.ts) paints the 32 × 32 avatars. [`app/avatar-options.ts`](app/avatar-options.ts) holds their options and palettes.

The lettering is [Public Pixel by GGBotNet](https://ggbot.itch.io/public-pixel-font), released under CC0.
