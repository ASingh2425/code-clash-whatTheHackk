# नया क्या है? (Naya Kya Hai)

**A grandparent who has learned a chat app struggles each time an update changes the screen, which costs them wrong taps, accidental messages and the confidence to keep using their phone.**

Naya Kya Hai is a voice-first Hindi helper that compares the old and new screens without being told what changed, explains only the changes that affect buttons Dadaji actually uses, catches accidental taps, and circles the exact button to undo them.

**Live demo:** _add your Vercel link_ · **Demo video:** _add your video link_ · **Repo:** https://github.com/ASingh2425/code-clash-whatTheHackk

---

## Try it in one minute (no login)

1. **Build habits:** Tap a few buttons on the **Parivaar** practice phone (`Photo`, `Voice call`, etc.). It starts with sample 1-month usage counts (`Voice message 22`, `Photo 14`, `Voice call 9`) plus your taps.
2. **Play the app company:** Click **Now update the app**. Pick one of the three ready-made updates, or rename, move (top bar / bottom bar / `⋮` menu), remove, or add a custom button with a secret action (`Starts live audio`, `Posts to everyone`, `Sends a message`, or `Opens a page`).
3. **Release the update:** Click **Release the update**. The helper compares before/after screens, speaks aloud in Hindi, circles only relevant changes (one at a time), and skips buttons Dadaji never uses.
4. **Make a mistake:** Tap a newly added button (for example, `Voice chat`). The helper explains what happened and whether others can hear/see it, then circles the exit button (`Leave`, `Delete`, `Unsend`, or `Back`). Tap it, and the helper re-checks the screen before saying **“हो गया।”**
5. **Ask anytime:** Tap **मुझसे पूछिए** and ask by voice or text (for example, `"foto kaise bheju?"`), or switch the helper between **हिंदी** and **English**.

---

## How it works

```text
old screen ─┐
            ├─► diffScreens (src/diff.js) ─► rankForPerson by habits ─► speak + circle button
new screen ─┘                                       │
                          only what rules cannot know (new / renamed / mistake / ask)
                                                    ▼
                                      Gemini (api/helper.js) ─► safety checks ─► helper card
                                                    │ (if offline, slow, or no key)
                                                    ▼
                                       built-in fallback (src/words.js)
```

1. **Accessibility-style screen reading:** `snapshot()` in `src/app.js` reads only button metadata (`id`, `role`, `label`, `icon`, `region`, and normalized center `x`/`y` from `0` to `1`), status banners (`[data-status]`), and outgoing message count (`[data-own]`). Chat message text is never read or sent to any server.
2. **Deterministic change detection (`src/diff.js`):** Without stable IDs across versions, `matchNodes()` pairs old and new buttons using weighted similarity (`0.50` label Dice letter-pair similarity + `0.25` matching icon + `0.20` same-region closeness + `0.05` same role; accepted at `>= 0.5`). Changes are classified as `moved`, `renamed`, `gone`, or `new`, plus `trap` (a new button within `0.1` distance of an old button).
3. **Habit-based ranking:** `rankForPerson()` puts a **trap** on a used button first, followed by used buttons that are `gone`, `moved`, and `renamed`, then non-trap `new` buttons, ignoring unused buttons and capping output at 3 cards. Habits automatically carry over across renames (`carryHabits()`).
4. **Menu discovery & undo verification:** Missing buttons stay tracked so opening the `⋮` menu triggers `lookInMenu()` and announces **“मिल गया!”** when found. On unfamiliar taps, `whatHappened()` checks new status text, new buttons, and sent messages, circles the exit by rule (`Leave`/`End`/`Stop` → `Unsend`/`Undo`/`Delete` → `Back`/`Close`/`Cancel`), and `leave()` re-snapshots the screen before confirming **“हो गया।”**
5. **AI where rules stop (`api/helper.js`):** Calls Gemini REST (`gemini-3.5-flash-lite` with fallback `gemini-3.1-flash-lite`, configurable via `GEMINI_MODEL`, 6s timeout) with structured JSON schemas only for unknown new buttons, potential `sameAs` replacements, accidental tap summaries, and mixed Hindi-English questions.

---

## How it stays honest & safe

