# Demo video — plan and script (English and Hungarian)

**Status: planned, 2026-12-16.** Nothing recorded yet. Two short videos, about 2¼ minutes each, one per
language, made in **Synthesia Syren** from phone recordings of the app. They are for the Play Store
listing's promo video and for YouTube.

## 1. Decisions

| Question     | Decision                                                                                          | Why                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Audience     | **People browsing Google Play** for a simple to-do or reminder app, on their phone                | They decide in seconds: show a task being made by voice before explaining anything                                                                        |
| Main message | **Free, private, works offline**: your tasks stay on your phone                                    | That is what sets it apart from the account-based task apps; the support screen says it outright (no ads, no tracking, no subscriptions)                 |
| Tool         | **Synthesia Syren**, with our own screen recordings uploaded as the visuals                       | Same technique as Booking and More's walkthroughs: Syren lays out the scenes, captions and voice from a storyboard                                        |
| Two videos   | **Two separate videos**, each recorded with the app in its own language                           | Hungarian narration over English screens would contradict what the viewer sees                                                                            |
| Hungarian    | Syren has **no native Hungarian voice**: the Hungarian video's narration is re-recorded in Clipchamp | Booking and More's Hungarian video was read with a German accent; [`demo-video-hu-narration.md`](demo-video-hu-narration.md) is written after Syren's run |
| Platform     | **Android only**                                                                                  | The app is in closed testing on Google Play; nothing is published for iOS                                                                                 |
| Not shown    | The developer screens (notification QA, preview welcome), the Buy-me-a-coffee purchase flow       | The video sells the app, not the tip jar; naming "free" is enough                                                                                         |

**Claims to keep honest:**

- "Works without internet" is true of tasks, reminders, the calendar and the dashboard. **Google Drive export
  needs a connection and a Google sign-in**, and voice dictation may use Google's online recogniser on some
  phones. The narration says "your tasks live on your phone", never "everything works offline".
- "Free" — the app is free and the support screen promises it stays free; coffees are optional.
- The video goes public **only after the Play Store listing is live**. Until then the closing line points
  nowhere.

## 2. Before recording

### 2.1 Translate the recurring-task labels

**Hungarian: done (2026-12-16).** `hu.json` now has the recurrence keys, `export.confirmCompleted*`,
and `form.repeatFrequency` / `form.occurrenceCount`, which the form uses but no file declared.
`fr.json` and `de.json` still lack them and show English through `i18n.enableFallback`; that only
matters for scene 8's brief language switch.

The recurrence line on the task card and the details screen (_Hetente ismétlődik_, _2 hetente_) is
localised too (2026-12-16): `getRecurrenceSummary` takes `t` and reads `tasks.recurrenceSummary.*`,
in all four languages.

### 2.2 One spare phone, both languages in turn

**No emulator** (decided 2026-12-16): everything is recorded on a **spare Android phone** running an
EAS **preview** build from expo.dev. A preview build is a release build: no dev menu or reload overlay on
screen, and no sample tasks at first launch.

Build once and install it from the link or QR code expo.dev shows (allow _Install unknown apps_ for the
browser):

```powershell
eas build -p android --profile preview
```

Set the phone up once, before installing the app:

- **Demo Google account only.** It syncs contacts and appears on the Drive consent screen, so the
  phone carries no real account.
- **Fictitious contacts only**: the contact search reads the address book. Add both sets, about five
  people each, with names suited to each language (e.g. _Anna Smith_ / _Kiss Anna_), one per set with a street
  address. Scene 2 searches by name, so the other language's set never shows.
- Light theme to start; dark mode is switched on in scene 8.

Then, **for each language**, English first:

1. Phone language and region set to the video's language (`en-GB` / `hu-HU`), so dates, the default
   currency and the date picker match. Check that the app's own language in Settings matches too.
2. Settings → Developer → **Demo Tools** → _Load Demo Data_ for that language (§2.3).
3. Link one pending task to a contact from that language's set, and switch the Welcome screen on.
4. Record all of that language's clips before switching to the other.

