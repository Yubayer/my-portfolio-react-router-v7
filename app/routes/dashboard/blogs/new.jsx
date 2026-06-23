import { useCallback, useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import path from "node:path";
import fs from "node:fs/promises";
import prisma from "@/db.server";
import {
    TextField, TextArea, SelectField, CheckboxField,
    TagsField, RadioGroup, UrlField, ImagePickerField,
    FieldCard,
} from "@/appComponents/formFields/formFields";
import { Breadcrumbs, Button, PageHeader } from "@/appComponents/components/Index";
import { Text } from "@/appComponents/components/Typography";
import Badge from "@/appComponents/components/Badge";
import SaveBar from "@/appComponents/savebar/SaveBar";
import RichTextEditor from "@/richtextEditor/RichTextEditor";
import { useFormState, str, bool } from "@/hooks/useFormStateV2";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import { useToast } from "@/appComponents/toaster/useToast";
import { Send, FileText, Save } from "lucide-react";

// ── File helper ───────────────────────────────────────────────────────────────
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

// ── Helpers ───────────────────────────────────────────────────────────────────
function slugify(s) {
    return s.toLowerCase().trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
function estimateReadTime(s) {
    const wc = s?.trim() ? s.trim().split(/\s+/).length : 0;
    return Math.max(1, Math.ceil(wc / 200));
}

// ── Loader ────────────────────────────────────────────────────────────────────
export async function loader() {
    const categories = await prisma.blogCategory.findMany({ orderBy: { sortOrder: "asc" } });
    return { categories };
}

// ── Action ────────────────────────────────────────────────────────────────────
export async function action({ request }) {
    const fd = await request.formData();
    try {
        const title = fd.get("title")?.toString().trim() ?? "";
        if (!title) return { error: "Post title is required." };

        const slug = fd.get("slug")?.toString().trim() || slugify(title) + "-" + Date.now();

        const existing = await prisma.blogPost.findFirst({ where: { slug } });
        if (existing) return { error: "A post with this slug already exists." };

        let coverImageUrl = fd.get("coverImageUrl")?.toString().trim() || "";
        const coverFile = fd.get("coverFile");
        if (coverFile instanceof File && coverFile.size > 0) {
            coverImageUrl = await saveBlogFile(coverFile);
        }

        const parseTags = () => {
            try { return JSON.parse(fd.get("tags") || "[]"); } catch { return []; }
        };

        const post = await prisma.blogPost.create({
            data: {
                title,
                slug,
                excerpt: fd.get("excerpt")?.toString().trim() ?? "",
                content: fd.get("content")?.toString() ?? "",
                status: fd.get("status")?.toString() ?? "draft",
                categoryId: fd.get("categoryId")?.toString() || null,
                authorName: fd.get("authorName")?.toString().trim() || "Your Name",
                isFeatured: fd.get("isFeatured") === "true",
                isPinned: fd.get("isPinned") === "true",
                allowComments: fd.get("allowComments") === "true",
                coverImageUrl: coverImageUrl || null,
                coverImageAlt: fd.get("coverImageAlt")?.toString().trim() || null,
                metaTitle: fd.get("metaTitle")?.toString().trim() || null,
                metaDescription: fd.get("metaDescription")?.toString().trim() || null,
                readTime: estimateReadTime(fd.get("content")?.toString() ?? ""),
                publishedAt: fd.get("publishedAt")
                    ? new Date(fd.get("publishedAt"))
                    : (fd.get("status") === "published" ? new Date() : null),
                tags: parseTags().length ? {
                    create: parseTags().map(name => ({
                        tag: {
                            connectOrCreate: {
                                where: { slug: name.toLowerCase().replace(/\s+/g, "-") },
                                create: { name, slug: name.toLowerCase().replace(/\s+/g, "-") },
                            },
                        },
                    })),
                } : undefined,
            },
        });

        return { success: "Post created successfully!", postId: post.id };
    } catch (err) {
        console.error("[NewBlog action]", err);
        return { error: "Something went wrong. Please try again." };
    }
}

// ── EditorCard ────────────────────────────────────────────────────────────────
function EditorCard({ step, title, children }) {
    return (
        <div style={{
            background: "var(--color-surface, #111118)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 16, overflow: "hidden",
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

// ── Form state builder ────────────────────────────────────────────────────────
const EMPTY_FORM = {
    title: "", slug: "", excerpt: "", content: "",
    status: "draft", categoryId: "", authorName: "Your Name",
    isFeatured: false, isPinned: false, allowComments: true,
    publishedAt: "", coverImageUrl: "", coverImageAlt: "",
    metaTitle: "", metaDescription: "",
};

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
        publishedAt: str(data?.publishedAt),
        coverImageUrl: str(data?.coverImageUrl),
        coverImageAlt: str(data?.coverImageAlt),
        metaTitle: str(data?.metaTitle),
        metaDescription: str(data?.metaDescription),
    };
}

// ── Page Component ────────────────────────────────────────────────────────────
export default function NewBlogPage() {
    const fetcher = useFetcher();
    const toast = useToast();

    const formState = useFormState(EMPTY_FORM, buildFormState);
    const { form, set, isDirty, files, setFileFor, removeMedia, reset } = formState;

    const [slugManual, setSlugManual] = useState(false);
    const [tags, setTags] = useState([]);

    // Auto-slug from title
    useEffect(() => {
        if (!slugManual && form.title) set("slug", slugify(form.title));
    }, [form.title, slugManual]);

    useFetcherResponse(fetcher, {
        onSuccess: ({ data }) => {
            toast.success({ title: "Published!", message: data.success });
            reset();
            setTags([]);
            setSlugManual(false);
        },
        onError: ({ data }) => {
            toast.error({ title: "Failed", message: data?.error || "Something went wrong." });
        },
    });

    const handleSubmit = useCallback((overrideStatus) => {
        if (!form.title?.trim()) {
            toast.error({ title: "Required", message: "Post title is required." });
            return;
        }

        const data = new FormData();

        for (const key of [
            "title", "slug", "excerpt", "content", "status",
            "categoryId", "authorName", "publishedAt",
            "coverImageUrl", "coverImageAlt", "metaTitle", "metaDescription",
            "isFeatured", "isPinned", "allowComments",
        ]) {
            data.append(key, key === "status" && overrideStatus ? overrideStatus : (form[key] ?? ""));
        }

        data.append("tags", JSON.stringify(tags));

        if (files.coverFile?.[0]) data.append("coverFile", files.coverFile[0]);

        fetcher.submit(data, { method: "post", encType: "multipart/form-data" });
    }, [form, files, tags, fetcher, toast]);

    const isSaving = fetcher.state !== "idle";

    // SelectField options
    const { categories = [] } = useLoaderData();
    const categoryOptions = [
        { value: "", label: "— No category —" },
        ...categories.map(c => ({ value: c.id, label: c.name })),
    ];

    const statusOptions = [
        { value: "draft", label: "Draft", description: "Not visible publicly" },
        { value: "published", label: "Published", description: "Visible to everyone" },
        { value: "archived", label: "Archived", description: "Hidden, kept for ref" },
    ];

    return (
        <div className="space-y-8 pb-16">
            <div className="px-7 max-w-4xl mx-auto">
                <PageHeader
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Blog", href: "/dashboard/blogs" },
                                { label: "New Post" },
                            ]}
                        />
                    }
                    title="New Blog Post"
                    subtitle="Write and publish a new post to your blog"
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
                                    variant="ghost"
                                    leftIcon={<FileText size={14} />}
                                    loading={isSaving}
                                    loadingText="Saving…"
                                    loadingType="dots"
                                    onClick={() => handleSubmit("draft")}
                                    disabled={!form.title?.trim() || isSaving}
                                >
                                    Save Draft
                                </Button>
                                <Button
                                    variant="solid-primary"
                                    leftIcon={<Send size={14} />}
                                    loading={isSaving}
                                    loadingText="Publishing…"
                                    loadingType="dots"
                                    onClick={() => handleSubmit("published")}
                                    disabled={!form.title?.trim() || isSaving}
                                >
                                    Publish
                                </Button>
                            </>
                        )
                    }
                />
            </div>

            <div style={{
                display: "flex", flexDirection: "column", gap: 20,
                maxWidth: 860, margin: "0 auto", padding: "0 28px 80px",
            }}>

                {/* 01 Cover Image */}
                <EditorCard step={1} title="Cover Image">
                    <ImagePickerField
                        label="Upload Cover"
                        value={files.coverFile ?? []}
                        setValue={setFileFor("coverFile")}
                        multiple={false}
                        maxSize={5 * 1024 * 1024}
                        previewUrl={form.coverImageUrl}
                        onPreviewRemove={() => { set("coverImageUrl", null); removeMedia("coverFile"); }}
                        helperText="Recommended: 1200×630px · JPG or PNG · Max 5MB"
                    />
                    <UrlField
                        label="Or paste image URL"
                        value={form.coverImageUrl}
                        setValue={v => set("coverImageUrl", v)}
                        placeholder="https://example.com/cover.jpg"
                        showPreview
                        helperText="Leave blank if you uploaded a file above."
                    />
                    {(files.coverFile?.length > 0 || form.coverImageUrl) && (
                        <TextField
                            label="Alt Text"
                            value={form.coverImageAlt}
                            setValue={v => set("coverImageAlt", v)}
                            placeholder="A developer writing code at a desk…"
                            helperText="Describes the image for accessibility and SEO."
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
                        helperText="Keep it clear and compelling — aim for 50–70 characters."
                    />

                    {/* Slug */}
                    <div>
                        <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
                            <Text as="span" size="xs" weight={600} uppercase style={{ letterSpacing: "0.06em" }}>
                                URL Slug
                            </Text>
                            {slugManual && (
                                <button
                                    type="button"
                                    onClick={() => { setSlugManual(false); set("slug", slugify(form.title)); }}
                                    style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "var(--color-text-muted)", fontSize: 11 }}
                                >
                                    ↺ Reset to auto
                                </button>
                            )}
                        </div>
                        <div style={{
                            display: "flex", alignItems: "center",
                            background: "rgba(255,255,255,0.04)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: "var(--form-radius-md, 10px)",
                            overflow: "hidden", transition: "border-color 0.15s",
                        }}
                            onFocusCapture={e => e.currentTarget.style.borderColor = "rgba(124,110,228,0.5)"}
                            onBlurCapture={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"}
                        >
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
                                onChange={e => { setSlugManual(true); set("slug", slugify(e.target.value)); }}
                                placeholder="auto-generated-from-title"
                                style={{
                                    flex: 1, padding: "10px 12px", background: "transparent",
                                    border: "none", outline: "none",
                                    color: "var(--color-primary, #7c6ee4)",
                                    fontSize: 12, fontFamily: "monospace",
                                }}
                            />
                        </div>
                        <Text as="div" size="xs" color="muted" style={{ marginTop: 4 }}>
                            Auto-generated from title. Edit to customise.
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
                    />
                </EditorCard>

                {/* 03 Content */}
                <EditorCard step={3} title="Content">
                    <RichTextEditor
                        value={form.content}
                        onChange={v => set("content", v)}
                        config={{ minHeight: 320, maxHeight: 600 }}
                        placeholder="Write your post content here…"
                    />
                </EditorCard>

                {/* 04 Publishing */}
                <EditorCard step={4} title="Publishing">
                    <RadioGroup
                        label="Status"
                        value={form.status}
                        setValue={v => set("status", v)}
                        options={statusOptions}
                        direction="vertical"
                    />
                    {form.status === "published" && (
                        <TextField
                            label="Publish Date & Time"
                            type="datetime-local"
                            value={form.publishedAt}
                            setValue={v => set("publishedAt", v)}
                            helperText="Leave blank to publish immediately."
                        />
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <SelectField
                            label="Category"
                            value={form.categoryId}
                            setValue={v => set("categoryId", v)}
                            options={categoryOptions}
                        />
                        <TextField
                            label="Author Name"
                            value={form.authorName}
                            setValue={v => set("authorName", v)}
                            placeholder="Your Name"
                        />
                    </div>
                    <TagsField
                        label="Tags"
                        value={tags}
                        onChange={setTags}
                        placeholder="Add tags…"
                        helperText="Press Enter or comma to add"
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
                    />
                    <CheckboxField
                        label="Pinned"
                        description="Pin to top of the blog post list"
                        value={form.isPinned}
                        onChange={v => set("isPinned", v)}
                        showCheckedStyle
                    />
                    <CheckboxField
                        label="Allow Comments"
                        description="Let readers leave comments on this post"
                        value={form.allowComments}
                        onChange={v => set("allowComments", v)}
                        showCheckedStyle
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
                        info={`${(form.metaTitle || form.title).length}/70`}
                        helperText="Ideal: 50–65 characters."
                    />
                    <TextArea
                        label="Meta Description"
                        value={form.metaDescription}
                        setValue={v => set("metaDescription", v)}
                        placeholder="Describe this post for search results…"
                        rows={3}
                        maxLength={160}
                        helperText="Ideal: 120–155 characters."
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
                                ok={(form.metaTitle || form.title).length >= 10 && (form.metaTitle || form.title).length <= 65}
                                msg={`${(form.metaTitle || form.title).length} chars — ${(form.metaTitle || form.title).length < 10 ? "too short" : (form.metaTitle || form.title).length > 65 ? "too long" : "good ✓"}`}
                            />
                            <SeoScore
                                label="Description"
                                ok={form.metaDescription.length >= 80 && form.metaDescription.length <= 155}
                                msg={`${form.metaDescription.length} chars — ${form.metaDescription.length < 80 ? "too short" : form.metaDescription.length > 155 ? "too long" : "good ✓"}`}
                            />
                            <SeoScore
                                label="Slug"
                                ok={form.slug.length > 0}
                                msg={form.slug ? `/${form.slug}` : "not set"}
                            />
                        </div>
                    </FieldCard>
                </EditorCard>

            </div>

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
                            onClick={() => handleSubmit("draft")}
                            disabled={!form.title?.trim() || isSaving}
                        >
                            Save Draft
                        </Button>
                        <Button
                            variant="primary"
                            leftIcon={<Send size={14} />}
                            loading={isSaving}
                            loadingText="Publishing…"
                            loadingType="dots"
                            onClick={() => handleSubmit("published")}
                            disabled={!form.title?.trim() || isSaving}
                        >
                            Publish Post
                        </Button>
                    </>
                }
            />
        </div>
    );
}