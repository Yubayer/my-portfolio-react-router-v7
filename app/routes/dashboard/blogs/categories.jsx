import { useEffect, useMemo, useState } from "react";
import { Link, useLoaderData } from "react-router";
import prisma from "@/db.server";
import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { Breadcrumbs, Button, ButtonGroup, Card, PageHeader } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { SearchField, TextField, TextArea, SwitchField } from "@/appComponents/formFields/formFields";
import { Heading, Text } from "@/appComponents/components/Typography";
import { useToast } from "@/appComponents/toaster/useToast";
import { useFetcher, useRevalidator } from "react-router";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import Draggable from "@/appComponents/components/Dragable";
import SaveBar from "@/appComponents/savebar/SaveBar";
import {
    Plus, Pencil, Trash2, Eye, EyeOff, GripVertical,
    FolderOpen, Hash, ArrowLeft, AlertTriangle, Save, Tag,
} from "lucide-react";

/* ─────────────────────────────────────────────
 * Constants
 * ───────────────────────────────────────────── */
const INTENT = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    TOGGLE_VISIBLE: "toggle_visible",
    UPDATE_ORDER: "update_order",
};

const SORT_STEP = 1000;

const PRESET_COLORS = [
    "#c9a84c", "#e2c06a", "#a78bfa", "#60a5fa", "#34d399",
    "#f87171", "#fbbf24", "#f472b6", "#38bdf8", "#4ade80",
    "#fb923c", "#e879f9", "#2dd4bf", "#818cf8", "#facc15",
];

const PRESET_ICONS = [
    "📝", "💡", "🚀", "🎨", "💻", "📱", "🛍", "📊", "🌐", "🔧",
    "🎯", "📚", "🎬", "🎵", "🍕", "✈️", "🏠", "💰", "🌿", "⚡",
    "🔥", "❄️", "🌊", "🎮", "📸", "🔬", "🏆", "💎", "🌟", "🦋",
];

/* ─────────────────────────────────────────────
 * Helpers
 * ───────────────────────────────────────────── */
function slugify(s) {
    return s.toLowerCase().trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function toFormData(obj) {
    const fd = new FormData();
    Object.entries(obj).forEach(([k, v]) => fd.append(k, v == null ? "" : String(v)));
    return fd;
}

/* ─────────────────────────────────────────────
 * Loader & Action
 * ───────────────────────────────────────────── */
export async function loader() {
    const categories = await prisma.blogCategory.findMany({
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { posts: true } } },
    });
    return { categories };
}

export async function action({ request }) {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const name = formData.get("name")?.toString().trim() ?? "";
                if (!name) return { intent, error: "Category name is required." };
                const slug = formData.get("slug")?.toString().trim() || slugify(name);
                const existing = await prisma.blogCategory.findFirst({ where: { slug } });
                if (existing) return { intent, error: "A category with this slug already exists." };
                const last = await prisma.blogCategory.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const category = await prisma.blogCategory.create({
                    data: {
                        name,
                        slug,
                        description: formData.get("description")?.toString().trim() || null,
                        color: formData.get("color")?.toString() || null,
                        iconName: formData.get("iconName")?.toString() || null,
                        isVisible: formData.get("isVisible") === "true",
                        sortOrder: nextOrder,
                    },
                });
                return { intent, category };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing category id." };
                const name = formData.get("name")?.toString().trim() ?? "";
                if (!name) return { intent, error: "Category name is required." };
                const slug = formData.get("slug")?.toString().trim() || slugify(name);
                const category = await prisma.blogCategory.update({
                    where: { id },
                    data: {
                        name,
                        slug,
                        description: formData.get("description")?.toString().trim() || null,
                        color: formData.get("color")?.toString() || null,
                        iconName: formData.get("iconName")?.toString() || null,
                        isVisible: formData.get("isVisible") === "true",
                    },
                });
                return { intent, category };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing category id." };
                await prisma.blogCategory.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing category id." };
                const category = await prisma.blogCategory.update({ where: { id }, data: { isVisible } });
                return { intent, category };
            }

            case INTENT.UPDATE_ORDER: {
                const sortedIds = JSON.parse(formData.get("sortedIds") ?? "[]");
                if (!Array.isArray(sortedIds) || sortedIds.length === 0) {
                    return { intent, error: "No order to update." };
                }
                await prisma.$transaction(
                    sortedIds.map((id, index) =>
                        prisma.blogCategory.update({
                            where: { id },
                            data: { sortOrder: (index + 1) * SORT_STEP },
                        })
                    )
                );
                return { intent, success: true };
            }

            default:
                return { error: "Unknown intent." };
        }
    } catch (err) {
        console.error(`BlogCategory ${intent} failed:`, err);
        return { intent, error: `Failed to ${intent} category. Please try again.` };
    }
}

