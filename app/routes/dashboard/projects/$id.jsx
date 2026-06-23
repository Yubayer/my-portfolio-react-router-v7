import { useCallback, useEffect } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import path from "node:path";
import fs from "node:fs/promises";
import prisma from "@/db.server";
import slugify from "slugify";
import {
    FieldCard,
    TextField,
    TextArea,
    SelectField,
    SwitchField,
    ImagePickerField,
    FilePickerField,
    UrlField,
    NumberField,
} from "@/appComponents/formFields/formFields";
import { Breadcrumbs, Button, ButtonGroup, PageHeader } from "@/appComponents/components/Index";
import { Card } from "@/appComponents/components/Card";
import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import Modal from "@/appComponents/components/Modal";
import SaveBar from "@/appComponents/savebar/SaveBar";
import RichTextEditor from "@/richtextEditor/RichTextEditor";
import { useFormState, str, bool, arr, num } from "@/hooks/useFormStateV2";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import { useToast } from "@/appComponents/toaster/useToast";
import { useState } from "react";
import {
    Save, Trash2, ExternalLink, BookOpen, Lightbulb,
    Code2, BarChart2, Settings2, Paperclip, Link2,
    Palette, AlertTriangle, Eye, EyeOff, Star, Plus,
    Image as ImageIcon,
} from "lucide-react";

// ── Helpers ───────────────────────────────────────────────────────────────────
const safeArr = (val) => {
    if (Array.isArray(val)) return val;
    try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; } catch { return []; }
};

async function saveProjectFile(file, subfolder = "files") {
    const uploadDir = path.join(process.cwd(), "public", "uploads", "projects", subfolder);
    await fs.mkdir(uploadDir, { recursive: true });
    const safeName = file.name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9.-]/g, "").toLowerCase();
    const filename = `${Date.now()}-${safeName}`;
    const filepath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filepath, buffer);
    return `/uploads/projects/${subfolder}/${filename}`;
}

// ── Options ───────────────────────────────────────────────────────────────────
const CATEGORY_OPTIONS = [
    { label: "React Application", value: "react" },
    { label: "Full Stack", value: "fullstack" },
    { label: "UI/UX Design", value: "ui-ux" },
    { label: "Shopify", value: "shopify" },
    { label: "Mobile App", value: "mobile" },
    { label: "Backend / API", value: "backend" },
    { label: "Other", value: "other" },
];

const PROJECT_TYPE_OPTIONS = [
    { label: "Select Type", value: "" },
    { label: "Freelance", value: "freelance" },
    { label: "Agency", value: "agency" },
    { label: "Personal", value: "personal" },
    { label: "Internship", value: "internship" },
    { label: "Contract", value: "contract" },
];

// ── Form helpers ──────────────────────────────────────────────────────────────
function buildFormState(data) {
    return {
        title: str(data?.title),
        category: str(data?.category ?? "react"),
        shortDesc: str(data?.shortDesc),
        content: str(data?.content),
        liveUrl: str(data?.liveUrl),
        repoUrl: str(data?.repoUrl),
        caseStudyUrl: str(data?.caseStudyUrl),
        figmaUrl: str(data?.figmaUrl),
        videoUrl: str(data?.videoUrl),
        clientName: str(data?.clientName),
        projectType: str(data?.projectType),
        role: str(data?.role),
        duration: str(data?.duration),
        completionDate: data?.completionDate
            ? new Date(data.completionDate).toISOString().split("T")[0]
            : "",
        challenge: str(data?.challenge),
        solution: str(data?.solution),
        typography: str(data?.typography),
        tags: arr(data?.tags),
        techStack: arr(data?.techStack),
        toolsUsed: arr(data?.toolsUsed),
        responsibilities: arr(data?.responsibilities),
        results: arr(data?.results),
        colorPalette: arr(data?.colorPalette),
        images: arr(data?.images),
        isVisible: bool(data?.isVisible ?? true),
        featured: bool(data?.featured ?? false),
        sortOrder: num(data?.sortOrder ?? 0),
        thumbnailUrl: str(data?.thumbnailUrl),
        extraFileUrl: str(data?.extraFileUrl),
    };
}

