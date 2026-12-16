---
version: "2.0-brand"
name: Study Planner Design System
description: >
  A calm, editorial study tool with a point of view. Warm paper canvas, ink-indigo for action,
  a single coral "spark" for what is happening now, hairline-ruled grids like a printed spec sheet,
  soft prismatic light behind hero moments, and deep "chapter" surfaces for focus, exam week and
  weekly review. Serif display voice, precise sans UI, everything you press is a pill, everything
  you read is a rectangle. Replaces DESIGN.md v1; token names stay compatible with ANIMATION.md.

colors:
  paper: "#FAF8F3"
  card: "#FFFFFF"
  cream: "#F3F0E8"
  cream-strong: "#ECE7DA"
  hairline: "#E7E2D6"
  hairline-strong: "#D6CFBF"
  ink: "#1E1B16"
  body: "#4A463D"
  muted: "#6F6A5E"
  faint: "#A39D8F"
  indigo: "#4F46E5"
  indigo-hover: "#4338CA"
  indigo-tint: "#ECEBFB"
  indigo-text: "#3730A3"
  orchid: "#B05CE0"
  spark: "#F26B4A"
  spark-text: "#B83E1F"
  spark-tint: "#FDE8E1"
  gold: "#C98A2B"
  gold-text: "#8A5A0B"
  gold-tint: "#FBF0D9"
  moss: "#1F8A65"
  moss-text: "#16694D"
  moss-tint: "#DDF3EA"
  danger: "#C93C52"
  danger-text: "#AE2E44"
  danger-tint: "#FBE3E7"
  night: "#1A1240"
  night-title: "#DAD0FF"
  wine: "#2B0F22"
  wine-title: "#FFC6B0"
  pine: "#0E3A31"
  pine-title: "#C4F1E3"
  dark-canvas: "#12101B"
  dark-card: "#1B1826"
  dark-cream: "#242033"
  dark-hairline: "#2E2A40"
  dark-ink: "#F2EFE8"
  dark-indigo: "#9189FF"
  dark-spark: "#FF8A6B"

typography:
  display:      { fontFamily: "Fraunces, serif", fontSize: 40px, fontWeight: 400, lineHeight: 1.1, letterSpacing: -0.02em }
  page-title:   { fontFamily: "Fraunces, serif", fontSize: 28px, fontWeight: 400, lineHeight: 1.2, letterSpacing: -0.015em }
  greeting:     { fontFamily: "Fraunces, serif", fontSize: 32px, fontWeight: 400, lineHeight: 1.15, letterSpacing: -0.02em }
  section:      { fontFamily: "Inter, sans-serif", fontSize: 16px, fontWeight: 600, lineHeight: 1.4 }
  body:         { fontFamily: "Inter, sans-serif", fontSize: 14px, fontWeight: 400, lineHeight: 1.5 }
  stat:         { fontFamily: "Inter, sans-serif", fontSize: 32px, fontWeight: 700, lineHeight: 1.1 }
  label:        { fontFamily: "Inter, sans-serif", fontSize: 11px, fontWeight: 600, lineHeight: 1.3, letterSpacing: 0.08em }
  timer:        { fontFamily: "JetBrains Mono, monospace", fontSize: 72px, fontWeight: 500, lineHeight: 1 }

rounded: { none: 0px, xs: 4px, sm: 6px, md: 10px, lg: 14px, xl: 20px, pill: 9999px }
spacing: { xxs: 4px, xs: 8px, sm: 12px, md: 16px, lg: 24px, xl: 32px, xxl: 48px, section: 64px }
---

# DESIGN.md v2: Study Planner Brand and UI System

> **For the AI implementer.** This is the single source of truth for the look, feel and behavior of the Study Planner UI. It **replaces DESIGN.md v1**. Apply it to `/src/renderer/ui`, `/src/renderer/features` and `/src/renderer/theme` only.
> **Do not change** `/src/core`, `/src/main`, `/src/preload`, migrations or IPC contracts. Keep every i18n key. Stay fully offline (fonts and icons are bundled locally, nothing is fetched at runtime).
> Companion file: `ANIMATION.md` (motion and startup landing). Token names below stay compatible with it. Section 10 lists the small updates the splash needs.
> If this file conflicts with the real app's features, **the real app wins**: adapt the design, never invent or remove features. Items marked *(if it exists)* are optional.

---

## 1. Brand identity

### 1.1 One-line essence
**Calm indigo, warm paper, a spark of coral.** A study planner that feels like a well-made notebook: quiet, precise, a little literary, and quietly proud when you finish something.

### 1.2 Personality
| Trait | What it means in the UI |
|---|---|
| **Calm** | Warm paper canvas, hairline depth, generous space, no alarm colors unless something is truly overdue. |
| **Precise** | Ruled grids, tabular numbers, exact times, crisp type. It looks like a spec sheet someone cared about. |
| **Editorial** | A serif voice for greetings and page titles. The app talks to you like a good magazine, not a dashboard. |
| **Warm, not cute** | A touch of humor and warmth in copy; no mascots, no emoji, no confetti, no guilt. |
| **Confident** | One accent for action (indigo), one spark for "now". Everything else stays quiet. |