/* ─────────────────────────────────────────────
 * CategoryFormFields — shared between create & edit modals
 * ───────────────────────────────────────────── */
function CategoryFormFields({ name, setName, slug, setSlug, slugManual, setSlugManual, description, setDescription, color, setColor, iconName, setIconName, isVisible, setIsVisible }) {
    useEffect(() => {
        if (!slugManual) setSlug(slugify(name));
    }, [name, slugManual]);

    return (
        <>
            {/* Live preview */}
            <div style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "12px 16px",
                background: color + "15",
                border: `1px solid ${color}30`,
                borderRadius: 10,
            }}>
                <div style={{
                    width: 42, height: 42, borderRadius: 10,
                    background: color,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 20, flexShrink: 0,
                }}>
                    {iconName || "📂"}
                </div>
                <div>
                    <Text as="div" size="sm" weight={600}>{name || "Category Name"}</Text>
                    <Text as="div" size="xs" color="muted">blog/{slug || "category-slug"}</Text>
                </div>
            </div>

            {/* Name */}
            <TextField
                label={<>Name <span style={{ color: "var(--color-error, #f87171)" }}>*</span></>}
                placeholder="e.g. Web Development"
                value={name}
                setValue={setName}
                maxLength={60}
            />

            {/* Slug */}
            <div>
                <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
                    <Text as="span" size="xs" weight={600} uppercase style={{ letterSpacing: "0.06em" }}>Slug</Text>
                    {slugManual && (
                        <button
                            type="button"
                            onClick={() => { setSlugManual(false); setSlug(slugify(name)); }}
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
                    overflow: "hidden",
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
                        blog/
                    </span>
                    <input
                        value={slug}
                        onChange={e => { setSlugManual(true); setSlug(slugify(e.target.value)); }}
                        placeholder="auto-generated-from-name"
                        style={{
                            flex: 1, padding: "10px 12px", background: "transparent",
                            border: "none", outline: "none",
                            color: "var(--color-primary, #7c6ee4)",
                            fontSize: 12, fontFamily: "monospace",
                        }}
                    />
                </div>
                <Text as="div" size="xs" color="muted" style={{ marginTop: 4 }}>Auto-generated from name. Edit to customise.</Text>
            </div>

            {/* Description */}
            <TextArea
                label="Description"
                placeholder="Briefly describe this category…"
                value={description}
                setValue={setDescription}
                rows={2}
                maxLength={300}
            />

            {/* Color */}
            <div>
                <Text as="div" size="xs" weight={600} uppercase style={{ letterSpacing: "0.06em", marginBottom: 8 }}>Color</Text>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                    {PRESET_COLORS.map(c => (
                        <button
                            key={c} type="button"
                            onClick={() => setColor(c)}
                            style={{
                                width: 24, height: 24, borderRadius: 6, background: c, cursor: "pointer",
                                border: color === c ? "2px solid white" : "2px solid transparent",
                                boxShadow: color === c ? `0 0 0 2px ${c}` : "none",
                                transition: "all 0.12s",
                            }}
                        />
                    ))}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                        type="color"
                        value={color.startsWith("#") ? color : "#c9a84c"}
                        onChange={e => setColor(e.target.value)}
                        style={{ width: 36, height: 36, borderRadius: 6, border: "1px solid var(--color-border)", cursor: "pointer", padding: 2, background: "transparent" }}
                    />
                    <input
                        value={color}
                        onChange={e => { if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) setColor(e.target.value); }}
                        placeholder="#c9a84c"
                        maxLength={7}
                        style={{
                            flex: 1, padding: "8px 12px", background: "rgba(255,255,255,0.04)",
                            border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8,
                            color: "var(--color-text-primary)", fontFamily: "monospace", fontSize: 13, outline: "none",
                        }}
                    />
                </div>
            </div>

            {/* Icon */}
            <div>
                <Text as="div" size="xs" weight={600} uppercase style={{ letterSpacing: "0.06em", marginBottom: 8 }}>Icon</Text>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {PRESET_ICONS.map(ic => (
                        <button
                            key={ic} type="button"
                            onClick={() => setIconName(ic)}
                            style={{
                                width: 36, height: 36, borderRadius: 8, fontSize: 18, cursor: "pointer",
                                background: iconName === ic ? "var(--color-primary-muted, rgba(124,110,228,0.15))" : "rgba(255,255,255,0.04)",
                                border: `1px solid ${iconName === ic ? "var(--color-primary, #7c6ee4)" : "rgba(255,255,255,0.1)"}`,
                                transition: "all 0.12s",
                            }}
                        >
                            {ic}
                        </button>
                    ))}
                </div>
            </div>

            {/* Visibility */}
            <SwitchField
                label="Visible"
                description="Show this category on the blog"
                value={isVisible}
                setValue={setIsVisible}
            />
        </>
    );
}

