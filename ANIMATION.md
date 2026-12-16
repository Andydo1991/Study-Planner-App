# ANIMATION.md: Motion Design and Startup Landing for Study Planner

> **For the AI implementer.** This file defines ALL motion in the app plus the animated **startup landing (splash)** shown when the app opens. It builds on `DESIGN.md` (tokens, components, screens). Read `DESIGN.md` first.
> **Scope:** `/src/renderer` (ui, features, theme), plus the minimal window-startup wiring in `/src/main` and `/src/preload` described in section 3.6. **Do not change** `/src/core`, database migrations or IPC contracts. Keep the app fully offline.
> **No animation libraries.** Use CSS (transitions, keyframes), the Web Animations API and inline SVG only. No Lottie, no GSAP, no Framer Motion, no video or GIF assets.

---

## 0. How to use this file

1. Add the motion tokens (section 2) to `tokens.css` and create `/src/renderer/theme/motion.css`.
2. Build the startup landing (section 3).
3. Add the global animations (section 4), then the per-screen ones (section 5).
4. Implement animation settings and reduced motion (section 6) **before** finishing, so nothing ships without an off switch.
5. Run the checklist in section 10.

---

## 1. Motion principles

- **Purposeful.** Motion explains what changed (something appeared, moved, finished). If it explains nothing, remove it.
- **Fast and calm.** A study tool is used every day. Typical UI motion is 120 to 220ms; only the startup landing and a few celebratory moments go longer.
- **Never block.** Animations never delay input or data. The user can click, type and use shortcuts while anything animates. Animations are interruptible.
- **Cheap to run.** Animate only `transform` and `opacity` (plus `background-color`/`color` for hover). Never animate `width`, `height`, `top`, `left`, `margin` or `box-shadow` on large or many elements. No continuous animation on idle screens (battery and CPU matter for an app that runs in the background).
- **Accessible.** Respect `prefers-reduced-motion` and an in-app setting (Full / Reduced / Off). With motion off, the app must look and work identically, just without movement.
- **Consistent.** Everything uses the shared tokens below. No ad-hoc durations or easings.

---

## 2. Motion tokens

Add to `tokens.css` (merge with the existing `--ease`, `--dur-*`):

```css
:root {
  /* Durations */
  --dur-instant: 80ms;    /* press feedback, checkbox */
  --dur-fast:    120ms;   /* hover, small state changes */
  --dur-base:    180ms;   /* most UI transitions */
  --dur-slow:    260ms;   /* panels, modals, page transitions */
  --dur-slower:  400ms;   /* progress, ring and chart draws */
  --dur-splash:  1400ms;  /* startup landing minimum (see section 3) */

  /* Easings */
  --ease-out:    cubic-bezier(0.2, 0, 0, 1);       /* default: things entering */
  --ease-in:     cubic-bezier(0.4, 0, 1, 1);       /* things leaving */
  --ease-inout:  cubic-bezier(0.4, 0, 0.2, 1);     /* moves on screen */
  --ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1); /* tiny overshoot: check, badge pop (use sparingly) */

  /* Distances */
  --move-xs: 4px;  --move-sm: 8px;  --move-md: 16px;  --move-lg: 24px;

  /* Stagger step for lists and grids */
  --stagger: 30ms;   /* max total stagger per group: 300ms (cap at 10 items) */

  /* Global motion scale (set by the Animations setting): 1 = full, 0.6 = reduced, 0 = off */
  --motion-scale: 1;
}
```

Use durations through a scale so the setting can shorten or disable everything:

```css
/* Pattern for every transition/animation duration */
transition-duration: calc(var(--dur-base) * var(--motion-scale));
```

When `--motion-scale` is `0`, durations become `0ms` and animations must also set `animation-iteration-count: 1` and end instantly (see section 6).

---

## 3. Startup landing (splash)

The landing is the first thing seen when the app opens. It must feel polished, never slow.

### 3.1 When to show it, when to skip

