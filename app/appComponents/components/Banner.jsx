/**
 * @file Banner.jsx
 * @description Top-of-page announcement strip for system-wide notices,
 * maintenance windows, new features, and promotions.
 */

import { useState } from 'react';
import './Banner.css';

// ── Example 1: Maintenance warning at top of admin ───────────────
// <Banner
//   variant="warning"
//   icon="⚠"
//   dismissible
// >
//   <strong>Scheduled maintenance</strong> — The admin panel will be offline
//   on Saturday, 22 June from 02:00–04:00 UTC.
// </Banner>

// ── Example 2: New feature announcement with CTA ─────────────────
// <Banner
//   variant="accent"
//   icon="✦"
//   actions={[
//     { label: 'Try it now', onClick: () => router.push('/projects/new') },
//   ]}
//   dismissible
// >
//   <strong>AI case study generator is live!</strong> Describe your project and
//   let AI draft your full case study in seconds.
// </Banner>

/**
 * @typedef {'success'|'danger'|'warning'|'info'|'accent'|'neutral'} BannerVariant
 */

/**
 * Banner — full-width top strip for global notices.
 *
 * @param {object}          props
 * @param {BannerVariant}   [props.variant='info']     Color / semantic type.
 * @param {React.ReactNode} [props.icon]               Icon shown left of text.
 * @param {React.ReactNode} props.children             Message content (can include <strong>).
 * @param {Array<{label:string, onClick:Function}>} [props.actions]  CTA buttons.
 * @param {boolean}         [props.dismissible=false]  Show × close button.
 * @param {Function}        [props.onDismiss]          Called on dismiss.
 * @param {string}          [props.className]
 */
export function Banner({
    variant = 'info',
    icon,
    children,
    actions = [],
    dismissible = false,
    onDismiss,
    className = '',
}) {
    const [visible, setVisible] = useState(true);

    function handleDismiss() {
        setVisible(false);
        onDismiss?.();
    }

    if (!visible) return null;

    return (
        <div
            className={['banner', `banner--${variant}`, className].filter(Boolean).join(' ')}
            role="status"
        >
            {/* Optional icon */}
            {icon && (
                <span className="banner__icon" aria-hidden="true">{icon}</span>
            )}

            {/* Main text */}
            <p className="banner__text">{children}</p>

            {/* CTA action buttons */}
            {actions.length > 0 && (
                <div className="banner__actions">
                    {actions.map((action, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={action.onClick}
                            style={{
                                background: 'transparent',
                                border: '1px solid currentColor',
                                color: 'var(--text-primary)',
                                cursor: 'pointer',
                                fontFamily: 'var(--font-body)',
                                fontSize: 12,
                                fontWeight: 600,
                                padding: '3px 10px',
                                borderRadius: 'var(--r-sm)',
                                opacity: 0.85,
                                transition: 'opacity var(--t-fast)',
                            }}
                        >
                            {action.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Dismiss button */}
            {dismissible && (
                <button
                    type="button"
                    className="banner__close"
                    onClick={handleDismiss}
                    aria-label="Dismiss"
                >
                    ✕
                </button>
            )}
        </div>
    );
}

export default Banner;