// ── Loader & Action ───────────────────────────────────────────────────────────
export async function loader({ params }) {
    const project = await prisma.project.findUnique({ where: { id: params.id } });
    if (!project) throw new Response("Not Found", { status: 404 });
    return { project };
}

export async function action({ request, params }) {
    const fd = await request.formData();
    const actionType = fd.get("_action");

    try {
        if (actionType === "delete") {
            await prisma.project.delete({ where: { id: params.id } });
            return { success: "Project deleted successfully", deleted: true };
        }

        if (actionType === "update") {
            const title = fd.get("title")?.toString().trim();
            if (!title) return { error: "Project title is required" };

            const existing = await prisma.project.findFirst({
                where: { slug: slugify(title, { lower: true, strict: true }), id: { not: params.id } }
            });
            if (existing) return { error: "Another project with this title already exists" };

            const current = await prisma.project.findUnique({ where: { id: params.id } });
            if (!current) return { error: "Project not found" };

            // Thumbnail
            let thumbnailUrl = current.thumbnailUrl;
            const thumbnailFile = fd.get("thumbnail");
            if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
                thumbnailUrl = await saveProjectFile(thumbnailFile, "thumbnails");
            }
            if (fd.get("removeThumbnail") === "true") thumbnailUrl = null;

            // Extra file
            let extraFileUrl = current.extraFileUrl;
            const extraFile = fd.get("extraFile");
            if (extraFile instanceof File && extraFile.size > 0) {
                extraFileUrl = await saveProjectFile(extraFile, "files");
            }
            if (fd.get("removeExtraFile") === "true") extraFileUrl = null;

            // Gallery
            let galleryImages = safeArr(current.images);
            const galleryFiles = fd.getAll("galleryImages");
            if (galleryFiles?.length) {
                const uploaded = await Promise.all(
                    galleryFiles.map(file =>
                        file instanceof File && file.size > 0
                            ? saveProjectFile(file, "gallery")
                            : null
                    )
                );
                galleryImages = [...galleryImages, ...uploaded.filter(Boolean)];
            }

            // Apply gallery removals
            const removedImagesRaw = fd.get("removedGalleryImages");
            if (removedImagesRaw) {
                const removed = JSON.parse(removedImagesRaw);
                galleryImages = galleryImages.filter(url => !removed.includes(url));
            }

            const parseArr = (key) => { try { return JSON.parse(fd.get(key) || "[]"); } catch { return []; } };

            await prisma.project.update({
                where: { id: params.id },
                data: {
                    title,
                    slug: slugify(title, { lower: true, strict: true }),
                    category: fd.get("category"),
                    shortDesc: fd.get("shortDesc"),
                    content: fd.get("content"),
                    thumbnailUrl,
                    images: galleryImages,
                    extraFileUrl,
                    liveUrl: fd.get("liveUrl") || null,
                    repoUrl: fd.get("repoUrl") || null,
                    caseStudyUrl: fd.get("caseStudyUrl") || null,
                    figmaUrl: fd.get("figmaUrl") || null,
                    videoUrl: fd.get("videoUrl") || null,
                    clientName: fd.get("clientName") || null,
                    projectType: fd.get("projectType") || null,
                    role: fd.get("role") || null,
                    duration: fd.get("duration") || null,
                    completionDate: fd.get("completionDate") ? new Date(fd.get("completionDate")) : null,
                    challenge: fd.get("challenge") || null,
                    solution: fd.get("solution") || null,
                    typography: fd.get("typography") || null,
                    tags: parseArr("tags"),
                    techStack: parseArr("techStack"),
                    toolsUsed: parseArr("toolsUsed"),
                    responsibilities: parseArr("responsibilities"),
                    results: parseArr("results"),
                    colorPalette: parseArr("colorPalette"),
                    featured: fd.get("featured") === "true",
                    isVisible: fd.get("isVisible") === "true",
                    sortOrder: Number(fd.get("sortOrder") || 0),
                },
            });

            return { success: "Project updated successfully" };
        }

        return { error: "Invalid action" };
    } catch (error) {
        console.error("[PROJECT_ACTION]", error);
        return { error: "Something went wrong while saving the project" };
    }
}