### 1.3 What was combined, and what each reference contributed
| Source | Borrowed | Re-interpreted for Study Planner |
|---|---|---|
| **Claude** | Warm cream canvas; serif display at weight 400 with negative tracking; coral warmth; color-block depth instead of shadows; dark "product" surfaces alternating with light | Paper canvas + Fraunces display; coral becomes the **Spark** (now / urgent / celebration), never a button fill; dark chapters become Focus, Exam and Review surfaces |
| **Cursor** | Warm near-black ink; hairline-only depth; one scarce brand voltage; pastel stage pills scoped to one job; mono for technical surfaces | Hairlines carry elevation; **status pills** (To do, In progress, Review, Done) are the only pastel set; JetBrains Mono only for the timer, times and keycaps |
| **Apple** | Restraint; low density; pill CTAs; light and dark "tiles" alternating; frosted surfaces over content; tight display tracking | Pill buttons everywhere; hero tiles alternate light and deep; **frosted glass** for overlays (command palette, popovers); big quiet whitespace |
| **BMW** | Heavy-over-light weight contrast; uppercase tracked labels; spec cells with big numerals; the tricolor **stripe** as a brand device | **Stat cells** (700 numerals over small uppercase labels); the **Study Stripe** (indigo, orchid, spark) as the signature divider and progress bar |
| **Mixpanel** | Hairline-ruled grid like a printed sheet; prismatic violet-to-coral light behind hero content; deep wine / pine / indigo chapters with pastel titles; the pill with a trailing chevron | **Ruled grid** for timetable, tables, settings and stat rows; **Aurora** light behind greeting, focus, splash and empty states; **Chapters** (Night, Wine, Pine) with pastel titles; **pill + arrow** for "go" actions |

### 1.4 Signature devices (the things people will recognize)
1. **The Study Stripe**: a thin three-segment bar, indigo to orchid to spark. Appears as the short underline under the page title, the weekly completion bar, the wizard progress, the focus-session progress and the splash progress. **Max one per screen.**
2. **The Spark dot**: a small coral dot that means "now" (current class, current time line, next deadline within 24 hours). Never decorative.
3. **Aurora light**: very soft prismatic wash (indigo, orchid, coral) behind the greeting band, the Focus chapter, empty states and the splash. Static, never animated, always low opacity.
4. **Chapters**: deep full-width cards for special contexts. **Night** (indigo) = Focus. **Wine** = Exam week. **Pine** = Weekly review *(if it exists)*. Each uses a pastel title and tinted controls. Never mix two chapters in one surface.
5. **Pill + arrow**: every press target is a pill. "Go" actions carry a trailing arrow icon ("Start focus session ->").
6. **Ruled sheet**: lists and grids are separated by 1px hairlines, not boxed in cards. Cells are square; cards and glass are rounded.
7. **The check**: the app icon's drawn check mark is reused as the completion motif (checkbox, empty state, done state).
8. **Serif greeting**: the only place the app speaks in a literary voice, in English and Vietnamese.

### 1.5 Voice and microcopy
Short, warm, specific. Never nagging, never shaming, no exclamation spam, no emoji in UI text, no streak guilt.

| Moment | English | Vietnamese | Simplified Chinese |
|---|---|---|---|
| Greeting (morning) | Good morning. | Chào buổi sáng. | 早上好。 |
| Nothing due | Nothing due. Enjoy the quiet. | Không có gì đến hạn. Tận hưởng chút yên tĩnh nhé. | 暂无到期事项，享受片刻宁静。 |
| Task completed | Done. One less thing. | Xong rồi. Bớt một việc. | 完成。又少了一件事。 |
| Overdue (gentle) | This one slipped. Reschedule? | Việc này bị trễ. Dời lịch nhé? | 这项已逾期，要改期吗？ |
| Exam chapter | Stay steady. | Cứ bình tĩnh. | 保持从容。 |
| Focus start | Deep work, 25 minutes. | Tập trung sâu, 25 phút. | 专注 25 分钟。 |
| Notification | Chemistry draft is due in 1 hour. | Bản nháp Hóa sẽ đến hạn sau 1 giờ. | 化学草稿将在 1 小时后到期。 |

All copy lives in i18n files. Never concatenate translated fragments.

---

## 2. Color system

### 2.1 Roles (each color has exactly one job)
| Role | Color | Used for | Never used for |
|---|---|---|---|
| **Paper** | `#FAF8F3` | App canvas. Warm, never pure white | Cards |
| **Card** | `#FFFFFF` | Cards, inputs, modals on paper | Canvas |
| **Cream** | `#F3F0E8` | Sidebar, secondary pills, table headers, quiet blocks | Primary actions |
| **Ink** | `#1E1B16` | Text, icons, the dark pill | Backgrounds in light mode |
| **Indigo** | `#4F46E5` | The one action color: primary buttons, links, focus ring, selected states, progress | Warnings, decoration |
| **Orchid** | `#B05CE0` | Middle of the Study Stripe and aurora only | Text, buttons, UI states |
| **Spark** | `#F26B4A` | "Now": current class, time line, due within 24 h, celebration pulse | Button fills, large areas, error states |
| **Gold** | `#C98A2B` | Achievement moments (goal reached, personal best), warnings that are not errors | Everyday UI |
| **Moss** | `#1F8A65` | Success, done, positive trend | Decoration |
| **Danger** | `#C93C52` | Overdue, destructive actions, errors | "Urgent but fine" (use Spark) |
| **Night / Wine / Pine** | chapters | Focus / Exam week / Weekly review surfaces | Regular cards |

Rules: spark is **scarce**. If more than a handful of spark elements are visible on a screen, remove some. Text on a spark fill is **ink**, never white (white on spark is only 3:1).

### 2.2 Tokens (`tokens.css`)
Light is default; dark applies with `[data-theme="dark"]`. **Keep variable names**; existing code and ANIMATION.md depend on them.