Task titles are typed data, not translated labels: always reload the demo data after switching
language, or an English task list shows inside the Hungarian app.

### 2.3 Demo tasks

**Use the demo seed.** In the preview build, Settings → Developer → **Demo Tools** opens the QA screen
(the button exists only in dev and preview builds, never in production). Tap _Load Demo Data (English,
EUR)_ or _(Hungarian, HUF)_. It deletes every task and scheduled notification, then inserts 22 tasks
([`lib/demoSeed.ts`](../lib/demoSeed.ts)) that meet the list below, with expenses backdated across three
months, so the phone's date never has to change. Linking a contact and the Welcome screen are done by hand
(§2.2 step 3).

What the set contains, and why:

- **Pending:** six or seven across the next two weeks, mixed priorities, two with reminders, one linked
  to a contact.
- **Overdue:** two, one of them Urgent, so the red dates and the dashboard's overdue banner appear.
- **Completed:** five or six, for the Done filter and the export.
- **Expenses** — the dashboard's charts need them, and two details decide what they show:
  - _Billing by Category_ groups by **task title**. Repeat a few titles — _Groceries / Bevásárlás_,
    _Fuel / Tankolás_, _Electricity bill / Villanyszámla_ — or the pie chart is ten unique slivers.
  - _Monthly Billing_ dates an expense by its **completion date** (then due date, then creation date).
    A task completed today counts in this month. The seed backdates completions over three months.
  - One currency per video: EUR in English, HUF in Hungarian.
- **Welcome screen** switched on in Settings, so scene 1 can open on it.

### 2.4 A reminder that fires on camera

Scene 1 needs a real notification. Shortly before that take, create a task due in six minutes with
**5 minutes before** as its reminder, lock the screen, and record when it arrives. Allow notifications
and exact alarms first, or nothing arrives.

## 3. Recording

- **Tool:** the phone's own **screen recorder** (Quick Settings → Screen record, Android 11+), with
  _Show touches on screen_ switched on and audio off. Copy the clips to the PC afterwards. Optional: if
  the phone is plugged into the PC over USB, `scrcpy --record en-2-create.mp4` records without the
  recorder's own indicator and allows Android's demo-mode status bar; it needs adb but no emulator.
- **Status bar:** charge the phone fully, keep Wi-Fi on, and turn on _Do Not Disturb_ so no other
  notification drops in. Turn Do Not Disturb **off** for scene 1, which needs the real notification.
- **Touches:** if the recorder has no _Show touches_ option, turn on _Show taps_ in Developer options,
  so the viewer sees where the finger lands.
- **One clip per scene**, never one long take; pause two seconds before and after each action.
- **Voice input:** say the dictated title clearly and leave the microphone held until the words appear.
  Record the scene again rather than fixing a misheard word by typing.
- **Order:** all English clips, then switch the phone to Hungarian (§2.2) and record all Hungarian clips.

Name the files `en-1-hook.mp4`, `en-2-create.mp4`, … so each upload's scene is obvious.

## 4. Storyboard — 2:15

Clipchamp and Syren voices read about 150 words a minute in English, a little fewer in Hungarian.