/* ─────────────────────────────────────────────
 * CategoryRow
 * ───────────────────────────────────────────── */
function CategoryRow({ cat, onEdit, onDelete, onToggleVisible, dragDisabled }) {
    return (
        <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 14px",
            background: "var(--color-surface, #111118)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderLeft: `3px solid ${cat.isVisible ? "var(--color-emerald, #34d399)" : "rgba(255,255,255,0.12)"}`,
            borderRadius: 10,
            transition: "border-color 0.15s",
        }}>
            {/* Drag handle */}
            <Draggable.Handle title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}>
                <GripVertical size={14} style={{ opacity: 0.3, cursor: dragDisabled ? "not-allowed" : "grab", flexShrink: 0 }} />
            </Draggable.Handle>

            {/* Icon swatch */}
            <div style={{
                width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                background: cat.color || "var(--color-surface-2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 17, overflow: "hidden",
                position: "relative",
            }}>
                {cat.iconName && /\p{Emoji}/u.test(cat.iconName)
                    ? cat.iconName
                    : <span style={{
                        fontSize: 11, fontWeight: 700, color: "#fff",
                        textTransform: "uppercase", letterSpacing: "0.5px",
                        lineHeight: 1, textAlign: "center", padding: "0 2px",
                        overflow: "hidden", maxWidth: 30,
                        display: "-webkit-box", WebkitLineClamp: 1,
                        WebkitBoxOrient: "vertical",
                    }}>
                        {(cat.name || "?").slice(0, 2).toUpperCase()}
                    </span>
                }
            </div>

            {/* Name + slug */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--color-text-primary, #e2e8f0)", lineHeight: 1.3 }}>
                    {cat.name}
                </div>
                <div style={{ fontSize: 11, color: "var(--color-text-muted, #64748b)", fontFamily: "monospace", marginTop: 1 }}>
                    blog/{cat.slug}
                </div>
            </div>

            {/* Post count */}
            <Badge variant="secondary" size="xs" style={{ flexShrink: 0 }}>
                <Hash size={9} /> {cat._count?.posts ?? 0} posts
            </Badge>

            {/* Visible badge */}
            <Badge
                variant={cat.isVisible ? "solid-success" : "neutral"}
                size="xs" pill
                dot dotAnimation={cat.isVisible ? "live" : undefined}
                style={{ flexShrink: 0 }}
            >
                {cat.isVisible ? "Visible" : "Hidden"}
            </Badge>

            {/* Actions */}
            <ButtonGroup style={{ flexShrink: 0 }}>
                <Button
                    variant="ghost" size="sm"
                    title={cat.isVisible ? "Hide" : "Show"}
                    leftIcon={cat.isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                    onClick={() => onToggleVisible(cat)}
                />
                <Button
                    variant="ghost" size="sm"
                    title="Edit"
                    leftIcon={<Pencil size={13} />}
                    onClick={() => onEdit(cat)}
                />
                <Button
                    variant="ghost" size="sm"
                    title="Delete"
                    leftIcon={<Trash2 size={13} />}
                    onClick={() => onDelete(cat)}
                    style={{ color: "var(--color-error, #f87171)" }}
                />
            </ButtonGroup>
        </div>
    );
}

/* ─────────────────────────────────────────────
 * RenderCategories — Draggable list
 * ───────────────────────────────────────────── */
