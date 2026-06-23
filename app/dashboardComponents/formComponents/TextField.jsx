import React from "react";

import useFormField from "@/hooks/formComponent/useFormField";

import FormFieldMessage from "./FormFieldMessage";

/**
 * TextField Component
 *
 * Enterprise dashboard-ready reusable input component
 * with validation, helper text, error handling,
 * disabled/readonly states, and accessibility support.
 *
 * @component
 */
export default function TextField({

    /* ─────────────────────────────
       Core
    ───────────────────────────── */
    label = "",

    value = "",
    setValue,
    onChange,

    /* ─────────────────────────────
       Native Input
    ───────────────────────────── */
    placeholder = "",
    type = "text",

    name = "",
    id,

    /* ─────────────────────────────
       Validation
    ───────────────────────────── */
    required = false,

    maxLength,
    minLength,

    pattern,

    /* ─────────────────────────────
       State
    ───────────────────────────── */
    disabled = false,
    readOnly = false,

    autoFocus = false,

    /* ─────────────────────────────
       Messages
    ───────────────────────────── */
    helperText = "",

    error = "",
    showError = true,

    /* ─────────────────────────────
       UI
    ───────────────────────────── */
    className = "",
    inputClassName = "",
    labelClassName = "",

    /* ─────────────────────────────
       Events
    ───────────────────────────── */
    onBlur,
    onFocus,
    onKeyDown,

}) {

    /**
     * Shared form logic
     */
    const {
        inputId,
        hasError,
        handleChange,
    } = useFormField({

        id,
        name,
        label,

        prefix: "form-text-field",

        error,
        showError,

        setValue,
        onChange,
    });

    return (
        <div
            className={`
                form-text-field
                ${className}
            `}
        >

            {/* ─────────────────────────────
                Label
            ───────────────────────────── */}
            {label && (
                <label
                    htmlFor={inputId}
                    className={`
                        form-text-field-label
                        ${labelClassName}
                    `}
                >

                    {label}

                    {required && (
                        <span className="form-text-field-required">
                            *
                        </span>
                    )}

                </label>
            )}

            {/* ─────────────────────────────
                Input
            ───────────────────────────── */}
            <input
                id={inputId}
                name={name}
                type={type}

                value={value}

                onChange={handleChange}

                placeholder={placeholder}

                disabled={disabled}
                readOnly={readOnly}

                required={required}

                maxLength={maxLength}
                minLength={minLength}

                pattern={pattern}

                autoFocus={autoFocus}

                onBlur={onBlur}
                onFocus={onFocus}
                onKeyDown={onKeyDown}

                aria-invalid={hasError}
                aria-required={required}
                aria-disabled={disabled}
                aria-readonly={readOnly}

                className={`
                    form-text-field-input

                    ${hasError
                        ? "form-text-field-input-error"
                        : ""
                    }

                    ${disabled
                        ? "form-text-field-input-disabled"
                        : ""
                    }

                    ${readOnly
                        ? "form-text-field-input-readonly"
                        : ""
                    }

                    ${inputClassName}
                `}
            />

            {/* ─────────────────────────────
                Helper / Error
            ───────────────────────────── */}
            <FormFieldMessage
                hasError={hasError}
                helperText={helperText}
                error={error}
            />

        </div>
    );
}