# Smogbloom (CrazyGames edition of Overgrowth)

A separate copy of Overgrowth packaged for CrazyGames. Nothing here is served on verdantarcade.com
(`portal` is listed in `.assetsignore`), and changes to `js/games/overgrowth.js` don't reach it.

`game/` is the whole upload: zip its contents with `index.html` at the top level. There is no build step.

    cd portal/smogbloom/game && zip -r ../smogbloom.zip .

How it differs from the site version:

- New name, because "Overgrowth" is an existing Steam game and CrazyGames asks for names that can't be confused.
- `portal.js` is the only file that talks to the CrazyGames SDK: loading and gameplay events, saves (Data module),
  the platform mute setting, and a midgame ad request between runs. Without the SDK the game still runs and saves locally.
- `icons.js` replaces emoji with drawn icons, since older devices are missing some emoji.
- No accounts, crash reports, outside links, fullscreen button or other requests. Fonts are bundled.
- Text is at least 11 px in CrazyGames' smallest frame (800x450). New players start straight in a run.
- Escape is unused (it leaves fullscreen); P pauses.

In the submission form, "Progress Save" has to be on, or saves stay on the player's device only.