// ── PillField ─────────────────────────────────────────────────────────────────
function PillField({ label, items = [], onAdd, onRemove, placeholder }) {
    const [input, setInput] = useState("");

    const commit = () => {
        const v = input.trim();
        if (!v) return;
        onAdd(v);
        setInput("");
    };

    return (
        <div>
            {label && (
                <label style={{
                    display: "block", fontSize: "13px", fontWeight: 500,
                    marginBottom: "6px", color: "var(--color-text-secondary, #cbd5e1)",
                }}>
                    {label}
                </label>
            )}
            <div style={{
                display: "flex", flexWrap: "wrap", gap: "6px", padding: "9px 12px",
                borderRadius: "8px",
                border: "1px solid var(--color-border-input, rgba(255,255,255,0.14))",
                background: "var(--color-input, rgba(255,255,255,0.06))",
                minHeight: "44px", alignItems: "center",
                transition: "border-color 0.15s",
            }}>
                {items.map((item, i) => (
                    <span key={item + i} style={{
                        display: "inline-flex", alignItems: "center", gap: "4px",
                        fontSize: "12px", padding: "3px 9px", borderRadius: "6px",
                        background: "rgba(127,119,221,0.18)", color: "var(--color-primary, #a78bfa)",
                        border: "1px solid rgba(127,119,221,0.28)", fontWeight: 500,
                    }}>
                        {item}
                        <button type="button" onClick={() => onRemove(i)} style={{
                            background: "none", border: "none", cursor: "pointer",
                            color: "inherit", opacity: 0.55, padding: "0 1px", lineHeight: 1, fontSize: "15px",
                        }}>×</button>
                    </span>
                ))}
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => {
                        if (e.key === "Enter" || e.key === ",") { e.preventDefault(); commit(); }
                        if (e.key === "Backspace" && !input && items.length) onRemove(items.length - 1);
                    }}
                    placeholder={items.length === 0 ? placeholder : ""}
                    style={{
                        background: "none", border: "none", outline: "none", flex: 1,
                        fontSize: "13.5px", color: "var(--color-text-primary, #e2e8f0)",
                        minWidth: "100px", padding: "2px 0",
                    }}
                />
            </div>
            <p style={{ fontSize: "11px", color: "var(--color-text-muted, #475569)", marginTop: "4px" }}>
                Press Enter or comma to add
            </p>
        </div>
    );
}

