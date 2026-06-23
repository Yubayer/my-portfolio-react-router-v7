/**
 * @file ProgressBar.jsx
 * @description Animated progress bar with optional stripes, labels, and
 * a multi-segment variant for stacked data (e.g. skill breakdown).
 */

import './ProgressBar.css';

// ── Example 1: Profile completion tracker ───────────────────────
// <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
//   <ProgressBar label="Profile completeness" value={72} variant="accent" size="md" showValue />
//   <ProgressBar label="Storage used"          value={48} variant="warning" size="sm" />
//   <ProgressBar label="Skill endorsements"    value={90} variant="success" size="sm" />
// </div>

// ── Example 2: Animated upload bar ──────────────────────────────
// const [progress, setProgress] = useState(0);
// // increment progress as upload progresses …
// <ProgressBar
//   label="Uploading thumbnail"
//   value={progress}
//   max={100}
//   variant="info"
//   size="md"
//   striped
//   animated={progress < 100}
//   showValue
// />

/**
 * @typedef {'success'|'danger'|'warning'|'info'|'accent'|'purple'} ProgressVariant
 * @typedef {'xs'|'sm'|'md'|'lg'|'xl'} ProgressSize
 */

/**
 * ProgressBar — single animated fill bar.
 *
 * @param {object}          props
 * @param {number}          props.value             Current value.
 * @param {number}          [props.max=100]         Maximum value.
 * @param {ProgressVariant} [props.variant='accent'] Color theme.
 * @param {ProgressSize}    [props.size='md']        Track height.
 * @param {boolean}         [props.striped=false]    Diagonal stripe overlay.
 * @param {boolean}         [props.animated=false]   Animate the stripes (requires striped).
 * @param {string}          [props.label]            Label shown above the track.
 * @param {boolean}         [props.showValue=false]  Show "X%" above the track.
 * @param {string}          [props.className]
 */
export function ProgressBar({
    value,
    max = 100,
    variant = 'accent',
    size = 'md',
    striped = false,
    animated = false,
    label,
    showValue = false,
    className = '',
}) {
    const pct = Math.min(100, Math.max(0, (value / max) * 100));

    const fillClasses = [
        'prog__fill',
        `prog__fill--${variant}`,
        striped ? 'prog__fill--striped' : '',
        striped && animated ? 'prog__fill--animated' : '',
    ].filter(Boolean).join(' ');

    return (
        <div className={['prog', className].filter(Boolean).join(' ')}>
            {/* Header: label + optional percentage */}
            {(label || showValue) && (
                <div className="prog__header">
                    {label && <span className="prog__label">{label}</span>}
                    {showValue && <span className="prog__value">{Math.round(pct)}%</span>}
                </div>
            )}

            {/* Track + fill */}
            <div
                className={`prog__track prog__track--${size}`}
                role="progressbar"
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={max}
            >
                <div className={fillClasses} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

/**
 * MultiProgressBar — stacked/segmented bar for breakdowns (e.g. skill types).
 *
 * @param {object}   props
 * @param {Array<{ label: string, value: number, color: string }>} props.segments
 *   Each segment needs a label, value (0–100 sum), and a CSS color string.
 * @param {number}   [props.total=100]  The denominator for percentage calc.
 * @param {string}   [props.className]
 */
export function MultiProgressBar({ segments = [], total = 100, className = '' }) {
    return (
        <div className={['prog-multi', className].filter(Boolean).join(' ')}>
            {segments.map((seg, i) => (
                <div
                    key={i}
                    className="prog-multi__seg"
                    style={{
                        width: `${(seg.value / total) * 100}%`,
                        background: seg.color,
                    }}
                    title={`${seg.label}: ${seg.value}`}
                />
            ))}
        </div>
    );
}

export default ProgressBar;