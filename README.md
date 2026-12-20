# Videa letöltő

Egyszerű weboldal (GitHub Pages) videa.hu videók letöltéséhez: beilleszted a linket, és megkapod a közvetlen MP4/WebM letöltési linkeket minden elérhető minőségben.

## Fájlok

| Fájl | Mire való |
|---|---|
| `index.html` | A weboldal |
| `videa.js` | A videa lejátszó titkosított adatának visszafejtése, a források kinyerése |
| `worker.js` | Kis proxy a Cloudflare Workers-hez (lásd lent, miért kell) |

## Miért kell proxy?

A videa.hu nem küld CORS-fejlécet, ezért a böngésző nem engedi, hogy egy másik oldal (pl. `*.github.io`) közvetlenül lekérje az adatait. A `worker.js` egy pici, ingyenes Cloudflare Worker, ami **csak** a `videa.hu/player` címeket engedi át, más oldalt nem.

## Telepítés

### 1. Proxy (Cloudflare Worker, ingyenes)
1. Regisztrálj vagy lépj be a https://dash.cloudflare.com oldalon.
2. **Workers & Pages** → **Create** → **Create Worker** → adj neki nevet (pl. `videa-proxy`) → **Deploy**.
3. **Edit code** → töröld a mintakódot, másold be a `worker.js` tartalmát → **Deploy**.
4. Jegyezd fel a címét, pl. `https://videa-proxy.valami.workers.dev`.

### 2. Weboldal (GitHub Pages)
1. Hozz létre egy új, nyilvános repót GitHubon (pl. `videa-letolto`).
2. Töltsd fel az `index.html`, `videa.js` (és ha akarod a `worker.js`, `README.md`) fájlokat (**Add file → Upload files**).
3. **Settings → Pages** → *Source*: **Deploy from a branch**, *Branch*: `main` / `/ (root)` → **Save**.
4. Pár perc múlva elérhető: `https://<felhasználónév>.github.io/videa-letolto/`.

### 3. Proxy cím megadása
- Az oldalon nyisd le a **Beállítás: proxy cím** részt, írd be a Worker címét, és **Mentés** (a böngésző megjegyzi), **vagy**
- írd be fixen az `index.html`-ben: `const DEFAULT_PROXY = 'https://videa-proxy.valami.workers.dev';`, így mindenkinek működik beállítás nélkül.

## Használat
Másold be a linket (pl. `https://videa.hu/videok/.../...-QfiOh8uCkriYp3qn`), majd **Keresés** → **Letöltés**.
Ha a videó lejátszásra nyílik meg: jobb klikk → *Videó mentése másként…*.
Közvetlen link is működik: `https://<oldal>/?v=QfiOh8uCkriYp3qn`.

A letöltési linkek kb. egy napig érvényesek. Csak olyan videót tölts le, amihez jogod van.
