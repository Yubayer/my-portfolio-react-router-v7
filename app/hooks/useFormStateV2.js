/**
 * @fileoverview useFormState — generic, production-grade form state hook.
 *
 * One small API that handles:
 *   • form values of any shape (scalars, objects, arrays, deeply nested)
 *   • dirty tracking with reliable structural equality
 *   • file uploads & media removal
 *   • validation (manual rules and/or Zod schema)
 *   • touched / blurred / error state
 *   • async submission flow
 *   • list sorting, reordering, and sort-order normalization
 *
 * Object operations and list operations have **full parity at any depth**.
 * Every setter accepts a dot-path, so you can update `form.name` and
 * `form.sections[0].blocks[2].content` with the same API.
 *
 * @module useFormState
 *
 * @example <caption>Minimal</caption>
 * function buildState(data) {
 *     return { title: str(data?.title), archived: bool(data?.archived) };
 * }
 *
 * const { form, isDirty, set, reset } = useFormState(serverData, buildState);
 *
 * <TextField value={form.title} setValue={v => set("title", v)} />
 * <Button disabled={!isDirty} onClick={reset}>Discard</Button>
 *
 * @example <caption>Deeply nested everything</caption>
 * const fs = useFormState(page, buildPageState, {
 *     validate: (form) => {
 *         const errors = {};
 *         if (!form.title) errors.title = "Required";
 *         form.sections.forEach((s, i) => {
 *             if (!s.heading) errors[`sections.${i}.heading`] = "Required";
 *         });
 *         return errors;
 *     },
 *     onSubmit: async (form, { files, removed }) => {
 *         const data = new FormData();
 *         data.append("payload", JSON.stringify(form));
 *         data.append("removedMedia", JSON.stringify(removed));
 *         for (const [slot, list] of Object.entries(files)) {
 *             if (list?.[0]) data.append(slot, list[0]);
 *         }
 *         fetcher.submit(data, { method: "POST", encType: "multipart/form-data" });
 *     },
 * });
 *
 * // Update any scalar — any depth
 * fs.set("title", "Hello")
 * fs.set("seo.og.image.alt", "Cover image")
 *
 * // Add/remove/move items in any list — any depth
 * fs.addItem("sections", { heading: "", blocks: [] })
 * fs.addItem("sections.0.blocks", { type: "text", content: "" })
 * fs.removeItem("sections.0.blocks", 2)
 * fs.moveItem("sections", 2, 0)
 * fs.swapItems("sections.0.blocks", 0, 1)
 * fs.duplicateItem("sections.0.blocks", 1)
 *
 * // Sorting & reordering
 * fs.sortList("faqItems", "sortOrder")              // sort by key ascending
 * fs.sortList("faqItems", "question", "desc")       // sort by key descending
 * fs.reorderList("faqItems", dragFrom, dragTo)      // drag-and-drop reorder
 * fs.normalizeSortOrder("faqItems", "sortOrder")    // re-assign 0,1,2… after reorder
 *
 * // Dynamic object keys
 * fs.setKey("socialLinks", "tiktok", "https://...")
 * fs.deleteKey("socialLinks", "twitter")
 *
 * // Files & media
 * <ImagePickerField
 *     value={fs.files.cover ?? []}
 *     setValue={fs.setFileFor("cover")}
 *     previewUrl={fs.form.coverUrl}
 *     onPreviewRemove={() => fs.removeMedia("coverUrl")}
 * />
 *
 * // Validation in JSX
 * <TextField
 *     value={fs.form.title}
 *     setValue={v => fs.set("title", v)}
 *     onBlur={() => fs.touch("title")}
 *     error={fs.errorFor("title")}
 * />
 *
 * <Button disabled={!fs.isDirty || fs.isSubmitting} onClick={fs.submit}>
 *     {fs.isSubmitting ? "Saving…" : "Save"}
 * </Button>
 */

import { useState, useMemo, useCallback, useRef } from "react";

/* ═════════════════════════════════════════════════════════════
 * Normalize helpers
 * Use inside `buildState` so values have a stable, comparable
 * shape. Prevents null-vs-"" and undefined-vs-0 from tripping
 * the dirty check.
 * ═════════════════════════════════════════════════════════════ */

/**
 * Coerce null/undefined to `""`.
 * @param {string | null | undefined} v
 * @returns {string}
 */
export const str = (v) => v ?? "";

/**
 * Coerce null/undefined to `false`.
 * @param {boolean | null | undefined} v
 * @returns {boolean}
 */
export const bool = (v) => v ?? false;

/**
 * Coerce null/undefined to `""`, numbers to strings.
 * Use for `<input type="number">` bindings.
 * @param {number | string | null | undefined} v
 * @returns {string}
 */
export const num = (v) => (v == null ? "" : String(v));

