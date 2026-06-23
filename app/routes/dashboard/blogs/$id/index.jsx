import { useCallback, useEffect, useState } from "react";
import { Link, useFetcher, useLoaderData, useNavigate } from "react-router";
import path from "node:path";
import fs from "node:fs/promises";
import prisma from "@/db.server";
import { Breadcrumbs, Button, PageHeader } from "@/appComponents/components/Index";
import {
    TextField, TextArea, SelectField, CheckboxField,
    TagsField, RadioGroup, UrlField, ImagePickerField,
    FieldCard,
} from "@/appComponents/formFields/formFields";
import { Text } from "@/appComponents/components/Typography";
import Badge from "@/appComponents/components/Badge";
import SaveBar from "@/appComponents/savebar/SaveBar";
import { useToast } from "@/appComponents/toaster/useToast";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import RichTextEditor from "@/richtextEditor/RichTextEditor";
import { useFormState, str, bool } from "@/hooks/useFormStateV2";
import { Clock, AlignLeft, Trash2, Save, FileText, AlertTriangle } from "lucide-react";
import Modal from "@/appComponents/components/Modal";

// ── Loader / Action ───────────────────────────────────────────────────────────
export async function loader({ params }) {
    const [post, categories] = await Promise.all([
        prisma.blogPost.findUniqueOrThrow({
            where: { id: params.id },
            include: {
                category: true,
                tags: { include: { tag: true } },
                _count: { select: { comments: true } },
            },
        }),
        prisma.blogCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
    return { post, categories };
}

// ── File helper (same as new.jsx) ────────────────────────────────────────────
async function saveBlogFile(file) {
    const uploadDir = path.join(process.cwd(), "public", "uploads", "blogs", "covers");
    await fs.mkdir(uploadDir, { recursive: true });
    const safeName = file.name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9.-]/g, "").toLowerCase();
    const filename = `${Date.now()}-${safeName}`;
    const filepath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filepath, buffer);
    return `/uploads/blogs/covers/${filename}`;
}