// ── GalleryManager ────────────────────────────────────────────────────────────
function GalleryManager({ existingImages = [], newFiles = [], onAddFiles, onRemoveExisting, onRemoveNew, formState }) {
    return (
        <div>
            <label style={{
                display: "flex", alignItems: "center", gap: "6px",
                fontSize: "12px", fontWeight: 600, marginBottom: "8px",
                color: "var(--color-text-secondary, #cbd5e1)",
                textTransform: "uppercase", letterSpacing: "0.05em",
            }}>
                <ImageIcon size={13} /> Gallery Images
            </label>

            {/* Existing images */}
            {existingImages.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
                    {existingImages.map((url, i) => (
                        <div key={url + i} style={{ position: "relative", width: 80, height: 80 }}>
                            <img
                                src={url}
                                alt={`Gallery ${i + 1}`}
                                style={{
                                    width: "100%", height: "100%", objectFit: "cover",
                                    borderRadius: "8px",
                                    border: "1px solid var(--color-border, rgba(255,255,255,0.08))",
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => onRemoveExisting(url)}
                                style={{
                                    position: "absolute", top: "-6px", right: "-6px",
                                    width: 20, height: 20, borderRadius: "50%",
                                    background: "var(--color-error, #f87171)", border: "none",
                                    color: "#fff", fontSize: "12px", cursor: "pointer",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    lineHeight: 1,
                                }}
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add new gallery images */}
            <ImagePickerField
                label="Add More Images"
                value={newFiles}
                setValue={onAddFiles}
                multiple={true}
                previewUrl={[...existingImages, ...newFiles.map(f => URL.createObjectURL(f))]}
                previewMode="grid"
                // onPreviewRemove={(url, i) => setExistingImages(prev => prev.filter((_, idx) => idx !== i))}
                onPreviewRemove={(url, i) => { console.log("Remove preview", url, i, formState); formState.removeMedia("images"); }}
            />
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProjectDetailPage() {
    const { project } = useLoaderData();
    const fetcher = useFetcher();
    const navigate = useNavigate();
    const toast = useToast();

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [removedGalleryImages, setRemovedGalleryImages] = useState([]);

    const formState = useFormState(project, buildFormState);
    const {
        form, set, isDirty, files, setFileFor, removed, removeMedia, reset, syncSaved,
    } = formState;

    // Gallery images: start from project.images minus removed
    const activeGallery = safeArr(project?.images).filter(url => !removedGalleryImages.includes(url));

    useFetcherResponse(fetcher, {
        onSuccess: ({ data }) => {
            if (data?.deleted) {
                navigate("/dashboard/projects");
                return;
            }
            toast.success({ title: "Saved!", message: data.success });
            syncSaved({ ...project, ...data.project });
            setRemovedGalleryImages([]);
        },
        onError: ({ data }) => {
            toast.error({ title: "Error", message: data?.error || "Something went wrong" });
        },
    });

    useEffect(() => {
        syncSaved(project);
    }, [project]);

    const handleSave = useCallback(() => {
        if (!form.title?.trim()) {
            toast.error({ title: "Required", message: "Project title is required" });
            return;
        }

        const data = new FormData();
        data.append("_action", "update");

        for (const key of [
            "title", "category", "shortDesc", "content",
            "liveUrl", "repoUrl", "caseStudyUrl", "figmaUrl", "videoUrl",
            "clientName", "projectType", "role", "duration", "completionDate",
            "challenge", "solution", "typography",
            "isVisible", "featured", "sortOrder",
        ]) {
            data.append(key, form[key] ?? "");
        }

        for (const arrKey of ["tags", "techStack", "toolsUsed", "responsibilities", "results", "colorPalette"]) {
            data.append(arrKey, JSON.stringify(form[arrKey] ?? []));
        }

        data.append("removedGalleryImages", JSON.stringify(removedGalleryImages));

        if (removed.thumbnail) data.append("removeThumbnail", "true");
        if (removed.extraFile) data.append("removeExtraFile", "true");

        if (files.thumbnail?.[0]) data.append("thumbnail", files.thumbnail[0]);
        if (files.extraFile?.[0]) data.append("extraFile", files.extraFile[0]);
        if (files.gallery?.length) {
            files.gallery.forEach(f => data.append("galleryImages", f));
        }

        fetcher.submit(data, { method: "post", encType: "multipart/form-data" });
    }, [form, files, removed, removedGalleryImages, fetcher, toast]);

    const handleDelete = useCallback(() => {
        const data = new FormData();
        data.append("_action", "delete");
        fetcher.submit(data, { method: "post" });
    }, [fetcher]);

    const addToArr = (key) => (val) => {
        if (!val?.trim()) return;
        const current = form[key] ?? [];
        if (!current.includes(val.trim())) set(key, [...current, val.trim()]);
    };

    const removeFromArr = (key) => (index) => {
        set(key, (form[key] ?? []).filter((_, i) => i !== index));
    };

    const isSaving = fetcher.state !== "idle";

    const statsCount = [
        safeArr(form.techStack).length > 0 && `${safeArr(form.techStack).length} tech`,
        safeArr(form.tags).length > 0 && `${safeArr(form.tags).length} tags`,
        safeArr(form.results).length > 0 && `${safeArr(form.results).length} results`,
    ].filter(Boolean);

    return (
        <div className="space-y-8 pb-16">
            <div className="px-7 max-w-4xl mx-auto">
                <PageHeader
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Projects", href: "/dashboard/projects" },
                                { label: project.title || "Edit Project" },
                            ]}
                        />
                    }
                    title={project.title || "Edit Project"}
                    badges={
                        <BadgeGroup gap={4}>
                            <Badge variant={project.isVisible ? "gold" : "default"}>
                                {project.isVisible ? "Public" : "Hidden"}
                            </Badge>
                            {project.featured && <Badge variant="gradient-gold">Featured</Badge>}
                            {project.category && <Badge variant="gradient">{project.category}</Badge>}
                            {statsCount.map(s => <Badge key={s} variant="default">{s}</Badge>)}
                        </BadgeGroup>
                    }
                    subtitle={project.shortDesc || "Edit this project's details and case study"}
                    actions={
                        <ButtonGroup>
                            {project.liveUrl && (
                                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                                    <Button variant="secondary" size="sm" leftIcon={<ExternalLink size={14} />}>
                                        Live Preview
                                    </Button>
                                </a>
                            )}
                            <Button
                                variant="ghost"
                                size="sm"
                                leftIcon={<Trash2 size={14} />}
                                onClick={() => setDeleteOpen(true)}
                                style={{ color: "var(--color-error, #f87171)" }}
                            >
                                Delete
                            </Button>
                            {isDirty && (
                                <>
                                    <Button variant="ghost" disabled={isSaving} onClick={reset}>
                                        Discard
                                    </Button>
                                    <Button
                                        variant="solid-primary"
                                        loading={isSaving}
                                        loadingText="Saving"
                                        loadingType="dots"
                                        leftIcon={<Save />}
                                        onClick={handleSave}
                                    >
                                        Save
                                    </Button>
                                </>
                            )}
                        </ButtonGroup>
                    }
                />
            </div>

            <div className="max-w-4xl mx-auto space-y-6 px-4">

                {/* 1. Project Story */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><BookOpen size={18} /> Project Story</div>}
                    description="Core details — title, description and full case study content"
                >
                    <div className="mt-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TextField
                                label={<>Project Title <span style={{ color: "var(--color-error, #f87171)" }}>*</span></>}
                                placeholder="e.g. E-commerce Loyalty Dashboard"
                                value={form.title}
                                setValue={v => set("title", v)}
                            />
                            <TextField
                                label="Client Name"
                                placeholder="ABC Company Ltd."
                                value={form.clientName}
                                setValue={v => set("clientName", v)}
                            />
                        </div>

                        <TextArea
                            label="Short Description"
                            placeholder="1–2 line hook that explains the project…"
                            rows={2}
                            value={form.shortDesc}
                            setValue={v => set("shortDesc", v)}
                        />

                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: 500, marginBottom: "8px", color: "var(--color-text-secondary, #cbd5e1)" }}>
                                Full Case Study
                            </label>
                            <RichTextEditor
                                value={form.content}
                                onChange={v => set("content", v)}
                                placeholder="Describe the full case study…"
                            />
                        </div>
                    </div>
                </FieldCard>

                {/* 2. Challenge & Solution */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><Lightbulb size={18} /> Challenge & Solution</div>}
                    description="Describe the problem faced and how you solved it"
                >
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <TextArea
                            label="The Challenge"
                            placeholder="What problem was the client facing?"
                            rows={4}
                            value={form.challenge}
                            setValue={v => set("challenge", v)}
                        />
                        <TextArea
                            label="The Solution"
                            placeholder="How did you solve it?"
                            rows={4}
                            value={form.solution}
                            setValue={v => set("solution", v)}
                        />
                    </div>
                </FieldCard>

                {/* 3. Capabilities */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><Code2 size={18} /> Capabilities</div>}
                    description="Technologies, tools and skills used in this project"
                >
                    <div className="mt-6 space-y-4">
                        <PillField
                            label="Tech Stack"
                            items={form.techStack}
                            onAdd={addToArr("techStack")}
                            onRemove={removeFromArr("techStack")}
                            placeholder="React, Node.js, Prisma…"
                        />
                        <PillField
                            label="Tools Used"
                            items={form.toolsUsed}
                            onAdd={addToArr("toolsUsed")}
                            onRemove={removeFromArr("toolsUsed")}
                            placeholder="Figma, Framer, Vercel…"
                        />
                        <PillField
                            label="Tags"
                            items={form.tags}
                            onAdd={addToArr("tags")}
                            onRemove={removeFromArr("tags")}
                            placeholder="e-commerce, dashboard…"
                        />
                    </div>
                </FieldCard>

                {/* 4. Results & Design */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><BarChart2 size={18} /> Results & Design</div>}
                    description="Key outcomes, responsibilities and design color palette"
                >
                    <div className="mt-6 space-y-4">
                        <PillField
                            label="Key Results"
                            items={form.results}
                            onAdd={addToArr("results")}
                            onRemove={removeFromArr("results")}
                            placeholder="+45% conversion, 50k users…"
                        />
                        <PillField
                            label="Responsibilities"
                            items={form.responsibilities}
                            onAdd={addToArr("responsibilities")}
                            onRemove={removeFromArr("responsibilities")}
                            placeholder="UI design, API integration…"
                        />

                        {/* Color palette */}
                        <div>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 500, marginBottom: "8px", color: "var(--color-text-secondary, #cbd5e1)" }}>
                                <Palette size={13} /> Color Palette
                            </label>
                            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginBottom: "8px" }}>
                                {(form.colorPalette ?? []).map((color, i) => (
                                    <div key={color + i} style={{ position: "relative" }}>
                                        <div
                                            title={color}
                                            style={{
                                                width: 32, height: 32, borderRadius: "8px",
                                                background: color,
                                                border: "1px solid rgba(255,255,255,0.12)",
                                                boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                                                cursor: "default",
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeFromArr("colorPalette")(i)}
                                            style={{
                                                position: "absolute", top: "-6px", right: "-6px",
                                                width: 16, height: 16, borderRadius: "50%",
                                                background: "var(--color-error, #f87171)", border: "none",
                                                color: "#fff", fontSize: "10px", cursor: "pointer",
                                                display: "flex", alignItems: "center", justifyContent: "center",
                                            }}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <PillField
                                items={[]}
                                onAdd={addToArr("colorPalette")}
                                onRemove={() => { }}
                                placeholder="#FF5500, #111111…"
                            />
                        </div>

                        <TextField
                            label="Typography"
                            placeholder="Inter, Playfair Display…"
                            value={form.typography}
                            setValue={v => set("typography", v)}
                            hint="Font families used in this project"
                        />
                    </div>
                </FieldCard>

                {/* 5. Project Details */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><Settings2 size={18} /> Project Details</div>}
                    description="Category, type, timeline, visibility and sort order"
                >
                    <div className="mt-6 space-y-4">
                        {/* Thumbnail */}
                        <ImagePickerField
                            label="Project Thumbnail"
                            value={files.thumbnail ?? []}
                            setValue={setFileFor("thumbnail")}
                            multiple={false}
                            previewUrl={form.thumbnailUrl}
                            onPreviewRemove={() => {
                                set("thumbnailUrl", null);
                                removeMedia("thumbnail");
                            }}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <SelectField
                                label="Category"
                                options={CATEGORY_OPTIONS}
                                value={form.category}
                                setValue={v => set("category", v)}
                            />
                            <SelectField
                                label="Project Type"
                                options={PROJECT_TYPE_OPTIONS}
                                value={form.projectType}
                                setValue={v => set("projectType", v)}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TextField
                                label="Your Role"
                                placeholder="Full Stack Developer"
                                value={form.role}
                                setValue={v => set("role", v)}
                            />
                            <TextField
                                label="Duration"
                                placeholder="6 weeks"
                                value={form.duration}
                                setValue={v => set("duration", v)}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TextField
                                label="Completion Date"
                                type="date"
                                value={form.completionDate}
                                setValue={v => set("completionDate", v)}
                            />
                            <NumberField
                                label="Sort Order"
                                value={form.sortOrder}
                                setValue={v => set("sortOrder", v)}
                                min={0}
                                hint="Lower = appears first"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                            <SwitchField
                                label="Publicly Visible"
                                description="Show this project on your portfolio"
                                value={form.isVisible}
                                setValue={v => set("isVisible", v)}
                            />
                            <SwitchField
                                label="Featured Project"
                                description="Highlight this project on your homepage"
                                value={form.featured}
                                setValue={v => set("featured", v)}
                            />
                        </div>
                    </div>
                </FieldCard>

                {/* 6. Links */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><Link2 size={18} /> Links & URLs</div>}
                    description="Live demo, repository, Figma, case study and video links"
                >
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <UrlField
                            label="Live URL"
                            placeholder="https://yourproject.com"
                            value={form.liveUrl}
                            setValue={v => set("liveUrl", v)}
                        />
                        <UrlField
                            label="Repository URL"
                            placeholder="https://github.com/user/repo"
                            value={form.repoUrl}
                            setValue={v => set("repoUrl", v)}
                        />
                        <UrlField
                            label="Case Study URL"
                            placeholder="https://notion.so/..."
                            value={form.caseStudyUrl}
                            setValue={v => set("caseStudyUrl", v)}
                        />
                        <UrlField
                            label="Figma Prototype URL"
                            placeholder="https://figma.com/..."
                            value={form.figmaUrl}
                            setValue={v => set("figmaUrl", v)}
                        />
                        <UrlField
                            label="Demo Video URL"
                            placeholder="https://youtube.com/..."
                            value={form.videoUrl}
                            setValue={v => set("videoUrl", v)}
                        />
                    </div>
                </FieldCard>

                {/* 7. Gallery */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><ImageIcon size={18} /> Project Gallery</div>}
                    description="Upload multiple screenshots or design previews"
                >
                    <div className="mt-6">
                        <GalleryManager
                            existingImages={activeGallery}
                            formState={formState}
                            newFiles={files.gallery ?? []}
                            onAddFiles={setFileFor("gallery")}
                            onRemoveExisting={(url) => setRemovedGalleryImages(prev => [...prev, url])}
                            onRemoveNew={(index) => {
                                const next = (files.gallery ?? []).filter((_, i) => i !== index);
                                setFileFor("gallery")(next);
                            }}
                        />
                    </div>
                </FieldCard>

                {/* 8. Attachments */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><Paperclip size={18} /> Attachments</div>}
                    description="Upload a case study PDF, ZIP or other project file"
                >
                    <div className="mt-6">
                        <FilePickerField
                            label="Extra File (PDF, ZIP, etc.)"
                            value={files.extraFile ?? []}
                            setValue={setFileFor("extraFile")}
                            multiple={false}
                            previewUrl={form.extraFileUrl}
                            onPreviewRemove={() => {
                                set("extraFileUrl", null);
                                removeMedia("extraFile");
                            }}
                            accept=".pdf,.zip,.rar,.tar,.gz"
                        />
                    </div>
                </FieldCard>

            </div>

            {/* SaveBar */}
            <SaveBar
                visible={isDirty}
                actions={
                    <>
                        <Button variant="secondary" onClick={reset} disabled={isSaving}>
                            Discard
                        </Button>
                        <Button
                            variant="primary"
                            leftIcon={<Save />}
                            loading={isSaving}
                            loadingText="Saving"
                            loadingType="dots"
                            onClick={handleSave}
                            disabled={isSaving}
                        >
                            Save Changes
                        </Button>
                    </>
                }
            />

            {/* Delete Confirm Modal */}
            <Modal
                open={deleteOpen}
                title="Delete this Project?"
                subtitle="This action cannot be undone."
                titleIcon={<AlertTriangle />}
                onDismiss={() => setDeleteOpen(false)}
                closeOnOverlay={!isSaving}
                dismissable={!isSaving}
                accentBar="danger"
                footerRight={
                    <>
                        <Button variant="secondary" disabled={isSaving} onClick={() => setDeleteOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            leftIcon={<Trash2 size={14} />}
                            loading={isSaving}
                            loadingText="Deleting"
                            loadingType="dots"
                            onClick={handleDelete}
                            style={{ background: "var(--color-error, #f87171)", color: "#fff" }}
                        >
                            Delete Project
                        </Button>
                    </>
                }
            >
                <Card
                    image={project.thumbnailUrl || undefined}
                    imageAspect="16-9"
                    title={project.title}
                    subtitle={project.shortDesc}
                    badge={project.isVisible ? "Public" : "Hidden"}
                    badgeVariant={project.isVisible ? "gold" : "default"}
                    footerMeta={
                        project.category ? <Badge variant="gradient">{project.category}</Badge> : undefined
                    }
                />
            </Modal>
        </div>
    );
}