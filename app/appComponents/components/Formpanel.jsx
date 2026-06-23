/* FILE: components/FormPanel/FormPanel.jsx */
import React, { useState } from "react";
import "./FormPanel.css";

/* ─────────────────────────────────────────────────────────────── */
/*  Low-level form field helpers exported for convenience          */
/* ─────────────────────────────────────────────────────────────── */

/**
 * Field — label + input wrapper with optional hint and error message.
 *
 * @param {Object}          props
 * @param {string}          [props.label]     - Visible label text
 * @param {boolean}         [props.required]  - Adds asterisk to label
 * @param {string}          [props.hint]      - Helper text below input
 * @param {string}          [props.error]     - Validation error message
 * @param {React.ReactNode} props.children    - Input / Select / Textarea
 * @param {string}          [props.className]
 */
export function Field({
    label,
    required = false,
    hint,
    error,
    children,
    className = "",
}) {
    return (
        <div className={`pui-field ${className}`}>
            {label && (
                <label className={`pui-field-label ${required ? "pui-field-label--required" : ""}`}>
                    {label}
                </label>
            )}
            {children}
            {hint && !error && <span className="pui-field-hint">{hint}</span>}
            {error && (
                <span className="pui-field-hint" style={{ color: "var(--danger)" }}>
                    {error}
                </span>
            )}
        </div>
    );
}

/**
 * Input — styled text input (passes all native props through).
 * @param {Object}  props
 * @param {boolean} [props.error] - Applies error border styling
 */
export function Input({ error = false, className = "", ...rest }) {
    return (
        <input
            className={[
                "pui-input",
                error ? "pui-input--error" : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            {...rest}
        />
    );
}

/**
 * Textarea — styled multi-line input.
 * @param {Object}  props
 * @param {boolean} [props.error]
 */
export function Textarea({ error = false, className = "", ...rest }) {
    return (
        <textarea
            className={[
                "pui-textarea",
                error ? "pui-textarea--error" : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            {...rest}
        />
    );
}

/**
 * Select — styled native select.
 */
export function Select({ className = "", children, ...rest }) {
    return (
        <select className={`pui-select ${className}`} {...rest}>
            {children}
        </select>
    );
}

/* ─────────────────────────────────────────────────────────────── */
/*  FormPanel                                                       */
/* ─────────────────────────────────────────────────────────────── */

/**
 * FormPanel — numbered section card matching the screenshot style.
 * Wraps a group of form fields with a step badge, title, and optional
 * collapse behaviour.
 *
 * @param {Object}          props
 * @param {number|string}   [props.step]          - Step number, e.g. 1 → renders "01"
 * @param {string}          props.title           - Section heading (UPPERCASED via CSS)
 * @param {React.ReactNode} [props.headerExtra]   - Right slot in the header (badges, toggles)
 * @param {React.ReactNode} props.children        - Form fields
 * @param {boolean}         [props.collapsible]   - Makes panel toggle-able
 * @param {boolean}         [props.defaultOpen]   - Initial open state when collapsible
 * @param {string}          [props.className]
 *
 * @example
 * // ── USE CASE 1: Project story panel (matches screenshot) ─────────────
 * <FormPanel step={1} title="Project Story">
 *   <Field label="Project Title" required>
 *     <Input placeholder="My Awesome Project" />
 *   </Field>
 *   <Field label="Client Name">
 *     <Input placeholder="ABC Company Ltd." />
 *   </Field>
 *   <Field label="Short Description">
 *     <Textarea placeholder="Brief summary…" rows={4} />
 *   </Field>
 * </FormPanel>
 *
 * @example
 * // ── USE CASE 2: Collapsible project details panel ────────────────────
 * <FormPanel step={5} title="Project Details" collapsible defaultOpen>
 *   <Field label="Category">
 *     <Select defaultValue="react">
 *       <option value="react">React Application</option>
 *       <option value="shopify">Shopify Theme</option>
 *       <option value="api">REST API</option>
 *     </Select>
 *   </Field>
 *   <Field label="Your Role">
 *     <Input placeholder="Full Stack Developer" />
 *   </Field>
 * </FormPanel>
 */
export default function FormPanel({
    step,
    title,
    headerExtra,
    children,
    collapsible = false,
    defaultOpen = true,
    className = "",
    ...rest
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    /* Format step number: 1 → "01" */
    const stepLabel =
        step !== undefined
            ? String(step).padStart(2, "0")
            : null;

    /* If not collapsible, body is always visible */
    const bodyVisible = !collapsible || isOpen;

    return (
        <section
            className={[
                "pui-form-panel",
                collapsible && isOpen ? "pui-form-panel--open" : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            {...rest}
        >
            {/* Header */}
            <div className="pui-form-panel__header">
                {stepLabel && (
                    <span className="pui-form-panel__step" aria-hidden="true">
                        {stepLabel}
                    </span>
                )}
                <h2 className="pui-form-panel__title">{title}</h2>

                {(headerExtra || collapsible) && (
                    <div className="pui-form-panel__header-extra">
                        {headerExtra}
                        {collapsible && (
                            <button
                                type="button"
                                className="pui-form-panel__toggle"
                                aria-expanded={isOpen}
                                aria-label={isOpen ? "Collapse section" : "Expand section"}
                                onClick={() => setIsOpen((prev) => !prev)}
                            >
                                {/* Chevron icon */}
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <path
                                        d="M4 6l4 4 4-4"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Body — animated collapse */}
            <div
                className={`pui-form-panel__body-wrap ${!bodyVisible ? "pui-form-panel__body-wrap--closed" : ""}`}
                aria-hidden={!bodyVisible}
            >
                <div className="pui-form-panel__body-inner">
                    <div className="pui-form-panel__body">{children}</div>
                </div>
            </div>
        </section>
    );
}