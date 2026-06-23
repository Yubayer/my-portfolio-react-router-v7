import "./Typography.css";

/* ════════════════════════════════════════════════════════════
   TYPOGRAPHY  —  Heading · Text · RichText
   Premium dark-gold design system component.
   Token.css custom properties are consumed automatically.
════════════════════════════════════════════════════════════ */

/* ────────────────────────────────────────────────────────────
   CONSTANTS
──────────────────────────────────────────────────────────── */

/** @type {Record<string, number>} */
const SIZE_MAP = {
    "2xs": 10,
    xs: 11,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    "2xl": 24,
    "3xl": 30,
    "4xl": 36,
    "5xl": 48,
    "6xl": 60,
    "7xl": 72,
};

/** @type {Record<string, number>} */
const WEIGHT_MAP = {
    thin: 100,
    extralight: 200,
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
    black: 900,
};

/**
 * Per-level style defaults for `<Heading>`.
 * These are overridden when the consumer passes `size` / `weight` / etc.
 * @type {Record<number, object>}
 */
const HEADING_DEFAULTS = {
    1: { size: "5xl", weight: 700, lineHeight: 1.1, letterSpacing: -0.5 },
    2: { size: "4xl", weight: 700, lineHeight: 1.15, letterSpacing: -0.4 },
    3: { size: "3xl", weight: 600, lineHeight: 1.2, letterSpacing: -0.3 },
    4: { size: "2xl", weight: 600, lineHeight: 1.3, letterSpacing: -0.2 },
    5: { size: "xl", weight: 600, lineHeight: 1.4, letterSpacing: 0 },
    6: { size: "lg", weight: 600, lineHeight: 1.5, letterSpacing: 0 },
};

/**
 * Default style values for each `<Text>` variant.
 * @type {Record<string, object>}
 */
const TEXT_VARIANTS = {
    body: { size: "md", weight: 400, lineHeight: 1.5 },
    caption: { size: "xs", weight: 400, lineHeight: 1.4 },
    overline: { size: "xs", weight: 600, letterSpacing: 1.2, uppercase: true },
    label: { size: "sm", weight: 500, lineHeight: 1.4 },
};

/* ────────────────────────────────────────────────────────────
   HELPERS
──────────────────────────────────────────────────────────── */

/**
 * Convert a number to a `px` string; pass CSS strings through unchanged.
 * @param {number|string|null|undefined} v
 * @returns {string|undefined}
 */
function toCss(v) {
    if (v == null) return undefined;
    if (typeof v === "number") return `${v}px`;
    return v;
}

/**
 * Resolve the `size` prop.
 * - Named preset → pixel value  (`"sm"` → `"12px"`)
 * - Raw number   → px string    (`16` → `"16px"`)
 * - Raw string   → unchanged    (`"1.2rem"` → `"1.2rem"`)
 * @param {string|number|null|undefined} size
 * @returns {string|undefined}
 */
function resolveSize(size) {
    if (size == null) return undefined;
    if (typeof size === "string" && SIZE_MAP[size] != null) {
        return `${SIZE_MAP[size]}px`;
    }
    return toCss(size);
}

/**
 * Resolve the `weight` prop.
 * - Named preset → numeric value (`"bold"` → `700`)
 * - Number       → unchanged    (`600` → `600`)
 * @param {string|number|null|undefined} weight
 * @returns {number|string|undefined}
 */
function resolveWeight(weight) {
    if (weight == null) return undefined;
    if (typeof weight === "string" && WEIGHT_MAP[weight] != null) {
        return WEIGHT_MAP[weight];
    }
    return weight;
}

/**
 * Build the complete inline `style` object from all typography +
 * spacing + layout props. The consumer's `style` prop is merged on
 * top by each component so it always wins.
 * @param {object} props
 * @returns {React.CSSProperties}
 */
function buildStyle(props) {
    const {
        size, weight, color, align, italic, underline, strike,
        uppercase, lowercase, capitalize,
        lineHeight, letterSpacing, wordSpacing, font,
        m, mt, mr, mb, ml, mx, my,
        p, pt, pr, pb, pl, px, py,
        maxWidth, minWidth, width, wrap,
    } = props;

    /** @type {React.CSSProperties} */
    const style = {};

    if (size != null) style.fontSize = resolveSize(size);
    if (weight != null) style.fontWeight = resolveWeight(weight);
    if (color != null) style.color = color;
    if (align != null) style.textAlign = align;
    if (italic) style.fontStyle = "italic";
    if (font != null) style.fontFamily = font;
    if (lineHeight != null) style.lineHeight = lineHeight;
    if (letterSpacing != null) style.letterSpacing = toCss(letterSpacing);
    if (wordSpacing != null) style.wordSpacing = toCss(wordSpacing);

    const deco = [];
    if (underline) deco.push("underline");
    if (strike) deco.push("line-through");
    if (deco.length) style.textDecoration = deco.join(" ");

    if (uppercase) style.textTransform = "uppercase";
    else if (lowercase) style.textTransform = "lowercase";
    else if (capitalize) style.textTransform = "capitalize";

    /* ── Spacing ── */
    if (m != null) style.margin = toCss(m);
    if (mx != null) { style.marginLeft = toCss(mx); style.marginRight = toCss(mx); }
    if (my != null) { style.marginTop = toCss(my); style.marginBottom = toCss(my); }
    if (mt != null) style.marginTop = toCss(mt);
    if (mr != null) style.marginRight = toCss(mr);
    if (mb != null) style.marginBottom = toCss(mb);
    if (ml != null) style.marginLeft = toCss(ml);

    if (p != null) style.padding = toCss(p);
    if (px != null) { style.paddingLeft = toCss(px); style.paddingRight = toCss(px); }
    if (py != null) { style.paddingTop = toCss(py); style.paddingBottom = toCss(py); }
    if (pt != null) style.paddingTop = toCss(pt);
    if (pr != null) style.paddingRight = toCss(pr);
    if (pb != null) style.paddingBottom = toCss(pb);
    if (pl != null) style.paddingLeft = toCss(pl);

    /* ── Layout ── */
    if (maxWidth != null) style.maxWidth = toCss(maxWidth);
    if (minWidth != null) style.minWidth = toCss(minWidth);
    if (width != null) style.width = toCss(width);
    if (wrap != null) style.whiteSpace = wrap;

    return style;
}