```css
:root {
  /* Surfaces */
  --bg:            #FAF8F3;   /* paper */
  --sidebar-bg:    #F5F2EA;
  --surface:       #FFFFFF;   /* card */
  --surface-2:     #F3F0E8;   /* cream */
  --surface-3:     #ECE7DA;
  --surface-hover: #F0EDE4;
  --border:        #E7E2D6;   /* hairline */
  --border-strong: #D6CFBF;

  /* Text */
  --text:          #1E1B16;
  --text-body:     #4A463D;
  --text-muted:    #6F6A5E;   /* 5.0:1 on paper */
  --text-faint:    #A39D8F;   /* decoration only, never for needed text */
  --text-on-primary: #FFFFFF;

  /* Brand */
  --primary:       #4F46E5;
  --primary-hover: #4338CA;
  --primary-tint:  #ECEBFB;
  --primary-text:  #3730A3;
  --orchid:        #B05CE0;
  --spark:         #F26B4A;
  --spark-text:    #B83E1F;
  --spark-tint:    #FDE8E1;
  --gold:          #C98A2B;  --gold-text: #8A5A0B;  --gold-tint: #FBF0D9;

  /* Status */
  --success:       #1F8A65;  --success-text: #16694D;  --success-tint: #DDF3EA;
  --warning:       var(--gold);  --warning-text: var(--gold-text); --warning-tint: var(--gold-tint);
  --danger:        #C93C52;  --danger-text:  #AE2E44;  --danger-tint:  #FBE3E7;
  --info:          var(--primary); --info-tint: var(--primary-tint);

  /* Priority */
  --prio-high: var(--danger-text);  --prio-medium: var(--gold-text);  --prio-low: var(--text-muted);

  /* Task / revision stage pills (the ONLY pastel set) */
  --stage-todo-bg:    #ECE7DA;  --stage-todo-fg:    #4A463D;
  --stage-doing-bg:   #DAD7F7;  --stage-doing-fg:   #3730A3;
  --stage-review-bg:  #F8D9CC;  --stage-review-fg:  #8E2F14;
  --stage-done-bg:    #CDEBDD;  --stage-done-fg:    #16694D;

  /* Chapters (deep surfaces) */
  --night: #1A1240;  --night-title: #DAD0FF;  --night-control: #2C2360;
  --wine:  #2B0F22;  --wine-title:  #FFC6B0;  --wine-control:  #43203A;
  --pine:  #0E3A31;  --pine-title:  #C4F1E3;  --pine-control:  #1E5246;

  /* Signature: Study Stripe and Aurora */
  --stripe: linear-gradient(90deg, #4F46E5 0 33.33%, #B05CE0 33.33% 66.66%, #F26B4A 66.66% 100%);
  --aurora:
    radial-gradient(60% 90% at 12% 0%,  rgba(79, 70, 229, .14), transparent 62%),
    radial-gradient(45% 80% at 55% 0%,  rgba(176, 92, 224, .10), transparent 62%),
    radial-gradient(50% 90% at 90% 0%,  rgba(242, 107, 74, .12), transparent 62%);

  /* Glass (overlays only) */
  --glass-bg:     rgba(255, 255, 255, .66);
  --glass-border: rgba(255, 255, 255, .7);
  --glass-blur:   blur(20px) saturate(1.2);

  /* Shape */
  --radius-xs: 4px; --radius-sm: 6px; --radius-md: 10px; --radius-lg: 14px; --radius-xl: 20px; --radius-pill: 999px;

  /* Depth: hairlines first. Shadow only for overlays. */
  --shadow-sm: none;
  --shadow-md: 0 0 0 1px var(--border);
  --shadow-lg: 0 24px 60px rgba(30, 27, 22, .16);

  /* Spacing (4px base) */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px; --space-5: 20px;
  --space-6: 24px; --space-8: 32px; --space-10: 40px; --space-12: 48px; --space-16: 64px;

  --focus-ring: 0 0 0 3px rgba(79, 70, 229, .35);

  /* Motion tokens live in ANIMATION.md; keep them. */
  color-scheme: light;
}

[data-theme="dark"] {
  --bg:            #12101B;
  --sidebar-bg:    #0E0C16;
  --surface:       #1B1826;
  --surface-2:     #242033;
  --surface-3:     #2D2940;
  --surface-hover: #221F31;
  --border:        #2E2A40;
  --border-strong: #3E3957;

  --text:          #F2EFE8;
  --text-body:     #CFCABD;
  --text-muted:    #A39FB3;
  --text-faint:    #6F6A82;
  --text-on-primary: #12101B;

  --primary:       #9189FF;
  --primary-hover: #A8A2FF;
  --primary-tint:  #25214A;
  --primary-text:  #D0CCFF;
  --orchid:        #C27BEF;
  --spark:         #FF8A6B;
  --spark-text:    #FFA78F;
  --spark-tint:    #3A1E1A;
  --gold:          #E3AE55;  --gold-text: #E3AE55;  --gold-tint: #3A2E12;

  --success:       #4FD1A1;  --success-text: #4FD1A1;  --success-tint: #12302A;
  --danger:        #FF7A8C;  --danger-text:  #FF7A8C;  --danger-tint:  #3B1822;

  --stage-todo-bg:    #2D2940;  --stage-todo-fg:    #CFCABD;
  --stage-doing-bg:   #2C2760;  --stage-doing-fg:   #D0CCFF;
  --stage-review-bg:  #4A2A22;  --stage-review-fg:  #FFC6B0;
  --stage-done-bg:    #16403A;  --stage-done-fg:    #C4F1E3;

  --stripe: linear-gradient(90deg, #9189FF 0 33.33%, #C27BEF 33.33% 66.66%, #FF8A6B 66.66% 100%);
  --aurora:
    radial-gradient(60% 90% at 12% 0%,  rgba(145, 137, 255, .24), transparent 62%),
    radial-gradient(45% 80% at 55% 0%,  rgba(194, 123, 239, .16), transparent 62%),
    radial-gradient(50% 90% at 90% 0%,  rgba(255, 138, 107, .16), transparent 62%);

  --glass-bg:     rgba(27, 24, 38, .62);
  --glass-border: rgba(255, 255, 255, .08);

  --shadow-lg: 0 28px 70px rgba(0, 0, 0, .55);
  --focus-ring: 0 0 0 3px rgba(145, 137, 255, .45);
  color-scheme: dark;
}
```

