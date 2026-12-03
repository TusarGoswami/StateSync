# StateSync Design System Master File (Version 2.0)

**Direction:** Warm Industrial Luxury × Editorial Engineering × Premium Data Workspace  
**Theme Pair:** Espresso, Brass & Copper (Dark) / Warm Ivory (Light)  
**Updated:** 2026-12-03  

---

## 1. Visual Identity & Principles

StateSync is an engineering instrument for offline-first, cross-device session reconstruction. Version 2.0 deepens the previous Neo-Industrial foundation with tactile tonal elevation, calibrated warm espresso neutrals (~75–80% neutral chrome), and intentional metallic/botanical accents rather than pervasive neon fills.

- **Four-Level Surface Depth:** Recess inputs, ledger wells, and coordinate matrices (`--bg-recessed`) below the main canvas (`--bg-app`), anchor navigation chrome on secondary stone (`--bg-surface`), and lift active widget cards, drawers, and modals onto warm elevated surfaces (`--bg-elevated`) with subtle linear top bevels (`--surface-sheen`) and multi-stop warm shadows (`--shadow-card`, `--shadow-modal`).
- **75–80% Neutral Restraint:** Backgrounds, hairline rules, axis labels, and passive typography stay warm espresso and umber. Color enters with clear meaning:
  - **Antique Brass (`#C49A5A`):** Signature brand accent, primary CTAs, active step numbers, hardware highlights, and KPI top rails.
  - **Burnt Copper (`#CB7955`):** Active widget selection states (left rail, border ring, `ACTIVE` tag), secondary data series, and concurrent conflict indicators.
  - **Sage Olive (`#929875` / `#586441`):** Synchronization health (`Synced`, `Online`), completed steps, and positive KPI deltas.
- **No Generic SaaS Tropes:** Zero glassmorphism blurs, zero glowing outlines, zero oversized pill cards, and zero arbitrary neon splashes.

---

## 2. Color Tokens

### Dark Mode — Espresso, Brass & Copper (`.dark`)

| Role | Hex | CSS Variable | Usage |
|---|---|---|---|
| Recessed Well | `#12130F` | `--bg-recessed` | Sunken inputs, table ledgers, preview wells |
| Main Background | `#171814` | `--bg-app` / `--color-background` | Primary drafting canvas & viewport |
| Secondary Surface | `#25261F` | `--bg-surface` / `--color-primary` | Navbar, sidebars, chrome strips |
| Elevated Surface | `#34342A` | `--bg-elevated` / `--color-card` | Widget cards, modals, drawers |
| Subtle Control | `#3E3E33` | `--bg-subtle` / `--color-muted` | Hover fills, pressed buttons |
| Primary Text | `#E9E1D1` | `--text-primary` / `--color-foreground` | Headings, metric figures, active controls |
| Secondary Text | `#B7A990` | `--text-secondary` / `--color-muted-foreground` | Descriptions, labels, axis ticks |
| Tertiary Text | `#8D836F` | `--text-tertiary` | Indices, placeholders, separators |
| Hairline Border | `#3A3B31` | `--border-line` / `--color-border` | Structural 1px dividers & default cards |
| Strong Border | `#525244` | `--border-strong` | Hover frames, modal edges |
| Primary Accent (Brass) | `#C49A5A` | `--accent` / `--color-accent` | Primary CTA fill, brand emblem |
| On Accent | `#171814` | `--on-accent` / `--color-on-accent` | Text on `#C49A5A` fills (7.4:1) |
| Accent Ink | `#D4AE72` | `--accent-ink` | High-contrast brass typography & icons |
| Secondary Accent (Copper) | `#CB7955` | `--copper` / `--color-copper` | Selected canvas border, secondary series |
| Copper Ink | `#DC8D6A` | `--copper-ink` | High-contrast copper labels & badges |
| Success (Sage Olive) | `#929875` | `--ok` | Synced state, positive KPI deltas |
| Warning / Pending | `#D49154` | `--warn` | Queued actions, simulated slow network |
| Destructive / Offline | `#D66D5E` | `--danger` / `--color-destructive` | Delete actions, offline errors |
| Focus Ring | `#C49A5A` | `--ring-focus` / `--color-ring` | `:focus-visible` outlines |

### Light Mode — Warm Ivory (`:root`)

