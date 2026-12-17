# Design Tokens

## Color tokens

| Token                        | Hex       | Use                                                 |
| ---------------------------- | --------- | --------------------------------------------------- |
| `color.canvas`               | `#F4F6F5` | Main fog-white app background                       |
| `color.surface`              | `#FFFFFF` | Cards, dialogs, forms, document sheets              |
| `color.surface.subtle`       | `#EDF1F2` | Quiet panels, table headers, secondary regions      |
| `color.surface.hover`        | `#F7F9F8` | Hover state for neutral rows and controls           |
| `color.text.primary`         | `#17232D` | Headings and primary body text                      |
| `color.text.secondary`       | `#53616D` | Supporting text and descriptions                    |
| `color.text.muted`           | `#74818B` | Hints, timestamps, and low-priority labels          |
| `color.border.default`       | `#D9E0E3` | Standard dividers, fields, and card outlines        |
| `color.border.strong`        | `#B8C4CC` | Emphasized outlines and table separators            |
| `color.brand.cobalt`         | `#244FC5` | Primary actions, links, selected states             |
| `color.brand.cobalt.hover`   | `#1D419F` | Hover or pressed primary actions                    |
| `color.brand.cobalt.soft`    | `#E8EEFC` | Selected rows, quiet brand panels                   |
| `color.brand.cobalt.subtle`  | `#F4F7FF` | Very low-emphasis brand backgrounds                 |
| `color.accent.cognac`        | `#A85B2A` | Sparing emphasis, highlights, secondary actions     |
| `color.accent.cognac.strong` | `#8F4A24` | Cognac-colored text or stronger accent              |
| `color.accent.cognac.soft`   | `#F3E1D5` | Cognac-tinted badges or callouts                    |
| `color.accent.cognac.subtle` | `#FBF3EE` | Quiet warm background                               |
| `color.status.success`       | `#237A57` | Successful actions and verified payment status      |
| `color.status.success.soft`  | `#E8F4ED` | Success badges and callouts                         |
| `color.status.warning`       | `#8A5A00` | Pending review or attention-needed states           |
| `color.status.warning.soft`  | `#FFF4D6` | Warning badges and callouts                         |
| `color.status.danger`        | `#B42332` | Errors, rejected proof, destructive-action warnings |
| `color.status.danger.soft`   | `#FCEBED` | Error badges and callouts                           |
| `color.focus.ring`           | `#3666D6` | Keyboard focus indicator                            |

## Typography tokens

| Token or role              | Recommendation                                                                                                                                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font.family.ui`           | Use Inter for the interface; provide a system sans-serif fallback. Inter is designed for screen use and provides tabular numerals useful for invoices and financial tables. Source: [rsms.me](https://rsms.me) |
| `font.family.mono`         | Use the platform monospace stack for transaction references and technical identifiers.                                                                                                                         |
| `font.size.xs`             | `12px` — timestamps, compact metadata                                                                                                                                                                          |
| `font.size.sm`             | `14px` — helper text, dense table content                                                                                                                                                                      |
| `font.size.md`             | `16px` — default body and form text                                                                                                                                                                            |
| `font.size.lg`             | `20px` — section titles                                                                                                                                                                                        |
| `font.size.xl`             | `24px` — page titles                                                                                                                                                                                           |
| `font.size.2xl`            | `32px` — prominent totals or dashboard figures                                                                                                                                                                 |
| `font.weight.regular`      | `400` — body text                                                                                                                                                                                              |
| `font.weight.medium`       | `500` — controls and emphasized labels                                                                                                                                                                         |
| `font.weight.semibold`     | `600` — headings and important values                                                                                                                                                                          |
| `font.weight.bold`         | `700` — use sparingly for strong emphasis                                                                                                                                                                      |
| `font.line-height.body`    | `1.5` — body copy and descriptions                                                                                                                                                                             |
| `font.line-height.compact` | `1.25` — headings and compact UI labels                                                                                                                                                                        |
| `font.numbers`             | Use tabular numerals for prices, totals, dates, and quantities so values align consistently.                                                                                                                   |

## Border-radius scale

| Token         | Value   | Use                                   |
| ------------- | ------- | ------------------------------------- |
| `radius.sm`   | `4px`   | Small chips, compact controls         |
| `radius.md`   | `8px`   | Inputs, buttons, menus                |
| `radius.lg`   | `12px`  | Cards, dialogs, document panels       |
| `radius.xl`   | `16px`  | Large feature panels                  |
| `radius.pill` | `999px` | Status badges and pill-shaped filters |

## Accent and optional AI variants

| Token                        | Hex       | Use                                                            |
| ---------------------------- | --------- | -------------------------------------------------------------- |
| `color.brand.cobalt.active`  | `#173783` | Pressed or active cobalt control                               |
| `color.brand.cobalt.border`  | `#B9C9F2` | Outlines on cobalt-tinted surfaces                             |
| `color.accent.cognac.border` | `#D8AD91` | Outlines on cognac-tinted surfaces                             |
| `color.ai.accent`            | `#6553B8` | Optional AI feature indicator; reserve for a future AI feature |
| `color.ai.soft`              | `#F0EDFA` | Optional AI panel or badge background                          |
| `color.ai.border`            | `#D0C8EE` | Optional AI panel outline                                      |

## Usage rules

| Usage rule     | Instruction                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| Primary action | Use cobalt with white text.                                                                                         |
| Cognac accent  | Use sparingly for warm emphasis; do not use it to represent errors or destructive actions.                          |
| Status colors  | Pair each status color with its corresponding soft background and a text label or icon; do not rely on color alone. |
| AI tokens      | Do not use AI colors unless an AI feature is actually added.                                                        |
| Contrast       | Check text and control contrast in the implemented UI, especially for small text and colored backgrounds.           |