### 2.3 Verified contrast (WCAG, computed)
| Pair | Ratio | Use |
|---|---|---|
| Ink on paper | 16.2 | Body and headings |
| Body on paper | 8.9 | Secondary text |
| Muted on paper / card | 5.1 / 5.4 | Captions, helper text |
| White on indigo | 6.3 | Primary buttons |
| Indigo on paper | 5.9 | Links |
| Spark-text on paper | 5.3 | Spark labels |
| Ink on spark | 5.7 | Text on spark fills |
| Moss-text on moss-tint | 5.7 | Success chips |
| Danger on paper | 4.7 | Overdue text (use `--danger-text` inside tinted chips: 5.2) |
| Dark: ink / muted on canvas | 16.4 / 7.3 | |
| Dark: canvas on indigo (button text) | 6.5 | |
| Chapter titles on their chapters (night, wine, pine) | 12.0 / 11.7 / 10.2 | |

Rules: `--text-faint` and `--spark` as plain text on paper are **not** allowed (they fail). Never convey meaning by color alone.

### 2.4 Subject colors (user-defined, harmonized)
Subjects are **user-defined**; never hardcode subject names or per-name colors. Offer this 12-color palette (muted so they sit well on paper and on night), plus a custom hex. Auto-assign the next unused color.

| # | Name | Hex | # | Name | Hex |
|---|---|---|---|---|---|
| 1 | Cobalt | `#4F7CE0` | 7 | Orchid | `#C25BC9` |
| 2 | Violet | `#8B6CE0` | 8 | Amber | `#D9A02E` |
| 3 | Sage | `#5BAA7A` | 9 | Sky | `#3FA6D9` |
| 4 | Tangerine | `#EE8A3B` | 10 | Olive | `#8DA32E` |
| 5 | Rose | `#E0566B` | 11 | Clay | `#C0725A` |
| 6 | Teal | `#2FA59A` | 12 | Stone | `#7C7A72` |

```css
.subject-chip {
  --c: var(--subject-color);
  background: color-mix(in srgb, var(--c) 16%, var(--surface));
  color:      color-mix(in srgb, var(--c) 62%, var(--text));
  border: 1px solid color-mix(in srgb, var(--c) 28%, transparent);
  border-radius: var(--radius-pill);
  padding: 2px 10px; font-size: 12px; font-weight: 500; line-height: 20px;
}
.subject-dot   { width: 8px; height: 8px; border-radius: 50%; background: var(--subject-color); }
.subject-block { background: color-mix(in srgb, var(--subject-color) 14%, var(--surface));
                 border-left: 3px solid var(--subject-color); color: var(--text); }
```

---

## 3. Typography

### 3.1 Families (bundled locally, offline)
| Role | Family | Notes |
|---|---|---|
| **Display** (greeting, page titles, chapter titles, empty-state titles) | **Fraunces** (variable, regular 400) | Warm, characterful serif. OFL license. Supports Latin, Latin Extended and **Vietnamese**. |
| **UI and body** | **Inter** (variable) | Supports Vietnamese. Tabular figures via `font-variant-numeric: tabular-nums`. |
| **Technical** (focus timer, time columns, keycaps) | **JetBrains Mono** | Only for those three. |
| **Chinese (zh-CN)** | System CJK (PingFang SC, Microsoft YaHei, Noto Sans CJK SC) | No bundled CJK font. In zh-CN, display text uses the sans CJK at weight 600 (no serif fallback). |

Install with fontsource packages (they bundle the font files into the app, so no network is needed at runtime): `@fontsource-variable/fraunces`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`. Import the **latin, latin-ext and vietnamese** subsets only. After installing, **verify that Vietnamese glyphs render** (test string: `Ắ ằ ẵ Ế ệ Ơ ơ Ư ư Đ đ ỳ ỹ`) in every family and weight used; if a family lacks a glyph, fix the fallback stack rather than shipping tofu. If an optical-size or "SOFT" axis is available for Fraunces, use optical size auto and a low SOFT value (about 30); otherwise plain regular is fine.

```css
:root {
  --font-display: "Fraunces Variable", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --font-sans:    "Inter Variable", system-ui, -apple-system, "Segoe UI", "PingFang SC",
                  "Microsoft YaHei", "Noto Sans CJK SC", Arial, sans-serif;
  --font-mono:    "JetBrains Mono Variable", ui-monospace, "SF Mono", Consolas, monospace;
}
:root[lang="zh-CN"] { --font-display: var(--font-sans); }   /* no serif for Chinese */
body { font-family: var(--font-sans); font-size: 14px; line-height: 1.5; color: var(--text);
       -webkit-font-smoothing: antialiased; font-feature-settings: "cv11", "ss03"; }
