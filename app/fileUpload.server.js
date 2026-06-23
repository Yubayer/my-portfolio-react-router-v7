/**
 * @file uploadFile.server.js
 * @description Production-grade file upload utility for React Router (or any Node.js) projects.
 *
 * Handles image, video, and general file uploads to the `public/` directory
 * with full validation, unique naming, structured error reporting, and optional cleanup.
 *
 * ─────────────────────────────────────────────
 * QUICK USE CASES
 * ─────────────────────────────────────────────
 *
 * ① Upload a single file (image, video, or any type):
 *
 *    import { uploadFile } from "~/utils/uploadFile.server";
 *
 *    export const action = async ({ request }) => {
 *        const formData = await request.formData();
 *
 *        const result = await uploadFile(formData.get("avatar"), {
 *            folder: "avatars",
 *            allowedTypes: ["image/jpeg", "image/png", "image/webp"],
 *            maxSize: 2 * 1024 * 1024,
 *        });
 *
 *        if (!result.ok) return Response.json({ error: result.error.message }, { status: 422 });
 *        return Response.json({ url: result.file.url });
 *    };
 *
 * ② Upload files from a React Router action (most common):
 *
 *    import { uploadFiles } from "~/utils/uploadFile.server";
 *
 *    export const action = async ({ request }) => {
 *        const formData = await request.formData();
 *        const files = formData.getAll("files");
 *
 *        const result = await uploadFiles(files);
 *
 *        if (!result.ok) return Response.json({ errors: result.errors }, { status: 400 });
 *        return Response.json({ files: result.files });
 *    };
 *
 * ③ Upload a single file with custom options:
 *
 *    const result = await uploadFiles([file], {
 *        folder: "avatars",
 *        maxSize: 2 * 1024 * 1024,
 *        allowedTypes: ["image/jpeg", "image/png", "image/webp"],
 *    });
 *
 * ④ Upload with autoFolder (images → public/images/, videos → public/videos/):
 *
 *    const result = await uploadFiles(files, { autoFolder: true });
 *
 * ⑤ Atomic single-batch upload — nothing saved if any file fails:
 *
 *    const result = await uploadFiles(files, { atomic: true });
 *    if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
 *
 * ⑥ Multi-field upload — group-wise atomic (each field is its own group):
 *
 *    import { uploadMultipleFields } from "~/utils/uploadFile.server";
 *
 *    export const action = async ({ request }) => {
 *        const formData = await request.formData();
 *
 *        const result = await uploadMultipleFields(
 *            {
 *                images:        { files: formData.getAll("images"),        options: { allowedTypes: ["image/"], maxSize: 512 * 1024 } },
 *                intro_video:   { files: formData.getAll("intro_video"),   options: { allowedTypes: ["video/"], maxFiles: 1 } },
 *                course_videos: { files: formData.getAll("course_videos"), options: { allowedTypes: ["video/"] } },
 *                resume:        { files: formData.getAll("resume"),        options: { allowedTypes: ["application/pdf"], maxFiles: 1 } },
 *                attachments:   { files: formData.getAll("attachments") },
 *            },
 *            { autoFolder: true } // shared options — merged under field-level options
 *        );
 *
 *        // result.errors is grouped by field name.
 *        // Each field that has ANY error → that field saved NOTHING (group-wise atomic).
 *        // Fields with no errors → their files are saved normally.
 *
 *        if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
 *        return Response.json({ files: result.files });
 *    };
 *
 * ─────────────────────────────────────────────
 */

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Default MIME-type → subfolder mapping when `autoFolder` is enabled.
 *
 * @type {Record<string, string>}
 */
const AUTO_FOLDER_MAP = {
    "image/": "images",
    "video/": "videos",
    "audio/": "audios",
    "application/pdf": "documents",
    "application/msword": "documents",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "documents",
    "application/vnd.ms-excel": "documents",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "documents",
};

/** Fallback folder when no auto-folder rule matches */
const DEFAULT_FOLDER = "files";

/** Default per-file size cap: 10 MB */
const DEFAULT_MAX_SIZE = 10 * 1024 * 1024;

/** Default total batch size cap: 50 MB */
const DEFAULT_MAX_TOTAL_SIZE = 50 * 1024 * 1024;

/** Default max number of files per call */
const DEFAULT_MAX_FILES = 10;

