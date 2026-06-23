import "./Badge.css";

/**
 * @typedef {'xs'|'sm'|'md'|'lg'|'xl'} BadgeSize
 *
 * @typedef {'primary'|'secondary'|'success'|'danger'|'warning'|'info'|'ghost'|'solid-primary'|'solid-success'|'solid-danger'|'solid-info'|'gradient'|'gradient-gold'|'gradient-ocean'|'gradient-nature'|'gradient-fire'|'gradient-rainbow'|'gradient-silver'|'gradient-rose'|'purple'|'neutral'|'accent'} BadgeVariant
 *
 * @typedef {'live'|'ping'|'blink'} DotAnimation
 *
 * @typedef {(
 *   'border-pulse'         |
 *   'border-pulse-success' |
 *   'border-pulse-danger'  |
 *   'border-pulse-warning' |
 *   'border-pulse-info'    |
 *   'shimmer'              |
 *   'float'                |
 *   'spin-gold'            |
 *   'spin-rainbow'         |
 *   'spin-aurora'          |
 *   'spin-danger'          |
 *   'spin-dual'            |
 *   'spin-neon'            |
 *   'spin-gold-plain'      |
 *   'spin-rainbow-plain'   |
 *   'spin-aurora-plain'    |
 *   'spin-danger-plain'    |
 *   'spin-dual-plain'      |
 *   'spin-neon-plain'
 * )} BadgeAnimation
 *
 * Animation types:
 *  - `border-pulse`         — gold border breathes in/out
 *  - `border-pulse-success` — green border pulse
 *  - `border-pulse-danger`  — red border pulse
 *  - `border-pulse-warning` — amber border pulse
 *  - `border-pulse-info`    — blue border pulse
 *  - `shimmer`              — light sweep across badge surface
 *  - `float`                — subtle vertical bob loop
 *  - `spin-gold`            — gold comet orbits border (gradient fade)
 *  - `spin-rainbow`         — full spectrum spins around border
 *  - `spin-aurora`          — gold + purple arc orbiting
 *  - `spin-danger`          — red comet orbiting
 *  - `spin-dual`            — gold + purple comets on opposite sides
 *  - `spin-neon`            — cyan/green/blue arc
 *  - `spin-*-plain`         — same colors, solid (no gradient fade)
 */

/**
 * Badge component
 *
 * @param {object}           props
 *
 * @param {BadgeVariant}     [props.variant='primary']
 *   Visual style.
 *   - `primary`       — gold tinted surface
 *   - `secondary`     — dark translucent surface
 *   - `success`       — green tinted surface
 *   - `danger`        — red tinted surface
 *   - `warning`       — amber tinted surface
 *   - `info`          — purple tinted surface
 *   - `ghost`         — transparent with subtle border
 *   - `solid-primary` — solid gold fill, dark text
 *   - `solid-success` — solid green fill
 *   - `solid-danger`  — solid red fill
 *   - `solid-info`    — solid purple fill
 *   - `gradient`        — flowing aurora gradient background
 *   - `gradient-gold`   — flowing gold gradient background
 *   - `gradient-ocean`  — flowing cyan → blue gradient
 *   - `gradient-nature` — flowing green → teal gradient
 *   - `gradient-fire`   — flowing red → orange gradient
 *   - `gradient-rainbow`— full spectrum flowing gradient
 *   - `gradient-silver` — flowing silver / chrome gradient
 *   - `gradient-rose`   — flowing rose / pink gradient
 *   - `purple`        — purple tinted surface (maps to info color family)
 *   - `neutral`       — muted grey tinted surface
 *   - `accent`        — solid gold fill with dark text and glow
 *
 * @param {BadgeSize}        [props.size='md']
 *   Height scale.
 *   xs=18px · sm=22px · md=26px · lg=32px · xl=38px
 *
 * @param {boolean}          [props.pill=false]
 *   Fully rounded corners (border-radius: 999px).
 *
 * @param {boolean}          [props.dot=false]
 *   Shows a small status dot before the label.
 *   Color inherits from the variant's current text color.
 *
 * @param {DotAnimation}     [props.dotAnimation]
 *   Animation applied to the status dot. Requires `dot={true}`.
 *   - `live`  — gentle pulse (scale + opacity loop)
 *   - `ping`  — expanding ring radiates outward
 *   - `blink` — hard step blink (on/off)
 *   - `pulse` — alias for `live` (StatusBadge compatibility)
 *
 * @param {boolean}          [props.count=false]
 *   Compact circular style for numeric counts.
 *   Minimum width 20px, font-weight 700.
 *
 * @param {BadgeAnimation}   [props.animation]
 *   Visual animation applied to the badge.
 *   See BadgeAnimation typedef for all options.
 *
 * @param {React.ReactNode}  [props.icon]
 *   SVG or icon component rendered as an icon slot.
 *
 * @param {'left'|'right'}   [props.iconPosition='left']
 *   Where to place the icon relative to the label.
 *
 * @param {boolean}          [props.removable=false]
 *   Shows an × button on the right edge.
 *   Wire up `onRemove` to handle removal.
 *
 * @param {Function}         [props.onRemove]
 *   Called when the × remove button is clicked.
 *
 * @param {string}           [props.className]
 *   Additional CSS classes.
 *
 * @param {React.ReactNode}  props.children
 *   Badge label content.
 *
 * @example
 * // Status dot with live animation
 * <Badge variant="success" pill dot dotAnimation="live">
 *   Live
 * </Badge>
 *
 * @example
 * // Gold comet spinning border (gradient)
 * <Badge animation="spin-gold" pill>
 *   Best Seller
 * </Badge>
 *
 * @example
 * // Gold comet spinning border (plain/solid)
 * <Badge animation="spin-gold-plain" pill>
 *   Featured
 * </Badge>
 *
 * @example
 * // Aurora spinning border
 * <Badge animation="spin-aurora" pill size="lg">
 *   Limited Offer
 * </Badge>
 *
 * @example
 * // Removable tag
 * <Badge variant="info" pill removable onRemove={() => removeTag(id)}>
 *   React
 * </Badge>
 *
 * @example
 * // Count badge
 * <Badge variant="danger" count>
 *   {unreadCount}
 * </Badge>
 *
 * @example
 * // With icon
 * <Badge variant="success" icon={<CheckIcon />} pill>
 *   Verified
 * </Badge>
 */
