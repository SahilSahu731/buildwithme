Redesign this website in the "Premium Framed Dark" design system described below. Apply it to every page, layout, dialog and component. Rules marked MUST are not optional. Before you start, read the codebase so you reuse its framework, styling approach and components. Then redesign; don't rewrite the app logic.

## 1. Mood
Calm, premium and warm. The site should feel like a well-made physical object: depth comes from layered surfaces, a faint top light and soft shadows, never from outlines or neon. It should look unique, not like a generic template or a social-media clone. Use colour only where it carries meaning, never as decoration.

## 2. Colour tokens (dark only)
Define these as design tokens (CSS variables / theme) and use only these.

Surfaces, from darkest to lightest:
- backdrop `#090908`: the outer frame and the sidebar
- canvas `#111110`: the main content panel
- surface `#1b1a18`: cards
- surface-raised `#222120`: cards on hover, inputs, secondary buttons
- surface-hover `#292826`
- surface-active `#2d2c29`: selected states, tracks, chips

Text:
- ink `#f6f4ee`: headings and primary text
- text `#dedbd2`: body
- muted `#a6a39a`: secondary text
- faint `#85827a`: hints, and the second half of headlines

Primary button: background `#f6f4ee`, text `#141413`, hover `#ffffff`.

Brand (warm clay): solid `#c96442`, hover `#d97757`, text `#e8a084`, soft `#2b1d17`.

Five semantic hues. Each hue has one fixed meaning across the whole site.

| Hue | Solid | Soft | Text | Meaning |
|---|---|---|---|---|
| gold | `#e5a93c` | `#2a2010` | `#f2c66e` | streaks, rank, rewards |
| mint | `#5fbf8a` | `#11251a` | `#8fd9ae` | done, shipped, success |
| azure | `#5b9cf0` | `#121f33` | `#9cc3f7` | updates, info, tools |
| iris | `#9b85f2` | `#1d1832` | `#c2b4fa` | collaboration, AI, matching |
| rose | `#ec7b9a` | `#2c151d` | `#f6a8bd` | likes, cheers, design |

Danger text is `#f0866d`.

## 3. Typography
- MUST use one family everywhere: Google Sans Flex, falling back to Google Sans, then the system sans. No serif and no second display font.
- Headings are weight 500 with tight tracking: −0.05em at 48–54px, −0.03em at 20–26px.
- Body text is 15–17px with line-height 1.6–1.7.
- Two-tone headlines are the signature: write the first half in ink and the second half in faint. Examples: "Build in public, *one week at a time.*" and "Honest eyes on *what you built.*"

## 4. Layout
- App frame: the page background is backdrop. The main content sits in ONE inset rounded panel (radius 22px, about 12px margin from the window edges) coloured canvas, with a fixed sidebar on the left on the backdrop colour.
- Content width: max 1120px for wide pages, 640px for reading or feed pages. Use generous gutters.
- Every page opens with the same header block:
  1. a quiet context line (14px, muted), such as a date, a status or the section name;
  2. a two-tone h1 (48px; 34px on mobile);
  3. one sentence saying what the page is for (16.5px, muted, max 600px wide);
  4. the primary and secondary buttons.
- Section headings are 21px/500, with a 13.5px muted hint underneath and an optional "View all →" link on the right.
- Mobile: hide the sidebar and use a bottom tab bar plus a drawer. Cards stack into one column.

## 5. Cards and surfaces (the most important part)
- MUST NOT put borders, outlines or rings on cards, dialogs, popovers, buttons, chips, inputs or empty states. Hairline dividers inside a card are allowed, and so are side accents on quotes.
- A card is: radius 20–24px, background surface, shadow-card, and a top sheen.
  - shadow-card: `inset 0 1px 0 #ffffff0f, 0 1px 1px #00000066, 0 4px 10px -4px #00000059, 0 22px 44px -24px #000000bf`
  - top sheen: `background-image: linear-gradient(180deg, #ffffff08 0%, #ffffff03 38%, transparent 70%)`. Apply it globally to anything with shadow-card.
- Floating layers (dialogs, popovers, menus) use radius 20–28px, background surface-raised and shadow-float: `inset 0 1px 0 #ffffff14, 0 12px 28px -12px #000000b3, 0 40px 90px -24px #000000f2`.
- Dialog backdrops are black at 70% with backdrop blur.
- Nested blocks inside a card (stats, status lines, quotes) use canvas at 60% opacity and radius 12–16px, never a border.
- Inputs use a surface-raised fill and radius 12px. On focus they show a soft 2px brand ring at 40% opacity, not a border.
- MUST NOT add hover glow, cursor spotlights, coloured glow shadows, pulsing badges or lift/translate on hover. A hover only steps the background up one surface level. A hover may also slide an arrow 2px or scale cover art to 1.03–1.05.

