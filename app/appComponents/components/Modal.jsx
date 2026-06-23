/**
 * @file Modal.jsx
 * @description Production-grade, fully prop-driven modal/dialog component.
 * Integrates with the Token.css design system (dark-gold glassmorphism).
 *
 * Features
 * ─────────
 *  • Portal-rendered into document.body — z-index is never an issue
 *  • Animated open / close via CSS class swap → animationend (no setTimeout)
 *  • Focus trap — Tab / Shift+Tab cycle inside; Escape closes (if dismissable)
 *  • Body scroll-lock while open
 *  • Independent showClose / dismissable props — close button visibility and
 *    dismiss behaviour are separate concerns
 *  • Full lifecycle hook set: onBeforeOpen, onAfterOpen, onBeforeClose, onAfterClose
 *  • Header: icon box, title, subtitle + subtitleIcon, headerActions slot,
 *    close button — OR pass header prop to take full control (still gets
 *    the header wrapper with border-bottom)
 *  • Footer: independent left/right action slots — OR pass footer prop to take
 *    full control (still gets the footer wrapper with border-top + dark bg)
 *  • Height system: maxHeight (96vh hard cap), minHeight, height props
 *  • Size presets: sm | md | lg | xl | full
 *  • Position presets: center | top | bottom
 *  • bodyPadding: default | flush | compact
 *
 * ─── Height behaviour ──────────────────────────────────────────────────────
 *
 *  • No maxHeight set  → modal is at most 96vh (hard cap via CSS min())
 *  • maxHeight="70vh"  → modal is at most min(70vh, 96vh) — 96vh is always
 *                         the ceiling, consumer cannot exceed it
 *  • height="600px"    → panel has a fixed height (still capped at 96vh)
 *  • minHeight="400px" → panel will not shrink below this value
 *
 * ─── header / footer prop vs slot props ────────────────────────────────────
 *
 *  header={<MyHeader />}
 *    → Replaces the *contents* of the header slot, but the .modal__head
 *      wrapper (border-bottom, background, padding) is preserved.
 *      Pass headerFlush={true} to strip the padding if needed.
 *
 *  footer={<MyFooter />}
 *    → Replaces the *contents* of the footer slot, but the .modal__foot
 *      wrapper (border-top, background, padding) is preserved.
 *      Pass footerFlush={true} to strip the padding if needed.
 *
 * ─── dismissable vs showClose ──────────────────────────────────────────────
 *
 *  dismissable={true}  (default)
 *    → Escape key, overlay click, and close button all close the modal.
 *
 *  dismissable={false}
 *    → None of the above work. The close button is visually dimmed
 *      (cursor:not-allowed) to signal it's locked.
 *      Use this while a network request is in-flight.
 *
 *  showClose={false}
 *    → Hides the close button entirely regardless of dismissable.
 *    → Useful for confirmation dialogs where you want the user to
 *      explicitly choose "Cancel" or "Confirm".
 *
 *  showClose={true} + dismissable={false}
 *    → Button is visible but dimmed/locked — user sees the × but cannot
 *      click it. Keyboard Escape also blocked.
 *
 * ─── Usage example 1 — FAQ create modal (matches screenshot) ───────────────
 *
 * import { useState } from 'react';
 * import { Modal } from '@/components/Modal/Modal';
 * import { Button } from '@/components/Button/Button';
 * import { HelpCircle, Info, Save } from 'lucide-react';
 *
 * function AddFaqModal({ open, onClose, onSaved }) {
 *   const [isSubmitting, setIsSubmitting] = useState(false);
 *
 *   async function handleSubmit() {
 *     setIsSubmitting(true);
 *     await saveFaq();
 *     setIsSubmitting(false);
 *     onSaved();
 *     onClose();
 *   }
 *
 *   return (
 *     <Modal
 *       open={open}
 *       onDismiss={onClose}
 *       size="md"
 *       title="Add New FAQ"
 *       subtitle="Visible on site after saving"
 *       titleIcon={<HelpCircle />}
 *       subtitleIcon={<Info />}
 *       headerActions={<Badge variant="success" dot>Draft</Badge>}
 *       dismissable={!isSubmitting}
 *       footerLeft={
 *         <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
 *           Cancel
 *         </Button>
 *       }
 *       footerRight={
 *         <Button
 *           variant="solid-primary"
 *           loading={isSubmitting}
 *           loadingText="Saving"
 *           loadingType="dots"
 *           onClick={handleSubmit}
 *           leftIcon={<Save />}
 *         >
 *           Create FAQ
 *         </Button>
 *       }
 *     >
 *       <FaqForm />
 *     </Modal>
 *   );
 * }
 *
 * ─── Usage example 2 — Delete confirm with abort-on-close ──────────────────
 *
 * import { Modal } from '@/components/Modal/Modal';
 * import { Button } from '@/components/Button/Button';
 * import { Trash2 } from 'lucide-react';
 *
 * function DeleteConfirmModal({ open, item, onClose, onDeleted }) {
 *   const [deleting, setDeleting] = useState(false);
 *
 *   // Return false from onBeforeClose to abort the close sequence entirely.
 *   // Useful when you want a custom "are you sure?" guard instead of
 *   // blocking via dismissable=false.
 *   function handleBeforeClose() {
 *     if (deleting) return false;
 *   }
 *
 *   async function handleDelete() {
 *     setDeleting(true);
 *     await deleteItem(item.id);
 *     onDeleted();
 *     onClose();
 *   }
 *
 *   return (
 *     <Modal
 *       open={open}
 *       onDismiss={onClose}
 *       onBeforeClose={handleBeforeClose}
 *       size="sm"
 *       title={`Delete "${item.name}"?`}
 *       subtitle="This action cannot be undone"
 *       titleIcon={<Trash2 />}
 *       showClose={true}
 *       dismissable={!deleting}
 *       footerRight={
 *         <>
 *           <Button variant="ghost" onClick={onClose} disabled={deleting}>
 *             Cancel
 *           </Button>
 *           <Button variant="solid-danger" loading={deleting} onClick={handleDelete}>
 *             Delete permanently
 *           </Button>
 *         </>
 *       }
 *     >
 *       <p>This will permanently remove all associated data.</p>
 *     </Modal>
 *   );
 * }
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './Modal.css';

/* ─────────────────────────────────────────────────────────────
   DEFAULT CLOSE ICON
───────────────────────────────────────────────────────────── */

