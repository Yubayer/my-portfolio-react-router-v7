import { forwardRef } from "react";
import "./Button.css";

/* ════════════════════════════════════════════════════════════
   SHARED TYPEDEFS — string-union types for IntelliSense dropdowns
════════════════════════════════════════════════════════════ */

/**
 * @typedef {'xs'|'sm'|'md'|'lg'|'xl'} ButtonSize
 *   Height + padding preset.
 *   xs=28px · sm=30px · md=38px · lg=46px · xl=54px
 */

/**
 * @typedef {(
 *   'primary'        |
 *   'secondary'      |
 *   'outline'        |
 *   'ghost'          |
 *   'danger'         |
 *   'success'        |
 *   'info'           |
 *   'warning'        |
 *   'solid-primary'  |
 *   'solid-danger'   |
 *   'solid-success'  |
 *   'gradient'       |
 *   'gradient-gold'  |
 *   'gradient-fire'  |
 *   'gradient-nature'|
 *   'gradient-ocean' |
 *   'gradient-rainbow'|
 *   'gradient-rose'  |
 *   'gradient-silver'|
 *   'outline-gradient-gold'    |
 *   'outline-gradient-fire'    |
 *   'outline-gradient-nature'  |
 *   'outline-gradient-ocean'   |
 *   'outline-gradient-rainbow' |
 *   'outline-gradient-rose'    |
 *   'outline-gradient-silver'  |
 *   'outline-gradient-aurora'
 * )} ButtonVariant
 *   Visual style of the button. Filled variants use solid backgrounds,
 *   gradient variants use animated multi-color backgrounds, and
 *   outline-gradient variants use a transparent body with an animated
 *   gradient border (mirrors the Badge gradient palette).
 */

/**
 * @typedef {'spinner'|'dots'|'shimmer'} LoadingType
 *   Which loading indicator is shown when `loading` is true.
 */

/**
 * @typedef {'fade-in'|'slide-up'|'pop'} EntryAnimation
 *   CSS animation played once on mount.
 */

/**
 * @typedef {(
 *   'border-pulse'         |
 *   'border-pulse-success' |
 *   'border-pulse-danger'  |
 *   'border-pulse-warning' |
 *   'border-pulse-info'    |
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
 * )} BorderAnimation
 *   Animated border effect applied around the button edge.
 *   Does NOT affect background or text color.
 */

/* ════════════════════════════════════════════════════════════
   BUTTON
════════════════════════════════════════════════════════════ */

/**
 * @typedef {object} ButtonProps
 *
 * @property {ButtonVariant}      [variant='primary']
 *   Visual style. Filled, gradient, or outline-gradient.
 *   Try: 'primary' | 'solid-primary' | 'outline' | 'ghost' |
 *        'gradient-gold' | 'gradient-fire' | 'gradient-nature' |
 *        'gradient-ocean' | 'gradient-rainbow' | 'gradient-rose' |
 *        'gradient-silver' | 'outline-gradient-gold' |
 *        'outline-gradient-fire' | 'outline-gradient-nature' |
 *        'outline-gradient-ocean' | 'outline-gradient-rainbow' |
 *        'outline-gradient-rose' | 'outline-gradient-silver' |
 *        'outline-gradient-aurora'
 *
 * @property {ButtonSize}         [size='md']
 *   Height + padding scale. 'xs' | 'sm' | 'md' | 'lg' | 'xl'
 *
 * @property {boolean}            [pill=false]
 *   Fully rounded corners (border-radius: 999px).
 *
 * @property {boolean}            [full=false]
 *   Stretches the button to 100% width of its container.
 *
 * @property {boolean}            [iconOnly=false]
 *   Square icon-only button. Width matches the size's height.
 *
 * @property {boolean}            [disabled=false]
 *   Disables clicks. Auto-true when `loading` is true.
 *
 * @property {boolean}            [loading=false]
 *   Shows the loading indicator and blocks clicks.
 *
 * @property {LoadingType}        [loadingType='spinner']
 *   Which loading indicator to show. 'spinner' | 'dots' | 'shimmer'
 *
 * @property {string}             [loadingText]
 *   Label override while loading, e.g. "Saving…".
 *
 * @property {React.ReactNode}    [leftIcon]
 *   Icon rendered before the label. Hidden while loading.
 *
 * @property {React.ReactNode}    [rightIcon]
 *   Icon rendered after the label. Hidden while loading.
 *
 * @property {number}             [badge]
 *   Notification count chip on the top-right. Caps at "99+".
 *
 * @property {BorderAnimation}    [borderAnimation]
 *   Animated border effect around the edge.
 *
 * @property {EntryAnimation}     [entryAnimation]
 *   One-shot mount animation. 'fade-in' | 'slide-up' | 'pop'
 *
 * @property {boolean}            [float=false]
 *   Stronger translateY hover lift + deeper shadow.
 *
 * @property {string}             [href]
 *   When set, renders as `<a>`. Falls back to `<button>` if disabled.
 *
 * @property {string}             [target]
 *   Link target, e.g. "_blank". Auto-adds rel="noopener noreferrer".
 *
 * @property {string}             [rel]
 *   Explicit rel attribute for the `<a>` tag.
 *
 * @property {string}             [className]
 *   Extra CSS classes merged onto the root element.
 *
 * @property {(e: React.MouseEvent) => void} [onClick]
 *   Click handler.
 *
 * @property {React.ReactNode}    [children]
 *   Button label content.
 */

