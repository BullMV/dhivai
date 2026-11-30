# Resources and licenses

DHIVAI is free and open source (MIT). It only bundles code or data that carries a permissive license (MIT, Apache-2.0, BSD, OFL, CC0). Repos that are GPL or have no license are listed under **Reference only**: nothing from them is copied into this project.

The keyboard map, number-to-words, Dhivehi dates and Thaana↔Latin transliteration in `src/thaana.js` are written from scratch for this project.

## Bundled or planned for bundling

| Resource | License | Copyright | Used for |
|---|---|---|---|
| [Noto Sans Thaana](https://github.com/notofonts/thaana) | SIL OFL 1.1 | Google / Noto project | Bundled UI font for the taskpane (`assets/fonts/`). OFL text shipped next to the fonts. |
| [alee-ibrahim/dhivehi-speller-office](https://github.com/alee-ibrahim/dhivehi-speller-office) | MIT | (c) 2026 Alee Ibrahim | Spell-checker word list and DBA spelling rules (stage 4). |
| [alee-ibrahim/dhivehi-rules](https://github.com/alee-ibrahim/dhivehi-rules) | MIT | (c) Alee Ibrahim | Upstream of the speller data above; same notice applies. |
| [siyamex/Dhivehi-Spell-Checker-Database](https://github.com/siyamex/Dhivehi-Spell-Checker-Database) | MIT | (c) 2026 Basheyo Contributors | Second word list / suffix table for spell check (stage 4). |
| [judiciarymv/dhivehi-data](https://github.com/judiciarymv/dhivehi-data) | MIT | (c) 2022 Department of Judicial Administration, Maldives | Island names in Thaana + English (island picker). |
| [wisam87/mv-directory](https://github.com/wisam87/mv-directory) | MIT | (c) 2020 Mohamed Wisam | Atolls, banks, countries lists. |
| [jawish/maldives-geo](https://github.com/jawish/maldives-geo) | MIT | (c) 2015 Jawish Hameed | Atoll boundaries (optional). |
| [Dharisd/DhivehiML](https://github.com/Dharisd/DhivehiML) | Apache-2.0 | Dharisd | Reference corpus / NLP ideas. |
| [mismaah/dhivehi_nlp](https://github.com/mismaah/dhivehi_nlp) | MIT | (c) 2020 Mismaah Abdulla | Stemming / tokenising ideas, dictionary data (stage 4). |
| [HassanIyan/thaana-faker](https://github.com/HassanIyan/thaana-faker) | MIT | (c) 2023 Hassan Iyan Abdul Raheem | Thaana sample text for tests / lorem ipsum. |
| [aharen/laravel-money](https://github.com/aharen/laravel-money) | MIT | (c) 2016 Ahmed Khusaam | Cross-check for Rufiyaa-in-words output (no code copied). |
| [mbting/basfoiy](https://github.com/mbting/basfoiy) | MIT | (c) 2014 Ibrahim Naeem | Dictionary schema idea only (repo has no data). |
| [Tesseract.js](https://github.com/naptha/tesseract.js) | Apache-2.0 | Project contributors | Offline OCR fallback, loaded from CDN at runtime. |

When a stage actually ships data from one of these, its full license text goes into `THIRD_PARTY_NOTICES.md`.

## External services (user brings their own key, nothing hosted by us)

| Service | Cost | Used for |
|---|---|---|
| Google AI Studio (Gemini) | Free tier | AI writing helper (default) and Thaana OCR from images |
| Anthropic Claude API | Paid, optional | AI writing helper (alternative) |
| Google Cloud Vision | Free monthly quota | OCR (optional) |

Keys are stored only in the user's own Office/browser storage and sent only to that provider.

## Fonts referenced by name only (not shipped)

Faruma, MV Boli, MV Waheed, etc. are applied by name if the user has them installed. We do not redistribute them.

## Reference only (not copied: GPL or no license)

- naxeem/thaana-transliterator (GPL)
- TinoDidriksen/spellers (GPL)
- yashau/fonts.mv (no license asserted)
- Sofwath/* (no license)
- jawish/jtk, jawish/thaana_date_php, jawish/thaana_conversions_php (no license)
- Dharisd/dhivehi-ner, Dharisd/prayerTimesAlert (no license)
- kudanai/pythaana, kudanai/mv-wordlist (no license)
- ajaaibu/thaanaKeyboard, ajaaibu/thaanadate (no license)
- aharen/thaana-keyboard (no license)
- ashraq1455/DhivehiTTS-http (no license)
- baraveli/thaana-lorem (no license)
- dash8x/Thaana-Dataset (skipped, 43 MB)
