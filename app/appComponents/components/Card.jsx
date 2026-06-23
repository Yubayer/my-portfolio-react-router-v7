/**
 * @file Card.jsx
 * @description Highly composable card container + CardGroup layout manager.
 *
 * Exports:
 *   - Card        — single card component
 *   - CardGroup   — grid / masonry / divided layout wrapper
 *
 * ─── QUICK REFERENCE ────────────────────────────────────────────────────────
 *
 * HEADER SLOTS (left → right):
 *   leftAction  │ title + subtitle  │ headerMeta  │ badge  │ actions  │ [collapse chevron]
 *
 * FOOTER SLOTS (left → right):
 *   footerMeta  │ [children / footer prop]  │ footerActions
 *
 * OVERLAY ZONES:
 *   hoverActions   — top-right corner, fades in on card hover
 *   imageActions   — centered on image, fades in on image hover
 *   floatBadge     — centered above card top edge (e.g. "Popular")
 *   mediaOverlay   — gradient + title/subtitle over cover image
 *
 * ─── USAGE EXAMPLES ─────────────────────────────────────────────────────────
 *
 * // Image 1 style — inbox message row
 * <Card
 *   leftAction={<><span className="online-dot" /><Avatar initials="DY" /></>}
 *   title="Dev Yubayer"
 *   subtitle="Test dev.yubayer@gmail.com"
 *   badge="New"
 *   badgeVariant="gold"
 *   headerMeta={<span>May 18, 2026</span>}
 *   hoverActions={<><IconBtn icon="mail" /><IconBtn icon="eye" /><IconBtn icon="trash" /></>}
 *   hoverable
 * />
 *
 * // Image 2 style — pricing card with float badge
 * <Card
 *   floatBadge={<span className="popular-pill">★ Popular</span>}
 *   title="Professional"
 *   subtitle="Most popular choice"
 *   footer={<Button fullWidth>Get Started</Button>}
 * >
 *   <PriceDisplay amount="$799" unit="/project" />
 *   <FeatureList features={[...]} />
 * </Card>
 *
 * // Image 3 style — project card with image actions + overlay eyebrow
 * <Card
 *   image="/project.jpg"
 *   imageAspect="4-3"
 *   imageActions={<><PillBtn>Edit</PillBtn><PillBtn>Live</PillBtn></>}
 *   mediaOverlay
 *   overlayEyebrow={<><Tag>FULLSTACK</Tag><span>● Public</span></>}
 *   title="ArticMaze Portfolio CMS"
 *   subtitle="A full-stack personal portfolio..."
 *   footerMeta={<span>May 18, 2026</span>}
 *   footerActions={<><IconBtn icon="external-link" /><IconBtn icon="edit" /><IconBtn icon="trash" /></>}
 * />
 *
 * // Image 4 style — skill row with progress in header
 * <Card
 *   collapsible
 *   leftAction={<DragHandle />}
 *   title="Shopify Liquid"
 *   headerMeta={
 *     <>
 *       <ProgressBar value={95} />
 *       <span>95%</span>
 *     </>
 *   }
 *   badge="Visible"
 *   badgeVariant="gold"
 *   actions={<><IconBtn icon="star" /><IconBtn icon="eye" /><IconBtn icon="edit" /><IconBtn icon="trash" /></>}
 * >
 *   <p>Deep expertise in Liquid templating...</p>
 * </Card>
 *
 * // Polymorphic root
 * <Card as="article" title="Post" />
 * <Card as="a" href="/projects/x" title="Project X" interactive />
 *
 * // Status accent bar
 * <Card status="success" title="Deployed" subtitle="All systems nominal" />
 *
 * // Loading skeleton
 * <Card loading />
 * <Card loading image headerMeta />   {/* hints to show relevant skeleton blocks *\/}
 *
 * // Collapsible
 * <Card collapsible defaultOpen={false} title="Settings">...</Card>
 *
 * // Disabled
 * <Card disabled title="Unavailable" />
 *
 * // Stat card
 * <Card glow>
 *   <div className="card__stat-value">48</div>
 *   <div className="card__stat-label">Total Projects</div>
 *   <div className="card__stat-change card__stat-change--up">↑ 12 this month</div>
 * </Card>
 *
 * ─── CARD GROUP EXAMPLES ────────────────────────────────────────────────────
 *
 * <CardGroup cols={3} gap={16}>...</CardGroup>
 * <CardGroup cols={{ sm: 1, md: 2, lg: 3 }} gap="md">...</CardGroup>
 * <CardGroup cols={3} autoHeight>...</CardGroup>
 * <CardGroup masonry cols={3} gap={12}>...</CardGroup>
 * <CardGroup divided>...</CardGroup>
 * <CardGroup divided row>...</CardGroup>
 * <CardGroup selectionMode="single" onSelectionChange={setSelected}>
 *   <Card id="a" title="Plan A" interactive />
 * </CardGroup>
 */

