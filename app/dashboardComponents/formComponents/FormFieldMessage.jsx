import React from "react";

export default function FormFieldMessage({
    hasError,
    helperText,
    error,
}) {

    return (
        <>
            {!hasError && helperText && (
                <small className="form-field-helper-text">
                    {helperText}
                </small>
            )}

            {hasError && (
                <small
                    className="form-field-error-text"
                    role="alert"
                >
                    {error}
                </small>
            )}
        </>
    );
}