/**
 * @fileoverview useFormState — generic reusable form state hook
 *
 * Handles form values, dirty tracking, file uploads, and media removal
 * for any admin page. Pass your own `buildState` function to define the shape.
 *
 * @module useFormState
 *
 * @example
 * // 1. Define your page's state shape
 * function buildSettingsState(data) {
 *     return {
 *         siteName:    str(data?.siteName),
 *         maintenance: bool(data?.maintenance),
 *         maxUsers:    num(data?.maxUsers),
 *         tags:        arr(data?.tags, []),
 *         meta: {
 *             title:       str(data?.meta?.title),
 *             description: str(data?.meta?.description),
 *         },
 *     };
 * }
 *
 * // 2. Use the hook in your component
 * export default function SettingsPage() {
 *     const { settings } = useLoaderData();
 *
 *     const {
 *         form,
 *         isDirty,
 *         setField,
 *         setNested,
 *         setListItem,
 *         addListItem,
 *         removeListItem,
 *         files,
 *         setFileFor,
 *         removed,
 *         removeMedia,
 *         reset,
 *         syncSaved,
 *     } = useFormState(settings, buildSettingsState);
 *
 *     const handleSubmit = () => {
 *         const data = new FormData();
 *         data.append("siteName",    form.siteName);
 *         data.append("maintenance", form.maintenance);
 *         data.append("maxUsers",    form.maxUsers);
 *         data.append("meta",        JSON.stringify(form.meta));
 *         if (files.logo?.[0]) data.append("logo", files.logo[0]);
 *         data.append("removedMedia", JSON.stringify(removed));
 *         fetcher.submit(data, { method: "POST", encType: "multipart/form-data" });
 *     };
 *
 *     // After successful save:
 *     // syncSaved(freshDataFromServer); → isDirty resets to false
 *
 *     return (
 *         <>
 *             <TextField
 *                 value={form.siteName}
 *                 setValue={v => setField("siteName", v)}
 *             />
 *             <TextField
 *                 value={form.meta.title}
 *                 setValue={v => setNested("meta", "title", v)}
 *             />
 *             <ImagePickerField
 *                 value={files.logo ?? []}
 *                 setValue={setFileFor("logo")}
 *                 previewUrl={form.logoUrl}
 *                 onPreviewRemove={() => removeMedia("logoUrl")}
 *             />
 *             <Button disabled={!isDirty} onClick={handleSubmit}>Save</Button>
 *             <Button onClick={reset}>Discard</Button>
 *         </>
 *     );
 * }
 */

import { useState, useMemo, useCallback } from "react";

// ─────────────────────────────────────────────────────────────
// Normalize helpers
// ─────────────────────────────────────────────────────────────

/**
 * Coerces null / undefined to an empty string.
 * Use this for every string field inside `buildState` so form
 * values are always strings — never null — which keeps isDirty
 * comparisons reliable.
 *
 * @param {string | null | undefined} v - Raw value from the server
 * @returns {string} The value, or `""` if null/undefined
 *
 * @example
 * str(profile?.name)      // "Jobayer Hossain"
 * str(profile?.phone)     // "" (when null)
 * str(undefined)          // ""
 */
export const str = (v) => v ?? "";

/**
 * Coerces null / undefined to `false`.
 * Use for every boolean field inside `buildState`.
 *
 * @param {boolean | null | undefined} v - Raw value from the server
 * @returns {boolean} The value, or `false` if null/undefined
 *
 * @example
 * bool(profile?.availableForWork)   // true
 * bool(null)                        // false
 * bool(undefined)                   // false
 */
export const bool = (v) => v ?? false;

/**
 * Coerces null / undefined to `""`, and converts numbers to strings.
 * Use for number fields that are stored in form state as strings
 * (e.g. inside `<input type="number">`), so isDirty comparisons
 * work correctly without manual casting.
 *
 * @param {number | null | undefined} v - Raw numeric value from the server
 * @returns {string} Stringified number, or `""` if null/undefined
 *
 * @example
 * num(profile?.yearsOfExperience)   // "3"
 * num(0)                            // "0"
 * num(null)                         // ""
 * num(undefined)                    // ""
 */
