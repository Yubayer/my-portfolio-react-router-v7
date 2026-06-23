/**
 * @file Spinner.jsx
 * @description Loading indicator in three styles: ring (default), dots, and pulse.
 * All sizes and color variants are prop-driven.
 */

import './Spinner.css';

// ── Example 1: Inline page-load overlay ─────────────────────────
// {isLoading && (
//   <div style={{ display:'flex', justifyContent:'center', padding:48 }}>
//     <Spinner size="lg" variant="accent" label="Loading projects…" />
//   </div>
// )}

// ── Example 2: Button-internal spinner (use Button's loading prop instead) ──
// Or use dots for a chat / AI-thinking indicator:
// <div style={{ display:'flex', alignItems:'center', gap:8 }}>
//   <Spinner type="dots" />
//   <span style={{ color:'var(--text-muted)', fontSize:13 }}>AI is generating…</span>
// </div>

/**
 * @typedef {'xs'|'sm'|'md'|'lg'|'xl'} SpinnerSize
 * @typedef {'accent'|'white'|'danger'|'success'|'info'|'muted'} SpinnerVariant
 * @typedef {'ring'|'dots'|'pulse'} SpinnerType
 */

/**
 * Spinner — animated loading indicator.
 *
 * @param {object}         props
 * @param {SpinnerType}    [props.type='ring']      Visual style.
 * @param {SpinnerSize}    [props.size='md']         Size (applies to ring type).
 * @param {SpinnerVariant} [props.variant='accent']  Color variant (ring type).
 * @param {string}         [props.label]             Accessible + visible label below ring.
 * @param {string}         [props.className]
 */
export function Spinner({
    type = 'ring',
    size = 'md',
    variant = 'accent',
    label,
    className = '',
}) {
    if (type === 'dots') {
        return (
            <span
                className={['spinner-dots', className].filter(Boolean).join(' ')}
                role="status"
                aria-label={label ?? 'Loading'}
            >
                <span className="spinner-dots__dot" />
                <span className="spinner-dots__dot" />
                <span className="spinner-dots__dot" />
            </span>
        );
    }

    if (type === 'pulse') {
        return (
            <span
                className={[`spinner-pulse spinner-pulse--${size}`, className].filter(Boolean).join(' ')}
                role="status"
                aria-label={label ?? 'Loading'}
            />
        );
    }

    /* Default: ring */
    const classes = [
        'spinner',
        `spinner--${size}`,
        `spinner--${variant}`,
        className,
    ].filter(Boolean).join(' ');

    return (
        <span className={classes} role="status">
            <span className="spinner__ring" aria-hidden="true" />
            {label && <span className="spinner__label">{label}</span>}
            {!label && <span className="sr-only">Loading</span>}
        </span>
    );
}

export default Spinner;