export async function action({ request, params }) {
    const method = request.method.toUpperCase();

    if (method === "DELETE") {
        await prisma.blogPost.delete({ where: { id: params.id } });
        return { ok: true };
    }
    if (method === "PATCH") {
        const fd = await request.formData();
        const str = (key) => fd.get(key)?.toString().trim() ?? "";

        // Cover image: new file upload takes priority over existing URL
        let coverImageUrl = str("coverImageUrl") || null;
        const coverFile = fd.get("coverFile");
        if (coverFile instanceof File && coverFile.size > 0) {
            coverImageUrl = await saveBlogFile(coverFile);
        }

        const parseTags = () => {
            try { return JSON.parse(fd.get("tags") || "[]"); } catch { return []; }
        };

        const status = str("status");
        const publishedAt = str("publishedAt");

        const post = await prisma.blogPost.update({
            where: { id: params.id },
            data: {
                title: str("title"),
                slug: str("slug"),
                excerpt: str("excerpt") || "",
                content: fd.get("content")?.toString() || "",
                status,
                categoryId: str("categoryId") || null,
                authorName: str("authorName") || "Your Name",
                isFeatured: fd.get("isFeatured") === "true",
                isPinned: fd.get("isPinned") === "true",
                allowComments: fd.get("allowComments") === "true",
                coverImageUrl,
                coverImageAlt: str("coverImageAlt") || null,
                metaTitle: str("metaTitle") || null,
                metaDescription: str("metaDescription") || null,
                readTime: parseInt(fd.get("readTime") || "0", 10) || 0,
                publishedAt: publishedAt
                    ? new Date(publishedAt)
                    : status === "published"
                        ? new Date()       // published but no date set — use now
                        : null,            // draft/archived — clear publishedAt
                tags: {
                    deleteMany: {},
                    create: parseTags().map(name => ({
                        tag: {
                            connectOrCreate: {
                                where: { slug: name.toLowerCase().replace(/\s+/g, "-") },
                                create: { name, slug: name.toLowerCase().replace(/\s+/g, "-") },
                            },
                        },
                    })),
                },
            },
        });
        return { ok: true, id: post.id, _overrideStatus: str("_overrideStatus") || null };
    }
    return { ok: false };
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function slugify(s) {
    return s.toLowerCase().trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
function wordCount(s) { return s?.trim() ? s.trim().split(/\s+/).length : 0; }
function estimateReadTime(s) { return Math.max(1, Math.ceil(wordCount(s) / 200)); }

// ── Form state builder ────────────────────────────────────────────────────────
function buildFormState(data) {
    return {
        title: str(data?.title),
        slug: str(data?.slug),
        excerpt: str(data?.excerpt),
        content: str(data?.content),
        status: str(data?.status ?? "draft"),
        categoryId: str(data?.categoryId),
        authorName: str(data?.authorName ?? "Your Name"),
        isFeatured: bool(data?.isFeatured ?? false),
        isPinned: bool(data?.isPinned ?? false),
        allowComments: bool(data?.allowComments ?? true),
        publishedAt: str(data?.publishedAt
            ? new Date(data.publishedAt).toISOString().slice(0, 16)
            : ""),
        coverImageUrl: str(data?.coverImageUrl),
        coverImageAlt: str(data?.coverImageAlt),
        metaTitle: str(data?.metaTitle),
        metaDescription: str(data?.metaDescription),
    };
}

// ── EditorCard — same as new.jsx ──────────────────────────────────────────────
function EditorCard({ step, title, children }) {
    return (
        <div style={{
            background: "var(--color-surface, #111118)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 16,
            overflow: "hidden",
        }}>
            <div style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "13px 20px",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                background: "rgba(255,255,255,0.02)",
            }}>
                <span style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                    background: "rgba(124,110,228,0.15)",
                    border: "1px solid rgba(124,110,228,0.3)",
                    color: "var(--color-primary, #7c6ee4)",
                    fontSize: 11, fontWeight: 800, letterSpacing: "0.04em",
                }}>
                    {String(step).padStart(2, "0")}
                </span>
                <Text as="span" size="sm" weight={700} uppercase style={{ letterSpacing: "0.06em" }}>
                    {title}
                </Text>
            </div>
            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 16 }}>
                {children}
            </div>
        </div>
    );
}

// ── SeoScore ──────────────────────────────────────────────────────────────────
function SeoScore({ label, ok, msg }) {
    return (
        <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "7px 12px", borderRadius: 8,
            background: ok ? "rgba(52,211,153,0.06)" : "rgba(251,191,36,0.06)",
            border: `1px solid ${ok ? "rgba(52,211,153,0.2)" : "rgba(251,191,36,0.2)"}`,
        }}>
            <span style={{ fontSize: 13 }}>{ok ? "✅" : "⚠️"}</span>
            <Text as="span" size="xs" weight={600}>{label}:</Text>
            <Text as="span" size="xs" color="muted">{msg}</Text>
        </div>
    );
}