export const num = (v) => (v == null ? "" : String(v));

/**
 * Returns `v` if it is a non-empty array, otherwise returns `fallback`.
 * Use for array fields inside `buildState` to guarantee a safe default
 * when the server returns null or an empty list.
 *
 * @template T
 * @param {T[] | null | undefined} v       - Raw array from the server
 * @param {T[]}                    fallback - Default array to use when v is absent
 * @returns {T[]} The array, or `fallback` if v is null/undefined/empty
 *
 * @example
 * arr(profile?.heroStats, [{ value: "3+", label: "Years Experience", suffix: "" }])
 * arr(null,  [])   // []
 * arr([],    [])   // []
 * arr([{…}], [])   // [{…}]  ← original array returned as-is
 */
export const arr = (v, fallback) =>
    Array.isArray(v) && v.length > 0 ? v : fallback;

// ─────────────────────────────────────────────────────────────
// Core hook
// ─────────────────────────────────────────────────────────────

/**
 * @typedef {Object} UseFormStateReturn
 *
 * @property {Object}   form             - Live form values. Always reflects the latest user edits.
 * @property {boolean}  isDirty          - True when form differs from the last saved snapshot,
 *                                         or when any file has been selected / any media removed.
 * @property {Object}   snapshot         - The baseline form values we compare against for isDirty.
 *                                         Only updates when `syncSaved` is called.
 *
 * @property {function} setField         - Update a top-level scalar field.
 *                                         @param {string} key   - Field name, e.g. `"name"`
 *                                         @param {*}      value - New value
 *
 * @property {function} setNested        - Update a field inside a nested object (one level deep).
 *                                         @param {string} parent - Parent key, e.g. `"socialLinks"`
 *                                         @param {string} key    - Nested key, e.g. `"github"`
 *                                         @param {*}      value  - New value
 *
 * @property {function} setListItem      - Update one field of one item inside an array.
 *                                         @param {string} listKey - Array field name, e.g. `"heroStats"`
 *                                         @param {number} index   - Zero-based index of the item
 *                                         @param {string} field   - Field on the item, e.g. `"label"`
 *                                         @param {*}      value   - New value
 *
 * @property {function} addListItem      - Append a new item to an array field.
 *                                         @param {string} listKey   - Array field name
 *                                         @param {Object} emptyItem - The blank object to append
 *
 * @property {function} removeListItem   - Remove an item from an array field by index.
 *                                         @param {string} listKey - Array field name
 *                                         @param {number} index   - Zero-based index to remove
 *
 * @property {Object}   files            - Map of selected File arrays, keyed by slot name.
 *                                         e.g. `{ avatar: [File], banner: [], resume: [File] }`
 *
 * @property {function} setFileFor       - Returns a stable setter for a specific file slot.
 *                                         Pass the returned function directly to an ImagePickerField
 *                                         or FilePickerField `setValue` prop.
 *                                         @param  {string}   slotKey - Slot name, e.g. `"avatar"`
 *                                         @returns {function} Setter: `(files: File[]) => void`
 *
 * @property {Object}   removed          - Tracks which URL fields were explicitly cleared by the user.
 *                                         e.g. `{ avatarUrl: true, bannerUrl: false }`
 *                                         The action reads this to set those DB fields to null.
 *
 * @property {function} removeMedia      - Clears a media preview URL from `form` and marks it
 *                                         in `removed` so the action nulls it in the DB.
 *                                         @param {string} urlField - e.g. `"avatarUrl"`
 *
 * @property {function} reset            - Discards all unsaved changes. Resets `form` to the
 *                                         current snapshot, clears all file selections and
 *                                         removed-media flags. isDirty becomes false.
 *
 * @property {function} syncSaved        - Call after a successful save with the fresh server data.
 *                                         Updates the snapshot so isDirty resets to false, and
 *                                         syncs `form` to the new server values.
 *                                         @param {Object} newServerData - Fresh data from the server
 */