/**
 * Remove all typography / style / component-specific props so
 * only valid HTML attributes are spread onto the DOM element.
 * @param {object} props
 * @returns {object}
 */
function extractDomProps(props) {
    const {
        size, weight, color, align, italic, underline, strike,
        uppercase, lowercase, capitalize,
        lineHeight, letterSpacing, wordSpacing, font,
        m, mt, mr, mb, ml, mx, my,
        p, pt, pr, pb, pl, px, py,
        maxWidth, minWidth, width, wrap,
        truncate, lineClamp, breakWord,
        as, level, variant, inline,
        html, sanitize,
        /* Heading slot props */
        left, right, iconSize, iconAlign, iconShape, iconAsChip,
        children, className, style,
        ...dom
    } = props;
    return dom;
}

/* ════════════════════════════════════════════════════════════
   TYPEDEF — shared by all three components
════════════════════════════════════════════════════════════ */

/**
 * @typedef {'2xs'|'xs'|'sm'|'md'|'lg'|'xl'|'2xl'|'3xl'|'4xl'|'5xl'|'6xl'|'7xl'} SizePreset
 * Preset name → pixel size:
 *   2xs=10  xs=11  sm=12  md=14  lg=16  xl=18
 *   2xl=24  3xl=30  4xl=36  5xl=48  6xl=60  7xl=72
 *
 * @typedef {'thin'|'extralight'|'light'|'normal'|'medium'|'semibold'|'bold'|'extrabold'|'black'} WeightPreset
 * Preset name → numeric weight:
 *   thin=100  extralight=200  light=300  normal=400  medium=500
 *   semibold=600  bold=700  extrabold=800  black=900
 *
 * @typedef {'left'|'center'|'right'|'justify'} TextAlign
 *
 * @typedef {'normal'|'nowrap'|'pre'|'pre-wrap'|'pre-line'} WhiteSpaceValue
 */

/* ════════════════════════════════════════════════════════════
   HEADING
════════════════════════════════════════════════════════════ */

