# Schr1 upgrade brief — fix everything, then an expensive look

**Status:** Stage A — done (A1 merged, session 70; A2 part 1 merged, session 71; A2 part 2 merged, session 72). Stage B — in progress: B1 done (session 73, branch `s73-look` from `main` `72bda55`, not merged: Fedor looks at `/dev/stil` and the sheets and chooses the font pair). Session 74, outside the plan, done: the smoothness of the scroll, branch `s74-smooth` from `s73-look`, not merged (one cause removed, two named and left for Fedor's decision — progress.md, decisions.md). B2 done (session 75, branch `s75-system` from `s74-smooth` `0bd684d`, not merged: Fedor looks at the home page and the sheets first). Session 76, outside the plan, done: a full review of the code that runs in the browser and the smoothness of the scroll as Fedor sees it, branch `s76-review` from `s75-system` `8c41866`, not merged (Fedor tried the panel of switches and decided about Lenis — decision 12). B3 in progress: session 77, branch `s77-pages` from `s76-review` `144aab0`, on Opus 5.5. B4 is session 78.
**Owner:** Fedor (Федор Школьный), from 16.12.2026. Every decision that AGENTS.md, docs/BRIEF.md and the earlier briefs give to Maxon is Fedor's from now on.
**Agent:** Claude Code, model Fable 5.2, effort xhigh; session 77 on Opus 5.5 (decision 3). One session at a time.
**Written:** 16.12.2026 by Claude in Fedor's chat, from an audit of `main` `ce48328`. Stage B rewritten 17.12.2026, after Fedor chose the photos and the look.

## Journal
- 16.12.2026 — brief written. Next: A1, session 70.
- 16.12.2026 — session 70 (A1) started on branch `s70-fixes` from `main` `ce48328`. Environment checked: Node 26.13.1; Fedor’s development database answered but was empty, filled with `npm run seed`.
- 17.12.2026 — session 70 (A1) finished. Defects 1, 2, 3 and 5 fixed, one review pass done. Merge condition A1 holds: e2e 637 of 637; home page Lighthouse desktop 73 → 100 (TBT 814 → 0 ms), mobile 100 → 100; accessibility 100 on the 15 pages with both presets; no 3D code and no canvas after 10 s without scrolling at the four sizes. `s70-fixes` merged into `main` with a real merge, not pushed. Open: the 3D chunk grew by 788 bytes gzip (298 661, budget 300 KB). Next: A2, session 71.
- 17.12.2026 — Stage B rewritten by Claude in Fedor's chat: Fedor approved 20 photographs from Unsplash, with 2 spares, instead of the drawings in code (docs/photos.md, decision 7), and the look «Werkstatt im Licht» (`<concept>`, decision 8). B1 now builds that look with the photos instead of three directions. Next: A2, session 71.
- 17.12.2026 — session 71 (A2, part 1) started on branch `s71-stack` from `main` `46ff2fe`. Fedor split A2 in two so that no session runs for five hours: part 1, session 71, `s71-stack` — versions (defect 7), polyfills (defect 6) and the two open points of the scene from A1 (a frame drawn only every other frame of the page while the panel is pinned; software rendering of WebGL); part 2, session 72, `s72-sweep` — the smoke in Firefox and WebKit and the sweep of the 15 pages in three browsers at four sizes, with its fixes. Fedor's answer to A1's question: the 3D chunk may grow inside the 300 KB budget, every growth reported with its reason (`<performance>`).
- 17.12.2026 — session 71 (A2, part 1) finished. Versions updated inside their majors (next 16.5.3, payload 3.97.0, next-intl 4.17.4 and the tools; three, fiber, drei, GSAP and Lenis untouched); `migrate:create` wrote nothing; `npm audit` unchanged, 11 entries in foreign dependencies. The legacy polyfills are Next's own, 614 bytes gzip (defect 6, no change). The pinned scene now draws in every frame of the page (541 of 541 at 1440×900 and 648 of 648 at 1920×1080 with a graphics card; `main` half of them) and measures its frame rate during the scroll. A browser that draws WebGL without a graphics card gets the still picture and the six captions, nothing pinned, the 3D code never fetched, `console.info`. One review pass: two plausible points fixed (no pacing and no measuring while the wood loads; the scroll tests wait out the probe), one left for session 72 (a possible warning of Firefox's own). Merge condition A2, part 1 holds: e2e 643 of 643 on the one allowed repeat (642 of 643 first: a race in an older test at 390 px); 3D chunk 297 770 bytes gzip; first-load JavaScript +3.4…+3.8 KB gzip above `ce48328`; home page Lighthouse 100 desktop and mobile, TBT 0 and 21 ms, CLS 0; accessibility 100 on the 15 pages with both presets. `s71-stack` merged into `main` with a real merge, not pushed. Next: A2, part 2, session 72, `s72-sweep`.
- 17.12.2026 — session 72 (A2, part 2) started on branch `s72-sweep` from `main` `1095c0e`. Fedor's answers to session 71's questions: the race in the 390 px test «builds the wardrobe step by step» is fixed first (a wait for the pin instead of one reading); the scene keeps drawing in every frame of the page, with one more measurement for the report (1440×900, a graphics card, the processor slowed 4 and 6 times, `main` against `bae23d3`); `sslmode=verify-full` goes into `DATABASE_URI` in Fedor's `.env.local` only — Vercel is Maxon's. The drawings in code are not polished in this sweep (decision 7): a drawing that breaks a page gets the smallest fix.
- 17.12.2026 — session 72 (A2, part 2) finished. The smoke runs in Firefox and WebKit (`tests/e2e/browsers.spec.ts`, 15 pages each, with the 3D scene on the home page); the sweep is a script (`scripts/sweep.mjs`: 16 addresses, four sizes, three browsers). Five bugs found and fixed: endless prefetching after the switch from `/en` to a German page, in all three browsers and on `main` too (`experimental.optimisticRouting: false`); the pinned panel of the scene drawn for a frame or two over the block the visitor reads, when the scene arrives below the window's place; the same place lost when the scene arrives while Lenis still glides (found by the review, old); "(m/w/d)" broken after a slash in Firefox (`SlashWords`); the floor under the drawings in the wrong colors in Firefox (`in srgb` in four repeating gradients). The scene runs in Firefox (60 frames a second) and WebKit (64) with a graphics card and draws in every frame of the page; with software rendering and without WebGL both show the still picture and the six captions. Session 71's guess about a warning of Firefox's own was not confirmed. Fedor's measurement: with the processor slowed 4 and 6 times the page holds 60 frames a second on `main` and on `bae23d3` alike; the scene draws in all of them on `main`, in half on `bae23d3`. One review pass: no wrong behaviour on the main paths; the scripts and the smoke were made to check what they say. Merge condition A2, part 2 holds: e2e 693 of 693 on the first run (663 in Chromium, 15 and 15 in the smoke); the final sweep 176 of 192 visits clean, the other 16 the browsers' own lines (the 404 of the missing page, Firefox's WebGL warnings); both forms sent in the three browsers, 84 of 84; 3D chunk 297 895 bytes gzip; first-load JavaScript +3.3…+3.7 KB gzip above `ce48328`; home page Lighthouse 100 desktop and mobile, TBT 0 and 18 ms, CLS 0; accessibility 100 on the 15 pages with both presets; no new migration. `s72-sweep` merged into `main` with a real merge, not pushed. Stage A is closed. Next: B1, session 73, `s73-look`.
- 17.12.2026 — session 73 (B1) started on branch `s73-look` from `main` `72bda55`. Fedor's answers to session 72's questions: Safari is not fixed — Tab does not walk the links there by its own setting (Option+Tab does), and Zilla Slab's figures leave with the font in B2; after B2, `/kontakt` is checked on a real iPhone. "No warnings on the console" is a rule about our own code (decision 9). The whole e2e suite runs in Chromium only; Firefox and WebKit get the smoke and `scripts/sweep.mjs`, which the checks of B2–B4 run in the three browsers at the four sizes (decision 10). The new look lives on `/dev/stil` only in this session: the tokens in `@theme`, the site's fonts, components and pages wait for B2.
- 17.12.2026 — session 73 (B1) finished, not merged. The 22 photographs are in the repository as web masters (`src/assets/photos/`, 23 files with a second cut of photo 10, 12.1 MB, long side at most 2560 px; originals in the git-ignored `photo-originals/`), cropped by the notes of docs/photos.md and graded lightly as one series (`scripts/make-photos.ts`); the licence pages could not be read from the command line (bot protection), so the check of docs/photos.md stands. The registry from key to photo is `src/lib/photos.ts` with `src/lib/photo-files.ts`, the alt texts are in the messages (`Photos`); no page of the site uses it yet. The style page `/dev/stil` (`src/components/stil/`: a CSS module, its own colour variables, four fonts through `next/font`) shows the look with the site's text and the photos in two font pairs — Albert Sans with Instrument Serif Italic, and Hanken Grotesk with Newsreader Italic, all OFL 1.1 — and is a 404 in a production build. The title of the first screen stands beside the hero photo, on the dark, not on it: photo 1 has no calm area for nine words (2.3–2.7:1 measured where a word reached the bright shavings); the shade is measured from the title's width, and the text on the photo holds 6.3:1 or more at eight widths from 360 to 2560 px. Sheets for Fedor in `docs/screenshots/s73/` (`scripts/stil-sheets.mjs`). Checks: typecheck, lint, unit tests, build; against `main` in the same sitting the 15 pages have the same first-load JavaScript, the same CSS and the same markup, and 1.6–1.8 KB gzip more HTML each (the new messages `Photos` and `DevStil`). Claude recommends pair 1. Next: Fedor's choice, then B2, session 74, `s74-system` from `s73-look`.
- 18.12.2026 — session 74 started on branch `s74-smooth` from `s73-look` `d1c96a1`. It is outside the plan: Fedor scrolled `/dev/stil` in `npm run dev` with the wheel and it stuttered badly, on the second pass as much as on the first — his problem number one. The session finds the real causes and removes them, on the style page and on the site's pages, in production and in development; it does not merge. B2 moves to session 75 (branch `s75-system` from `s74-smooth`), B3 to session 76, B4 to session 77.
- 18.12.2026 — session 74 finished, not merged. Measured in a real Chromium window with the graphics card (`scripts/measure-scroll.mjs`; 1920×1200 at 150 %, 60 Hz). The page's own frames never showed the stutter (98.8–100 % on time on `/dev/stil` before any change): frames were lost between the page and the display. Cause 1, removed: a link under a mouse at rest while Lenis carries the page — the browser hovers it anew in every frame and Chromium drops frames; while the page glides under a standing mouse, the content of `main` and `footer` is now out of the mouse's reach (`src/lib/glide.ts`), as it is during the browser's own scroll; on `/dev/stil` in production the frames Chromium dropped in three passes went from 113 to 4, the frames it showed a refresh late from 3380 to 5. Cause 2, left: blocks that appear during the scroll (rule 13) tip the delivery of frames into a mode where `Present` waits for the display. Cause 3, left: the start of the 3D scene on the home page, tasks of 50–520 ms in the first pass down. All three are in `main` too. Lenis is unchanged; alone on a plain page it delivers 99.9–100 %. The target of the session (95 % of the frames, no frame and no task over 50 ms) holds on `/referenzen` and `/ueber-uns`, on `/dev/stil` but for one frame of the first pass in a fresh profile, and not on the home page in its first pass down. What the display itself received could not be checked from here (PresentMon needs administrator rights). `STIL_PAGE=true npm run build` builds the style page into a production build of one's own, never on Vercel. A test holds the count of smooth scrolls and frame loops after five pages, the hover hold and the frames of the home page (`tests/e2e/scroll-smooth.spec.ts`). Next: B2, session 75.
- 18.12.2026 — session 75 (B2) started on branch `s75-system` from `s74-smooth` `0bd684d`. Fedor scrolled the production build of `s74-smooth` himself: smoother than the live site; what still stutters is where the drawings in code stand, and they are not tuned — they leave in Stage B. His answers to session 74's questions: no PresentMon; the fix of the hover goes to `main` with Stage B, not on its own; the start of the scene is fixed in this session. His choice after B1 is decision 11. Beyond the brief, this session also: puts the scene «Vom Brett zum Schrank» into the palette's colours and replaces its drawn still picture with a frame captured from the scene itself; spreads the scene's preparation over frames, no task over 50 ms on the way to it; gives the browser only the messages the client components need (HTML of each of the 15 pages at most `main` `72bda55` plus 0.5 KB gzip); keeps the new reveals and hovers on transform and opacity, and measures the scroll as session 74 did.
- 18.12.2026 — session 75 (B2) finished, not merged. The system «Werkstatt im Licht» is on the tokens and the shared components, the home page stands on photographs (11, none twice; no drawing in code is left on it), `/dev/stil` is gone. The 3D section: wall, floor and ground in the palette, the still picture is the first frame of the scene itself (two shapes, AVIF 3–6 KB on a phone), the preparation is spread over tasks — no task over 50 ms on the way to the scene on a quiet machine (two of 63 and 67 ms in one of two runs in a real window; `s74-smooth` had five to seven, up to 165 ms), the scene draws in 99.5–99.6 % of the page's frames while pinned, the 3D chunk is 298 395 bytes gzip (budget 300 KB). Client components get only their own messages: the HTML of all 15 pages is 2.3–6.8 KB gzip lighter than on `main`; first-load JS +1.4…+1.5 KB against `main`. Scroll of the home page in a real window: 99.5–99.9 % of frames on time down, 100 % up and at 300 px/s. Checks on the final build: unit 1169 of 1169, e2e 675 of 675 in Chromium, smoke 30 of 30 in Firefox and WebKit, the sweep clean on 192 entries, Lighthouse on the 15 pages with both presets — performance 98–100 (`main` 97–100), accessibility 100, best practices 100, CLS 0. One review pass (Opus): no serious bug, five small ones fixed with tests. Rewritten tests are listed with their reasons in decisions.md; none was skipped. Left for B3 and B4: the inner pages (drawings in code, their own spacing), the OG pictures in Zilla Slab, the «Bildnachweis», the test «no photo twice» on all pages. Numbers: progress.md; sheets: `docs/screenshots/s75/`.
- 18.12.2026 — session 76 started on branch `s76-review` from `s75-system` `8c41866`. It is outside the plan. Fedor likes the new home page, but the whole site stutters under his mouse wheel — the home page and the other pages, in an incognito window too — and at the bottom of the page he sees a horizontal scrollbar. His laptop: 1920×1200 at 150 %, Chrome maximized (a page window of about 1265×667 CSS px), 60 Hz. The measurements of sessions 74 and 75 said «almost perfect», so the method does not see what he sees, and that is fixed first: the installed Google Chrome, a real window, the wheel as real Windows input (SendInput), the frames as the display gets them. The session reads all the code that runs in the browser (findings in `docs/review-s76.md`), checks three leads from Claude in Fedor’s chat (the scene’s textures fetched 0.6 s after the home page opens, each twice; about 350 ms of main thread in the first frame after the first wheel event; the horizontal overflow at his window size), fixes the causes it can prove, and builds a panel of switches for his eye (`PERF_LAB=true`, local builds only). Lenis is not changed without his choice. It does not merge. B3 moves to session 77, B4 to session 78.
- 18.12.2026 — session 76 finished on `s76-review`, not merged, nothing pushed. The new method (`scripts/measure-wheel.mjs`: the installed Chrome, a maximized window at 150 %, the wheel through SendInput, the frames from Chrome’s trace) sees what Fedor sees and disagrees with the old one: the page’s own frames are 96–100 % on time, the display gets 92–93 %, one frame shown twice every 200–300 ms. The site’s scripts take 1–3 ms a frame; the frames that come late are the ones a script moves (Lenis sets the place of the page itself): 3.2 jerks a second of motion with Lenis against 1.75 without, and no steady stutter without it. Lenis is not changed — the choice is Fedor’s, in the panel. Proven and fixed: the 3D scene was fetched, mounted and prepared during the scroll (frames of 50–77 ms) — now only the light pin (`ScenePin.tsx`, 5–8 ms) comes on the way and three, the canvas, the shaders and the textures wait until the page stands (`src/lib/standing.ts`); the horizontal scrollbar of the home page (the pin’s spacer 1265 px wide in a window of 1264.67 px) — one CSS rule; and, found by the sweep at the end, Firefox moved a standing page by 15–24 px when the scene got ready (its scroll anchoring held the page by a block still displaced by its appearance) — one CSS rule, a test in all three browsers. Of the three leads from the chat only the scrollbar was real: nothing of the scene is fetched while the page stands at the top, the second request of a texture is the planned one from the cache, and no task over 8 ms follows the first wheel notch. The panel of switches exists only in a local build with `PERF_LAB=true` (Lenis off and three softnesses, the scene, the reveals, the hover hold, the drawings, the layers; the choice lives in the address). The review of the fixes (one Opus subagent) found eight real faults, all fixed. Findings, numbers and what was not checked: `docs/review-s76.md`. Next: Fedor tries the panel and decides about Lenis; then B3, session 77, from `s76-review`.
- 19.12.2026 — session 77 (B3) started on branch `s77-pages` from `s76-review` `144aab0`, on Opus 5.5 (decision 3). Fedor tried the panel: with Lenis off the home page and `/leistungen` run smoother, a light stutter stays. His answers are decision 12: Lenis goes for good, the wardrobe keeps preparing while the page stands, the Firefox jump of the first screen is fixed here. The session removes Lenis, measures what still stutters against a plain page without scripts, fixes the Firefox jump and the open points after B2, then builds every other page (`<stage_b>`, B3 step 2) and the motion system, and does not merge.