- **Basis shown on every card:** Each explanation displays whether it came from the screen (`स्क्रीन देखकर बताया`), a checked source (`जानकारी यहाँ से` from `src/notes.js`), a name-based guess (`नाम देखकर अंदाज़ा`), or uncertainty (`मुझे पक्का नहीं पता`, which adds a **“घर में किसी को बताएँ”** WhatsApp share button).
- **Strict server validation (`api/helper.js`):**
  - Rejects responses pointing to a button ID not on the screen or leaking internal node IDs (`n0`, `n3`, etc.).
  - Rejects empty replies, replies over 320 characters, or anything mentioning `OTP`, `PIN`, `password`, `CVV`, `UPI`, `ओटीपी`, `पासवर्ड`, or `पिन`.
  - Forces new-button explanations to `guess` unless a verified entry exists in `src/notes.js` (currently `Voice chat`, sourced from the [official WhatsApp blog](https://blog.whatsapp.com/voice-chat-on-whatsapp-audio-hangouts-for-groups-of-all-sizes)).
  - If Gemini and the deterministic exit rule disagree on the exit button, the rule wins.
- **Server & privacy limits:** `12 KB` request size cap, per-field truncation, ~30 requests/minute per-IP rate limit, zero database/storage, and user questions are never logged.

---

## Built for low-cost phones

- **Small footprint:** Plain HTML, CSS, and ES modules with no framework, no build step, and no web fonts — **18.89 KB gzipped** across all 11 frontend files.
- **Offline-ready:** `sw.js` caches the app shell for offline opening after the first visit, and `src/words.js` provides full Hindi/English rule-based fallback when there is no API key or no internet.
- **Accessible UI:** High-contrast deep navy + amber helper card (`#ffb300` reserved exclusively for the helper), ~20px helper text, `>= 44px` tap targets, visible keyboard focus, `prefers-reduced-motion` support, inline SVG icons (`src/icons.js`), and zero horizontal scrolling at `360px`.

---

## What is real and what is mocked

| Real | Mocked |
|---|---|
| Live screen diffing on any edit you make (`src/diff.js`) | The **Parivaar** chat app is our own stand-in, not WhatsApp |
| Live habit tracking from your taps on the phone | Dadaji's first month of habits (`22`, `14`, `9`) is sample data |
| Gemini Hindi/English answers (`api/helper.js`), safety checks, and offline fallback (`src/words.js`) | Calls, status posts, pages, and sent messages stay inside the demo |

> **Current boundary & next step:** This web demo does not yet run on top of WhatsApp or Facebook. Running across real Android apps requires an Android `AccessibilityService` to feed the same `{ id, role, label, icon, region, x, y }` node tree into `diff.js`, which is our next step.

---

## Benchmark & test results

`npm test` runs 13 unit/integration checks (`node --test`) plus `test/bench.js`, which generates **5,000 random updates** to synthetic screens where the ground truth is known:

| Change | All buttons matched | Not sure (safe) | Wrong match |
|---|---|---|---|
| Moved (`move`) | 100.0% | 0.0% | 0.0% |
| New icon (`redraw`) | 100.0% | 0.0% | 0.0% |
| Removed (`remove`) | 99.6% | 0.0% | 0.4% |
| Renamed (`rename`) | 68.3% | 31.7% | 0.0% |
| Moved and renamed (`move+rename`) | 23.3% | 76.1% | 0.6% |
| Renamed with a new icon (`rename+redraw`) | 19.5% | 79.9% | 0.6% |

*This tests our matcher on synthetic screens, not real WhatsApp releases. Short renames (especially with a new icon) are the weak spot; rather than risk a wrong guess, the matcher stays conservative (`<= 0.6%` wrong match) and hands unmatched pairs to Gemini.*

---

## Project files

```text
index.html            Page shell
styles.css            Mobile-first navy & amber UI (44px+ tap targets)
sw.js                 Service worker for offline opening
manifest.webmanifest  PWA manifest
icon.svg              App icon
server.js             Local dev server (not used by Vercel)
api/helper.js         Vercel serverless function: Gemini REST + input/output guards
src/diff.js           Pure screen diff, trap detection, habit ranking, whatHappened()
src/words.js          Offline Hindi & English templates, exit rules, local QA
src/notes.js          Fact-checked feature notes with official source URLs
src/icons.js          Inline SVG icons
src/voice.js          Web Speech API TTS & speech recognition (hi-IN / en-IN)
src/app.js            Practice phone, helper overlay, and 3-step judge controls
test/diff.test.js     Unit tests (node --test)
test/bench.js         5,000-run matcher benchmark
```

---

## Run locally & deploy

Requires **Node.js 20.12+** (zero npm dependencies to install).

```bash
cp .env.example .env    # optional: add GEMINI_API_KEY (app works offline without it)
npm start               # http://localhost:3000
npm test                # unit tests + 5,000-run benchmark
npm run bench           # benchmark only
```

### Deploy on Vercel
1. Import this repository in Vercel with Framework Preset **Other** (no build command or output directory needed).
2. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) under **Environment Variables**.
3. Deploy — Vercel serves the static frontend and `api/helper.js`.

---

## Tech used

Plain HTML, CSS, and JavaScript modules, Node.js built-in test runner (`node --test`), one Vercel serverless function, the Gemini REST API, and the browser Web Speech API (`hi-IN` / `en-IN`). Built with help from AI coding assistants.
