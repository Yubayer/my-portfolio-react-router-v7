import { useCallback, useEffect, useState } from "react";
import { useFetcher } from "react-router";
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
import { Breadcrumbs, Button, PageHeader } from "@/appComponents/components/Index";
import Badge from "@/appComponents/components/Badge";
import SaveBar from "@/appComponents/savebar/SaveBar";
import RichTextEditor from "@/richtextEditor/RichTextEditor";
import { useFormState, str, bool, arr } from "@/hooks/useFormStateV2";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import { useToast } from "@/appComponents/toaster/useToast";
import {
    BookOpen, Lightbulb, Code2, BarChart2,
    Settings2, Paperclip, Save, Link2, Palette,
} from "lucide-react";

// ── File helpers ──────────────────────────────────────────────────────────────
async function saveProjectFile(file, subfolder = "images") {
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

const EMPTY_FORM = {
    title: "", category: "react", shortDesc: "", content: "",
    liveUrl: "", repoUrl: "", caseStudyUrl: "", figmaUrl: "", videoUrl: "",
    clientName: "", projectType: "", role: "", duration: "", completionDate: "",
    challenge: "", solution: "", typography: "",
    tags: [], techStack: [], toolsUsed: [], responsibilities: [], results: [], colorPalette: [],
    isVisible: true, featured: false,
    thumbnailUrl: "", extraFileUrl: "",
};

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
        completionDate: str(data?.completionDate),
        challenge: str(data?.challenge),
        solution: str(data?.solution),
        typography: str(data?.typography),
        tags: arr(data?.tags),
        techStack: arr(data?.techStack),
        toolsUsed: arr(data?.toolsUsed),
        responsibilities: arr(data?.responsibilities),
        results: arr(data?.results),
        colorPalette: arr(data?.colorPalette),
        isVisible: bool(data?.isVisible ?? true),
        featured: bool(data?.featured ?? false),
        thumbnailUrl: str(data?.thumbnailUrl),
        extraFileUrl: str(data?.extraFileUrl),
    };
}

// ── Loader & Action ───────────────────────────────────────────────────────────
export async function loader() {
    return {};
}