/**
 * Button — fully prop-driven, accessible, animatable.
 *
 * Renders a `<button>` by default, or an `<a>` when `href` is provided.
 * Filled, gradient, and outline-gradient variants are all available — the
 * outline-gradient set mirrors Badge's gradient palette but with a
 * transparent body and an animated gradient border.
 *
 * @example
 * // Standard CTA
 * <Button variant="solid-primary" size="lg" pill>
 *   Get Started
 * </Button>
 *
 * @example
 * // Loading state with dots
 * <Button loading loadingType="dots" loadingText="Saving…">
 *   Save Changes
 * </Button>
 *
 * @example
 * // Outline-gradient (transparent body, animated gradient border)
 * <Button variant="outline-gradient-rainbow" pill leftIcon={<SparklesIcon />}>
 *   Try Pro
 * </Button>
 *
 * @example
 * // Link button opening a new tab
 * <Button href="/pricing" target="_blank" variant="outline" rightIcon={<ArrowRightIcon />}>
 *   View Pricing
 * </Button>
 *
 * @example
 * // ── KITCHEN-SINK: every prop wired up at once ──
 * <Button
 *   variant="gradient-gold"
 *   size="lg"
 *   pill
 *   full={false}
 *   iconOnly={false}
 *   disabled={false}
 *   loading={false}
 *   loadingType="dots"
 *   loadingText="Processing…"
 *   leftIcon={<SparklesIcon />}
 *   rightIcon={<ArrowRightIcon />}
 *   badge={3}
 *   borderAnimation="spin-gold"
 *   entryAnimation="pop"
 *   float
 *   href="/upgrade"
 *   target="_blank"
 *   rel="noopener noreferrer"
 *   className="my-cta"
 *   onClick={(e) => console.log('clicked', e)}
 * >
 *   Upgrade to Pro
 * </Button>
 *
 * @type {React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLElement>>}
 */
