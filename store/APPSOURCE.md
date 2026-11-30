# Publishing DhivAI on Microsoft AppSource

AppSource is Microsoft's add-in store. Once DhivAI is listed there, anyone can find it by searching "Dhivehi" in Word (**Home → Add-ins**) and install it with one click. Listing a free add-in costs nothing.

## Ready in this repository

| Item | Where |
|---|---|
| Manifest (validated by Microsoft's checker) | `https://bullmv.github.io/dhivai/manifest.xml`. Download it and upload it in Partner Center. |
| Store icon 300×300 | `assets/store/icon-300.png` |
| Privacy policy URL | `https://bullmv.github.io/dhivai/privacy.html` |
| Terms of use URL | `https://bullmv.github.io/dhivai/terms.html` |
| Support URL | `https://bullmv.github.io/dhivai/support.html` |
| Listing text | below |

## Steps

1. **Join the Microsoft 365 and Copilot program in Partner Center.** Go to <https://partner.microsoft.com/dashboard/microsoft-365-and-copilot/overview> and sign in with a Microsoft account. Registering as an individual is free. Microsoft checks your identity, which can take a few days.
2. **Create a new offer:** choose *Office add-in*, then name it **DhivAI**.
3. **Packages:** upload `manifest.xml`, downloaded from the link above.
4. **Properties:** category *Productivity* (also *Content Management*). Add the privacy, terms and support URLs from the table.
5. **Store listing:** use the text below, the 300×300 icon, and 1 to 5 screenshots.
6. **Testing notes:** paste the notes below so Microsoft's testers know how to check DhivAI.
7. **Submit.** Microsoft's review usually takes a few days. They test on Windows, Mac and the web.

### Screenshots (you need to take these in Word)

1366×768 PNG is recommended. Good ones to take:

1. A Dhivehi document with DhivAI open on the **Format** tab.
2. The **Insert** tab with a date and Rufiyaa amount in words.
3. **Spell** showing suggestions.
4. **Dictionary** with an official Radheef meaning (after signing in).
5. The **AI** tab improving a paragraph.

## Listing text

**Name:** DhivAI

**Short description (100 characters max):**
Free Dhivehi (Thaana) tools for Word: RTL, fonts, dates, spell check, Radheef dictionary and AI help.

**Description:**

DhivAI makes writing Dhivehi (ދިވެހި) in Microsoft Word easy. It is free and open source.

FORMAT
• Switch paragraphs to right-to-left (RTL) or left-to-right
• Apply Thaana fonts such as Faruma, MV Boli and MV Waheed
• Fix Dhivehi punctuation (، ؛ ؟), remove extra spaces, count words

INSERT
• Dates in Dhivehi, Gregorian and Hijri (Umm al-Qura)
• Rufiyaa amounts in words, in Dhivehi or English, cheque style
• Any number in words
• All inhabited islands of the Maldives, in Dhivehi or English
• Symbols like ﷲ and ﷺ

CONVERT
• Latin to Thaana (dhivehi → ދިވެހި) and Thaana to Latin
• Fix text typed with the Dhivehi keyboard switched off
• Arabic and Western digits

SPELL CHECK
• Dhivehi spell check with smart suggestions
• Optional official help from Radheef, the Dhivehi Academy's dictionary

DICTIONARY
• Word matches as you type
• Official meanings from Radheef, after signing in with a free Dhivehi ID

AI WRITING HELPER
• Improve, fix grammar, make formal, simplify, summarize
• Translate English ↔ Dhivehi, write official letters
• Uses your own free Google Gemini key, or Claude

OCR
• Turn photos and scans into Dhivehi text

Works offline for most tools. No account needed. Your documents stay in Word.

**Search keywords:** Dhivehi, Thaana, Maldives, ދިވެހި, Radheef, Faruma, RTL

## Notes for Microsoft's testers

DhivAI adds a "Dhivehi" tab with a "Dhivehi Tools" button that opens a task pane. No sign-in is needed for the core features:

1. Type or paste Dhivehi text, for example ދިވެހި ރާއްޖެ. Select it and click Format → "ދިވެހި · Right to left".
2. Insert → Date → "Gregorian" inserts today's date in Dhivehi.
3. Insert → Rufiyaa in words → type 1250.50 → "ދިވެހި".
4. Convert → type "dhivehi" in "Try it" to see ދިވެހި.
5. Spell → "Check spelling".

The AI tab needs the user's own Google Gemini API key (free at aistudio.google.com/apikey). The Dictionary's official Radheef meanings need a free Dhivehi ID from the Dhivehi Academy. Both are optional.