<context>
**What this is.** Schreinerei Tannrieder is Maxon's portfolio site for a fictional joinery in Upper Bavaria (docs/BRIEF.md, section 2). Sessions 1–69 built it: Next.js 16, Payload 3, Tailwind 4, next-intl; services, projects, careers, a three-step request form and an application form; every picture drawn in code (CodeVisual); one 3D scene on the home page, "Vom Brett zum Schrank". Live at https://schr1.vercel.app — the Vercel, Neon and Resend accounts are Maxon's.

**Where it stands** (16.12.2026, `main` `ce48328`, session 69 = E2). Technically solid: typecheck and lint clean, 1052 unit tests and 587 e2e tests green, no console errors on 14 pages at 1440 and 390 px, PageSpeed on a phone 100 / 100 / 100. Three problems: (1) on a computer the 3D scene loads as the page opens — PageSpeed desktop 70, TBT 4.1 s; (2) the scroll-linked reveal leaves text semi-transparent at rest and fades blocks out again on the way back; (3) the look is a tidy template, not an expensive bespoke joinery.

**Fedor's decisions, 16.12.2026**
1. Fedor takes the project over from Maxon. Wherever AGENTS.md or a brief says "решение Максона" or "Максон решает", read Fedor.
2. Six sessions, five if things go well. Stage A — glitches and bugs, sessions 70–71. Stage B — a beautiful, expensive look, sessions 72–75 (17.12.2026: A2 is split into two sessions, 71 and 72, so Stage B is 73–76; 18.12.2026: session 74 went to the smoothness of the scroll, so B2–B4 are sessions 75–77; the same day session 76 went to the review of the code and the smoothness, so B3 is session 77 and B4 session 78). "Wow, but not a 3D wow": no new 3D work; the wardrobe scene keeps its behaviour and is only framed into the new look.
3. Model for every session: Fable 5.2, effort xhigh. Subagents only on Opus, and only where the session message allows them. Session 77 runs on Opus 5.5 instead of Fable 5.2 — Fedor's decision of 19.12.2026 (session 77's message).
4. Maxon's plan E3–E8 (docs/design-audit.md, section 7) is replaced by this brief. Its findings stay as input for Stage B.
5. Rules lifted: the motion rule "CSS only, `animation-timeline: view()`" (AGENTS.md rule 13) — JavaScript reveals and GSAP are allowed; "no dark-green blocks" (Maxon's answer in docs/design-audit.md, section 9) — dark full-width bands are allowed; the fonts, type scale, colours and spacing of docs/BRIEF.md section 3 and docs/REDESIGN.md — change in Stage B to the look of `<concept>` (decision 8); "Смелость тратим в одном месте" — the whole site may be bold now, in a quiet, premium way.
6. Rules kept: AGENTS.md hard rules 1–12; demo mode (noindex, "Konzeptprojekt", demo phone, `.example` mail); privacy (no cookies, no third-party domains, fonts self-hosted); content only from Payload, texts only in `messages/*.json`; colours, fonts and spacing only as tokens in `@theme`; the 3D scene's behaviour, fallbacks and budgets (docs/BRIEF.md, section 4), except its loading, which A1 fixes.

**Fedor's decisions, 17.12.2026**
7. **Photographs instead of drawings.** The 20 photos of docs/photos.md, with 2 spares — all from Unsplash, under the Unsplash License, approved by Fedor as they are. Every drawing in code goes; the 3D wardrobe and its still picture stay. AGENTS.md rule 5, and every other rule that says pictures are drawn in code, are rewritten in B2. Crops, placement and text over photos follow `<concept>` and docs/photos.md.
8. **The look: «Werkstatt im Licht»** (`<concept>`), from real references Fedor chose: light, quiet pages like Zeitraum and TEAM 7, and the workshop as dark, warm, full-screen moments like Holzrausch. B1 no longer offers three directions: it builds this look with the real photos on a style page, with two font pairs to choose from, and Fedor looks at it before B2.
9. **The console rule is about our own code** (session 73's message). Our code writes no error and no warning to the console. Lines the browser writes by itself (the 404 of a missing page, Firefox's notes on WebGL and on scroll-linked positioning) and lines of three.js are not bugs — but every new one is named in the report. The trial WebGL context of `graphics.ts` goes on being released as it is now.
10. **Which browser runs what** (session 73's message). The whole e2e suite runs in Chromium only. Firefox and WebKit run the smoke (`tests/e2e/browsers.spec.ts`) and the sweep (`scripts/sweep.mjs`). The checks of B2, B3 and B4 include the sweep in the three browsers at the four sizes.

**Fedor's decisions, 18.12.2026**
11. **The look is confirmed as `/dev/stil` showed it** (session 75's message; all three of Claude's recommendations from B1 accepted).
    - *Fonts:* pair 1 — Albert Sans and Instrument Serif Italic. Pair 2 (Hanken Grotesk, Newsreader Italic) and its files go.
    - *The italic* stands in two places only: the words of the intro statement and the first words of the facts under the first screen. Never in a heading, never in running text. A deliberate exception to Maxon's "Чего избегаем" (docs/BRIEF.md, section 3).
    - *The first screen:* a dark field, the title on the left, photo 1 on the right; on a phone the photo on top and the text under it. The projects on the home page are a composition, as on `/dev/stil`, not a row of equal cards.
    - *Colours:* those of `/dev/stil`, with its three service colours (the border of a field, the border of a field on dark, the line on dark). The final values are in `<concept>`.
    - *Session 74's questions:* no PresentMon — it is better by eye; the fix of the hover is not carried to `main` on its own, it arrives with Stage B; the start of the scene is fixed in session 75.
    - *The 3D scene* (beyond `<technology>`, session 75 only): wall, floor and the ground round the wardrobe take the warm paper and stone tones of the palette, the wood stays; its still picture becomes a frame captured from the scene itself in the new colours (the fallback without a graphics card and with reduced motion shows that frame too); the order of its preparation changes so that no task on the way to it is longer than 50 ms. Geometry, materials, lights and camera do not change.
    - *The drawings in code are not tuned for smoothness:* they leave in Stage B.

**Fedor's decisions, 19.12.2026** (session 77's message)
12. **Lenis goes; the answers after the panel and after B2.**
    - *Lenis* goes for good, with its package and everything that only served it. Fedor scrolled the panel: with `lenis-off` the home page and `/leistungen` ran smoother than with Lenis in any softness; a light stutter stays. No softness is wanted: the browser moves the page everywhere. What stays as it is: the pin of the wardrobe and its story on the scroll (in, out, the pass up), the step captions, «Animation überspringen», anchor links and links with an anchor that land under the header, the hover that does not slow the scroll under a mouse at rest, reduced motion.
    - *The wardrobe* keeps `rest`: it is prepared while the page stands; `once` is not needed.
    - *The Firefox jump of the first screen* (docs/review-s76.md, section 6) is fixed in session 77. The cause on `/referenzen` is looked for after that page is rebuilt, in the same session.
    - *The fallbacks of the scene:* without a graphics card and with reduced motion the scene's last frame — the finished wardrobe — stands in its place. The stand-in while the scene loads stays its first frame (the boards). Both are captured from the scene itself, as in B2.
    - *Tasks of 63–67 ms* in the start of the scene are accepted; they are not tuned.
    - *Headings split into words or lines* for the motion are read by a screen reader as one phrase.
    - *The OG pictures* are set in the new font, in session 77.

**Documents.** Where this brief conflicts with an older document, this brief wins. Still valid: AGENTS.md (after A1 updates it); docs/BRIEF.md sections 2, 4 and 5, and section 3 until B2 replaces it; docs/design-audit.md as a list of known weaknesses; decisions.md; history-notes.md. Superseded: the E3–E8 plan; rule 13 and BRIEF "Движение" (rewritten in A1 and again in B3); docs/REDESIGN.md as the source of the look (after B2); docs/css-visuals-analysis.md, docs/SUBBRIEF-visuals-motion.md and every rule about drawings in code (decision 7).
</context>

<goal>
After session 78 (B4):
- No known bug. Nothing a visitor could notice as broken — in Chrome, Firefox or Safari, on a phone, a tablet or a computer.
- Lighthouse on every page: performance ≥ 95 with the mobile and with the desktop preset; accessibility 100; best practices 100; CLS 0. SEO stays low on purpose (demo noindex).
- The site reads as a premium bespoke joinery: calm and confident — large, light type; generous space; real photographs staged like a magazine; light pages and dark, warm workshop moments; refined detail and motion — a site a client would believe costs money. Fedor judges it next to the references of `<concept>`, side by side.
- The 3D wardrobe behaves as today and sits naturally in the new look.
</goal>

<must_and_optional>
**Must:** defects 1–9 below (10 and 11 stay as they are, with a note); the bug sweep of A2; the photographs of docs/photos.md on every page and in every block that shows a drawing today, served from our own domain and credited; every drawing in code removed — the 3D scene and its still picture stay; the look «Werkstatt im Licht» (`<concept>`) applied to every page and component, with the fonts and colours Fedor confirms after B1; a motion system that plays once, never leaves text semi-transparent at rest and has reduced-motion and no-JavaScript fallbacks; no photo twice on one page; all tests green, rewritten where they pinned the old look or the drawings.

**Optional,** only when a session's must is done: further patch updates; a still of the 3D scene captured from the scene itself (not a new render) instead of today's drawn still picture, if it matches the scene's first frame better; page transitions in B3, only if the installed Next.js supports them cleanly.

**Out of scope:** new 3D (scenes, renders, models); AI images of any kind; photos other than those of docs/photos.md (a replacement only with Fedor's yes); new pages or features (no configurator, no blog); Payload schema changes for their own sake; TypeScript 7; hosting, domain, Vercel, Neon or Resend settings; anything that costs money.
</must_and_optional>

<audit_findings>
From the audit of 16.12.2026 (`main` `ce48328`). The fixes are checked against these numbers.

1. **The 3D scene loads as the page opens on a computer.** `src/components/wardrobe/WardrobeSection.tsx` loads the scene when its panel is one screen below the window (`NEAR = "100% 0px"`). The panel starts about 1 510 px from the top, so in any window taller than about 755 px the browser fetches three, fiber, drei and GSAP (a 300 KB gzip chunk), builds the scene and uploads the textures before the visitor has scrolled. Measured without a GPU: canvas present without scrolling at 1440×760, 1440×789, 1350×940, 1920×960 and 1920×1080; long tasks of 2.3 s and 1.4 s at 1350×940; PageSpeed desktop 70, TBT 4 120 ms, the 3D chunk 4.6 s of CPU. Not at 1280×720, 1366×657, 1536×730 or on a phone. The e2e test "brings the 3D code only when the section comes near" runs only at 390×844, so it never saw this. docs/BRIEF.md section 4 "Загрузка" promises that the 3D does not affect the home page's first load — on most computers it does.
2. **The reveal follows the scroll position** (`animation-timeline: view()`). A block at the bottom edge of the window stays semi-transparent until the visitor scrolls further, and scrolling back fades blocks out again. Lighthouse: `/karriere` accessibility 96 (contrast on the `<li>` items of "Was wir bieten"); PageSpeed desktop on the home page 96 (the intro of "Was wir bauen"). The e2e axe checks freeze the animations first, so they never saw it.
3. **Tests miss both:** the lazy-load test runs only at 390×844; axe runs with motion frozen.
4. **Process files are stale:** progress.md stops at session 66 while `main` is at 69; there is no CLAUDE.md.
5. **Dead dependency:** `@payloadcms/storage-vercel-blob` has not been imported anywhere since D6 removed the photos; `BLOB_READ_WRITE_TOKEN` is still in .env.example, README, docs/BRIEF.md and the stack line of AGENTS.md.
6. **JavaScript weight:** 14 KiB of legacy polyfills (`Array.prototype.at`, `flat`, `flatMap`, `Object.fromEntries`, `Object.hasOwn`, `String.prototype.trimEnd`) in one shared chunk on the live site; 183 KiB of unused JavaScript on the home page, 127 KiB of it in the 3D chunk.
7. **Versions behind:** next 16.4.6 → 16.5.x; payload and every `@payloadcms/*` 3.93.0 → the latest 3.9x; next-intl 4.15 → 4.17; other patches. TypeScript 5.7 → 7 is out of scope.
8. **Only Chrome was ever checked:** Firefox, Safari (WebKit) and a real phone never were (progress.md, session 66).
9. **Small visible issues:** the link "Animation überspringen" hangs as a small underlined line above the scene at all times; on the home page the workbench drawing appears three times (first screen, jobs, about), the kitchen and the door twice each.
10. **Forms** have a trap field and a three-second minimum but no rate limit. Fine for the demo: leave it, note it in decisions.md.
11. **`npm audit`:** 11 advisories inside Payload's and cross-env's dependencies. Leave them, as decided before; check again after the Payload update.

Not a defect: on a full-page screenshot the home card "Einbauschrank unter der Dachschräge" looked empty. The picture loads lazily and had not arrived yet; scrolled to, it is there.
</audit_findings>

<concept>
The look Stage B builds: **«Werkstatt im Licht»** — chosen by Fedor on 17.12.2026 from real references. The pages are light and quiet, like a gallery of finished work in daylight; the workshop appears as dark, warm, full-screen moments. The photographs carry the wood and the warmth; the interface itself stays almost black and white.

**References** — compare with them side by side, at the same window size:
- Zeitraum, https://www.zeitraum-moebel.de — huge, light type, a lot of white, an italic for a few lead-in words, no decoration. Take: the type and the space.
- TEAM 7, https://www.team7-home.com/de/de/ — one warm photograph across the first screen with a short, large title; calm, light sections below it; thin line drawings instead of icons. Take: the first screen and the calm sections.
- Holzrausch, https://www.holzrausch.de — full-screen photographs in warm, dark, cinematic light, almost no text. Take: the dark moments, for the workshop only.
- Secondary: Benchmark, https://benchmarkfurniture.com — pairs of photos with short serif-italic captions, one deep band of colour; deVOL, https://www.devolkitchens.co.uk — each project told like a magazine story. Their English, classic styling is not the goal.

What "expensive" means here:
- **Typography carries the page.** A light grotesk, used large: as a guide 88–128 px for the home page's display on a computer and 44–56 px on a phone, in a light weight (300), tracked tighter at display sizes; a clear jump between display, section headings and text. A serif italic only for a few words — a lead-in, an emphasis in the large intro statement — never for running text. Reading text 17–18 px on a computer, line height about 1.6, 60–70 characters a line. Lining figures; balanced headings; no widows in headings.
- **Space.** Fewer elements per screen; a big vertical rhythm (as a guide 160–200 px between sections on a computer, 96–120 px on a phone); one idea per section; real full-width moments.
- **Colour.** Warm paper and warm ink, almost no colour in the interface: the wood and the warmth come from the photographs. Dark, warm bands (a near-black with brown in it) only where the workshop speaks — the process on the home page, the workshop on the about page, the careers page. One accent, the brand's deep fir green, in small doses only: links, focus, the signature detail, the logo — never a band or a large surface. No pale tints between sections: neighbouring sections are either the same paper or clearly paper against dark.
- **Photographs staged like a magazine.** Large, cropped with intent, on calm backgrounds: finished work in daylight on light sections, the workshop on dark bands. Never the same photo twice on one page. Text over a photo only on a calm area of it, with the contrast measured on the actual pixels (4.5:1, large text 3:1), helped by a soft gradient where needed; otherwise the text sits beside or below the photo.
- **One signature detail:** a dimension line (Maßlinie) — a thin line with end ticks — used sparingly: beside section numbers, under the facts of a project, in the frame of the 3D scene.
- **Motion that feels made by hand:** headings rise in by lines from behind a mask; photographs open once (a clip from the bottom with a very slight settle in scale); lists follow one another; cards, buttons and links answer the hover quietly (a photo moves a few percent closer, a line draws under a link). Nothing loops, nothing moves by itself after the first screen, nothing fades back.
- **Curated content:** a project page reads like a short story (task, solution, facts, details), not like a database row.

**Final values** — confirmed by Fedor on 18.12.2026 (decision 11); the tokens in `@theme` carry them from B2 on:
- Colours: paper #F6F4EF; ink #1C1A17; secondary text #5E574F; dividers #E2DDD4; the border of a form field #8F877C (3.2:1 on paper); the dark band #171411, with text in the paper colour, secondary text #A89F94, the line on dark #3A342E and the border of a field on dark #6E655B (3.2:1 on the dark); the accent, the brand's fir green, #1F4537 — never on the dark band (1.7:1 there). Every text/background pair at 4.5:1 or more (large text 3:1); the contrast unit test holds them.
- Fonts: Albert Sans (variable; 300 for display and headings, 400 for text, 500 for buttons and labels) with Instrument Serif Italic for the few italic words — the intro statement and the first words of the facts under the first screen, nowhere else. Both OFL 1.1, through `next/font`. They replace Atkinson Hyperlegible Next and Zilla Slab.
- Type scale (phone → monitor): display 46 → 120 px, h1 40 → 80, h2 32 → 56, h3 22 → 28, statement 28 → 60, lead 19 → 22, body 17 → 18, small and label 15.

**Forbidden** — Maxon's "Чего избегаем" (docs/BRIEF.md section 3) plus: AI images; photos other than those of docs/photos.md; new 3D; scroll-jacking (the wardrobe's pin stays the only pinned scroll); custom cursors and cursor followers; parallax on everything; autoplaying video; text over busy parts of a photo; filters that make the photos look fake; motion that loops or starts by itself after the first screen; anything that fades content out again. If the look wants an item from Maxon's list on purpose (small capitals above a heading, say), say so in the report and Fedor decides.
</concept>

<technology>
- Stack unchanged (AGENTS.md "Стек"). Before writing Next.js code, read `node_modules/next/dist/docs/` (AGENTS.md).
- **Motion:** IntersectionObserver, CSS transitions and keyframes, the Web Animations API and GSAP (installed, ScrollTrigger included) are all allowed. The first-load budget in `<performance>` decides how much JavaScript a page can carry. Check the licence of every GSAP plugin you use and write it in decisions.md. Lenis is gone (decision 12, session 77): the browser scrolls the page itself.
- **Fonts:** through `next/font`, self-hosted; free licence (OFL or similar); latin subset with umlauts and ß; at most two families; at most four font files on the first screen. Licences go to docs/credits.md.
- **Photos:** the files of docs/photos.md, downloaded by you. Originals in a git-ignored folder, web masters in the repository. Served from our own domain — through `next/image` with static imports (width, height and a blur placeholder come for free) or as sizes made at build time; your call, and nothing that costs money: read Vercel's current image limits for the Hobby plan in its docs and stay far inside them. `sharp` is installed. Which photo a block shows: the `visual` select of Projects, Services and the home page keeps its nine keys — no schema change, Maxon's production content stays valid — and a registry in code turns a key into a photo per context; the home page's hero, about and careers blocks get theirs by block (docs/photos.md, "How the site picks a photo"). The field's labels and descriptions in the admin may change: they are not schema.
- **New runtime packages:** only with Fedor's yes. Ask in the report, with your recommendation, and work without the package in the meantime. Dev-only tools for checks (Lighthouse through npx, Playwright's Firefox and WebKit) need no yes.
- **Payload:** no schema change unless a session cannot reach its must without one. Then a migration in the same commit (README, migrations) and `npm run generate:types`.
- **3D:** the scene's code changes only in A1 (loading), A2 (the frame cadence while the panel is pinned, and the fallback for software rendering — session 71's message) and B2 (colours and the frame around the canvas). No new geometry, materials, lights or camera moves.
</technology>

