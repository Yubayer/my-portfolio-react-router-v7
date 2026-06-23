import React from "react";

import useFormField from "@/hooks/formComponent/useFormField";

import FormFieldMessage from "./FormFieldMessage";

/**
 * TextArea Component
 *
 * Enterprise reusable textarea component
 * with validation, helper text,
 * disabled/readonly states,
 * accessibility support,
 * and keyboard interaction support.
 *
 * @component
 *
 * @param {Object} props
 *
 * @param {string} [props.label]
 * Field label.
 *
 * @param {string} [props.value]
 * Controlled textarea value.
 *
 * @param {(value: string) => void} [props.setValue]
 * Direct value setter.
 *
 * @param {(value: string, event: React.ChangeEvent<HTMLTextAreaElement>) => void} [props.onChange]
 * Change callback.
 *
 * @param {string} [props.placeholder]
 * Placeholder text.
 *
 * @param {number} [props.rows=6]
 * Textarea rows.
 *
 * @param {string} [props.name]
 * Native name attribute.
 *
 * @param {string} [props.id]
 * Native id attribute.
 *
 * @param {boolean} [props.required=false]
 * Required field.
 *
 * @param {boolean} [props.disabled=false]
 * Disabled state.
 *
 * @param {boolean} [props.readOnly=false]
 * Readonly state.
 *
 * @param {number} [props.maxLength]
 * Maximum length.
 *
 * @param {number} [props.minLength]
 * Minimum length.
 *
 * @param {boolean} [props.autoFocus=false]
 * Auto focus.
 *
 * @param {string} [props.helperText]
 * Helper text.
 *
 * @param {string} [props.error]
 * Error message.
 *
 * @param {boolean} [props.showError=true]
 * Toggle error visibility.
 */
export default function TextArea({

    label = "",

    value = "",
    setValue,
    onChange,

    placeholder = "",

    rows = 6,

    name = "",
    id,

    required = false,

    disabled = false,
    readOnly = false,

    maxLength,
    minLength,

    autoFocus = false,

    helperText = "",

    error = "",
    showError = true,

    className = "",
    inputClassName = "",
    labelClassName = "",

    onBlur,
    onFocus,
    onKeyDown,

}) {

    const {
        inputId,
        hasError,
        handleChange,
    } = useFormField({

        id,
        name,
        label,

        prefix: "form-text-area",

        error,
        showError,

        setValue,
        onChange,
    });

    return (
        <div
            className={`
                form-text-area
                ${className}
            `}
        >

            {/* Label */}
            {label && (
                <label
                    htmlFor={inputId}
                    className={`
                        form-text-area-label
                        ${labelClassName}
                    `}
                >

                    {label}

                    {required && (
                        <span className="form-text-area-required">
                            *
                        </span>
                    )}

                </label>
            )}

            {/* Textarea */}
            <textarea
                id={inputId}
                name={name}
                value={value}
                rows={rows}
                onChange={handleChange}
                placeholder={placeholder}
                disabled={disabled}
                readOnly={readOnly}
                required={required}
                maxLength={maxLength}
                minLength={minLength}
                autoFocus={autoFocus}
                onBlur={onBlur}
                onFocus={onFocus}
                onKeyDown={onKeyDown}
                aria-invalid={hasError}
                aria-required={required}
                aria-disabled={disabled}
                aria-readonly={readOnly}
                className={`
                    form-text-area-input

                    ${hasError
                        ? "form-text-area-input-error"
                        : ""
                    }

                    ${disabled
                        ? "form-text-area-input-disabled"
                        : ""
                    }

                    ${readOnly
                        ? "form-text-area-input-readonly"
                        : ""
                    }

                    ${inputClassName}
                `}
            />

            {/* Helper / Error */}
            <FormFieldMessage
                hasError={hasError}
                helperText={helperText}
                error={error}
            />

        </div>
    );
}

/*
USE CASE EXAMPLE

<TextArea
    label="Project Description"
    value={description}
    setValue={setDescription}
    placeholder="Write project details..."
    helperText="Minimum 100 characters"
    error={errors.description}
/>
*/