| Role | Hex | CSS Variable | Usage |
|---|---|---|---|
| Recessed Well | `#EBE7DB` | `--bg-recessed` | Sunken inputs, table ledgers, preview wells |
| Main Background | `#F5F2EA` | `--bg-app` / `--color-background` | Warm archival canvas |
| Secondary Surface | `#EFECE2` | `--bg-surface` / `--color-primary` | Navbar, sidebars, chrome strips |
| Elevated Surface | `#FCFBF7` | `--bg-elevated` / `--color-card` | Elevated paper cards, modals, drawers |
| Subtle Control | `#E2DDD1` | `--bg-subtle` / `--color-muted` | Hover fills, secondary buttons |
| Primary Text | `#1C1B17` | `--text-primary` / `--color-foreground` | Deep ink headings & numerical readouts |
| Secondary Text | `#5E584B` | `--text-secondary` / `--color-muted-foreground` | Descriptions, metadata, axes |
| Tertiary Text | `#7B7465` | `--text-tertiary` | Indices, placeholders, table headers |
| Hairline Border | `#DBD5C7` | `--border-line` / `--color-border` | Structural 1px dividers & cards |
| Strong Border | `#BFB7A4` | `--border-strong` | Hover borders, modal frames |
| Primary Accent Fill | `#C49A5A` | `--accent` / `--color-accent` | Signature brass button fill (`#171814` text) |
| Accent Ink | `#8A6427` | `--accent-ink` | High-contrast burnished brass ink on ivory |
| Secondary Accent (Copper) | `#B55E38` | `--copper` / `--color-copper` | Selected widget border & copper chart series |
| Copper Ink | `#A6522E` | `--copper-ink` | High-contrast copper ink on ivory |
| Success (Sage Olive) | `#586441` | `--ok` | Deep sage nominal status & delta ink |
| Warning / Pending | `#A66224` | `--warn` | Bronze pending/slow status |
| Destructive / Offline | `#A93F32` | `--danger` / `--color-destructive` | Oxide red destructive & offline status |
| Focus Ring | `#8A6427` | `--ring-focus` | `:focus-visible` outlines |

---

## 3. Typography (`Instrument Serif` + `Manrope` + `IBM Plex Mono`)

- **Editorial Serif Accent (`font-serif`):** `'Instrument Serif', Georgia, serif` — used sparingly on `LandingPage` for the main hero headline and selective italicized clause emphasis (`<em>`).
- **Interface Sans (`font-sans`):** `'Manrope', system-ui, -apple-system, sans-serif` — all workspace controls, headings, cards, descriptions, and modals.
- **Technical Mono (`font-mono`):** `'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace` — Lamport clocks (`L=`), snapshot versions (`v`), tabular ARR/financial figures, chart axes, widget codes, and timestamps.
- **Compact Editorial Scale:**
  - Landing Hero `H1` (`Instrument Serif`): `36px–46px` (`leading-[1.06]`, `tracking-[-0.015em]`, `font-normal`)
  - Section `H2` (`Manrope` + selective `Instrument Serif italic`): `18px–24px`
  - KPI Readout (`Manrope` `tabular-nums`): `28px` (`leading-none`, `font-semibold`)
  - Body / UI Controls: `12px–14px`
  - Micro Technical Labels: `10px–11px` `IBM Plex Mono` uppercase `tracking-[0.06em]`–`[0.09em]`

---

## 4. Workspace & Visualization Architecture

- **Dashboard Grid & Elevation (`DashboardDesigner.tsx`):** `min-h-[48px]` navbar (inline tools at `xl:` >= 1280px, labeled `Tools` menu below `xl:` to prevent double-row tablet wrapping), `min-h-[42px]` workflow stepper (`WorkflowStepper.tsx`), `w-56` palette at `lg:` with hover brass left rails, responsive `ResponsiveGridLayout` (`cols: { lg: 12, md: 12, sm: 6, xs: 2, xxs: 1 }`) with `rowHeight={74}` + `margin={[14, 14]}` over `.canvas-grid-bg`, and `w-72` Inspector organized into recessed groups (`Identity & Copy`, `Series Styling` / `Ledger Density`, `Grid Matrix`).
- **Widget Card Differentiation:**
  - `kpi`: brass top border rail (`border-t-2 border-t-accent/70`), compact header strip (`h-8`), Metric Readout eyebrow, prominent KPI numeral, Sage delta badge, bottom `LIVE` telemetry rule.
  - `line` / `bar`: elevated studio frame, crisp axis labels (`width={36}`), Brass/Copper/Sage palettes (`ComposedChart` warm area fill under line curve + gradient fill bars and custom warm tooltips).
  - `table`: embedded recessed ledger (`table-fixed` `<colgroup>` widths `35% / 40% / 25%`), zero column collision or unwanted overflow across viewports (`ResponsiveGridLayout` stacks full-width below `580px`), truncated account names, non-wrapping Stage badges, right-aligned `tabular-nums` currency column, and `.thin-scrollbar`.
- **Selected Widget State:** Copper `1px` border (`border-copper/85`), `2px` Copper left rail (`border-l-2 border-l-copper`), elevated `--shadow-selected`, header copper indicator dot (`SEL` pill when `w >= 6`), and top Copper callout strip inside the Inspector.

---

## 5. Interaction & Accessibility Rules

- **Transitions:** Calibrated `150ms–200ms` transitions with subtle `hover:-translate-y-[1px]` card lift and `active:scale-[0.98]` press states on primary CTAs.
- **Reduced Motion:** `<MotionConfig reducedMotion="user">` and `@media (prefers-reduced-motion: reduce)` disable transform/duration motion automatically.
- **Keyboard & Dialogs:** `ModalDialog` enforces focus trapping, `Escape` dismissal, `role="dialog"`, `aria-modal="true"`, and focus restoration; `QrHandoffModal` renders `#171814` modules on `#FCFBF7` for reliable scannability; drag-grid widgets remain keyboard-operable via the Inspector Grid Matrix.
