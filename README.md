# Marco Pollo website

All text and links are in `content.json`. `node build.mjs` turns it into the finished website in `site/`
(needs Node 18+, nothing to install) and prints what is still missing.

**Add an episode** (example: season 1, episode 4)
1. Put its pages in `comics/s1e4/` as `00.jpg` (cover), `01.jpg`, `02.jpg`... JPG or PNG.
2. Optional: put a thumbnail at `comics/s1e4.jpg`.
3. Add the title to the first list under `seasons` in `content.json`.
4. Commit the change to `main`. GitHub rebuilds and publishes the site by itself in about a minute.

All of this can be done on github.com with "Add file" and the pencil button. If something is wrong
(a missing folder, a bad image), the Actions tab shows the error and the old version stays online.

**Change the welcome drawing:** replace `assets/welcome.jpg`.
**Add a character:** put the drawing at `characters/their-name.png` and add an entry with `"id": "their-name"`.
**Add something to Extras:** put the picture in `extras/` and add an entry under `extras` in `content.json`, for example
`{ "title": "Poster", "image": "poster.jpg", "text": ["A few words."], "link": "https://..." }`. Only `title` is required.
**Open the shop:** put its address in `shop.url`. The "Visit the shop" button appears by itself.
**Before going live:** set `url` to the final address (with `https://`), so search engines list it and shared links show a picture.

Font: Shantell Sans (SIL Open Font License). Icons: Simple Icons (CC0).