| Situation | Behavior |
|---|---|
| Normal launch by the user (double click, Start menu, dock, `.desktop`) | Show the full landing. |
| Launched at login **with "start minimized to tray"** (`--hidden`) | **No window, no splash.** Initialize silently in the tray. The next time the user opens the window from the tray, show only the short in-app fade (section 3.7), not the full landing. |
| Second instance launched while the app already runs | Focus the existing window. No splash. |
| Setting "Show startup animation" is OFF, or reduced motion is on | Show the **static landing** (logo + name, no motion) for the shortest time needed, then fade (see 3.5). |
| First run (no subjects yet) | Show the landing, then go to the setup wizard (section 3.8). |
| Database recovery needed | Landing switches to the error state (section 3.9). |

### 3.2 Visual design

- Full window, background `--bg` (matches the theme, see 3.6 to avoid a white flash). Centered stack, vertically a little above center:
  1. **Logo mark** 112px (the app icon drawn as inline SVG: indigo rounded square, calendar card with two binder rings, green check).
  2. **App name** "Study Planner" (Page title style 24/600, `--text`), 20px below the logo.
  3. **Tagline** (Body, `--text-muted`), 6px below: i18n key `splash.tagline` ("Plan. Focus. Achieve." in English).
  4. **Status line + progress** 40px below: a 160px by 4px progress track with a soft indeterminate shimmer, and a caption below it ("Opening your planner...") from `splash.status.*`.
- Subtle background accent: a very soft radial glow behind the logo (`--primary` at 8% opacity light, 14% dark), static (not animated) to stay cheap.
- Footer (bottom center, caption, `--text-faint`): version number and "Works fully offline" (`splash.offline`).
- No buttons, no inputs. Nothing on the landing is interactive.

### 3.3 Logo SVG (inline, animatable)

Use this markup in the splash component (colors come from fixed brand values, the same in both themes; the card stays white):

```html
<svg class="splash-logo" viewBox="0 0 128 128" width="112" height="112" aria-hidden="true">
  <rect class="sl-bg"    x="5"  y="5"  width="118" height="118" rx="28" fill="#4F46E5"/>
  <g class="sl-card">
    <rect x="26" y="34" width="76" height="70" rx="9" fill="#FFFFFF"/>
    <path d="M26 43a9 9 0 0 1 9-9h58a9 9 0 0 1 9 9v10H26z" fill="#E0E7FF"/>
  </g>
  <rect class="sl-ring sl-ring-a" x="43"   y="24" width="6" height="16" rx="3" fill="#312E81"/>
  <rect class="sl-ring sl-ring-b" x="79"   y="24" width="6" height="16" rx="3" fill="#312E81"/>
  <polyline class="sl-check" points="45,78 59,92 85,64" pathLength="1"
            fill="none" stroke="#16A34A" stroke-width="10"
            stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

### 3.4 Animation timeline (target total about 1.4s, never longer than needed)

All times are from the moment the splash is first painted (T = 0).

| Time (ms) | Element | Animation |
|---|---|---|
| 0 to 120 | Whole splash | Already visible at first paint (inline critical CSS), no fade-in from white. |
| 0 to 320 | `.sl-bg` (logo base) | Scale 0.86 to 1 and opacity 0 to 1, `--ease-out`. |
| 160 to 440 | `.sl-card` (calendar) | Translate Y +14px to 0 and opacity 0 to 1, `--ease-out`. |
| 360 to 560 | `.sl-ring-a`, `.sl-ring-b` | Translate Y -10px to 0 and opacity 0 to 1, second one delayed 60ms. |
| 520 to 900 | `.sl-check` | Draw the check: `stroke-dashoffset` 1 to 0, `--ease-inout`. Ends with a tiny pop: logo scale 1 to 1.04 to 1 over 220ms (`--ease-spring`). |
| 640 to 900 | App name | Opacity 0 to 1, translate Y +8px to 0. |
| 760 to 1000 | Tagline, footer | Same as name, 60ms after it. |
| 600 to end | Progress track | Fades in; shimmer loops while loading (the ONLY looping animation on the splash). |
| Exit (3.5) | Whole splash | Fade + slight scale out, 280ms. |

```css
/* motion.css: splash (all selectors under .splash so it can be removed from the DOM afterwards) */
.splash { position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center;
          background: var(--bg); }