// ─────────────────────────────────────────────────────────────────────────────
// TYPES  (JSDoc only — no TypeScript required)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {Object} UploadOptions
 *
 * @property {string}   [folder="files"]
 *   Destination subfolder inside `public/`.
 *   Ignored when `autoFolder` is true.
 *
 * @property {boolean}  [autoFolder=false]
 *   When true, automatically routes each file to a subfolder based on MIME type.
 *   Overrides `folder`.
 *
 * @property {number}   [maxSize=10485760]
 *   Maximum size (bytes) for a single file. Defaults to 10 MB.
 *
 * @property {number}   [maxTotalSize=52428800]
 *   Maximum total size (bytes) of the entire batch. Defaults to 50 MB.
 *
 * @property {number}   [maxFiles=10]
 *   Maximum number of files accepted in one call.
 *
 * @property {string[]} [allowedTypes=[]]
 *   Whitelist of MIME types or prefixes (e.g. "image/", "image/png").
 *   Empty array = allow everything.
 *
 * @property {string[]} [allowedExtensions=[]]
 *   Whitelist of extensions without the leading dot (e.g. ["jpg", "pdf"]).
 *   Empty array = allow everything.
 *
 * @property {boolean}  [atomic=false]
 *   When true, the entire batch is rejected if ANY file fails validation.
 *   No files are written to disk. When false (default), valid files are
 *   saved even if some fail.
 *
 * @property {string}   [publicDir]
 *   Absolute path to the public directory. Defaults to `{cwd}/public`.
 */

/**
 * @typedef {Object} FieldConfig
 * Per-field configuration passed to `uploadMultipleFields`.
 *
 * @property {File[] | FormDataEntryValue[]} files    - Files for this field.
 * @property {UploadOptions}                [options] - Field-level options.
 *   Merged on top of the shared options. Field-level values always win.
 */

/**
 * @typedef {Object} UploadedFile
 * @property {string} name      - Original filename as sent by the browser.
 * @property {string} savedAs   - The unique filename written to disk.
 * @property {string} url       - Public URL path (e.g. "/images/abc123.webp").
 * @property {string} type      - MIME type reported by the browser.
 * @property {number} size      - File size in bytes.
 * @property {string} folder    - Subfolder inside public/ where the file was saved.
 * @property {string} [field]   - FormData field name (only in uploadMultipleFields results).
 */

/**
 * @typedef {Object} UploadError
 * @property {string} file    - Original filename that triggered the error.
 * @property {string} message - Human-readable error description.
 * @property {string} code    - Machine-readable error code (see ERROR_CODES).
 */

/**
 * @typedef {Object} UploadResult
 * @property {boolean}        ok                  - True only if ALL files uploaded without errors.
 * @property {UploadedFile[]} files               - Successfully uploaded files.
 * @property {UploadError[]}  errors              - Validation or I/O errors.
 * @property {Object}         meta
 * @property {number}         meta.totalUploaded
 * @property {number}         meta.totalFailed
 * @property {number}         meta.totalBytes
 */

/**
 * @typedef {Object} SingleUploadResult
 * @property {boolean}                 ok                   - True only if the file uploaded without errors.
 * @property {UploadedFile|undefined}  file                 - The uploaded file, or undefined if failed.
 * @property {UploadError|undefined}   error                - First (and typically only) error if upload failed; undefined on success.
 * @property {UploadedFile[]}          files                - Array containing the file (for API consistency with uploadFiles).
 * @property {UploadError[]}           errors               - All validation or I/O errors (for API consistency with uploadFiles).
 * @property {Object}                  meta
 * @property {number}                  meta.totalUploaded
 * @property {number}                  meta.totalFailed
 * @property {number}                  meta.totalBytes
 */

/**
 * @typedef {Object} MultiFieldUploadResult
 *
 * @property {boolean} ok
 *   True only if every file in every field passed validation and was saved.
 *
 * @property {UploadedFile[]} files
 *   Flat array of all successfully saved files across all fields.
 *   Each entry includes a `field` property identifying its source field.
 *
 * @property {Record<string, UploadError[]>} errors
 *   Errors grouped by field name.
 *   Fields with no errors have an empty array [].
 *   Fields with ANY error saved NOTHING (group-wise atomic).
 *
 * @property {Object} meta
 * @property {number} meta.totalUploaded
 * @property {number} meta.totalFailed
 * @property {number} meta.totalBytes
 */