/**
 * ## Heading
 *
 * Semantic heading element (`h1`–`h6`) with full style control.
 * Renders with the display font (`--font-display`) and sensible
 * per-level defaults that you can freely override.
 *
 * ---
 *
 * ### Core props
 *
 * @param {object}  props
 *
 * @param {1|2|3|4|5|6} [props.level=2]
 *   HTML tag **and** default size/weight/line-height.
 *   Override the visual size independently with `size`.
 *   ```jsx
 *   <Heading level={1}>Hero title</Heading>
 *   <Heading level={3}>Section heading</Heading>
 *   ```
 *
 * @param {React.ElementType} [props.as]
 *   Override the rendered HTML tag while keeping all styles.
 *   ```jsx
 *   <Heading level={2} as="div">Styled div, semantically neutral</Heading>
 *   ```
 *
 * @param {React.ReactNode} props.children
 *   Content rendered inside the heading.
 *   ```jsx
 *   <Heading level={2}>Welcome back</Heading>
 *   ```
 *
 * ---
 *
 * ### Typography props
 *
 * @param {SizePreset|number|string} [props.size]
 *   Font size — named preset, raw number (px), or any CSS value.
 *   ```jsx
 *   <Heading level={2} size="3xl" />      // preset  → 30px
 *   <Heading level={2} size={20} />       // number  → 20px
 *   <Heading level={2} size="1.5rem" />   // raw CSS
 *   <Heading level={2} size="clamp(20px, 4vw, 48px)" />
 *   ```
 *
 * @param {WeightPreset|number} [props.weight]
 *   Font weight — named preset or numeric value (100–900).
 *   ```jsx
 *   <Heading level={2} weight="semibold" />   // → 600
 *   <Heading level={2} weight={800} />         // numeric
 *   ```
 *
 * @param {string} [props.color]
 *   Text colour — any CSS colour value or design-token variable.
 *   ```jsx
 *   <Heading level={1} color="var(--gold)" />
 *   <Heading level={1} color="#d4a843" />
 *   <Heading level={1} color="rgba(212,168,67,0.8)" />
 *   ```
 *
 * @param {TextAlign} [props.align]
 *   Text alignment.
 *   ```jsx
 *   <Heading level={2} align="center" />
 *   <Heading level={2} align="right" />
 *   ```
 *
 * @param {boolean} [props.italic]
 *   Render in italic.
 *   ```jsx
 *   <Heading level={3} italic>Italic heading</Heading>
 *   ```
 *
 * @param {boolean} [props.underline]
 *   Add underline text decoration.
 *   ```jsx
 *   <Heading level={3} underline>Underlined</Heading>
 *   ```
 *
 * @param {boolean} [props.strike]
 *   Add line-through text decoration.
 *   ```jsx
 *   <Heading level={3} strike>Struck through</Heading>
 *   ```
 *
 * @param {boolean} [props.uppercase]
 *   Force uppercase transform.
 *   ```jsx
 *   <Heading level={5} uppercase>ALL CAPS LABEL</Heading>
 *   ```
 *
 * @param {boolean} [props.lowercase]
 *   Force lowercase transform.
 *   ```jsx
 *   <Heading level={5} lowercase>all lowercase</Heading>
 *   ```
 *
 * @param {boolean} [props.capitalize]
 *   Capitalize the first letter of each word.
 *   ```jsx
 *   <Heading level={4} capitalize>title case heading</Heading>
 *   ```
 *
 * @param {number|string} [props.lineHeight]
 *   Line height — unitless number (recommended) or CSS value.
 *   ```jsx
 *   <Heading level={2} lineHeight={1.1} />
 *   <Heading level={2} lineHeight="1.4em" />
 *   ```
 *
 * @param {number|string} [props.letterSpacing]
 *   Letter spacing — number (converted to px) or CSS value.
 *   ```jsx
 *   <Heading level={1} letterSpacing={-1} />    // tight
 *   <Heading level={5} letterSpacing={0.5} />   // loose
 *   ```
 *
 * @param {number|string} [props.wordSpacing]
 *   Word spacing — number (px) or CSS value.
 *   ```jsx
 *   <Heading level={3} wordSpacing={4} />
 *   ```
 *
 * @param {string} [props.font]
 *   Override the font-family entirely.
 *   ```jsx
 *   <Heading level={2} font="Georgia, serif" />
 *   <Heading level={2} font="var(--font-mono)" />
 *   ```
 *
 * ---
 *
 * ### Overflow / layout props
 *
 * @param {boolean} [props.truncate]
 *   Single-line ellipsis overflow. Adds `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`.
 *   ```jsx
 *   <Heading level={3} truncate maxWidth={320}>Very long heading that will be cut</Heading>
 *   ```
 *
 * @param {number} [props.lineClamp]
 *   Multi-line ellipsis — clamps to N lines.
 *   ```jsx
 *   <Heading level={3} lineClamp={2}>Two-line max heading with ellipsis at the end</Heading>
 *   ```
 *
 * @param {boolean} [props.breakWord]
 *   Allow long words / URLs to break onto the next line.
 *   ```jsx
 *   <Heading level={4} breakWord>superlongwordthatwontfit</Heading>
 *   ```
 *
 * @param {number|string} [props.maxWidth]
 *   Max width constraint — number (px) or any CSS value.
 *   ```jsx
 *   <Heading level={2} maxWidth={600} />
 *   <Heading level={2} maxWidth="80ch" />
 *   ```
 *
 * @param {number|string} [props.minWidth]
 *   Min width constraint.
 *   ```jsx
 *   <Heading level={4} minWidth={200} />
 *   ```
 *
 * @param {number|string} [props.width]
 *   Explicit width.
 *   ```jsx
 *   <Heading level={3} width="100%" />
 *   ```
 *
 * @param {WhiteSpaceValue} [props.wrap]
 *   White-space behaviour.
 *   ```jsx
 *   <Heading level={3} wrap="nowrap" />
 *   <Heading level={3} wrap="pre-wrap" />
 *   ```
 *
 * ---
 *
 * ### Slot props — left / right connectors
 *
 * Pass any React node (icon, button, badge, avatar, tag…) to sit beside the
 * heading text. The heading root becomes a flex row automatically.
 *
 * @param {React.ReactNode} [props.left]
 *   Node rendered **before** the heading text (leading slot).
 *   ```jsx
 *   // Icon on the left
 *   <Heading level={3} left={<StarIcon />}>Favourites</Heading>
 *
 *   // Badge on the left
 *   <Heading level={4} left={<Badge color="success">New</Badge>}>
 *     Dashboard
 *   </Heading>
 *
 *   // Custom avatar
 *   <Heading level={3} left={<Avatar src={user.photo} size={32} />}>
 *     {user.name}
 *   </Heading>
 *   ```
 *
 * @param {React.ReactNode} [props.right]
 *   Node rendered **after** the heading text (trailing slot).
 *   ```jsx
 *   // Action button on the right
 *   <Heading level={3} right={<Button size="sm">Edit</Button>}>
 *     Profile
 *   </Heading>
 *
 *   // Status badge on the right
 *   <Heading level={4} right={<Badge color="warning">Beta</Badge>}>
 *     API Keys
 *   </Heading>
 *
 *   // Both sides at once
 *   <Heading
 *     level={2}
 *     left={<RocketIcon />}
 *     right={<Button size="sm" variant="ghost">View all</Button>}
 *   >
 *     Projects
 *   </Heading>
 *   ```
 *
 * @param {number|string} [props.iconSize]
 *   Width **and** height applied to the direct child of the left / right
 *   slot wrapper. Use when the slot contains a raw SVG or icon component
 *   that respects `width` / `height` on its wrapper.
 *   Number → px. Any CSS value also accepted.
 *   ```jsx
 *   // Small icon
 *   <Heading level={4} left={<StarIcon />} iconSize={16}>Title</Heading>
 *
 *   // Large icon
 *   <Heading level={2} left={<LogoIcon />} iconSize={40}>Brand</Heading>
 *
 *   // CSS value
 *   <Heading level={3} left={<Icon />} iconSize="1.5em">Section</Heading>
 *   ```
 *
 * @param {'middle'|'center'|'bottom'} [props.iconAlign='middle']
 *   Vertical alignment of the left / right slot relative to the heading text.
 *   - `'middle'`  → `align-items: center`  — slot is centred on the text cap-height  *(default)*
 *   - `'center'`  → `align-items: center`  — same as middle (alias)
 *   - `'bottom'`  → `align-items: flex-end` — slot sits at the text baseline
 *   ```jsx
 *   // Icon centred on text (default)
 *   <Heading level={3} left={<Icon />} iconAlign="middle">Title</Heading>
 *
 *   // Icon pinned to bottom / baseline
 *   <Heading level={2} left={<Icon />} iconAlign="bottom">Title</Heading>
 *   ```
 *
 * @param {'squircle'|'square'|'pill'|'circle'|'diamond'|'none'} [props.iconShape='squircle']
 *   Shape of the chip rendered when `left` or `right` is a **plain string**.
 *   Has no effect when the slot receives a React element.
 *   - `'squircle'` — rounded square, matches the modal-header icon style *(default)*
 *   - `'square'`   — tighter radius, sharper corners
 *   - `'pill'`     — fully rounded, horizontal padding added automatically
 *   - `'circle'`   — perfect circle (50% radius)
 *   - `'diamond'`  — rotated 45 ° square; content counter-rotated
 *   - `'none'`     — bare glyph, no background / border
 *   ```jsx
 *   <Heading level={3} left="⚡" iconShape="squircle">Speed</Heading>
 *   <Heading level={3} left="01" iconShape="square">Step one</Heading>
 *   <Heading level={4} left="FAQ" iconShape="pill">Help</Heading>
 *   <Heading level={3} left="★"  iconShape="circle">Stars</Heading>
 *   <Heading level={4} left="◆"  iconShape="diamond">Feature</Heading>
 *   <Heading level={5} left="→"  iconShape="none">Next</Heading>
 *   ```
 *
 * @param {boolean} [props.iconAsChip=false]
 *   Controls whether a **plain string** passed to `left` or `right` is
 *   rendered as a styled chip badge.
 *   - `false` *(default)* — the string renders as bare inline text,
 *     inheriting the heading's colour and font. Good for symbols or arrows.
 *   - `true` — the string is wrapped in a gold chip badge (background,
 *     border, mono font). Good for labels like `"FAQ"`, `"01"`, `"⚡"`.
 *
 *   Has **no effect** when the slot receives a React element — components
 *   always render through the generic slot wrapper regardless.
 *   ```jsx
 *   // Bare arrow — reads as heading text, no chip
 *   <Heading level={3} left="→">Continue</Heading>
 *
 *   // Step number shown as a chip badge
 *   <Heading level={3} left="01" iconAsChip iconShape="square">Step one</Heading>
 *
 *   // FAQ label as pill chip
 *   <Heading level={4} left="FAQ" iconAsChip iconShape="pill">Help center</Heading>
 *
 *   // React element — iconAsChip is ignored
 *   <Heading level={3} left={<StarIcon />}>Favourites</Heading>
 *   ```
 *
 * ---
 *
 * ### Spacing props  (number → px, or any CSS string)
 *
 * @param {number|string} [props.m]   All-sides margin.           `<Heading level={2} m={24} />`
 * @param {number|string} [props.mt]  Margin-top.                 `<Heading level={2} mt={8} />`
 * @param {number|string} [props.mr]  Margin-right.               `<Heading level={2} mr={16} />`
 * @param {number|string} [props.mb]  Margin-bottom.              `<Heading level={2} mb={32} />`
 * @param {number|string} [props.ml]  Margin-left.                `<Heading level={2} ml="auto" />`
 * @param {number|string} [props.mx]  Horizontal margin (L + R).  `<Heading level={2} mx={20} />`
 * @param {number|string} [props.my]  Vertical margin (T + B).    `<Heading level={2} my={12} />`
 * @param {number|string} [props.p]   All-sides padding.          `<Heading level={2} p={16} />`
 * @param {number|string} [props.pt]  Padding-top.                `<Heading level={2} pt={8} />`
 * @param {number|string} [props.pr]  Padding-right.              `<Heading level={2} pr={16} />`
 * @param {number|string} [props.pb]  Padding-bottom.             `<Heading level={2} pb={8} />`
 * @param {number|string} [props.pl]  Padding-left.               `<Heading level={2} pl={16} />`
 * @param {number|string} [props.px]  Horizontal padding (L + R). `<Heading level={2} px={24} />`
 * @param {number|string} [props.py]  Vertical padding (T + B).   `<Heading level={2} py={12} />`
 *
 * ---
 *
 * ### Pass-through props
 *
 * @param {string}               [props.className]  Extra CSS classes appended to the root element.
 * @param {React.CSSProperties}  [props.style]      Inline style overrides — merged after all computed styles (highest priority).
 *
 * Any other prop (`id`, `onClick`, `data-*`, `aria-*`, etc.) is spread onto the root DOM element.
 *
 * ---
 *
 * ### Full example
 *
 * ```jsx
 * // Basic
 * <Heading level={1}>Hero title</Heading>
 *
 * // Gold accent, centered, custom spacing
 * <Heading
 *   level={2}
 *   color="var(--gold)"
 *   align="center"
 *   mb={24}
 *   letterSpacing={-0.5}
 * >
 *   Section Title
 * </Heading>
 *
 * // Override size independently of semantic level
 * <Heading level={1} size="3xl" weight="semibold">
 *   Smaller but still h1
 * </Heading>
 *
 * // Truncated with max width
 * <Heading level={3} truncate maxWidth={400}>
 *   This heading will be cut off with an ellipsis
 * </Heading>
 *
 * // Multi-line clamp
 * <Heading level={3} lineClamp={2}>
 *   First line of a very long heading that spans multiple lines
 *   and gets clamped at two
 * </Heading>
 *
 * // Gradient text via className utility
 * <Heading level={1} className="typo-gradient-gold">
 *   Gold gradient
 * </Heading>
 *
 * // Italic + uppercase display label
 * <Heading level={5} size="xs" uppercase italic letterSpacing={2} color="var(--text-muted)">
 *   Category Label
 * </Heading>
 *
 * // Render as div (no semantic heading)
 * <Heading level={3} as="div" mb={16}>
 *   Visually a heading, semantically neutral
 * </Heading>
 *
 * // Icon on the left, default middle alignment
 * <Heading level={3} left={<StarIcon />} iconSize={20}>
 *   Favourites
 * </Heading>
 *
 * // Badge on the right
 * <Heading level={4} right={<Badge color="warning">Beta</Badge>}>
 *   API Keys
 * </Heading>
 *
 * // Both slots, icon pinned to bottom
 * <Heading
 *   level={2}
 *   left={<RocketIcon />}
 *   right={<Button size="sm">View all</Button>}
 *   iconSize={28}
 *   iconAlign="bottom"
 *   mb={24}
 * >
 *   Projects
 * </Heading>
 *
 * // String icon — shape variants
 * <Heading level={3} left="⚡" iconShape="squircle">Speed</Heading>
 * <Heading level={3} left="01" iconShape="square">Step one</Heading>
 * <Heading level={4} left="FAQ" iconShape="pill">Help center</Heading>
 * <Heading level={3} left="★"  iconShape="circle">Top rated</Heading>
 * <Heading level={4} left="◆"  iconShape="diamond">Feature</Heading>
 * <Heading level={5} left="→"  iconShape="none">Continue</Heading>
 * ```
 */
