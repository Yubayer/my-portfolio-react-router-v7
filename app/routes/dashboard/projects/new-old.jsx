import { useState, useEffect, useMemo, useRef } from "react";
import { useFetcher } from "react-router";
import { createPortal } from "react-dom";
import path from "node:path";
import fs from "node:fs/promises";
import prisma from "../../../db.server";
import FileUploader from "../../../dashboardComponents/fileUploader";
import RichTextEditor from "../../../richtextEditor/RichTextEditor";
import "../../../css/dashboard/projects/new.css";
import sluggify from "slugify";

// ─── File Save Helper ─────────────────────────────────────────────────────────
async function saveProjectFile(file, subfolder = "images") {
    const uploadDir = path.join(process.cwd(), "public", "projects", subfolder);
    await fs.mkdir(uploadDir, { recursive: true });

    const safeName = file.name.replace(/\s+/g, "-").toLowerCase();
    const filename = `${Date.now()}-${safeName}`;
    const filepath = path.join(uploadDir, filename);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filepath, buffer);

    return `/projects/${subfolder}/${filename}`;
}

// ─── Loader ───────────────────────────────────────────────────────────────────
export async function loader() {
    return {};
}

// ─── Action ───────────────────────────────────────────────────────────────────
export async function action({ request }) {
    const fd = await request.formData();

    try {
        const title = fd.get("title")?.toString().trim() ?? "";
        if (!title) return { error: "Project title is required" };

        // Duplicate title check
        const existing = await prisma.project.findFirst({
            where: {
                title: {
                    equals: title,
                }
            }
        });

        if (existing) {
            return { error: "A project with this title already exists. Please choose a different title." };
        }

        const shortDesc = fd.get("shortDesc")?.toString().trim() ?? "";
        const content = fd.get("content")?.toString() ?? "";
        const category = fd.get("category")?.toString() ?? "react";
        const liveUrl = fd.get("liveUrl")?.toString().trim() ?? "";
        const repoUrl = fd.get("repoUrl")?.toString().trim() ?? "";
        const clientName = fd.get("clientName")?.toString().trim() ?? "";
        const projectType = fd.get("projectType")?.toString() ?? "";
        const role = fd.get("role")?.toString().trim() ?? "";
        const duration = fd.get("duration")?.toString().trim() ?? "";
        const completionDateStr = fd.get("completionDate")?.toString();

        const challenge = fd.get("challenge")?.toString() ?? "";
        const solution = fd.get("solution")?.toString() ?? "";

        const tags = JSON.parse(fd.get("tags") || "[]");
        const techStack = JSON.parse(fd.get("techStack") || "[]");
        const toolsUsed = JSON.parse(fd.get("toolsUsed") || "[]");
        const responsibilities = JSON.parse(fd.get("responsibilities") || "[]");
        const results = JSON.parse(fd.get("results") || "[]");
        const colorPalette = JSON.parse(fd.get("colorPalette") || "[]");

        const isVisible = fd.get("isVisible") === "true";

        // File Handling
        let thumbnailUrl = "";
        const thumbnailFile = fd.get("thumbnail");
        if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
            thumbnailUrl = await saveProjectFile(thumbnailFile, "images");
        }

        let extraFileUrl = "";
        const extraFile = fd.get("extraFile");
        if (extraFile instanceof File && extraFile.size > 0) {
            const ext = path.extname(extraFile.name).toLowerCase();
            const subfolder = ext === ".pdf" ? "pdf"
                : [".zip", ".rar", ".tar", ".gz"].includes(ext) ? "archives" : "files";
            extraFileUrl = await saveProjectFile(extraFile, subfolder);
        }

        const project = await prisma.project.create({
            data: {
                title,
                slug: sluggify(title, { lower: true, strict: true }) + "-" + Date.now(),
                shortDesc,
                content,
                category,
                liveUrl,
                repoUrl,
                clientName: clientName || null,
                projectType: projectType || null,
                role: role || null,
                duration: duration || null,
                completionDate: completionDateStr ? new Date(completionDateStr) : null,
                challenge: challenge || null,
                solution: solution || null,
                results: JSON.stringify(results),
                tags: JSON.stringify(tags),
                techStack: JSON.stringify(techStack),
                toolsUsed: JSON.stringify(toolsUsed),
                responsibilities: JSON.stringify(responsibilities),
                colorPalette: JSON.stringify(colorPalette),
                thumbnailUrl,
                extraFileUrl,
                isVisible,
            },
        });

        return { success: "Project created successfully!", projectId: project.id };

    } catch (err) {
        console.error("[NewProject action]", err);
        return { error: "Something went wrong. Please try again." };
    }
}