import { useState, useCallback, useContext, createContext } from 'react';
import './Card.css';

/* ─────────────────────────────────────────────────────────────
   SELECTION CONTEXT  (CardGroup → Card)
───────────────────────────────────────────────────────────── */
const SelectionContext = createContext(null);

/* ─────────────────────────────────────────────────────────────
   GAP PRESETS
───────────────────────────────────────────────────────────── */
const GAP_PRESETS = { xs: 6, sm: 10, md: 16, lg: 24, xl: 36 };

const resolveGap = (gap) => {
    if (gap == null) return null;
    if (typeof gap === 'string' && gap in GAP_PRESETS) return GAP_PRESETS[gap];
    if (typeof gap === 'number') return gap;
    return null;
};

/* ─────────────────────────────────────────────────────────────
   CARD GROUP
───────────────────────────────────────────────────────────── */

/**
 * CardGroup — layout wrapper for Card components.
 *
 * @param {React.ReactNode}      props.children
 *
 * @param {number|{sm?:number,md?:number,lg?:number}} [props.cols=1]
 *   Columns per row. Fixed number or responsive object { sm, md, lg }.
 *
 * @param {number|string|[number|string, number|string]} [props.gap='md']
 *   Card gap. px number, preset string (xs/sm/md/lg/xl), or [rowGap, colGap] array.
 *
 * @param {boolean} [props.equalHeight=true]
 *   All cards stretch to same height (CSS grid stretch). Default behavior.
 *
 * @param {boolean} [props.autoHeight=false]
 *   Each card shrinks to its own content height (align-items: start).
 *
 * @param {boolean} [props.masonry=false]
 *   CSS column-based masonry layout.
 *
 * @param {boolean} [props.divided=false]
 *   Cards share borders with no gap — list / accordion style.
 *
 * @param {boolean} [props.row=false]
 *   With divided: cards join horizontally instead of vertically.
 *
 * @param {'single'|'multi'} [props.selectionMode]
 *   Group-managed card selection. Cards need an `id` prop.
 *
 * @param {string|string[]} [props.selectedIds]
 *   Controlled selection. String for single, string[] for multi.
 *
 * @param {Function} [props.onSelectionChange]
 *   Called with new selectedIds on change.
 *
 * @param {string}  [props.className]
 * @param {object}  [props.style]
 */