## 6. Icons
- Navigation icons are monochrome, use currentColor, and switch from outline to fill when active.
- Feature icons sit in "gem" tiles. A gem tile is:
  - radius 12px and size 36–44px;
  - `background: linear-gradient(180deg, color-mix(in oklab, HUE 30%, transparent), color-mix(in oklab, HUE 9%, transparent))`;
  - `box-shadow: inset 0 1px 0 color-mix(in oklab, HUE 45%, transparent), 0 6px 14px -8px #000c`;
  - the icon is drawn in the hue's text colour.
- Use a duotone icon set (for example Phosphor Duotone) inside gems, and pick the hue by meaning.
- Topbar utility icons get fixed colours: feedback is blue (azure), help is yellow (gold), notifications are white (ink).
- Never use an ArrowUpRight icon.

## 7. Illustrations: the block language (makes it unique)
All illustrations are inline SVG built from ONE shape: the rounded block of the logo. That is a square with corner radius about 30% of its size, for example a 16px block with rx 5. MUST NOT use stock illustrations, photos, 3D or emoji art.
- Logo: five blocks arranged in a plus. The four outer blocks are cream (ink) and the centre block is brand clay. On hover the outer blocks move apart slightly and the centre rotates 45°.
- Feature art: one small scene per core concept, about 240×120 in a canvas/60 panel at the top of the card. Examples:
  - a rising staircase of blocks with a flag (progress);
  - two cards with curved arrows between them (exchange);
  - two plus-shaped clusters joined by a cream check block (collaboration).
  Colour each scene with the semantic hue of its concept, and use cream at 6–30% opacity for neutral parts.
- Empty states: an unfinished plus. Draw four dashed-outline slots and one filled block in the page's hue, with another block "flying in" at the top right.
- Generated covers: every entity (project, team, etc.) gets a deterministic cover built from a seeded PRNG of its name:
  - a grid of blocks in the entity's hue at about 14% solid, 28% faint and 10% cream;
  - one full plus motif in the right half with a cream centre;
  - drawn on the hue's soft colour, with a gradient fade to the left so text can sit beside it;
  - `preserveAspectRatio="xMidYMid slice"`, with the column count scaled to the banner width so blocks stay about 22–30px on screen.
- Sign-in / hero art: a large field of blocks radiating from a big logo plus at the centre. Opacity falls off with distance, and outer blocks take the five hues by angle sector. Blocks animate in from the centre (scale 0.6 → 1, staggered by distance). 2–3 small floating "proof" cards (gem icon + title + meta line) sit on top with backdrop blur and a slow 6px float.

## 8. Key page patterns
- **Home or dashboard:** in this order:
  1. hero (context line, two-tone headline, one sentence explaining the product, primary CTA that uses the user's most useful next action, and "How it works");
  2. a personal status card on the right (ring chart + 7-day strip);
  3. "How it works": three numbered cards with feature art, a live status line and an "Open …" link;
  4. "Up next": one card containing a list of actions, each with a gem, title, sub-line and CTA pill;
  5. "Happening now": two columns of recent activity.
  Never scatter unrelated widgets.
- **Collections such as projects:**
  - a large featured card with the cover on the right half and the details plus a primary action on the left;
  - below it, a 3-column grid of cards (2 on tablet, 1 on mobile). Each card has the cover banner, a rank pill (black/40 + blur), the entity mark overlapping the cover's bottom edge (wrapped in a 4px surface-coloured shadow, not a border), the name, a 2-line description, a category chip and a stage dot.
- **Detail pages:** cover banner (about 190px) fading into the card, a big mark overlapping it, a two-tone or large title, a "Built by" line, a stat row (4 tiles in canvas/60 showing hue-coloured numbers), then actions. Sections are separated by space, not divider lines.
- **Auth:** split screen. The form sits on the left: logo, "Welcome to <Name>." with the name in faint, a one-line value statement, social buttons, an email field and a brand-coloured submit. The block-field art panel sits on the right as an inset rounded panel. On mobile show the form only.

## 9. Buttons and chips
- Primary: radius 12px, min-height 44px, background `#f6f4ee`, dark text.
- Secondary: surface fill with shadow-card. Hover moves it up one surface level.
- The brand-coloured button is reserved for the single most important submit on a page.
- Chips are soft hue fill + hue text, rounded-full, 12px, with no border.
- Status is a 6px solid hue dot plus a label in the hue's text colour.

## 10. Motion
- Content reveal: fade + 8px rise + slight blur, 0.6–0.8s, ease `cubic-bezier(0.16,1,0.3,1)`. Stagger list children by 60ms.
- A sliding pill indicator for tabs and segmented controls.
- Always respect `prefers-reduced-motion`.

## 11. Copy
- Plain, specific and short. Every page explains itself in one sentence.
- CTAs name the outcome ("Review · earn 1 credit"), never "Click here" or "Submit".

## 12. Finish
- Keep accessibility intact: visible focus outlines, ARIA labels, contrast, and keyboard access to dialogs.
- Keep existing tests passing; update test selectors only where the visible text changed on purpose.
- When you're done, screenshot every page on desktop (1440px) and mobile (390px) and fix anything that breaks these rules: a border, a glow, a flat or dull card, a page without the header block, scattered layout, or art that isn't built from blocks.