export function Heading(props) {
    const {
        level = 2,
        as,
        children,
        className = "",
        style: styleOverride,
        truncate,
        lineClamp,
        breakWord,
        /* slot props */
        left,
        right,
        iconSize,
        iconAlign = "middle",
        iconShape = "squircle",
        iconAsChip = false,
    } = props;

    const Tag = as || `h${Math.min(Math.max(level, 1), 6)}`;
    const defaults = HEADING_DEFAULTS[level] ?? HEADING_DEFAULTS[2];

    const merged = { ...defaults, ...props };
    const computedStyle = { ...buildStyle(merged), ...(styleOverride || {}) };
    if (lineClamp) computedStyle["--line-clamp"] = lineClamp;

    /* When slots are present the root becomes a flex row */
    const hasSlot = left != null || right != null;
    if (hasSlot) {
        computedStyle.display = "flex";
        computedStyle.alignItems = iconAlign === "bottom" ? "flex-end" : "center";
        computedStyle.gap = "0.4em";
    }

    const classes = [
        "typo",
        "typo--heading",
        `typo--h${level}`,
        truncate && "typo--truncate",
        lineClamp && "typo--clamp",
        breakWord && "typo--break",
        className,
    ].filter(Boolean).join(" ");

    const domProps = extractDomProps(props);

    /* Resolved icon size — number → px string, else raw CSS value.
       When iconSize is not supplied for a plain-string chip, we derive
       a sensible default from the heading level so the chip always
       looks proportional to the text beside it.                        */
    const resolvedIconSize = iconSize != null ? toCss(iconSize) : undefined;

    /* Per-level auto chip size (px) — roughly 0.85× the heading font-size */
    const LEVEL_CHIP_SIZE = { 1: 40, 2: 32, 3: 28, 4: 24, 5: 20, 6: 18 };

    /**
     * Render one slot (left or right).
     *
     * Decision tree:
     *   React element            → generic slot wrapper (always)
     *   plain string + iconAsChip → styled glyph chip (.typo-heading-icon-text)
     *   plain string only         → bare inline text, no chip chrome
     */
    function renderSlot(node, side) {
        /* ── React element ── */
        if (typeof node !== "string") {
            const slotStyle = resolvedIconSize
                ? { width: resolvedIconSize, height: resolvedIconSize, flexShrink: 0, display: "flex", alignItems: "inherit" }
                : { flexShrink: 0, display: "flex", alignItems: "inherit" };
            return (
                <span
                    className={`typo-heading-slot typo-heading-slot--${side}`}
                    style={slotStyle}
                    aria-hidden="true"
                >
                    {node}
                </span>
            );
        }

        /* ── Plain string + iconAsChip → chip badge ── */
        if (iconAsChip) {
            const chipSz = resolvedIconSize ?? `${LEVEL_CHIP_SIZE[level] ?? 28}px`;
            return (
                <span
                    className={`typo-heading-icon-text typo-heading-icon-text--${side}`}
                    data-shape={iconShape}
                    style={{ "--chip-sz": chipSz }}
                    aria-hidden="true"
                >
                    {node}
                </span>
            );
        }

        /* ── Plain string only → bare text, no chip ── */
        return (
            <span
                className={`typo-heading-slot typo-heading-slot--${side}`}
                aria-hidden="true"
            >
                {node}
            </span>
        );
    }

    return (
        <Tag className={classes} style={computedStyle} {...domProps}>
            {left != null && renderSlot(left, "left")}
            {(truncate || lineClamp)
                ? <span className="typo-heading-text" style={{ flex: 1, minWidth: 0, overflow: "inherit", textOverflow: "inherit", whiteSpace: "inherit", display: lineClamp ? "-webkit-box" : undefined, WebkitLineClamp: lineClamp || undefined, WebkitBoxOrient: lineClamp ? "vertical" : undefined }}>{children}</span>
                : children
            }
            {right != null && renderSlot(right, "right")}
        </Tag>
    );
}