.num { font-variant-numeric: tabular-nums; }
```

### 3.2 Scale
| Role | Font | Size / weight / line | Tracking | Use |
|---|---|---|---|---|
| Display | Fraunces | 40 / 400 / 1.1 | -0.02em | Splash name, chapter hero titles |
| Greeting | Fraunces | 32 / 400 / 1.15 | -0.02em | "Good morning." on Today |
| Page title | Fraunces | 28 / 400 / 1.2 | -0.015em | Header page title |
| Section title | Inter | 16 / 600 / 1.4 | 0 | Card and panel titles |
| Body | Inter | 14 / 400 / 1.5 | 0 | Default |
| Body strong | Inter | 14 / 600 | 0 | Row titles, labels |
| **Stat numeral** | Inter | 32 / **700** / 1.1, tabular | -0.01em | Stat cells, countdowns, grade |
| **Label** | Inter | 11 / 600 / 1.3, **uppercase (Latin only)** | 0.08em | Group labels, stat captions |
| Caption | Inter | 12 / 400 / 1.4 | 0 | Meta text, helper text |
| Timer | JetBrains Mono | 72 / 500 / 1 | 0 | Focus timer |
| Keycap | JetBrains Mono | 11 / 500 | 0 | Shortcut hints |

Rules: display is **never bold** (400 only, the editorial voice). The BMW-style contrast is between **heavy numerals (700)** and **small light captions (400)**. No uppercase and no letter-spacing for Vietnamese or Chinese text (apply `text-transform` only when `:lang(en)`). Minimum text size 12px. Truncate long subject names with ellipsis and a tooltip.

---

## 4. Layout, shape and grid

### 4.1 Window and shell
- Default 1280 x 800, minimum 1024 x 680. Reference frame 1440 x 900. Desktop only. Native OS title bar.
- **Sidebar 232px** (collapses to 64px), `--sidebar-bg`, 1px right hairline. Top: app mark (28px) and name in Fraunces 18/400. Items in order: **Today, Timetable, Homework, Exams, Grades, Focus, IB Tracker** *(if enabled)*, spacer, **Settings**. Item 36px high, 20px icon, label 14/500, keycap hint on the right (`Ctrl+1`, hidden when collapsed). Active item: `--primary-tint` fill, `--primary-text` text, **3px indigo bar on the left edge**. Hover: `--surface-hover`.
- **Header 72px**, bottom hairline. Left: page title (Fraunces 28) with a **48px Study Stripe underline** (4px high) beneath it. Right (in order): date (caption), Week A/B badge, search field (240px, pill, keycap `Ctrl/Cmd+K`), primary pill **+ Add task**.
- **Content area**: padding 32px, max width 1280px, 12-column grid, 24px gaps. Greeting band on Today sits on the **aurora** layer: `background-image: var(--aurora)` on a 280px-high top band that fades into paper.

### 4.2 The ruled sheet
Lists, tables, timetable and settings are **ruled with 1px hairlines**, not wrapped in individual boxes. Cells are **square**. A group of rows sits inside one card. Stat cells sit in a single ruled row (cells divided by vertical hairlines).

### 4.3 Radius
| Token | Value | Use |
|---|---|---|
| none | 0 | Grid cells, table cells, ruled rows |
| sm 6 | Subject blocks in timetable, keycaps |
| md 10 | Inputs, selects, popover menus |
| lg 14 | Cards, panels |
| xl 20 | Chapters, hero tiles, modals |
| pill | Every button, chip, badge, toggle, segmented control, search field |

**Rule of thumb: everything you press is a pill; everything you read is a rectangle.**

### 4.4 Density
Rows 48px (compact option 36px). Card padding 20px (hero tiles 28px). Section gap 24px. Form field gap 16px. Max line length for prose 68ch.

---

## 5. Depth and materials

| Level | Treatment | Use |
|---|---|---|
| 0 Paper | `--bg`, no border | App floor |
| 1 Hairline card | `--surface`, 1px `--border`, no shadow | Cards, ruled sheets, inputs |
| 2 Cream block | `--surface-2`, no border | Sidebar, table headers, secondary pills, quiet insets |
| 3 Glass | `--glass-bg` + `backdrop-filter: var(--glass-blur)` + 1px `--glass-border` + `--shadow-lg` | Command palette, quick-add, popovers, tooltips |
| 4 Overlay | `--surface` + `--shadow-lg` | Modals, side panels |
| Chapter | Deep solid (`--night`, `--wine`, `--pine`) with pastel title | Focus, Exam week, Weekly review |

- **No drop shadows on cards.** Elevation comes from hairlines and color blocks. Shadows only on level 3 and 4.
- **Aurora** is the only gradient allowed, only behind: the Today greeting band, the Focus chapter, empty states, the wizard header, the splash. Static; opacity as in the tokens; never behind dense data.
- Chapters get a **fine dot-matrix texture** along their edges (2px dots at 12% opacity, optional) and never contain regular cards.

---

## 6. Components

Build once in `/src/renderer/ui`. Every interactive component has default, hover, active, focus-visible, disabled and loading states (where relevant).

### 6.1 Buttons (all pills)
- **Primary:** indigo fill, `--text-on-primary`, height 40, padding 8px 8px 8px 18px, 14/600. Optional trailing **arrow** inside a 24px circle (`rgba(255,255,255,.18)`). Hover `--primary-hover`. Press: scale .98.
- **Secondary:** `--surface-2` fill, `--text`, same size and trailing-arrow option. Hover `--surface-3`. (Pairs with primary, like graphite and soft grey.)
- **Ink pill:** `--text` fill with `--bg` text. For one-off high-contrast actions (for example "Open Study Planner" in the recovery dialog).
- **Ghost:** transparent, `--text-muted`; hover `--surface-hover`.
- **Danger:** `--danger` fill with white text (destructive confirmations only); soft variant: `--danger-tint` with `--danger-text`.
- **Icon button:** 36px circle, ghost; always has `aria-label` and tooltip.
- Large 48px for **Start/Pause** in Focus. Compact 28px for table actions.

### 6.2 Inputs
Height 40, `--surface` fill, 1px `--border-strong`, radius 10, padding 0 14px. Focus: border `--primary` + `--focus-ring`. Error: border `--danger` + message with icon below. Labels above (13/500). Toggles 40x22 pill; checkboxes 18px radius 5; segmented control is a pill track (`--surface-2`) with a white pill thumb (light) or `--primary-tint` thumb (dark). **Search field** is a pill with a leading icon and a keycap.

### 6.3 Chips and badges
- **Subject chip** (section 2.4).
- **Stage pills** (task and revision status): To do, In progress, Review, Done, using the `--stage-*` tokens. **Only** for task and revision status.
- **Priority:** High (`--danger-tint`/`--danger-text`), Medium (`--gold-tint`/`--gold-text`), Low (`--surface-2`/`--text-muted`). Always show the word.
- **Countdown chip:** tabular, "5 days". Turns gold at 3 days or fewer, **spark** within 24 hours, danger when overdue.
- **Week A/B badge:** `--primary-tint`/`--primary-text` pill.
- **Sample data badge:** dashed 1px border, muted.

### 6.4 Task row (ruled, not boxed)
Checkbox (18px) + title (14/600; strikethrough and muted when done) + subject chip + due date/time (tabular; `--spark-text` with a **spark dot** if within 24 h; `--danger-text` + "Overdue" if past) + stage pill + priority + subtask count + overflow menu. Rows are separated by hairlines inside one card. Hover `--surface-hover`; selected `--primary-tint`. Subtasks expand under the row, indented 32px.

### 6.5 Cards and stat cells
- **Card:** `--surface`, 1px `--border`, radius 14, padding 20, header with section title and an optional text-link action on the right.
- **Stat cell (ruled row):** square cell, label (11/600 uppercase, `--text-muted`) above a numeral (32/700 tabular) and a caption. Cells divided by vertical hairlines inside one card.
- **Countdown card:** subject dot, title, date, big "N days" numeral (700).

### 6.6 Progress
- **Study Stripe bar:** 6px high, pill ends, `--stripe` fill over a `--surface-2` track, used for **the weekly completion bar and flow progress** (one per screen).
- **Solid bar:** 8px, `--primary` fill (moss at 100%), for lists with many bars (revision checklists, IA milestones). Always show the number.
- **Ring:** 64 to 96px, 8px stroke, `--primary` (gold when a goal is exceeded), centered tabular percent.

### 6.7 Tables and the timetable
Header row on `--surface-2`, 40px, 11/600 uppercase labels; rows 48px with hairline bottoms; numeric columns right-aligned and tabular; sortable headers with an arrow. **Timetable:** ruled grid with hairlines on every period and day line, a 56px period row, today's column header with a `--primary-tint` wash and an indigo 2px top rule; the current-time line is **spark** (2px) with a spark dot.

### 6.8 Overlays
- **Modal:** `--surface`, radius 20, `--shadow-lg`, 480/640 wide, backdrop `rgba(18,16,27,.45)` (light) with a 6px blur. Header title in **Fraunces 22/400**. Footer pills right-aligned (primary on the right). `Esc` closes, focus trapped, `Ctrl/Cmd+Enter` submits.
- **Side panel (400px):** slides from the right, hairline left border, same surface rules.
- **Glass:** command palette (640px, top-center), quick-add, popovers/menus (radius 10, 8px padding, 32px items), tooltips.
- **Toast:** solid `--surface`, hairline border, 3px left stripe in the status color, 360px, bottom-right, auto-dismiss 5s with an Undo pill action.
- **Destructive confirmation:** states the consequence in numbers ("This deletes 12 tasks and 3 exams"), secondary Cancel, danger Delete.

### 6.9 Keycaps
`--surface-2`, 1px `--border-strong` with a 2px darker bottom border, radius 6, mono 11/500, height 20. Show `Cmd` symbols on macOS, `Ctrl` elsewhere.

### 6.10 Empty, loading and error states
- **Empty:** centered on a faint **aurora** wash; a **line illustration** (single 1.75px stroke, `--text` color, one spark-colored accent shape) of a notebook, calendar or check; a Fraunces 22 title; one muted line; one primary pill. Never a blank page.
- **Loading:** skeleton rows in `--surface-2` (shimmer defined in ANIMATION.md); spinner only inside buttons.
- **Error:** inline banner, `--danger-tint` fill, icon, message, retry pill.

### 6.11 Icons
Inline SVG, 20px, 1.75px stroke, round caps and joins, `currentColor`. Bundle locally. Required set: today, timetable, homework, exams, grades, focus, ib-tracker, settings, search, plus, check, trash, edit, more, chevrons, arrow-right, bell, bell-off, play, pause, reset, download, upload, folder, warning, info, drag-handle, archive.

---

## 7. Screens

Use the real fields and actions of the app. Sample names are placeholders only. Every screen needs empty, loading and error states.

### 7.1 Today
- **Greeting band** (aurora): greeting in Fraunces 32 ("Good morning."), a muted summary line ("3 tasks due, 1 exam in 5 days"), the date, Week A/B badge. On the right: the **Study Stripe weekly completion bar** with "12 of 20 done" and two pills: **Start focus session ->** (primary) and **Add task** (secondary).
- Three columns below: **Today's classes** (timeline; current class has a `--primary-tint` wash, a **spark dot** and a "Now" pill; past classes muted), **Due soon** (grouped Overdue / Today / Tomorrow / This week as ruled task rows), **Upcoming exams** (countdown cards, max 3).
- **Exam week chapter (Wine):** when the nearest exam is 7 days or less away, a full-width Wine chapter sits between the greeting band and the columns: pastel peach title ("Stay steady."), the exam name and countdown numeral, a revision-progress bar, and a pill "Review ->". Nothing else uses Wine.
- Empty database: aurora empty state with "Set up your subjects".

### 7.2 Timetable
Toolbar: Week A/B segmented pill *(if rotation exists)*, "Today" pill, **+ Add class**. Ruled grid as in 6.7. Subject blocks with name, room, time. Click a block or an empty cell opens the 400px side panel (subject, weekday, start, end, room, teacher, week type, repeat; Save and Delete pills).

### 7.3 Homework
Toolbar: filter segmented pill (**All, Today, This week, Overdue, Done** with counts), group-by select, **List / Kanban** switch *(if it exists)*, **+ Add task**. List view: sticky group headers (subject dot, name, count) over ruled task rows. Kanban: three columns (To do, In progress, Done), cards with title, subject chip, due date, priority; drag to change status (menu fallback). Add/Edit modal (640px): title, subject, due date and time, priority, reminder override *(if it exists)*, repeat, notes, subtasks. Bulk bar when 2+ rows are selected.

### 7.4 Exams
**Upcoming** cards (subject chip, title, date and time, big countdown numeral, topics, revision checklist with a solid bar and percent) and **Past** table with results. Add/Edit modal: title, subject, date, time, topics, notes, result.

### 7.5 Grades
Top: ruled **stat cells** (Predicted total "out of N", core bonus input *(if IB mode)*, counted-subjects count with a gold warning chip if unexpected, best and weakest subject). Per-subject cards (3 columns): subject chip, grade numeral (700), trend arrow, average, "counts toward total" toggle. **Line chart** (SVG): thin 2px lines in subject colors, hairline grid, tabular axis labels, hover tooltip in glass. **Assessments table** (sortable, filter by subject, **+ Add assessment**). **Predicted-grade calculator** card. Respect the configured grading scale.

### 7.6 Focus (Night chapter)
The whole content area becomes one **Night chapter** (radius 20) with the aurora behind the timer. Pastel title in `--night-title` ("Deep work, 25 minutes."). Timer ring 280px (10px stroke, `--night-title` progress over `rgba(255,255,255,.08)`), digits in **JetBrains Mono 72/500** in `--text`. Mode pill (Focus, Short break, Long break). Controls: **Start/Pause** (large indigo pill, 48px; in the chapter it uses `--primary`), **Reset** and **Skip** (`--night-control` pills). Below: subject select, note input, **Today's sessions** and **weekly focus hours** bar chart (bars in subject colors). A Study Stripe session-progress bar sits under the timer. Never mix Wine or Pine inside this chapter.

### 7.7 IB Tracker *(only if IB features are enabled)*
Core row: Extended Essay, TOK, CAS cards with progress and next deadline. **Internal Assessments:** one card per IA item linked to a user subject (subject chip, title, milestones with checkboxes and dates, solid progress bar, deadline countdown). **CAS:** hours total and goal, three strand rings (Creativity, Activity, Service) and a log table with **+ Add experience**. **Deadline timeline** of upcoming IB milestones, nearest first, colored by urgency (spark within 24 h).

### 7.8 Subjects (user-defined)
Ruled list: drag handle (or up/down buttons), color swatch, name, short name, level chip, teacher, room, counts, "counts toward total" toggle, overflow menu (edit, archive, delete). Archived subjects in a collapsible section with **Restore**. Add/Edit modal: name, short name (max 6), 12 swatches + custom hex, level, IB group *(optional)*, teacher, default room, counts-toward-total. Delete flow states the exact consequence and offers **Archive** (recommended) or **Delete permanently**.

### 7.9 Settings
Two columns: group list (200px, same style as sidebar items) and a form card (max 720px). Rows are ruled: label and helper on the left, control on the right. Changes apply immediately with a small "Saved" confirmation; restart-needed settings show a banner with a **Restart now** pill. Groups (only those that exist): General (language, theme, first day of week, time format, date format, default screen, **animations**), Subjects, Startup and background, Notifications (master switch, per-type toggles, lead times as chips, class reminder minutes, daily summary time, quiet hours, sound, snooze, **Send test notification**, OS permission badge), Timetable, Focus, Grades, Data and backup (export, import, auto-backup, open folders, sample data, **Reset all data** in a danger card with a typed confirmation), Shortcuts (keycap table, global quick-add), About (logo, version, data path with copy, "Works fully offline. Your data stays on this device.").

### 7.10 Weekly review *(only if the app has it; otherwise skip)*
A **Pine chapter** with a mint title ("You finished 14 of 18 tasks.") and the Study Stripe as its progress bar, plus a short ruled list of highlights. Shown at the end of the week, dismissible.

---

## 8. Extra surfaces
1. **Setup wizard** (modal 720px, aurora header, Study Stripe progress "Step 2 of 4"): choose start (IB preset / blank / skip), add subjects (IB groups with quick-pick chips and free text, or blank builder with swatches), review and reorder, optional core toggles and sample data, finish.
2. **Quick add** (glass, 520px): title, subject, due, priority, Enter saves.
3. **Quick search** (glass palette, `Ctrl/Cmd+K`): grouped results (Tasks, Exams, Subjects), keyboard up/down.
4. **Notification copy and in-app toast** use the voice in section 1.5; title = item name, body = "Due in 1 hour". Actions Snooze and Mark done where supported.
5. **Tray menu** (OS-rendered): Open Study Planner, Today's summary, Pause notifications (30 min / 1 h / until tomorrow), Settings, Quit. Tray icon = the app icon.
6. **Backup and restore dialogs**, **corrupted-database recovery** (calm tone, backups list with date and size, **Restore this backup**, **Open data folder**, **Start fresh** with typed confirmation).
7. **First-time tray hint** toast and the **empty-database welcome** state.

---

## 9. Application icon and mark
The existing icon (indigo rounded square, white calendar card with two binder rings, green check) stays. It sits on paper in light mode and on night in dark mode. The check is `--success`; if the icon is ever redrawn, align the indigo to `#4F46E5` and keep a one-pixel paper margin. The in-app mark in the sidebar is the icon at 28px next to the wordmark "Study Planner" in Fraunces 18/400.