.splash-stack { display: grid; justify-items: center; gap: 0; transform: translateY(-4%); }

.splash .sl-bg   { transform-origin: 64px 64px; animation: sl-pop 320ms var(--ease-out) both; }
.splash .sl-card { animation: sl-rise 280ms var(--ease-out) 160ms both; }
.splash .sl-ring-a { animation: sl-drop 200ms var(--ease-out) 360ms both; }
.splash .sl-ring-b { animation: sl-drop 200ms var(--ease-out) 420ms both; }
.splash .sl-check  { stroke-dasharray: 1; stroke-dashoffset: 1;
                     animation: sl-draw 380ms var(--ease-inout) 520ms forwards; }
.splash .splash-logo { animation: sl-bump 220ms var(--ease-spring) 880ms both; }
.splash .splash-name    { animation: sp-fade-up 260ms var(--ease-out) 640ms both; }
.splash .splash-tagline { animation: sp-fade-up 260ms var(--ease-out) 700ms both; }
.splash .splash-foot    { animation: sp-fade-up 260ms var(--ease-out) 760ms both; }

.splash-progress { width: 160px; height: 4px; border-radius: 999px; background: var(--surface-2);
                   overflow: hidden; opacity: 0; animation: sp-fade 200ms var(--ease-out) 600ms forwards; }
.splash-progress::after { content: ""; display: block; height: 100%; width: 40%;
                          border-radius: inherit; background: var(--primary);
                          animation: sp-shimmer 1.1s var(--ease-inout) infinite; }

.splash.is-leaving { animation: sp-leave 280ms var(--ease-in) forwards; pointer-events: none; }

