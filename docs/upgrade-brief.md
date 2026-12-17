# Schr1 upgrade brief — fix everything, then an expensive look

**Status:** Stage A — in progress (A1 done and merged, session 70; next: A2, session 71).
**Owner:** Fedor (Федор Школьный), from 16.12.2026. Every decision that AGENTS.md, docs/BRIEF.md and the earlier briefs give to Maxon is Fedor's from now on.
**Agent:** Claude Code, model Fable 5.2, effort xhigh. One session at a time.
**Written:** 16.12.2026 by Claude in Fedor's chat, from an audit of `main` `ce48328`.

## Journal
- 16.12.2026 — brief written. Next: A1, session 70.
- 16.12.2026 — session 70 (A1) started on branch `s70-fixes` from `main` `ce48328`. Environment checked: Node 26.13.1; Fedor’s development database answered but was empty, filled with `npm run seed`.
- 17.12.2026 — session 70 (A1) finished. Defects 1, 2, 3 and 5 fixed, one review pass done. Merge condition A1 holds: e2e 637 of 637; home page Lighthouse desktop 73 → 100 (TBT 814 → 0 ms), mobile 100 → 100; accessibility 100 on the 15 pages with both presets; no 3D code and no canvas after 10 s without scrolling at the four sizes. `s70-fixes` merged into `main` with a real merge, not pushed. Open: the 3D chunk grew by 788 bytes gzip (298 661, budget 300 KB). Next: A2, session 71.

<context>
**What this is.** Schreinerei Tannrieder is Maxon's portfolio site for a fictional joinery in Upper Bavaria (docs/BRIEF.md, section 2). Sessions 1–69 built it: Next.js 16, Payload 3, Tailwind 4, next-intl; services, projects, careers, a three-step request form and an application form; every picture drawn in code (CodeVisual); one 3D scene on the home page, "Vom Brett zum Schrank". Live at https://schr1.vercel.app — the Vercel, Neon and Resend accounts are Maxon's.

**Where it stands** (16.12.2026, `main` `ce48328`, session 69 = E2). Technically solid: typecheck and lint clean, 1052 unit tests and 587 e2e tests green, no console errors on 14 pages at 1440 and 390 px, PageSpeed on a phone 100 / 100 / 100. Three problems: (1) on a computer the 3D scene loads as the page opens — PageSpeed desktop 70, TBT 4.1 s; (2) the scroll-linked reveal leaves text semi-transparent at rest and fades blocks out again on the way back; (3) the look is a tidy template, not an expensive bespoke joinery.