function DefaultCloseIcon() {
    return (
        <svg
            viewBox="0 0 15 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M11.5 3.5L3.5 11.5M3.5 3.5L11.5 11.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </svg>
    );
}

/* ─────────────────────────────────────────────────────────────
   FOCUS TRAP HELPER
───────────────────────────────────────────────────────────── */

const FOCUSABLE_SELECTORS = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

function getFocusable(container) {
    return Array.from(container.querySelectorAll(FOCUSABLE_SELECTORS)).filter(
        (el) => !el.closest('[hidden]') && window.getComputedStyle(el).display !== 'none'
    );
}

/* ─────────────────────────────────────────────────────────────
   HEIGHT STYLE BUILDER
   Computes inline styles for the panel element based on the
   height-related props. The CSS always enforces the 96vh cap
   via min(), so we only set the override values here.
───────────────────────────────────────────────────────────── */

function buildHeightStyle({ maxHeight, minHeight, height }) {
    const styles = {};

    if (maxHeight !== undefined) {
        /*
         * --modal-max-height is read by the CSS rule:
         *   max-height: min(var(--modal-max-height, 96vh), 96vh)
         * This means the consumer's maxHeight is always capped at 96vh.
         */
        styles['--modal-max-height'] = maxHeight;
    }

    if (minHeight !== undefined) {
        styles.minHeight = minHeight;
    }

    if (height !== undefined) {
        /*
         * Fixed height. Still subject to the max-height cap from CSS,
         * so the panel will never overflow the viewport.
         */
        styles.height = height;
    }

    return styles;
}

/* ─────────────────────────────────────────────────────────────
   ACCENT BAR GRADIENT RESOLVER
   Maps the accentBar prop value to a concrete CSS gradient string
   that gets injected as --accent-bar-bg on the panel element.

   Preset names produce radial-gradient bars that match the Token.css
   colour palette. Passing a raw gradient / colour string uses it as-is.
───────────────────────────────────────────────────────────── */

