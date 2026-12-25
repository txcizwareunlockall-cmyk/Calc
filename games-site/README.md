# Games website

Every game lives in `games/<name>/`. The home page (`index.html`) lists them all, newest first.

- Add or update a game: `node add-game.mjs path/to/finished-game my-game --name "My Game" --blurb "One line" --colour "#ff5533" --cover picture.jpg`
- Change the site's name or tagline: edit `site.json`, then `node build.mjs`
- Remove a game: delete its folder in `games/`, then `node build.mjs`
- Put it online: upload this whole folder to any static host. No server is needed.

## Making new games
Everything the games share is in `kit/`. `kit/STYLE.md` has the look, the detailed prompts and the steps to build a new one.
