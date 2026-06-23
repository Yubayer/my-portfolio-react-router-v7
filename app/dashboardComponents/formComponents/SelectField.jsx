import React from "react";

import useFormField from "@/hooks/formComponent/useFormField";

import FormFieldMessage from "./FormFieldMessage";

/**
 * SelectField Component
 *
 * Enterprise reusable select component.
 *
 * @component
 */
export default function SelectField({

    label = "",

    value = "",
    setValue,
    onChange,

    options = [],

    placeholder = "Select option",

    name = "",
    id,

    required = false,

    disabled = false,

    helperText = "",

    error = "",
    showError = true,

    className = "",
    inputClassName = "",
    labelClassName = "",

}) {

    const {
        inputId,
        hasError,
    } = useFormField({

        id,
        name,
        label,

        prefix: "form-select-field",

        error,
        showError,
    });

    const handleSelect = (event) => {

        const nextValue = event.target.value;

        if (typeof setValue === "function") {
            setValue(nextValue);
        }

        if (typeof onChange === "function") {
            onChange(nextValue, event);
        }
    };

    return (
        <div
            className={`
                form-select-field
                ${className}
            `}
        >

            {/* Label */}
            {label && (
                <label
                    htmlFor={inputId}
                    className={`
                        form-select-field-label
                        ${labelClassName}
                    `}
                >
                    {label}

                    {required && (
                        <span className="form-select-field-required">
                            *
                        </span>
                    )}
                </label>
            )}

            {/* Select */}
            <select
                id={inputId}
                name={name}
                value={value}
                disabled={disabled}
                required={required}
                onChange={handleSelect}
                aria-invalid={hasError}
                aria-required={required}
                aria-disabled={disabled}
                className={`
                    form-select-field-input

                    ${hasError
                        ? "form-select-field-input-error"
                        : ""
                    }

                    ${disabled
                        ? "form-select-field-input-disabled"
                        : ""
                    }

                    ${inputClassName}
                `}
            >

                <option value="">
                    {placeholder}
                </option>

                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}

            </select>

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

<SelectField
    label="Category"
    value={category}
    setValue={setCategory}
    options={[
        {
            label: "Technology",
            value: "technology",
        },
        {
            label: "Business",
            value: "business",
        },
    ]}
    error={errors.category}
/>
*/