---

## 10. Updates required in ANIMATION.md (apply when implementing)
- **Splash background:** `--bg` plus the static `--aurora` layer at the top of the window (radial glows only, no animation). In dark: `--bg` with the dark aurora. The logo SVG stays as is.
- **Splash progress:** use the **Study Stripe** (`--stripe`) for the 160px track shimmer instead of a flat `--primary` fill. Name and tagline use **Fraunces 24/400** and Inter 14/400 `--text-muted`.
- **Fonts on the first frame:** because Fraunces and Inter are bundled and must be loaded before the splash text paints, use `font-display: block` with a 100ms limit for the splash text only, or preload the two woff2 files from the app bundle; never show a flash of fallback font.
- **Focus timer:** the ring depletion and completion pulse use `--night-title` strokes inside the Night chapter.
- **Page title underline:** the Study Stripe underline draws in left to right (scaleX, 320ms, once per screen entry).
- All other motion rules and tokens remain unchanged.

---

## 11. Accessibility, i18n and platform rules
- **Contrast:** use only the verified pairs in 2.3. Chapter titles are pastel on deep surfaces; body text inside chapters uses `--text` / `--text-body`.
- **Focus:** every focusable element shows `--focus-ring`; never remove outlines without a replacement.
- **Semantics:** real `button`, `nav`, `main`, `header`, `table`, `dialog`; `aria-current="page"` on the active nav item; `aria-live="polite"` for toasts and the timer end; progress elements expose their values.
- **Not by color alone:** priority, overdue and status always include text or an icon. Spark dots always accompany a text label.
- **Hit targets:** at least 32 x 32 px.
- **Languages:** English, Vietnamese, Simplified Chinese. Allow 40% text expansion; no fixed-width buttons or labels; labels may wrap to two lines; no uppercase or tracking for vi and zh; subject names are user data (never translated, `dir="auto"`, ellipsis).
- **Offline:** no remote fonts, icons or images. All assets bundled.
- **Themes:** light default, dark via `data-theme`, "system" follows the OS. Set `data-theme` before first paint.

