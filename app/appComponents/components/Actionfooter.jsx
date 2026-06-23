/* FILE: components/ActionFooter/ActionFooter.jsx */
import React from "react";
import "./ActionFooter.css";

/* Default warning diamond icon (matches screenshot) */
function DiamondIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
                d="M8 1l3 3v6l-3 3-3-3V4l3-3z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/**
 * ActionFooter — sticky bottom bar that surfaces unsaved-changes context
 * with discard/confirm actions. Matches the screenshot's "You have unsaved
 * changes" bar exactly.
 *
 * @param {Object}          props
 * @param {string}          [props.message='You have unsaved changes']
 * @param {React.ReactNode} [props.icon]         - Override the default diamond icon
 * @param {React.ReactNode} props.actions        - Buttons slot (right side)
 * @param {boolean}         [props.inline]       - Render inline instead of fixed
 * @param {boolean}         [props.visible]      - Controls render (use for show/hide logic)
 * @param {string}          [props.className]
 *
 * @example
 * // ── USE CASE 1: Unsaved-changes bar (matches screenshot) ────────────
 * const [dirty, setDirty] = useState(false);
 *
 * <ActionFooter
 *   visible={dirty}
 *   message="You have unsaved changes"
 *   actions={
 *     <>
 *       <Button variant="ghost"   onClick={handleDiscard}>Discard</Button>
 *       <Button variant="primary" onClick={handleSave}   loading={saving}>
 *         Save Project
 *       </Button>
 *     </>
 *   }
 * />
 *
 * @example
 * // ── USE CASE 2: Inline footer inside a form card ─────────────────────
 * <FormPanel step={1} title="Project Story">
 *   {/* ...fields... *}
 *   <ActionFooter
 *     inline
 *     visible
 *     message="3 fields need attention"
 *     icon={<AlertCircleIcon size={16} />}
 *     actions={
 *       <Button variant="primary" size="sm">Review</Button>
 *     }
 *   />
 * </FormPanel>
 */
export default function ActionFooter({
    message = "You have unsaved changes",
    icon,
    actions,
    inline = false,
    visible = true,
    className = "",
    ...rest
}) {
    if (!visible) return null;

    return (
        <div
            className={[
                "pui-action-footer",
                inline ? "pui-action-footer--inline" : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            role="status"
            aria-live="polite"
            {...rest}
        >
            {/* Left: icon + message */}
            <div className="pui-action-footer__left">
                <span className="pui-action-footer__icon">
                    {icon || <DiamondIcon />}
                </span>
                <span className="pui-action-footer__message">{message}</span>
            </div>

            {/* Right: action buttons */}
            {actions && (
                <div className="pui-action-footer__actions">{actions}</div>
            )}
        </div>
    );
}