export const Button = forwardRef(
    /**
     * @param {ButtonProps & Record<string, any>} props
     * @param {React.Ref<HTMLElement>} ref
     */
    function Button(props, ref) {
        const {
            variant = "primary",
            size = "md",
            pill = false,
            full = false,
            iconOnly = false,
            disabled = false,
            loading = false,
            loadingType = "spinner",
            loadingText,
            leftIcon,
            rightIcon,
            badge,
            borderAnimation,
            entryAnimation,
            float = false,
            href,
            target,
            rel,
            className = "",
            children,
            onClick,
            ...rest
        } = props;

        const isDisabled = disabled || loading;

        const classes = [
            "btn",
            `btn-${variant}`,
            `btn-${size}`,
            pill && "btn-pill",
            full && "btn-full",
            iconOnly && "btn-icon",
            loading && "btn-loading",
            loading && variant === "primary" && "btn-pulse",
            loading && loadingType === "shimmer" && "btn-shimmer",
            borderAnimation && `btn-${borderAnimation}`,
            entryAnimation && `btn-${entryAnimation}`,
            float && "btn-float",
            className,
        ]
            .filter(Boolean)
            .join(" ");

        const content = (
            <>
                {loading && loadingType === "spinner" && (
                    <span className="btn-spinner" aria-hidden="true" />
                )}
                {loading && loadingType === "dots" && (
                    <span className="btn-dots" aria-hidden="true">
                        <span /><span /><span />
                    </span>
                )}

                {!loading && leftIcon && (
                    <span className="btn-icon-slot" aria-hidden="true">{leftIcon}</span>
                )}

                {children && (
                    <span className="btn-label">
                        {loading && loadingText ? loadingText : children}
                    </span>
                )}

                {!loading && rightIcon && (
                    <span className="btn-icon-slot" aria-hidden="true">{rightIcon}</span>
                )}

                {badge !== undefined && badge !== null && (
                    <span className="btn-badge" aria-label={`${badge} notifications`}>
                        {badge > 99 ? "99+" : badge}
                    </span>
                )}
            </>
        );

        if (href && !isDisabled) {
            return (
                <a
                    ref={ref}
                    href={href}
                    target={target}
                    rel={rel ?? (target === "_blank" ? "noopener noreferrer" : undefined)}
                    className={classes}
                    aria-busy={loading || undefined}
                    onClick={onClick}
                    {...rest}
                >
                    {content}
                </a>
            );
        }

        return (
            <button
                ref={ref}
                className={classes}
                disabled={isDisabled}
                aria-busy={loading || undefined}
                onClick={onClick}
                {...rest}
            >
                {content}
            </button>
        );
    }
);

/* ════════════════════════════════════════════════════════════
   BUTTON GROUP
════════════════════════════════════════════════════════════ */

/**
 * @typedef {'default'|'pill'|'segmented'|'spaced'|'card'} ButtonGroupVariant
 *   Container style:
 *    - `default`   — bordered segmented control with shared dividers.
 *                    Child Button variant styles are reset to look unified.
 *    - `pill`      — gold-tinted rounded pill container. Strips child
 *                    Button variant styles for a unified filter-row look.
 *                    Use `className="active"` on the highlighted child.
 *    - `segmented` — frosted dark-glass tab bar. PRESERVES each child
 *                    Button's own variant styling. Use this if you want
 *                    `<Button variant="gradient-gold" />` to stay gradient
 *                    gold inside the group.
 *    - `spaced`    — invisible container, only sets a flex gap. Each
 *                    Button keeps its full personality.
 *    - `card`      — elevated bordered card surface. Buttons keep their
 *                    own variant styling, padded container with shadow.
 */

/**
 * @typedef {'horizontal'|'vertical'} ButtonGroupDirection
 *   Layout direction. `vertical` makes buttons full-width and left-aligned.
 */

/**
 * @typedef {object} ButtonGroupProps
 *
 * @property {ButtonGroupVariant}    [variant='default']
 *   Container style. 'default' | 'pill' | 'segmented' | 'spaced' | 'card'
 *
 * @property {ButtonGroupDirection}  [direction='horizontal']
 *   Layout direction. 'horizontal' | 'vertical'
 *
 * @property {string}                [className]
 *   Extra CSS classes on the root element.
 *
 * @property {string}                [role='group']
 *   ARIA role for the container. Override to 'tablist', 'radiogroup', etc.
 *
 * @property {React.ReactNode}       children
 *   Button elements. Add `className="active"` on the highlighted child
 *   (especially for the `pill` and `default` variants).
 */