/*
 * Each preset is a background-size:200% gradient so the shimmer
 * animation (background-position sweep) has room to travel.
 * The bright midpoint is centred at 50% in the static position.
 */
const ACCENT_BAR_PRESETS = {
    /* gold — matches the screenshot exactly */
    gold: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(212,168,67,0.90) 0%, rgba(212,168,67,0.55) 30%, rgba(212,168,67,0.10) 70%, transparent 100%), radial-gradient(ellipse 30% 100% at 50% 0%, rgba(240,204,94,1) 0%, transparent 60%)',

    /* aurora — gold fading into purple */
    aurora: 'radial-gradient(ellipse 70% 100% at 50% 0%, rgba(212,168,67,0.80) 0%, rgba(167,139,250,0.55) 50%, transparent 100%)',

    /* danger — red */
    danger: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(248,113,113,0.90) 0%, rgba(248,113,113,0.45) 40%, transparent 100%)',

    /* info — blue */
    info: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(96,165,250,0.90) 0%, rgba(96,165,250,0.45) 40%, transparent 100%)',

    /* success — green */
    success: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(74,222,128,0.90) 0%, rgba(74,222,128,0.40) 40%, transparent 100%)',

    /* purple */
    purple: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(167,139,250,0.90) 0%, rgba(167,139,250,0.45) 40%, transparent 100%)',
};

function buildAccentBar(accentBar) {
    if (!accentBar || accentBar === false) return null;

    /* true or 'gold' → default gold preset */
    if (accentBar === true || accentBar === 'gold') {
        return ACCENT_BAR_PRESETS.gold;
    }

    /* Named preset */
    if (ACCENT_BAR_PRESETS[accentBar]) {
        return ACCENT_BAR_PRESETS[accentBar];
    }

    /* Raw CSS value (gradient string, colour, etc.) — used as-is */
    return accentBar;
}

/* ═════════════════════════════════════════════════════════════
   MODAL COMPONENT

   Prop reference
   ──────────────
   Visibility
     open             {boolean}              Controls open/closed state.
     onDismiss        {Function}             Called after modal finishes closing
                                             when triggered by a dismiss action
                                             (Escape / overlay click / close btn).

   Lifecycle
     onBeforeOpen     {Function}             Fires before open animation starts.
     onAfterOpen      {Function}             Fires after open animation completes.
     onBeforeClose    {Function → boolean}   Fires before close starts.
                                             Return false to abort the close.
     onAfterClose     {Function}             Fires after close animation completes,
                                             regardless of what triggered the close.

   Dismiss behaviour
     dismissable      {boolean=true}         Master switch for all dismiss triggers:
                                             Escape key, overlay click, and close button.
                                             When false, the close button becomes visually
                                             locked (dimmed, cursor:not-allowed).
     closeOnOverlay   {boolean=true}         Sub-switch — overlay click only.
                                             Only has effect when dismissable=true.
     showClose        {boolean=true}         Whether the × button is rendered at all.
                                             Independent from dismissable.
     closeIcon        {ReactNode}            Replaces the default × SVG.
                                             Any SVG, img, or component works.

   Header slots
     title            {ReactNode}            Main header title (string or JSX).
     subtitle         {ReactNode}            Sub-label below the title (string or JSX).
     titleIcon        {ReactNode}            Icon rendered inside the gold accent box.
     subtitleIcon     {ReactNode}            Small icon prepended inside the subtitle row.
     headerActions    {ReactNode}            Slot between title block and close button.
                                             Use for badges, pills, icon buttons, etc.
     header           {ReactNode}            Fully custom header contents.
                                             The .modal__head wrapper (border-bottom,
                                             padding, background) is always preserved.
     headerFlush      {boolean=false}        Remove padding from the header wrapper
                                             when using the custom header prop.

   Body
     children         {ReactNode}            Modal body content.
     bodyPadding      {'default'|'flush'|'compact'}   Body padding preset.

   Footer slots
     footerLeft       {ReactNode}            Left-aligned actions (secondary / cancel).
     footerRight      {ReactNode}            Right-aligned actions (primary / confirm).
     footer           {ReactNode}            Fully custom footer contents.
                                             The .modal__foot wrapper (border-top,
                                             padding, background) is always preserved.
     footerFlush      {boolean=false}        Remove padding from the footer wrapper
                                             when using the custom footer prop.

   Accent bar
     accentBar        {boolean|string}       Top-edge gradient bar.
                                             true / 'gold'  → gold preset (default when true).
                                             'aurora'       → gold-to-purple sweep.
                                             'danger'       → red.
                                             'info'         → blue.
                                             'success'      → green.
                                             'purple'       → purple.
                                             any CSS string → used as raw background value.
                                             false / omit   → no bar (default).
     accentBarAnimate {boolean=true}         Shimmer sweep animation on the bar.
                                             Only has effect when accentBar is set.
                                             Pass false for a static bar.

   Layout
     size             {'sm'|'md'|'lg'|'xl'|'full'}   Width preset. Default: 'md'.
     position         {'center'|'top'|'bottom'}        Vertical placement. Default: 'center'.
     maxHeight        {string}               CSS value (e.g. '70vh', '600px').
                                             Always capped at 96vh — cannot exceed it.
     minHeight        {string}               CSS value (e.g. '300px').
     height           {string}               Fixed panel height (e.g. '80vh', '640px').
                                             Still subject to the 96vh cap.

   Misc
     className        {string}               Extra classes on the .modal panel.
     overlayClassName {string}               Extra classes on the .modal-overlay.
     style            {CSSProperties}        Additional inline styles on the .modal panel.
                                             Merged with the height styles.
     aria-label       {string}               Accessible label (when title is not a string).
     aria-describedby {string}               ID of an element describing the dialog.
═════════════════════════════════════════════════════════════ */

