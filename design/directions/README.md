# Three directions for the new site

Working drafts of the whole site, built from the same content. One will be ported to the app; this folder goes away then.

Build: `node --import tsx design/directions/build.mts OUT_DIR`, then serve `OUT_DIR`. Fonts go in `OUT_DIR/fonts`
(`rubik`, `geologica` and `literata`, each as `NAME-latin.woff2` and `NAME-cyrillic.woff2`).

| | Idea | Menu |
|---|---|---|
| `a` | One day, six suns. A thing lives at the hour it is used | Things, Notes, About me, Shop |
| `b` | Every page is one object to operate, in its own colour | A tray of things below, Notes, Me, Shop above |
| `c` | One paragraph. Its phrases open the things they name | A sentence |

- A new thing is one file in `content/things/`. Its page, its place in the menu and the list follow from it.
- A new look is one file: `tokens.css` in the direction's folder holds the colours, type sizes, spaces and radii. A few object sizes still sit in `style.css`; the port moves them.
