import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useFetcher, useLoaderData, useNavigate } from "react-router";
import { createPortal } from "react-dom";

import fs from "node:fs/promises";
import path from "node:path";

import prisma from "../../../db.server";

import FileUploader from "../../../dashboardComponents/fileUploader";
import RichTextEditor from "../../../richtextEditor/RichTextEditor";

import "../../../css/dashboard/projects/details.css";

import slugify from "slugify";

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const safeJsonParse = (value, fallback = []) => {
    try {
        if (!value) return fallback;

        if (Array.isArray(value)) return value;
        if (typeof value === "object") return value;

        return JSON.parse(value);
    } catch {
        return fallback;
    }
};

async function saveProjectFile(file, subfolder = "files") {
    const uploadDir = path.join(
        process.cwd(),
        "public",
        "uploads",
        "projects",
        subfolder
    );

    await fs.mkdir(uploadDir, { recursive: true });

    const safeName = file.name
        .replace(/\s+/g, "-")
        .replace(/[^a-zA-Z0-9.-]/g, "")
        .toLowerCase();

    const filename = `${Date.now()}-${safeName}`;

    const filepath = path.join(uploadDir, filename);

    const buffer = Buffer.from(await file.arrayBuffer());

    await fs.writeFile(filepath, buffer);

    return `/uploads/projects/${subfolder}/${filename}`;
}

// ─────────────────────────────────────────────────────────────
// Pill Input
// ─────────────────────────────────────────────────────────────

function PillInput({
    label,
    items = [],
    onAdd,
    onRemove,
    placeholder,
    colorClass = "",
}) {
    const [input, setInput] = useState("");
    const inputRef = useRef(null);

    const addValue = () => {
        const value = input.trim();

        if (!value) return;

        onAdd(value);

        setInput("");
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addValue();
        }

        if (e.key === "Backspace" && !input && items.length) {
            onRemove(items.length - 1);
        }
    };

    return (
        <div className="pill-field">
            <label className="detail-label">{label}</label>

            <div
                className="pill-input-wrap"
                onClick={() => inputRef.current?.focus()}
            >
                <div className="pill-list">
                    {items.map((item, index) => (
                        <span
                            key={`${item}-${index}`}
                            className={`pill ${colorClass}`}
                        >
                            {item}

                            <button
                                type="button"
                                className="pill-remove"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onRemove(index);
                                }}
                            >
                                ×
                            </button>
                        </span>
                    ))}

                    <input
                        ref={inputRef}
                        className="pill-text-input"
                        value={input}
                        placeholder={
                            items.length === 0 ? placeholder : ""
                        }
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                </div>
            </div>

            <p className="pill-hint">
                Press Enter or comma to add
            </p>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// Delete Modal
// ─────────────────────────────────────────────────────────────