| #   | Time      | Scene              | What is recorded                                                                                                                   | On-screen text (EN / HU)                                              |
| --- | --------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1   | 0:00–0:10 | Hook               | Lock screen: the reminder notification arrives. Tap it, the app opens on the task                                                  | Never miss a deadline / Egy határidő se csússzon el                   |
| 2   | 0:10–0:40 | Create by voice    | + → hold the microphone, say the title → priority High → due date tomorrow 10:00 → reminder 1 hour before → contact → expense → Create Task | Speak it, done / Mondja ki, és kész                                   |
| 3   | 0:40–0:52 | Repeat             | A new task _Water the plants / Virágok locsolása_ → Repeat → Weekly → save                                                         | Every week, by itself / Minden héten, magától                         |
| 4   | 0:52–1:07 | Task list          | Pending → Overdue (red dates) → Done (crossed out) → search for a word                                                             | Pending · Overdue · Done / Függőben · Lejárt · Kész                   |
| 5   | 1:07–1:20 | Calendar           | Month with dots → swipe to next month and back → tap a day → the day's list                                                         | Your month at a glance / Egy pillantás a hónapjára                    |
| 6   | 1:20–1:40 | Dashboard          | Overdue banner, statistics, completion rate → scroll to the monthly expense bars and the pie chart                                 | Where your money goes / Hová megy a pénze                             |
| 7   | 1:40–1:55 | Export and privacy | Done filter → cloud icon → confirm → Drive link. Then the dashboard's Storage: Local Device                                        | Your data stays on your phone / Az adatai a telefonján maradnak       |
| 8   | 1:55–2:05 | Your way           | Settings: switch the language through French and German and back; dark mode on                                                     | 4 languages · dark mode / 4 nyelv · sötét mód                         |
| 9   | 2:05–2:15 | Close              | The support screen's _No ads · No tracking · No subscriptions_, then an end card with the icon and a Get it on Google Play badge     | Free. No ads. / Ingyenes. Reklám nélkül.                              |

## 5. Narration — English

One paragraph per scene. Syren times its captions to these words, so keep each paragraph with its own
scene.

1. **Hook.** That's your reminder — an hour before the plumber arrives. Task Manager makes sure nothing
   slips.
2. **Create by voice.** Tap plus, hold the microphone, and just say it. Pick how urgent it is, set the
   date and time, and choose when to be reminded. Link a person from your contacts, and if it costs
   money, note the amount. Done.
3. **Repeat.** Things that come back every week? Set them to repeat once, and they're always there.
4. **Task list.** Your list sorts itself: what's coming up, what's overdue in red, and what you've
   already finished. Search finds any task in a moment.
5. **Calendar.** The calendar shows which days are busy. Tap one to see exactly what's due.
6. **Dashboard.** The dashboard shows how you're doing — and what your tasks cost you, month by month
   and by category.
7. **Export and privacy.** Your tasks live on your phone, not on our servers. No account, no cloud,
   unless you choose it: completed tasks export to your own Google Drive as a spreadsheet.
8. **Your way.** Use it in English, Hungarian, French or German, in light or dark.
9. **Close.** Task Manager is free — no ads, no tracking, no subscriptions. Get it on Google Play.

About 210 words.

## 6. Narration — Hungarian

Formal address (_Ön_), as in the app. The app's own Hungarian name is **Feladatkezelő**; the Play Store
name is _Task Manager_, so the close names both.

1. **Nyitás.** Ez az emlékeztető: egy óra múlva jön a vízszerelő. A Feladatkezelővel semmi sem csúszik
   el.
2. **Feladat hanggal.** Koppintson a pluszra, tartsa nyomva a mikrofont, és mondja ki. Válassza ki,
   mennyire sürgős, adja meg a napot és az időt, és hogy mikor kérjen emlékeztetőt. Kapcsoljon hozzá
   valakit a névjegyei közül, és ha pénzbe kerül, írja be az összeget. Kész.
3. **Ismétlés.** Ami minden héten visszatér, azt egyszer állítsa ismétlődőre, és mindig ott lesz.
4. **Feladatlista.** A lista magától rendeződik: ami közeleg, ami lejárt – pirossal –, és amit már
   elvégzett. A keresés bármelyik feladatot azonnal megtalálja.
5. **Naptár.** A naptárban látja, mely napok zsúfoltak. Koppintson egyre, és látja, mi esedékes.
6. **Vezérlőpult.** A vezérlőpult megmutatja, hogyan halad – és mennyibe kerülnek a feladatai, havonta
   és kategóriánként.
7. **Export és adatvédelem.** A feladatai a telefonján vannak, nem a mi szerverünkön. Nincs fiók, nincs
   felhő, csak ha Ön akarja: a befejezett feladatokat táblázatként a saját Google Drive-jára exportálhatja.