/* ════════════════════════════════════════════════════════════
   TEXT
════════════════════════════════════════════════════════════ */

/**
 * ## Text
 *
 * Paragraph / inline text element with four semantic variants and
 * the full set of style props. Renders as `<p>` by default; pass
 * `inline` to render as `<span>`.
 *
 * ---
 *
 * ### Core props
 *
 * @param {object} props
 *
 * @param {'body'|'caption'|'overline'|'label'} [props.variant='body']
 *   Semantic variant — sets sensible size, weight and letter-spacing defaults.
 *   ```jsx
 *   <Text variant="body">Standard paragraph copy.</Text>
 *   <Text variant="caption">Small supporting note.</Text>
 *   <Text variant="overline">CATEGORY LABEL</Text>
 *   <Text variant="label">Form field label</Text>
 *   ```
 *
 * @param {boolean} [props.inline=false]
 *   Render as `<span>` instead of `<p>` for inline usage.
 *   ```jsx
 *   <Text inline>I am a span</Text>
 *   <p>
 *     Regular text with <Text inline color="var(--gold)">a gold highlight</Text> inline.
 *   </p>
 *   ```
 *
 * @param {React.ElementType} [props.as]
 *   Completely override the rendered HTML tag.
 *   ```jsx
 *   <Text as="li">List item styled as body text</Text>
 *   <Text as="label" variant="label" htmlFor="email">Email</Text>
 *   ```
 *
 * @param {React.ReactNode} props.children
 *   Text content or any React nodes.
 *   ```jsx
 *   <Text>Simple string content</Text>
 *   <Text>Text with <strong>bold</strong> inside</Text>
 *   ```
 *
 * ---
 *
 * ### Typography props
 *
 * @param {SizePreset|number|string} [props.size]
 *   Font size — preset, raw number (px), or any CSS value.
 *   ```jsx
 *   <Text size="sm" />            // preset  → 12px
 *   <Text size={13} />            // number  → 13px
 *   <Text size="0.9rem" />        // raw CSS
 *   ```
 *
 * @param {WeightPreset|number} [props.weight]
 *   Font weight.
 *   ```jsx
 *   <Text weight="medium" />   // → 500
 *   <Text weight={600} />       // numeric
 *   ```
 *
 * @param {string} [props.color]
 *   Text colour — token variable, hex, rgb, etc.
 *   ```jsx
 *   <Text color="var(--text-muted)" />
 *   <Text color="rgba(255,255,255,0.5)" />
 *   <Text color="#f0cc5e" />
 *   ```
 *
 * @param {TextAlign} [props.align]
 *   Text alignment.
 *   ```jsx
 *   <Text align="center" />
 *   <Text align="right" />
 *   ```
 *
 * @param {boolean} [props.italic]
 *   Italic style.
 *   ```jsx
 *   <Text italic>Side note in italics</Text>
 *   ```
 *
 * @param {boolean} [props.underline]
 *   Underline decoration.
 *   ```jsx
 *   <Text underline>Underlined text</Text>
 *   ```
 *
 * @param {boolean} [props.strike]
 *   Line-through decoration.
 *   ```jsx
 *   <Text strike>Removed item</Text>
 *   ```
 *
 * @param {boolean} [props.uppercase]
 *   Uppercase transform.
 *   ```jsx
 *   <Text variant="overline" uppercase>Section</Text>
 *   ```
 *
 * @param {boolean} [props.lowercase]
 *   Lowercase transform.
 *   ```jsx
 *   <Text lowercase>FORCE TO lowercase</Text>
 *   ```
 *
 * @param {boolean} [props.capitalize]
 *   Capitalize first letter of each word.
 *   ```jsx
 *   <Text capitalize>title case text</Text>
 *   ```
 *
 * @param {number|string} [props.lineHeight]
 *   Line height — unitless (recommended) or CSS value.
 *   ```jsx
 *   <Text lineHeight={1.6} />
 *   <Text lineHeight="1.8em" />
 *   ```
 *
 * @param {number|string} [props.letterSpacing]
 *   Letter spacing — number (px) or CSS value.
 *   ```jsx
 *   <Text variant="overline" letterSpacing={1.5} />
 *   <Text letterSpacing="-0.02em" />
 *   ```
 *
 * @param {number|string} [props.wordSpacing]
 *   Word spacing — number (px) or CSS value.
 *   ```jsx
 *   <Text wordSpacing={4} />
 *   ```
 *
 * @param {string} [props.font]
 *   Override font-family entirely.
 *   ```jsx
 *   <Text font="var(--font-mono)">monospace text</Text>
 *   <Text font="Georgia, serif">serif body</Text>
 *   ```
 *
 * ---
 *
 * ### Overflow / layout props
 *
 * @param {boolean} [props.truncate]
 *   Single-line ellipsis.
 *   ```jsx
 *   <Text truncate maxWidth={200}>Long label that gets cut off</Text>
 *   ```
 *
 * @param {number} [props.lineClamp]
 *   Multi-line ellipsis at N lines.
 *   ```jsx
 *   <Text lineClamp={3}>
 *     Long body copy clamped to exactly three lines before an ellipsis appears.
 *   </Text>
 *   ```
 *
 * @param {boolean} [props.breakWord]
 *   Break long words / URLs onto the next line.
 *   ```jsx
 *   <Text breakWord>https://very-long-url-that-overflows.example.com/path</Text>
 *   ```
 *
 * @param {number|string} [props.maxWidth]
 *   Max width — number (px) or CSS value.
 *   ```jsx
 *   <Text maxWidth={480} />
 *   <Text maxWidth="60ch" />
 *   ```
 *
 * @param {number|string} [props.minWidth]
 *   Min width.
 *   ```jsx
 *   <Text minWidth={120} />
 *   ```
 *
 * @param {number|string} [props.width]
 *   Explicit width.
 *   ```jsx
 *   <Text width="100%" />
 *   ```
 *
 * @param {WhiteSpaceValue} [props.wrap]
 *   White-space behaviour.
 *   ```jsx
 *   <Text wrap="nowrap" />
 *   <Text wrap="pre-wrap" />
 *   ```
 *
 * ---
 *
 * ### Spacing props  (number → px, or any CSS string)
 *
 * @param {number|string} [props.m]   All-sides margin.           `<Text m={16} />`
 * @param {number|string} [props.mt]  Margin-top.                 `<Text mt={8} />`
 * @param {number|string} [props.mr]  Margin-right.               `<Text mr={12} />`
 * @param {number|string} [props.mb]  Margin-bottom.              `<Text mb={24} />`
 * @param {number|string} [props.ml]  Margin-left.                `<Text ml="auto" />`
 * @param {number|string} [props.mx]  Horizontal margin (L + R).  `<Text mx={20} />`
 * @param {number|string} [props.my]  Vertical margin (T + B).    `<Text my={8} />`
 * @param {number|string} [props.p]   All-sides padding.          `<Text p={12} />`
 * @param {number|string} [props.pt]  Padding-top.                `<Text pt={6} />`
 * @param {number|string} [props.pr]  Padding-right.              `<Text pr={12} />`
 * @param {number|string} [props.pb]  Padding-bottom.             `<Text pb={6} />`
 * @param {number|string} [props.pl]  Padding-left.               `<Text pl={12} />`
 * @param {number|string} [props.px]  Horizontal padding (L + R). `<Text px={16} />`
 * @param {number|string} [props.py]  Vertical padding (T + B).   `<Text py={8} />`
 *
 * ---
 *
 * ### Pass-through props
 *
 * @param {string}               [props.className]  Extra CSS classes appended to root.
 * @param {React.CSSProperties}  [props.style]      Inline overrides — highest priority.
 *
 * Any other prop (`id`, `onClick`, `data-*`, `aria-*`, etc.) spreads onto the root element.
 *
 * ---
 *
 * ### Full example
 *
 * ```jsx
 * // Default body paragraph
 * <Text>Standard body copy with comfortable line-height.</Text>
 *
 * // Muted caption
 * <Text variant="caption" color="var(--text-muted)" mt={4}>
 *   Updated 3 minutes ago
 * </Text>
 *
 * // Overline label above a heading
 * <Text variant="overline" mb={8}>Portfolio</Text>
 * <Heading level={2}>Recent Work</Heading>
 *
 * // Form label
 * <Text as="label" variant="label" htmlFor="email" mb={6}>
 *   Email address
 * </Text>
 *
 * // Inline gold highlight
 * <Text>
 *   Earn up to{" "}
 *   <Text inline weight="semibold" color="var(--gold)">2× rewards</Text>
 *   {" "}this month.
 * </Text>
 *
 * // Clamped preview text
 * <Text variant="body" lineClamp={3} color="var(--text-secondary)">
 *   Long article excerpt that gets clamped after three lines with an ellipsis…
 * </Text>
 *
 * // Truncated single line
 * <Text truncate maxWidth={240} variant="label">
 *   user@very-long-email-domain.example.com
 * </Text>
 *
 * // All text-transform options
 * <Text uppercase letterSpacing={1.2} size="xs" color="var(--text-muted)">uppercase label</Text>
 * <Text lowercase>LOWERCASE OUTPUT</Text>
 * <Text capitalize>capitalize each word</Text>
 *
 * // Monospace
 * <Text font="var(--font-mono)" size="sm" color="var(--gold-light)">
 *   const answer = 42;
 * </Text>
 * ```
 */
