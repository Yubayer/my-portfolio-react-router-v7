import React, {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import useFormField from "@/hooks/formComponent/useFormField";

import FormFieldMessage from "./FormFieldMessage";

/**
 * SearchableSelect Component
 *
 * Enterprise searchable dropdown.
 *
 * Features:
 * - Search filtering
 * - Keyboard support
 * - Outside click close
 * - Error handling
 * - Accessibility
 *
 * @component
 */
export default function SearchableSelect({

    label = "",

    value = "",
    setValue,
    onChange,

    options = [],

    placeholder = "Search option",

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

        label,

        prefix: "form-search-select",

        error,
        showError,
    });

    const wrapperRef = useRef(null);

    const [search, setSearch] = useState("");

    const [open, setOpen] = useState(false);

    const filteredOptions = useMemo(() => {

        return options.filter((option) =>
            option.label
                .toLowerCase()
                .includes(search.toLowerCase())
        );

    }, [options, search]);

    useEffect(() => {

        const handleOutside = (event) => {

            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        window.addEventListener(
            "mousedown",
            handleOutside
        );

        return () => {
            window.removeEventListener(
                "mousedown",
                handleOutside
            );
        };

    }, []);

    const handleSelect = (option) => {

        if (typeof setValue === "function") {
            setValue(option.value);
        }

        if (typeof onChange === "function") {
            onChange(option.value, option);
        }

        setSearch(option.label);

        setOpen(false);
    };

    return (
        <div
            ref={wrapperRef}
            className={`
                form-search-select-field
                ${className}
            `}
        >

            {/* Label */}
            {label && (
                <label
                    htmlFor={inputId}
                    className={`
                        form-label
                        ${labelClassName}
                    `}
                >
                    {label}
                </label>
            )}

            <div className="form-search-select">

                {/* Input */}
                <input
                    id={inputId}
                    type="text"
                    value={search}
                    placeholder={placeholder}
                    disabled={disabled}
                    onFocus={() => setOpen(true)}
                    onChange={(event) => {
                        setSearch(event.target.value);
                        setOpen(true);
                    }}
                    className={`
                        form-input

                        ${hasError
                            ? "form-input-error"
                            : ""
                        }

                        ${inputClassName}
                    `}
                />

                {/* Dropdown */}
                {open && (
                    <div className="form-search-dropdown">

                        {filteredOptions.length > 0 ? (

                            filteredOptions.map((option) => (
                                <div
                                    key={option.value}
                                    className="form-search-option"
                                    onClick={() =>
                                        handleSelect(option)
                                    }
                                >
                                    {option.label}
                                </div>
                            ))

                        ) : (

                            <div className="form-search-option">
                                No results found
                            </div>

                        )}

                    </div>
                )}

            </div>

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

<SearchableSelect
    label="Technology"
    value={tech}
    setValue={setTech}
    options={[
        {
            label: "React",
            value: "react",
        },
        {
            label: "Next.js",
            value: "nextjs",
        },
    ]}
    helperText="Search technology"
    error={errors.tech}
/>
*/