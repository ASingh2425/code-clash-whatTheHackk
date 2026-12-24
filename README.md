# नया क्या है? (Naya Kya Hai)

**A grandparent who has learned a chat app struggles each time an update changes the screen, which costs them wrong taps, accidental messages and the confidence to keep using their phone.**

This helper notices what an update changed, explains only the parts that affect *them*, aloud in Hindi, and helps them undo a wrong tap.

Live demo: _add your link_ · Video: _add your link_

## Try it (one minute)
1. Tap a few buttons on the phone, as Dadaji would.
2. Press **Now update the app**. Pick an update, or move, rename, remove or add any button yourself.
3. Press **Release the update** and listen.
4. Press the new button by "mistake". The helper says what happened and circles the way out.
5. Tap **मुझसे पूछिए** and ask, in Hindi or a mix: "foto kaise bheju?"

No login is needed.

## How it works
```
old screen ─┐
            ├─► compare (src/diff.js) ─► rank by his habits ─► speak + circle the button
new screen ─┘                                 │
                          only what rules cannot know
                                              ▼
                              Gemini (api/helper.js) ─► checks ─► same card
```
- **Reading the screen:** button labels, icons and positions only, the kind of information Android's accessibility tree gives. Message text is never read.
- **Rules** find what moved, was renamed, is missing or is new. They also spot a *trap*: a new button where an old habit used to be.
- **AI** does what rules cannot: say what an unfamiliar button is probably for, recognise an old button under a new name, explain a wrong tap and answer mixed Hindi-English questions.
- **Habits** decide what to say. Changes to buttons he never uses are kept quiet.

## Honest AI
- Every card shows its basis: seen on the screen, a linked source, a guess from the name, or "मुझे पक्का नहीं पता".
- A new button's explanation is always marked as a guess unless a checked note in `src/notes.js` covers it.
- The server rejects answers that point to a button that is not on the screen or mention an OTP, PIN or password.
- If the AI and the rules disagree on the way out, the rule wins.

## Built for slow phones
- No framework and no web fonts. The page, styles and scripts are about 17 KB compressed.
- After the first visit it opens offline. Without internet or AI, it uses built-in Hindi sentences.
- Large text and buttons, voice output, and voice input where the browser supports it.

## What is real and what is mocked
| Real | Mocked |
|---|---|
| Screen comparison, on any change you make | The chat app is our own stand-in, not WhatsApp |
| Habit tracking of your taps | Dadaji's first month of use is sample data |
| Hindi voice, AI answers, offline fallback | Calls, posts and messages go nowhere |

It does not yet run on top of WhatsApp or Facebook. That needs an Android accessibility service, which is our next step.

## How well does the matching work?
`npm run bench` makes 5,000 random updates to synthetic screens where the right answer is known.

| Change | All buttons matched | Not sure (safe) | Wrong match |
|---|---|---|---|
| Moved | 100% | 0% | 0% |
| New icon | 100% | 0% | 0% |
| Removed | 99.6% | 0% | 0.4% |
| Renamed | 68.3% | 31.7% | 0% |
| Moved and renamed | 23.3% | 76.1% | 0.6% |
| Renamed with a new icon | 19.5% | 79.9% | 0.6% |

This tests our logic, not real WhatsApp updates. Renames are the weak spot, so those go to the AI.

## Run it
Needs Node 20.12 or newer. There is nothing to install.
```
cp .env.example .env    # add your Gemini key (optional)
npm start               # http://localhost:3000
npm test
```
To deploy, import the repository in Vercel and add `GEMINI_API_KEY` under Environment Variables.

## Tech
Plain HTML, CSS and JavaScript, one Vercel function, the Gemini API, and the browser's Web Speech API. Built with help from an AI coding assistant (Claude).
