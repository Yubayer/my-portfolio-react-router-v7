import createFieldId from "./createFieldId";
import detectFieldError from "./detectFieldError";

export default function useFormField({
    id,
    name,
    label,
    prefix,

    error,
    showError,

    setValue,
    onChange,
}) {

    const inputId = createFieldId({
        id,
        name,
        label,
        prefix,
    });

    const hasError = detectFieldError({
        error,
        showError,
    });

    const handleChange = (event) => {

        const nextValue = event.target.value;

        if (typeof setValue === "function") {
            setValue(nextValue);
        }

        if (typeof onChange === "function") {
            onChange(nextValue, event);
        }
    };

    return {
        inputId,
        hasError,
        handleChange,
    };
}