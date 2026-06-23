import React from "react";

import detectFieldError from "@/hooks/formComponent/detectFieldError";

import FormFieldMessage from "./FormFieldMessage";

/**
 * CheckboxField Component
 *
 * Enterprise reusable checkbox.
 *
 * @component
 */
export default function CheckboxField({

    label = "",

    checked = false,

    setChecked,
    onChange,

    disabled = false,

    helperText = "",

    error = "",
    showError = true,

}) {

    const hasError = detectFieldError({
        error,
        showError,
    });

    const handleChange = (event) => {

        const nextChecked = event.target.checked;

        if (typeof setChecked === "function") {
            setChecked(nextChecked);
        }

        if (typeof onChange === "function") {
            onChange(nextChecked, event);
        }
    };

    return (
        <div className="form-checkbox-field">

            <label className="form-check-item">

                <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={handleChange}
                    className="form-check-input"
                />

                <span className="form-check-label">
                    {label}
                </span>

            </label>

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

<CheckboxField
    label="Accept Terms"
    checked={acceptTerms}
    setChecked={setAcceptTerms}
    error={errors.acceptTerms}
/>
*/