/**
 * ButtonGroup — wraps multiple `<Button>` elements into a connected control.
 *
 * Five visual styles via `variant`:
 *
 *  - `default`   — sharp-edged bordered segmented control
 *  - `pill`      — gold-tinted rounded pill (matches the All/Unread filter row)
 *  - `segmented` — frosted dark tab bar (preserves child Button variants)
 *  - `spaced`    — pure layout with a gap (preserves child Button variants)
 *  - `card`      — elevated padded card (preserves child Button variants)
 *
 * For count chips inside a Button label, wrap the number in
 * `<span className="btn-group-count">3</span>`.
 *
 * @example
 * // Simple segmented control (default variant)
 * <ButtonGroup>
 *   <Button variant="ghost" className="active">Day</Button>
 *   <Button variant="ghost">Week</Button>
 *   <Button variant="ghost">Month</Button>
 * </ButtonGroup>
 *
 * @example
 * // Pill filter row with counts (matches the screenshot)
 * <ButtonGroup variant="pill">
 *   <Button variant="ghost" size="sm" className="active">
 *     All <span className="btn-group-count">3</span>
 *   </Button>
 *   <Button variant="ghost" size="sm">
 *     Unread <span className="btn-group-count">2</span>
 *   </Button>
 *   <Button variant="ghost" size="sm">
 *     Read <span className="btn-group-count">1</span>
 *   </Button>
 *   <Button variant="ghost" size="sm">
 *     Replied <span className="btn-group-count">1</span>
 *   </Button>
 * </ButtonGroup>
 *
 * @example
 * // Segmented tab bar that PRESERVES Button variants
 * <ButtonGroup variant="segmented">
 *   <Button variant="gradient-gold" size="sm">Pro</Button>
 *   <Button variant="outline-gradient-ocean" size="sm">Team</Button>
 *   <Button variant="outline" size="sm">Free</Button>
 * </ButtonGroup>
 *
 * @example
 * // Spaced — each Button keeps its full variant + shape
 * <ButtonGroup variant="spaced">
 *   <Button variant="solid-primary" leftIcon={<DownloadIcon />}>Download</Button>
 *   <Button variant="outline-gradient-rainbow" pill>Share</Button>
 *   <Button variant="ghost">Cancel</Button>
 * </ButtonGroup>
 *
 * @example
 * // Card — elevated toolbar surface
 * <ButtonGroup variant="card">
 *   <Button variant="ghost" iconOnly><BoldIcon /></Button>
 *   <Button variant="ghost" iconOnly><ItalicIcon /></Button>
 *   <Button variant="ghost" iconOnly><UnderlineIcon /></Button>
 * </ButtonGroup>
 *
 * @example
 * // Vertical action list
 * <ButtonGroup variant="default" direction="vertical">
 *   <Button variant="ghost" leftIcon={<EditIcon />}>Edit</Button>
 *   <Button variant="ghost" leftIcon={<CopyIcon />}>Duplicate</Button>
 *   <Button variant="ghost" leftIcon={<TrashIcon />}>Delete</Button>
 * </ButtonGroup>
 *
 * @example
 * // ── KITCHEN-SINK: every prop wired up at once ──
 * <ButtonGroup
 *   variant="pill"
 *   direction="horizontal"
 *   role="tablist"
 *   className="my-filter-bar"
 * >
 *   <Button variant="ghost" size="sm" className="active">
 *     All <span className="btn-group-count">3</span>
 *   </Button>
 *   <Button variant="ghost" size="sm">
 *     Unread <span className="btn-group-count">2</span>
 *   </Button>
 *   <Button variant="ghost" size="sm">
 *     Read <span className="btn-group-count">1</span>
 *   </Button>
 * </ButtonGroup>
 *
 * @param {ButtonGroupProps & Record<string, any>} props
 */
export function ButtonGroup(props) {
    const {
        variant = "default",
        direction = "horizontal",
        className = "",
        role = "group",
        children,
        ...rest
    } = props;

    const classes = [
        "btn-group",
        `btn-group--${variant}`,
        direction === "vertical" && "btn-group-vertical",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={classes} role={role} {...rest}>
            {children}
        </div>
    );
}

export default Button;