// ─── PillInput ────────────────────────────────────────────────────────────────
function PillInput({ label, items, onAdd, onRemove, placeholder, colorClass = "" }) {
    const [input, setInput] = useState("");
    const inputRef = useRef(null);

    const handleKey = (e) => {
        if ((e.key === "Enter" || e.key === ",") && input.trim()) {
            e.preventDefault();
            onAdd(input.trim());
            setInput("");
        }
        if (e.key === "Backspace" && !input && items.length) {
            onRemove(items.length - 1);
        }
    };

    return (
        <div className="pill-field">
            <label className="nproj-label">{label}</label>
            <div className="pill-input-wrap" onClick={() => inputRef.current?.focus()}>
                <div className="pill-list">
                    {items.map((item, i) => (
                        <span key={item + i} className={`pill ${colorClass}`}>
                            {item}
                            <button type="button" className="pill-remove"
                                onClick={(e) => { e.stopPropagation(); onRemove(i); }}>×</button>
                        </span>
                    ))}
                    <input
                        ref={inputRef}
                        className="pill-text-input"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleKey}
                        placeholder={items.length === 0 ? placeholder : ""}
                    />
                </div>
            </div>
            <p className="pill-hint">Press Enter or comma to add</p>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function NewProjectPage() {
    const fetcher = useFetcher();
    const [mounted, setMounted] = useState(false);

    // Files
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [thumbnailPreview, setThumbnailPreview] = useState("");
    const [extraFile, setExtraFile] = useState(null);

    // Array States
    const [tags, setTags] = useState([]);
    const [tech, setTech] = useState([]);
    const [toolsUsed, setToolsUsed] = useState([]);
    const [responsibilities, setResponsibilities] = useState([]);
    const [results, setResults] = useState([]);
    const [colorPalette, setColorPalette] = useState([]);

    // Form State
    const [form, setForm] = useState({
        title: "",
        category: "react",
        content: "",
        shortDesc: "",
        liveUrl: "",
        repoUrl: "",
        clientName: "",
        projectType: "",
        role: "",
        duration: "",
        completionDate: "",
        challenge: "",
        solution: "",
        isVisible: true,
    });

    const baseline = useRef("");
    const isInitialMount = useRef(true);

    const isDirty = useMemo(() => {
        if (isInitialMount.current) return false;
        const currentState = JSON.stringify({ ...form, tags, tech, toolsUsed, responsibilities, results, colorPalette });
        return currentState !== baseline.current ||
            thumbnailFile !== null ||
            extraFile !== null;
    }, [form, tags, tech, toolsUsed, responsibilities, results, colorPalette, thumbnailFile, extraFile]);

    useEffect(() => {
        setMounted(true);
        // Set baseline after first render
        setTimeout(() => {
            baseline.current = JSON.stringify({ ...form, tags, tech, toolsUsed, responsibilities, results, colorPalette });
            isInitialMount.current = false;
        }, 100);
    }, []);

    const serverError = fetcher.data?.error;
    const successMessage = fetcher.data?.success;

    const addItem = (setter) => (value) => setter(prev => [...new Set([...prev, value])]);
    const removeItem = (setter) => (index) => setter(arr => arr.filter((_, i) => i !== index));

    const buildFormData = () => {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ""));

        fd.append("tags", JSON.stringify(tags));
        fd.append("techStack", JSON.stringify(tech));
        fd.append("toolsUsed", JSON.stringify(toolsUsed));
        fd.append("responsibilities", JSON.stringify(responsibilities));
        fd.append("results", JSON.stringify(results));
        fd.append("colorPalette", JSON.stringify(colorPalette));

        if (thumbnailFile) fd.append("thumbnail", thumbnailFile);
        if (extraFile) fd.append("extraFile", extraFile);

        return fd;
    };

    const handleSave = () => {
        if (!form.title.trim()) return;
        fetcher.submit(buildFormData(), {
            method: "post",
            encType: "multipart/form-data",
        });
    };

    const handleDiscard = () => {
        const emptyForm = {
            title: "", category: "react", content: "", shortDesc: "", liveUrl: "", repoUrl: "",
            clientName: "", projectType: "", role: "", duration: "", completionDate: "",
            challenge: "", solution: "", isVisible: true
        };

        setForm(emptyForm);
        setTags([]); setTech([]); setToolsUsed([]); setResponsibilities([]);
        setResults([]); setColorPalette([]);
        setThumbnailFile(null); setThumbnailPreview(""); setExtraFile(null);

        baseline.current = JSON.stringify({ ...emptyForm, tags: [], tech: [], toolsUsed: [], responsibilities: [], results: [], colorPalette: [] });
    };

    const isSaving = fetcher.state !== "idle";

    return (
        <div className="nproj-root">
            {/* Top Nav */}
            <div className="nproj-top-nav">
                <div className="nproj-header-info">
                    <div className="nproj-breadcrumb">Projects <span>/</span> New</div>
                    <h1 className="nproj-page-title">New Project</h1>
                </div>
                <div className="nproj-nav-right">
                    <span className={`status-dot ${isSaving ? "saving" : isDirty ? "dirty" : "clean"}`}>
                        <span className="dot-pulse" />
                        {isSaving ? "Saving…" : isDirty ? "Unsaved" : "Draft"}
                    </span>
                    <button className="btn-publish" onClick={handleSave} disabled={isSaving || !form.title.trim()}>
                        {isSaving ? <><span className="btn-spinner" /> Publishing…</> : <><span className="btn-icon">↑</span> Publish</>}
                    </button>
                </div>
            </div>

            <div className="nproj-grid">
                {/* LEFT */}
                <div className="nproj-left">
                    {/* 01 Project Story */}
                    <div className="nproj-card" style={{ "--delay": "0ms" }}>
                        <div className="nproj-card-header"><span className="card-chip">01</span><span className="nproj-card-title">Project Story</span></div>
                        <div className="nproj-field">
                            <label className="nproj-label">Project Title <span className="required">*</span></label>
                            <input className="nproj-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. E-commerce Loyalty Dashboard" />
                        </div>
                        <div className="nproj-field">
                            <label className="nproj-label">Client Name</label>
                            <input className="nproj-input" value={form.clientName} onChange={e => setForm({ ...form, clientName: e.target.value })} placeholder="ABC Company Ltd." />
                        </div>
                        <div className="nproj-field">
                            <label className="nproj-label">Short Description</label>
                            <textarea className="nproj-input nproj-textarea" rows={3} value={form.shortDesc} onChange={e => setForm({ ...form, shortDesc: e.target.value })} />
                        </div>
                        <div className="nproj-field">
                            <label className="nproj-label">Full Case Study</label>
                            <RichTextEditor value={form.content} onChange={val => setForm({ ...form, content: val })} config={{ minHeight: 120, maxHeight: 450 }} />
                        </div>
                    </div>

                    {/* 02 Challenge & Solution */}
                    <div className="nproj-card" style={{ "--delay": "40ms" }}>
                        <div className="nproj-card-header"><span className="card-chip">02</span><span className="nproj-card-title">Challenge &amp; Solution</span></div>
                        <div className="nproj-field">
                            <label className="nproj-label">The Challenge</label>
                            <textarea className="nproj-input nproj-textarea" rows={4} value={form.challenge} onChange={e => setForm({ ...form, challenge: e.target.value })} placeholder="What problem was the client facing?" />
                        </div>
                        <div className="nproj-field">
                            <label className="nproj-label">Our Solution</label>
                            <textarea className="nproj-input nproj-textarea" rows={4} value={form.solution} onChange={e => setForm({ ...form, solution: e.target.value })} placeholder="How did you solve it?" />
                        </div>
                    </div>

                    {/* 03 Capabilities */}
                    <div className="nproj-card" style={{ "--delay": "80ms" }}>
                        <div className="nproj-card-header"><span className="card-chip">03</span><span className="nproj-card-title">Capabilities</span></div>
                        <PillInput label="Tech Stack" items={tech} onAdd={addItem(setTech)} onRemove={removeItem(setTech)} placeholder="React, Node.js, Prisma..." colorClass="pill-gold" />
                        <div className="nproj-field-divider" />
                        <PillInput label="Tools Used" items={toolsUsed} onAdd={addItem(setToolsUsed)} onRemove={removeItem(setToolsUsed)} placeholder="Figma, Framer, Vercel..." colorClass="pill-blue" />
                    </div>

                    {/* 04 Results */}
                    <div className="nproj-card" style={{ "--delay": "120ms" }}>
                        <div className="nproj-card-header"><span className="card-chip">04</span><span className="nproj-card-title">Results &amp; Design</span></div>
                        <PillInput label="Key Results" items={results} onAdd={addItem(setResults)} onRemove={removeItem(setResults)} placeholder="+45% conversion" colorClass="pill-green" />
                        <PillInput label="Color Palette" items={colorPalette} onAdd={addItem(setColorPalette)} onRemove={removeItem(setColorPalette)} placeholder="#FF5500" colorClass="pill-purple" />
                    </div>
                </div>

                {/* RIGHT SIDEBAR */}
                <div className="nproj-sidebar">
                    <div className="nproj-card nproj-card-sticky" style={{ "--delay": "160ms" }}>
                        <div className="nproj-card-header"><span className="card-chip">05</span><span className="nproj-card-title">Project Details</span></div>

                        <div className="nproj-field">
                            <label className="nproj-label">Thumbnail</label>
                            <FileUploader onChange={(file, preview) => { setThumbnailFile(file); setThumbnailPreview(preview); }} previewUrl={thumbnailPreview} accept="image/*" />
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Category</label>
                            <select className="nproj-input nproj-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                                <option value="react">React Application</option>
                                <option value="fullstack">Full Stack</option>
                                <option value="ui-ux">UI/UX Design</option>
                                <option value="shopify">Shopify</option>
                                <option value="mobile">Mobile App</option>
                                <option value="backend">Backend / API</option>
                            </select>
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Your Role</label>
                            <input className="nproj-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="Full Stack Developer" />
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Project Type</label>
                            <select className="nproj-input nproj-select" value={form.projectType} onChange={e => setForm({ ...form, projectType: e.target.value })}>
                                <option value="">Select Type</option>
                                <option value="freelance">Freelance</option>
                                <option value="agency">Agency</option>
                                <option value="personal">Personal</option>
                                <option value="internship">Internship</option>
                            </select>
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Completion Date</label>
                            <input type="date" className="nproj-input" value={form.completionDate} onChange={e => setForm({ ...form, completionDate: e.target.value })} />
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Duration</label>
                            <input className="nproj-input" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} placeholder="6 weeks" />
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Live URL</label>
                            <input className="nproj-input" value={form.liveUrl} onChange={e => setForm({ ...form, liveUrl: e.target.value })} placeholder="https://" />
                        </div>

                        <div className="nproj-field">
                            <label className="nproj-label">Repo URL</label>
                            <input className="nproj-input" value={form.repoUrl} onChange={e => setForm({ ...form, repoUrl: e.target.value })} placeholder="https://" />
                        </div>

                        <label className="visibility-toggle">
                            <input type="checkbox" checked={form.isVisible} onChange={e => setForm({ ...form, isVisible: e.target.checked })} />
                            <span className="toggle-track"><span className="toggle-thumb" /></span>
                            <span className="toggle-label">Publicly Visible</span>
                        </label>
                    </div>

                    {/* Attachments */}
                    <div className="nproj-card" style={{ "--delay": "200ms", marginTop: "24px" }}>
                        <div className="nproj-card-header"><span className="card-chip">06</span><span className="nproj-card-title">Attachments</span></div>
                        <div className="nproj-field">
                            <label className="nproj-label">Extra File</label>
                            <input type="file" className="nproj-input" accept=".pdf,.zip,.rar,.tar,.gz" onChange={e => setExtraFile(e.target.files?.[0] ?? null)} />
                            {extraFile && <p className="pill-hint" style={{ color: "var(--np-green)" }}>✓ {extraFile.name}</p>}
                        </div>
                    </div>
                </div>
            </div>

            {/* Portals */}
            {mounted && createPortal(
                <>
                    <div className={`unsaved-bar ${isDirty ? "active" : ""}`}>
                        <div className="unsaved-content">
                            <span className="unsaved-icon">◈</span>
                            <span className="unsaved-text">You have unsaved changes</span>
                            <div className="unsaved-actions">
                                <button className="btn-discard" onClick={handleDiscard}>Discard</button>
                                <button className="btn-save-mini" onClick={handleSave}>Save Project</button>
                            </div>
                        </div>
                    </div>

                    {serverError && (
                        <div className="toast-popup error">
                            <span className="toast-icon">✕</span>
                            <span className="toast-msg">{serverError}</span>
                        </div>
                    )}

                    {successMessage && (
                        <div className="toast-popup success">
                            <span className="toast-icon">✓</span>
                            <span className="toast-msg">{successMessage}</span>
                        </div>
                    )}
                </>,
                document.body
            )}
        </div>
    );
}