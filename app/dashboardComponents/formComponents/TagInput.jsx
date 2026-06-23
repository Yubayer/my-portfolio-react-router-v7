import React, { useState } from "react";

import detectFieldError from "@/hooks/formComponent/detectFieldError";

import FormFieldMessage from "./FormFieldMessage";

/**
 * TagInput Component
 *
 * Enterprise reusable tag input.
 *
 * Features:
 * - Enter add
 * - Comma add
 * - Remove tag
 * - Duplicate prevention
 * - Backspace remove
 *
 * @component
 */
export default function TagInput({

    label = "",

    tags = [],
    setTags,

    placeholder = "Add tag",

    maxTags = 10,

    helperText = "Press enter or comma",

    error = "",
    showError = true,

}) {

    const hasError = detectFieldError({
        error,
        showError,
    });

    const [input, setInput] = useState("");

    const addTag = (value) => {

        const cleanValue = value.trim();

        if (!cleanValue) {
            return;
        }

        if (tags.includes(cleanValue)) {
            return;
        }

        if (tags.length >= maxTags) {
            return;
        }

        if (typeof setTags === "function") {
            setTags([...tags, cleanValue]);
        }

        setInput("");
    };

    const removeTag = (tag) => {

        if (typeof setTags === "function") {
            setTags(
                tags.filter((item) => item !== tag)
            );
        }
    };

    const handleKeyDown = (event) => {

        if (
            event.key === "," ||
            event.key === "Enter"
        ) {
            event.preventDefault();
            addTag(input);
        }

        if (
            event.key === "Backspace" &&
            !input &&
            tags.length > 0
        ) {
            removeTag(tags[tags.length - 1]);
        }
    };

    return (
        <div className="form-tag-field">

            {label && (
                <label className="form-label">
                    {label}
                </label>
            )}

            <div className="form-tag-input-wrapper">

                {tags.map((tag) => (
                    <div
                        key={tag}
                        className="form-tag"
                    >
                        {tag}

                        <button
                            type="button"
                            className="form-tag-remove"
                            onClick={() => removeTag(tag)}
                        >
                            ×
                        </button>
                    </div>
                ))}

                <input
                    type="text"
                    value={input}
                    placeholder={placeholder}
                    onChange={(event) =>
                        setInput(event.target.value)
                    }
                    onKeyDown={handleKeyDown}
                    className="form-tag-input"
                />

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

<TagInput
    label="Tech Stack"
    tags={tags}
    setTags={setTags}
    helperText="Press enter to add"
    error={errors.tags}
/>
*/