function DeleteModal({ title, onConfirm, onCancel }) {
    return (
        <div className="modal-backdrop" onClick={onCancel}>
            <div
                className="modal-box"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-icon">⚠</div>

                <h2 className="modal-title">
                    Delete project?
                </h2>

                <p className="modal-desc">
                    <strong>{title}</strong> will be permanently
                    removed.
                    <br />
                    This action cannot be undone.
                </p>

                <div className="modal-actions">
                    <button
                        className="btn-cancel"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>

                    <button
                        className="btn-confirm-delete"
                        onClick={onConfirm}
                    >
                        Delete Permanently
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────────────

function Toast({ type = "success", message, onClose }) {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose?.();
        }, 3000);

        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className={`toast-popup ${type}`}>
            <span className="toast-icon">
                {type === "success" ? "✓" : "✕"}
            </span>

            <span className="toast-msg">{message}</span>

            <button
                className="toast-close"
                onClick={onClose}
            >
                ×
            </button>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────

export default function ProjectDetailPage() {
    const { project } = useLoaderData();

    const fetcher = useFetcher();

    const navigate = useNavigate();

    const [mounted, setMounted] = useState(false);

    const [showDelete, setShowDelete] = useState(false);

    const [toast, setToast] = useState(null);

    // ── Files ─────────────────────────────────

    const [thumbnailFile, setThumbnailFile] = useState(null);

    const [extraFile, setExtraFile] = useState(null);

    const [galleryFiles, setGalleryFiles] = useState([]);

    // ── Form ──────────────────────────────────

    const [form, setForm] = useState({
        title: project?.title || "",
        category: project?.category || "shopify",

        shortDesc: project?.shortDesc || "",
        content: project?.content || "",

        liveUrl: project?.liveUrl || "",
        repoUrl: project?.repoUrl || "",
        caseStudyUrl: project?.caseStudyUrl || "",

        clientName: project?.clientName || "",
        projectType: project?.projectType || "",

        role: project?.role || "",

        duration: project?.duration || "",

        completionDate: project?.completionDate
            ? new Date(project.completionDate)
                .toISOString()
                .split("T")[0]
            : "",

        challenge: project?.challenge || "",
        solution: project?.solution || "",

        typography: project?.typography || "",

        featured: project?.featured ?? false,
        isVisible: project?.isVisible ?? true,

        sortOrder: project?.sortOrder ?? 0,
    });

    // ── Arrays ────────────────────────────────

    const [tags, setTags] = useState(
        safeJsonParse(project?.tags, [])
    );

    const [techStack, setTechStack] = useState(
        safeJsonParse(project?.techStack, [])
    );

    const [toolsUsed, setToolsUsed] = useState(
        safeJsonParse(project?.toolsUsed, [])
    );

    const [results, setResults] = useState(
        safeJsonParse(project?.results, [])
    );

    const [responsibilities, setResponsibilities] =
        useState(
            safeJsonParse(
                project?.responsibilities,
                []
            )
        );

    const [colorPalette, setColorPalette] =
        useState(
            safeJsonParse(project?.colorPalette, [])
        );

    const [images, setImages] = useState(
        safeJsonParse(project?.images, [])
    );

    // ─────────────────────────────────────────

    const initialData = useRef("");

    useEffect(() => {
        setMounted(true);

        initialData.current = JSON.stringify({
            form,
            tags,
            techStack,
            toolsUsed,
            results,
            responsibilities,
            colorPalette,
            images,
        });
    }, []);

    // ─────────────────────────────────────────

    const currentData = JSON.stringify({
        form,
        tags,
        techStack,
        toolsUsed,
        results,
        responsibilities,
        colorPalette,
        images,
    });

    const isDirty =
        currentData !== initialData.current ||
        thumbnailFile ||
        extraFile ||
        galleryFiles.length > 0;

    // ─────────────────────────────────────────

    useEffect(() => {
        if (fetcher.data?.success) {
            setToast({
                type: "success",
                message: fetcher.data.success,
            });

            initialData.current = currentData;
        }

        if (fetcher.data?.error) {
            setToast({
                type: "error",
                message: fetcher.data.error,
            });
        }

        if (fetcher.data?.deleted) {
            navigate("/dashboard/projects");
        }
    }, [fetcher.data]);

    // ─────────────────────────────────────────

    const addItem = (setter) => (value) => {
        setter((prev) => [...new Set([...prev, value])]);
    };

    const removeItem = (setter) => (index) => {
        setter((prev) =>
            prev.filter((_, i) => i !== index)
        );
    };

    // ─────────────────────────────────────────

    const handleSave = () => {
        if (!form.title.trim()) {
            setToast({
                type: "error",
                message: "Project title is required",
            });

            return;
        }

        const fd = new FormData();

        fd.append("_action", "update");

        Object.entries(form).forEach(([key, value]) => {
            fd.append(key, value ?? "");
        });

        fd.append("tags", JSON.stringify(tags));

        fd.append(
            "techStack",
            JSON.stringify(techStack)
        );

        fd.append(
            "toolsUsed",
            JSON.stringify(toolsUsed)
        );

        fd.append("results", JSON.stringify(results));

        fd.append(
            "responsibilities",
            JSON.stringify(responsibilities)
        );

        fd.append(
            "colorPalette",
            JSON.stringify(colorPalette)
        );

        fd.append("images", JSON.stringify(images));

        if (thumbnailFile) {
            fd.append("thumbnail", thumbnailFile);
        }

        if (extraFile) {
            fd.append("extraFile", extraFile);
        }

        galleryFiles.forEach((file) => {
            fd.append("galleryImages", file);
        });

        fetcher.submit(fd, {
            method: "post",
            encType: "multipart/form-data",
        });
    };

    // ─────────────────────────────────────────

    const handleDiscard = () => {
        window.location.reload();
    };

    // ─────────────────────────────────────────

    const handleDelete = () => {
        const fd = new FormData();

        fd.append("_action", "delete");

        fetcher.submit(fd, {
            method: "post",
        });
    };

    // ─────────────────────────────────────────

    const isSaving = fetcher.state !== "idle";

    // ─────────────────────────────────────────

    return (
        <div className="detail-root">
            {/* ── Top ───────────────────── */}

            <div className="detail-top-nav">
                <div className="detail-header-info">
                    <div className="detail-breadcrumb">
                        <Link to="/dashboard/projects">
                            Projects
                        </Link>

                        <span>/</span>

                        <span>Edit</span>
                    </div>

                    <h1 className="detail-page-title">
                        {form.title || "Untitled Project"}
                    </h1>
                </div>

                <div className="detail-nav-right">
                    <span
                        className={`status-dot ${isSaving
                            ? "saving"
                            : isDirty
                                ? "dirty"
                                : "clean"
                            }`}
                    >
                        <span className="dot-pulse" />

                        {isSaving
                            ? "Saving..."
                            : isDirty
                                ? "Unsaved"
                                : "Saved"}
                    </span>

                    <button
                        className="btn-delete"
                        disabled={isSaving}
                        onClick={() =>
                            setShowDelete(true)
                        }
                    >
                        Delete
                    </button>

                    <button
                        className="btn-update"
                        disabled={
                            isSaving ||
                            !isDirty ||
                            !form.title.trim()
                        }
                        onClick={handleSave}
                    >
                        {isSaving
                            ? "Saving..."
                            : "Update Project"}
                    </button>
                </div>
            </div>

            {/* ── Layout ────────────────── */}

            <div className="detail-grid">
                {/* LEFT */}

                <div className="detail-left">
                    {/* Project Story */}

                    <div className="detail-card">
                        <div className="detail-card-header">
                            <span className="card-chip">
                                01
                            </span>

                            <span className="detail-card-title">
                                Project Story
                            </span>
                        </div>

                        <input
                            className="detail-input"
                            placeholder="Project Title"
                            value={form.title}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    title:
                                        e.target.value,
                                }))
                            }
                        />

                        <textarea
                            rows={3}
                            className="detail-input"
                            placeholder="Short Description"
                            value={form.shortDesc}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    shortDesc:
                                        e.target.value,
                                }))
                            }
                        />

                        <RichTextEditor
                            value={form.content}
                            onChange={(value) =>
                                setForm((prev) => ({
                                    ...prev,
                                    content: value,
                                }))
                            }
                        />
                    </div>

                    {/* Challenge */}

                    <div className="detail-card">
                        <div className="detail-card-header">
                            <span className="card-chip">
                                02
                            </span>

                            <span className="detail-card-title">
                                Challenge & Solution
                            </span>
                        </div>

                        <textarea
                            rows={5}
                            className="detail-input"
                            placeholder="Project Challenge"
                            value={form.challenge}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    challenge:
                                        e.target.value,
                                }))
                            }
                        />

                        <textarea
                            rows={5}
                            className="detail-input"
                            placeholder="Your Solution"
                            value={form.solution}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    solution:
                                        e.target.value,
                                }))
                            }
                        />
                    </div>

                    {/* Meta */}

                    <div className="detail-card">
                        <div className="detail-card-header">
                            <span className="card-chip">
                                03
                            </span>

                            <span className="detail-card-title">
                                Project Metadata
                            </span>
                        </div>

                        <PillInput
                            label="Tags"
                            items={tags}
                            onAdd={addItem(setTags)}
                            onRemove={removeItem(
                                setTags
                            )}
                            placeholder="shopify"
                            colorClass="pill-blue"
                        />

                        <PillInput
                            label="Tech Stack"
                            items={techStack}
                            onAdd={addItem(
                                setTechStack
                            )}
                            onRemove={removeItem(
                                setTechStack
                            )}
                            placeholder="React"
                            colorClass="pill-gold"
                        />

                        <PillInput
                            label="Tools Used"
                            items={toolsUsed}
                            onAdd={addItem(
                                setToolsUsed
                            )}
                            onRemove={removeItem(
                                setToolsUsed
                            )}
                            placeholder="Figma"
                            colorClass="pill-purple"
                        />

                        <PillInput
                            label="Results"
                            items={results}
                            onAdd={addItem(
                                setResults
                            )}
                            onRemove={removeItem(
                                setResults
                            )}
                            placeholder="+150% conversion"
                            colorClass="pill-green"
                        />

                        <PillInput
                            label="Responsibilities"
                            items={responsibilities}
                            onAdd={addItem(
                                setResponsibilities
                            )}
                            onRemove={removeItem(
                                setResponsibilities
                            )}
                            placeholder="Frontend Development"
                            colorClass="pill-blue"
                        />

                        <PillInput
                            label="Color Palette"
                            items={colorPalette}
                            onAdd={addItem(
                                setColorPalette
                            )}
                            onRemove={removeItem(
                                setColorPalette
                            )}
                            placeholder="#000000"
                            colorClass="pill-purple"
                        />
                    </div>
                </div>

                {/* RIGHT */}

                <div className="detail-sidebar">
                    <div className="detail-card detail-card-sticky">
                        <div className="detail-card-header">
                            <span className="card-chip">
                                04
                            </span>

                            <span className="detail-card-title">
                                Media & Details
                            </span>
                        </div>

                        {/* Thumbnail */}

                        <div className="detail-field">
                            <label className="detail-label">
                                Thumbnail
                            </label>

                            <FileUploader
                                accept="image/*"
                                previewUrl={
                                    project?.thumbnailUrl
                                }
                                onChange={(
                                    file,
                                    preview
                                ) => {
                                    setThumbnailFile(
                                        file
                                    );
                                }}
                            />
                        </div>

                        {/* Gallery */}

                        <div className="detail-field">
                            <label className="detail-label">
                                Gallery Images
                            </label>

                            <FileUploader
                                accept="image/*"
                                multiple
                                previewUrls={images}
                                onChange={(files) => {
                                    setGalleryFiles(
                                        Array.isArray(
                                            files
                                        )
                                            ? files
                                            : [files]
                                    );
                                }}
                            />
                        </div>

                        {/* Extra File */}

                        <div className="detail-field">
                            <label className="detail-label">
                                Attachment
                            </label>

                            <FileUploader
                                accept=".pdf,.zip,.rar,.doc,.docx,.mp4,.mov"
                                previewUrl={
                                    project?.extraFileUrl
                                }
                                onChange={(file) =>
                                    setExtraFile(file)
                                }
                            />
                        </div>

                        {/* Inputs */}

                        <select
                            className="detail-input"
                            value={form.category}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    category:
                                        e.target.value,
                                }))
                            }
                        >
                            <option value="shopify">
                                Shopify
                            </option>

                            <option value="react">
                                React
                            </option>

                            <option value="fullstack">
                                Fullstack
                            </option>

                            <option value="ui-ux">
                                UI / UX
                            </option>

                            <option value="branding">
                                Branding
                            </option>

                            <option value="backend">
                                Backend
                            </option>
                        </select>

                        <input
                            className="detail-input"
                            placeholder="Client Name"
                            value={form.clientName}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    clientName:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Project Type"
                            value={form.projectType}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    projectType:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Role"
                            value={form.role}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    role:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Duration"
                            value={form.duration}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    duration:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            type="date"
                            className="detail-input"
                            value={
                                form.completionDate
                            }
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    completionDate:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Live URL"
                            value={form.liveUrl}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    liveUrl:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Repo URL"
                            value={form.repoUrl}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    repoUrl:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Case Study URL"
                            value={form.caseStudyUrl}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    caseStudyUrl:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            className="detail-input"
                            placeholder="Typography"
                            value={form.typography}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    typography:
                                        e.target.value,
                                }))
                            }
                        />

                        <input
                            type="number"
                            className="detail-input"
                            placeholder="Sort Order"
                            value={form.sortOrder}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    sortOrder:
                                        Number(
                                            e.target
                                                .value
                                        ),
                                }))
                            }
                        />

                        {/* Toggles */}

                        <label className="visibility-toggle">
                            <input
                                type="checkbox"
                                checked={
                                    form.featured
                                }
                                onChange={(e) =>
                                    setForm(
                                        (prev) => ({
                                            ...prev,
                                            featured:
                                                e
                                                    .target
                                                    .checked,
                                        })
                                    )
                                }
                            />

                            <span className="toggle-track">
                                <span className="toggle-thumb" />
                            </span>

                            <span className="toggle-label">
                                Featured
                            </span>
                        </label>

                        <label className="visibility-toggle">
                            <input
                                type="checkbox"
                                checked={
                                    form.isVisible
                                }
                                onChange={(e) =>
                                    setForm(
                                        (prev) => ({
                                            ...prev,
                                            isVisible:
                                                e
                                                    .target
                                                    .checked,
                                        })
                                    )
                                }
                            />

                            <span className="toggle-track">
                                <span className="toggle-thumb" />
                            </span>

                            <span className="toggle-label">
                                Public Visible
                            </span>
                        </label>
                    </div>
                </div>
            </div>

            {/* Portal */}

            {mounted &&
                createPortal(
                    <>
                        {/* Bottom Bar */}

                        <div
                            className={`unsaved-bar ${isDirty
                                ? "active"
                                : ""
                                }`}
                        >
                            <div className="unsaved-content">
                                <span className="unsaved-icon">
                                    ◈
                                </span>

                                <span className="unsaved-text">
                                    You have unsaved
                                    changes
                                </span>

                                <div className="unsaved-actions">
                                    <button
                                        className="btn-discard"
                                        onClick={
                                            handleDiscard
                                        }
                                    >
                                        Discard
                                    </button>

                                    <button
                                        className="btn-save-mini"
                                        onClick={
                                            handleSave
                                        }
                                        disabled={
                                            isSaving
                                        }
                                    >
                                        {isSaving
                                            ? "Saving..."
                                            : "Save Changes"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Toast */}

                        {toast && (
                            <Toast
                                type={toast.type}
                                message={
                                    toast.message
                                }
                                onClose={() =>
                                    setToast(null)
                                }
                            />
                        )}

                        {/* Delete */}

                        {showDelete && (
                            <DeleteModal
                                title={form.title}
                                onCancel={() =>
                                    setShowDelete(
                                        false
                                    )
                                }
                                onConfirm={
                                    handleDelete
                                }
                            />
                        )}
                    </>,
                    document.body
                )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// Loader
// ─────────────────────────────────────────────────────────────

export async function loader({ params }) {
    try {
        const project =
            await prisma.project.findUnique({
                where: {
                    id: params.id,
                },
            });

        if (!project) {
            throw new Response(
                "Project not found",
                {
                    status: 404,
                }
            );
        }

        return { project };
    } catch (error) {
        console.error(
            "[PROJECT_LOADER]",
            error
        );

        throw new Response(
            "Failed to load project",
            {
                status: 500,
            }
        );
    }
}

// ─────────────────────────────────────────────────────────────
// Action
// ─────────────────────────────────────────────────────────────

export async function action({
    request,
    params,
}) {
    try {
        const fd = await request.formData();

        const actionType = fd.get("_action");

        // ── Delete ───────────────────────────

        if (actionType === "delete") {
            await prisma.project.delete({
                where: {
                    id: params.id,
                },
            });

            return {
                success:
                    "Project deleted successfully",
                deleted: true,
            };
        }

        // ── Update ───────────────────────────

        if (actionType === "update") {
            const title = fd
                .get("title")
                ?.toString()
                ?.trim();

            if (!title) {
                return {
                    error:
                        "Project title is required",
                };
            }

            const existingProject =
                await prisma.project.findFirst({
                    where: {
                        slug: slugify(title, {
                            lower: true,
                            strict: true,
                        }),

                        id: {
                            not: params.id,
                        },
                    },
                });

            if (existingProject) {
                return {
                    error:
                        "Another project with this title already exists",
                };
            }

            // ── Existing Project ────────────

            const currentProject =
                await prisma.project.findUnique({
                    where: {
                        id: params.id,
                    },
                });

            if (!currentProject) {
                return {
                    error:
                        "Project not found",
                };
            }

            // ── Thumbnail ───────────────────

            let thumbnailUrl =
                currentProject.thumbnailUrl;

            const thumbnail =
                fd.get("thumbnail");

            if (
                thumbnail instanceof File &&
                thumbnail.size > 0
            ) {
                thumbnailUrl =
                    await saveProjectFile(
                        thumbnail,
                        "thumbnails"
                    );
            }

            // ── Extra File ──────────────────

            let extraFileUrl =
                currentProject.extraFileUrl;

            const extraFile =
                fd.get("extraFile");

            if (
                extraFile instanceof File &&
                extraFile.size > 0
            ) {
                extraFileUrl =
                    await saveProjectFile(
                        extraFile,
                        "files"
                    );
            }

            // ── Gallery ─────────────────────

            let galleryImages = safeJsonParse(
                currentProject.images,
                []
            );

            const galleryFiles =
                fd.getAll("galleryImages");

            if (galleryFiles?.length) {
                const uploaded =
                    await Promise.all(
                        galleryFiles.map(
                            async (file) => {
                                if (
                                    file instanceof
                                    File &&
                                    file.size > 0
                                ) {
                                    return saveProjectFile(
                                        file,
                                        "gallery"
                                    );
                                }

                                return null;
                            }
                        )
                    );

                galleryImages = [
                    ...galleryImages,
                    ...uploaded.filter(Boolean),
                ];
            }

            // ── Update ──────────────────────

            await prisma.project.update({
                where: {
                    id: params.id,
                },

                data: {
                    title,

                    slug: slugify(title, {
                        lower: true,
                        strict: true,
                    }),

                    category:
                        fd.get("category"),

                    shortDesc:
                        fd.get("shortDesc"),

                    content:
                        fd.get("content"),

                    thumbnailUrl,

                    images: galleryImages,

                    extraFileUrl,

                    liveUrl:
                        fd.get("liveUrl") ||
                        null,

                    repoUrl:
                        fd.get("repoUrl") ||
                        null,

                    caseStudyUrl:
                        fd.get(
                            "caseStudyUrl"
                        ) || null,

                    tags: JSON.parse(
                        fd.get("tags") || "[]"
                    ),

                    techStack: JSON.parse(
                        fd.get(
                            "techStack"
                        ) || "[]"
                    ),

                    toolsUsed: JSON.parse(
                        fd.get(
                            "toolsUsed"
                        ) || "[]"
                    ),

                    clientName:
                        fd.get(
                            "clientName"
                        ) || null,

                    projectType:
                        fd.get(
                            "projectType"
                        ) || null,

                    completionDate: fd.get(
                        "completionDate"
                    )
                        ? new Date(
                            fd.get(
                                "completionDate"
                            )
                        )
                        : null,

                    duration:
                        fd.get("duration") ||
                        null,

                    challenge:
                        fd.get("challenge") ||
                        null,

                    solution:
                        fd.get("solution") ||
                        null,

                    results: JSON.parse(
                        fd.get("results") ||
                        "[]"
                    ),

                    role:
                        fd.get("role") ||
                        null,

                    responsibilities:
                        JSON.parse(
                            fd.get(
                                "responsibilities"
                            ) || "[]"
                        ),

                    colorPalette:
                        JSON.parse(
                            fd.get(
                                "colorPalette"
                            ) || "[]"
                        ),

                    typography:
                        fd.get(
                            "typography"
                        ) || null,

                    featured:
                        fd.get("featured") ===
                        "true",

                    isVisible:
                        fd.get("isVisible") ===
                        "true",

                    sortOrder: Number(
                        fd.get("sortOrder") ||
                        0
                    ),
                },
            });

            return {
                success:
                    "Project updated successfully",
            };
        }

        return {
            error: "Invalid action",
        };
    } catch (error) {
        console.error(
            "[PROJECT_ACTION]",
            error
        );

        return {
            error:
                "Something went wrong while updating project",
        };
    }
}