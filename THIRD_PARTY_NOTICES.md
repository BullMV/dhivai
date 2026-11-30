# Third-party notices

DhivAI's own code is MIT licensed (see LICENSE). It bundles the following third-party material.

## Noto Sans Thaana font — `assets/fonts/`
Copyright 2022 The Noto Project Authors. Licensed under the SIL Open Font License 1.1; full text in `assets/fonts/OFL.txt`.

## Inhabited islands list — `src/data/islands.js`
Converted from `islands.csv` in https://github.com/judiciarymv/dhivehi-data

```
MIT License

Copyright (c) 2022 Department of Judicial Administration, Republic of Maldives

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Dhivehi word list — `src/data/dhivehi-words.txt`
Extracted from `Dhivehi.dic` in https://github.com/siyamex/Dhivehi-Spell-Checker-Database

```
MIT License

Copyright (c) 2026 Basheyo Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```

## Tesseract OCR engine — `src/vendor/tesseract/`
Bundled so OCR works offline. Unmodified files from npm:
- `tesseract.min.js`, `worker.min.js` — tesseract.js 5.1.1, Apache License 2.0. Licence text: `src/vendor/tesseract/LICENSE-tesseract.js.txt`.
- `core/*.wasm.js` — tesseract.js-core 5.1.1 (Tesseract OCR compiled to WebAssembly), Apache License 2.0. Licence text: `src/vendor/tesseract/core/LICENSE.txt`.
- `lang/div.traineddata.gz`, `lang/eng.traineddata.gz` — the `4.0.0_best_int` files from @tesseract.js-data/div and @tesseract.js-data/eng 1.0.0 (MIT). These are built from the tesseract-ocr/tessdata models, which are Apache License 2.0.

## Loaded at runtime (not bundled)
- **Radheef**, © The Academy of Dhivehi Language. The Dictionary tab opens app.radheef.mv in your browser. After you sign in with your own Dhivehi ID, it shows official answers from mcp.radheef.io under the Radheef access terms (https://radheef.io/terms). Answers are shown exactly as supplied, with attribution, and are never stored or bundled.
- **dhivehi.mv** — the Dictionary tab can open dhivehi.mv's dictionary, and the Font card links to its fonts page. These are plain links: no dhivehi.mv content or service is used inside DhivAI.
- **radheef.online** — the Dictionary tab and the spell-check links open this independent Dhivehi dictionary's own pages. None of its content is copied into DhivAI.
- **Office.js** from appsforoffice.microsoft.com (Microsoft). It is not bundled because its licence is Microsoft's own and Microsoft requires loading it from its CDN. After the first online use, the offline cache keeps the copy in your own browser storage.
- Fonts such as Faruma, MV Boli and MV Waheed are **not** bundled. DhivAI only refers to them by name; they must already be installed on your computer.