<performance>
Targets, on every one of the 15 pages unless said otherwise:
- Lighthouse performance ≥ 95 with the mobile preset and with the desktop preset; accessibility 100; best practices 100; CLS 0. On the production build (`npm run build`, then `npm run start`), median of three runs; the branch and `main` built and measured in the same sitting.
- Home page, desktop preset: TBT ≤ 200 ms. At 1920×1080, from load to the first scroll: no long task over 200 ms.
- First-load JavaScript: no page more than 15 KB gzip above `main` of 16.12.2026 (`ce48328`) because of motion or fonts. Report the numbers per page.
- The 3D chunk is at most 300 KB gzip (docs/BRIEF.md section 4 "Скорость"); every growth is named in the report with its reason (Fedor, 17.12.2026 — until then the rule was "does not grow"; A1's fix of defect 1 cost 788 bytes, accepted). The wood textures stay within the budgets of the same section.
- Machine noise: compare with `main` measured in the same sitting. One repeat is allowed if a run looks like noise. Fedor's laptop may run another project at the same time — say so in the report if the numbers jump.
- Photos: the photo that is a page's LCP element (the home page's first screen, and every page that opens with a photo) loads with high priority and never lazily, in AVIF or WebP at the size the window needs; every other photo loads lazily; every photo has its size or aspect ratio reserved (CLS 0). As a guide, the first screen's photo stays under 150 KB with the mobile preset.