/**
 * Generic form state hook for admin pages.
 *
 * Manages form values, dirty tracking, file inputs, and media removal
 * without tying you to a specific data shape. Pass your own `buildState`
 * function to define the form's structure.
 *
 * isDirty is computed with a single `JSON.stringify` comparison against
 * the saved snapshot, so adding new fields to `buildState` is automatically
 * tracked — no manual comparison list to maintain.
 *
 * @param {Object}   serverData  - Raw data from the loader (e.g. `profile`, `settings`)
 * @param {function} buildState  - Pure function that maps serverData → clean form shape.
 *                                 Must be stable (defined outside the component or wrapped
 *                                 in useCallback) to avoid unnecessary re-renders.
 *                                 @param {Object} data - The server data
 *                                 @returns {Object} Clean form state object
 *
 * @returns {UseFormStateReturn}
 *
 * @example
 * // ─── Minimal example ─────────────────────────────────────────
 *
 * function buildState(data) {
 *     return {
 *         title:    str(data?.title),
 *         archived: bool(data?.archived),
 *     };
 * }
 *
 * const { form, isDirty, setField, reset } = useFormState(serverData, buildState);
 *
 * <TextField value={form.title} setValue={v => setField("title", v)} />
 * <Button disabled={!isDirty} onClick={reset}>Discard</Button>
 *
 *
 * @example
 * // ─── Full example with all features ──────────────────────────
 *
 * function buildProfileState(profile) {
 *     return {
 *         name:     str(profile?.name),              // "Jobayer Hossain"
 *         email:    str(profile?.email),             // "jobayer@example.com"
 *         phone:    str(profile?.phone),             // "+880 01700000000"
 *         location: str(profile?.location),          // "Khulna, Bangladesh"
 *         tagline:  str(profile?.tagline),           // "Full-stack developer"
 *         bio:      str(profile?.bio),               // "<p>About me...</p>"
 *
 *         availableForWork: bool(profile?.availableForWork),  // true
 *         openToRemote:     bool(profile?.openToRemote),      // false
 *         preferredContact: str(profile?.preferredContact || "email"),
 *
 *         yearsOfExperience: num(profile?.yearsOfExperience), // "3"
 *         projectsCompleted: num(profile?.projectsCompleted), // "40"
 *         clientsServed:     num(profile?.clientsServed),     // "25"
 *
 *         socialLinks: {
 *             github:   str(profile?.socialLinks?.github),    // "https://github.com/jobayer"
 *             linkedin: str(profile?.socialLinks?.linkedin),  // "https://linkedin.com/in/jobayer"
 *             twitter:  str(profile?.socialLinks?.twitter),   // "https://twitter.com/jobayer"
 *             website:  str(profile?.socialLinks?.website),   // "https://jobayer.dev"
 *         },
 *
 *         heroStats: arr(profile?.heroStats, [
 *             { value: "3+", label: "Years Experience", suffix: "" },
 *         ]),
 *
 *         avatarUrl:  str(profile?.avatarUrl),   // "https://cdn.example.com/avatars/me.jpg"
 *         bannerUrl:  str(profile?.bannerUrl),   // "https://cdn.example.com/banners/hero.jpg"
 *         ogImageUrl: str(profile?.ogImageUrl),  // "https://cdn.example.com/og/profile.jpg"
 *         resumeUrl:  str(profile?.resumeUrl),   // "https://cdn.example.com/resumes/cv.pdf"
 *     };
 * }
 *
 * export default function ProfilePage() {
 *     const { profile } = useLoaderData();
 *     const fetcher = useFetcher();
 *
 *     const {
 *         form,               // live form values
 *         isDirty,            // true when unsaved changes exist
 *         snapshot,           // last-saved baseline (rarely needed directly)
 *         setField,           // setField("name", "Jobayer")
 *         setNested,          // setNested("socialLinks", "github", "https://github.com/jobayer")
 *         setListItem,        // setListItem("heroStats", 0, "label", "Years Experience")
 *         addListItem,        // addListItem("heroStats", { value: "", label: "", suffix: "" })
 *         removeListItem,     // removeListItem("heroStats", 2)
 *         files,              // { avatar: [File], banner: [], og: [], resume: [File] }
 *         setFileFor,         // setFileFor("avatar") → stable setter for that slot
 *         removed,            // { avatarUrl: false, bannerUrl: true, ogImageUrl: false, resumeUrl: false }
 *         removeMedia,        // removeMedia("bannerUrl") → clears preview + marks for DB null
 *         reset,              // reset() → discard all changes
 *         syncSaved,          // syncSaved(freshProfile) → update snapshot after save
 *     } = useFormState(profile, buildProfileState);
 *
 *     const handleSubmit = () => {
 *         const data = new FormData();
 *         data.append("profileId", profile.id);
 *         data.append("name",  form.name);
 *         data.append("email", form.email);
 *         // ... other fields ...
 *         data.append("socialLinks", JSON.stringify(form.socialLinks));
 *         data.append("heroStats",   JSON.stringify(form.heroStats));
 *         data.append("removedMedia", JSON.stringify(removed));
 *         if (files.avatar?.[0])  data.append("avatar",  files.avatar[0]);
 *         if (files.banner?.[0])  data.append("banner",  files.banner[0]);
 *         if (files.resume?.[0])  data.append("resume",  files.resume[0]);
 *         fetcher.submit(data, { method: "POST", encType: "multipart/form-data" });
 *     };
 *
 *     // After successful save:
 *     useEffect(() => {
 *         if (fetcher.state !== "idle" || !fetcher.data) return;
 *         if (fetcher.data.success) syncSaved(fetcher.data.profile);
 *     }, [fetcher.data, fetcher.state]);
 *
 *     return (
 *         <>
 *             <TextField
 *                 value={form.name}
 *                 setValue={v => setField("name", v)}
 *             />
 *             <TextField
 *                 value={form.socialLinks.github}
 *                 setValue={v => setNested("socialLinks", "github", v)}
 *             />
 *             <ImagePickerField
 *                 value={files.avatar ?? []}
 *                 setValue={setFileFor("avatar")}
 *                 previewUrl={form.avatarUrl}
 *                 onPreviewRemove={() => removeMedia("avatarUrl")}
 *             />
 *             {form.heroStats.map((stat, i) => (
 *                 <div key={i}>
 *                     <TextField
 *                         value={stat.value}
 *                         setValue={v => setListItem("heroStats", i, "value", v)}
 *                     />
 *                     <Button onClick={() => removeListItem("heroStats", i)}>Remove</Button>
 *                 </div>
 *             ))}
 *             <Button onClick={() => addListItem("heroStats", { value: "", label: "", suffix: "" })}>
 *                 Add Stat
 *             </Button>
 *             <Button disabled={!isDirty} onClick={handleSubmit}>Save</Button>
 *             <Button onClick={reset}>Discard</Button>
 *         </>
 *     );
 * }
 */