export function Modal({
    /* visibility */
    open,
    onDismiss,

    /* lifecycle */
    onBeforeOpen,
    onAfterOpen,
    onBeforeClose,
    onAfterClose,

    /* dismiss */
    dismissable = true,
    closeOnOverlay = true,
    showClose = true,
    closeIcon,

    /* header */
    title,
    subtitle,
    titleIcon,
    subtitleIcon,
    headerActions,
    header,
    headerFlush = false,

    /* body */
    children,
    bodyPadding = 'default',

    /* footer */
    footerLeft,
    footerRight,
    footer,
    footerFlush = false,

    /* layout */
    size = 'md',
    position = 'center',
    maxHeight,
    minHeight,
    height,

    /* accent bar */
    accentBar = true,
    accentBarAnimate = true,

    /* misc */
    className = '',
    overlayClassName = '',
    style,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
}) {

    /* ── Render gate ──────────────────────────────────────────
     *
     * rendered = DOM node exists (true while open OR while closing anim runs)
     * closing  = close animation CSS class is active
     */
    const [rendered, setRendered] = useState(false);
    const [closing, setClosing] = useState(false);

    const overlayRef = useRef(null);
    const panelRef = useRef(null);
    const prevFocusRef = useRef(null);   /* focused element before open */
    const isDismissRef = useRef(false);  /* was this close a dismiss action? */

    /* ── Open sequence ──────────────────────────────────────── */

    useEffect(() => {
        if (open) {
            onBeforeOpen?.();
            prevFocusRef.current = document.activeElement;
            setClosing(false);
            setRendered(true);
            /* onAfterOpen fires from animationend handler below */
        }
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    /* ── Programmatic close when parent sets open=false ──────
     *
     * Triggers the close animation when the consumer flips `open`
     * back to false, without going through onDismiss (which is for
     * user-initiated dismiss actions only).
     */
    useEffect(() => {
        if (!open && rendered && !closing) {
            startClose(false);
        }
    }, [open, rendered, closing]); // eslint-disable-line react-hooks/exhaustive-deps

    /* ── Animation end ──────────────────────────────────────── */
    /*
     * Handles both open-anim-end and close-anim-end.
     * We guard on e.target === panelRef.current to ignore child
     * animations from bubbling up.
     */
    const handlePanelAnimEnd = useCallback((e) => {
        if (e.target !== panelRef.current) return;

        if (closing) {
            setRendered(false);
            setClosing(false);
            onAfterClose?.();

            if (isDismissRef.current) {
                onDismiss?.();
                isDismissRef.current = false;
            }

            prevFocusRef.current?.focus?.();
        } else {
            onAfterOpen?.();
            const focusable = getFocusable(panelRef.current);
            focusable[0]?.focus();
        }
    }, [closing, onAfterClose, onAfterOpen, onDismiss]);

    /* ── Close sequence ─────────────────────────────────────── */
    /*
     * isDismiss = true  → Escape / overlay / close btn
     * isDismiss = false → programmatic (e.g. after a successful save)
     *
     * Guard conditions:
     *   - already closing → no-op (debounce)
     *   - onBeforeClose returns false → abort
     */
    const startClose = useCallback((isDismiss = false) => {
        if (closing) return;
        if (onBeforeClose?.() === false) return;

        isDismissRef.current = isDismiss;
        setClosing(true);
    }, [closing, onBeforeClose]);

    /* ── Body scroll lock ───────────────────────────────────── */

    useEffect(() => {
        if (!rendered) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, [rendered]);

    /* ── Keyboard: Escape + focus trap ──────────────────────── */

    useEffect(() => {
        if (!rendered) return;

        function onKeyDown(e) {
            if (e.key === 'Escape' && dismissable) {
                e.stopPropagation();
                startClose(true);
                return;
            }

            if (e.key === 'Tab' && panelRef.current) {
                const focusable = getFocusable(panelRef.current);
                if (focusable.length === 0) { e.preventDefault(); return; }

                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === first) {
                        e.preventDefault();
                        last.focus();
                    }
                } else {
                    if (document.activeElement === last) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
        }

        document.addEventListener('keydown', onKeyDown, true);
        return () => document.removeEventListener('keydown', onKeyDown, true);
    }, [rendered, dismissable, startClose]);

    /* ── Overlay pointer-down ───────────────────────────────── */
    /*
     * pointerdown (not click) — matches native dialog feel.
     * e.target check ensures panel clicks don't bubble to the overlay.
     */
    function handleOverlayPointerDown(e) {
        if (!dismissable || !closeOnOverlay) return;
        if (e.target === overlayRef.current) startClose(true);
    }

    /* ── Close button click ─────────────────────────────────── */
    /*
     * The button is always rendered when showClose=true.
     * The .modal__close--locked class (cursor:not-allowed, dimmed)
     * is applied when dismissable=false — button looks present but
     * clearly indicates it's locked.
     */
    function handleCloseBtn() {
        if (!dismissable) return;
        startClose(true);
    }

    /* ── Skip render ────────────────────────────────────────── */

    if (!rendered) return null;

    /* ── Class assembly ─────────────────────────────────────── */

    const overlayClasses = [
        'modal-overlay',
        position !== 'center' ? `modal-overlay--${position}` : '',
        closing ? 'modal-overlay--closing' : '',
        overlayClassName,
    ].filter(Boolean).join(' ');

    const accentBg = buildAccentBar(accentBar);

    const panelClasses = [
        'modal',
        `modal--${size}`,
        closing ? 'modal--closing' : '',
        accentBg ? 'modal--accent' : '',
        accentBg && accentBarAnimate ? 'modal--accent-animate' : '',
        className,
    ].filter(Boolean).join(' ');

    const bodyClass = {
        default: 'modal__body',
        flush: 'modal__body modal__body--flush',
        compact: 'modal__body modal__body--compact',
    }[bodyPadding] ?? 'modal__body';

    /* ── Inline height styles ────────────────────────────────── */

    const panelStyle = {
        ...buildHeightStyle({ maxHeight, minHeight, height }),
        ...(accentBg ? { '--accent-bar-bg': accentBg } : {}),
        ...style, /* consumer's style prop always wins */
    };

    /* ── Slot presence ──────────────────────────────────────── */

    /*
     * The default header renders when any of these are provided.
     * If only `header` prop is passed, it still goes inside the
     * .modal__head wrapper.
     */
    const hasHeaderContent = header || title || subtitle || titleIcon || headerActions || showClose;

    /*
     * The footer wrapper always renders when any footer-related prop
     * is present, including the custom `footer` prop — unlike the old
     * implementation which let custom footer escape the wrapper entirely.
     */
    const hasFooterContent = footer || footerLeft || footerRight;

    /* ═══════════════════════════════════════════════════════════
       RENDER — portalled into document.body
    ══════════════════════════════════════════════════════════════ */

    return createPortal(
        <div
            ref={overlayRef}
            className={overlayClasses}
            onPointerDown={handleOverlayPointerDown}
        >
            {/* Invisible focus anchor — absorbs initial focus so the browser
                doesn't scroll to the first interactive element abruptly. */}
            <span className="modal__focus-anchor" tabIndex={-1} />

            <div
                ref={panelRef}
                className={panelClasses}
                style={panelStyle}
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel || (typeof title === 'string' ? title : undefined)}
                aria-describedby={ariaDescribedBy}
                onAnimationEnd={handlePanelAnimEnd}
            >

                {/* ══ HEADER ══════════════════════════════════════════
                 *
                 * The .modal__head wrapper is ALWAYS rendered when there
                 * is any header content — even when the custom `header`
                 * prop is used. This ensures the border-bottom, background
                 * highlight, and padding are always present and consistent.
                 *
                 * headerFlush={true} removes the padding from the wrapper
                 * for cases where the custom header manages its own spacing.
                 ════════════════════════════════════════════════════════ */}

                {hasHeaderContent && (
                    <div className={[
                        'modal__head',
                        header && headerFlush ? 'modal__head--custom' : '',
                    ].filter(Boolean).join(' ')}>

                        {header
                            ? header /* custom header contents */
                            : (
                                <>
                                    {/* Gold accent icon box */}
                                    {titleIcon && (
                                        <div className="modal__head-icon" aria-hidden="true">
                                            {titleIcon}
                                        </div>
                                    )}

                                    {/* Title + subtitle */}
                                    {(title || subtitle) && (
                                        <div className="modal__head-text">
                                            {title && (
                                                <p className="modal__title">{title}</p>
                                            )}
                                            {subtitle && (
                                                <p className="modal__subtitle">
                                                    {subtitleIcon && (
                                                        <span className="modal__subtitle-icon" aria-hidden="true">
                                                            {subtitleIcon}
                                                        </span>
                                                    )}
                                                    {subtitle}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {/* Header actions (badges, pills, etc.) */}
                                    {headerActions && (
                                        <div className="modal__head-actions">
                                            {headerActions}
                                        </div>
                                    )}

                                    {/* Close button
                                     *
                                     * Rendered whenever showClose=true.
                                     * Gets .modal__close--locked when dismissable=false
                                     * so it's visually dimmed but still in the DOM.
                                     */}
                                    {showClose && (
                                        <button
                                            type="button"
                                            className={[
                                                'modal__close',
                                                !dismissable ? 'modal__close--locked' : '',
                                            ].filter(Boolean).join(' ')}
                                            onClick={handleCloseBtn}
                                            aria-label="Close dialog"
                                            aria-disabled={!dismissable}
                                        >
                                            {closeIcon ?? <DefaultCloseIcon />}
                                        </button>
                                    )}
                                </>
                            )
                        }

                    </div>
                )}

                {/* ══ BODY ════════════════════════════════════════════ */}

                {children && (
                    <div className={bodyClass}>
                        {children}
                    </div>
                )}

                {/* ══ FOOTER ══════════════════════════════════════════
                 *
                 * The .modal__foot wrapper is ALWAYS rendered when there
                 * is any footer content — even when the custom `footer`
                 * prop is used. This ensures the border-top, dark background,
                 * and padding are always present and consistent.
                 *
                 * footerFlush={true} removes the padding from the wrapper
                 * for cases where the custom footer manages its own spacing.
                 ════════════════════════════════════════════════════════ */}

                {hasFooterContent && (
                    <div className={[
                        'modal__foot',
                        !footerLeft && !footer ? 'modal__foot--end' : '',
                        footer && footerFlush ? 'modal__foot--flush' : '',
                    ].filter(Boolean).join(' ')}>

                        {footer
                            ? footer /* custom footer contents */
                            : (
                                <>
                                    {footerLeft && (
                                        <div className="modal__foot-left">
                                            {footerLeft}
                                        </div>
                                    )}

                                    {footerRight && (
                                        <div className="modal__foot-right">
                                            {footerRight}
                                        </div>
                                    )}
                                </>
                            )
                        }

                    </div>
                )}

            </div>
        </div>,
        document.body
    );
}

export default Modal;