**Fedor's decisions, 16.12.2026**
1. Fedor takes the project over from Maxon. Wherever AGENTS.md or a brief says "решение Максона" or "Максон решает", read Fedor.
2. Six sessions, five if things go well. Stage A — glitches and bugs, sessions 70–71. Stage B — a beautiful, expensive look, sessions 72–75. "Wow, but not a 3D wow": no new 3D work; the wardrobe scene keeps its behaviour and is only framed into the new look.
3. Model for every session: Fable 5.2, effort xhigh. Subagents only on Opus, and only where the session message allows them.
4. Maxon's plan E3–E8 (docs/design-audit.md, section 7) is replaced by this brief. Its findings stay as input for Stage B.
5. Rules lifted: the motion rule "CSS only, `animation-timeline: view()`" (AGENTS.md rule 13) — JavaScript reveals and GSAP are allowed; "no dark-green blocks" (Maxon's answer in docs/design-audit.md, section 9) — dark full-width bands are allowed; the fonts, type scale, colours and spacing of docs/BRIEF.md section 3 and docs/REDESIGN.md — may change in Stage B through the direction Fedor picks in B1; "Смелость тратим в одном месте" — the whole site may be bold now, in a quiet, premium way.
6. Rules kept: AGENTS.md hard rules 1–12; demo mode (noindex, "Konzeptprojekt", demo phone, `.example` mail); privacy (no cookies, no third-party domains, fonts self-hosted); content only from Payload, texts only in `messages/*.json`; colours, fonts and spacing only as tokens in `@theme`; pictures drawn in code — no photos, stock or AI images; the 3D scene's behaviour, fallbacks and budgets (docs/BRIEF.md, section 4), except its loading, which A1 fixes.

**Documents.** Where this brief conflicts with an older document, this brief wins. Still valid: AGENTS.md (after A1 updates it); docs/BRIEF.md sections 2, 4 and 5, and section 3 until B2 replaces it; docs/design-audit.md as a list of known weaknesses; decisions.md; history-notes.md. Superseded: the E3–E8 plan; rule 13 and BRIEF "Движение" (rewritten in A1 and again in B3); docs/REDESIGN.md as the source of the look (after B2).
</context>

<goal>
After session 75:
- No known bug. Nothing a visitor could notice as broken — in Chrome, Firefox or Safari, on a phone, a tablet or a computer.
- Lighthouse on every page: performance ≥ 95 with the mobile and with the desktop preset; accessibility 100; best practices 100; CLS 0. SEO stays low on purpose (demo noindex).
- The site reads as a premium bespoke joinery: calm and confident, large type, deep colour, generous space, refined detail and motion — a site a client would believe costs money. Fedor judges it against real premium references, side by side.
- The 3D wardrobe behaves as today and sits naturally in the new look.
</goal>

<must_and_optional>
**Must:** defects 1–9 below (10 and 11 stay as they are, with a note); the bug sweep of A2; a new visual system chosen by Fedor in B1 and applied to every page and component; a motion system that plays once, never leaves text semi-transparent at rest and has reduced-motion and no-JavaScript fallbacks; no drawing twice on one page; all tests green, rewritten where they pinned the old look.

**Optional,** only when a session's must is done: further patch updates; new drawings in code for the workshop (the E3 motifs) where B4 needs them to remove repeats; page transitions in B3, only if the installed Next.js supports them cleanly.

**Out of scope:** new 3D (scenes, renders, models); photos, stock or AI images; new pages or features (no configurator, no blog); Payload schema changes for their own sake; TypeScript 7; hosting, domain, Vercel, Neon or Resend settings; anything that costs money.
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
The look Stage B aims for: **"Werkstatt im Licht"** — the site of a joinery that people pay well. Quiet, large, material. Confidence through restraint, not decoration.

What "expensive" means here:
- **Typography carries the page.** A display face with character, used large: today's home H1 is 60 px — as a guide, 80–120 px on a computer, with a clear jump between display, section headings and text. Comfortable reading text. Careful details: lining figures, balanced headings, no widows in headings.
- **Space.** Fewer elements per screen, a bigger vertical rhythm, one idea per section, real full-width moments.
- **Colour with depth** instead of pale tints: deep fir green and/or graphite as full-width bands, warm light paper, wood only in the drawings. Clear contrast between neighbouring sections (today 1.06 and 1.15).
- **Pictures drawn in code, staged like photographs in a magazine:** large, cropped with intent, on backgrounds that suit them, never the same drawing twice on one page.
- **One signature detail** that makes the site recognisable — Maxon's audit (G8) suggests a dimension line (Maßlinie) or a live edge (Waldkante). Used sparingly.
- **Motion that feels made by hand:** headings and pictures reveal once with a precise curve; small responses on cards, buttons and links; nothing loops, nothing moves by itself after the first screen, nothing fades back.
- **Curated content:** a project page reads like a short story (task, solution, facts, details), not like a database row.

**Forbidden** — Maxon's "Чего избегаем" (docs/BRIEF.md section 3) plus: photos, stock or AI images of any kind; new 3D; scroll-jacking (the wardrobe's pin stays the only pinned scroll); custom cursors and cursor followers; parallax on everything; autoplaying video; text over busy pictures; motion that loops or starts by itself after the first screen; anything that fades content out again. If a direction in B1 wants an item from Maxon's list on purpose (small capitals above a heading, say), it says so and Fedor decides.
</concept>

<technology>
- Stack unchanged (AGENTS.md "Стек"). Before writing Next.js code, read `node_modules/next/dist/docs/` (AGENTS.md).
- **Motion:** IntersectionObserver, CSS transitions and keyframes, the Web Animations API and GSAP (installed, ScrollTrigger included) are all allowed. The first-load budget in `<performance>` decides how much JavaScript a page can carry. Check the licence of every GSAP plugin you use and write it in decisions.md. Lenis stays as it is.
- **Fonts:** through `next/font`, self-hosted; free licence (OFL or similar); latin subset with umlauts and ß; at most two families; at most four font files on the first screen. Licences go to docs/credits.md.
- **New runtime packages:** only with Fedor's yes. Ask in the report, with your recommendation, and work without the package in the meantime. Dev-only tools for checks (Lighthouse through npx, Playwright's Firefox and WebKit) need no yes.
- **Payload:** no schema change unless a session cannot reach its must without one. Then a migration in the same commit (README, migrations) and `npm run generate:types`.
- **3D:** the scene's code changes only in A1 (loading) and B2 (colours and the frame around the canvas). No new geometry, materials, lights or camera moves.
</technology>

