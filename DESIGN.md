# Design language

Factcheckam reads like a proof desk: a printed page with a verdict stamped on it. The look is quiet and paper-like, with serif type for claims and findings, mono labels for structure, and one red stamp per claim as the focal point. The visual reference is in `.project/assets`.

The values below are the source of truth for `app/globals.css`. Change them in both places.

## Principles

- **The verdict is the focal point.** The stamp and confidence number come before the explanation and evidence.
- **Evidence stays visible.** Every verdict shows its sources and their stance. Nothing is hidden behind a score.
- **Quiet chrome.** Paper background, hairline rules, and a single accent colour. No gradients, shadows, or decoration beyond the input card.
- **Structure in mono, content in serif.** Labels and metadata use mono caps. Claims and findings use the serif.

## Typography

Three families, loaded with `next/font/google` in `app/layout.tsx`.

| Role | Family | CSS token | Used for |
| --- | --- | --- | --- |
| Display and reading | Newsreader (normal and italic) | `--font-serif` | Page title, claim headlines, findings, quotes |
| Interface | Geist | `--font-sans` | Body text, buttons, the stamp, the confidence number |
| Structure | Geist Mono | `--font-mono` | Eyebrows, labels, stage status, metadata, stance tags |

Scale:

| Element | Size | Notes |
| --- | --- | --- |
| Display (`.display`) | 2.75rem, line-height 1.1 | Intake heading |
| Claim headline (`.claim-headline`) | 2.6rem, line-height 1.12 | Serif, in curly quotes |
| Finding (`.finding`) | 1.3rem, line-height 1.6 | Serif, the main reading text |
| Quote (`.quoted`) | 1.6rem, italic | Pipeline view, clamped to 3 lines |
| Score (`.score-num`) | 2.75rem, weight 500 | Sans, tabular figures |
| Labels (`.label`, `.eyebrow`) | 0.72rem, uppercase, letter-spacing 0.14em | Mono |
| Body and UI | 0.85–1rem | Sans |

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| `--paper` | `#f4f1ea` | Page background |
| `--surface` | `#fbf9f4` | Input card, chips, active nav, secondary buttons |
| `--ink` | `#1b1915` | Text, primary button, heavy rules |
| `--ink-soft` | `#3d3a33` | Secondary text |
| `--muted` | `#6e685c` | Labels, metadata, disclaimers |
| `--rule` | `#d8d1c2` | Hairline dividers |
| `--accent` | `#b5442c` | Eyebrows, evidence numbers, active nav marker, the Refutes tag |
| `--amber` | `#c98a1f` | Stage numerals in the pipeline view |
| `--supports` | `#2f6a3d` | Supports tag, completed stages |

Colour is never the only signal. Every verdict and stance also has a text label.

## Verdict stamps

The stamp is the verdict as a rubber-stamp: uppercase sans, bold, widely letter-spaced, inside a solid border, rotated -3°, with multiply blending so it sits on the paper.

- Border: 2.5px solid `currentColor`, radius 3px
- Type: Geist 700, 1.5rem, letter-spacing 0.18em
- Rotation: -3°

| Verdict | Colour token |
| --- | --- |
| True, Mostly True | `--stamp-true` (green) |
| Mixed | `--stamp-mixed` (amber) |
| False, Mostly False | `--stamp-false` (red) |
| Unverifiable | `--stamp-unverifiable` (grey) |

## Evidence

Each evidence row follows the reference: number, source title, a mono meta line, a quoted passage, and a stance tag on the right. The row opens to show the link.

- **Title:** the publisher. This is the news outlet, the website or blog platform name, or the `@username` of a social media post's author. The judge takes it from the result, and the domain is used if no name is given. - **Expanded title:** the page's own headline, read from its `og:title`, then its Twitter title, then `<title>`. It is shown under the row title when the row is expanded. If the page can't be read, the search result's title is used, which Google may have shortened.
- **Meta:** `CATEGORY · CRED n`, in mono caps. The category is one of Official, Academic, Wire, Broadcast, News, Reference, Blog, Social, or Other. `CRED` is a 0 to 100 credibility score for the source in general, not for the claim. It is AI-estimated, and its tooltip says so.
- **Quote:** a passage in italic serif. Collapsed, it is clamped to one line with an ellipsis. Expanded, the full quote shows and the page title and link appear below it. It is copied from the search snippet. If the model paraphrases instead, the snippet is shown in full.
- **Stance tag:** mono caps, coloured as below.

| Stance | Colour | Meaning |
| --- | --- | --- |
| Supports | `--supports` | The source backs the claim |
| Refutes | `--refutes` | The source contradicts the claim |
| Context | `--context` | Background that doesn't settle the claim |

## Layout

- Header only, with no sidebar. It holds the brand (serif wordmark and mono sub-line) behind a hairline divider, a mono breadcrumb, and at most one action button on the right. Below 800px the breadcrumb wraps to its own line.
- Content column, max 1120px, 2.5rem padding (1.5rem below 800px).
- Intake column, max 680px, centred, with the heading block left-aligned inside it.
- Verdict sheet: a two-column grid, the finding and evidence on the left and the source sentence and copy action in a 250px aside on the right. Single column below 960px.
- Rules carry structure. Heavy 2px ink rules mark the start of a section, and 1px `--rule` lines separate items.

## Motion

Only the skeleton bars in the pipeline view pulse. The motion is disabled for `prefers-reduced-motion`.

## Components

| Component | File | Notes |
| --- | --- | --- |
| App shell | `components/AppShell.tsx` | Header with brand, breadcrumb, and action slot |
| Intake | `components/Intake.tsx` | Heading, input card with ⌘/Ctrl+Enter submit, "From the desk" chips |
| Pipeline view | `components/PipelineView.tsx` | Three numbered stages, driven by streamed progress |
| Verdict stamp | `components/VerdictStamp.tsx` | Stamp per verdict |
| Verdict sheet | `components/VerdictSheet.tsx` | One claim: stamp, score, finding, evidence, copy with citations |
| Report | `components/ReportView.tsx` | Stacks verdict sheets |