**The 15 pages:** `/`, `/en`, `/leistungen`, `/leistungen/kuechen`, `/referenzen`, `/referenzen/wohnkueche-in-eiche`, `/ueber-uns`, `/karriere`, `/karriere/schreiner`, `/karriere/danke`, `/anfrage`, `/anfrage/danke`, `/kontakt`, `/impressum`, `/datenschutz`. Plus the 404 page for visual checks.
**The four sizes:** 390×844 (phone), 768×1024 (tablet), 1440×900 (laptop), 1920×1080 (monitor).
**The three browsers:** Playwright's Chromium, Firefox and WebKit.
</performance>

<fallbacks_and_accessibility>
- Reduced motion: nothing moves, everything is visible at once. No JavaScript: every block is visible, the forms work as now (forms-no-js.spec.ts).
- At rest — once the page has loaded, and one second after scrolling stops — no text on screen is semi-transparent, and a block that has appeared never fades again.
- Contrast: 4.5:1 for text, 3:1 for large text and UI borders, in the new palette; the contrast unit test covers every text/background pair of the new tokens.
- Keyboard: visible focus everywhere; the skip links work; the phone menu keeps focus inside and closes with Escape; a focused block is fully visible at once.
- Lighthouse accessibility 100 and axe 0 violations with motion running, not only with motion frozen.
- Touch targets at least 44×44 px on the phone.
- Every photo has an alt text from the messages that says what it shows; a crop that only repeats what its neighbour shows has an empty alt.
- Zoom to 200% on a computer: no cut text, no overlap.
</fallbacks_and_accessibility>

