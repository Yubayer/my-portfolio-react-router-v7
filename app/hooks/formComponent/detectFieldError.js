export default function detectFieldError({
    error,
    showError = true,
}) {

    return (
        Boolean(showError) &&
        typeof error === "string" &&
        error.trim().length > 0
    );
}