/**
 * Return `v` if it's a non-empty array, else `fallback`.
 * @template T
 * @param {T[] | null | undefined} v
 * @param {T[]} fallback
 * @returns {T[]}
 */
export const arr = (v, fallback) =>
    Array.isArray(v) && v.length > 0 ? v : fallback;

/* ═════════════════════════════════════════════════════════════
 * Internal utilities — path manipulation & deep equality
 * ═════════════════════════════════════════════════════════════ */

/**
 * Structural deep equality. Handles plain objects, arrays, Dates,
 * NaN, key order, and treats null/undefined as equal.
 * @private
 */
function deepEqual(a, b) {
    if (a === b) return true;
    if (a == null || b == null) return a == null && b == null;
    if (typeof a !== typeof b) return false;
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    if (a instanceof File || b instanceof File) return a === b;
    if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false;
        return true;
    }
    if (typeof a === "object") {
        const ak = Object.keys(a), bk = Object.keys(b);
        if (ak.length !== bk.length) return false;
        for (const k of ak) if (!deepEqual(a[k], b[k])) return false;
        return true;
    }
    if (typeof a === "number" && typeof b === "number") {
        return Number.isNaN(a) && Number.isNaN(b);
    }
    return false;
}

/**
 * Parse a dot-path string into segments. Numeric segments become numbers
 * so arrays index correctly.
 *   "address.geo.lat" → ["address", "geo", "lat"]
 *   "tags.0.name"     → ["tags", 0, "name"]
 *   ["a", 0, "b"]     → ["a", 0, "b"]   (already-parsed input passes through)
 * @private
 */
function parsePath(path) {
    if (Array.isArray(path)) return path;
    if (path == null || path === "") return [];
    return String(path).split(".").map(p => (/^\d+$/.test(p) ? Number(p) : p));
}

/**
 * Immutably get a value at a dot-path. Returns `undefined` if any
 * segment is missing.
 * @private
 */
function getIn(obj, path) {
    const segs = parsePath(path);
    let cur = obj;
    for (const s of segs) {
        if (cur == null) return undefined;
        cur = cur[s];
    }
    return cur;
}

/**
 * Immutably set a value at a dot-path. Clones each container along
 * the way (so React sees new refs); branches not on the path keep
 * their original references.
 * @private
 */
function setInPath(obj, path, value) {
    const segs = parsePath(path);
    if (segs.length === 0) return value;

    const root = Array.isArray(obj) ? [...obj] : { ...obj };
    let cur = root;
    for (let i = 0; i < segs.length - 1; i++) {
        const k = segs[i];
        const nextKey = segs[i + 1];
        const child = cur[k];
        const cloned =
            child == null
                ? (typeof nextKey === "number" ? [] : {})
                : Array.isArray(child) ? [...child] : { ...child };
        cur[k] = cloned;
        cur = cloned;
    }
    cur[segs[segs.length - 1]] = value;
    return root;
}

/**
 * Immutably delete a key/index at a dot-path.
 *  - Object key → property removed.
 *  - Array index → element spliced out (array length shrinks).
 * @private
 */
function deleteInPath(obj, path) {
    const segs = parsePath(path);
    if (segs.length === 0) return obj;

    const root = Array.isArray(obj) ? [...obj] : { ...obj };
    let cur = root;
    for (let i = 0; i < segs.length - 1; i++) {
        const k = segs[i];
        const child = cur[k];
        if (child == null) return root;
        const cloned = Array.isArray(child) ? [...child] : { ...child };
        cur[k] = cloned;
        cur = cloned;
    }
    const last = segs[segs.length - 1];
    if (Array.isArray(cur)) cur.splice(Number(last), 1);
    else delete cur[last];
    return root;
}

/**
 * Immutably update an array at a dot-path with a transform function.
 * The transform receives a shallow copy of the array and may mutate it
 * (push, splice, reverse — whatever) before returning. Returns the new root.
 * @private
 */
function updateArrayAt(obj, path, transform) {
    const segs = parsePath(path);
    if (segs.length === 0) {
        if (!Array.isArray(obj)) throw new Error("updateArrayAt: root is not an array");
        const next = [...obj];
        transform(next);
        return next;
    }
    const current = getIn(obj, segs);
    if (!Array.isArray(current)) {
        throw new Error(`updateArrayAt: value at "${segs.join(".")}" is not an array`);
    }
    const nextArr = [...current];
    transform(nextArr);
    return setInPath(obj, segs, nextArr);
}

/**
 * Normalize a path input (string | array) into a stable string key
 * for use in `errors` / `touched` maps.
 * @private
 */
function pathKey(path) {
    return Array.isArray(path) ? path.join(".") : String(path);
}

/* ═════════════════════════════════════════════════════════════
 * JSDoc typedefs
 * ═════════════════════════════════════════════════════════════ */