<integration>
- Texts only in `messages/de.json` and `messages/en.json`. German stays the main language; new German texts in the voice of the existing site; English mirrors the German.
- Content only from Payload. If a design wants content that does not exist, use the existing fields. Never invent facts or numbers (AGENTS.md rule 12).
- **Tests.** Tests of behaviour, accessibility, security, SEO, forms and the 3D scene stay and must pass. Tests that pin the old look or the old motion rule — `rhythm.spec.ts`, `scroll-motion.spec.ts`, `scroll-motion.test.ts`, the values in `tokens.test.ts` and `contrast.test.ts`, the look-related parts of `home.spec.ts` and `visual-files.spec.ts` — are rewritten for the new rules in the session that changes the look. Never delete or skip a test to make the suite green. List every rewritten test and why in decisions.md. The tests of the drawings in code (the motifs, `visual-files`, the `/visuals` route, CodeVisual, TiltVisual, ReliefRoom) go in B4 together with that code — that is not skipping; what they guarded that still matters (every block that had a picture has one, no picture twice on a page, lazy below the first screen, alt text present) gets a test for the photos first.
- **Photos and credits:** alt texts in `messages/de.json` and `messages/en.json`; every photo the site uses is credited in docs/credits.md (photographer, link to the photo's page, Unsplash License) and in a "Bildnachweis" section of the Impressum, with its texts in the messages like every other text.
- **Screenshots** go to `docs/screenshots/<session>/` and are never committed. Before/after sheets for every page a session changes.
- **Docs follow the code:** AGENTS.md, the changed sections of docs/BRIEF.md, README, decisions.md and progress.md are updated in the session that changes the rule.
</integration>

<stage_a>
**Stage A — glitches and bugs (sessions 70–72)**

**A1 — session 70: takeover and the two big holes**
1. **Environment.** `node -v` (26.x expected; anything else — write it in the report and go on). `.env.local` has `DATABASE_URI` (Fedor's own database), `PAYLOAD_SECRET` (if empty, set a random value of 32+ characters), `MAIL_TRANSPORT=log`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. The database answers and has the demo content; if it is empty, `npm run seed` — only on this local database, never on production. No `DATABASE_URI`, or no answer: stop and report.
2. Branch `s70-fixes` from `main`. Commit this brief; status "Stage A — in progress", a journal entry.
3. **Takeover.**
   - CLAUDE.md in the root with one line: `@AGENTS.md`.
   - AGENTS.md: Maxon's decisions become Fedor's; a section "Процесс": one session = one branch from `main`; merge into `main` with a real merge, not squash, only when the session's merge condition holds; never push (Fedor pushes); session number and start and end time from Get-Date in progress.md and in the report; the report in Russian, without tables, at most three questions; while the agent works, Fedor runs no `npm run dev` and no preview (shared `.next`); screenshots in `docs/screenshots/`, never committed.
   - progress.md: a fresh "Где остановились": E2 (session 69) is merged; this brief replaces E3–E8; sessions continue from 70. The older sections stay below it.
   - decisions.md: "16.12.2026 — Фёдор принимает проект", with Fedor's decisions from `<context>`.
   - docs/design-audit.md: one line at the top of section 7 — replaced by docs/upgrade-brief.md.
4. **Defect 1, the 3D scene at page open.** First measure `main`: at 1280×720, 1440×900, 1920×1080 and 390×844 — is the 3D code fetched and the canvas created without scrolling; long tasks before the first scroll; Lighthouse on the home page with both presets. Then fix it: the scene loads when the visitor is actually heading for it and never blocks the main thread for long. How is yours. The still picture stays until the scene is ready, as now. Measure the same way again. Rewrite docs/BRIEF.md section 4 "Загрузка" so it is true.
5. **Defect 2, the reveal.** A block appears once, when it comes into view, and then stays fully opaque; scrolling back changes nothing; a block that is in the window at load is fully visible at once or within the motion's duration; short pages show everything. Keep today's feel of the motion (about 600 ms, up to 24 px, the same curve) — Stage B restyles it. Rewrite AGENTS.md rule 13 and docs/BRIEF.md "Движение" for the new behaviour, and the scroll-motion tests with them.
6. **Defect 3, the tests.** The lazy-load test also at 1440×900 and 1920×1080. One axe pass per page with motion running: after load, and after scrolling to the end and one second at rest.
7. **Defect 5.** Remove `@payloadcms/storage-vercel-blob` and `BLOB_READ_WRITE_TOKEN` everywhere: package.json and the lock file, .env.example, README, docs/BRIEF.md, the stack line of AGENTS.md, the env-var unit test.
8. **Review:** one pass, one subagent on Opus, finished before the Lighthouse runs. Fix what it finds that is a real bug.
9. Checks; merge if the condition holds.
10. Commit, update progress.md, write the report, stop.

**Merge condition A1**
- typecheck, lint, unit tests and build clean;
- the whole e2e suite green (one repeat of a failed test, only if it looks like machine noise);
- at 1280×720, 1440×900, 1920×1080 and 390×844: after load and 10 s without scrolling, the 3D code has not been fetched and there is no canvas;
- at 1920×1080: no long task over 200 ms from load to the first scroll; scrolling toward the scene at 300 px/s, no long task over 200 ms (list every one over 50 ms in the report);
- at 1440×900 and 1920×1080, scrolling at 300 px/s from the top: the scene has replaced the still picture by the time its panel pins;
- Lighthouse on the home page, median of three: desktop performance ≥ 95 and TBT ≤ 200 ms; mobile performance ≥ 95; no score more than 2 points below `main`;
- Lighthouse accessibility 100 on the 15 pages, both presets, motion running;
- on every page, after scrolling to the end and back to the top: one second after the scroll stops, no text block has an opacity below 1;
- CLS 0 on the home page.

**A2 — sessions 71 and 72.** Split in two by Fedor on 17.12.2026, so that no session runs for five hours. The numbered steps of "The original A2" below keep their wording; each part says which of them it does.

**A2, part 1 — session 71, branch `s71-stack`: versions, polyfills, and the scene's two open points from A1**
1. Branch `s71-stack` from `main`; a journal entry.
2. What A1's report left out: progress.md "Где остановились" describes session 70, and docs/BRIEF.md section 4 "Загрузка" the new loading of the scene. Add what is missing.
3. **Defect 7, versions** — step 5 of the original A2, inside the same majors only. Not three, `@react-three/*`, drei, GSAP or Lenis: the scene stays as tested. After Payload: `npx payload migrate:create` must write nothing (if it does: read it, keep it only if Payload really needs it, explain in decisions.md); then `npm run generate:types`; `npm audit` — look only, no fix.
4. **Defect 6, polyfills** — step 4 of the original A2, at most 30 minutes.
5. **A frame only every other frame.** While the panel is pinned, the scene draws in every other frame of the page. Find the cause. If it is a decision of Maxon's (decisions.md, history-notes.md): leave it, describe it, ask Fedor in the report with a recommendation. If it is an accident: fix it — while the panel is pinned and the scroll moves, the scene draws in every frame of the page; its look and behaviour do not change. Check also whether the frame meter of `quality.ts`, which counts only frames of the scene that follow one another, measures at all during the scroll. At most one hour; if it does not work out, undo the step, write the findings in progress.md and go on.
6. **Software rendering.** A browser without a graphics card draws WebGL in software: about 4 frames a second, every frame a task of 250 ms. Such a visitor gets the fallback of docs/BRIEF.md section 4 — the picture and the six captions as a list, nothing pinned — decided, if that can be done reliably, before the 3D code is fetched. It is a choice, not a failure, as with reduced motion: `console.info`, no warning. With a real graphics card the scene runs as before. The scene's tests go on testing the scene itself, not the picture; the new path gets a test of its own. docs/BRIEF.md section 4 "Запасной вариант" says so.
7. **Review:** one pass, one subagent on Opus, finished before the Lighthouse runs. Fix what it finds that is a real bug.
8. Checks on the production build, the branch against `main`, Lighthouse as the median of three; merge if the condition holds.
9. Commit, update progress.md and this brief's status and journal, write the report, stop.

**Merge condition A2, part 1**
- typecheck, lint, unit tests and build clean; the whole e2e suite green;
- `migrate:create` wrote nothing, or the new migration is explained in decisions.md;
- step 5, with a graphics card, at 1440×900 and 1920×1080, scrolling at 300 px/s through the pinned panel: the scene draws in at least 90 % of the page's frames; the page's frame rate is not below `main`'s; no task over 200 ms; the ladder of details measures the frame rate during the scroll too;
- step 6, software rendering as in A1's measurement without a graphics card: the picture and the captions as a list, nothing pinned; our code writes no error and no warning to the console; whether the 3D code was fetched goes into the report;
- the 3D chunk at most 300 KB gzip; first-load JavaScript on every page at most 15 KB gzip above `ce48328`;
- Lighthouse on the home page: desktop performance ≥ 95 and TBT ≤ 200 ms, mobile performance ≥ 95; no score more than 2 points below A1's;
- Lighthouse accessibility 100 on the 15 pages, both presets, motion running;
- CLS 0 on the home page.

Steps 5 and 6 stand on their own: if one of them misses its point or waits for Fedor's answer, only that step is undone and the rest may merge. One repeat of a check is allowed, and only if the failure looks like machine noise.

**A2, part 2 — session 72, branch `s72-sweep`: the sweep in three browsers**
Steps 2, 3 and 6 of the original A2, then its steps 7 and 8, with "Merge condition A2, part 2" below.

**The original A2** (written 16.12.2026 for one session)
1. Branch `s71-sweep` from `main`. *(Now `s71-stack` for part 1 and `s72-sweep` for part 2.)*
2. **Sweep:** the 15 pages and the 404 at the four sizes in the three browsers — load, scroll to the end and back, screenshot. Look for console errors and warnings; horizontal overflow; overlaps (the phone action bar over content, the header over anchors); the 3D scene in each browser, with a clean fallback where WebGL is missing; both forms filled and sent with `MAIL_TRANSPORT=log`, with their errors and thank-you pages; the language switch on every page; the phone menu; the request form and the application form with the keyboard only. *(Part 2.)*
3. Fix every bug found: anything broken, cut, overlapping, unreadable, or different between the browsers. Visual weaknesses that are not bugs go to a list in progress.md for Stage B. Defect 9's skip link and repeats wait for Stage B. *(Part 2.)*
4. **Defect 6:** find where the legacy polyfills come from (at most 30 minutes). Ours — fix them (browserslist or code). Next.js internals — write the finding in decisions.md and move on. *(Part 1.)*
5. **Defect 7:** patch and minor updates within the same majors: next; payload and every `@payloadcms/*` to one version; next-intl; react and react-dom patches; vitest; @playwright/test; biome. Not three, `@react-three/*` or drei — the scene stays as tested. After Payload: `npx payload migrate:create` must report no changes (if it writes a migration, read it, keep it only if Payload really needs it, explain in decisions.md); `npm run generate:types`; `npm audit` again. *(Part 1.)*
6. A small cross-browser smoke in e2e: in Firefox and WebKit every one of the 15 pages loads without console errors and shows its H1. The full suite stays on Chromium. *(Part 2.)*
7. Checks; merge if the condition holds.
8. Commit, update progress.md, write the report, stop.

**Merge condition A2, part 2**
- typecheck, lint, unit tests and build clean; the whole e2e suite green on Chromium; the smoke green on Firefox and WebKit;
- 0 console errors on the 15 pages in the three browsers;
- no horizontal overflow and no overlap on the 15 pages at the four sizes in the three browsers — by script, and by eye on the screenshots;
- Lighthouse as in A1, no score below A1's;
- every bug found is fixed, or named in the report with the reason it is not.
</stage_a>

<stage_b>
**Stage B — the expensive look (sessions 73–78; sessions 74 and 76 are outside the plan: the smoothness of the scroll, and the review of the code with the smoothness as Fedor sees it)**

Rewritten 17.12.2026: Fedor chose the photos (docs/photos.md) and the look (`<concept>`). B1 builds that one look with the real photos instead of three directions.

**B1 — session 73: the photos and the style page, then stop for Fedor**
1. Branch `s73-look` from `main`.
2. **Photos.** Download the 22 files of docs/photos.md (links and sizes there). On each photo's page check once more that it is free under the Unsplash License, not Unsplash+; if one is not, or is gone, leave it out and name it in the report. Originals into a git-ignored folder. Web masters into the repository: cropped for their places (docs/photos.md, the table and its notes), one light common grade so the series sits together, sensible sizes. The registry of `<technology>`. Credits in docs/credits.md.
3. **The style page** `/dev/stil` — dev-only, answering 404 in production like `/dev/ui`. With the site's real content and photos it shows: the home page's first screen with the header over the hero photo; the large intro statement; "Was wir bauen" with the four service photos; the dark workshop band; a row of project cards; the frame of the 3D section with its still picture (the scene itself need not run there); a type specimen (display, h1–h3, lead, body, small, the italic); the palette with contrast numbers; buttons and links with their hover; the dimension line; one reveal of a heading and of a photo. The two font pairs of `<concept>` on the first screen and in the type specimen, switchable on the page.
4. **Sheets for Fedor:** the style page at 1440×900 and 390×844, with each font pair, each next to Zeitraum, TEAM 7 and Holzrausch at the same size (decline their cookie banners).
5. Your recommendation: which font pair, and every place where you would move away from `<concept>`, with the reason.
6. Checks: typecheck, lint, unit tests, build. No e2e needed (a dev page and new files only).
7. **Do not merge.** Commit, update progress.md, write the report with the commands and addresses to look at, stop.

**B2 — session 75: the system and the home page** (the message brings Fedor's choice and remarks)
1. Branch `s75-system` from `s74-smooth`: it carries the photos, the registry, the credits and session 74's fixes of the scroll.
2. Tokens in `@theme` — colours, type scale, spacing, motion settings; the font pair Fedor chose; `src/lib/theme-colors.ts` in sync; the new text/background pairs in the contrast unit test.
3. Components in the new look: the header (over the hero photo and over paper; the phone menu), the footer, buttons, links, cards with photos, section headings, light sections and dark bands, form fields and choices, the dimension line, the phone action bar. `/dev/ui` shows them all.
4. The home page, block by block, with photos instead of drawings: Hero (photo 1), Services (4–7), the 3D section, Projects (their photos), Process — "So arbeiten wir" — as the dark workshop band (18), Jobs (3), AboutTeaser (2), Testimonials, Contact. The 3D section framed into the new look: background, headings, step captions, and the skip link as a proper part of the scene instead of a stray underlined line; the scene's code only for colours and the frame (`<technology>`).
5. AGENTS.md rule 5, and every other rule that says pictures are drawn in code, rewritten for the photos (decision 7); docs/BRIEF.md section 3 gets a pointer to this brief.
6. Rewrite the tests that pinned the old look (`<integration>`). Remove `/dev/stil`.
7. Checks: the full suite; `scripts/sweep.mjs` in the three browsers at the four sizes (decision 10); screenshots of the home page at the four sizes in the three browsers, with before/after sheets; Lighthouse on the 15 pages.
8. **Do not merge: Fedor looks first.** Commit, update progress.md, write the report, stop.

**B3 — session 77: every other page, and the motion**
1. Continue from `s76-review`, which carries B2 and session 76's fixes, after Fedor's remarks (or branch from `main` if he had them merged).
2. Every other page in the new system, with photos where a drawing is today (docs/photos.md, "How the site picks a photo"): services and a service; projects and a project — a project page that reads like a short story (task, solution, facts with the dimension line, a strip of details from crops of its own photo and one of the detail photos 14–16); about (2, and the workshop as a dark band with 19); careers and a job (17, 18 and 3); the request form and its steps; contact (20); the imprint with its "Bildnachweis", and privacy; both thank-you pages; the 404.
3. **The motion system** of `<concept>`: everything plays once; reduced-motion and no-JavaScript fallbacks; the settings are tokens. Page transitions only if the installed Next.js supports them cleanly — read its docs; otherwise none.
4. Checks: the full suite; `scripts/sweep.mjs` in the three browsers at the four sizes (decision 10), which also takes the screenshots of every page; Lighthouse on the 15 pages.
5. **Do not merge: Fedor looks first.** Commit, update progress.md, write the report, stop.

**B4 — session 78: the finish**
1. Fedor's remarks on B2 and B3.
2. **The drawings go.** Remove the drawing code and everything that only served it: `src/components/visuals/`, CodeVisual, TiltVisual, ReliefRoom, `src/lib/visual-files.ts`, the `/visuals` route, the drawing-only parts of `src/lib/visuals.ts`, `src/lib/motion.ts`, `src/lib/theme-colors.ts` and `src/lib/content.ts`, and their tests (`<integration>`). Keep: the `visual` field with its nine keys (`<technology>`), which reads "Bild" / "Photo" in the admin, with descriptions that say what it picks; the 3D scene and its still picture (WardrobePicture), with whatever of the drawing code it needs moved next to it; every migration file as it is.
3. No photo twice on one page — a test on the 15 pages.
4. The open points of docs/design-audit.md that the new look did not absorb (G3, G9, G10) — fixed, or a line in progress.md why they are gone.
5. Docs: AGENTS.md; docs/BRIEF.md section 3 replaced by the new system or by a pointer to it; README; decisions.md; docs/credits.md complete. Status "Stage B — complete, awaiting owner review".
6. Final checks — merge condition B, with `scripts/sweep.mjs` in the three browsers at the four sizes (decision 10).
7. If it holds, merge the branch that carries Stage B (`s76-review` or the one that continues it) into `main` with a real merge. Commit, update progress.md, write the report with what Fedor should look at before he pushes, stop.

**Merge condition B** (B4; B2 and B3 report the same numbers)
- typecheck, lint, unit tests and build clean; the whole e2e suite green on Chromium; the smoke green on Firefox and WebKit;
- 0 console errors on the 15 pages in the three browsers, and no warning written by our own code; lines of the browser itself and of three.js are not bugs, every new one is named in the report (decision 9);
- Lighthouse on the 15 pages, median of three, both presets: performance ≥ 95, accessibility 100, best practices 100, CLS 0;
- axe 0 violations with motion running and with reduced motion;
- no horizontal overflow, overlap or cut text on the 15 pages at the four sizes in the three browsers — by `scripts/sweep.mjs` (decision 10), and by eye on its sheets;
- no photo twice on one page; no drawing in code left outside the 3D scene's still picture; no picture loaded from another domain;
- every photo the site uses credited in docs/credits.md and in the Impressum;
- first-load JavaScript per page at most 15 KB gzip above `ce48328`;
- every remark of Fedor's from B1, B2 and B3 done and named in the report.
</stage_b>

<process>
- One session = one branch, named `sNN-<topic>`, from `main` unless `<stage_b>` says otherwise. Commit after every step. Merge into `main` with a real merge, not squash, only when the merge condition holds (A1, A2, B4). B1–B3 do not merge.
- **Never push.** Fedor pushes `main` himself; every push to `main` publishes https://schr1.vercel.app.
- progress.md "Где остановились" is rewritten every session, with the session number and start and end time from Get-Date. Decisions go to decisions.md. This brief's status and journal are updated at the end of every session.
- While you work, Fedor runs no `npm run dev` and no preview: `.next` is shared. Stop every server you started before the report.
- One screenshot run at a time; check on the sheets that each shot shows the page it is named after.
- If something does not work after a few honest attempts: commit what you have, write what blocks you, stop. No loops.
- What this brief answers, decide yourself and write in decisions.md. Taste, new packages, money and anything irreversible: ask Fedor in the report, with your recommendation, and go on without it.
- Subagents: only on Opus, and only where the session message allows them.
</process>

<boundaries>
- Never push or force-push, never rewrite history, never delete a branch without an archive tag `archive/<branch>` first.
- Never touch production: no seed, migration or script against the production database; no Vercel, Neon or Resend settings.
- Never commit `.env.local`, secrets or screenshots; never print a secret's value.
- Never add cookies, analytics, third-party domains, AI images, photos other than those of docs/photos.md, or new 3D. Never load a picture from another domain: the photos are served from ours.
- Never delete or skip a test to make the suite green.
- Never edit `src/app/(payload)` by hand.
- Keep the demo rules: noindex, "Konzeptprojekt", the demo phone, `.example` mail.
</boundaries>

<how_your_turns_end>
The report — in Russian, in simple sentences, without tables: Fedor listens to it by voice.
- First: the session number, start and end time from Get-Date, and the total duration.
- What was done.
- The checks point by point, with numbers — `main` against the branch.
- What was not checked.
- Merged or not; the last commit.
- Commands for Fedor to look at it himself, with the ready address.
- At most three questions, each with your recommendation.
</how_your_turns_end>
