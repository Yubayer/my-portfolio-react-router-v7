/**
 * @file Alert.jsx
 * @description Inline alert for success, error, warning, info, neutral and accent states.
 * Supports SVG/Lucide icons, dismissal, action buttons, and border animations.
 */

import { useState } from 'react';
import './Alert.css';

/**
 * @typedef {'success'|'danger'|'warning'|'info'|'neutral'|'accent'} AlertVariant
 *
 * @typedef {(
 *   'border-pulse-success' |
 *   'border-pulse-danger'  |
 *   'border-pulse-warning' |
 *   'border-pulse-info'    |
 *   'border-pulse-accent'  |
 *   'spin-gold'            |
 *   'spin-rainbow'         |
 *   'spin-aurora'          |
 *   'spin-danger'          |
 *   'spin-dual'            |
 *   'spin-neon'
 * )} AlertBorderAnimation
 *
 * Border animation types:
 *  - `border-pulse-*` — border breathes in/out for each semantic color
 *  - `spin-gold`      — gold comet orbits the border
 *  - `spin-rainbow`   — full spectrum spins around border
 *  - `spin-aurora`    — gold melts into purple, orbiting
 *  - `spin-danger`    — red comet orbiting
 *  - `spin-dual`      — gold + purple comets on opposite sides
 *  - `spin-neon`      — cyan/green/blue arc orbiting
 *
 * @typedef {{ label: string, onClick: Function, ghost?: boolean }} AlertAction
 */

/* ── Default SVG Icons (Lucide-style strokes) ─────────────────── */

const ICONS = {
    success: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
    ),
    danger: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
    ),
    warning: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
    ),
    info: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
    ),
    neutral: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
    ),
    accent: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    ),
};

const CLOSE_ICON = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

/**
 * Alert — inline feedback message with icon, optional dismiss, actions and border animation.
 *
 * @param {object}               props
 *
 * @param {AlertVariant}         [props.variant='info']
 *   Semantic type that controls color and default icon.
 *   - `success` — green
 *   - `danger`  — red
 *   - `warning` — amber
 *   - `info`    — blue (default)
 *   - `neutral` — muted gray
 *   - `accent`  — gold
 *
 * @param {string}               [props.title]
 *   Bold heading line rendered above the message.
 *
 * @param {string}               [props.message]
 *   Descriptive body text below the title.
 *
 * @param {React.ReactNode}      [props.icon]
 *   Custom icon overriding the default SVG. Pass any SVG or Lucide component.
 *   e.g. icon={<ShieldAlert size={18} />}
 *   Pass icon={false} to hide the icon entirely.
 *
 * @param {boolean}              [props.dismissible=false]
 *   Shows an × close button in the top-right corner.
 *   Controls internal visibility when `onDismiss` is not provided.
 *
 * @param {Function}             [props.onDismiss]
 *   Called when the × button is clicked.
 *   When provided, visibility is controlled externally.
 *
 * @param {AlertAction[]}        [props.actions=[]]
 *   Action buttons rendered below the message.
 *   - `label`   — button text
 *   - `onClick` — click handler
 *   - `ghost`   — if true, renders as a ghost/text button (no border)
 *
 * @param {AlertBorderAnimation} [props.borderAnimation]
 *   Animated border effect. See AlertBorderAnimation typedef.
 *   Automatically overrides the static border color.
 *   - pulse variants match the alert's semantic color
 *   - spin variants orbit a conic gradient around the border
 *
 * @param {string}               [props.className]
 *   Additional CSS classes merged onto the root element.
 *
 * @param {React.ReactNode}      [props.children]
 *   Custom body content. Overrides the `message` prop when provided.
 *
 * @example
 * // Success — form save feedback
 * <Alert
 *   variant="success"
 *   title="Changes saved"
 *   message="Your project is now live."
 *   dismissible
 *   borderAnimation="border-pulse-success"
 * />
 *
 * @example
 * // Danger — API error with retry
 * <Alert
 *   variant="danger"
 *   title="Failed to load"
 *   message="Could not connect to the server."
 *   borderAnimation="border-pulse-danger"
 *   actions={[
 *     { label: 'Retry', onClick: fetchData },
 *     { label: 'Dismiss', onClick: clearError, ghost: true },
 *   ]}
 * />
 *
 * @example
 * // Warning — with custom Lucide icon
 * import { ShieldAlert } from 'lucide-react';
 * <Alert
 *   variant="warning"
 *   title="Suspicious login detected"
 *   message="A login was attempted from an unrecognized device."
 *   icon={<ShieldAlert size={18} />}
 *   borderAnimation="border-pulse-warning"
 *   dismissible
 * />
 *
 * @example
 * // Accent — upgrade confirmation with gold spin border
 * <Alert
 *   variant="accent"
 *   title="You've unlocked Pro"
 *   message="Enjoy unlimited projects and priority support."
 *   borderAnimation="spin-gold"
 *   dismissible
 * />
 *
 * @example
 * // Neutral — maintenance notice with aurora spin border
 * <Alert
 *   variant="neutral"
 *   title="Scheduled maintenance"
 *   message="The platform will be down Sunday 02:00–04:00 UTC."
 *   borderAnimation="spin-aurora"
 * />
 *
 * @example
 * // Hide icon entirely
 * <Alert variant="info" title="Quick note" message="..." icon={false} />
 */
export function Alert({
    variant = 'info',
    title,
    message,
    icon,
    dismissible = false,
    onDismiss,
    actions = [],
    borderAnimation,
    className = '',
    children,
}) {
    const [visible, setVisible] = useState(true);

    function handleDismiss() {
        setVisible(false);
        onDismiss?.();
    }

    if (!visible) return null;

    const rootCls = [
        'alert',
        `alert--${variant}`,
        borderAnimation && `alert--${borderAnimation}`,
        className,
    ]
        .filter(Boolean)
        .join(' ');

    const resolvedIcon = icon === false
        ? null
        : (icon ?? ICONS[variant] ?? null);

    return (
        <div className={rootCls} role="alert">
            {/* Icon */}
            {resolvedIcon && (
                <span className="alert__icon" aria-hidden="true">
                    {resolvedIcon}
                </span>
            )}

            {/* Body */}
            <div className="alert__body">
                {title && <p className="alert__title">{title}</p>}
                {message && <p className="alert__message">{message}</p>}
                {children}

                {/* Actions */}
                {actions.length > 0 && (
                    <div className="alert__actions">
                        {actions.map((action, i) =>
                            action.ghost ? (
                                <button
                                    key={i}
                                    type="button"
                                    className="alert__action-ghost"
                                    onClick={action.onClick}
                                >
                                    {action.label}
                                </button>
                            ) : (
                                <button
                                    key={i}
                                    type="button"
                                    className="alert__action"
                                    onClick={action.onClick}
                                >
                                    {action.label}
                                </button>
                            )
                        )}
                    </div>
                )}
            </div>

            {/* Dismiss */}
            {dismissible && (
                <button
                    type="button"
                    className="alert__close"
                    onClick={handleDismiss}
                    aria-label="Dismiss"
                >
                    {CLOSE_ICON}
                </button>
            )}
        </div>
    );
}

export default Alert;