/**
 * @typedef {string | Array<string|number>} Path
 *   A dot-path string (`"sections.0.blocks.2.content"`) or an array
 *   of segments (`["sections", 0, "blocks", 2, "content"]`).
 */

/**
 * @typedef {"asc" | "desc"} SortDirection
 *   Sort direction: `"asc"` (default) for ascending, `"desc"` for descending.
 */

/**
 * @typedef {Object} UseFormStateOptions
 *
 * @property {function(Object): Object} [validate]
 *   Sync validator. Receives the live `form`, returns
 *   `{ [path: string]: string }` of errors. Empty = valid.
 *
 *   @example
 *   validate: (form) => {
 *       const errors = {};
 *       if (!form.name) errors.name = "Required";
 *       if (!form.address.city) errors["address.city"] = "Required";
 *       return errors;
 *   }
 *
 * @property {{ safeParse: function }} [schema]
 *   A Zod (or compatible) schema. If present, runs before `validate`.
 *   Errors merge with `validate`'s; `validate` wins on conflicts.
 *
 *   @example
 *   schema: z.object({ name: z.string().min(1), email: z.string().email() })
 *
 * @property {boolean} [validateOnChange=false]
 *   Run validation on every value change. Default off — most apps
 *   prefer showing errors only after blur or submit.
 *
 * @property {function(Object, { files: Object, removed: Object }): (void|Promise<void>)} [onSubmit]
 *   Called by `submit()` once validation passes. If it returns a promise,
 *   `isSubmitting` stays true until it resolves.
 */

/* ═════════════════════════════════════════════════════════════
 * The hook
 * ═════════════════════════════════════════════════════════════ */

/**
 * Generic form state hook.
 *
 * @param {Object} serverData
 *   Raw data (e.g. from a loader). May be `null`/`undefined`.
 *
 * @param {function(Object): Object} buildState
 *   Pure function mapping server data → clean form shape.
 *   Should be defined module-level or wrapped in useCallback.
 *
 * @param {UseFormStateOptions} [options]
 */
