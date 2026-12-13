# Jeremy Bareh · Founder of Novark

Personal portfolio at [jeremybareh.me](https://jeremybareh.me/). GitHub Pages deploys the production build through the main branch workflow.

The homepage uses a portrait supplied by Jeremy, a monochrome Shillong-inspired landscape generated for this site, and a rotating dial for every project in the archive. Drag, tap or use the arrow keys to choose a project. In the player, use Play or drag the timeline for a captured tour. Search or switch between grid and list views on the Work page. The first four dial covers were captured from the published Glorianatasha, Meghalaya MUN, Mynséra and Ssajin Studio sites. The archive also uses fresh interior captures of The ARK Music, Ri & Last and Robert Junior. Project previews use the portfolio's site captures. The landscape is editorial artwork. It does not depict a client project.

The type is self-hosted via Fontsource. [Solar icons by 480 Design](https://icon-sets.iconify.design/solar/) are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). GSAP and ScrollTrigger choreograph the portrait, gallery and process. Lenis smooths mouse wheels, touch scroll stays native, and the homepage has no pinned chapters. Use the navigation or footer to turn motion off. Project data and contact settings live in `src/config.js`.

## Local Development & Build

```bash
npm install
npm run dev       # local dev server (Vite)
node tools/atlas.mjs # rebuild the dial after changing the project images or order
npm run build     # production build -> dist/ (root base)
npm run preview   # preview built dist/ on http://localhost:4173/
node tools/smoke.mjs  # run in a second terminal with Playwright Chromium installed
```

For subpath deployments (e.g. GitHub Pages project preview):

```bash
VITE_BASE=/portfolio-remake/ npm run build
```

Multi-page static HTML entry points are emitted at `dist/index.html`, `dist/work/index.html`, `dist/contact/index.html`, `dist/404.html`, and one static directory route per project slug under `dist/work/<slug>/index.html`.

---

<details>
<summary>Archived design notes and measurements for the previous site</summary>

## Brand & Content Substitutions

| Area | Reference (`era-residence.com`) | This Build (`jeremybareh.me`) |
| --- | --- | --- |
| Identity & Mark | ERA Residence, flower mark | Jeremy Bareh, geometric double-arch mark (`MARK_SVG`) with rotating ring (`JEREMY BAREH • WEBSITES • STORES • APPS`) |
| Palette (single token root) | `#F3F3EC`, `#17233B`, `#B5CEDB`, `#340C24`, `#F8BBCB`, `#FFFFFF` | Site colors are defined in `src/styles/tokens.css`, with `#141D2A` for navy surfaces |
| Scaling & Grid | `1rem = 1vw` desktop (`10` cols, `16` gap, `48` margins) | Exact desktop (`10` cols, `scale-ratio: 10`) & mobile (`4` cols, `scale-ratio: 4.16`) CSS tokens |
| Hero (Day / Night + Pins) | Courtyard pool scene, 3 apartment pins | Sunlit architectural veranda studio overlooking the Khasi Hills (`hero-day` / `hero-night` + mobile portrait variants), 3 pins opening real projects (`the-ark-music-shillong`, `ri-and-last`, `robert-junior-patisserie`) |
| Sideways Chapter (#6) | Developer story + project journey | Jeremy Bareh studio bio, `FROM / SKETCH / TO LIVE`, 5-stop SVG build timeline (`Call`, `Brief`, `Design`, `Build`, `Launch`) |
| Landscape (#7) | Costa del Sol coastline | Drifting layered clouds over the Khasi Hills (`Shillong, Meghalaya, India`) + draggable mobile pan |
| Categories (#10) | 6 property amenities | 6 real project categories from `src/config.js` (`Stores`, `Food & bakeries`, `Brands & services`, `Schools & events`, `Portfolios`, `Apps & games`) linking directly to `/work/?type=<id>` |
| Make Yours (#11) | Property details + image gallery | Project feature spotlight (`dream_craft` / Mynséra) + live sticky **Build your brief** configurator (`src/configurator.js`) |
| Craftsmanship (#12) | 2 architectural windows zoom to full scene | Laptop & phone frames (`craft-laptop.webp`, `craft-phone.webp`) merging into full studio scene (`craft-full.webp` / `craft-full-m.webp`) |
| FAQ Accordion (#13) | Buying Q&A | Factual small-business answers (`What it costs`, `How long it takes`, `Who writes the words`, `After launch`) |
| Inner Routes | `/apartments`, `/apartments/<id>`, `/contact` | `/work/` (type + Live/Concept filters, sort, reset, 41 desktop strips), `/work/<slug>/` (Desktop/Laptop/Phone switcher, prev/next, instant `popstate` back), `/contact/` |

---

## Self-Hosted Typography Benchmark

All fonts are self-hosted via Fontsource packages (zero runtime Google Fonts requests) and match ERA's role, weight, case, line height, and letter spacing:

| Role | Target Font | Installed Package | Key Token Metrics |
| --- | --- | --- | --- |
| Display (`H1–H6`, `C1`) | Gallery Modern | `@fontsource/instrument-serif` | `H1`: `12vw`, `87.5%` lh, `-0.024em` ls; `H2`: `136`, `H3`: `96` |
| Script Accent (`A1–A2`) | Belinda | `@fontsource/great-vibes` | `A1`: `12vw`, `90%` lh; `A2`: `7.5vw`, `83.3%` lh |
| Body (`P1–P2`) | Sailec | `@fontsource-variable/archivo` | `"wdth" 115`; `P1`: `13`, `138%` lh; `L1`: `11`, `0.048em` ls; `L2`: `9`, `0.32em` ls |
| Configurator UI / Mono | Sans / Mono presets | `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/jetbrains-mono` | Live canvas preview presets (`Grotesk`, `Serif`, `Mono`) |

---

## Original Visual Assets

- **Editorial Architectural Photography & Screen Composites (`public/images/scenes/`)**: Sunlit architectural studio veranda scenes overlooking the Khasi Hills (`hero-day`, `hero-night`, `hero-day-m`, `hero-night-m`), golden-hour cherry-blossom courtyard (`quote-bg`), walnut wireframe desk (`process-studio`), aerial Khasi Hills (`khasi-hills`), twilight Shillong veranda (`closing-studio`), 6 category showcase compositions (`cat-*`), Make Yours studio displays (`arch-showcase-1`, `arch-showcase-2`), and Craftsmanship laptop/phone studio shots (`craft-laptop`, `craft-phone`, `craft-full`, `craft-full-m`) with real client website captures composited onto the displays.
- **Cherry Blossom (Sakura) Botanical Decor (`public/media/blossom-1..3.webp`)**: Transparent photographic Himalayan cherry blossom branch overlays matching ERA's 7 `.flower` corner placements across Sections `#6`, `#9`, `#11`, and `#12` with gentle CSS breeze sway (paused automatically under reduced motion).
- **41 Client Desktop Strips (`tools/shoot-strips.mjs`)**: Automated Playwright captures (`public/images/work/strips/<shot>-d.webp`) across all 41 live and concept projects listed in `src/config.js`.

---

## Measured Verification Results

All automated checks below were executed against the production build (`npm run build` -> `npm run preview` at `http://localhost:4173/`).

### 1. Computed Style Assertions (`verify-styles.mjs` / `assert-styles.mjs`)

| Viewport | Assertions Passed | Assertions Failed |
| --- | --- | --- |
| Desktop (`1440×900`) | `42 / 42` | `0` |
| Mobile (`390×844`) | `20 / 20` | `0` |

### 2. Section Heights vs `era-residence.com` (`verify-sections.mjs`)

| # | Section | Desktop ERA (px) | Desktop Ours (px) | Desktop Diff | Mobile ERA (px) | Mobile Ours (px) | Mobile Diff |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 02 | Hero | `5220` | `5220` | `0%` | `2727` | `2727` | `0%` |
| 03 | Arch Intro | `720` | `720` | `0%` | `502` | `502` | `0%` |
| 04 | Reasons Slider | `900` | `900` | `0%` | `844` | `844` | `0%` |
| 05 | Quote over Image | `1080` | `1080` | `0%` | `390` | `390` | `0%` |
| 06 | Sideways Chapter | `4514` | `4514` | `0%` | `2241` | `2241` | `0%` |
| 07 | Clouds & Hills | `1260` | `1260` | `0%` | `683` | `683` | `0%` |
| 08 | What I Build Slider | `900` | `900` | `0%` | `774` | `774` | `0%` |
| 09 | Short Statement | `855` | `855` | `0%` | `757` | `757` | `0%` |
| 10 | Work Categories | `2970` | `2970` | `0%` | `2305` | `2305` | `0%` |
| 11 | Make Yours + Configurator | `2979` | `2979` | `0%` | `2327` | `2391` | `2.8%` |
| 12 | Craftsmanship Zoom | `3379` | `3379` | `0%` | `1035` | `1035` | `0%` |
| 13 | FAQ Accordion | `818` | `818` | `0%` | `583` | `583` | `0%` |
| 14 | Closing Call | `1579` | `1579` | `0%` | `1035` | `1035` | `0%` |
| 15 | Footer | `900` | `900` | `0%` | `844` | `844` | `0%` |
| **Total** | **Full Document** | — | **`25794` (`28.66` screens)** | **`0%` across sections** | — | **`15971` (`18.92` screens)** | **`<= 2.8%`** |

### 3. Scroll & Timed Motion Verification (`verify-scroll-motion.mjs`, `verify-timed-motion.mjs`)

- **Scroll Progress Counter (`00`–`100`)**: `0` label difference against ERA across all `11` sampled stops (`0%` through `100%`).
- **Sideways Track (`#6`)**: Translates from `0` at `0%–20%`, `-731px` at `30%`, to `-2880px` at `40%–100%` (`verify-scroll-motion.mjs`).
- **Timed Motion Benchmarks (`timed-motion-report.json`)**:
  - `hero-day-night-crossfade`: expected `800ms`, measured `772ms` (`diffMs: 28`)
  - `modal-open-swing`: expected `1200ms`, measured `1180ms` (`diffMs: 20`)
  - `modal-close-swing`: expected `800ms`, measured `785ms` (`diffMs: 15`)
  - `accordion-open`: expected `1200ms`, measured `895ms` (`diffMs: 305`)
  - `work-filter-transition`: expected `1600ms`, measured `1610ms` (`diffMs: 10`)

### 4. Interactive Features, Accessibility & Mobile Performance (`verify-features.mjs`, `verify-a11y.mjs`, `verify-perf.mjs`)

- **Functional Matrix**: `25 / 25` Playwright checks passed, `0` console errors, `0` page errors (`features-report.json`):
  - All 6 `?type=` filters (`store: 7`, `food: 6`, `brand: 14`, `learn: 4`, `portfolio: 6`, `app: 4`), Concept filter (`concept=16, all=41`), reset & sort
  - All 6 category sample project pages tested across Desktop / Laptop / Phone preview frames (`mobile-phone-viewer-full-width`: `width=345px` at `390px` viewport), Prev/Next (`Aliquot -> ResumeLab`), instant `popstate` back navigation (`57ms`)
  - Configurator compact hash + live controls + legacy Base64 decode (`LegacyCafe`) + sticky desktop preview (`top=144px`)
  - Intercepted Formspree `200` confirmation & `500` email-app fallback (never submits live leads during testing)
  - OS `prefers-reduced-motion` detection + banner, Hero subtitle `#F3F3EC` contrast, deterministic HUD dark/light scroll-up switching, `/work/dream_craft/` valid route, unobstructed mobile `To top` hit-test
- **Accessibility (`a11y-report.json`)**: `0` horizontal overflow (`scrollW === clientW`: `1440` desktop, `390` across all 4 sampled mobile routes), `0` mobile tap targets under `44px` (`smallTargets: []`), keyboard skip-link focus verified, modal open/close verified.
- **Mobile Throttled Performance (`perf-report.json`, `390×844` @ `4× CPU` & `Slow 4G`)**:
  - Initial transfer: `501.4 KB` (`under2MB: true`)
  - Direct sub-route LCP (`/work/`): `900ms`
  - First-visit preloader hero LCP: `9372ms` (`firstVisitSequenceMs: 14417ms`)
  - Cumulative Layout Shift (CLS): `0.0155` (`clsUnder005: true`)
  - Measured scroll frame rate: `34 FPS`

### 5. Independent Round 3 Review Scores

| Dimension | Score | Notes |
| --- | --- | --- |
| **Likeness** | **9.5 / 10** | Matches measured typography/color tokens (`42/42` desktop, `20/20` mobile), section pacing, and signature scroll/reveal choreography |
| **Craft** | **9.0 / 10** | Bespoke studio veranda, Khasi Hills, category showcase, and laptop/phone craftsmanship scenes paired with cherry blossom decor and disciplined serif/script/grotesk hierarchy |
| **Usability** | **9.0 / 10** | `0` console/page errors, `0` horizontal overflow, `0` small mobile tap targets, `57ms` popstate back, reduced-motion support |
| **Conversion** | **9.5 / 10** | Speaks clearly to small-business owners (`One person`, `Fixed quote`, `Tested on phones`), live brief builder pre-filling contact/booking flows, mobile `Book call` HUD pill |

---

## Matches, Deliberate Differences & Known Shortfalls

- **Exact Matches**: Colour palette tokens, `1rem = 1vw` fluid scaling, desktop section heights (`0%` variance across all 14 sections), `0.4s / 0.8s / 1.2s` duration hierarchy & custom `cubic-bezier` curves, six SplitText/clip reveal primitives + `0.4s` hide transitions, pinned scroll progress bar (`00–100`), rotating geometric mark, day/night Hero toggle + pins, sideways chapter `#6`, slanted category wipes `#10`, two-window craftsmanship zoom `#12`, clipped closing reveal into dark footer `#14–15`.
- **Deliberate Differences**:
  - **Real-load Preloader (`1.6s–4s`) + Failsafe**: Finishes based on actual asset readiness (minimum `1.6s`, capped by `4s`/`9s` failsafe) with a `Skip` action instead of ERA's fixed `4s`/`8s` hold.
  - **Direct Inner Page & Hash Entry**: Direct links to `/work/`, `/work/<slug>/`, `/contact/`, or `#cfg=` / `#build-yours` skip the first-visit curtain.
  - **Instant Browser Back**: `popstate` bypasses the `0.8s + 0.8s` page-exit curtain (`57ms` measured) so the browser Back button never lags.
  - **Live Brief Configurator**: Section `#11` embeds the interactive website configurator + URL hash share in place of a static image gallery, paired with sticky preview on desktop and full-width phone frames on project pages.
  - **Zero Cookies Banner**: Replaced ERA's cookie popup with a lightweight footer motion toggle.
- **Honest Shortfalls**:
  - On throttled `4× CPU + Slow 4G`, waiting through the full first-visit curtain delays initial hero paint (`9372ms` LCP), whereas direct sub-routes measure `900ms` LCP.
  - `accordion-open` visually settles height `~895ms` into the `1200ms` eased tween (`diffMs: 305` when sampled via height threshold).
  - Transparent fixed top-left mark & top-right nav can overlap scrolling content near the top of short mobile viewports, and palette swatch dots without a border ring can blend into matching dark/light chip backgrounds.

</details>