---

## 12. Do and don't

### Do
- Keep the canvas **paper**, never pure white; keep ink **warm**, never pure black.
- Use **indigo only** for actions and selection; use **spark only** for "now".
- Keep display type at weight 400 with negative tracking; use heavy numerals (700) for data.
- Rule lists and grids with hairlines; make every pressable thing a pill.
- Put aurora behind hero moments and empty states only; keep it static and low opacity.
- Reserve chapters for their jobs: Night = Focus, Wine = Exam week, Pine = Weekly review.
- Use the Study Stripe once per screen at most.
- Write copy in the voice of section 1.5.

### Don't
- Don't use spark, orchid or gold as button fills, or white text on spark.
- Don't add drop shadows to cards or add gradients other than aurora and the stripe.
- Don't use pastel stage pills anywhere except task and revision status.
- Don't mix two chapters in one surface, or put regular cards inside a chapter.
- Don't bold the serif, or use the serif for Chinese or for dense data.
- Don't hardcode subject names, subject colors or counts.
- Don't use emoji, mascots, confetti, sounds, streak guilt or exclamation-mark enthusiasm.
- Don't animate aurora; don't loop any animation on content screens.

---

## 13. Iteration guide
- Change the whole mood by editing only `--primary`, `--spark` and the aurora stops; never touch the role rules.
- Want it warmer? Shift `--bg` toward `#FBF6EC`. Cooler? `#F7F7F4`. Keep ink warm either way.
- Need more energy on a screen? Add one spark dot or one stat numeral, not another color.
- New component? Start from: ruled or card, pill if pressed, hairline for depth, one label style, one numeral style.

