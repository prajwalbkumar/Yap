# Yap games prototype

Both games now run on the [homepage](http://127.0.0.1:4173/) with `npm run dev`. The shared game source is in [site/games](../site/games). To preview the same games separately without the greeting, run these commands from the repo root.

    npm run build
    node prototype/build.mjs
    python3 -m http.server 4174 --bind 127.0.0.1 --directory .cache/games

Open [the prototype](http://127.0.0.1:4174/dunk-me.html). The preview uses the real homepage, sticker and text controls. It skips the greeting, idle performance and now-playing request. Re-run the second command after editing a game.

- **Yap** returns to reading with the original slingshot.
- **Hoops** is available on a wide desktop with a mouse. Pull the sticker away from the hoop and release. Hitting a word breaks the text. Restore it using the bottom button.
- **Darts** works with a mouse or touch. On desktop, drag up to lift the dart and sideways to line up the sight. The dotted path shows where the dart will travel. A red cross marks a collision with a word. Hitting text spends a dart and scatters the words. Use **Restore text** to continue. On phones, drag the bottom control to aim directly at the board. Release to throw, or use the arrow keys and Enter. Press Escape to cancel your aim or exit Darts.

Each game has five tries. Switching games keeps the round and the best score for this tab.
