# Test report
Method: headless Chromium, local HTTP server, game served from a subdirectory. **Three.js and GLTFLoader were replaced by a small stand-in** (no CDN access), so game logic and UI were tested, **3D rendering was not**.

## Passed
Load/start · move · camera button switching · throw · pickup · target hit and score · pause/resume · track switch with missing MP3s · all 10 presents + Gift Hunter · penguin follows · Penguin's Best Friend · ornaments, tree lit + Christmas Star · boss starts · boss defeats an idle player · boss defeat awards Snowman Slayer (hits injected by script) · cabin stays shut below 80 points · restart resets · cabin opens after scoring by throwing · no uncaught page errors.
Positions were set by script (teleporting), not walked.

## Found and fixed
- First-person view faced backwards.
- Left/right movement was inverted.
- Third-person throws launched from the camera and flew over near targets.
- Restart left targets hit and snow piles gone.
- Pick Up disabled with full ammo, so the cabin couldn't be opened by button.
- Snow piles were finite (now respawn after 8 s).
- New geometry/material was made for every snowball (now reused).
The first test run failed on target hit and cabin opening (the throw bug); both passed after the fix.

## Not tested
Visual appearance and layout (desktop or phone) · real Three.js · frame rate · Safari, Edge, touch controls · audio playback with real files · first-person view by eye · Snow Angel and Christmas Complete unlocking through play · a full boss fight by a human (balance) · deployment.

## Limitations
No collision with scenery (as before). Progress and achievements reset on restart or reload. No graphics settings menu. Music controls are on the title and pause screens.

## Second round (390x740 touch viewport, same Three.js stand-in)
Passed: main buttons on screen, touch throw, Snow Angel by real throws, Christmas Complete (boss hits still injected), cabin closes by tap, no page errors.
Only 404: the MP3 not yet supplied (expected). Fixed: welcome message overlapped the village sign on phones.
This replaces the "Snow Angel and Christmas Complete" item under Not tested.
