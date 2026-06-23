export default function createFieldId({
    id,
    name,
    label,
    prefix = "form-field",
}) {

    return (
        id ||
        name ||
        `${prefix}-${label
            ?.toLowerCase()
            ?.replace(/\s+/g, "-")}`
    );
}