# Ute Office
Free quote maker, invoice maker and job calculators for Australian tradies.

- Build: `node build.mjs` makes `dist/`. Upload that folder to any static host.
- Check: `node test.mjs` (the sums), then `python3 -m http.server 8200 -d dist` and `python3 check.py` (every page).
- Calculators: sums are in `static/sums.js`, words are in `build.mjs`.

## Switching on the money (`money.json`, then build again)
- `url`: the site's web address. Turns on the sitemap.
- `contact`: an email to show on the About and Privacy pages.
- `ads.client` and `ads.slot`: the AdSense publisher ID (`ca-pub-...`) and ad unit number. Makes `ads.txt` and updates the privacy page too.
- `partners[].url`: your own referral link from MYOB, Xero or BizCover. Each offer stays hidden until its link is filled in, and is always labelled as a paid link.

In AdSense, turn on Google's consent message under Privacy & messaging before showing ads to visitors from Europe or the UK.
