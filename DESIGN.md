# Design

## Idea

**Loose pigment.** The particles are dry mineral pigment on a pale ground, not glowing dots in space. Pigment has weight. It pours, piles up, gets brushed aside and settles. The page is the sheet it lies on.

Colour is never decoration. A coloured grain always encodes something: how recovered a muscle is, or what a tweet really said.

## Palette

| Token | Hex | Use |
|---|---|---|
| `--ground` | `#D7DFDA` | the sheet, a cool grey-green |
| `--ground-lift` | `#E4EAE6` | header, controls |
| `--ink` | `#14201C` | text and neutral grains |
| `--ink-soft` | `#3D4B46` | secondary text |
| `--madder` | `#A62B17` | tired muscles, links, primary action |
| `--ochre` | `#C27A06` | recovering muscles, positive tweets |
| `--verdigris` | `#0E7560` | fresh muscles |
| `--lapis` | `#27479A` | negative tweets |
| `--plate` | `#101815` | the contact section: a black metal plate |
| `--sand` | `#E9E2C9` | grains and text on the plate |

## Type

- **Anybody** (OFL), variable in width and weight. Used for the name and headings, expanded and heavy. It has to be wide: the name is a container that grains fill.
- **Instrument Sans** (OFL), variable weight. Everything else.
- Scale: 16 / 18 / 22 / 32 / 52 / clamp to 190px. Text measure up to 62ch.
- Sentence case. No letterspaced uppercase labels.

## Space

4px base: 4, 8, 12, 20, 32, 52, 84, 136, 220. Each step is about 1.6 times the last. One 12-column grid, 24px gutter. Radius is 2px on controls and 0 elsewhere. No cards and no shadows.

## Motion

1. Scroll is the only clock for form changes. The same scroll position always gives the same picture, in both directions.
2. Every grain has mass. It leaves late, travels on an arc, lands and stops. No bounce.
3. Each change has its own order and its own narrow point, so it reads as pouring and not as noise. The name pours down and the body fills from the feet. The body unravels from the head. Tweets drop onto the plate. The plate's lines bend into rings.
4. The cursor is a hand, not a light. It pushes grains and they slide back.
5. HTML text never animates in. It is there when the page is.
6. Reduced motion gets stills of the same forms, in the same places.

## Forms

| Form | Meaning |
|---|---|
| Name | who this is |
| Figure | the recovery map in Training Intelligence, coloured by the app's own formula |
| Sequence | 4,122 test tweets sorted by the model. Lane is the prediction, colour is the truth |
| Plate, first tone | a Chladni figure: sand on a vibrating plate collects where the plate stays still |
| Plate, second tone | plain rings under the contact details, spaced by the zeros of a Bessel function, as on a round plate driven from its centre |

## Checked against a generic AI-made portfolio

| Generic version | Here |
|---|---|
| Dark page, additive glowing particles | Pale sheet, opaque pigment, normal blending |
| Purple to blue gradient | Four mineral pigments, each with a fixed meaning, no gradients |
| Particles as wallpaper | Each form shows real project data |
| Inter plus a mono font for small labels | Anybody Expanded plus one text face, no mono |
| Uppercase eyebrow over every heading | Headings stand alone |
| Card grid of projects | One long flagship section, one data section, two short entries |
| Section fade-ups | Text is static, only the pigment moves |
| Skill bars and logo rows | A plain table: skill, and where I used it |
| Cream background with a serif | Cool grey-green with an expanded grotesque |

Changed after this comparison: the first sketch had a mono font for data labels and a dark hero. Both went.