export function Text(props) {
    const {
        variant = "body",
        inline = false,
        as,
        children,
        className = "",
        style: styleOverride,
        truncate,
        lineClamp,
        breakWord,
    } = props;

    const Tag = as || (inline ? "span" : "p");
    const defaults = TEXT_VARIANTS[variant] ?? TEXT_VARIANTS.body;

    const merged = { ...defaults, ...props };
    const computedStyle = { ...buildStyle(merged), ...(styleOverride || {}) };
    if (lineClamp) computedStyle["--line-clamp"] = lineClamp;

    const classes = [
        "typo",
        "typo--text",
        `typo--text-${variant}`,
        truncate && "typo--truncate",
        lineClamp && "typo--clamp",
        breakWord && "typo--break",
        className,
    ].filter(Boolean).join(" ");

    const domProps = extractDomProps(props);

    return (
        <Tag className={classes} style={computedStyle} {...domProps}>
            {children}
        </Tag>
    );
}

/* ════════════════════════════════════════════════════════════
   RICHTEXT
════════════════════════════════════════════════════════════ */

/**
 * ## RichText
 *
 * Renders an **HTML string** (e.g. from a CMS or WYSIWYG editor) with
 * design-system typography applied to all inner elements via
 * `Typography.css` (`h1`–`h6`, `p`, `ul`, `ol`, `blockquote`,
 * `code`, `pre`, `a`, `table`, `strong`, `em`, `mark`, `small`, etc.).
 *
 * All wrapper-level style props (`color`, `size`, `spacing`, …) cascade
 * into the inner HTML through CSS inheritance.
 *
 * > **Security:** the `html` string is rendered as-is by default.
 * > Pass a `sanitize` function (e.g. `DOMPurify.sanitize`) when the
 * > source is untrusted / user-generated.
 *
 * ---
 *
 * ### Core props
 *
 * @param {object} props
 *
 * @param {string} [props.html='']
 *   HTML string to render. Typically from a rich-text editor or CMS field.
 *   ```jsx
 *   <RichText html="<p>Hello <strong>world</strong></p>" />
 *   <RichText html={article.bodyHtml} />
 *   ```
 *
 * @param {(html: string) => string} [props.sanitize]
 *   Optional sanitizer run **before** rendering. Use to strip XSS vectors
 *   from untrusted content. The function receives the raw string and must
 *   return a safe string.
 *   ```jsx
 *   import DOMPurify from "dompurify";
 *
 *   <RichText html={userContent} sanitize={DOMPurify.sanitize} />
 *
 *   // Custom allow-list
 *   <RichText
 *     html={userContent}
 *     sanitize={(dirty) =>
 *       DOMPurify.sanitize(dirty, { ALLOWED_TAGS: ["p", "b", "i", "a"] })
 *     }
 *   />
 *   ```
 *
 * @param {React.ElementType} [props.as='div']
 *   Wrapper element. Defaults to `div`; change to `article` or `section`
 *   for semantic purposes.
 *   ```jsx
 *   <RichText as="article" html={post.body} />
 *   <RichText as="section" html={faq.answer} />
 *   ```
 *
 * ---
 *
 * ### Typography props
 *
 * Applied to the **wrapper** and inherited by inner elements.
 *
 * @param {SizePreset|number|string} [props.size='md']
 *   Base font size for the block — inner elements scale relative to this.
 *   ```jsx
 *   <RichText html={html} size="lg" />       // larger base → 16px
 *   <RichText html={html} size="sm" />       // smaller base → 12px
 *   <RichText html={html} size={15} />       // exact px
 *   ```
 *
 * @param {WeightPreset|number} [props.weight]
 *   Base font weight.
 *   ```jsx
 *   <RichText html={html} weight="light" />
 *   ```
 *
 * @param {string} [props.color]
 *   Base text colour — overrides the CSS default for `p` and inline text.
 *   ```jsx
 *   <RichText html={html} color="var(--text-secondary)" />
 *   <RichText html={html} color="rgba(255,255,255,0.7)" />
 *   ```
 *
 * @param {TextAlign} [props.align]
 *   Text alignment for the whole block.
 *   ```jsx
 *   <RichText html={html} align="justify" />
 *   ```
 *
 * @param {boolean} [props.italic]
 *   Make the entire block italic.
 *   ```jsx
 *   <RichText html={html} italic />
 *   ```
 *
 * @param {boolean} [props.underline]
 *   Underline decoration on the block.
 *   ```jsx
 *   <RichText html={html} underline />
 *   ```
 *
 * @param {boolean} [props.strike]
 *   Line-through on the entire block.
 *   ```jsx
 *   <RichText html={html} strike />
 *   ```
 *
 * @param {boolean} [props.uppercase]  Force uppercase transform. `<RichText html={html} uppercase />`
 * @param {boolean} [props.lowercase]  Force lowercase transform. `<RichText html={html} lowercase />`
 * @param {boolean} [props.capitalize] Capitalize each word.      `<RichText html={html} capitalize />`
 *
 * @param {number|string} [props.lineHeight=1.6]
 *   Line height for the block.
 *   ```jsx
 *   <RichText html={html} lineHeight={1.8} />   // relaxed reading
 *   <RichText html={html} lineHeight={1.4} />   // compact
 *   ```
 *
 * @param {number|string} [props.letterSpacing]
 *   Letter spacing — number (px) or CSS value.
 *   ```jsx
 *   <RichText html={html} letterSpacing={0.3} />
 *   ```
 *
 * @param {number|string} [props.wordSpacing]
 *   Word spacing.
 *   ```jsx
 *   <RichText html={html} wordSpacing={2} />
 *   ```
 *
 * @param {string} [props.font]
 *   Override font-family for the whole block.
 *   ```jsx
 *   <RichText html={html} font="Georgia, serif" />
 *   ```
 *
 * ---
 *
 * ### Overflow / layout props
 *
 * @param {boolean} [props.truncate]
 *   Single-line ellipsis on the wrapper.
 *   ```jsx
 *   <RichText html={html} truncate maxWidth={300} />
 *   ```
 *
 * @param {number} [props.lineClamp]
 *   Clamp the rendered block to N lines.
 *   ```jsx
 *   <RichText html={preview} lineClamp={4} />
 *   ```
 *
 * @param {boolean} [props.breakWord]
 *   Allow long words / URLs inside the HTML to break.
 *   ```jsx
 *   <RichText html={html} breakWord />
 *   ```
 *
 * @param {number|string} [props.maxWidth]   `<RichText html={html} maxWidth={720} />`
 * @param {number|string} [props.minWidth]   `<RichText html={html} minWidth={200} />`
 * @param {number|string} [props.width]      `<RichText html={html} width="100%" />`
 * @param {WhiteSpaceValue} [props.wrap]     `<RichText html={html} wrap="pre-wrap" />`
 *
 * ---
 *
 * ### Spacing props  (number → px, or any CSS string)
 *
 * @param {number|string} [props.m]   All-sides margin.           `<RichText html={html} m={24} />`
 * @param {number|string} [props.mt]  Margin-top.                 `<RichText html={html} mt={16} />`
 * @param {number|string} [props.mr]  Margin-right.               `<RichText html={html} mr={0} />`
 * @param {number|string} [props.mb]  Margin-bottom.              `<RichText html={html} mb={32} />`
 * @param {number|string} [props.ml]  Margin-left.                `<RichText html={html} ml={0} />`
 * @param {number|string} [props.mx]  Horizontal margin (L + R).  `<RichText html={html} mx="auto" />`
 * @param {number|string} [props.my]  Vertical margin (T + B).    `<RichText html={html} my={20} />`
 * @param {number|string} [props.p]   All-sides padding.          `<RichText html={html} p={16} />`
 * @param {number|string} [props.pt]  Padding-top.                `<RichText html={html} pt={8} />`
 * @param {number|string} [props.pr]  Padding-right.              `<RichText html={html} pr={20} />`
 * @param {number|string} [props.pb]  Padding-bottom.             `<RichText html={html} pb={8} />`
 * @param {number|string} [props.pl]  Padding-left.               `<RichText html={html} pl={20} />`
 * @param {number|string} [props.px]  Horizontal padding (L + R). `<RichText html={html} px={24} />`
 * @param {number|string} [props.py]  Vertical padding (T + B).   `<RichText html={html} py={12} />`
 *
 * ---
 *
 * ### Pass-through props
 *
 * @param {string}               [props.className]  Extra CSS classes appended to the wrapper.
 * @param {React.CSSProperties}  [props.style]      Inline style overrides — highest priority.
 *
 * Any other prop (`id`, `data-*`, `aria-*`, etc.) is spread onto the wrapper element.
 *
 * ---
 *
 * ### Full example
 *
 * ```jsx
 * // CMS article body
 * <RichText
 *   html={article.bodyHtml}
 *   color="var(--text-secondary)"
 *   lineHeight={1.75}
 *   maxWidth={720}
 *   mx="auto"
 * />
 *
 * // FAQ answer (compact)
 * <RichText
 *   html={faq.answer}
 *   size="sm"
 *   lineHeight={1.6}
 *   color="var(--text-muted)"
 * />
 *
 * // Sanitized user-generated content
 * import DOMPurify from "dompurify";
 * <RichText
 *   html={comment.html}
 *   sanitize={DOMPurify.sanitize}
 *   size="md"
 *   lineHeight={1.6}
 * />
 *
 * // Preview with line clamp
 * <RichText
 *   html={post.excerpt}
 *   lineClamp={3}
 *   color="var(--text-muted)"
 *   size="sm"
 *   mb={12}
 * />
 *
 * // Semantic article wrapper
 * <RichText
 *   as="article"
 *   html={content}
 *   lineHeight={1.8}
 *   maxWidth="65ch"
 *   mx="auto"
 *   py={40}
 * />
 * ```
 */
export function RichText(props) {
    const {
        html = "",
        sanitize,
        as = "div",
        className = "",
        style: styleOverride,
        truncate,
        lineClamp,
        breakWord,
    } = props;

    const Tag = as;
    const merged = { size: "md", lineHeight: 1.6, ...props };
    const computedStyle = { ...buildStyle(merged), ...(styleOverride || {}) };
    if (lineClamp) computedStyle["--line-clamp"] = lineClamp;

    const classes = [
        "typo",
        "typo--richtext",
        truncate && "typo--truncate",
        lineClamp && "typo--clamp",
        breakWord && "typo--break",
        className,
    ].filter(Boolean).join(" ");

    const domProps = extractDomProps(props);
    const safeHtml = sanitize ? sanitize(html) : html;

    return (
        <Tag
            className={classes}
            style={computedStyle}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
            {...domProps}
        />
    );
}

export default { Heading, Text, RichText };