export async function action({ request }) {
    const fd = await request.formData();
    try {
        const title = fd.get("title")?.toString().trim() ?? "";
        if (!title) return { error: "Project title is required" };

        const existing = await prisma.project.findFirst({ where: { title: { equals: title } } });
        if (existing) return { error: "A project with this title already exists." };

        let thumbnailUrl = "";
        const thumbnailFile = fd.get("thumbnail");
        if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
            thumbnailUrl = await saveProjectFile(thumbnailFile, "thumbnails");
        }

        let extraFileUrl = "";
        const extraFile = fd.get("extraFile");
        if (extraFile instanceof File && extraFile.size > 0) {
            const ext = path.extname(extraFile.name).toLowerCase();
            const sub = ext === ".pdf" ? "pdf" : [".zip", ".rar", ".tar", ".gz"].includes(ext) ? "archives" : "files";
            extraFileUrl = await saveProjectFile(extraFile, sub);
        }

        const parseArr = (key) => { try { return JSON.parse(fd.get(key) || "[]"); } catch { return []; } };

        const project = await prisma.project.create({
            data: {
                title,
                slug: slugify(title, { lower: true, strict: true }) + "-" + Date.now(),
                shortDesc: fd.get("shortDesc")?.toString().trim() ?? "",
                content: fd.get("content")?.toString() ?? "",
                category: fd.get("category")?.toString() ?? "react",
                liveUrl: fd.get("liveUrl")?.toString().trim() || null,
                repoUrl: fd.get("repoUrl")?.toString().trim() || null,
                caseStudyUrl: fd.get("caseStudyUrl")?.toString().trim() || null,
                figmaUrl: fd.get("figmaUrl")?.toString().trim() || null,
                videoUrl: fd.get("videoUrl")?.toString().trim() || null,
                clientName: fd.get("clientName")?.toString().trim() || null,
                projectType: fd.get("projectType")?.toString() || null,
                role: fd.get("role")?.toString().trim() || null,
                duration: fd.get("duration")?.toString().trim() || null,
                completionDate: fd.get("completionDate") ? new Date(fd.get("completionDate")) : null,
                challenge: fd.get("challenge")?.toString() || null,
                solution: fd.get("solution")?.toString() || null,
                typography: fd.get("typography")?.toString() || null,
                tags: parseArr("tags"),
                techStack: parseArr("techStack"),
                toolsUsed: parseArr("toolsUsed"),
                responsibilities: parseArr("responsibilities"),
                results: parseArr("results"),
                colorPalette: parseArr("colorPalette"),
                thumbnailUrl,
                extraFileUrl,
                isVisible: fd.get("isVisible") === "true",
                featured: fd.get("featured") === "true",
            },
        });

        return { success: "Project created successfully!", projectId: project.id };
    } catch (err) {
        console.error("[NewProject action]", err);
        return { error: "Something went wrong. Please try again." };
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

// ── Page Component ────────────────────────────────────────────────────────────
export default function NewProjectPage() {
    const fetcher = useFetcher();
    const toast = useToast();

    const formState = useFormState(EMPTY_FORM, buildFormState);
    const { form, set, isDirty, files, setFileFor, removed, removeMedia, reset } = formState;

    useFetcherResponse(fetcher, {
        onSuccess: ({ data }) => {
            toast.success({ title: "Published!", message: data.success });
            reset();
        },
        onError: ({ data }) => {
            toast.error({ title: "Failed", message: data?.error || "Something went wrong" });
        },
    });

    const addToArr = (key) => (val) => {
        if (!val?.trim()) return;
        const current = form[key] ?? [];
        if (!current.includes(val.trim())) set(key, [...current, val.trim()]);
    };

    const removeFromArr = (key) => (index) => {
        set(key, (form[key] ?? []).filter((_, i) => i !== index));
    };

    const handleSubmit = useCallback(() => {
        if (!form.title?.trim()) {
            toast.error({ title: "Required", message: "Project title is required" });
            return;
        }

        const data = new FormData();

        for (const key of [
            "title", "category", "shortDesc", "content",
            "liveUrl", "repoUrl", "caseStudyUrl", "figmaUrl", "videoUrl",
            "clientName", "projectType", "role", "duration", "completionDate",
            "challenge", "solution", "typography", "isVisible", "featured",
        ]) {
            data.append(key, form[key] ?? "");
        }

        for (const arrKey of ["tags", "techStack", "toolsUsed", "responsibilities", "results", "colorPalette"]) {
            data.append(arrKey, JSON.stringify(form[arrKey] ?? []));
        }

        if (files.thumbnail?.[0]) data.append("thumbnail", files.thumbnail[0]);
        if (files.extraFile?.[0]) data.append("extraFile", files.extraFile[0]);

        fetcher.submit(data, { method: "post", encType: "multipart/form-data" });
    }, [form, files, fetcher, toast]);

    const isSaving = fetcher.state !== "idle";

    return (
        <div className="space-y-8 pb-16">
            <div className="px-7 max-w-4xl mx-auto">
                <PageHeader
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Projects", href: "/dashboard/projects" },
                                { label: "New Project" },
                            ]}
                        />
                    }
                    title="New Project"
                    subtitle="Create a new portfolio project or case study"
                    badges={
                        isDirty
                            ? <Badge variant="warning">Unsaved Changes</Badge>
                            : <Badge variant="default">Draft</Badge>
                    }
                    actions={
                        isDirty && (
                            <>
                                <Button variant="ghost" disabled={isSaving} onClick={reset}>
                                    Discard
                                </Button>
                                <Button
                                    variant="solid-primary"
                                    loading={isSaving}
                                    loadingText="Publishing"
                                    loadingType="dots"
                                    leftIcon={<Save />}
                                    onClick={handleSubmit}
                                    disabled={!form.title?.trim()}
                                >
                                    Publish
                                </Button>
                            </>
                        )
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
                        <PillField label="Tech Stack" items={form.techStack} onAdd={addToArr("techStack")} onRemove={removeFromArr("techStack")} placeholder="React, Node.js, Prisma…" />
                        <PillField label="Tools Used" items={form.toolsUsed} onAdd={addToArr("toolsUsed")} onRemove={removeFromArr("toolsUsed")} placeholder="Figma, Framer, Vercel…" />
                        <PillField label="Tags" items={form.tags} onAdd={addToArr("tags")} onRemove={removeFromArr("tags")} placeholder="e-commerce, dashboard…" />
                    </div>
                </FieldCard>

                {/* 4. Results & Design */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><BarChart2 size={18} /> Results & Design</div>}
                    description="Key outcomes, responsibilities and color palette"
                >
                    <div className="mt-6 space-y-4">
                        <PillField label="Key Results" items={form.results} onAdd={addToArr("results")} onRemove={removeFromArr("results")} placeholder="+45% conversion, 50k users…" />
                        <PillField label="Responsibilities" items={form.responsibilities} onAdd={addToArr("responsibilities")} onRemove={removeFromArr("responsibilities")} placeholder="UI design, API integration…" />

                        <div>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 500, marginBottom: "8px", color: "var(--color-text-secondary, #cbd5e1)" }}>
                                <Palette size={13} /> Color Palette
                            </label>
                            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginBottom: "8px" }}>
                                {(form.colorPalette ?? []).map((color, i) => (
                                    <div key={color + i} style={{ position: "relative" }}>
                                        <div title={color} style={{
                                            width: 32, height: 32, borderRadius: "8px",
                                            background: color, border: "1px solid rgba(255,255,255,0.12)",
                                            boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                                        }} />
                                        <button type="button" onClick={() => removeFromArr("colorPalette")(i)} style={{
                                            position: "absolute", top: "-6px", right: "-6px",
                                            width: 16, height: 16, borderRadius: "50%",
                                            background: "var(--color-error, #f87171)", border: "none",
                                            color: "#fff", fontSize: "10px", cursor: "pointer",
                                            display: "flex", alignItems: "center", justifyContent: "center",
                                        }}>×</button>
                                    </div>
                                ))}
                            </div>
                            <PillField items={[]} onAdd={addToArr("colorPalette")} onRemove={() => { }} placeholder="#FF5500, #111111…" />
                        </div>
                    </div>
                </FieldCard>

                {/* 5. Project Details */}
                <FieldCard
                    title={<div className="flex items-center gap-2"><Settings2 size={18} /> Project Details</div>}
                    description="Thumbnail, category, type, timeline and visibility settings"
                >
                    <div className="mt-6 space-y-4">
                        <ImagePickerField
                            label="Project Thumbnail"
                            value={files.thumbnail ?? []}
                            setValue={setFileFor("thumbnail")}
                            multiple={false}
                            previewUrl={form.thumbnailUrl}
                            onPreviewRemove={() => { set("thumbnailUrl", null); removeMedia("thumbnail"); }}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <SelectField label="Category" options={CATEGORY_OPTIONS} value={form.category} setValue={v => set("category", v)} />
                            <SelectField label="Project Type" options={PROJECT_TYPE_OPTIONS} value={form.projectType} setValue={v => set("projectType", v)} />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TextField label="Your Role" placeholder="Full Stack Developer" value={form.role} setValue={v => set("role", v)} />
                            <TextField label="Duration" placeholder="6 weeks" value={form.duration} setValue={v => set("duration", v)} />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TextField label="Completion Date" type="date" value={form.completionDate} setValue={v => set("completionDate", v)} />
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
                                description="Highlight on your homepage"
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
                        <UrlField label="Live URL" placeholder="https://yourproject.com" value={form.liveUrl} setValue={v => set("liveUrl", v)} />
                        <UrlField label="Repository URL" placeholder="https://github.com/user/repo" value={form.repoUrl} setValue={v => set("repoUrl", v)} />
                        <UrlField label="Case Study URL" placeholder="https://notion.so/..." value={form.caseStudyUrl} setValue={v => set("caseStudyUrl", v)} />
                        <UrlField label="Figma Prototype URL" placeholder="https://figma.com/..." value={form.figmaUrl} setValue={v => set("figmaUrl", v)} />
                        <UrlField label="Demo Video URL" placeholder="https://youtube.com/..." value={form.videoUrl} setValue={v => set("videoUrl", v)} />
                    </div>
                </FieldCard>

                {/* 7. Attachments */}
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
                            onPreviewRemove={() => { set("extraFileUrl", null); removeMedia("extraFile"); }}
                            accept=".pdf,.zip,.rar,.tar,.gz"
                        />
                    </div>
                </FieldCard>

            </div>

            <SaveBar
                visible={isDirty}
                actions={
                    <>
                        <Button variant="secondary" onClick={reset} disabled={isSaving}>Discard</Button>
                        <Button
                            variant="primary"
                            leftIcon={<Save />}
                            loading={isSaving}
                            loadingText="Publishing"
                            loadingType="dots"
                            onClick={handleSubmit}
                            disabled={!form.title?.trim() || isSaving}
                        >
                            Publish Project
                        </Button>
                    </>
                }
            />
        </div>
    );
}