@keyframes sl-pop   { from { opacity: 0; transform: scale(.86); } to { opacity: 1; transform: scale(1); } }
@keyframes sl-rise  { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes sl-drop  { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: none; } }
@keyframes sl-draw  { to { stroke-dashoffset: 0; } }
@keyframes sl-bump  { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
@keyframes sp-fade-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes sp-fade  { to { opacity: 1; } }
@keyframes sp-shimmer { from { transform: translateX(-100%); } to { transform: translateX(350%); } }
@keyframes sp-leave { to { opacity: 0; transform: scale(1.02); } }
```

### 3.5 Timing rules (do not make startup slower than necessary)

- **Minimum visible time:** the splash stays at least `--dur-splash` (1400ms) so the logo animation can finish. It never waits longer than that unless the app is still loading.
- **Maximum:** if loading takes longer than 6s, keep the splash and change the status line to "Still working..." (`splash.status.slow`). After 20s show the error state (3.9).
- **Exit condition:** leave when BOTH are true: (a) the app is ready (settings, subjects and the first screen's data loaded, i18n ready, theme applied) and (b) the minimum time has passed.
- **Fast path:** if the setting "Show startup animation" is off or motion is reduced/off, show the static landing and leave as soon as the app is ready, but not earlier than 300ms (avoids a flash).
- **Status text** cycles by real stages, not fake ones: `splash.status.starting` ("Starting..."), `splash.status.data` ("Loading your data..."), `splash.status.ready` ("Ready"). Only advance when the stage truly completes.

### 3.6 Implementation wiring (the only allowed changes outside `/src/renderer`)

Goal: no white flash, no layout jump, correct theme and language from the first frame.

1. **Main process:** create the `BrowserWindow` with `show: false` and `backgroundColor` set to the current theme's `--bg` (`#F8FAFC` light, `#0B1020` dark). Read the saved theme and language from settings **before** creating the window (settings are local, read synchronously). Show the window on `ready-to-show` (unless launched with `--hidden`).
2. **Pass boot info to the renderer** without an async round trip: via `webPreferences.additionalArguments` (for example `--boot-theme=dark --boot-lang=vi --boot-splash=1 --boot-version=1.0.0`) and expose them read-only from the preload as `window.boot = { theme, lang, splash, version }`. Add this tiny field to the typed preload API; no new IPC channel is needed.
3. **index.html critical inline script** (before any bundle): set `document.documentElement.dataset.theme` from `window.boot.theme` (if `system`, use `matchMedia`), and set `lang`. Include the **critical splash CSS and the splash markup inline in index.html**, so the landing paints at first frame, before React loads. Keep this inline block small (under 6 KB). Splash texts for the first frame come from a tiny inline dictionary for `splash.*` keys in en / vi / zh-CN (also present in the locale files; the key-parity check must cover them).
4. **Renderer boot:** React mounts underneath the splash. When data and i18n are ready, call `finishSplash()`, which waits for the minimum time, adds `.is-leaving`, and removes the splash node on `animationend` (with a 400ms timeout fallback).
5. The splash must not call any new network, and must not block the main thread: no timers faster than needed, no JS-driven per-frame animation.

### 3.7 Transition from the splash into the app

On exit, the splash fades out (280ms) while the app shell is already rendered beneath it, then the shell does a short staggered entrance (all `transform`/`opacity`):

| Element | Animation | Delay |
|---|---|---|
| Sidebar | Slide X -12px to 0 + fade, 260ms `--ease-out` | 0ms |
| Header | Slide Y -8px to 0 + fade, 220ms | 40ms |
| Main content cards | Slide Y +12px to 0 + fade, 260ms, stagger `--stagger` per card (max 8 cards) | 80ms |

Total entrance is about 450ms and never blocks interaction. When the window is only restored from the tray (app already running), skip the landing and play only a 160ms window-content fade.

### 3.8 First-run variant

If there are no subjects: after the splash exits, show the setup wizard modal directly over a softly dimmed empty shell (do not animate the shell cards; the modal enters with the standard modal animation, section 4.5). The wizard's steps use the horizontal slide transition (section 4.12). On "Finish", close the modal and play the shell entrance (3.7) with real content.

### 3.9 Error and recovery states on the landing

- **Slow start (over 6s):** status line shows "Still working..." and the progress shimmer continues.
- **Database problem:** the logo stays; the check mark stops animating and the progress bar is replaced by an inline message with a calm warning icon. The splash hands over to the **database recovery dialog** (see `DESIGN.md` section 7). No endless spinner, ever.
- **Fatal error:** show the message, the data folder path and an **Open data folder** button, plus **Quit**.

### 3.10 Accessibility of the landing

- `role="status"` and `aria-live="polite"` on the status line; the SVG is `aria-hidden`.
- With reduced motion or the setting off: show the final state of the logo (check fully drawn) statically and fade only the opacity of the whole splash on exit (150ms), or cut instantly when motion is Off.
- Keyboard focus must not be trapped; the app is usable the instant the splash is removed.

---

## 4. Global animations (used across the app)

All use the tokens in section 2. Implement them once in shared components and utility classes in `motion.css`.

### 4.1 Hover, press and focus
- Buttons: background-color transition `--dur-fast`; press feedback `transform: scale(0.98)` for `--dur-instant`.
- Rows, cards (clickable), sidebar items: background-color transition `--dur-fast`.
- Focus ring appears instantly (no delay) with a 120ms fade; never animate the ring size.
- Icon buttons: subtle background fade only. No bouncing icons.

### 4.2 Page (screen) transitions
Switching sidebar screens: outgoing content fades out 100ms, incoming content fades in and rises 8px over `--dur-slow` with `--ease-out`. The sidebar and header never animate during a screen change (only the page title text cross-fades 120ms). Keep the previous scroll reset instant. If data is not ready, show skeletons (4.11) instead of delaying the transition.

### 4.3 Sidebar
- Collapse/expand: width transition `--dur-slow` `--ease-inout` (this is one of the few allowed layout animations: it is a single element). Labels fade out first (80ms), then the width animates; reverse on expand.
- Active indicator (the 3px accent bar): slides vertically between items with `transform` over `--dur-base`.
- Tooltips in collapsed mode: fade + 4px slide, 120ms, 400ms delay.

### 4.4 Lists and grids
- **Enter:** new rows slide Y +8px to 0 and fade in over `--dur-base`.
- **Initial render of a list or grid:** stagger children by `--stagger` (cap 10 items, the rest appear together).
- **Exit (delete):** row fades and slides X +12px, then its height collapses over 160ms (a short, single-element layout animation is allowed here), then it is removed from the DOM. Show the Undo toast at the same moment.
- **Reorder** (subjects, kanban): the dragged item lifts with `--shadow-md` and scale 1.02; siblings shift with `transform` (FLIP technique) over `--dur-base`.
- **Filter change:** items that remain stay put; items entering fade in; items leaving fade out. Do not re-stagger the entire list on every filter click.

### 4.5 Modals, side panels, popovers, menus
- **Modal:** backdrop fades in `--dur-base`; dialog scales 0.97 to 1 and fades in `--dur-slow` `--ease-out`. Exit: reverse in 140ms `--ease-in`.
- **Side panel:** slides X +24px to 0 with fade, `--dur-slow`; exit 160ms.
- **Popover / dropdown / context menu:** fade + scale 0.98 to 1 from the trigger's origin, `--dur-fast`; exit 90ms.
- **Command palette (quick search):** fade + slide Y -8px, `--dur-base`; result list items do not stagger (speed matters).

### 4.6 Toasts
Enter: slide Y +16px and fade, `--dur-slow`. Stack: existing toasts shift up with `transform`. Exit: fade + slide X +24px in 160ms. The auto-dismiss timer shows a thin 2px progress line that shrinks with a CSS `transform: scaleX` animation (pause on hover).

### 4.7 Checkbox and completion feedback
- **Checkbox:** the box fills with `--primary` (`--dur-instant`), the check mark draws with `stroke-dashoffset` over 160ms.
- **Task completed:** title strikethrough sweeps left to right (160ms), the row fades to muted, then (after 400ms, only if the active filter hides done items) collapses out as in 4.4 exit. Undo is available through the toast.
- **All of today's tasks done:** a restrained celebration: the weekly ring pulses once (scale 1 to 1.05 to 1, `--ease-spring`, 320ms) and a small check badge pops in. No confetti, no sounds, no overlays.

### 4.8 Progress, rings and numbers
- **Linear progress / ring:** animate `transform: scaleX` (bar) or `stroke-dashoffset` (ring) over `--dur-slower` `--ease-out` on first appearance and on value change. Do not replay when switching back to a screen with unchanged values.
- **Number counters** (totals, predicted grade, hours): count up from the previous value over 400ms using `requestAnimationFrame`, tabular numerals so width never jitters. Skip the count-up when motion is reduced or the change is under 3 units.
- **Countdown chips:** when a chip changes state (for example normal to warning), cross-fade color over `--dur-base`; no shaking or pulsing.

### 4.9 Charts (SVG)
- Line chart: lines draw left to right with `stroke-dashoffset` over 600ms `--ease-out`, points fade in after; bars grow from the baseline with `transform: scaleY` (origin bottom), staggered 30ms per bar.
- Hover tooltip: fade and follow the pointer with `transform` only; hovered series is emphasized by raising the others' opacity down to 0.4 over `--dur-fast`.
- Charts animate only on first appearance and on real data change, not on resize.

### 4.10 Tabs, segmented controls, toggles
- Segmented control and tabs: the selected pill/underline slides to the new option with `transform` over `--dur-base` `--ease-inout`.
- Toggle switch: the knob slides 18px over `--dur-base`; track color cross-fades.
- Expand/collapse sections (subtasks, revision checklist, settings groups): height animates over `--dur-base` (single element, allowed) with content fading in after 60ms.

### 4.11 Loading skeletons
Skeleton blocks use `--surface-2` with one shimmer (a translateX gradient sweep, 1.2s `linear` infinite). Show a skeleton only if loading exceeds 150ms (avoids flicker). Skeleton to real content swap is a 120ms cross-fade. The shimmer stops when the window is hidden or not focused (use the `visibilitychange` event to pause).

### 4.12 Multi-step flows (wizard)
Next: current step slides X -24px and fades out (140ms) while the next slides in from X +24px (`--dur-slow`); Back reverses. The step indicator dots/bar animate with `transform`. The modal's height changes smoothly with a 180ms height transition.

### 4.13 Theme and language switch
- **Theme:** a 200ms cross-fade of `background-color`, `color` and `border-color` on `body` and surfaces by adding a temporary class `theme-transition` to `<html>` for 250ms (remove it afterwards so it never slows other interactions).
- **Language switch:** no animation on text; text updates in one frame. Layout may reflow instantly.

### 4.14 Notifications inside the app
New in-app reminder banners (for example "Task due in 1 hour" while the app is open) enter from the top-right as toasts (4.6) with a bell icon that rings once (rotate -12deg to 12deg to 0 over 500ms). The tray badge and OS notifications are not animated by the app.

---

## 5. Per-screen motion

| Screen | Animations |
|---|---|
| **Today** | Cards enter with the stagger (3.7). The "Now" class badge softly pulses its dot (opacity 1 to 0.5, 2s) **only while the window is focused** and motion is Full. Weekly ring fills on load. Countdown cards count down numbers without animation (static text). |
| **Timetable** | Grid blocks fade in with a column-wise stagger (Mon to Fri, 40ms each). The current-time line moves with a 1s `transform` transition each minute (no continuous animation). Week A/B switch cross-fades blocks (160ms). Side panel uses 4.5. |
| **Homework** | List item enter/exit (4.4), completion feedback (4.7), kanban drag lift and FLIP reorder (4.4), view switch List/Kanban cross-fades 180ms. |
| **Exams** | Exam cards stagger in. Revision checklist expands with 4.10. Progress bars fill (4.8). Countdown chip color transitions (4.8). |
| **Grades** | Stat numbers count up (4.8), chart draws (4.9), subject cards stagger. Adjusting the predicted-grade calculator updates numbers with a 200ms count and a 160ms highlight flash on the changed value (background tint fading out). |
| **Focus** | Timer ring depletes smoothly: update `stroke-dashoffset` once per second with a 1s `linear` transition. Start/Pause button icon morphs with a 140ms cross-fade. At completion: the ring does one gentle pulse (scale 1 to 1.04 to 1) and the mode pill cross-fades; no looping animation while idle or paused. |
| **IB Tracker** | Milestone checkbox uses 4.7; progress bars and strand rings fill (4.8); the timeline items slide in with a 40ms stagger. |
| **Subjects** | Reorder with FLIP (4.4); color swatch selection scales the chosen swatch 1.0 to 1.12 with a ring (120ms); new subject row enters with 4.4; archive moves the row to the archived section with fade + collapse. |
| **Settings** | Group switch uses the page transition (4.2) on the right pane only. Toggles per 4.10. The "Saved" confirmation fades in beside the control and fades out after 1.6s. Danger zone has no attention-grabbing animation. |
| **Wizard / empty states** | Empty-state illustration fades in with a slight rise (8px, `--dur-slow`); its primary button has no looping animation. |

---

## 6. Animation settings, reduced motion and performance

### 6.1 User setting (add to Settings > General, i18n keys in section 8)
- **Animations:** `Full` (default), `Reduced`, `Off`. Stored in settings like any other setting; applied instantly through `data-motion="full|reduced|off"` on `<html>`.
- **Show startup animation:** on/off toggle (default on). Boot value is passed through `window.boot.splash` (3.6).
- When the OS reports `prefers-reduced-motion: reduce` and the user never chose a value, default to `Reduced`.

```css
:root[data-motion="full"]    { --motion-scale: 1; }
:root[data-motion="reduced"] { --motion-scale: 0.6; }
:root[data-motion="off"]     { --motion-scale: 0; }

/* Reduced: keep fades, remove travel and decorative loops */
:root[data-motion="reduced"] * { --move-xs: 0px; --move-sm: 0px; --move-md: 0px; --move-lg: 0px; }
:root[data-motion="reduced"] .skeleton::after,
:root[data-motion="reduced"] .pulse,
:root[data-motion="reduced"] .splash-progress::after { animation: none; }

/* Off: no animation or transition at all */
:root[data-motion="off"] *, :root[data-motion="off"] *::before, :root[data-motion="off"] *::after {
  animation-duration: 0.01ms !important; animation-iteration-count: 1 !important;
  animation-delay: 0ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important;
}
@media (prefers-reduced-motion: reduce) {
  :root:not([data-motion]) *, :root:not([data-motion]) *::before, :root:not([data-motion]) *::after {
    animation-duration: 0.01ms !important; transition-duration: 0.01ms !important;
  }
}
```

JavaScript animations (count-ups, WAAPI) must read the same state through a small helper `getMotionLevel()` and a `useMotion()` hook, and skip or shorten accordingly.

### 6.2 Performance budget
- Animate only `transform` and `opacity`. Use `will-change` only during an animation, and remove it afterwards.
- Target 60 fps on a mid-range laptop; no animation may cause layout thrash. Avoid animating more than about 30 elements at once (cap staggers, see tokens).
- No infinite animation while idle, except the splash shimmer (which is removed with the splash) and the optional "Now" dot pulse (only while the window is focused and the Today screen is visible).
- Pause or stop all animation when the window is hidden, minimized or running in the tray (`document.hidden`).
- The splash and entrance sequence must not add more than about 50ms to the time the app becomes usable; the app is interactive the moment data is ready.
- The renderer must work with CSS animations only if JavaScript is slow: the splash is pure CSS.

### 6.3 Things never to animate
Text typing effects, parallax, bounce on idle elements, rotating spinners as decoration, page-wide shakes, anything that moves the layout while the user is reading or typing, anything that repeats forever on content screens.

---

## 7. Component implementation notes

- Create `/src/renderer/theme/motion.css` (tokens usage, keyframes, utilities such as `.anim-fade-up`, `.anim-pop`, `.anim-stagger > *`, `.skeleton`, `.theme-transition`).
- Create `/src/renderer/ui/motion/` with small helpers: `useMotion()` (returns `'full' | 'reduced' | 'off'`), `Stagger` (sets `--i` index per child; CSS uses `animation-delay: calc(var(--i) * var(--stagger))`), `Presence` (keeps an element mounted until its exit animation ends, using `animationend` with a timeout fallback), `AnimatedNumber`, and `flip()` (FLIP reorder helper using the Web Animations API).
- Splash component at `/src/renderer/ui/Splash.tsx` plus the critical inline copy in `index.html` (3.6). They must stay visually identical; keep one source of truth for the SVG and text keys.
- Every animated component has a static fallback and passes the "Off" mode check.
- Tests: unit tests for `getMotionLevel` and the `finishSplash` timing logic (minimum time, maximum time, fast path); a snapshot or DOM test that `data-motion="off"` removes animations; the key-parity check covers all new i18n keys.

---

## 8. i18n keys to add (en / vi / zh-CN)

| Key | English | Notes |
|---|---|---|
| `splash.tagline` | Plan. Focus. Achieve. | Short, fits one line in all languages |
| `splash.status.starting` | Starting... | |
| `splash.status.data` | Loading your data... | |
| `splash.status.ready` | Ready | |
| `splash.status.slow` | Still working... | After 6 seconds |
| `splash.status.error` | Something went wrong while starting. | Error state |
| `splash.offline` | Works fully offline | Footer |
| `settings.animations.title` | Animations | Setting label |
| `settings.animations.full` | Full | |
| `settings.animations.reduced` | Reduced | |
| `settings.animations.off` | Off | |
| `settings.animations.help` | Reduce or turn off movement. Follows your system setting by default. | Helper text |
| `settings.startupAnimation.title` | Show startup animation | Toggle |
| `settings.startupAnimation.help` | Plays a short logo animation when the app opens. | Helper text |

Provide the Vietnamese and Simplified Chinese translations yourself, matching the tone of the existing locale files, and make sure the tagline and status text do not overflow the 280px-wide splash text area at 40 percent longer text.

---

## 9. Sequence reference (what happens at launch)

```
Process start
 -> main: read theme + language + splash setting (sync, local settings)
 -> main: create BrowserWindow (show:false, backgroundColor = theme bg), pass boot args
 -> (if --hidden at login) stay in tray, no window, no splash, stop here
 -> renderer: index.html paints inline splash on first frame (theme + language already correct)
 -> main: show window on ready-to-show
 -> renderer: React mounts under the splash, loads settings, subjects, first screen data
 -> ready AND >= 1400ms elapsed (or fast path) -> splash leaves (280ms)
 -> app shell entrance (about 450ms) -> user interacts
 -> first run? open the setup wizard : normal Today screen
```

---

## 10. Acceptance checklist

- [ ] Opening the app shows the animated landing on the first painted frame, with no white or wrong-theme flash, in light and dark.
- [ ] The landing lasts about 1.4s on a normal start, never delays the app once it is ready, and shows "Still working..." after 6s and a recovery path on failure.
- [ ] Launch at login with "start minimized to tray" shows no window and no splash; restoring from the tray plays only the short fade.
- [ ] The landing matches section 3.4 (logo build, check draw, name and tagline fade, progress shimmer, exit fade) and the shell entrance in 3.7.
- [ ] "Show startup animation" off, "Reduced" and "Off" modes all work instantly from Settings; with `prefers-reduced-motion` the app defaults to Reduced.
- [ ] All animations use only `transform` and `opacity` (plus color transitions); no layout-thrashing animation on large lists; no idle infinite animations on content screens.
- [ ] Modals, side panels, popovers, toasts, lists (enter/exit/reorder), checkboxes, progress, charts, tabs, theme switch and the wizard follow section 4 and the per-screen table in section 5.
- [ ] Animations pause when the window is hidden, minimized or in the tray.
- [ ] i18n keys from section 8 exist in en, vi and zh-CN; key-parity check passes; no text overflow on the landing in any language.
- [ ] No network requests, no external fonts, images, Lottie or video; all animation is CSS, WAAPI and inline SVG.
- [ ] `/src/core` and IPC contracts are unchanged; the only main/preload changes are the boot arguments and the read-only `window.boot` field. Lint, typecheck and tests pass.
- [ ] A short screen recording (or frame-by-frame screenshots) of the startup landing and two screen transitions is saved to `docs/design-screenshots/`.

---

## 11. Task to give the implementing AI (copy-paste)

```
Read DESIGN.md and ANIMATION.md completely. Implement the motion system and the animated startup landing exactly as ANIMATION.md describes.
Allowed changes: /src/renderer (ui, features, theme), plus ONLY the startup wiring in /src/main and /src/preload from section 3.6 (BrowserWindow show:false + backgroundColor, boot arguments, read-only window.boot). Do NOT change /src/core, migrations or IPC contracts. Stay fully offline and add no animation libraries.
Order: motion tokens + motion.css, animation settings and reduced-motion handling (section 6), the startup landing with the critical inline version in index.html (section 3), global animations (section 4), per-screen animations (section 5), i18n keys in en/vi/zh-CN (section 8), tests.
After each step run lint, typecheck, tests and the dev app, fix everything, commit. Test the landing with a slow database (add an artificial 5s delay locally, then remove it), with --hidden, with motion Off, and in both themes.
Finish with the acceptance checklist in section 10: report what passed, what failed and what you could not verify.
```