<performance>
Targets, on every one of the 15 pages unless said otherwise:
- Lighthouse performance ≥ 95 with the mobile preset and with the desktop preset; accessibility 100; best practices 100; CLS 0. On the production build (`npm run build`, then `npm run start`), median of three runs; the branch and `main` built and measured in the same sitting.
- Home page, desktop preset: TBT ≤ 200 ms. At 1920×1080, from load to the first scroll: no long task over 200 ms.
- First-load JavaScript: no page more than 15 KB gzip above `main` of 16.12.2026 (`ce48328`) because of motion or fonts. Report the numbers per page.
- The 3D chunk does not grow; the wood textures stay within the budgets of docs/BRIEF.md section 4 "Скорость".
- Machine noise: compare with `main` measured in the same sitting. One repeat is allowed if a run looks like noise. Fedor's laptop may run another project at the same time — say so in the report if the numbers jump.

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
- Zoom to 200% on a computer: no cut text, no overlap.
</fallbacks_and_accessibility>

<integration>
- Texts only in `messages/de.json` and `messages/en.json`. German stays the main language; new German texts in the voice of the existing site; English mirrors the German.
- Content only from Payload. If a design wants content that does not exist, use the existing fields. Never invent facts or numbers (AGENTS.md rule 12).
- **Tests.** Tests of behaviour, accessibility, security, SEO, forms and the 3D scene stay and must pass. Tests that pin the old look or the old motion rule — `rhythm.spec.ts`, `scroll-motion.spec.ts`, `scroll-motion.test.ts`, the values in `tokens.test.ts` and `contrast.test.ts`, the look-related parts of `home.spec.ts` and `visual-files.spec.ts` — are rewritten for the new rules in the session that changes the look. Never delete or skip a test to make the suite green. List every rewritten test and why in decisions.md.
- **Screenshots** go to `docs/screenshots/<session>/` and are never committed. Before/after sheets for every page a session changes.
- **Docs follow the code:** AGENTS.md, the changed sections of docs/BRIEF.md, README, decisions.md and progress.md are updated in the session that changes the rule.
</integration>

<stage_a>
**Stage A — glitches and bugs (sessions 70–71)**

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

**A2 — session 71: a bug sweep in three browsers, and versions**
1. Branch `s71-sweep` from `main`.
2. **Sweep:** the 15 pages and the 404 at the four sizes in the three browsers — load, scroll to the end and back, screenshot. Look for console errors and warnings; horizontal overflow; overlaps (the phone action bar over content, the header over anchors); the 3D scene in each browser, with a clean fallback where WebGL is missing; both forms filled and sent with `MAIL_TRANSPORT=log`, with their errors and thank-you pages; the language switch on every page; the phone menu; the request form and the application form with the keyboard only.
3. Fix every bug found: anything broken, cut, overlapping, unreadable, or different between the browsers. Visual weaknesses that are not bugs go to a list in progress.md for Stage B. Defect 9's skip link and repeats wait for Stage B.
4. **Defect 6:** find where the legacy polyfills come from (at most 30 minutes). Ours — fix them (browserslist or code). Next.js internals — write the finding in decisions.md and move on.
5. **Defect 7:** patch and minor updates within the same majors: next; payload and every `@payloadcms/*` to one version; next-intl; react and react-dom patches; vitest; @playwright/test; biome. Not three, `@react-three/*` or drei — the scene stays as tested. After Payload: `npx payload migrate:create` must report no changes (if it writes a migration, read it, keep it only if Payload really needs it, explain in decisions.md); `npm run generate:types`; `npm audit` again.
6. A small cross-browser smoke in e2e: in Firefox and WebKit every one of the 15 pages loads without console errors and shows its H1. The full suite stays on Chromium.
7. Checks; merge if the condition holds.
8. Commit, update progress.md, write the report, stop.

**Merge condition A2**
- typecheck, lint, unit tests and build clean; the whole e2e suite green on Chromium; the smoke green on Firefox and WebKit;
- 0 console errors on the 15 pages in the three browsers;
- no horizontal overflow and no overlap on the 15 pages at the four sizes in the three browsers — by script, and by eye on the screenshots;
- Lighthouse as in A1, no score below A1's;
- every bug found is fixed, or named in the report with the reason it is not.
</stage_a>

<stage_b>
**Stage B — the expensive look (sessions 72–75)**