// ─────────────────────────────────────────────────────────────────────────────
// ERROR CODES
// ─────────────────────────────────────────────────────────────────────────────

export const ERROR_CODES = {
    TOO_MANY_FILES: "TOO_MANY_FILES",
    FILE_TOO_LARGE: "FILE_TOO_LARGE",
    BATCH_TOO_LARGE: "BATCH_TOO_LARGE",
    INVALID_TYPE: "INVALID_TYPE",
    INVALID_EXTENSION: "INVALID_EXTENSION",
    EMPTY_FILE: "EMPTY_FILE",
    IO_ERROR: "IO_ERROR",
    INVALID_INPUT: "INVALID_INPUT",
    ATOMIC_BATCH_REJECTED: "ATOMIC_BATCH_REJECTED",
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS  (internal — not exported)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates a collision-resistant filename preserving the original extension.
 * Format: `{timestamp}-{8-char-hex}.{ext}`
 *
 * @param {string} originalName
 * @returns {string}
 */
function generateUniqueFilename(originalName) {
    const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, "");
    const randomPart = crypto.randomBytes(4).toString("hex");
    return `${Date.now()}-${randomPart}${ext}`;
}

/**
 * Resolves the destination subfolder for a file.
 *
 * @param {string}        mimeType
 * @param {UploadOptions} options
 * @returns {string}
 */
function resolveFolder(mimeType, options) {
    if (options.autoFolder) {
        if (AUTO_FOLDER_MAP[mimeType]) return AUTO_FOLDER_MAP[mimeType];
        for (const [prefix, folder] of Object.entries(AUTO_FOLDER_MAP)) {
            if (prefix.endsWith("/") && mimeType.startsWith(prefix)) return folder;
        }
        return DEFAULT_FOLDER;
    }
    return options.folder ?? DEFAULT_FOLDER;
}

/**
 * Validates a single File object against the provided options.
 * Returns an array of UploadError objects (empty = valid).
 *
 * @param {File}          file
 * @param {UploadOptions} options
 * @returns {UploadError[]}
 */
function validateFile(file, options) {
    const errors = [];

    // ── Zero-byte guard ────────────────────────────────────────────────────
    if (file.size === 0) {
        errors.push({ file: file.name, message: "File is empty (0 bytes).", code: ERROR_CODES.EMPTY_FILE });
        return errors; // No point checking further
    }

    // ── Per-file size ──────────────────────────────────────────────────────
    const maxSize = options.maxSize ?? DEFAULT_MAX_SIZE;
    if (file.size > maxSize) {
        errors.push({
            file: file.name,
            message: `File exceeds the ${formatBytes(maxSize)} size limit (actual: ${formatBytes(file.size)}).`,
            code: ERROR_CODES.FILE_TOO_LARGE,
        });
    }

    // ── MIME type whitelist ────────────────────────────────────────────────
    const allowedTypes = options.allowedTypes ?? [];
    if (allowedTypes.length > 0) {
        const allowed = allowedTypes.some((rule) =>
            rule.endsWith("/") ? file.type.startsWith(rule) : file.type === rule
        );
        if (!allowed) {
            errors.push({
                file: file.name,
                message: `File type "${file.type}" is not allowed. Accepted: ${allowedTypes.join(", ")}.`,
                code: ERROR_CODES.INVALID_TYPE,
            });
        }
    }

    // ── Extension whitelist ────────────────────────────────────────────────
    const allowedExtensions = options.allowedExtensions ?? [];
    if (allowedExtensions.length > 0) {
        const ext = path.extname(file.name).toLowerCase().slice(1);
        if (!allowedExtensions.map((e) => e.toLowerCase()).includes(ext)) {
            errors.push({
                file: file.name,
                message: `Extension ".${ext}" is not allowed. Accepted: ${allowedExtensions.map((e) => `.${e}`).join(", ")}.`,
                code: ERROR_CODES.INVALID_EXTENSION,
            });
        }
    }

    return errors;
}

/**
 * Normalises a raw files array — strips empty strings from unset file inputs.
 *
 * @param {any[]} files
 * @returns {File[]}
 */
