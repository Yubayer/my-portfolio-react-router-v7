/**
 * file.server.js
 * Save / delete uploaded files in the public/ directory.
 *
 * Usage in a loader/action:
 *   import { savePublicFile, deletePublicFile } from "~/utils/file.server";
 */

import { writeFile, mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Persist an uploaded File to public/<folder>/ and return its public URL.
 * @param {File}   file   – File object from formData.get("field")
 * @param {string} folder – sub-path under public/, e.g. "images/blog"
 * @returns {Promise<string>} e.g. "/images/blog/uuid.jpg"
 */
export async function savePublicFile(file, folder = "images") {
    const ext = path.extname(file.name).toLowerCase() || ".bin";
    const filename = `${randomUUID()}${ext}`;
    const dir = path.join(process.cwd(), "public", folder);

    await mkdir(dir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, filename), buffer);

    return `/${folder}/${filename}`;
}

/**
 * Delete a file that lives under public/.
 * Silently ignores missing files.
 * @param {string|null} publicUrl – e.g. "/images/blog/uuid.jpg"
 */
export async function deletePublicFile(publicUrl) {
    if (!publicUrl) return;
    try {
        const absolute = path.join(process.cwd(), "public", publicUrl);
        await unlink(absolute);
    } catch {
        /* file already gone – ignore */
    }
}

/**
 * Map a MIME type to the correct public subfolder.
 * e.g. "image/jpeg" → "images/blog", "application/pdf" → "pdf"
 */
export function folderForMime(mime = "", sub = "blog") {
    if (mime.startsWith("image/")) return `images/${sub}`;
    if (mime.startsWith("video/")) return `videos/${sub}`;
    if (mime === "application/pdf") return "pdf";
    return `files/${sub}`;
}