**B1 — session 72: three directions, then stop for Fedor**
1. Branch `s72-directions` from `main`.
2. **References:** 10–12 live sites of premium joineries, furniture makers and architecture studios, German-speaking first. For each: a screenshot and two sentences on what makes it look expensive, in `docs/research/premium-references.md`, in your own words, with links. Screenshots stay untracked.
3. **Three directions**, clearly different from each other, each as a dev-only page — `/dev/stil/a`, `/dev/stil/b`, `/dev/stil/c` — that answers 404 in production, like `/dev/ui`. Each page shows, with the site's real content and drawings: the home page's first screen with the header; "Was wir bauen"; a full-width dark band; a row of project cards; a type specimen (display, h1–h3, lead, body, small); buttons and links with their hover; one reveal of a heading and a picture. Each direction has a name, its idea in two sentences, two fonts with their licences, a palette with contrast numbers, a type scale and its signature detail.
4. **Sheets for Fedor:** each direction at 1440×900 and 390×844, and each next to two of the references at the same size. Compare with the references, not only with each other.
5. Your recommendation, with one paragraph why.
6. Checks: typecheck, lint, unit tests, build. No e2e needed (dev pages only).
7. **Do not merge.** Commit, update progress.md, write the report with the commands and addresses to look at, stop.

**B2 — session 73: the system and the home page** (the message brings Fedor's choice and remarks)
1. Branch `s73-system` from `main`.
2. Tokens in `@theme` — colours, type scale, spacing, motion settings; the fonts; `src/lib/theme-colors.ts` in sync; the new text/background pairs in the contrast unit test.
3. Components in the new look: the header (computer and the phone menu), the footer, buttons, links, cards, section headings, dark and light bands, form fields and choices, the signature detail, the phone action bar. `/dev/ui` shows them all.
4. The home page, section by section. The 3D section framed into the new look: background, headings, step captions, and the skip link as a proper part of the scene instead of a stray underlined line. Pictures re-staged (size, crop, background); no new drawings yet.
5. Rewrite the tests that pinned the old look (`<integration>`). Remove `/dev/stil/*`.
6. Checks: the full suite; screenshots of the home page at the four sizes in the three browsers with before/after sheets; Lighthouse on the 15 pages.
7. **Do not merge: Fedor looks first.** Commit, update progress.md, write the report, stop.

**B3 — session 74: every other page, and the motion**
1. Continue on `s73-system` after Fedor's remarks (or branch from `main` if he had B2 merged).
2. Every other page in the new system: services and a service; projects and a project — a project page that reads like a short story (task, solution, facts, and a strip of details from crops of its drawing and the code-made wood textures); about; careers and a job; the request form and its steps; contact; imprint and privacy; both thank-you pages; the 404.
3. **The motion system:** headings reveal by lines, pictures reveal (mask or crop), lists stagger, cards, buttons and links answer the hover; everything plays once; reduced-motion and no-JavaScript fallbacks; the settings are tokens. Page transitions only if the installed Next.js supports them cleanly — read its docs; otherwise none.
4. Checks: the full suite; screenshots of every page at the four sizes in the three browsers; Lighthouse on the 15 pages.
5. **Do not merge: Fedor looks first.** Commit, update progress.md, write the report, stop.

**B4 — session 75: the finish**
1. Fedor's remarks on B2 and B3.
2. No drawing twice on one page: where needed, new motifs in code (the workshop motifs of docs/design-audit.md, G1 and E3) or crops of the code-made wood; a wall of its own per drawing where it helps (G2).
3. The open points of docs/design-audit.md that the new look did not absorb (G3, G9, G10) — fixed, or a line in progress.md why they are gone.
4. Docs: AGENTS.md; docs/BRIEF.md section 3 replaced by the new system or by a pointer to it; README; decisions.md. Status "Stage B — complete, awaiting owner review".
5. Final checks — merge condition B.
6. If it holds, merge everything into `main` with a real merge. Commit, update progress.md, write the report with what Fedor should look at before he pushes, stop.

**Merge condition B** (B4; B2 and B3 report the same numbers)
- typecheck, lint, unit tests and build clean; the whole e2e suite green on Chromium; the smoke green on Firefox and WebKit;
- 0 console errors on the 15 pages in the three browsers;
- Lighthouse on the 15 pages, median of three, both presets: performance ≥ 95, accessibility 100, best practices 100, CLS 0;
- axe 0 violations with motion running and with reduced motion;
- no horizontal overflow, overlap or cut text on the 15 pages at the four sizes in the three browsers;
- no drawing twice on one page;
- first-load JavaScript per page at most 15 KB gzip above `ce48328`;
- every remark of Fedor's from B2 and B3 done and named in the report.
</stage_b>

<process>
- One session = one branch from `main`, named `sNN-<topic>`. Commit after every step. Merge into `main` with a real merge, not squash, only when the merge condition holds (A1, A2, B4). B1–B3 do not merge.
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
- Never add cookies, analytics, third-party domains, photos, stock or AI images, or new 3D.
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