export function CardGroup({
    children,
    cols = 1,
    gap = 'md',
    equalHeight = true,
    autoHeight = false,
    masonry = false,
    divided = false,
    row = false,
    selectionMode,
    selectedIds,
    onSelectionChange,
    className = '',
    style = {},
    ...rest
}) {
    /* ── uncontrolled selection state ── */
    const [internalSelected, setInternalSelected] = useState(
        selectionMode === 'multi' ? [] : null
    );

    const isControlled = selectedIds !== undefined;
    const currentSelected = isControlled ? selectedIds : internalSelected;

    const handleCardSelect = useCallback((id) => {
        if (!selectionMode) return;
        let next;
        if (selectionMode === 'single') {
            next = currentSelected === id ? null : id;
        } else {
            const arr = Array.isArray(currentSelected) ? currentSelected : [];
            next = arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
        }
        if (!isControlled) setInternalSelected(next);
        onSelectionChange?.(next);
    }, [selectionMode, currentSelected, isControlled, onSelectionChange]);

    const isSelected = useCallback((id) => {
        if (!selectionMode || !id) return false;
        if (selectionMode === 'single') return currentSelected === id;
        return Array.isArray(currentSelected) && currentSelected.includes(id);
    }, [selectionMode, currentSelected]);

    /* ── cols resolution ── */
    const isResponsiveCols = typeof cols === 'object' && cols !== null && !Array.isArray(cols);
    const fixedCols = isResponsiveCols ? (cols.lg ?? cols.md ?? cols.sm ?? 1) : cols;

    /* ── gap resolution ── */
    const gapArr = Array.isArray(gap) ? gap : [gap, gap];
    const rowGapPx = resolveGap(gapArr[0]);
    const colGapPx = resolveGap(gapArr[1]);
    const isPresetGap = !Array.isArray(gap) && typeof gap === 'string' && gap in GAP_PRESETS;

    /* ── class list ── */
    const classes = [
        'card-group',
        autoHeight ? 'card-group--auto-height' : '',
        masonry ? 'card-group--masonry' : '',
        divided ? 'card-group--divided' : '',
        divided && row ? 'card-group--row' : '',
        isPresetGap ? `card-group--gap-${gap}` : '',
        className,
    ].filter(Boolean).join(' ');

    /* ── CSS custom properties ── */
    const cssVars = {
        '--cg-cols': fixedCols,
        ...(rowGapPx != null ? { '--cg-row-gap': `${rowGapPx}px` } : {}),
        ...(colGapPx != null ? { '--cg-col-gap': `${colGapPx}px` } : {}),
        /* responsive cols as CSS vars (read by @media rules) */
        ...(isResponsiveCols && cols.sm != null ? { '--cg-cols-sm': cols.sm } : {}),
        ...(isResponsiveCols && cols.md != null ? { '--cg-cols-md': cols.md } : {}),
        ...(isResponsiveCols && cols.lg != null ? { '--cg-cols-lg': cols.lg } : {}),
        ...style,
    };

    /* ── responsive data attrs (signal CSS which vars to read) ── */
    const responsiveAttrs = isResponsiveCols ? {
        ...(cols.sm != null ? { 'data-cols-sm': true } : {}),
        ...(cols.md != null ? { 'data-cols-md': true } : {}),
        ...(cols.lg != null ? { 'data-cols-lg': true } : {}),
    } : {};

    return (
        <SelectionContext.Provider value={{ selectionMode, isSelected, handleCardSelect }}>
            <div className={classes} style={cssVars} {...responsiveAttrs} {...rest}>
                {children}
            </div>
        </SelectionContext.Provider>
    );
}

/* ─────────────────────────────────────────────────────────────
   CARD
───────────────────────────────────────────────────────────── */