export function Badge({
    variant = "primary",
    size = "md",
    pill = false,
    dot = false,
    dotAnimation,
    pulse = false,      // StatusBadge compat — alias for dotAnimation="live"
    count = false,
    animation,
    icon,
    iconPosition = "left",
    removable = false,
    onRemove,
    className = "",
    children,
    ...rest
}) {
    // `pulse` prop is a StatusBadge-compatible alias for dotAnimation="live"
    const resolvedDotAnimation = dotAnimation ?? (pulse ? "live" : undefined);

    const dotCls = [
        "badge-dot",
        resolvedDotAnimation === "live" && "badge-dot-live",
        resolvedDotAnimation === "ping" && "badge-dot-ping",
        resolvedDotAnimation === "blink" && "badge-dot-blink",
    ]
        .filter(Boolean)
        .join(" ");

    const cls = [
        "badge",
        `badge-${variant}`,
        `badge-${size}`,
        pill && "badge-pill",
        count && "badge-count",
        animation && `badge-${animation}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    const iconSlot = icon ? (
        <span className="badge-icon-slot" aria-hidden="true">{icon}</span>
    ) : null;

    return (
        <span className={cls} {...rest}>
            {dot && <span className={dotCls} aria-hidden="true" />}
            {iconPosition === "left" && iconSlot}
            {children}
            {iconPosition === "right" && iconSlot}
            {removable && (
                <button className="badge-remove" onClick={onRemove} aria-label="Remove">
                    <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <line x1="2" y1="2" x2="8" y2="8" />
                        <line x1="8" y1="2" x2="2" y2="8" />
                    </svg>
                </button>
            )}
        </span>
    );
}

/**
 * BadgeGroup — joins multiple badges into a connected segmented bar.
 *
 * @param {object}          props
 * @param {boolean}         [props.pill=false]   Fully rounded outer corners.
 * @param {number|string}   [props.gap]
 *   Space between badges in pixels (number) or any valid CSS value (string).
 *   - When omitted: segmented/connected mode (no gap, shared borders).
 *   - When set to a number: converted to `px` (e.g. `gap={6}` → `"6px"`).
 *   - When set to a string: used as-is (e.g. `gap="0.5rem"`).
 *   Note: adding a gap switches the group out of connected-bar mode —
 *   each badge keeps its own full border-radius.
 * @param {string}          [props.className]
 * @param {React.ReactNode} props.children
 *
 * @example
 * // Connected segmented bar (default, no gap)
 * <BadgeGroup pill>
 *   <Badge variant="secondary">Plan</Badge>
 *   <Badge variant="solid-primary">Pro</Badge>
 * </BadgeGroup>
 *
 * @example
 * // Spaced tag cloud
 * <BadgeGroup gap={6} pill>
 *   <Badge variant="info" removable>React</Badge>
 *   <Badge variant="info" removable>TypeScript</Badge>
 * </BadgeGroup>
 */
export function BadgeGroup({ pill = false, gap, className = "", children, ...rest }) {
    const cls = [
        "badge-group",
        pill && "badge-group-pill",
        gap != null && "badge-group--spaced",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    const gapValue = gap != null
        ? (typeof gap === "number" ? `${gap}px` : gap)
        : undefined;

    return (
        <div
            className={cls}
            style={gapValue != null ? { "--badge-group-gap": gapValue } : undefined}
            role="group"
            {...rest}
        >
            {children}
        </div>
    );
}

/**
 * BadgeStack — overlapping stacked badges with a border gap.
 *
 * @param {object}          props
 * @param {string}          [props.stackBg]
 *   CSS color value matching the page/card background behind the stack.
 *   Used as the border color between overlapping badges.
 *   Defaults to `--badge-stack-bg` (var) or `#0d0d10`.
 * @param {string}          [props.className]
 * @param {React.ReactNode} props.children
 *
 * @example
 * <BadgeStack stackBg="#111114">
 *   <Badge variant="primary" pill>Gold</Badge>
 *   <Badge variant="info"    pill>Silver</Badge>
 *   <Badge variant="success" pill>Bronze</Badge>
 * </BadgeStack>
 */
export function BadgeStack({ stackBg, className = "", children, ...rest }) {
    return (
        <div
            className={["badge-stack", className].filter(Boolean).join(" ")}
            style={stackBg ? { "--badge-stack-bg": stackBg } : undefined}
            {...rest}
        >
            {children}
        </div>
    );
}

export default Badge;