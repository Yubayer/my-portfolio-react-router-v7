/**
 * @file multi-uploader.jsx
 * @description Test / demo page for the uploadFile.server utility.
 *
 * Covers every upload scenario in one place:
 *   • Multiple images  (grid preview)
 *   • Single video
 *   • Multiple videos
 *   • Single document  (PDF / Word)
 *   • Multiple mixed attachments
 *
 * Drop this file into your `app/routes/` folder and it works out of the box.
 * Adjust the import paths for your project structure.
 */

import { useActionData, useNavigation, useSubmit } from "react-router";
import { useState } from "react";

// ─── Your existing field components (adjust path as needed) ───────────────────
import {
    ImagePickerField,
    VideoPickerField,
    FilePickerField,
} from "@/appComponents/formFields/formFields";

// ─── The upload utility ───────────────────────────────────────────────────────
import { uploadFiles } from "@/fileUpload.server";

// ─────────────────────────────────────────────────────────────────────────────
// ACTION
// Replaces the manual for-loop from the old page with one utility call.
// Each section has its own field name so we can handle them with different
// options (folder, size limit, allowed types …).
// ─────────────────────────────────────────────────────────────────────────────

export const action = async ({ request }) => {
    // Clone the request so we can read FormData multiple times
    // (React Router passes a single-read stream, so we buffer it first)
    const formData = await request.formData();

    /**
     * We collect results from every field and merge them.
     * Each field uses `uploadFiles` directly so we can pass field-specific options.
     */
    // const { uploadFiles } = await import("@/fileUpload.server");

    // Helper: pull files for a single field from the already-parsed formData
    const getFiles = (field) => formData.getAll(field);

    console.log("files", JSON.stringify(getFiles("images"), null, 2))

    // ── Upload each group with its own validation rules ───────────────────
    const [imagesResult, introResult, videosResult, resumeResult, attachResult] =
        await Promise.all([
            // Gallery images — max 8 × 5 MB, images only
            uploadFiles(getFiles("images"), {
                folder: "images",
                maxFiles: 8,
                maxSize: .5 * 1024 * 1024,
                allowedTypes: ["image/"],
                atomic: true
            }),

            // Intro video — single, max 100 MB, video only
            uploadFiles(getFiles("intro_video"), {
                folder: "videos",
                maxFiles: 1,
                maxSize: 100 * 1024 * 1024,
                allowedTypes: ["video/"],
            }),

            // Course videos — max 5 × 200 MB, video only
            uploadFiles(getFiles("course_videos"), {
                folder: "videos",
                maxFiles: 5,
                maxSize: 200 * 1024 * 1024,
                allowedTypes: ["video/"],
            }),

            // Resume — single PDF / Word, max 5 MB
            uploadFiles(getFiles("resume"), {
                folder: "documents",
                maxFiles: 1,
                maxSize: 5 * 1024 * 1024,
                allowedTypes: ["application/pdf", "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
                allowedExtensions: ["pdf", "doc", "docx"],
            }),

            // Attachments — max 5 mixed files × 10 MB
            uploadFiles(getFiles("attachments"), {
                folder: "attachments",
                maxFiles: 5,
                maxSize: 10 * 1024 * 1024,
                allowedExtensions: ["pdf", "docx", "xlsx", "jpg", "jpeg", "png"],
            }),
        ]);

    // ── Collect all errors per section ────────────────────────────────────
    const sectionErrors = {
        images: imagesResult.errors,
        intro_video: introResult.errors,
        course_videos: videosResult.errors,
        resume: resumeResult.errors,
        attachments: attachResult.errors,
    };

    const hasErrors = Object.values(sectionErrors).some((e) => e.length > 0);

    // ── Merge all uploaded files into one flat list for the UI ────────────
    const allFiles = [
        ...imagesResult.files,
        ...introResult.files,
        ...videosResult.files,
        ...resumeResult.files,
        ...attachResult.files,
    ];

    return Response.json({
        ok: !hasErrors,
        files: allFiles,
        errors: sectionErrors,
        meta: {
            totalUploaded: allFiles.length,
            totalBytes: allFiles.reduce((s, f) => s + f.size, 0),
        },
    });
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Formats bytes to a readable string. */
const fmtBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Section wrapper — groups a field with a label, description, and inline errors.
 *
 * @param {{ label: string, description: string, errors: import("~/utils/uploadFile.server").UploadError[], children: React.ReactNode }} props
 */
function UploadSection({ label, description, errors = [], children }) {
    return (
        <div className="upload-section">
            {/* Section header */}
            <div className="section-header">
                <span className="section-label">{label}</span>
                {description && (
                    <span className="section-description">{description}</span>
                )}
            </div>

            {/* The field component */}
            {children}

            {/* Inline error list for this section */}
            {errors.length > 0 && (
                <ul className="error-list">
                    {errors.map((err, i) => (
                        <li key={i} className="error-item">
                            <span className="error-icon">✕</span>
                            <span>
                                <strong>{err.file}</strong>
                                {err.file ? " — " : ""}
                                {err.message}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/**
 * Renders a single uploaded-file card in the results section.
 *
 * @param {{ file: import("~/utils/uploadFile.server").UploadedFile }} props
 */
function ResultCard({ file }) {
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    return (
        <div className="result-card">
            {/* Preview area */}
            <div className="result-preview">
                {isImage && (
                    <img src={file.url} alt={file.name} className="result-img" />
                )}
                {isVideo && (
                    <video src={file.url} controls className="result-video" />
                )}
                {!isImage && !isVideo && (
                    <div className="result-file-icon">
                        <span className="file-ext">
                            {file.name.split(".").pop().toUpperCase()}
                        </span>
                    </div>
                )}
            </div>

            {/* Metadata */}
            <div className="result-meta">
                <p className="result-name" title={file.name}>
                    {file.name}
                </p>
                <p className="result-detail">
                    {fmtBytes(file.size)} &middot; <code>{file.folder}/</code>
                </p>
                <a
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="result-link"
                >
                    Open ↗
                </a>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function MultiUploaderPage() {
    const submit = useSubmit();
    const navigation = useNavigation();
    const actionData = useActionData();

    const isUploading = navigation.state === "submitting";

    // ── Per-section file state ─────────────────────────────────────────────
    const [images, setImages] = useState([]);
    const [introVideo, setIntroVideo] = useState([]);
    const [courseVideos, setCourseVideos] = useState([]);
    const [resume, setResume] = useState([]);
    const [attachments, setAttachments] = useState([]);

    // ── Submit: append every section under its own field name ─────────────
    const handleSubmit = () => {
        const fd = new FormData();

        images.forEach((f) => fd.append("images", f));
        introVideo.forEach((f) => fd.append("intro_video", f));
        courseVideos.forEach((f) => fd.append("course_videos", f));
        resume.forEach((f) => fd.append("resume", f));
        attachments.forEach((f) => fd.append("attachments", f));

        submit(fd, { method: "post", encType: "multipart/form-data" });
    };

    // ── Total file count for the submit button badge ───────────────────────
    const totalFiles =
        images.length +
        introVideo.length +
        courseVideos.length +
        resume.length +
        attachments.length;

    // ── Section-level errors from the last action ──────────────────────────
    const sectionErrors = actionData?.errors ?? {};

    // ─────────────────────────────────────────────────────────────────────
    return (
        <>
            {/* ── Global styles ─────────────────────────────────────────── */}
            <style>{`
                /* ── Design tokens ──────────────────────────────────── */
                :root {
                    --bg:           #0d0d0f;
                    --surface:      #16161a;
                    --border:       #2a2a30;
                    --border-focus: #5a5aff;
                    --text:         #e8e8f0;
                    --muted:        #7a7a8a;
                    --accent:       #5a5aff;
                    --accent-hover: #7070ff;
                    --error:        #ff4d4d;
                    --success:      #22c55e;
                    --radius:       10px;
                    --font-mono:    "JetBrains Mono", "Fira Mono", monospace;
                    --font-body:    "DM Sans", "Segoe UI", sans-serif;
                }

                /* ── Page shell ─────────────────────────────────────── */
                .uploader-page {
                    min-height: 100vh;
                    background: var(--bg);
                    color: var(--text);
                    font-family: var(--font-body);
                    padding: 48px 24px 80px;
                }

                .uploader-inner {
                    max-width: 760px;
                    margin: 0 auto;
                    display: grid;
                    gap: 10px;
                }

                /* ── Page header ─────────────────────────────────────── */
                .page-header {
                    margin-bottom: 24px;
                }

                .page-title {
                    font-size: 26px;
                    font-weight: 700;
                    letter-spacing: -0.5px;
                    margin: 0 0 6px;
                }

                .page-badge {
                    display: inline-block;
                    font-family: var(--font-mono);
                    font-size: 11px;
                    padding: 3px 8px;
                    border-radius: 4px;
                    background: color-mix(in srgb, var(--accent) 15%, transparent);
                    color: var(--accent);
                    border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
                    margin-bottom: 10px;
                }

                .page-subtitle {
                    color: var(--muted);
                    font-size: 14px;
                    margin: 0;
                }

                /* ── Section card ────────────────────────────────────── */
                .upload-section {
                    background: var(--surface);
                    border: 1px solid var(--border);
                    border-radius: var(--radius);
                    padding: 22px 20px 18px;
                    display: grid;
                    gap: 14px;
                    transition: border-color 0.2s;
                }

                .upload-section:focus-within {
                    border-color: var(--border-focus);
                }

                .section-header {
                    display: flex;
                    align-items: baseline;
                    gap: 10px;
                }

                .section-label {
                    font-size: 13px;
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                    color: var(--text);
                }

                .section-description {
                    font-size: 12px;
                    color: var(--muted);
                }

                /* ── Error list ──────────────────────────────────────── */
                .error-list {
                    list-style: none;
                    margin: 0;
                    padding: 0;
                    display: grid;
                    gap: 6px;
                }

                .error-item {
                    display: flex;
                    align-items: flex-start;
                    gap: 8px;
                    font-size: 12.5px;
                    color: var(--error);
                    background: color-mix(in srgb, var(--error) 8%, transparent);
                    border: 1px solid color-mix(in srgb, var(--error) 20%, transparent);
                    border-radius: 6px;
                    padding: 8px 10px;
                }

                .error-icon {
                    flex-shrink: 0;
                    font-size: 10px;
                    margin-top: 2px;
                }

                /* ── Divider ─────────────────────────────────────────── */
                .divider {
                    height: 1px;
                    background: var(--border);
                    margin: 4px 0;
                }

                /* ── Submit row ──────────────────────────────────────── */
                .submit-row {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding-top: 6px;
                }

                .submit-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 11px 22px;
                    border-radius: var(--radius);
                    background: var(--accent);
                    color: #fff;
                    font-family: var(--font-body);
                    font-size: 14px;
                    font-weight: 600;
                    border: none;
                    cursor: pointer;
                    transition: background 0.15s, transform 0.1s;
                }

                .submit-btn:hover:not(:disabled) {
                    background: var(--accent-hover);
                }

                .submit-btn:active:not(:disabled) {
                    transform: scale(0.98);
                }

                .submit-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .file-badge {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: rgba(255,255,255,0.2);
                    font-size: 11px;
                    font-weight: 700;
                }

                .uploading-text {
                    font-size: 13px;
                    color: var(--muted);
                    animation: pulse 1.4s ease-in-out infinite;
                }

                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50%       { opacity: 0.4; }
                }

                /* ── Results section ─────────────────────────────────── */
                .results-section {
                    margin-top: 10px;
                    background: var(--surface);
                    border: 1px solid var(--border);
                    border-radius: var(--radius);
                    padding: 22px 20px;
                }

                .results-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 18px;
                }

                .results-title {
                    font-size: 13px;
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                }

                .results-meta {
                    font-family: var(--font-mono);
                    font-size: 11px;
                    color: var(--muted);
                }

                .results-ok-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    font-size: 12px;
                    padding: 3px 10px;
                    border-radius: 20px;
                }

                .results-ok-badge.ok {
                    background: color-mix(in srgb, var(--success) 12%, transparent);
                    color: var(--success);
                    border: 1px solid color-mix(in srgb, var(--success) 25%, transparent);
                }

                .results-ok-badge.fail {
                    background: color-mix(in srgb, var(--error) 12%, transparent);
                    color: var(--error);
                    border: 1px solid color-mix(in srgb, var(--error) 25%, transparent);
                }

                /* ── Result cards grid ───────────────────────────────── */
                .result-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
                    gap: 14px;
                }

                .result-card {
                    background: var(--bg);
                    border: 1px solid var(--border);
                    border-radius: 8px;
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                    transition: border-color 0.2s;
                }

                .result-card:hover {
                    border-color: var(--border-focus);
                }

                .result-preview {
                    width: 100%;
                    aspect-ratio: 16/9;
                    background: #111;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                }

                .result-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .result-video {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                }

                .result-file-icon {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .file-ext {
                    font-family: var(--font-mono);
                    font-size: 13px;
                    font-weight: 700;
                    color: var(--accent);
                    border: 2px solid var(--accent);
                    padding: 4px 8px;
                    border-radius: 4px;
                }

                .result-meta {
                    padding: 10px 12px 12px;
                    display: grid;
                    gap: 3px;
                }

                .result-name {
                    font-size: 12px;
                    font-weight: 600;
                    color: var(--text);
                    margin: 0;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .result-detail {
                    font-family: var(--font-mono);
                    font-size: 10.5px;
                    color: var(--muted);
                    margin: 0;
                }

                .result-detail code {
                    background: none;
                    color: var(--accent);
                    font-size: inherit;
                }

                .result-link {
                    font-size: 11.5px;
                    color: var(--accent);
                    text-decoration: none;
                    margin-top: 2px;
                }

                .result-link:hover {
                    text-decoration: underline;
                }

                .empty-results {
                    text-align: center;
                    color: var(--muted);
                    font-size: 13px;
                    padding: 20px 0;
                }
            `}</style>

            {/* ── Page ────────────────────────────────────────────────────── */}
            <div className="uploader-page">
                <div className="uploader-inner">

                    {/* Page header */}
                    <div className="page-header">
                        <div className="page-badge">uploadFile.server · test page</div>
                        <h1 className="page-title">Multi File Uploader</h1>
                        <p className="page-subtitle">
                            Upload images, videos, and documents — each section has
                            its own validation rules.
                        </p>
                    </div>

                    {/* ── Gallery Images ──────────────────────────────────── */}
                    <UploadSection
                        label="Gallery Images"
                        description="max 8 files · 5 MB each · images only"
                        errors={sectionErrors.images}
                    >
                        <ImagePickerField
                            label=""
                            value={images}
                            setValue={setImages}
                            multiple={false}
                            maxFiles={8}
                            maxSize={5 * 1024 * 1024}
                            previewMode="list"
                        />
                    </UploadSection>

                    {/* ── Intro Video (single) ────────────────────────────── */}
                    <UploadSection
                        label="Intro Video"
                        description="single file · max 100 MB · MP4 recommended"
                        errors={sectionErrors.intro_video}
                    >
                        <VideoPickerField
                            label=""
                            value={introVideo}
                            setValue={setIntroVideo}
                            multiple={false}
                            maxSize={100 * 1024 * 1024}
                        />
                    </UploadSection>

                    {/* ── Course Videos (multi) ────────────────────────────── */}
                    <UploadSection
                        label="Course Videos"
                        description="max 5 files · 200 MB each"
                        errors={sectionErrors.course_videos}
                    >
                        <VideoPickerField
                            label=""
                            value={courseVideos}
                            setValue={setCourseVideos}
                            multiple
                            maxFiles={5}
                            maxSize={200 * 1024 * 1024}
                        />
                    </UploadSection>

                    {/* ── Resume ──────────────────────────────────────────── */}
                    <UploadSection
                        label="Resume / CV"
                        description="single file · PDF or Word · max 5 MB"
                        errors={sectionErrors.resume}
                    >
                        <FilePickerField
                            label=""
                            value={resume}
                            setValue={setResume}
                            accept=".pdf,.doc,.docx"
                            multiple={false}
                            maxSize={5 * 1024 * 1024}
                        />
                    </UploadSection>

                    {/* ── Attachments ──────────────────────────────────────── */}
                    <UploadSection
                        label="Attachments"
                        description="max 5 files · 10 MB each · PDF, DOCX, XLSX, JPG/PNG"
                        errors={sectionErrors.attachments}
                    >
                        <FilePickerField
                            label=""
                            value={attachments}
                            setValue={setAttachments}
                            accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
                            multiple
                            maxFiles={5}
                            maxSize={10 * 1024 * 1024}
                        />
                    </UploadSection>

                    <div className="divider" />

                    {/* ── Submit ───────────────────────────────────────────── */}
                    <div className="submit-row">
                        <button
                            onClick={handleSubmit}
                            disabled={isUploading || totalFiles === 0}
                            className="submit-btn"
                        >
                            {isUploading ? (
                                "Uploading…"
                            ) : (
                                <>
                                    Upload All Files
                                    {totalFiles > 0 && (
                                        <span className="file-badge">{totalFiles}</span>
                                    )}
                                </>
                            )}
                        </button>

                        {isUploading && (
                            <span className="uploading-text">
                                Saving to disk…
                            </span>
                        )}
                    </div>

                    {/* ── Results ──────────────────────────────────────────── */}
                    {actionData && (
                        <div className="results-section">
                            <div className="results-header">
                                <span className="results-title">Upload Result</span>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <span className="results-meta">
                                        {actionData.meta?.totalUploaded ?? 0} files
                                        &nbsp;·&nbsp;
                                        {fmtBytes(actionData.meta?.totalBytes ?? 0)}
                                    </span>
                                    <span className={`results-ok-badge ${actionData.ok ? "ok" : "fail"}`}>
                                        {actionData.ok ? "✓ All saved" : "⚠ Partial"}
                                    </span>
                                </div>
                            </div>

                            {actionData.files?.length > 0 ? (
                                <div className="result-grid">
                                    {actionData.files.map((file, i) => (
                                        <ResultCard key={i} file={file} />
                                    ))}
                                </div>
                            ) : (
                                <p className="empty-results">No files were uploaded.</p>
                            )}
                        </div>
                    )}

                    <pre>{JSON.stringify(actionData, null, 2)}</pre>

                </div>
            </div>
        </>
    );
}