export function useFormState(serverData, buildState) {
    // The live form values — mutates on every user interaction
    const [form, setForm] = useState(() => buildState(serverData));

    // The saved snapshot — only updates when syncSaved() is called
    const [snapshot, setSnapshot] = useState(() => buildState(serverData));

    // File inputs keyed by slot name: { avatar: [File], banner: [], resume: [File] }
    const [files, setFiles] = useState({});

    // Tracks which URL fields the user explicitly cleared:
    // { avatarUrl: false, bannerUrl: true, ogImageUrl: false, resumeUrl: false }
    const [removed, setRemoved] = useState({});

    // ── isDirty ────────────────────────────────────────────────
    // Single JSON.stringify covers the entire form tree.
    // File and removed-media state live outside `form` so need
    // their own checks.

    const isDirty = useMemo(() => {
        const hasFile = Object.values(files).some(a => a?.length > 0);
        const hasRemoved = Object.values(removed).some(Boolean);
        if (hasFile || hasRemoved) return true;
        return JSON.stringify(form) !== JSON.stringify(snapshot);
    }, [form, snapshot, files, removed]);

    // ── Field setters ──────────────────────────────────────────

    /**
     * Update a top-level scalar field.
     *
     * @param {string} key   - Field name in `form`, e.g. `"name"`, `"bio"`, `"availableForWork"`
     * @param {*}      value - New value
     *
     * @example
     * setField("name", "Jobayer Hossain")
     * setField("availableForWork", true)
     * setField("yearsOfExperience", "3")
     */
    const setField = useCallback((key, value) => {
        setForm(prev => ({ ...prev, [key]: value }));
    }, []);

    /**
     * Update a field inside a nested object (one level deep).
     * Works for any object field — `socialLinks`, `meta`, `address`, etc.
     *
     * @param {string} parent - Parent key in `form`, e.g. `"socialLinks"`, `"meta"`
     * @param {string} key    - Nested key to update, e.g. `"github"`, `"title"`
     * @param {*}      value  - New value
     *
     * @example
     * setNested("socialLinks", "github",   "https://github.com/jobayer")
     * setNested("socialLinks", "linkedin", "https://linkedin.com/in/jobayer")
     * setNested("meta",        "title",    "Jobayer Hossain — Developer")
     */
    const setNested = useCallback((parent, key, value) => {
        setForm(prev => ({
            ...prev,
            [parent]: { ...prev[parent], [key]: value },
        }));
    }, []);

    /**
     * Update one field of one item inside an array field.
     *
     * @param {string} listKey - Array field name in `form`, e.g. `"heroStats"`, `"tags"`
     * @param {number} index   - Zero-based index of the item to update
     * @param {string} field   - Field on that item to update, e.g. `"label"`, `"value"`
     * @param {*}      value   - New value
     *
     * @example
     * setListItem("heroStats", 0, "value", "5+")
     * setListItem("heroStats", 0, "label", "Years Experience")
     * setListItem("heroStats", 1, "suffix", "k")
     */
    const setListItem = useCallback((listKey, index, field, value) => {
        setForm(prev => {
            const next = [...prev[listKey]];
            next[index] = { ...next[index], [field]: value };
            return { ...prev, [listKey]: next };
        });
    }, []);

    /**
     * Append a new blank item to an array field.
     *
     * @param {string} listKey   - Array field name in `form`, e.g. `"heroStats"`
     * @param {Object} emptyItem - The blank object to append (spread-cloned before adding)
     *
     * @example
     * addListItem("heroStats", { value: "", label: "", suffix: "" })
     * addListItem("tags",      { name: "", color: "blue" })
     */
    const addListItem = useCallback((listKey, emptyItem) => {
        setForm(prev => ({
            ...prev,
            [listKey]: [...prev[listKey], { ...emptyItem }],
        }));
    }, []);

    /**
     * Remove one item from an array field by index.
     *
     * @param {string} listKey - Array field name in `form`, e.g. `"heroStats"`
     * @param {number} index   - Zero-based index of the item to remove
     *
     * @example
     * removeListItem("heroStats", 2)   // removes the third stat
     * removeListItem("tags", 0)        // removes the first tag
     */
    const removeListItem = useCallback((listKey, index) => {
        setForm(prev => ({
            ...prev,
            [listKey]: prev[listKey].filter((_, i) => i !== index),
        }));
    }, []);

    // ── File helpers ───────────────────────────────────────────

    /**
     * Returns a stable setter function for a specific file input slot.
     * Pass the result directly to `ImagePickerField` or `FilePickerField`
     * as the `setValue` prop — no wrapper arrow function needed.
     *
     * @param  {string}   slotKey - Slot name to key the files under, e.g. `"avatar"`, `"banner"`, `"resume"`
     * @returns {function}        Setter: `(selectedFiles: File[]) => void`
     *
     * @example
     * // In JSX:
     * <ImagePickerField setValue={setFileFor("avatar")} value={files.avatar ?? []} />
     * <ImagePickerField setValue={setFileFor("banner")} value={files.banner ?? []} />
     * <FilePickerField  setValue={setFileFor("resume")} value={files.resume ?? []} />
     *
     * // Then in handleSubmit:
     * if (files.avatar?.[0]) data.append("avatar", files.avatar[0]);
     * if (files.banner?.[0]) data.append("banner", files.banner[0]);
     * if (files.resume?.[0]) data.append("resume", files.resume[0]);
     */
    const setFileFor = useCallback((slotKey) => (value) => {
        setFiles(prev => ({ ...prev, [slotKey]: value }));
    }, []);

    /**
     * Clear a media preview URL from `form` and flag it in `removed`
     * so the action knows to set that DB column to null on next save.
     *
     * @param {string} urlField - The form field holding the URL, e.g. `"avatarUrl"`, `"bannerUrl"`
     *
     * @example
     * // In JSX:
     * <ImagePickerField
     *     previewUrl={form.avatarUrl}
     *     onPreviewRemove={() => removeMedia("avatarUrl")}
     * />
     * <ImagePickerField
     *     previewUrl={form.bannerUrl}
     *     onPreviewRemove={() => removeMedia("bannerUrl")}
     * />
     * <FilePickerField
     *     previewUrl={form.resumeUrl}
     *     onPreviewRemove={() => removeMedia("resumeUrl")}
     * />
     *
     * // In the action, read the flag:
     * const removedMap = JSON.parse(formData.get("removedMedia"));
     * // { avatarUrl: true, bannerUrl: false, ogImageUrl: false, resumeUrl: false }
     * for (const [field, wasRemoved] of Object.entries(removedMap)) {
     *     if (wasRemoved && !update[field]) update[field] = null;
     * }
     */
    const removeMedia = useCallback((urlField) => {
        setField(urlField, "");
        setRemoved(prev => ({ ...prev, [urlField]: true }));
    }, [setField]);

    // ── Reset & sync ───────────────────────────────────────────

    /**
     * Discard all unsaved changes.
     * Resets `form` back to the current snapshot, clears all selected
     * files, and clears all removed-media flags. isDirty becomes false.
     *
     * @example
     * <Button onClick={reset}>Discard</Button>
     *
     * // Also used in SaveBar:
     * <SaveBar onSecondary={reset} onPrimary={handleSubmit} />
     */
    const reset = useCallback(() => {
        setForm(snapshot);
        setFiles({});
        setRemoved({});
    }, [snapshot]);

    /**
     * Call this after a successful save with the fresh data returned by the server.
     * Updates the snapshot so isDirty resets to false, syncs form to the new
     * server values, and clears all file selections and removed-media flags.
     *
     * @param {Object} newServerData - Fresh data from the server response
     *
     * @example
     * useEffect(() => {
     *     if (fetcher.state !== "idle" || !fetcher.data) return;
     *     const { success, profile: saved } = fetcher.data;
     *     if (success) {
     *         syncSaved(saved);  // ← isDirty → false, snapshot updated
     *         toast.success({ title: "Saved!" });
     *     }
     * }, [fetcher.data, fetcher.state]);
     */
    const syncSaved = useCallback((newServerData) => {
        const next = buildState(newServerData);
        setSnapshot(next);
        setForm(next);
        setFiles({});
        setRemoved({});
    }, [buildState]);

    // ─────────────────────────────────────────────────────────
    return {
        // State
        form,
        isDirty,
        snapshot,
        // Scalar setters
        setField,
        setNested,
        // Array setters
        setListItem,
        addListItem,
        removeListItem,
        // File management
        files,
        setFileFor,
        removed,
        removeMedia,
        // Lifecycle
        reset,
        syncSaved,
    };
}