function normaliseFiles(files) {
    return (files ?? []).filter((f) => f && typeof f !== "string" && f instanceof File);
}

/**
 * Writes a single validated File to disk.
 * Returns `{ saved: UploadedFile }` on success or `{ error: UploadError }` on I/O failure.
 *
 * @param {File}          file
 * @param {UploadOptions} options
 * @param {string}        publicDir
 * @param {string}        [field]   - Field name tag (only for uploadMultipleFields).
 * @returns {Promise<{ saved: UploadedFile } | { error: UploadError }>}
 */
async function writeSingleFile(file, options, publicDir, field) {
    const folder = resolveFolder(file.type, options);
    const uniqueName = generateUniqueFilename(file.name);
    const destDir = path.join(publicDir, folder);
    const destPath = path.join(destDir, uniqueName);

    try {
        const buffer = Buffer.from(await file.arrayBuffer());
        await fs.mkdir(destDir, { recursive: true });
        await fs.writeFile(destPath, buffer);

        return {
            saved: {
                name: file.name,
                savedAs: uniqueName,
                url: `/${folder}/${uniqueName}`,
                type: file.type,
                size: file.size,
                folder,
                ...(field !== undefined && { field }),
            },
        };
    } catch (err) {
        // Best-effort cleanup
        try { await fs.unlink(destPath); } catch { /* ignore */ }

        return {
            error: {
                file: file.name,
                message: `Failed to save file: ${err.message}`,
                code: ERROR_CODES.IO_ERROR,
            },
        };
    }
}

/**
 * Formats bytes into a human-readable string.
 *
 * @param {number} bytes
 * @returns {string}
 */
function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CORE API — uploadFile  (single file)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Uploads exactly one file to the `public/` directory.
 *
 * A focused wrapper around `uploadFiles` that accepts a single `File` object
 * (or a `FormDataEntryValue` from `formData.get(...)`) instead of an array,
 * and adds `result.file` + `result.error` shortcuts so you don't have to write
 * `result.files[0]` / `result.errors[0]` everywhere.
 *
 * Result shape:
 *   {
 *     ok:     boolean,
 *     file:   UploadedFile | undefined,   // shortcut for files[0]
 *     error:  UploadError  | undefined,   // shortcut for errors[0]
 *     files:  UploadedFile[],             // kept for API symmetry with uploadFiles
 *     errors: UploadError[],              // kept for API symmetry with uploadFiles
 *     meta:   { totalUploaded, totalFailed, totalBytes },
 *   }
 *
 * All `UploadOptions` are supported and fully suggested by IntelliSense:
 *
 * @param {File | FormDataEntryValue} file - The file to upload.
 * @param {UploadOptions} [options]
 * @param {string}   [options.folder="files"]          - Destination subfolder inside `public/`.
 * @param {boolean}  [options.autoFolder=false]         - Auto-route by MIME type (images→images/, videos→videos/, etc.).
 * @param {number}   [options.maxSize=10485760]         - Max file size in bytes. Defaults to 10 MB.
 * @param {string[]} [options.allowedTypes=[]]          - MIME whitelist e.g. ["image/", "image/png"].
 * @param {string[]} [options.allowedExtensions=[]]     - Extension whitelist e.g. ["jpg", "pdf"].
 * @param {boolean}  [options.atomic=false]             - Reject without writing if validation fails.
 * @param {string}   [options.publicDir]                - Override the public directory path.
 *
 * @returns {Promise<SingleUploadResult>}
 *
 * @example
 * // Avatar upload — use `result.error` and `result.file` directly:
 * export const action = async ({ request }) => {
 *     const formData = await request.formData();
 *
 *     const result = await uploadFile(formData.get("avatar"), {
 *         folder: "avatars",
 *         allowedTypes: ["image/jpeg", "image/png", "image/webp"],
 *         maxSize: 2 * 1024 * 1024,
 *     });
 *
 *     if (!result.ok) return Response.json({ error: result.error.message }, { status: 422 });
 *     return Response.json({ url: result.file.url });
 * };
 *
 * @example
 * // Video upload with autoFolder:
 * const result = await uploadFile(formData.get("intro_video"), {
 *     autoFolder: true,
 *     allowedTypes: ["video/mp4", "video/webm"],
 *     maxSize: 200 * 1024 * 1024,
 * });
 * if (!result.ok) return Response.json({ error: result.error.message }, { status: 422 });
 * return Response.json({ url: result.file.url });
 *
 * @example
 * // Image upload with autoFolder + safe optional chaining:
 * const result = await uploadFile(formData.get("thumbnail"), {
 *     autoFolder: true,
 *     allowedTypes: ["image/"],
 *     maxSize: 5 * 1024 * 1024,
 * });
 * if (!result.ok) {
 *     return Response.json({ error: result.error?.message ?? "Upload failed" }, { status: 422 });
 * }
 * return Response.json({ url: result.file.url });
 */