function RenderCategories({ categories, onEdit, onDelete, onToggleVisible, onSortEnd, dragDisabled }) {
    if (!categories?.length) {
        return (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 0", textAlign: "center" }}>
                <FolderOpen size={36} style={{ color: "var(--color-text-muted)", marginBottom: 12 }} />
                <Heading as="p" size="sm" style={{ marginBottom: 6 }}>No categories found</Heading>
                <Text size="sm" color="muted">Create your first category using the button above.</Text>
            </div>
        );
    }

    return (
        <Draggable
            id="categories-list"
            items={categories}
            dragTrigger="handle"
            disabled={dragDisabled}
            onSortEnd={onSortEnd}
        >
            <Draggable.List>
                {(cat, index) => (
                    <Draggable.Item
                        key={cat.id}
                        index={index}
                        id={cat.id}
                        style={{ borderRadius: 12, marginBottom: 8 }}
                    >
                        <CategoryRow
                            cat={cat}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onToggleVisible={onToggleVisible}
                            dragDisabled={dragDisabled}
                        />
                    </Draggable.Item>
                )}
            </Draggable.List>
        </Draggable>
    );
}

/* ─────────────────────────────────────────────
 * Page Component
 * ───────────────────────────────────────────── */
export default function CategoriesPage() {
    const { categories } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [localCategories, setLocalCategories] = useState(categories);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);
    const [editingCat, setEditingCat] = useState(null);
    const [deletingCat, setDeletingCat] = useState(null);

    // Create form state
    const [cName, setCName] = useState("");
    const [cSlug, setCSlug] = useState("");
    const [cSlugManual, setCSlugManual] = useState(false);
    const [cDesc, setCDesc] = useState("");
    const [cColor, setCColor] = useState(PRESET_COLORS[0]);
    const [cIcon, setCIcon] = useState("📂");
    const [cVisible, setCVisible] = useState(true);

    // Edit form state
    const [eName, setEName] = useState("");
    const [eSlug, setESlug] = useState("");
    const [eSlugManual, setESlugManual] = useState(false);
    const [eDesc, setEDesc] = useState("");
    const [eColor, setEColor] = useState(PRESET_COLORS[0]);
    const [eIcon, setEIcon] = useState("📂");
    const [eVisible, setEVisible] = useState(true);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    // Sync localCategories when loader data changes
    useEffect(() => { setLocalCategories(categories); }, [categories]);

    // Populate edit form when editing
    useEffect(() => {
        if (editingCat) {
            setEName(editingCat.name ?? "");
            setESlug(editingCat.slug ?? "");
            setESlugManual(true);
            setEDesc(editingCat.description ?? "");
            setEColor(editingCat.color ?? PRESET_COLORS[0]);
            setEIcon(editingCat.iconName ?? "📂");
            setEVisible(editingCat.isVisible ?? true);
        }
    }, [editingCat?.id]);

    /* ── Fetcher responses ── */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            setCName(""); setCSlug(""); setCSlugManual(false); setCDesc("");
            setCColor(PRESET_COLORS[0]); setCIcon("📂"); setCVisible(true);
            toast.show({ title: "Created", message: "Category created successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingCat(null);
            toast.show({ title: "Updated", message: "Category updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingCat(null);
            toast.show({ title: "Deleted", message: "Category deleted.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Category is now ${data.category?.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => toast.show({ title: "Saved", message: "Category order updated.", variant: "success" }),
        onError: handleError,
    });

    /* ── Sort state ── */
    const [sortedCategories, setSortedCategories] = useState(categories);
    const [orderDirty, setOrderDirty] = useState(false);

    useEffect(() => { setSortedCategories(categories); setOrderDirty(false); }, [categories]);

    const handleSortEnd = ({ sortedList }) => {
        setSortedCategories(sortedList);
        setOrderDirty(true);
    };

    const handleSaveOrder = () => {
        orderFetcher.submit(
            toFormData({ intent: INTENT.UPDATE_ORDER, sortedIds: JSON.stringify(sortedCategories.map(c => c.id)) }),
            { method: "post" }
        );
    };

    /* ── Handlers ── */
    const openCreateModal = () => setCreateOpen(true);
    const closeCreateModal = () => { if (isCreating) return; setCreateOpen(false); };
    const closeEditModal = () => { if (isUpdating) return; setEditingCat(null); };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingCat(null); };

    const handleCreate = () => {
        if (!cName.trim()) return;
        createFetcher.submit(
            toFormData({ intent: INTENT.CREATE, name: cName, slug: cSlug, description: cDesc, color: cColor, iconName: cIcon, isVisible: cVisible }),
            { method: "post" }
        );
    };

    const handleUpdate = () => {
        if (!editingCat?.id || !eName.trim()) return;
        updateFetcher.submit(
            toFormData({ intent: INTENT.UPDATE, id: editingCat.id, name: eName, slug: eSlug, description: eDesc, color: eColor, iconName: eIcon, isVisible: eVisible }),
            { method: "post" }
        );
    };

    const confirmDelete = () => {
        if (!deletingCat?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingCat.id }),
            { method: "post" }
        );
    };

    const handleToggleVisible = (cat) => {
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: cat.id, isVisible: !cat.isVisible }),
            { method: "post" }
        );
    };

    /* ── Filtered list ── */
    const isFiltered = filter !== "all" || search.trim() !== "";

    const filtered = useMemo(() => {
        let list = (isFiltered ? localCategories : sortedCategories).filter(c => {
            const q = search.toLowerCase();
            const matchQ = !q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q);
            const matchF = filter === "all" ? true : filter === "visible" ? c.isVisible : !c.isVisible;
            return matchQ && matchF;
        });
        return list;
    }, [localCategories, sortedCategories, search, filter, isFiltered]);

    const total = categories.length;
    const visibleCount = categories.filter(c => c.isVisible).length;
    const totalPosts = categories.reduce((s, c) => s + (c._count?.posts ?? 0), 0);

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Blog Categories"
                    subtitle="Organise your posts with categories"
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Blog", href: "/dashboard/blogs" },
                                { label: "Categories" },
                            ]}
                        />
                    }
                    badges={<Badge>{total} Categories</Badge>}
                    actions={
                        <div className="flex items-center gap-xs">
                            <Link to="/dashboard/blogs">
                                <Button variant="ghost" size="md" leftIcon={<ArrowLeft size={14} />}>All Posts</Button>
                            </Link>
                            <Button variant="primary" size="md" leftIcon={<Plus />} onClick={openCreateModal}>
                                New Category
                            </Button>
                        </div>
                    }
                />
            </div>

            <div className="max-w-5xl mx-auto">
                {/* Stats */}
                <BadgeGroup gap={4}>
                    <Badge variant="gradient-ocean">Total: {total}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {visibleCount}</Badge>
                    <Badge variant="gradient-fire">Hidden: {total - visibleCount}</Badge>
                    <Badge variant="gradient-gold">Total Posts: {totalPosts}</Badge>
                    <Badge variant="gradient">Showing: {filtered.length}</Badge>
                </BadgeGroup>

                <br /><br />

                {/* Search & filter */}
                <div className="flex flex-col gap-3 mb-5">
                    <SearchField value={search} setValue={setSearch} debounce={300} placeholder="Search categories…" />
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Filter</span>
                        {[
                            { value: "all", label: "All" },
                            { value: "visible", label: "Visible", icon: <Eye size={12} /> },
                            { value: "hidden", label: "Hidden", icon: <EyeOff size={12} /> },
                        ].map(opt => (
                            <Button
                                key={opt.value}
                                onClick={() => setFilter(opt.value)}
                                variant={filter === opt.value ? "outline" : "secondary"}
                                size="sm"
                                leftIcon={opt.icon}
                            >
                                {opt.label}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Category list */}
                <RenderCategories
                    categories={filtered}
                    onEdit={setEditingCat}
                    onDelete={setDeletingCat}
                    onToggleVisible={handleToggleVisible}
                    onSortEnd={handleSortEnd}
                    dragDisabled={isFiltered || isReordering}
                />

                {categories.length > 1 && !isFiltered && (
                    <Text size="xs" color="muted" align="center" style={{ marginTop: 8 }}>
                        Drag rows to reorder — save order when done
                    </Text>
                )}

                <SaveBar
                    visible={orderDirty && !isFiltered}
                    message="You've reordered the categories"
                    actions={
                        <ButtonGroup>
                            <Button variant="secondary" onClick={() => { setSortedCategories(categories); setOrderDirty(false); }}>Discard</Button>
                            <Button
                                leftIcon={<Save size={13} />}
                                loading={isReordering}
                                loadingText="Saving"
                                loadingType="dots"
                                onClick={handleSaveOrder}
                            >
                                Save Order
                            </Button>
                        </ButtonGroup>
                    }
                />
            </div>

            {/* ── CREATE MODAL ── */}
            <Modal
                open={createOpen}
                title="New Category"
                subtitle="Create a new blog category"
                titleIcon={<Tag />}
                onDismiss={closeCreateModal}
                closeOnOverlay={false}
                dismissable={!isCreating}
                size="md"
                footerRight={
                    <>
                        <Button variant="secondary" disabled={isCreating} onClick={closeCreateModal}>
                            Cancel
                        </Button>
                        <Button
                            disabled={!cName.trim() || isCreating}
                            loading={isCreating}
                            loadingText="Creating"
                            loadingType="dots"
                            leftIcon={<Plus />}
                            onClick={handleCreate}
                        >
                            Create Category
                        </Button>
                    </>
                }
            >
                <CategoryFormFields
                    name={cName} setName={setCName}
                    slug={cSlug} setSlug={setCSlug}
                    slugManual={cSlugManual} setSlugManual={setCSlugManual}
                    description={cDesc} setDescription={setCDesc}
                    color={cColor} setColor={setCColor}
                    iconName={cIcon} setIconName={setCIcon}
                    isVisible={cVisible} setIsVisible={setCVisible}
                />
            </Modal>

            {/* ── EDIT MODAL ── */}
            <Modal
                open={!!editingCat}
                title="Edit Category"
                subtitle="Update category details"
                titleIcon={<Pencil />}
                onDismiss={closeEditModal}
                closeOnOverlay={false}
                dismissable={!isUpdating}
                size="md"
                footerRight={
                    <>
                        <Button variant="secondary" disabled={isUpdating} onClick={closeEditModal}>
                            Cancel
                        </Button>
                        <Button
                            disabled={!eName.trim() || isUpdating}
                            loading={isUpdating}
                            loadingText="Updating"
                            loadingType="dots"
                            leftIcon={<Save />}
                            onClick={handleUpdate}
                        >
                            Save Changes
                        </Button>
                    </>
                }
            >
                <CategoryFormFields
                    name={eName} setName={setEName}
                    slug={eSlug} setSlug={setESlug}
                    slugManual={eSlugManual} setSlugManual={setESlugManual}
                    description={eDesc} setDescription={setEDesc}
                    color={eColor} setColor={setEColor}
                    iconName={eIcon} setIconName={setEIcon}
                    isVisible={eVisible} setIsVisible={setEVisible}
                />
            </Modal>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingCat}
                title="Delete this Category?"
                subtitle="This action cannot be undone."
                titleIcon={<AlertTriangle />}
                onDismiss={closeDeleteModal}
                closeOnOverlay={false}
                dismissable={!isDeleting}
                accentBar="danger"
                size="sm"
                footerRight={
                    <>
                        <Button variant="secondary" disabled={isDeleting} onClick={closeDeleteModal}>
                            Cancel
                        </Button>
                        <Button
                            disabled={isDeleting}
                            loading={isDeleting}
                            loadingText="Deleting"
                            loadingType="dots"
                            leftIcon={<Trash2 />}
                            onClick={confirmDelete}
                        >
                            Delete
                        </Button>
                    </>
                }
            >
                <Text color="var(--color-text-secondary, #cbd5e1)">
                    You are about to permanently delete this category. This action cannot be undone.
                </Text>
                {deletingCat && (
                    <div style={{ marginTop: 12 }}>
                        <Card
                            status="danger"
                            title={
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                    <div style={{
                                        width: 30, height: 30, borderRadius: 8,
                                        background: deletingCat.color || "var(--color-surface-2)",
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        fontSize: 16, flexShrink: 0,
                                    }}>
                                        {deletingCat.iconName || "📂"}
                                    </div>
                                    {deletingCat.name}
                                </span>
                            }
                            subtitle={`blog/${deletingCat.slug}`}
                            footer={
                                <BadgeGroup gap={4}>
                                    <Badge variant="secondary" size="sm">
                                        <Hash size={9} /> {deletingCat._count?.posts ?? 0} posts
                                    </Badge>
                                    <Badge variant={deletingCat.isVisible ? "solid-success" : "neutral"} size="sm" pill>
                                        {deletingCat.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                </BadgeGroup>
                            }
                        >
                            {deletingCat._count?.posts > 0 && (
                                <Text size="sm" style={{ color: "var(--color-warning, #fbbf24)" }}>
                                    ⚠️ {deletingCat._count.posts} post(s) will be unassigned from this category.
                                </Text>
                            )}
                        </Card>
                    </div>
                )}
            </Modal>
        </div>
    );
}