/**
 * Card — flexible, composable content container.
 *
 * ── Polymorphic ──────────────────────────────────────────────
 * @param {string|React.ElementType} [props.as='div']
 *   Root element type. Defaults to 'a' when href is provided.
 * @param {string}          [props.href]
 *   Shorthand — makes root an <a> and passes href.
 *
 * ── Header slots (left → right) ─────────────────────────────
 * @param {React.ReactNode} [props.leftAction]
 *   Far-left slot. Drag handle, avatar, icon, checkbox, index number, etc.
 *   Does NOT propagate clicks to collapsible toggle.
 *
 * @param {string}          [props.title]
 *   Header title text.
 * @param {string}          [props.subtitle]
 *   Header subtitle text (below title).
 *
 * @param {React.ReactNode} [props.headerMeta]
 *   Middle slot between title-group and actions.
 *   Ideal for: timestamp, progress bar + %, read indicator, custom pill.
 *   e.g. headerMeta={<><ProgressBar value={95} /><span>95%</span></>}
 *
 * @param {string}          [props.badge]
 *   Shorthand badge text rendered before actions.
 * @param {'success'|'danger'|'warning'|'info'|'purple'|'gold'} [props.badgeVariant='gold']
 *
 * @param {React.ReactNode} [props.actions]
 *   Far-right slot. Icon buttons, menus, toggles, collapse chevron, etc.
 *
 * ── Body ─────────────────────────────────────────────────────
 * @param {'default'|'flush'|'compact'} [props.bodyPadding='default']
 * @param {React.ReactNode} [props.children]
 *
 * ── Footer slots ─────────────────────────────────────────────
 * @param {React.ReactNode} [props.footer]
 *   Full custom footer — replaces structured footer. Use for arbitrary content.
 *
 * @param {React.ReactNode} [props.footerMeta]
 *   Left side of structured footer: date, tags, meta text.
 *
 * @param {React.ReactNode} [props.footerActions]
 *   Right side of structured footer: icon buttons, links.
 *
 * ── Cover image ──────────────────────────────────────────────
 * @param {string}          [props.image]            Cover image src.
 * @param {'16-9'|'4-3'|'1-1'|'3-2'|'21-9'} [props.imageAspect='16-9']
 * @param {string}          [props.imageAlt='']      Accessible alt text.
 *
 * @param {boolean}         [props.mediaOverlay=false]
 *   Gradient overlay on image. Renders title/subtitle (and overlayEyebrow) on top.
 *
 * @param {React.ReactNode} [props.overlayEyebrow]
 *   Row of content above the title inside the media overlay.
 *   e.g. overlayEyebrow={<><Tag>SHOPIFY</Tag><span>● Public</span></>}
 *
 * @param {React.ReactNode} [props.imageActions]
 *   Buttons/pills centered on image, revealed on image hover.
 *   e.g. imageActions={<><PillBtn>Edit</PillBtn><PillBtn>Live ↗</PillBtn></>}
 *
 * ── Reveal-on-hover overlays ─────────────────────────────────
 * @param {React.ReactNode} [props.hoverActions]
 *   Icon buttons anchored top-right, fade in when card is hovered.
 *   e.g. hoverActions={<><IconBtn icon="mail" /><IconBtn icon="trash" /></>}
 *
 * ── Float badge (outside card) ───────────────────────────────
 * @param {React.ReactNode} [props.floatBadge]
 *   Node rendered centered above the card's top edge (overflow: visible).
 *   e.g. floatBadge={<span className="popular-pill">★ Popular</span>}
 *
 * ── Visual states ────────────────────────────────────────────
 * @param {boolean}         [props.interactive=false]   Gold hover + translate.
 * @param {boolean}         [props.hoverable=false]     Subtle hover lift.
 * @param {boolean}         [props.selected=false]      Gold selection ring.
 * @param {boolean}         [props.glow=false]          Ambient gold shadow.
 * @param {boolean}         [props.disabled=false]      Dimmed, non-interactive.
 *
 * ── Status accent bar ────────────────────────────────────────
 * @param {'success'|'danger'|'warning'|'info'|'purple'|'gold'} [props.status]
 *   3px colored bar on the left edge.
 *
 * ── Loading skeleton ─────────────────────────────────────────
 * @param {boolean}         [props.loading=false]
 *   Show animated skeleton. Pass other props as hints:
 *   image → show image skeleton; headerMeta → show meta skeleton.
 *
 * ── Collapsible ──────────────────────────────────────────────
 * @param {boolean}         [props.collapsible=false]
 * @param {boolean}         [props.defaultOpen=true]     Uncontrolled initial state.
 * @param {boolean}         [props.open]                 Controlled open state.
 * @param {Function}        [props.onOpenChange]         Called with next boolean.
 *
 * ── Selection (CardGroup) ────────────────────────────────────
 * @param {string}          [props.id]   Required for CardGroup selection.
 *
 * ── Events ───────────────────────────────────────────────────
 * @param {Function}        [props.onClick]
 *
 * @param {string}          [props.className]
 * @param {object}          [props.style]
 */