## 14. Known gaps and assumptions
- Fonts (Fraunces, Inter, JetBrains Mono) were not rendered in this environment; the attached brand board uses stand-in fonts. Verify Vietnamese glyph coverage and the look of Fraunces at 28 to 40px before locking the display style.
- Contrast ratios in 2.3 were computed from the hex values; re-check with a tool after any color change and in the real rendering of tinted chips and chapters.
- Wine and Pine chapters are context surfaces; keep them behind their data conditions (exam within 7 days; weekly review exists). Remove them if the product does not need them.
- No real screens were tested. Screens in section 7 describe the intended design on top of the app's actual features.

## 15. Acceptance checklist
- [ ] Light and dark are complete; no raw hex in components; token names unchanged.
- [ ] Fraunces, Inter and JetBrains Mono are bundled locally; Vietnamese test string renders correctly; zh-CN uses sans for display.
- [ ] All buttons, chips and toggles are pills; grids and rows are ruled with hairlines; cards have no shadows.
- [ ] Study Stripe appears as specified (max one per screen); spark is used only for "now" and within-24-hour cues.
- [ ] Aurora is static and low-opacity; chapters (Night, Wine, Pine) used only in their contexts.
- [ ] Sidebar, header and every real screen in section 7 exist with empty, loading and error states.
- [ ] Subjects are fully user-driven; no hardcoded names or colors anywhere.
- [ ] Verified contrast pairs are respected; focus ring visible; keyboard-only use works.
- [ ] No layout breaks in Vietnamese or Chinese at 1024 x 680.
- [ ] No network requests; offline check passes. `/src/core`, `/src/main`, `/src/preload`, migrations and IPC are unchanged; lint, typecheck and tests pass.
- [ ] Screenshots of each screen in light and dark saved to `docs/design-screenshots/`.

---

## 16. Task to give the implementing AI (copy-paste)

```
Read DESIGN.md (v2, brand identity) and ANIMATION.md completely. DESIGN.md v2 replaces v1.
Apply it to /src/renderer/ui, /src/renderer/features and /src/renderer/theme only. Do NOT modify /src/core, /src/main, /src/preload, migrations or IPC contracts. Keep all i18n keys (add new ones to en, vi and zh-CN; keep the key-parity check passing). Stay fully offline.
Order: (1) install and bundle fonts (@fontsource-variable/fraunces, inter, jetbrains-mono; latin, latin-ext, vietnamese subsets) and verify Vietnamese glyphs; (2) replace tokens.css with the tokens in DESIGN.md section 2.2 and add theme switching; (3) rebuild shared components (section 6); (4) app shell: sidebar, header with Study Stripe underline; (5) screens in section 7 (Today with aurora band, Timetable ruled grid, Homework, Exams, Grades, Focus as Night chapter, IB Tracker, Subjects, Settings); (6) extra surfaces (section 8); (7) apply the ANIMATION.md updates listed in section 10.
After each step run lint, typecheck, tests and the dev app, fix everything, commit.
Use the real fields and actions the app already has; skip anything in DESIGN.md that does not exist and list it in your report.
Finish with the acceptance checklist in section 15, screenshots in light and dark, and a report of what passed, what failed and what you could not verify.
```