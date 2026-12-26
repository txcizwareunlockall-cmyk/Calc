# Games website

A static games site. Every game lives in `games/<name>/`, and `build.mjs` makes every page from there: home, one page per type, one page per game, "Your games", parents and privacy, credits and a 404 page.

- Add or update a game: `node add-game.mjs path/to/finished-game my-game --name "My Game" --blurb "One line" --colour "#ff5533" --cover picture.jpg --cats puzzle,chill --about "Two or three sentences."`
  - `--cats`: `puzzle`, `quick`, `smash` or `chill`. The first one is the shelf it sits on at home.
  - `--how "Step|Step|Step"`: how to play. Left out, it's read from the game's own tutorial.
  - `--note "..."`: an age or content note. Games with a note are never today's pick or a surprise pick.
  - Anything left out is kept from last time.
- Change the site's name, tagline or types: edit `site.json`, then `node build.mjs`. Fill in `url` once the site is online (it turns on the sitemap and link pictures) and `contact` if you want an email shown.
- Remove a game: delete its folder in `games/`, then `node build.mjs`.
- Don't edit the built pages (`index.html`, `play/`, `puzzle/` and so on). They're rewritten every time. The look is in `site/style.css` and the behaviour in `site/site.js`.
- Check it: `python3 -m http.server 8123`, then `python3 kit/qa/site.py`.
- Put it online: upload this folder (without `kit/`) to any static host. No server is needed.

The dummy at the top of the home page is `site/ragdoll.js` (it uses `site/matter.min.js`). `site.json` picks the top game (`hero`), the favourites (`picks`) and what goes at the bottom (`last`).

Pictures: `python3 kit/thumbs/make.py my-game` draws `thumb.webp` (add a scene to `kit/thumbs/flat.mjs` for a drawn game; 3D games compose themselves) and `python3 kit/thumbs/clip.py my-game` records `clip.mp4`, the moving preview. Every animation switches off for people who ask their device for less motion.

Search, favourites and "carry on playing" are kept in the player's own browser.

## Making new games
Everything the games share is in `kit/`. `kit/STYLE.md` has the look, the detailed prompts and the steps to build a new one.

## Turning a game into its own Android app
`node app/make-app.mjs <slug> <output folder>` (needs Node 24) makes a full Android project with real Google Play purchases and AdMob ads wired in, using Google's test ad IDs. Put real IDs in `app/apps.json` only for the store build. It also writes `products.csv`, the list to type into Play Console.

`python3 kit/qa/money.py <slug>` checks purchases, skips, the Pro Kit and the ad rules.