8. **Az Ön módján.** Magyarul, angolul, franciául vagy németül, világos vagy sötét módban.
9. **Zárás.** A Feladatkezelő ingyenes – reklám, követés és előfizetés nélkül. Keresse a Google Playen
   Task Manager néven.

About 170 words. Read it once with the chosen hu-HU voice before recording: _Google Drive_, _Google
Play_ and _Task Manager_ are where Hungarian TTS stumbles. Respell them in the TTS text only (e.g.
"gugl plé", "tászk menedzser"), never in the captions.

## 7. Making the videos in Syren

### 7.1 English

1. Start from an **empty draft**, and give Syren that draft's video id. A second "create video" in the
   same session once attached itself to an existing video and began rewriting it.
2. Brief Syren with §1's audience and message, §4's storyboard and §5's narration, word for word.
   Ask for: 16:9 landscape, the phone recording centred in a phone frame on a plain background, the
   storyboard's on-screen text as captions, no avatar on top of the phone, calm music low under the voice.
3. Upload the nine `en-*.mp4` clips and the app icon; say which clip belongs to which scene.
4. After every create or edit, check that the conversation is still on **this** video. Never mention
   another video in an instruction — asking Syren to "check" one moved the conversation onto it.
5. Review each scene: the caption appears on its word, the tap the narration names is on screen when
   it is said, and no frame shows a real contact or account.

### 7.2 Hungarian

1. Same as §7.1 with §6's narration and the `hu-*.mp4` clips, on a **second empty draft**.
2. Syren will read it with a non-Hungarian voice. Once the visuals are right, write
   `docs/demo-video-hu-narration.md`: each line exactly as spoken, with Syren's start and end times
   and its cue words, as in Booking and More's file of the same name.
3. In Clipchamp: download the video in 1080p, mute its audio (voice and music are one track, so add a
   stock track at about −25 dB), generate one hu-HU clip per line with one voice, place each at its
   start time. If a line overruns its slot by more than 0.4 s, speed that clip to 1.05–1.1× rather than
   rewording.

### 7.3 Play Store

The Play Console's promo video is a YouTube URL, and the listing shows it landscape. Upload both
videos unlisted first, watch them on a phone, then make them public. The English one goes on the
default listing, the Hungarian one on the Hungarian localised listing.

## 8. YouTube

**English**

- Title: _Task Manager — a free, offline to-do app with voice input and reminders (Android)_
- Chapters: `0:00 Reminders · 0:10 Create by voice · 0:40 Repeating tasks · 0:52 Task list · 1:07 Calendar · 1:20 Dashboard · 1:40 Export and privacy · 1:55 Languages · 2:05 Free`

**Hungarian**

- Title: _Feladatkezelő — ingyenes, offline teendőlista hangbevitellel és emlékeztetőkkel (Android)_
- Chapters: `0:00 Emlékeztetők · 0:10 Feladat hanggal · 0:40 Ismétlődő feladatok · 0:52 Feladatlista · 1:07 Naptár · 1:20 Vezérlőpult · 1:40 Export és adatvédelem · 1:55 Nyelvek · 2:05 Ingyenes`

Each description links the Play Store page and the other language's video. Adjust chapter times to the
final cut.

## 9. Checklist

- [x] §2.1 recurrence keys translated in `hu.json`
- [x] §2.1 recurrence summary on the task card and details screen localised
- [ ] Preview build installed on the spare phone; demo Google account and fictitious contacts set up
- [ ] Demo data loaded and a contact linked, once per language
- [ ] Dashboard shows three months of bars and a readable pie chart in both languages
- [ ] Reminder notification recorded in both languages
- [ ] No real name, contact, email or account on any frame, including the Drive consent screen
- [ ] Every claim in the narration seen on screen: offline storage, four languages, no ads
- [ ] English video made and reviewed in Syren; Hungarian visuals made, narration re-recorded in Clipchamp
- [ ] Play Store listing live before either video is public
- [ ] Uploaded unlisted, watched on a phone, then published and linked from both store listings
