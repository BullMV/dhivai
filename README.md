# DhivAI — free Dhivehi tools for Microsoft Word

A free, open-source (MIT) Word add-in for writing Dhivehi (ދިވެހި). It adds a **Dhivehi** tab to Word's ribbon that opens the DhivAI panel.

## Features

| Tab | What it does |
|---|---|
| **Format** | Switch paragraphs to RTL or LTR. Apply a Thaana font (Faruma, MV Boli, MV Waheed …) and size. Fix Dhivehi punctuation (، ؛ ؟). Remove extra spaces. Count words. |
| **Insert** | Insert today's date or any date in Gregorian (ނޮވެމްބަރު) or Hijri (ޖުމާދަލްއާޚިރާ), with the weekday and the މ./ހ. year suffix. Write **Rufiyaa amounts in words** in Dhivehi or English (cheque style); you can type the amount or select a number in the document. Insert any number in words. Insert any of the 189 inhabited islands in Dhivehi or English (e.g. ކ. މާލެ). A symbols palette (ﷲ ﷺ ، ؟ …). |
| **Convert** | Turn Latin into Thaana (*dhivehi raajje* → ދިވެހި ރާއްޖެ) or Thaana into Latin. Fix text typed while the Dhivehi keyboard was off, key by key. Switch between Arabic and Western digits. |
| **AI** | A free Dhivehi writing helper. Improve writing, fix spelling and grammar, make text formal, simplify, summarize, translate English ↔ Dhivehi, turn notes into an official letter, or write something new. |
| **OCR** | Turn a photo or scan into Dhivehi text. Uses Gemini, Claude or Google Cloud Vision with your own key, or free Tesseract with no key. |
| **Spell** | Dhivehi spell check against a 90,000-word list. Unknown words are highlighted, with at least 4 suggestions each. Clicking one replaces the word everywhere and opens it on Radheef. |
| **Read aloud** (optional) | Reads selected Dhivehi text aloud, with numbers, dates and Rufiyaa spelled out. Needs a Dhivehi voice server you run yourself (see below). |
| **Dictionary** | As you type, matching words appear instantly. Choose a source: the official [Radheef](https://radheef.mv) by the Dhivehi Academy, [radheef.online](https://www.radheef.online) or [dhivehi.mv](https://dhivehi.mv/tools/dictionary/). Sign in with a free **Dhivehi ID** to see the Academy's official meanings right in the panel and get official spelling help in Spell. |

## Official Radheef (optional sign-in)

DhivAI can use the official Radheef service of The Academy of Dhivehi Language ([mcp.radheef.io](https://mcp.radheef.io/mcp)). Each person signs in with their own free Dhivehi ID. DhivAI registers itself as that person's agent, using OAuth with PKCE, and keeps their token only in their own add-in. There is no shared key and no DhivAI server.

- **Dictionary → Academy:** official matches as you type, and official meanings shown exactly as the Academy wrote them, credited "Radheef — The Academy of Dhivehi Language".
- **Spell:** checks flagged words against the official dictionary and adds official close words. It does this automatically for the first 8 words only, to respect the daily allowance.

DhivAI follows the [Radheef access terms](https://radheef.io/terms): one lookup at a time, only when you ask, nothing stored, and Radheef's wording never changed. Code: `src/radheef.js` and `src/auth.html`.

## Offline

DhivAI saves itself for offline use the first time you open it with internet. After that, these work with **no internet**:
- Format: RTL/LTR, fonts and clean-up
- Insert: dates, Hijri, Rufiyaa and number words, islands and symbols
- Convert
- Spell check (the full 90,000-word list and suggestions)
- Dictionary word matching
- OCR with the built-in Tesseract engine

When you're offline, an orange bar appears at the top. These features need internet:
- The **AI helper**.
- **Gemini, Claude or Vision OCR**. Auto mode switches to the built-in engine on its own.
- **Radheef meanings**. The matching words still show, and the meaning loads when you're back online.

Offline Thaana OCR is much less accurate than Gemini OCR: it is a rough draft that you will need to correct. English OCR offline works well.

For the most reliable offline use, keep `npm start` running locally or host DhivAI on HTTPS. The offline cache relies on Word's built-in web view supporting service workers. Windows Word (WebView2) does. Mac Word may not, in which case use the local server.

**No server and no accounts.** AI and OCR requests go straight from Word to the provider you choose, using your own key. The key is stored only on your computer.

## Get a free AI key (Gemini)

1. Open **https://aistudio.google.com/apikey** and sign in with a Google account.
2. Click **Create API key** and copy it.
3. In DhivAI, open the **AI** tab, paste the key and click **Save**.

The free tier is enough for everyday writing. If you would rather use Claude, open **AI → AI options**, choose *Anthropic Claude* and paste a key from console.anthropic.com (Claude keys are paid).

## Read aloud (optional voice)

No free Dhivehi voice is built into browsers or Word, and the only Dhivehi voice models (from Dhivehi.ai) have no licence, so DhivAI can't include one. If you want to hear Dhivehi, run a voice server on your own computer:

1. Follow the setup in [DhivehiTTS-http](https://github.com/ashraq1455/DhivehiTTS-http). It needs Python and the Dhivehi.ai models, which you download yourself from [DhivehiAI/TTS-Demos](https://github.com/DhivehiAI/TTS-Demos).
2. Start it. It listens at `http://localhost:8000`.
3. In DhivAI, open **Format → Read aloud → Voice setup**, enter `http://localhost:8000`, choose a voice and click **Test**.

Then use **🔊 Read selection** on the Format tab, or **🔊** in the Dictionary. Because the server runs on your computer, this also works offline. DhivAI turns numbers, dates, percentages, Rufiyaa amounts and English words into Dhivehi words before sending text, since the models can't read digits. Other voice servers work with an address template such as `https://example.com/tts?q={text}&v={voice}&s={speed}`.

## Install (developer sideload)

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
```

```bash
npm run certs
```

```bash
npm start
```

`npm run certs` installs a trusted localhost HTTPS certificate. It asks for your password once. `npm start` serves the add-in at `https://localhost:3000`. Keep that terminal open while you use Word.

### Mac

```bash
mkdir -p ~/Library/Containers/com.microsoft.Word/Data/Documents/wef && cp manifest.xml ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/
```

Restart Word. Go to **Insert → Add-ins → My Add-ins**, then choose **DhivAI Dhivehi Tools** from the developer add-ins. A **Dhivehi** tab appears.

### Windows

1. Put `manifest.xml` in a folder and share it on the network (right-click → Properties → Sharing).
2. In Word, go to **File → Options → Trust Center → Trust Center Settings → Trusted Add-in Catalogs**.
3. Add the share path (`\\YOUR-PC\folder`), tick **Show in Menu**, then restart Word.
4. Go to **Insert → My Add-ins → Shared Folder → DhivAI**.

### Word on the web

Go to **Insert → Add-ins → My Add-ins → Upload My Add-in** and choose `manifest.xml`. `npm start` must be running on the same computer.

### Publishing for everyone (free, GitHub Pages)

This repository deploys itself to GitHub Pages. No local server or certificate is needed for users.

1. Create an **empty public repository** on github.com, for example `dhivai`. Don't add a README.
2. Push this folder to it, replacing `YOUR-NAME` with your GitHub username:
   ```bash
   git remote add origin https://github.com/YOUR-NAME/dhivai.git
   git push -u origin main
   ```
3. On GitHub, open the repository's **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab and wait for "Deploy DhivAI to GitHub Pages" to finish (about a minute). If it ran before step 3 and failed, click **Re-run all jobs**.

The site is then live at `https://YOUR-NAME.github.io/dhivai/`, with:
- a home page with install steps
- the ready-to-install manifest at `https://YOUR-NAME.github.io/dhivai/manifest.xml`, already pointing at the hosted add-in
- a privacy page at `/privacy.html`

Every later push to `main` runs the tests and redeploys. Remember to bump `VERSION` in `src/sw.js` so users get the update.

To build the site yourself, run `node scripts/build-site.js https://your-address`. The output goes to `_site/`.

## Fonts

DhivAI bundles **Noto Sans Thaana** (SIL OFL) for its own panel. It applies other fonts **by name only**. Faruma and MV Boli usually come with Windows. Install any other font you want to use yourself.

## Develop

```bash
npm test
```

For a quick look at the panel in a normal browser (Word features are disabled there):

```bash
HTTP=1 PORT=3100 node server.js
```

Then open http://localhost:3100/src/taskpane.html.

| File | Purpose |
|---|---|
| `src/thaana.js` | Transliteration, phonetic keyboard, number and Rufiyaa words, Gregorian and Hijri dates. Works in Node and the browser, and is tested in `test/`. |
| `src/word.js` | Word API helpers. RTL and fonts are applied by editing the selection's OOXML (`w:bidi`, `w:rtl`, `w:rFonts w:cs`). |
| `src/ai.js`, `src/ocr.js`, `src/spell.js` | AI helper, OCR and spell check. |
| `src/tts.js` | Read aloud through the user's own voice server. |
| `src/radheef.js`, `src/auth.html` | Official Radheef sign-in (Dhivehi ID) and lookups. |
| `src/sw.js` | Offline cache. **Bump `VERSION` in it whenever you change files**, so users get the update. |
| `src/vendor/tesseract/` | Bundled offline OCR engine and Dhivehi/English data. |
| `src/taskpane.*` | The panel UI. |

The Hijri date uses the Umm al-Qura calendar when Word's browser supports it, and an arithmetic calendar otherwise. If the local moon sighting differs, use **Insert → Date → Options → Hijri adjustment**.

## Licenses

DhivAI's code is MIT licensed. The bundled data and font licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and research notes are in [RESOURCES.md](RESOURCES.md).