export function useFormState(serverData, buildState, options = {}) {
    const {
        validate,
        schema,
        validateOnChange = false,
        onSubmit,
    } = options;

    // Refs so option changes don't recreate callbacks
    const buildStateRef = useRef(buildState);
    const validateRef = useRef(validate);
    const schemaRef = useRef(schema);
    const onSubmitRef = useRef(onSubmit);
    buildStateRef.current = buildState;
    validateRef.current = validate;
    schemaRef.current = schema;
    onSubmitRef.current = onSubmit;

    const [form, setFormState] = useState(() => buildState(serverData));
    const [snapshot, setSnapshot] = useState(() => buildState(serverData));
    const [files, setFiles] = useState({});
    const [removed, setRemoved] = useState({});
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [isSubmitting, setSubmitting] = useState(false);
    const [submitCount, setSubmitCount] = useState(0);

    /* ── Validation core ─────────────────────────────────────── */

    /**
     * Run schema + validate together. Pure — no state mutation.
     * @private
     */
    const runValidation = useCallback((value) => {
        let next = {};
        const sch = schemaRef.current;
        const fn = validateRef.current;

        if (sch?.safeParse) {
            const result = sch.safeParse(value);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    const key = issue.path.join(".");
                    if (!next[key]) next[key] = issue.message;
                }
            }
        }
        if (typeof fn === "function") {
            const extra = fn(value) || {};
            next = { ...next, ...extra };
        }
        return next;
    }, []);

    /** Run validation now and commit errors to state. Returns `isValid`. */
    const validateNow = useCallback(() => {
        const next = runValidation(form);
        setErrors(next);
        return Object.keys(next).length === 0;
    }, [form, runValidation]);

    /**
     * Apply an updater to `form`, optionally re-validating.
     * @private
     */
    const updateForm = useCallback((updater) => {
        setFormState(prev => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            if (validateOnChange) {
                setErrors(runValidation(next));
            }
            return next;
        });
    }, [validateOnChange, runValidation]);

    /* ── Derived state ───────────────────────────────────────── */

    const isDirty = useMemo(() => {
        if (Object.values(files).some(a => a?.length > 0)) return true;
        if (Object.values(removed).some(Boolean)) return true;
        return !deepEqual(form, snapshot);
    }, [form, snapshot, files, removed]);

    const isValid = useMemo(
        () => Object.keys(errors).length === 0,
        [errors],
    );

    /* ─────────────────────────────────────────────────────────
     * GENERAL VALUE OPERATIONS — work at any depth, on any kind
     * of value (scalar, object property, array element).
     * ───────────────────────────────────────────────────────── */

    /**
     * Set any value at any depth.
     * @param {Path} path
     * @param {*} value
     * @example
     * set("title", "Hello")
     * set("address.geo.lat", 22.84)
     * set("sections.0.blocks.2.content", "Updated")
     */
    const set = useCallback((path, value) => {
        updateForm(prev => setInPath(prev, path, value));
    }, [updateForm]);

    /**
     * Get any value at any depth. Returns `undefined` if the path is missing.
     * @param {Path} path
     * @returns {*}
     */
    const get = useCallback((path) => getIn(form, path), [form]);

    /**
     * Delete a key or array index at any depth.
     *   - Object key → property removed.
     *   - Array index → element spliced out (length shrinks).
     * @param {Path} path
     * @example
     * remove("socialLinks.twitter")        // delete a key
     * remove("sections.0.blocks.2")        // remove an array item
     */
    const remove = useCallback((path) => {
        updateForm(prev => deleteInPath(prev, path));
    }, [updateForm]);

    /**
     * Merge a partial object into the value at a path.
     * Default (no path) merges into root.
     * @param {Object} patch
     * @param {Path} [path]
     * @example
     * merge({ name: "X", email: "x@y.z" })
     * merge({ city: "Dhaka" }, "address")
     */
    const merge = useCallback((patch, path) => {
        updateForm(prev => {
            const segs = parsePath(path);
            if (segs.length === 0) return { ...prev, ...patch };
            const current = getIn(prev, segs) || {};
            return setInPath(prev, segs, { ...current, ...patch });
        });
    }, [updateForm]);

    /* ─────────────────────────────────────────────────────────
     * OBJECT-SPECIFIC HELPERS — dynamic keys
     * ───────────────────────────────────────────────────────── */

    /**
     * Set (or add) a key on an object at any depth.
     * Equivalent to `set(parent + "." + key, value)` but reads
     * more naturally when the key is dynamic.
     * @param {Path} parentPath
     * @param {string} key
     * @param {*} value
     * @example
     * setKey("socialLinks", "tiktok", "https://tiktok.com/@me")
     * setKey("sections.0.meta", "lang", "en")
     */
    const setKey = useCallback((parentPath, key, value) => {
        const segs = parsePath(parentPath);
        updateForm(prev => setInPath(prev, [...segs, key], value));
    }, [updateForm]);

    /**
     * Delete a key from an object at any depth.
     * @param {Path} parentPath
     * @param {string} key
     * @example
     * deleteKey("socialLinks", "twitter")
     */
    const deleteKey = useCallback((parentPath, key) => {
        const segs = parsePath(parentPath);
        updateForm(prev => deleteInPath(prev, [...segs, key]));
    }, [updateForm]);

    /* ─────────────────────────────────────────────────────────
     * LIST OPERATIONS — work on arrays at any depth.
     * Each takes the path to the array; index ops take the index
     * as a separate argument so call sites stay readable.
     * ───────────────────────────────────────────────────────── */

    /**
     * Append an item to an array at any depth.
     * Object items are shallow-cloned so the template isn't mutated.
     * @param {Path} listPath
     * @param {*} item
     * @example
     * addItem("tags", { name: "", color: "blue" })
     * addItem("sections.0.blocks", { type: "text", content: "" })
     */
    const addItem = useCallback((listPath, item) => {
        const clone = item && typeof item === "object" && !Array.isArray(item)
            ? { ...item }
            : item;
        updateForm(prev => updateArrayAt(prev, listPath, arr => arr.push(clone)));
    }, [updateForm]);

    /**
     * Insert an item at a specific index.
     * @param {Path} listPath
     * @param {number} index
     * @param {*} item
     * @example
     * insertItem("sections.0.blocks", 1, { type: "image" })
     */
    const insertItem = useCallback((listPath, index, item) => {
        const clone = item && typeof item === "object" && !Array.isArray(item)
            ? { ...item }
            : item;
        updateForm(prev => updateArrayAt(prev, listPath, arr => arr.splice(index, 0, clone)));
    }, [updateForm]);

    /**
     * Remove an item by index from a list at any depth.
     * @param {Path} listPath
     * @param {number} index
     * @example removeItem("sections.0.blocks", 2)
     */
    const removeItem = useCallback((listPath, index) => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => arr.splice(index, 1)));
    }, [updateForm]);

    /**
     * Update one field of one item in a list (convenience over `set`).
     * @param {Path} listPath
     * @param {number} index
     * @param {string} field
     * @param {*} value
     * @example
     * updateItem("heroStats", 0, "value", "5+")
     * updateItem("sections.0.blocks", 2, "content", "New text")
     */
    const updateItem = useCallback((listPath, index, field, value) => {
        const segs = parsePath(listPath);
        updateForm(prev => setInPath(prev, [...segs, index, field], value));
    }, [updateForm]);

    /**
     * Replace an entire item at an index.
     * @param {Path} listPath
     * @param {number} index
     * @param {*} item
     * @example replaceItem("sections", 0, { heading: "New", blocks: [] })
     */
    const replaceItem = useCallback((listPath, index, item) => {
        const segs = parsePath(listPath);
        updateForm(prev => setInPath(prev, [...segs, index], item));
    }, [updateForm]);

    /**
     * Move an item from one index to another. For drag-and-drop reordering.
     * @param {Path} listPath
     * @param {number} from
     * @param {number} to
     * @example moveItem("sections", 3, 0)
     */
    const moveItem = useCallback((listPath, from, to) => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => {
            const [item] = arr.splice(from, 1);
            arr.splice(to, 0, item);
        }));
    }, [updateForm]);

    /**
     * Swap two items in a list.
     * @param {Path} listPath
     * @param {number} i
     * @param {number} j
     * @example swapItems("tags", 0, 1)
     */
    const swapItems = useCallback((listPath, i, j) => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => {
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }));
    }, [updateForm]);

    /**
     * Duplicate an item in place — clone inserted right after the original.
     * @param {Path} listPath
     * @param {number} index
     * @example duplicateItem("sections.0.blocks", 1)
     */
    const duplicateItem = useCallback((listPath, index) => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => {
            arr.splice(index + 1, 0, { ...arr[index] });
        }));
    }, [updateForm]);

    /**
     * Replace the entire array at a path.
     * @param {Path} listPath
     * @param {Array} items
     * @example setList("tags", [])
     */
    const setList = useCallback((listPath, items) => {
        updateForm(prev => setInPath(prev, listPath, items));
    }, [updateForm]);

    /**
     * Clear a list (set to `[]`).
     * @param {Path} listPath
     */
    const clearList = useCallback((listPath) => {
        updateForm(prev => setInPath(prev, listPath, []));
    }, [updateForm]);

    /* ─────────────────────────────────────────────────────────
     * SORTING & REORDERING
     *
     * Three focused methods that work together for the common
     * "sortable list synced to DB" pattern:
     *
     *   1. sortList        — sort by any field, any direction
     *   2. reorderList     — drag-and-drop index swap (semantic alias of moveItem)
     *   3. normalizeSortOrder — re-stamp a numeric order field after reorder
     *
     * Typical drag-and-drop flow:
     *   fs.reorderList("faqItems", dragFrom, dragTo)
     *   fs.normalizeSortOrder("faqItems", "sortOrder")
     *   // form.faqItems now has clean 0-based sortOrder values ready to save
     * ───────────────────────────────────────────────────────── */

    /**
     * Sort an array at any depth by a field key (or by the items themselves
     * when the array contains primitives). Both ascending and descending are
     * supported. The original array in state is replaced with the sorted copy.
     *
     * Comparison rules:
     *   - Numbers  → numeric comparison (no locale quirks).
     *   - Strings  → case-insensitive locale-aware comparison.
     *   - Dates / ISO-8601 strings → chronological order.
     *   - Booleans → `false` before `true` in ascending order.
     *   - null / undefined values always sort to the **end**, regardless of direction.
     *   - Mixed types fall back to string comparison.
     *
     * @param {Path} listPath
     *   Dot-path to the array (e.g. `"faqItems"`, `"sections.0.blocks"`).
     * @param {string | null} [key=null]
     *   The field to sort by. Pass `null` (or omit) for arrays of primitives.
     * @param {SortDirection} [direction="asc"]
     *   `"asc"` (default) or `"desc"`.
     *
     * @example <caption>Sort FAQ items by their DB order field</caption>
     * fs.sortList("faqItems", "sortOrder")
     *
     * @example <caption>Sort alphabetically by question, Z → A</caption>
     * fs.sortList("faqItems", "question", "desc")
     *
     * @example <caption>Sort by creation date, newest first</caption>
     * fs.sortList("faqItems", "createdAt", "desc")
     *
     * @example <caption>Sort a flat array of strings</caption>
     * fs.sortList("tags", null, "asc")
     */
    const sortList = useCallback((listPath, key = null, direction = "asc") => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => {
            arr.sort((a, b) => {
                const av = key != null ? a?.[key] : a;
                const bv = key != null ? b?.[key] : b;

                // Nullish values always go to the end
                if (av == null && bv == null) return 0;
                if (av == null) return 1;
                if (bv == null) return -1;

                let cmp = 0;

                if (typeof av === "number" && typeof bv === "number") {
                    cmp = av - bv;
                } else if (typeof av === "boolean" && typeof bv === "boolean") {
                    cmp = (av === bv) ? 0 : av ? 1 : -1;
                } else {
                    // Treat ISO-8601 date strings as dates when both parse cleanly
                    const da = new Date(av);
                    const db = new Date(bv);
                    if (!isNaN(da) && !isNaN(db) && typeof av === "string" && typeof bv === "string") {
                        cmp = da.getTime() - db.getTime();
                    } else {
                        cmp = String(av).localeCompare(String(bv), undefined, { sensitivity: "base" });
                    }
                }

                return direction === "desc" ? -cmp : cmp;
            });
        }));
    }, [updateForm]);

    /**
     * Move an item from one index to another — a semantically named
     * alias of `moveItem` intended for drag-and-drop handlers.
     *
     * The distinction from `moveItem` is purely naming: `reorderList`
     * signals "the user changed the order of the list", while `moveItem`
     * signals "explicitly reposition this item".  Both produce identical
     * state transitions; use whichever reads more clearly at the call site.
     *
     * After calling this you will almost always want to follow up with
     * `normalizeSortOrder` so the DB order field stays consistent.
     *
     * @param {Path} listPath
     *   Dot-path to the array.
     * @param {number} fromIndex
     *   Current index of the item being dragged.
     * @param {number} toIndex
     *   Target index where it should land.
     *
     * @example <caption>React DnD / dnd-kit drop handler</caption>
     * function handleDragEnd({ active, over }) {
     *     if (!over || active.id === over.id) return;
     *     const from = faqItems.findIndex(i => i.id === active.id);
     *     const to   = faqItems.findIndex(i => i.id === over.id);
     *     fs.reorderList("faqItems", from, to);
     *     fs.normalizeSortOrder("faqItems", "sortOrder");
     * }
     */
    const reorderList = useCallback((listPath, fromIndex, toIndex) => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => {
            const [item] = arr.splice(fromIndex, 1);
            arr.splice(toIndex, 0, item);
        }));
    }, [updateForm]);

    /**
     * Re-stamp a numeric sort-order field so it matches each item's
     * current array position. Call this after `reorderList` or `sortList`
     * to keep the DB column in sync with the UI order.
     *
     * By default the field is set to the item's **0-based array index**
     * (0, 1, 2 …). Pass `startAt: 1` to use 1-based values instead, or
     * any other integer to start from an arbitrary offset.
     *
     * The method performs a single immutable update, so React sees one
     * state change rather than N individual `set` calls.
     *
     * @param {Path} listPath
     *   Dot-path to the array.
     * @param {string} orderKey
     *   The field name to update on each item (e.g. `"sortOrder"`).
     * @param {Object}  [opts]
     * @param {number}  [opts.startAt=0]
     *   The value assigned to the first item. Subsequent items increment by 1.
     *
     * @example <caption>Re-stamp after drag-and-drop (0-based)</caption>
     * fs.reorderList("faqItems", from, to);
     * fs.normalizeSortOrder("faqItems", "sortOrder");
     * // faqItems[0].sortOrder === 0, faqItems[1].sortOrder === 1, …
     *
     * @example <caption>1-based order values</caption>
     * fs.normalizeSortOrder("faqItems", "sortOrder", { startAt: 1 });
     * // faqItems[0].sortOrder === 1, faqItems[1].sortOrder === 2, …
     *
     * @example <caption>Full drag-and-drop → save flow</caption>
     * function handleDragEnd({ active, over }) {
     *     if (!over || active.id === over.id) return;
     *     const from = items.findIndex(i => i.id === active.id);
     *     const to   = items.findIndex(i => i.id === over.id);
     *     fs.reorderList("faqItems", from, to);
     *     fs.normalizeSortOrder("faqItems", "sortOrder");
     * }
     *
     * // onSubmit receives form.faqItems with clean sortOrder values:
     * // [{ id: "…", sortOrder: 0 }, { id: "…", sortOrder: 1 }, …]
     */
    const normalizeSortOrder = useCallback((listPath, orderKey, { startAt = 0 } = {}) => {
        updateForm(prev => updateArrayAt(prev, listPath, arr => {
            arr.forEach((item, index) => {
                if (item && typeof item === "object") {
                    item[orderKey] = startAt + index;
                }
            });
        }));
    }, [updateForm]);

    /* ─────────────────────────────────────────────────────────
     * FILE & MEDIA
     * ───────────────────────────────────────────────────────── */

    /**
     * Returns a stable setter for a file input slot.
     * @param {string} slotKey
     * @returns {function(File[]): void}
     * @example
     * <ImagePickerField setValue={setFileFor("avatar")} value={files.avatar ?? []} />
     */
    const setFileFor = useCallback((slotKey) => (value) => {
        setFiles(prev => ({ ...prev, [slotKey]: value }));
    }, []);

    /**
     * Empty a single file slot.
     * @param {string} slotKey
     */
    const clearFileSlot = useCallback((slotKey) => {
        setFiles(prev => ({ ...prev, [slotKey]: [] }));
    }, []);

    /**
     * Clear a preview URL field and flag it in `removed` so the
     * server action knows to null it on save.
     * @param {Path} urlField
     * @example removeMedia("avatarUrl")
     */
    const removeMedia = useCallback((urlField) => {
        const key = pathKey(urlField);
        updateForm(prev => setInPath(prev, urlField, ""));
        setRemoved(prev => ({ ...prev, [key]: true }));
    }, [updateForm]);

    /**
     * Undo a `removeMedia` call. Restores the URL from the snapshot
     * and clears the removed flag.
     * @param {Path} urlField
     */
    const undoRemoveMedia = useCallback((urlField) => {
        const key = pathKey(urlField);
        const original = getIn(snapshot, urlField) ?? "";
        updateForm(prev => setInPath(prev, urlField, original));
        setRemoved(prev => {
            const { [key]: _, ...rest } = prev;
            return rest;
        });
    }, [snapshot, updateForm]);

    /* ─────────────────────────────────────────────────────────
     * TOUCHED & ERRORS
     * ───────────────────────────────────────────────────────── */

    /**
     * Mark a field touched (typically on blur).
     * @param {Path} path
     */
    const touch = useCallback((path) => {
        const key = pathKey(path);
        setTouched(prev => (prev[key] ? prev : { ...prev, [key]: true }));
    }, []);

    /**
     * Unmark a field as touched.
     * @param {Path} path
     */
    const untouch = useCallback((path) => {
        const key = pathKey(path);
        setTouched(prev => {
            if (!prev[key]) return prev;
            const { [key]: _, ...rest } = prev;
            return rest;
        });
    }, []);

    /**
     * Mark every reachable leaf path as touched. Useful right before
     * displaying all errors (e.g. on a failed submit).
     */
    const touchAll = useCallback(() => {
        const all = {};
        const walk = (node, prefix = "") => {
            if (node == null || typeof node !== "object" || node instanceof Date || node instanceof File) {
                if (prefix) all[prefix] = true;
                return;
            }
            if (Array.isArray(node)) {
                if (node.length === 0 && prefix) all[prefix] = true;
                node.forEach((item, i) => walk(item, prefix ? `${prefix}.${i}` : String(i)));
                return;
            }
            const keys = Object.keys(node);
            if (keys.length === 0 && prefix) all[prefix] = true;
            for (const k of keys) walk(node[k], prefix ? `${prefix}.${k}` : k);
        };
        walk(form);
        setTouched(all);
    }, [form]);

    /**
     * Has this field been touched?
     * @param {Path} path
     * @returns {boolean}
     */
    const isTouched = useCallback((path) => !!touched[pathKey(path)], [touched]);

    /**
     * Set an error on a field manually (e.g. from a server response).
     * @param {Path} path
     * @param {string} message
     */
    const setError = useCallback((path, message) => {
        setErrors(prev => ({ ...prev, [pathKey(path)]: message }));
    }, []);

    /**
     * Clear one field's error.
     * @param {Path} path
     */
    const clearError = useCallback((path) => {
        const key = pathKey(path);
        setErrors(prev => {
            if (!prev[key]) return prev;
            const { [key]: _, ...rest } = prev;
            return rest;
        });
    }, []);

    /** Clear every error. */
    const clearErrors = useCallback(() => setErrors({}), []);

    /**
     * Get the error message for a path, but only after the field
     * has been touched or after a submit attempt. Returns `null`
     * if there's no error to show.
     * Use directly in JSX: `<TextField error={fs.errorFor("title")} />`
     * @param {Path} path
     * @returns {string | null}
     */
    const errorFor = useCallback((path) => {
        const key = pathKey(path);
        if (!errors[key]) return null;
        if (submitCount > 0 || touched[key]) return errors[key];
        return null;
    }, [errors, touched, submitCount]);

    /* ─────────────────────────────────────────────────────────
     * SUBMIT / RESET / SYNC
     * ───────────────────────────────────────────────────────── */

    /**
     * Validate, then run `onSubmit` if valid. On failure, marks
     * every leaf field touched so errors become visible.
     * @returns {Promise<boolean>} `true` if onSubmit ran (validation passed).
     */
    const submit = useCallback(async () => {
        setSubmitCount(c => c + 1);
        const nextErrors = runValidation(form);
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            touchAll();
            return false;
        }

        const handler = onSubmitRef.current;
        if (!handler) return true;

        try {
            setSubmitting(true);
            await handler(form, { files, removed });
            return true;
        } finally {
            setSubmitting(false);
        }
    }, [form, files, removed, runValidation, touchAll]);

    /**
     * Revert all unsaved changes. `form` → snapshot; clears files,
     * removed flags, errors, and touched state.
     */
    const reset = useCallback(() => {
        setFormState(snapshot);
        setFiles({});
        setRemoved({});
        setErrors({});
        setTouched({});
    }, [snapshot]);

    /**
     * Call after a successful save with fresh server data.
     * Updates snapshot, syncs form, clears files / removed / errors / touched.
     * @param {Object} newServerData
     */
    const syncSaved = useCallback((newServerData) => {
        const next = buildStateRef.current(newServerData);
        setSnapshot(next);
        setFormState(next);
        setFiles({});
        setRemoved({});
        setErrors({});
        setTouched({});
    }, []);

    /* ─────────────────────────────────────────────────────────
     * Return
     * ───────────────────────────────────────────────────────── */

    return {
        // ── State ──────────────────────────────────────────────
        form,           // Live form values. Changes on every edit.
        snapshot,       // Last-saved baseline. Used to detect changes.
        isDirty,        // true if anything changed since last save.
        errors,         // { "field.path": "error message" } for all invalid fields.
        isValid,        // true when there are no errors.
        touched,        // { "field.path": true } for fields the user has interacted with.
        isSubmitting,   // true while the submit handler is running.
        submitCount,    // How many times submit() has been called. Useful for "show errors after first submit".

        // ── General value ops (work at any depth, on any type) ──
        set,            // set("a.b.c", value)  → update any value anywhere.
        get,            // get("a.b.c")         → read any value anywhere.
        remove,         // remove("a.b.c")      → delete a key OR array index.
        merge,          // merge({...}, "path") → shallow-merge an object patch at a path (root if no path).

        // ── Object helpers (for dynamic keys) ──────────────────
        setKey,         // setKey("socialLinks", "tiktok", url)   → add/update a key on an object.
        deleteKey,      // deleteKey("socialLinks", "twitter")    → remove a key from an object.

        // ── List ops (work on arrays at any depth) ─────────────
        addItem,        // addItem("path.to.list", item)               → append to a list.
        insertItem,     // insertItem("path.to.list", index, item)     → insert at a specific position.
        removeItem,     // removeItem("path.to.list", index)           → remove by index.
        updateItem,     // updateItem("path.to.list", index, field, v) → change one field of one item.
        replaceItem,    // replaceItem("path.to.list", index, item)    → replace a whole item.
        moveItem,       // moveItem("path.to.list", from, to)          → reorder (drag-and-drop).
        swapItems,      // swapItems("path.to.list", i, j)             → swap two items.
        duplicateItem,  // duplicateItem("path.to.list", index)        → clone an item in place.
        setList,        // setList("path.to.list", newArray)           → replace the entire list.
        clearList,      // clearList("path.to.list")                   → empty the list ([]).

        // ── Sorting & reordering ───────────────────────────────
        sortList,           // sortList("faqItems", "sortOrder", "asc")   → sort array by any field, any direction.
        reorderList,        // reorderList("faqItems", from, to)          → drag-and-drop index move (semantic alias of moveItem).
        normalizeSortOrder, // normalizeSortOrder("faqItems", "sortOrder") → re-stamp order field to match current array positions.

        // ── Files & media ──────────────────────────────────────
        files,           // { slotName: File[] }  Selected files, keyed by slot. e.g. files.avatar, files.banner.
        setFileFor,      // setFileFor("avatar") → returns a setter to pass to ImagePickerField's setValue prop.
        clearFileSlot,   // clearFileSlot("avatar") → empty one file slot.
        removed,         // { urlField: true }  Tracks which preview URLs the user cleared (for nulling DB columns).
        removeMedia,     // removeMedia("avatarUrl") → clears the preview URL + flags it for DB null on save.
        undoRemoveMedia, // undoRemoveMedia("avatarUrl") → undo the above, restores URL from snapshot.

        // ── Touched & errors ───────────────────────────────────
        touch,          // touch("name")        → mark a field as touched (call this on blur).
        untouch,        // untouch("name")      → unmark a field as touched.
        touchAll,       // touchAll()           → mark every field touched (called automatically on failed submit).
        isTouched,      // isTouched("name")    → has the user interacted with this field?
        setError,       // setError("email", "Already taken") → set an error manually (e.g. from server response).
        clearError,     // clearError("email")  → clear one field's error.
        clearErrors,    // clearErrors()        → clear ALL errors.
        errorFor,       // errorFor("name") → returns the error message, but only if the field is touched OR submit was tried. Use this in JSX.
        validateNow,    // validateNow() → run validation right now, returns true if valid.

        // ── Lifecycle ──────────────────────────────────────────
        submit,         // submit() → validates first; if valid, runs your onSubmit handler. Returns true on success.
        reset,          // reset()  → discard all changes (form → snapshot, clear files/removed/errors/touched).
        syncSaved,      // syncSaved(freshServerData) → call after a successful save. Updates snapshot so isDirty = false.
    };
}