export async function uploadFile(file, options = {}) {
    const result = await uploadFiles(
        file ? [file] : [],
        { ...options, maxFiles: 1 }
    );

    return {
        ...result,
        /** @type {UploadedFile | undefined} */
        file: result.files[0],
        /** @type {UploadError | undefined} */
        error: result.errors[0],
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// CORE API — uploadFiles
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Uploads one or more files to the `public/` directory.
 *
 * Default (atomic: false):
 *   Valid files are saved even if some files in the batch fail.
 *
 * Atomic (atomic: true):
 *   ALL files are validated first. If any fail, nothing is written to disk.
 *
 * @param   {File[] | FormDataEntryValue[]} files
 * @param   {UploadOptions}                [options]
 * @returns {Promise<UploadResult>}
 *
 * @example
 * // Partial save — default behaviour:
 * const result = await uploadFiles(formData.getAll("files"), { autoFolder: true });
 *
 * @example
 * // Atomic — all-or-nothing:
 * const result = await uploadFiles(formData.getAll("files"), {
 *     atomic: true,
 *     allowedTypes: ["image/"],
 *     maxSize: 5 * 1024 * 1024,
 * });
 * if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
 */
export async function uploadFiles(files, options = {}) {
    /** @type {UploadedFile[]} */
    const uploaded = [];
    /** @type {UploadError[]}  */
    const errors = [];

    // ── Guard: invalid input ───────────────────────────────────────────────
    if (!Array.isArray(files) && files !== undefined) {
        return {
            ok: false,
            files: [],
            errors: [{ file: "", message: "files must be an array.", code: ERROR_CODES.INVALID_INPUT }],
            meta: { totalUploaded: 0, totalFailed: 1, totalBytes: 0 },
        };
    }

    const fileObjects = normaliseFiles(files);

    // ── Guard: too many files ──────────────────────────────────────────────
    const maxFiles = options.maxFiles ?? DEFAULT_MAX_FILES;
    if (fileObjects.length > maxFiles) {
        return {
            ok: false,
            files: [],
            errors: [{
                file: "",
                message: `Too many files. Maximum allowed: ${maxFiles}, received: ${fileObjects.length}.`,
                code: ERROR_CODES.TOO_MANY_FILES,
            }],
            meta: { totalUploaded: 0, totalFailed: fileObjects.length, totalBytes: 0 },
        };
    }

    // ── Guard: total batch size ────────────────────────────────────────────
    const maxTotalSize = options.maxTotalSize ?? DEFAULT_MAX_TOTAL_SIZE;
    const batchSize = fileObjects.reduce((sum, f) => sum + f.size, 0);
    if (batchSize > maxTotalSize) {
        return {
            ok: false,
            files: [],
            errors: [{
                file: "",
                message: `Batch size (${formatBytes(batchSize)}) exceeds the ${formatBytes(maxTotalSize)} limit.`,
                code: ERROR_CODES.BATCH_TOO_LARGE,
            }],
            meta: { totalUploaded: 0, totalFailed: fileObjects.length, totalBytes: 0 },
        };
    }

    const publicDir = options.publicDir ?? path.join(process.cwd(), "public");

    // ── Atomic mode: validate ALL files first, write nothing if any fail ───
    if (options.atomic) {
        /** @type {UploadError[]} */
        const allValidationErrors = [];
        for (const file of fileObjects) {
            allValidationErrors.push(...validateFile(file, options));
        }

        if (allValidationErrors.length > 0) {
            allValidationErrors.push({
                file: "",
                message: `Atomic upload rejected: ${allValidationErrors.length} error(s) found. No files were saved.`,
                code: ERROR_CODES.ATOMIC_BATCH_REJECTED,
            });
            return {
                ok: false,
                files: [],
                errors: allValidationErrors,
                meta: { totalUploaded: 0, totalFailed: fileObjects.length, totalBytes: 0 },
            };
        }
        // All valid — fall through to write loop
    }

    // ── Write loop ─────────────────────────────────────────────────────────
    for (const file of fileObjects) {
        // Non-atomic: validate per-file, skip failures
        if (!options.atomic) {
            const fileErrors = validateFile(file, options);
            if (fileErrors.length > 0) {
                errors.push(...fileErrors);
                continue;
            }
        }

        const result = await writeSingleFile(file, options, publicDir);
        if (result.saved) uploaded.push(result.saved);
        else errors.push(result.error);
    }

    return {
        ok: errors.length === 0,
        files: uploaded,
        errors,
        meta: {
            totalUploaded: uploaded.length,
            totalFailed: errors.length,
            totalBytes: uploaded.reduce((sum, f) => sum + f.size, 0),
        },
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// CORE API — uploadMultipleFields
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Uploads files from multiple FormData fields in a single call.
 *
 * ─── Group-wise atomic behaviour ─────────────────────────────────────────────
 * Each field is treated as its own independent group/batch:
 *
 *   • If ANY file in a field fails validation → that field's files are ALL
 *     rejected and nothing from that field is written to disk.
 *   • Other fields are NOT affected — they are processed independently.
 *
 * This gives you per-field all-or-nothing guarantees without blocking
 * unrelated fields from succeeding.
 *
 * ─── Options merging ──────────────────────────────────────────────────────────
 * `sharedOptions` apply to every field. Each field's `options` are merged on
 * top and always win on conflict.
 *
 *   sharedOptions: { autoFolder: true, maxSize: 10MB }
 *   images.options: { maxSize: 512KB }   ← overrides shared maxSize for images only
 *
 * ─── Result shape ─────────────────────────────────────────────────────────────
 *   {
 *     ok: false,
 *     files: [ ...files from fields that passed ],
 *     errors: {
 *       images:        [{ file: "big.jpg", message: "…", code: "FILE_TOO_LARGE" }],
 *       intro_video:   [],   // empty array = no errors = files saved
 *       course_videos: [],
 *       resume:        [],
 *       attachments:   [],
 *     },
 *     meta: { totalUploaded, totalFailed, totalBytes }
 *   }
 *
 * @param   {Record<string, FieldConfig>} fieldMap
 * @param   {UploadOptions}              [sharedOptions={}]
 * @returns {Promise<MultiFieldUploadResult>}
 *
 * @example
 * const result = await uploadMultipleFields(
 *     {
 *         images:        { files: formData.getAll("images"),        options: { allowedTypes: ["image/"], maxSize: 512 * 1024 } },
 *         intro_video:   { files: formData.getAll("intro_video"),   options: { allowedTypes: ["video/"], maxFiles: 1 } },
 *         course_videos: { files: formData.getAll("course_videos"), options: { allowedTypes: ["video/"] } },
 *         resume:        { files: formData.getAll("resume"),        options: { allowedTypes: ["application/pdf"], maxFiles: 1 } },
 *         attachments:   { files: formData.getAll("attachments") },
 *     },
 *     { autoFolder: true }
 * );
 *
 * if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
 * return Response.json({ files: result.files });
 */
export async function uploadMultipleFields(fieldMap, sharedOptions = {}) {
    /** @type {UploadedFile[]} */
    const allUploaded = [];

    /** @type {Record<string, UploadError[]>} */
    const groupedErrors = {};

    let totalFailed = 0;

    const publicDir = sharedOptions.publicDir ?? path.join(process.cwd(), "public");

    for (const [fieldName, fieldConfig] of Object.entries(fieldMap)) {
        // Field-level options win over shared options
        const opts = { ...sharedOptions, ...(fieldConfig.options ?? {}), publicDir };

        const fileObjects = normaliseFiles(fieldConfig.files);

        /** @type {UploadError[]} */
        const fieldErrors = [];

        // ── Step 1: Batch-level guards for this field ──────────────────────
        const maxFiles = opts.maxFiles ?? DEFAULT_MAX_FILES;
        if (fileObjects.length > maxFiles) {
            fieldErrors.push({
                file: "",
                message: `Too many files in "${fieldName}". Maximum: ${maxFiles}, received: ${fileObjects.length}.`,
                code: ERROR_CODES.TOO_MANY_FILES,
            });
        }

        const maxTotalSize = opts.maxTotalSize ?? DEFAULT_MAX_TOTAL_SIZE;
        const batchSize = fileObjects.reduce((sum, f) => sum + f.size, 0);
        if (batchSize > maxTotalSize) {
            fieldErrors.push({
                file: "",
                message: `Batch size for "${fieldName}" (${formatBytes(batchSize)}) exceeds the ${formatBytes(maxTotalSize)} limit.`,
                code: ERROR_CODES.BATCH_TOO_LARGE,
            });
        }

        // ── Step 2: Validate EVERY file in this field ──────────────────────
        // Collect all per-file errors before touching disk.
        if (fieldErrors.length === 0) {
            for (const file of fileObjects) {
                fieldErrors.push(...validateFile(file, opts));
            }
        }

        // ── Step 3: Group-wise atomic gate ─────────────────────────────────
        // If ANY error was found → reject the entire field, save nothing.
        if (fieldErrors.length > 0) {
            groupedErrors[fieldName] = fieldErrors;
            totalFailed += fileObjects.length;
            continue; // Move to next field — disk untouched for this one
        }

        // ── Step 4: All files valid → write them ───────────────────────────
        /** @type {UploadError[]} */
        const ioErrors = [];

        for (const file of fileObjects) {
            const result = await writeSingleFile(file, opts, publicDir, fieldName);
            if (result.saved) allUploaded.push(result.saved);
            else ioErrors.push(result.error);
        }

        groupedErrors[fieldName] = ioErrors; // empty [] if all wrote successfully
        totalFailed += ioErrors.length;
    }

    const hasAnyError = Object.values(groupedErrors).some((errs) => errs.length > 0);

    return {
        ok: !hasAnyError,
        files: allUploaded,
        errors: groupedErrors,
        meta: {
            totalUploaded: allUploaded.length,
            totalFailed,
            totalBytes: allUploaded.reduce((sum, f) => sum + f.size, 0),
        },
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// CONVENIENCE WRAPPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Uploads files from a `Request` object's FormData directly.
 *
 * @param   {Request}       request
 * @param   {string}        [field="files"]
 * @param   {UploadOptions} [options]
 * @returns {Promise<UploadResult>}
 *
 * @example
 * export const action = async ({ request }) => {
 *     const result = await uploadFromRequest(request, "avatar", {
 *         folder: "avatars",
 *         maxFiles: 1,
 *         allowedTypes: ["image/"],
 *         maxSize: 2 * 1024 * 1024,
 *     });
 *     if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
 *     return Response.json({ url: result.files[0].url });
 * };
 */
export async function uploadFromRequest(request, field = "files", options = {}) {
    const formData = await request.formData();
    return uploadFiles(formData.getAll(field), options);
}

/**
 * Deletes a previously uploaded file from the `public/` directory.
 *
 * @param   {string} publicUrl   - URL returned by uploadFiles (e.g. "/images/abc.webp").
 * @param   {string} [publicDir] - Override the public directory path.
 * @returns {Promise<{ ok: boolean; error?: string }>}
 *
 * @example
 * const result = await deleteUploadedFile(user.avatarUrl);
 * if (!result.ok) console.error("Cleanup failed:", result.error);
 */
export async function deleteUploadedFile(publicUrl, publicDir) {
    if (!publicUrl || typeof publicUrl !== "string") {
        return { ok: false, error: "Invalid URL provided." };
    }

    const base = publicDir ?? path.join(process.cwd(), "public");
    const relativePath = publicUrl.replace(/^\/+/, "");
    const absPath = path.join(base, relativePath);

    if (!absPath.startsWith(base)) {
        return { ok: false, error: "Path traversal attempt detected." };
    }

    try {
        await fs.unlink(absPath);
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err.message };
    }
}


/*

// ─── 1. Single file upload — image ────────────────────────────────────────
// formData.get(...) → single File
// result.file  → shortcut for files[0]
// result.error → shortcut for errors[0]
const result = await uploadFile(formData.get("avatar"), {
    folder: "avatars",
    allowedTypes: ["image/jpeg", "image/png", "image/webp"],
    maxSize: 2 * 1024 * 1024,
});
if (!result.ok) return Response.json({ error: result.error.message }, { status: 422 });
return Response.json({ url: result.file.url });


// ─── 2. Single file upload — video ────────────────────────────────────────
const result = await uploadFile(formData.get("intro_video"), {
    autoFolder: true,                         // → public/videos/
    allowedTypes: ["video/mp4", "video/webm"],
    maxSize: 200 * 1024 * 1024,
});
if (!result.ok) return Response.json({ error: result.error.message }, { status: 422 });
return Response.json({ url: result.file.url });


// ─── 3. Single field — partial save (default) ─────────────────────────────
// Valid files save হবে, invalid গুলো errors এ থাকবে
const result = await uploadFiles(formData.getAll("images"), {
    folder: "images",
    maxFiles: 8,
    maxSize: 0.5 * 1024 * 1024,
    allowedTypes: ["image/"],
});

// result.files  → saved files
// result.errors → failed files (flat array)


// ─── 4. Single field — atomic (all-or-nothing) ────────────────────────────
// যেকোনো একটা fail করলে কিছুই save হবে না
const result = await uploadFiles(formData.getAll("images"), {
    atomic: true,
    folder: "images",
    maxFiles: 8,
    maxSize: 0.5 * 1024 * 1024,
    allowedTypes: ["image/"],
});


// ─── 5. autoFolder — MIME type দিয়ে folder auto-decide ───────────────────
// image → public/images/, video → public/videos/, pdf → public/documents/
const result = await uploadFiles(formData.getAll("files"), {
    atomic: true,
    autoFolder: true,
    maxSize: 10 * 1024 * 1024,
});


// ─── 6. uploadFromRequest — one-liner action ──────────────────────────────
export const action = async ({ request }) => {
    const result = await uploadFromRequest(request, "avatar", {
        atomic: true,
        folder: "avatars",
        maxFiles: 1,
        allowedTypes: ["image/jpeg", "image/png", "image/webp"],
        maxSize: 2 * 1024 * 1024,
    });

    if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
    return Response.json({ url: result.files[0].url });
};


// ─── 7. uploadMultipleFields — group-wise atomic ──────────────────────────
// প্রতিটা field আলাদা group — একটা field এ error হলে শুধু সেই field এর
// কিছুই save হবে না, অন্য field গুলো normally proceed করবে
export const action = async ({ request }) => {
    const formData = await request.formData();

    const result = await uploadMultipleFields(
        {
            images: {
                files: formData.getAll("images"),
                options: {
                    allowedTypes: ["image/"],
                    maxSize: 0.5 * 1024 * 1024,
                    maxFiles: 8,
                },
            },
            intro_video: {
                files: formData.getAll("intro_video"),
                options: {
                    allowedTypes: ["video/"],
                    maxSize: 100 * 1024 * 1024,
                    maxFiles: 1,
                },
            },
            course_videos: {
                files: formData.getAll("course_videos"),
                options: {
                    allowedTypes: ["video/"],
                    maxSize: 500 * 1024 * 1024,
                },
            },
            resume: {
                files: formData.getAll("resume"),
                options: {
                    allowedTypes: ["application/pdf"],
                    maxFiles: 1,
                },
            },
            attachments: {
                files: formData.getAll("attachments"),
                // no options → only sharedOptions apply
            },
        },
        // sharedOptions — সব field এ apply হবে, field-level options এ override হবে
        {
            autoFolder: true,
            maxSize: 10 * 1024 * 1024,
        }
    );

    // result.errors shape:
    // {
    //   images:        [{ file: "big.jpg", message: "...", code: "FILE_TOO_LARGE" }],
    //   intro_video:   [],   ← empty = success, files saved
    //   course_videos: [],
    //   resume:        [],
    //   attachments:   [],
    // }

    if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
    return Response.json({ files: result.files });
};


// ─── 8. deleteUploadedFile ────────────────────────────────────────────────
// uploadFile / uploadFiles এর result.file.url বা result.files[n].url pass করলেই হবে
const del = await deleteUploadedFile("/images/1778940833019-1f6d3995.jpg");
if (!del.ok) console.error("Delete failed:", del.error);
*/