export function Card({
    /* polymorphic */
    as,
    href,

    /* header */
    leftAction,
    title,
    subtitle,
    headerMeta,
    badge,
    badgeVariant = 'gold',
    actions,

    /* body */
    bodyPadding = 'default',
    children,

    /* footer */
    footer,
    footerMeta,
    footerActions,

    /* image */
    image,
    imageAspect = '16-9',
    imageAlt = '',
    mediaOverlay = false,
    overlayEyebrow,
    imageActions,

    /* reveal overlays */
    hoverActions,
    overlay,      /* full-card center overlay — renders as direct .card child */

    /* float badge */
    floatBadge,

    /* visual */
    interactive = false,
    hoverable = false,
    selected = false,
    glow = false,
    disabled = false,
    muted = false,      /* visually dim but still interactive */

    /* status */
    status,

    /* loading */
    loading = false,

    /* collapsible */
    collapsible = false,
    defaultOpen = true,
    open: controlledOpen,
    onOpenChange,

    /* selection */
    id,

    /* events */
    onClick,

    className = '',
    style,
    ...rest
}) {
    /* ── collapsible state ── */
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const isOpenControlled = controlledOpen !== undefined;
    const isOpen = isOpenControlled ? controlledOpen : internalOpen;

    const toggleOpen = useCallback(() => {
        const next = !isOpen;
        if (!isOpenControlled) setInternalOpen(next);
        onOpenChange?.(next);
    }, [isOpen, isOpenControlled, onOpenChange]);

    /* ── selection context ── */
    const selCtx = useContext(SelectionContext);
    const groupSelected = selCtx ? selCtx.isSelected(id) : false;
    const isSelected = selected || groupSelected;

    /* ── root element ── */
    const Root = as ?? (href ? 'a' : 'div');
    const isInteractive = interactive || !!onClick || (selCtx?.selectionMode && !!id);

    /* ── click handler ── */
    const handleClick = useCallback((e) => {
        if (disabled) return;
        if (selCtx?.selectionMode && id) selCtx.handleCardSelect(id);
        onClick?.(e);
    }, [disabled, selCtx, id, onClick]);

    /* ── keyboard handler ── */
    const handleKeyDown = isInteractive
        ? (e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(e); }
        : undefined;

    /* ── class list ── */
    const classes = [
        'card',
        isInteractive ? 'card--interactive' : '',
        hoverable && !isInteractive ? 'card--hoverable' : '',
        isSelected ? 'card--selected' : '',
        glow ? 'card--glow' : '',
        disabled ? 'card--disabled' : '',
        muted ? 'card--muted' : '',
        loading ? 'card--loading' : '',
        collapsible ? 'card--collapsible' : '',
        collapsible && isOpen ? 'card--open' : '',
        status ? 'card--status' : '',
        status ? `card--status-${status}` : '',
        floatBadge ? 'card--has-float-badge' : '',
        className,
    ].filter(Boolean).join(' ');

    /* ── body class ── */
    const bodyClass = {
        default: 'card__body',
        flush: 'card__body card__body--flush',
        compact: 'card__body card__body--compact',
    }[bodyPadding] ?? 'card__body';

    /* ── derived booleans ── */
    const hasFooter = footer || footerMeta || footerActions;
    const hasHeader = leftAction || title || subtitle || headerMeta || badge || actions || collapsible;

    /* ────────────────────────────────────────────────────────
       LOADING SKELETON
    ──────────────────────────────────────────────────────── */
    if (loading) {
        return (
            <Root className={classes} style={style} {...rest}>
                {floatBadge && <div className="card__float-badge-wrap">{floatBadge}</div>}

                {image && <div className="card__skeleton card__skeleton--image" />}

                <div className="card__head">
                    {leftAction && (
                        <div className="card__left-action">
                            <div className="card__skeleton card__skeleton--avatar" />
                        </div>
                    )}
                    <div className="card__title-group">
                        <div className="card__skeleton card__skeleton--title" />
                        <div className="card__skeleton card__skeleton--sub" />
                    </div>
                    {headerMeta && (
                        <div className="card__head-meta">
                            <div className="card__skeleton card__skeleton--meta" />
                        </div>
                    )}
                    <div className="card__actions">
                        <div className="card__skeleton card__skeleton--badge" />
                    </div>
                </div>

                <div className="card__body">
                    <div className="card__skeleton card__skeleton--line" />
                    <div className="card__skeleton card__skeleton--line" />
                    <div className="card__skeleton card__skeleton--line-sm" />
                </div>

                {hasFooter && (
                    <div className="card__foot">
                        <div className="card__foot-meta">
                            <div className="card__skeleton card__skeleton--meta" />
                        </div>
                        <div className="card__foot-actions">
                            <div className="card__skeleton card__skeleton--badge" />
                        </div>
                    </div>
                )}
            </Root>
        );
    }

    /* ────────────────────────────────────────────────────────
       HEADER
    ──────────────────────────────────────────────────────── */
    const headerEl = hasHeader && (
        <div
            className="card__head"
            onClick={collapsible ? toggleOpen : undefined}
            role={collapsible ? 'button' : undefined}
            aria-expanded={collapsible ? isOpen : undefined}
            tabIndex={collapsible && !isInteractive ? 0 : undefined}
            onKeyDown={
                collapsible && !isInteractive
                    ? (e) => { if (e.key === 'Enter' || e.key === ' ') toggleOpen(); }
                    : undefined
            }
        >
            {/* left slot — stopPropagation so collapsible doesn't fire */}
            {leftAction && (
                <div
                    className="card__left-action"
                    onClick={(e) => e.stopPropagation()}
                >
                    {leftAction}
                </div>
            )}

            {/* title group */}
            {(title || subtitle) && (
                <div className="card__title-group">
                    {title && <p className="card__title">{title}</p>}
                    {subtitle && <p className="card__subtitle">{subtitle}</p>}
                </div>
            )}

            {/* middle meta slot — timestamp, progress, etc. */}
            {headerMeta && (
                <div className="card__head-meta">
                    {headerMeta}
                </div>
            )}

            {/* right actions */}
            <div className="card__actions">
                {badge && (
                    <span className={`card__head-badge card__head-badge--${badgeVariant}`}>
                        {badge}
                    </span>
                )}
                {actions}
                {collapsible && (
                    <span className="card__collapse-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </span>
                )}
            </div>
        </div>
    );

    /* ────────────────────────────────────────────────────────
       BODY
    ──────────────────────────────────────────────────────── */
    const bodyEl = children && (
        bodyPadding === 'flush'
            ? children
            : <div className={bodyClass}>{children}</div>
    );

    /* ────────────────────────────────────────────────────────
       FOOTER
       Priority: footer prop (full override) → structured (footerMeta + footerActions)
    ──────────────────────────────────────────────────────── */
    const footerEl = hasFooter && (
        footer
            ? <div className="card__foot">{footer}</div>
            : (
                <div className="card__foot">
                    {footerMeta && <div className="card__foot-meta">{footerMeta}</div>}
                    {footerActions && <div className="card__foot-actions">{footerActions}</div>}
                </div>
            )
    );

    /* ────────────────────────────────────────────────────────
       IMAGE WRAP  (cover + optional overlays)
    ──────────────────────────────────────────────────────── */
    const imageEl = image && (
        <div className="card__image-wrap">
            <img
                src={image}
                alt={imageAlt}
                className={`card__image card__image--${imageAspect}`}
                loading="lazy"
            />

            {/* centered action buttons revealed on image hover */}
            {imageActions && (
                <div
                    className="card__image-actions"
                    onClick={(e) => e.stopPropagation()}
                >
                    {imageActions}
                </div>
            )}

            {/* gradient overlay with optional eyebrow + title/subtitle */}
            {mediaOverlay && (overlayEyebrow || title || subtitle) && (
                <div className="card__media-overlay">
                    {overlayEyebrow && (
                        <div className="card__overlay-eyebrow">{overlayEyebrow}</div>
                    )}
                    {title && <p className="card__overlay-title">{title}</p>}
                    {subtitle && <p className="card__overlay-subtitle">{subtitle}</p>}
                </div>
            )}
        </div>
    );

    /* ────────────────────────────────────────────────────────
       COLLAPSIBLE WRAPPER  (wraps body + footer together)
    ──────────────────────────────────────────────────────── */
    const collapsibleContent = collapsible ? (
        <div className="card__collapsible-body">
            <div className="card__collapsible-inner">
                {bodyEl}
                {footerEl}
            </div>
        </div>
    ) : (
        <>
            {bodyEl}
            {footerEl}
        </>
    );

    /* ────────────────────────────────────────────────────────
       RENDER
    ──────────────────────────────────────────────────────── */
    const rootEl = (
        <Root
            className={classes}
            style={style}
            onClick={isInteractive ? handleClick : undefined}
            role={isInteractive ? 'button' : undefined}
            tabIndex={isInteractive ? 0 : undefined}
            onKeyDown={handleKeyDown}
            href={href}
            id={id}
            aria-disabled={disabled || undefined}
            aria-selected={selCtx?.selectionMode ? isSelected : undefined}
            {...rest}
        >

            {/* cover image (always above header) */}
            {imageEl}

            {/* when mediaOverlay is active, title/subtitle live inside the image
                so skip the standalone header's title-group to avoid duplication —
                but still render leftAction / headerMeta / badge / actions if present */}
            {mediaOverlay && image
                ? (hasHeader && (leftAction || headerMeta || badge || actions || collapsible)) && (
                    <div
                        className="card__head"
                        onClick={collapsible ? toggleOpen : undefined}
                        role={collapsible ? 'button' : undefined}
                        aria-expanded={collapsible ? isOpen : undefined}
                        tabIndex={collapsible && !isInteractive ? 0 : undefined}
                        onKeyDown={
                            collapsible && !isInteractive
                                ? (e) => { if (e.key === 'Enter' || e.key === ' ') toggleOpen(); }
                                : undefined
                        }
                    >
                        {leftAction && (
                            <div className="card__left-action" onClick={(e) => e.stopPropagation()}>
                                {leftAction}
                            </div>
                        )}
                        <div className="card__title-group" />
                        {headerMeta && <div className="card__head-meta">{headerMeta}</div>}
                        <div className="card__actions">
                            {badge && (
                                <span className={`card__head-badge card__head-badge--${badgeVariant}`}>
                                    {badge}
                                </span>
                            )}
                            {actions}
                            {collapsible && (
                                <span className="card__collapse-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24">
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </span>
                            )}
                        </div>
                    </div>
                )
                : headerEl
            }

            {collapsibleContent}

            {/* hover actions — top-right corner, fade in on card hover */}
            {hoverActions && (
                <div
                    className="card__hover-actions"
                    onClick={(e) => e.stopPropagation()}
                >
                    {hoverActions}
                </div>
            )}

            {/* full-card overlay — clipped to card bounds via card__overlay-clip */}
            {overlay && (
                <div className="card__overlay-clip">
                    <div
                        className="card__overlay"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {overlay}
                    </div>
                </div>
            )}
        </Root>
    );

    /* floatBadge renders OUTSIDE .card so card overflow:hidden never clips it */
    if (floatBadge) {
        return (
            <div style={{ position: 'relative' }}>
                <div className="card__float-badge-wrap">
                    {floatBadge}
                </div>
                {rootEl}
            </div>
        );
    }

    return rootEl;
}

export default Card;