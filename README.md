<div align="center">

<img src="icon.svg" alt="Naya Kya Hai icon" width="72" height="72" />

# नया क्या है? (Naya Kya Hai)

**A grandparent who has learned a chat app struggles each time an update changes the screen, which costs them wrong taps, accidental messages and the confidence to keep using their phone.**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-1c2b4a?style=flat-square)](package.json)
[![Dependencies](https://img.shields.io/badge/Dependencies-0-17693f?style=flat-square)](package.json)
[![Bundle Size](https://img.shields.io/badge/Frontend-19.6_KB_gzip-2f4f8f?style=flat-square)](styles.css)
[![Tests](https://img.shields.io/badge/Tests-13%2F13_passing-17693f?style=flat-square)](test/diff.test.js)
[![AI](https://img.shields.io/badge/AI-Gemini_Flash--Lite-ffb300?style=flat-square)](api/helper.js)
[![PWA](https://img.shields.io/badge/Offline-PWA_%2B_Hindi_Fallback-5b6780?style=flat-square)](sw.js)

**Live demo:** [code-clash-what-the-hackk.vercel.app](https://code-clash-what-the-hackk.vercel.app/) · **Demo video:** [Google Drive](https://drive.google.com/file/d/1bg-SQ8VGxJO4V4AJTY8HWdpHZqHCXdUS/view?usp=sharing) · **GitHub:** [ASingh2425/code-clash-whatTheHackk](https://github.com/ASingh2425/code-clash-whatTheHackk)

</div>

---

> [!IMPORTANT]
> **Zero setup for Dadaji:** He never takes a screenshot, writes a prompt, or learns an AI tool. The helper speaks first in calm, respectful Hindi (`आप`), circles the exact button, and keeps quiet about features he never uses.

## Visual Walkthrough

| 1. Learn Dadaji's Habits | 2. Play the App Company | 3. Catch Traps First |
| :---: | :---: | :---: |
| <img src="docs/step1-desktop.png" alt="Practice phone and sample habits" width="280" /> | <img src="docs/step2-editor.png" alt="Judge update editor" width="280" /> | <img src="docs/step3-trap.png" alt="Trap circled with note source" width="280" /> |
| *Parivaar stand-in app + sample taps (`Voice message 22`, `Photo 14`, `Voice call 9`)* | *Pick 3 presets or move, rename, remove, or add custom buttons with secret actions* | *Spots a trap (`Voice chat` over old `Voice call` spot) with source link* |

| 4. Wrong Tap → Circled Exit | 5. Missing Button → 3-Dots Hint | 6. Ask Anytime & Mobile 360px |
| :---: | :---: | :---: |
| <img src="docs/step4-accident-undo.png" alt="Accident alert circling Leave" width="280" /> | <img src="docs/step5-menu-found.png" alt="Missing button hint circling More" width="280" /> | <img src="docs/mobile-360.png" alt="Mobile 360px responsive view" width="160" /> <img src="docs/ask-photo.png" alt="Ask panel circling Photo" width="220" /> |
| *Explains live audio & circles `Leave`; verifies screen is clear before `"हो गया"`* | *Circles `More` (`⋮`) + WhatsApp family share when unsure; says `"मिल गया!"` on open* | *Zero sideways scroll at `360px`; `"foto kaise bheju?"` circles `Photo`* |

---

## Live Architecture & Workflows

### 1. Screen Comparison & Habit-Ranked Explanation Flow

```mermaid
flowchart LR
    A["Old Screen Snapshot<br/>{id, role, label, icon, region, x, y}"] --> C["diffScreens()<br/>src/diff.js"]
    B["New Screen Snapshot<br/>(no change log given!)"] --> C
    C --> D{"Classify Changes"}
    D -->|trap <= 0.1| E["rankForPerson()<br/>Trap > Gone > Moved > Renamed > New"]
    D -->|moved / renamed / gone| E
    E --> F{"Needs AI?"}
    F -->|Moved / Renamed / Gone| G["Deterministic Hindi<br/>src/words.js (screen)"]
    F -->|New / Unknown / SameAs?| H["Gemini Flash-Lite<br/>api/helper.js"]
    H -->|Validates JSON & Rules| I["Speak Hindi (hi-IN)<br/>+ Pulse Amber Ring"]
    G --> I
    H -->|Offline / Timeout / Blocked| G
```

### 2. Accidental Tap & Verified Recovery Sequence

```mermaid
sequenceDiagram
    actor Dadaji
    participant Phone as Practice Phone (src/app.js)
    participant Diff as whatHappened() + findExit()
    participant API as api/helper.js (Gemini + Guardrails)

    Dadaji->>Phone: Taps unfamiliar button (e.g. "Voice chat")
    Phone->>Diff: Compare before & after snapshots
    Diff-->>Phone: New status ("You are live..."), exit rule = "Leave"
    Phone->>API: POST /api/helper {mode: "accident", pressed, texts, nodes}
    API-->>Phone: Calm Hindi explanation (rule overrides AI if exitId differs)
    Phone->>Dadaji: Speaks warning + circles "Leave"
    Dadaji->>Phone: Taps circled "Leave"
    Phone->>Diff: Re-snapshot screen to verify exit button is gone
    Diff-->>Dadaji: Speaks "हो गया। वह अब स्क्रीन से हट गया है।"
```

### 3. Honest AI & Safety Decision Gate

```mermaid
flowchart TD
    Q["AI Output (api/helper.js)"] --> C1{"Valid text?<br/>(<=320 chars, no OTP/PIN/UPI,<br/>no leaked node ID like n3)"}
    C1 -->|No| FB["Drop AI & use offline<br/>src/words.js"]
    C1 -->|Yes| C2{"Button ID exists<br/>on current screen?"}
    C2 -->|No| FB
    C2 -->|Yes| C3{"Mode = update<br/>new button?"}
    C3 -->|Checked note in src/notes.js| N["basis = 'note'<br/>(links official source)"]
    C3 -->|No checked note| G["Force basis = 'guess'<br/>or 'unsure'"]
    C2 -->|accident / ask| R{"Rule findExit()<br/>vs AI exitId"}
    R -->|Agree or no local rule| S["basis = 'screen' / 'unsure'"]
    R -->|Disagree| W["Rule wins (findExit)"]
```

---

## Try It in 60 Seconds (No Login)

<details open>
<summary><strong>Step-by-step Judge Flow</strong> (click to collapse)</summary>

1. **Tap a few buttons on the phone** (`Photo`, `Voice call`, etc.) — these increment Dadaji's habits on top of the 1-month sample data (`Voice message 22`, `Photo 14`, `Voice call 9`).
2. **Click `Now update the app`** and pick one of 3 ready-made updates — or customize any button's name, bar (`Top bar`, `Bottom bar`, `Inside ⋮ menu`, `Removed`), or add a new button (`Zorb`) with one of 4 secret actions:
   - `Starts live audio` (exit: `Leave`)
   - `Posts to everyone` (exit: `Delete`)
   - `Sends a message` (exit: `Unsend`)
   - `Opens a page` (exit: `Back`)
3. **Click `Release the update`** — the helper compares the two screens live without being told your edits, skips buttons he never uses, and speaks in Hindi while pulsing an amber ring around the button.
4. **Tap the new button by "mistake"** — the helper explains whether others can hear/see it, circles the exit button, and re-snapshots the screen after you exit before confirming `"हो गया।"`.
5. **Tap `मुझसे पूछिए`** — ask by voice (`hi-IN` / `en-IN`) or type `"foto kaise bheju?"` anytime.

</details>

<details>
<summary><strong>Sample Real Hindi Gemini Outputs Tested via <code>api/helper.js</code></strong></summary>

| Mode | Scenario | Hindi Response Returned | Basis |
|---|---|---|---|
| `update` | `Voice chat` added | `"यह 'Voice chat' बटन ग्रुप के अंदर लाइव ऑडियो शुरू करने के लिए है। इसे शुरू करने से किसी को घंटी नहीं बजती, और लोग अपनी मर्ज़ी से जुड़ सकते हैं।"` | `note` |
| `update` | `Share media` replaces `Photo` | `"यह 'Share media' बटन पुरानी फोटो भेजने वाले बटन की तरह ही है। शायद इससे आप फोटो या वीडियो भेज पाएंगे।"` | `guess` (`sameAs: g0`) |
| `update` | Unknown custom `"Zorb"` | `"मुझे पक्का नहीं पता कि \"Zorb\" क्या करता है। अगर आपको इसकी ज़रूरत नहीं है, तो आप इसे छोड़ सकते हैं।"` | `unsure` |
| `accident` | Tapped `MsgMe` (sent to 3) | `"गलती से तीन लोगों को संदेश चला गया है, वे इसे पढ़ सकते हैं। आप इसे हटाने के लिए \"Unsend\" बटन दबाएं।"` | `screen` |
| `ask` | `"foto kaise bheju?"` | `"फोटो भेजने के लिए नीचे दिए गए \"Photo\" बटन को दबाइए।"` | `screen` |
| `ask` | Off-topic weather question | `"मै केवल इस ऐप को चलाने में आपकी मदद कर सकता हूँ। मौसम की जानकारी के लिए कृपया कोई दूसरा ऐप देखें।"` | `unsure` |

</details>

---

## How It Stays Honest & Built for Bharat

> [!NOTE]
> **Privacy by architecture:** `snapshot()` reads only button labels, icons, positions, status banners, and outgoing message count. Private chat messages are never read, stored, or logged.

- **Weighted accessibility matching (`src/diff.js`):** Pairs buttons across versions with no stable IDs using `0.50` label Dice letter-pair similarity + `0.25` icon + `0.20` same-region closeness + `0.05` role (`>= 0.5` threshold).
- **19.6 KB gzipped frontend:** Plain HTML, CSS, and ES modules with zero frameworks, zero web fonts, `>= 44px` tap targets, `prefers-reduced-motion` support, inline SVGs (`src/icons.js`), `sw.js` offline PWA caching, and full offline/no-key Hindi sentences (`src/words.js`).
- **Strict server guardrails (`api/helper.js`):** `12 KB` payload cap, per-field truncation, ~30 req/min IP rate limit, `6s` timeout with fallback from `gemini-3.5-flash-lite` to `gemini-3.1-flash-lite` (`GEMINI_MODEL` override supported).

---

## What Is Real vs. What Is Mocked

| Real | Mocked |
|---|---|
| Live screen diffing on any edit you make (`src/diff.js`) | The **Parivaar** chat app is our own stand-in, not WhatsApp |
| Live habit tracking of your taps on the phone | Dadaji's first month of habits (`22`, `14`, `9`) is sample data |
| Gemini Hindi/English answers (`api/helper.js`), safety checks, and offline fallback (`src/words.js`) | Calls, status posts, pages, and sent messages stay inside the demo |

> [!WARNING]
> **Current limitation & next step:** This web prototype does not yet run on top of WhatsApp or Facebook. Running over real Android apps requires an Android `AccessibilityService` feeding the same `{ id, role, label, icon, region, x, y }` node tree into `diff.js`, which is our next step.

---

## Benchmark & Test Results (`npm test`)

`npm test` runs **13/13** passing unit/integration checks (`node --test`) and `test/bench.js` across **5,000 synthetic screen updates**:

| Change Type | All Buttons Matched | Not Sure (Safe) | Wrong Match |
|---|---:|---:|---:|
| Moved (`move`) | 100.0% | 0.0% | 0.0% |
| New icon (`redraw`) | 100.0% | 0.0% | 0.0% |
| Removed (`remove`) | 99.6% | 0.0% | 0.4% |
| Renamed (`rename`) | 68.3% | 31.7% | 0.0% |
| Moved and renamed (`move+rename`) | 23.3% | 76.1% | 0.6% |
| Renamed with new icon (`rename+redraw`) | 19.5% | 79.9% | 0.6% |

*Why renames score lower:* Short labels like `Photo` → `Gallery` share no character bigrams, so the matcher safely declines to guess (`<= 0.6%` wrong match) and hands unmatched pairs to Gemini.

---

## Project Structure & Setup

<details>
<summary><strong>File Map & Local / Vercel Commands</strong> (Node 20.12+, zero dependencies)</summary>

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

```bash
cp .env.example .env    # optional: add GEMINI_API_KEY (works offline without it)
npm start               # http://localhost:3000
npm test                # 13 unit tests + 5,000-run benchmark
```

**Deploy on Vercel:** Import this repo in Vercel with Framework Preset **Other**, add `GEMINI_API_KEY` under **Environment Variables**, and click **Deploy**.

</details>

---

## Tech Used

Plain HTML, CSS, and JavaScript modules, Node.js built-in test runner (`node --test`), one Vercel serverless function, the Gemini REST API, and the browser Web Speech API (`hi-IN` / `en-IN`). Built with help from AI coding assistants.
