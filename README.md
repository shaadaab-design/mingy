# Snowball Showdown V2
## Run it
You need a modern browser, internet (Three.js 0.170 loads from jsDelivr) and Python 3 (python.org).
1. Right-click the ZIP → Extract All.
2. Open a terminal in the `Snowball-Showdown-V2` folder (the one with index.html).
3. Run `python -m http.server 8000` (Mac: `python3`).
4. Open http://localhost:8000. Do not double-click index.html.

## Play
You start with no snowballs: walk into a glowing snow pile, then hit the 8 snowmen. Three of them run away when you look at them.
WASD or arrows move · Shift run · hold left mouse and drag to look · Space throw · C camera · E pick up/use · Esc pause.
- Walk into presents and ornaments. Press E near the big tree to hang ornaments.
- Next to the penguin, press F (or tap "Pet penguin") to pet it.
- Boss: go to the giant snowman (south-east of the big tree) and press E. It swells before attacking. Snowballs refill during the fight.
- Cabin: earn 80 points, go to it, press E.

## Personalise
Edit `js/config/personalisation.js` in any text editor, save, refresh.

## Music
Add files you have permission to use as `assets/audio/season-of-love.mp3` and `assets/audio/oh-dandelion.mp3` (exact lowercase names). If you publish them, you need the right to distribute them.

## Troubleshooting
- Stuck loading or blank: use the local server and check your connection.
- Changes not showing: hard refresh (Ctrl+Shift+R).
- No music: check file names, then press ▶.
- Slow: close other tabs and shrink the window.

## GitHub Pages
1. Sign up at github.com.
2. New repository → name it → Public → Create.
3. "uploading an existing file" → drag in the CONTENTS of the folder (index.html must be at the root) → Commit. If `.nojekyll` is missed, add it with Add file → Create new file.
4. Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
5. After a few minutes the URL appears there: https://USERNAME.github.io/REPO/
6. To update: Add file → Upload files → Commit.

A public site and repository expose your personal messages to anyone.

## Cloudflare Pages (alternative)
dash.cloudflare.com → Workers & Pages → Create → Pages → upload the folder (direct upload) or connect the GitHub repo, with no build command and output directory `/`.