// ── StatBanner ────────────────────────────────────────────────────────────────
function StatBanner({ post, wc, rt }) {
    return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
            {[
                { label: "Views", value: (post.viewCount ?? 0).toLocaleString(), sub: "Total page views" },
                { label: "Comments", value: (post._count?.comments ?? 0).toLocaleString(), sub: "Reader comments" },
                { label: "Words", value: wc.toLocaleString(), sub: "In this draft" },
                { label: "Read Time", value: `${rt}m`, sub: "Estimated" },
            ].map(s => (
                <div key={s.label} style={{
                    textAlign: "center", padding: "14px 8px",
                    background: "var(--color-surface, #111118)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 12,
                }}>
                    <Text as="div" size="xs" color="muted" uppercase style={{ letterSpacing: "0.06em", marginBottom: 4 }}>{s.label}</Text>
                    <Text as="div" size="lg" weight={700}>{s.value}</Text>
                    <Text as="div" size="xs" color="muted">{s.sub}</Text>
                </div>
            ))}
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function BlogEditPage() {
    const { post, categories = [] } = useLoaderData();
    const navigate = useNavigate();
    const toast = useToast();
    const saveFetcher = useFetcher();

    const initialTags = (post.tags || []).map(t => t?.tag?.name ?? t?.name ?? t);

    const { form, set, isDirty, files, setFileFor, removeMedia, reset } = useFormState(post, buildFormState);

    const [tags, setTags] = useState(initialTags);
    const [showDelete, setShowDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [errors, setErrors] = useState({});

    const isSaving = saveFetcher.state !== "idle";
    const isDisabled = isSaving;

    // saveFetcher response handler
    useFetcherResponse(saveFetcher, {
        onSuccess: ({ data }) => {
            const wasPublish = data?._overrideStatus === "published";
            toast.success({
                title: wasPublish ? "Published!" : "Saved",
                message: wasPublish ? "Post is now live." : "Draft saved successfully.",
            });
            navigate(".", { replace: true });
        },
        onError: ({ data }) => {
            toast.error({
                title: "Save Failed",
                message: data?.error || "Something went wrong. Please try again.",
            });
        },
    });

    // SelectField options
    const categoryOptions = [
        { value: "", label: "— No category —" },
        ...categories.map(c => ({ value: c.id, label: c.name })),
    ];

    const statusOptions = [
        { value: "draft", label: "Draft", description: "Not visible publicly" },
        { value: "published", label: "Published", description: "Visible to everyone" },
        { value: "archived", label: "Archived", description: "Hidden, kept for ref" },
    ];

    // ── Validation ────────────────────────────────────────────────────────────
    function validate() {
        const e = {};
        if (!form.title?.trim()) e.title = "Post title is required.";
        if (!form.slug?.trim()) e.slug = "URL slug is required.";
        return e;
    }

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback((overrideStatus) => {
        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            toast.error({ title: "Validation Error", message: Object.values(validationErrors)[0] });
            return;
        }
        setErrors({});

        // new.jsx er moto FormData build kori — binary file o jayabe
        const fd = new FormData();
        for (const key of [
            "title", "slug", "excerpt", "content",
            "categoryId", "authorName", "publishedAt",
            "coverImageUrl", "coverImageAlt", "metaTitle", "metaDescription",
            "isFeatured", "isPinned", "allowComments",
        ]) {
            fd.append(key, form[key] ?? "");
        }
        fd.append("status", overrideStatus ?? form.status);
        fd.append("tags", JSON.stringify(tags));
        fd.append("readTime", String(estimateReadTime(form.content)));
        // _overrideStatus response handler e publish/draft distinguish korte
        fd.append("_overrideStatus", overrideStatus ?? "");

        // Actual File object attach kori — action e saveBlogFile() call hobe
        if (files.coverFile?.[0]) fd.append("coverFile", files.coverFile[0]);

        // useFetcher diye submit — React Router action properly trigger hobe
        saveFetcher.submit(fd, { method: "PATCH", encType: "multipart/form-data" });
    }, [form, files, tags, saveFetcher, toast]);

    // ── Delete ────────────────────────────────────────────────────────────────
    const deleteFetcher = useFetcher();

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            toast.success({ title: "Deleted", message: "Post permanently deleted." });
            navigate("/dashboard/blogs");
        },
        onError: ({ data }) => {
            toast.error({ title: "Delete Failed", message: data?.error || "Could not delete the post." });
            setShowDelete(false);
            setDeleting(false);
        },
    });

    const handleDelete = useCallback(() => {
        setDeleting(true);
        const fd = new FormData();
        fd.append("_method", "DELETE");
        deleteFetcher.submit(fd, { method: "DELETE", encType: "multipart/form-data" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deleteFetcher]);



    const wc = wordCount(form.content);
    const rt = estimateReadTime(form.content);

    return (
        <div className="space-y-8 pb-16">

            {/* ── Delete Confirm Modal ── */}
            <Modal
                open={showDelete}
                title="Delete this Post?"
                subtitle="This action cannot be undone."
                titleIcon={<AlertTriangle />}
                onDismiss={() => { if (!deleting) setShowDelete(false); }}
                closeOnOverlay={false}
                dismissable={!deleting}
                accentBar="danger"
                footerRight={
                    <>
                        <Button disabled={deleting} variant="secondary" onClick={() => setShowDelete(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            disabled={deleting}
                            loading={deleting}
                            loadingText="Deleting"
                            loadingType="dots"
                            leftIcon={<Trash2 size={14} />}
                            onClick={handleDelete}
                        >
                            Delete Post
                        </Button>
                    </>
                }
            >
                <Text color="#c3c2ed">
                    You are about to permanently delete this post and all its comments. This action can&apos;t be undone.
                </Text>
                {form.title && (
                    <div style={{ marginTop: 12 }}>
                        <div style={{
                            padding: "14px 16px",
                            background: "rgba(248,113,113,0.06)",
                            border: "1px solid rgba(248,113,113,0.2)",
                            borderRadius: 10,
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                        }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{
                                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                                    width: 24, height: 24, borderRadius: 6, flexShrink: 0,
                                    background: "rgba(124,110,228,0.15)", color: "var(--color-primary, #7c6ee4)",
                                    border: "1px solid rgba(124,110,228,0.25)",
                                }}>
                                    <FileText size={13} />
                                </span>
                                <Text as="span" size="sm" weight={600}>{form.title}</Text>
                            </div>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                <Badge variant={form.status === "published" ? "success" : "default"}>
                                    {form.status === "published" ? "Published" : form.status === "archived" ? "Archived" : "Draft"}
                                </Badge>
                                {form.authorName && (
                                    <Badge variant="secondary" size="sm">by {form.authorName}</Badge>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            {/* ── Page Header ── */}
            <div className="px-7 max-w-4xl mx-auto">
                <PageHeader
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Blog", href: "/dashboard/blogs" },
                                { label: form.title || "Edit Post" },
                            ]}
                        />
                    }
                    title={form.title || "Edit Post"}
                    subtitle="Edit and update your blog post"
                    badges={
                        isDirty
                            ? <Badge variant="warning">Unsaved Changes</Badge>
                            : <Badge variant={form.status === "published" ? "success" : "default"}>
                                {form.status === "published" ? "Published" : form.status === "archived" ? "Archived" : "Draft"}
                            </Badge>
                    }
                    actions={
                        isDirty && (
                            <>
                                <Button variant="ghost" disabled={isSaving} onClick={reset}>
                                    Discard
                                </Button>
                                <Button
                                    variant="ghost"
                                    leftIcon={<FileText size={14} />}
                                    loading={isSaving}
                                    loadingText="Saving…"
                                    loadingType="dots"
                                    onClick={() => handleSave("draft")}
                                    disabled={!form.title?.trim() || isSaving}
                                >
                                    Save Draft
                                </Button>
                                <Button
                                    variant="solid-primary"
                                    leftIcon={<Save size={14} />}
                                    loading={isSaving}
                                    loadingText="Saving…"
                                    loadingType="dots"
                                    onClick={() => handleSave("published")}
                                    disabled={!form.title?.trim() || isSaving}
                                >
                                    Save & Publish
                                </Button>
                            </>
                        )
                    }
                />
            </div>

            {/* ── EditorCards ── */}
            <div style={{
                display: "flex", flexDirection: "column", gap: 20,
                maxWidth: 860, margin: "0 auto", padding: "0 28px 80px",
            }}>

                {/* Stats */}
                <StatBanner post={post} wc={wc} rt={rt} />

                {/* 01 Cover Image */}
                <EditorCard step={1} title="Cover Image">
                    <ImagePickerField
                        label="Upload Cover"
                        value={files.coverFile ?? []}
                        setValue={setFileFor("coverFile")}
                        multiple={false}
                        maxSize={5 * 1024 * 1024}
                        previewUrl={form.coverImageUrl}
                        onPreviewRemove={() => {
                            set("coverImageUrl", null);
                            removeMedia("coverFile");
                        }}
                        helperText="Recommended: 1200×630px · JPG or PNG · Max 5MB"
                        disabled={isDisabled}
                    />
                    <UrlField
                        label="Or paste image URL"
                        value={form.coverImageUrl}
                        setValue={v => set("coverImageUrl", v)}
                        placeholder="https://example.com/cover.jpg"
                        showPreview
                        helperText="Leave blank if you uploaded a file above."
                        disabled={isDisabled}
                    />
                    {(files.coverFile?.length > 0 || form.coverImageUrl) && (
                        <TextField
                            label="Alt Text"
                            value={form.coverImageAlt}
                            setValue={v => set("coverImageAlt", v)}
                            placeholder="A developer writing code at a desk…"
                            helperText="Describes the image for accessibility and SEO."
                            disabled={isDisabled}
                        />
                    )}
                </EditorCard>

                {/* 02 Post Story */}
                <EditorCard step={2} title="Post Story">
                    <TextField
                        label={<>Title <span style={{ color: "var(--color-error, #f87171)" }}>*</span></>}
                        value={form.title}
                        setValue={v => set("title", v)}
                        placeholder="e.g. How I Built a Full-Stack Portfolio with React Router v7"
                        maxLength={200}
                        disabled={isDisabled}
                        error={errors.title}
                        helperText="Keep it clear and compelling — aim for 50–70 characters."
                    />

                    {/* Slug */}
                    <div>
                        <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
                            <Text as="span" size="xs" weight={600} uppercase style={{ letterSpacing: "0.06em" }}>
                                URL Slug
                            </Text>
                        </div>
                        <div style={{
                            display: "flex", alignItems: "center",
                            background: "rgba(255,255,255,0.04)",
                            border: errors.slug
                                ? "1px solid rgba(248,113,113,0.5)"
                                : "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "var(--form-radius-md, 10px)",
                            overflow: "hidden",
                            opacity: isDisabled ? 0.6 : 1,
                        }}>
                            <span style={{
                                padding: "0 10px 0 14px", fontSize: 12, flexShrink: 0,
                                color: "var(--color-text-muted)", alignSelf: "stretch",
                                display: "flex", alignItems: "center",
                                borderRight: "1px solid rgba(255,255,255,0.07)",
                            }}>
                                /blog/
                            </span>
                            <input
                                value={form.slug}
                                onChange={e => set("slug", slugify(e.target.value))}
                                placeholder="post-slug"
                                disabled={isDisabled}
                                style={{
                                    flex: 1, padding: "10px 12px",
                                    background: "transparent", border: "none", outline: "none",
                                    color: "var(--color-primary, #7c6ee4)",
                                    fontSize: 12, fontFamily: "monospace",
                                }}
                            />
                        </div>
                        {errors.slug && (
                            <Text as="div" size="xs" style={{ color: "var(--color-error, #f87171)", marginTop: 4 }}>
                                {errors.slug}
                            </Text>
                        )}
                        <Text as="div" size="xs" color="muted" style={{ marginTop: 4 }}>
                            Edit to customise the post URL.
                        </Text>
                    </div>

                    <TextArea
                        label="Excerpt"
                        value={form.excerpt}
                        setValue={v => set("excerpt", v)}
                        placeholder="A short summary shown in cards and search results…"
                        rows={3}
                        maxLength={300}
                        helperText="Shown in blog cards and search results. Aim for 1–2 sentences."
                        disabled={isDisabled}
                    />
                </EditorCard>

                {/* 03 Content */}
                <EditorCard step={3} title="Content">
                    <RichTextEditor
                        value={form.content}
                        onChange={v => set("content", v)}
                        config={{ minHeight: 320, maxHeight: 600 }}
                        placeholder="Write your post content here…"
                        disabled={isDisabled}
                    />
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <Text as="span" size="xs" color="muted" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <AlignLeft size={11} /> {wc.toLocaleString()} words
                        </Text>
                        <Text as="span" size="xs" color="muted" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <Clock size={11} /> ~{rt} min read
                        </Text>
                    </div>
                </EditorCard>

                {/* 04 Publishing */}
                <EditorCard step={4} title="Publishing">
                    <RadioGroup
                        label="Status"
                        value={form.status}
                        setValue={v => set("status", v)}
                        options={statusOptions}
                        direction="vertical"
                        disabled={isDisabled}
                    />
                    {form.status === "published" && (
                        <TextField
                            label="Publish Date & Time"
                            type="datetime-local"
                            value={form.publishedAt}
                            setValue={v => set("publishedAt", v)}
                            helperText="Leave blank to publish immediately."
                            disabled={isDisabled}
                        />
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <SelectField
                            label="Category"
                            value={form.categoryId}
                            setValue={v => set("categoryId", v)}
                            options={categoryOptions}
                            disabled={isDisabled}
                        />
                        <TextField
                            label="Author Name"
                            value={form.authorName}
                            setValue={v => set("authorName", v)}
                            placeholder="Your Name"
                            disabled={isDisabled}
                        />
                    </div>
                    <TagsField
                        label="Tags"
                        value={tags}
                        onChange={setTags}
                        placeholder="Add tags…"
                        helperText="Press Enter or comma to add"
                        disabled={isDisabled}
                    />
                </EditorCard>

                {/* 05 Visibility */}
                <EditorCard step={5} title="Visibility">
                    <CheckboxField
                        label="Featured"
                        description="Show this post in the featured section"
                        value={form.isFeatured}
                        onChange={v => set("isFeatured", v)}
                        showCheckedStyle
                        disabled={isDisabled}
                    />
                    <CheckboxField
                        label="Pinned"
                        description="Pin to top of the blog post list"
                        value={form.isPinned}
                        onChange={v => set("isPinned", v)}
                        showCheckedStyle
                        disabled={isDisabled}
                    />
                    <CheckboxField
                        label="Allow Comments"
                        description="Let readers leave comments on this post"
                        value={form.allowComments}
                        onChange={v => set("allowComments", v)}
                        showCheckedStyle
                        disabled={isDisabled}
                    />
                </EditorCard>

                {/* 06 SEO & Meta */}
                <EditorCard step={6} title="SEO & Meta">
                    <TextField
                        label="Meta Title"
                        value={form.metaTitle}
                        setValue={v => set("metaTitle", v)}
                        placeholder={form.title || "Post title for search engines…"}
                        maxLength={70}
                        info={`${((form.metaTitle || form.title) || "").length}/70`}
                        helperText="Ideal: 50–65 characters."
                        disabled={isDisabled}
                    />
                    <TextArea
                        label="Meta Description"
                        value={form.metaDescription}
                        setValue={v => set("metaDescription", v)}
                        placeholder="Describe this post for search results…"
                        rows={3}
                        maxLength={160}
                        helperText="Ideal: 120–155 characters."
                        disabled={isDisabled}
                    />

                    {/* Google SERP preview */}
                    <FieldCard title="Search Preview">
                        <div style={{ padding: "14px 18px", background: "#fff", borderRadius: 8, border: "1px solid #e0e0e0" }}>
                            <div style={{ fontSize: 11, color: "#3c4043", marginBottom: 2 }}>
                                yourdomain.com › blog › {form.slug || "your-post-slug"}
                            </div>
                            <div style={{ fontSize: 17, color: "#1a0dab", marginBottom: 4, lineHeight: 1.3 }}>
                                {form.metaTitle || form.title || "Your Post Title"}
                            </div>
                            <div style={{ fontSize: 13, color: "#4d5156", lineHeight: 1.5 }}>
                                {form.metaDescription || form.excerpt || "Meta description will appear here…"}
                            </div>
                        </div>
                    </FieldCard>

                    {/* SEO checklist */}
                    <FieldCard title="SEO Checklist">
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <SeoScore
                                label="Title"
                                ok={((form.metaTitle || form.title) || "").length >= 10 && ((form.metaTitle || form.title) || "").length <= 65}
                                msg={`${((form.metaTitle || form.title) || "").length} chars — ${((form.metaTitle || form.title) || "").length < 10 ? "too short" : ((form.metaTitle || form.title) || "").length > 65 ? "too long" : "good ✓"}`}
                            />
                            <SeoScore
                                label="Description"
                                ok={(form.metaDescription || "").length >= 80 && (form.metaDescription || "").length <= 155}
                                msg={`${(form.metaDescription || "").length} chars — ${(form.metaDescription || "").length < 80 ? "too short" : (form.metaDescription || "").length > 155 ? "too long" : "good ✓"}`}
                            />
                            <SeoScore
                                label="Slug"
                                ok={(form.slug || "").length > 0}
                                msg={form.slug ? `/${form.slug}` : "not set"}
                            />
                        </div>
                    </FieldCard>
                </EditorCard>

                {/* 07 Post Info */}
                <EditorCard step={7} title="Post Info">
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                        {[
                            {
                                label: "Created",
                                value: new Date(post.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
                            },
                            {
                                label: "Last Updated",
                                value: new Date(post.updatedAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
                            },
                            { label: "Post ID", value: post.id.slice(0, 14) + "…" },
                        ].map(item => (
                            <div key={item.label} style={{
                                padding: "12px 14px",
                                background: "rgba(255,255,255,0.03)",
                                border: "1px solid rgba(255,255,255,0.06)",
                                borderRadius: 10,
                            }}>
                                <Text as="div" size="xs" color="muted" uppercase style={{ letterSpacing: "0.06em", marginBottom: 4 }}>
                                    {item.label}
                                </Text>
                                <Text as="div" size="sm" style={{ fontFamily: "monospace" }}>{item.value}</Text>
                            </div>
                        ))}
                    </div>
                </EditorCard>

                {/* 08 Danger Zone */}
                <div style={{
                    padding: "20px",
                    background: "rgba(248,113,113,0.06)",
                    border: "1px solid rgba(248,113,113,0.2)",
                    borderRadius: 16,
                }}>
                    <Text as="div" size="sm" weight={700} style={{ color: "#f87171", marginBottom: 4 }}>
                        ⚠ Danger Zone
                    </Text>
                    <Text as="div" size="sm" color="muted" style={{ marginBottom: 14 }}>
                        Permanently delete this post and all its comments. This cannot be undone.
                    </Text>
                    <Button
                        variant="danger"
                        size="sm"
                        leftIcon={<Trash2 size={13} />}
                        onClick={() => setShowDelete(true)}
                        disabled={isDisabled}
                    >
                        Delete Post
                    </Button>
                </div>

            </div>

            {/* ── SaveBar ── */}
            <SaveBar
                visible={isDirty}
                actions={
                    <>
                        <Button variant="secondary" onClick={reset} disabled={isSaving}>Discard</Button>
                        <Button
                            variant="ghost"
                            leftIcon={<FileText size={14} />}
                            loading={isSaving}
                            loadingText="Saving…"
                            loadingType="dots"
                            onClick={() => handleSave("draft")}
                            disabled={!form.title?.trim() || isSaving}
                        >
                            Save Draft
                        </Button>
                        <Button
                            variant="primary"
                            leftIcon={<Save size={14} />}
                            loading={isSaving}
                            loadingText="Saving…"
                            loadingType="dots"
                            onClick={() => handleSave("published")}
                            disabled={!form.title?.trim() || isSaving}
                        >
                            Save & Publish
                        </Button>
                    </>
                }
            />

        </div>
    );
}