/**
 * @file ConfirmDialog.jsx
 * @description Modal dialog for destructive or important confirmations.
 * Supports danger / warning / info / success variants, loading state during
 * async confirm, custom body slot, and Escape-to-close.
 */

import { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import './ConfirmDialog.css';

// ── Example 1: Delete project confirmation ───────────────────────
// const [open, setOpen] = useState(false);
// const [deleting, setDeleting] = useState(false);
//
// async function handleDelete() {
//   setDeleting(true);
//   await deleteProject(project.id);
//   setDeleting(false);
//   setOpen(false);
// }
//
// <Button variant="danger" onClick={() => setOpen(true)}>Delete Project</Button>
// <ConfirmDialog
//   open={open}
//   variant="danger"
//   title="Delete this project?"
//   message="This will permanently remove all case studies, media, and project data. This action cannot be undone."
//   confirmLabel="Yes, delete project"
//   loading={deleting}
//   onConfirm={handleDelete}
//   onCancel={() => setOpen(false)}
// />

// ── Example 2: Discard unsaved changes ───────────────────────────
// <ConfirmDialog
//   open={showDiscard}
//   variant="warning"
//   title="Discard unsaved changes?"
//   message="You have unsaved edits. If you leave now, your changes will be lost."
//   confirmLabel="Discard changes"
//   cancelLabel="Keep editing"
//   onConfirm={() => { router.push('/projects'); }}
//   onCancel={() => setShowDiscard(false)}
// />

const ICONS = {
    danger: '🗑',
    warning: '⚠️',
    info: 'ℹ',
    success: '✓',
};

/**
 * @typedef {'danger'|'warning'|'info'|'success'} DialogVariant
 */

/**
 * ConfirmDialog — accessible modal for confirmations.
 *
 * @param {object}          props
 * @param {boolean}         props.open             Controls visibility.
 * @param {DialogVariant}   [props.variant='danger'] Color / icon style.
 * @param {string}          props.title            Dialog heading text.
 * @param {string}          [props.message]        Body message (plain text).
 * @param {React.ReactNode} [props.icon]           Custom icon (overrides default).
 * @param {React.ReactNode} [props.children]       Custom body slot (replaces message).
 * @param {string}          [props.confirmLabel='Confirm'] Primary button label.
 * @param {string}          [props.cancelLabel='Cancel']   Secondary button label.
 * @param {boolean}         [props.loading=false]  Shows spinner on confirm button.
 * @param {Function}        props.onConfirm        Called when confirm is clicked.
 * @param {Function}        props.onCancel         Called when cancel / overlay is clicked.
 */
export function ConfirmDialog({
    open,
    variant = 'danger',
    title,
    message,
    icon,
    children,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    loading = false,
    onConfirm,
    onCancel,
}) {
    /* Close on Escape key */
    const handleKeyDown = useCallback((e) => {
        if (e.key === 'Escape' && !loading) onCancel?.();
    }, [loading, onCancel]);

    useEffect(() => {
        if (!open) return;
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [open, handleKeyDown]);

    /* Prevent body scroll while open */
    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [open]);

    if (!open) return null;

    /* Determine confirm button variant */
    const confirmBtnVariant = variant === 'danger'
        ? 'danger'
        : variant === 'success'
            ? 'success'
            : 'primary';

    const dialog = (
        <div
            className="dialog-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            onClick={(e) => { if (e.target === e.currentTarget && !loading) onCancel?.(); }}
        >
            <div className="dialog-box">
                {/* Header */}
                <div className="dialog__head">
                    <div className={`dialog__icon dialog__icon--${variant}`} aria-hidden="true">
                        {icon ?? ICONS[variant]}
                    </div>
                    <p id="dialog-title" className="dialog__title">{title}</p>
                    {message && <p className="dialog__message">{message}</p>}
                </div>

                {/* Optional custom body */}
                {children && <div className="dialog__body">{children}</div>}

                {/* Footer actions */}
                <div className="dialog__foot">
                    <Button variant="ghost" size="md" onClick={onCancel} disabled={loading}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={confirmBtnVariant}
                        size="md"
                        loading={loading}
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </div>
    );

    /* Render into document.body so it sits above all other content */
    return createPortal(dialog, document.body);
}

export default ConfirmDialog;