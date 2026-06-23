import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { AccordionItem, Breadcrumbs, Button, ButtonGroup, Card, PageHeader } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { CheckboxField, SearchField, SelectField, TextField, TextArea, UrlField, FieldsetField } from "@/appComponents/formFields/formFields";
import { useToast } from "@/appComponents/toaster/useToast";
import prisma from "@/db.server";
import { AlertTriangle, Quote, Star, User, Building2, Edit, Eye, EyeOff, GripVertical, Link, Plus, Save, Trash } from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { str, bool, num, useFormState } from "@/hooks/useFormStateV2";
import { Heading, Text } from "@/appComponents/components/Typography";
import Draggable from "@/appComponents/components/Dragable";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import SaveBar from "@/appComponents/savebar/SaveBar";

/* ─────────────────────────────────────────────
 * Constants
 * ───────────────────────────────────────────── */
const PLATFORMS = [
    { value: "upwork", label: "Upwork", emoji: "🟢" },
    { value: "fiverr", label: "Fiverr", emoji: "🟡" },
    { value: "linkedin", label: "LinkedIn", emoji: "🔵" },
    { value: "direct", label: "Direct", emoji: "📩" },
];

const INTENT = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    TOGGLE_VISIBLE: "toggle_visible",
    TOGGLE_FEATURED: "toggle_featured",
    UPDATE_ORDER: "update_order",
};

const SORT_STEP = 1000;

/* ─────────────────────────────────────────────
 * Form helpers
 * ───────────────────────────────────────────── */
const emptyTestimonial = {
    authorName: "",
    authorTitle: "",
    authorCompany: "",
    avatarUrl: "",
    authorUrl: "",
    videoUrl: "",
    content: "",
    rating: 5,
    platform: "",
    source: "",
    isVisible: true,
    isFeatured: false,
};

function buildFormState(data) {
    return {
        authorName: str(data?.authorName ?? ""),
        authorTitle: str(data?.authorTitle ?? ""),
        authorCompany: str(data?.authorCompany ?? ""),
        avatarUrl: str(data?.avatarUrl ?? ""),
        authorUrl: str(data?.authorUrl ?? ""),
        videoUrl: str(data?.videoUrl ?? ""),
        content: str(data?.content ?? ""),
        rating: num(data?.rating ?? 5),
        platform: str(data?.platform ?? ""),
        source: str(data?.source ?? ""),
        isVisible: bool(data?.isVisible ?? true),
        isFeatured: bool(data?.isFeatured ?? false),
    };
}

function buildSortFormState(data) {
    return { testimonials: data?.testimonials ?? [] };
}

function validateTestimonial(form) {
    const errors = {};
    if (!form.authorName?.trim()) errors.authorName = "Author name is required";
    if (!form.content?.trim()) errors.content = "Testimonial content is required";
    return errors;
}

function parseTestimonialFromForm(formData) {
    return {
        authorName: formData.get("authorName")?.toString().trim() ?? "",
        authorTitle: formData.get("authorTitle")?.toString().trim() || null,
        authorCompany: formData.get("authorCompany")?.toString().trim() || null,
        avatarUrl: formData.get("avatarUrl")?.toString().trim() || null,
        authorUrl: formData.get("authorUrl")?.toString().trim() || null,
        videoUrl: formData.get("videoUrl")?.toString().trim() || null,
        content: formData.get("content")?.toString().trim() ?? "",
        rating: parseInt(formData.get("rating")?.toString() ?? "5", 10),
        platform: formData.get("platform")?.toString().trim() || null,
        source: formData.get("source")?.toString().trim() || null,
        isVisible: formData.get("isVisible") === "true",
        isFeatured: formData.get("isFeatured") === "true",
    };
}

function toFormData(obj) {
    const fd = new FormData();
    Object.entries(obj).forEach(([k, v]) => fd.append(k, v == null ? "" : String(v)));
    return fd;
}

/* ─────────────────────────────────────────────
 * Loader & Action
 * ───────────────────────────────────────────── */
export const loader = async () => {
    const testimonials = await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
    return { testimonials };
};

export const action = async ({ request }) => {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const data = parseTestimonialFromForm(formData);
                if (!data.authorName) return { intent, error: "Author name is required." };
                if (!data.content) return { intent, error: "Testimonial content is required." };
                const last = await prisma.testimonial.findFirst({
                    orderBy: { sortOrder: "desc" },
                    select: { sortOrder: true },
                });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const testimonial = await prisma.testimonial.create({ data: { ...data, sortOrder: nextOrder } });
                return { intent, testimonial };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing testimonial id." };
                const data = parseTestimonialFromForm(formData);
                if (!data.authorName) return { intent, error: "Author name is required." };
                if (!data.content) return { intent, error: "Testimonial content is required." };
                const testimonial = await prisma.testimonial.update({ where: { id }, data });
                return { intent, testimonial };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing testimonial id." };
                await prisma.testimonial.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing testimonial id." };
                const testimonial = await prisma.testimonial.update({ where: { id }, data: { isVisible } });
                return { intent, testimonial };
            }

            case INTENT.TOGGLE_FEATURED: {
                const id = formData.get("id")?.toString();
                const isFeatured = formData.get("isFeatured") === "true";
                if (!id) return { intent, error: "Missing testimonial id." };
                const testimonial = await prisma.testimonial.update({ where: { id }, data: { isFeatured } });
                return { intent, testimonial };
            }

            case INTENT.UPDATE_ORDER: {
                const sortedIds = JSON.parse(formData.get("sortedIds") ?? "[]");
                if (!Array.isArray(sortedIds) || sortedIds.length === 0) {
                    return { intent, error: "No order to update." };
                }
                await prisma.$transaction(
                    sortedIds.map((id, index) =>
                        prisma.testimonial.update({
                            where: { id },
                            data: { sortOrder: (index + 1) * SORT_STEP },
                        })
                    )
                );
                return { intent, success: true };
            }

            default:
                return { error: "Unknown action." };
        }
    } catch (error) {
        console.error(`Testimonial ${intent} failed:`, error);
        return { intent, error: `Failed to ${intent} testimonial. Please try again.` };
    }
};

/* ─────────────────────────────────────────────
 * StarRatingField — inline star picker
 * ───────────────────────────────────────────── */
function StarRatingField({ value, setValue }) {
    return (
        <FieldsetField legend="Rating">
            <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => setValue(n)}
                        className={`transition-colors ${n <= value ? "text-amber-400" : "text-slate-700 hover:text-slate-500"}`}
                    >
                        <Star size={22} fill={n <= value ? "currentColor" : "none"} />
                    </button>
                ))}
                <span className="ml-2 text-sm text-slate-400 self-center">{value} / 5</span>
            </div>
        </FieldsetField>
    );
}

/* ─────────────────────────────────────────────
 * Page component
 * ───────────────────────────────────────────── */
export default function TestimonialsPage() {
    const { testimonials } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const featuredFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [filteredTestimonials, setFilteredTestimonials] = useState(testimonials);
    const [queryStr, setQueryStr] = useState("");
    const [platformFilter, setPlatformFilter] = useState("all");
    const [visibilityFilter, setVisibilityFilter] = useState("all");
    const [featuredFilter, setFeaturedFilter] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);
    const [editingT, setEditingT] = useState(null);
    const [deletingT, setDeletingT] = useState(null);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    /* ── Sort form ── */
    const sortForm = useFormState({ testimonials }, buildSortFormState, {
        onSubmit: async (values) => {
            orderFetcher.submit(
                toFormData({
                    intent: INTENT.UPDATE_ORDER,
                    sortedIds: JSON.stringify(values.testimonials.map((t) => t.id)),
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => { sortForm.syncSaved({ testimonials }); }, [testimonials]);

    const handleSortEnd = ({ sortedList }) => sortForm.setList("testimonials", sortedList);

    /* ── Create form ── */
    const createForm = useFormState(emptyTestimonial, buildFormState, {
        validateOnChange: true,
        validate: validateTestimonial,
        onSubmit: async (values) => {
            createFetcher.submit(
                toFormData({ ...values, intent: INTENT.CREATE }),
                { method: "post" }
            );
        },
    });

    /* ── Update form ── */
    const updateForm = useFormState(emptyTestimonial, buildFormState, {
        validateOnChange: true,
        validate: validateTestimonial,
        onSubmit: async (values) => {
            if (!editingT?.id) return;
            updateFetcher.submit(
                toFormData({ ...values, intent: INTENT.UPDATE, id: editingT.id }),
                { method: "post" }
            );
        },
    });

    useEffect(() => {
        if (editingT) updateForm.syncSaved(editingT);
    }, [editingT?.id]);

    /* ── Fetcher response handlers ── */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            createForm.reset();
            toast.show({ title: "Success", message: "Testimonial created successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingT(null);
            toast.show({ title: "Success", message: "Testimonial updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingT(null);
            toast.show({ title: "Deleted", message: "Testimonial deleted.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Testimonial is now ${data.testimonial.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(featuredFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Testimonial ${data.testimonial.isFeatured ? "marked as featured" : "removed from featured"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => toast.show({ title: "Saved", message: "Testimonial order updated.", variant: "success" }),
        onError: handleError,
    });

    /* ── Filter ── */
    useEffect(() => {
        const orderedIds = sortForm.form.testimonials.map((t) => t.id);
        const tById = new Map(testimonials.map((t) => [t.id, t]));
        let ordered = orderedIds.map((id) => tById.get(id)).filter(Boolean);

        if (platformFilter !== "all") ordered = ordered.filter((t) => t?.platform === platformFilter);
        if (visibilityFilter === "visible") ordered = ordered.filter((t) => t.isVisible);
        if (visibilityFilter === "hidden") ordered = ordered.filter((t) => !t.isVisible);
        if (featuredFilter === "featured") ordered = ordered.filter((t) => t.isFeatured);

        const q = queryStr?.toLowerCase().trim();
        if (q) {
            ordered = ordered.filter(
                (t) =>
                    t?.authorName?.toLowerCase().includes(q) ||
                    t?.authorCompany?.toLowerCase().includes(q) ||
                    t?.authorTitle?.toLowerCase().includes(q) ||
                    t?.content?.toLowerCase().includes(q) ||
                    t?.source?.toLowerCase().includes(q)
            );
        }

        setFilteredTestimonials(ordered);
    }, [platformFilter, visibilityFilter, featuredFilter, queryStr, testimonials, sortForm.form.testimonials]);

    /* ── Handlers ── */
    const openCreateModal = () => { createForm.reset(); setCreateOpen(true); };
    const closeCreateModal = () => { if (isCreating) return; setCreateOpen(false); createForm.reset(); };
    const closeEditModal = () => { if (isUpdating) return; setEditingT(null); };

    const confirmDelete = () => {
        if (!deletingT?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingT.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingT(null); };

    const handleToggleVisible = (t) => {
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: t.id, isVisible: !t.isVisible }),
            { method: "post" }
        );
    };

    const handleToggleFeatured = (t) => {
        featuredFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_FEATURED, id: t.id, isFeatured: !t.isFeatured }),
            { method: "post" }
        );
    };

    const isFiltered = platformFilter !== "all" || visibilityFilter !== "all" || featuredFilter !== "all" || queryStr.trim() !== "";

    /* ── Modal fields ── */
    const renderFields = (form) => (
        <>
            <TextField
                label="Author Name"
                placeholder="e.g. Priya Nair"
                value={form.form?.authorName}
                setValue={(v) => form.set("authorName", v)}
                onBlur={() => form.touch("authorName")}
                error={form.errorFor("authorName")}
                showError={!!form.errorFor("authorName")}
            />

            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="Title / Role"
                    placeholder="CEO, Developer..."
                    value={form.form?.authorTitle}
                    setValue={(v) => form.set("authorTitle", v)}
                />
                <TextField
                    label="Company"
                    placeholder="Company Name"
                    value={form.form?.authorCompany}
                    setValue={(v) => form.set("authorCompany", v)}
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <UrlField
                    label="Avatar URL"
                    placeholder="https://..."
                    value={form.form?.avatarUrl}
                    setValue={(v) => form.set("avatarUrl", v)}
                    hint="Optional"
                />
                <UrlField
                    label="Author URL"
                    placeholder="https://linkedin.com/..."
                    value={form.form?.authorUrl}
                    setValue={(v) => form.set("authorUrl", v)}
                    hint="LinkedIn / portfolio"
                />
            </div>

            <TextArea
                label="Testimonial Content"
                placeholder="What did the client say..."
                rows={4}
                value={form.form?.content}
                setValue={(v) => form.set("content", v)}
                onBlur={() => form.touch("content")}
                error={form.errorFor("content")}
                showError={!!form.errorFor("content")}
            />

            <StarRatingField
                value={form.form?.rating ?? 5}
                setValue={(v) => form.set("rating", v)}
            />

            <div className="grid grid-cols-2 gap-4">
                <SelectField
                    label="Platform"
                    value={form.form?.platform}
                    setValue={(v) => form.set("platform", v)}
                    options={PLATFORMS}
                    placeholder="Select platform"
                />
                <TextField
                    label="Source"
                    placeholder="e.g. Upwork contract #123"
                    value={form.form?.source}
                    setValue={(v) => form.set("source", v)}
                    hint="Optional internal note"
                />
            </div>

            <UrlField
                label="Video Testimonial URL"
                placeholder="https://youtube.com/..."
                value={form.form?.videoUrl}
                setValue={(v) => form.set("videoUrl", v)}
                hint="Optional"
            />

            <FieldsetField legend="Visibility & Feature">
                <div className="flex gap-6">
                    <CheckboxField
                        label="Visible on portfolio"
                        value={form.form?.isVisible}
                        setValue={(v) => form.set("isVisible", v)}
                    />
                    <CheckboxField
                        label="Featured"
                        value={form.form?.isFeatured}
                        setValue={(v) => form.set("isFeatured", v)}
                    />
                </div>
            </FieldsetField>
        </>
    );

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Testimonials"
                    subtitle="Manage client reviews and social proof"
                    badges={<Badge>Testimonials</Badge>}
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Testimonials" },
                            ]}
                        />
                    }
                    actions={
                        <Button onClick={openCreateModal} size="md" leftIcon={<Plus />}>
                            Add Testimonial
                        </Button>
                    }
                />
            </div>

            <div className="max-w-5xl mx-auto">
                {/* ── Search & filters ── */}
                <div className="flex flex-col gap-3 mb-5">
                    <SearchField
                        value={queryStr}
                        setValue={setQueryStr}
                        debounce={300}
                        throttle={300}
                    />

                    {/* Platform filter */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Platform</span>
                        <Button
                            onClick={() => setPlatformFilter("all")}
                            variant={platformFilter === "all" ? "outline" : "secondary"}
                            size="sm"
                        >
                            ALL
                        </Button>
                        {PLATFORMS.map((p) => (
                            <Button
                                key={p.value}
                                onClick={() => setPlatformFilter(p.value)}
                                variant={platformFilter === p.value ? "outline" : "secondary"}
                                size="sm"
                            >
                                {p.emoji} {p.label}
                            </Button>
                        ))}
                    </div>

                    {/* Visibility filter */}
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Visibility</span>
                        {[
                            { value: "all", label: "All" },
                            { value: "visible", label: "Visible", icon: <Eye size={12} /> },
                            { value: "hidden", label: "Hidden", icon: <EyeOff size={12} /> },
                        ].map((opt) => (
                            <Button
                                key={opt.value}
                                onClick={() => setVisibilityFilter(opt.value)}
                                variant={visibilityFilter === opt.value ? "outline" : "secondary"}
                                size="sm"
                                leftIcon={opt.icon}
                            >
                                {opt.label}
                            </Button>
                        ))}
                    </div>

                    {/* Featured filter */}
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Featured</span>
                        {[
                            { value: "all", label: "All" },
                            { value: "featured", label: "Featured only", icon: <Star size={12} /> },
                        ].map((opt) => (
                            <Button
                                key={opt.value}
                                onClick={() => setFeaturedFilter(opt.value)}
                                variant={featuredFilter === opt.value ? "outline" : "secondary"}
                                size="sm"
                                leftIcon={opt.icon}
                            >
                                {opt.label}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* ── Save order bar ── */}
                <SaveBar
                    visible={sortForm.isDirty}
                    position="bottom-center"
                    message="You've reordered the testimonials"
                    actions={
                        <ButtonGroup>
                            <Button variant="secondary" onClick={sortForm.reset}>Discard</Button>
                            <Button
                                leftIcon={<Save />}
                                loading={isReordering}
                                loadingText="Saving"
                                loadingType="dots"
                                disabled={isReordering || isFiltered}
                                onClick={sortForm.submit}
                            >
                                Update Order
                            </Button>
                        </ButtonGroup>
                    }
                />

                <br />

                {/* ── Stats badges ── */}
                <BadgeGroup gap={4}>
                    <Badge variant="gradient-ocean">Total: {testimonials?.length}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {testimonials?.filter((t) => t.isVisible)?.length}</Badge>
                    <Badge variant="gradient-fire">Hidden: {testimonials?.filter((t) => !t.isVisible)?.length}</Badge>
                    <Badge variant="gradient-gold">Featured: {testimonials?.filter((t) => t.isFeatured)?.length}</Badge>
                    <Badge variant="gradient">Filtered: {filteredTestimonials?.length}</Badge>
                </BadgeGroup>

                <br />
                <br />

                {/* ── Testimonial list ── */}
                <RenderTestimonials
                    testimonials={filteredTestimonials}
                    onEdit={setEditingT}
                    onDelete={setDeletingT}
                    onToggleVisible={handleToggleVisible}
                    onToggleFeatured={handleToggleFeatured}
                    onSortEnd={handleSortEnd}
                    dragDisabled={isFiltered || isReordering}
                />
            </div>

            {/* ── CREATE MODAL ── */}
            <Modal
                open={createOpen}
                title="Add New Testimonial"
                subtitle="Add a client review with author details and rating"
                titleIcon={<Quote />}
                onDismiss={closeCreateModal}
                closeOnOverlay={false}
                dismissable={!isCreating}
                footerRight={
                    <>
                        <Button
                            disabled={!createForm.isDirty || isCreating}
                            variant="secondary"
                            onClick={() => createForm.reset()}
                        >
                            Discard
                        </Button>
                        <Button
                            disabled={!createForm.isDirty || !createForm.isValid || isCreating}
                            loading={isCreating}
                            loadingText="Saving"
                            loadingType="dots"
                            leftIcon={<Save />}
                            onClick={createForm.submit}
                        >
                            Save
                        </Button>
                    </>
                }
            >
                {renderFields(createForm)}
            </Modal>

            {/* ── EDIT MODAL ── */}
            <Modal
                size="lg"
                open={!!editingT}
                title="Edit Testimonial"
                subtitle="Update this testimonial's details, rating, or visibility"
                titleIcon={<Quote />}
                onDismiss={closeEditModal}
                closeOnOverlay={false}
                dismissable={!isUpdating}
                footerRight={
                    <>
                        <Button
                            disabled={!updateForm.isDirty || isUpdating}
                            variant="secondary"
                            onClick={() => updateForm.reset()}
                        >
                            Discard
                        </Button>
                        <Button
                            disabled={!updateForm.isDirty || !updateForm.isValid || isUpdating}
                            loading={isUpdating}
                            loadingText="Updating"
                            loadingType="dots"
                            leftIcon={<Save />}
                            onClick={updateForm.submit}
                        >
                            Update
                        </Button>
                    </>
                }
            >
                {renderFields(updateForm)}
            </Modal>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingT}
                title="Delete this Testimonial?"
                subtitle="This action cannot be undone."
                titleIcon={<AlertTriangle />}
                onDismiss={closeDeleteModal}
                closeOnOverlay={false}
                dismissable={!isDeleting}
                accentBar="danger"
                footerRight={
                    <>
                        <Button disabled={isDeleting} variant="secondary" onClick={closeDeleteModal}>
                            Cancel
                        </Button>
                        <Button
                            disabled={isDeleting}
                            loading={isDeleting}
                            loadingText="Deleting"
                            loadingType="dots"
                            leftIcon={<Trash />}
                            onClick={confirmDelete}
                        >
                            Delete
                        </Button>
                    </>
                }
            >
                <Text color="#c3c2ed">You are about to permanently delete this testimonial. This action can't be undone.</Text>
                {deletingT && (
                    <div className="mt-3">
                        <Card
                            title={
                                <Heading color="Darkgray" left={"Testimonial"} iconShape="pill" iconAsChip iconSize={25} level={3} size="lg" weight="semibold" letterSpacing={0.5} capitalize>
                                    {deletingT.authorName}
                                </Heading>
                            }
                            footer={
                                <BadgeGroup gap={4}>
                                    {deletingT.authorCompany && <Badge variant="gradient-rainbow">{deletingT.authorCompany}</Badge>}
                                    {deletingT.platform && (
                                        <Badge variant="gradient-gold">
                                            {PLATFORMS.find((p) => p.value === deletingT.platform)?.emoji} {deletingT.platform}
                                        </Badge>
                                    )}
                                    <Badge variant={deletingT.isVisible ? "gradient-gold" : "gradient"}>
                                        {deletingT.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                    {deletingT.isFeatured && <Badge variant="gradient-fire">Featured</Badge>}
                                </BadgeGroup>
                            }
                        >
                            {deletingT.content && (
                                <Text className="italic text-slate-400">"{deletingT.content.slice(0, 120)}{deletingT.content.length > 120 ? "..." : ""}"</Text>
                            )}
                        </Card>
                    </div>
                )}
            </Modal>
        </div>
    );
}

/* ─────────────────────────────────────────────
 * RenderTestimonials — Draggable + AccordionItem
 * ───────────────────────────────────────────── */
function RenderTestimonials({ testimonials, onEdit, onDelete, onToggleVisible, onToggleFeatured, onSortEnd, dragDisabled }) {
    if (!testimonials?.length) {
        return <div className="text-center py-10 text-gray-500">No testimonials found.</div>;
    }

    return (
        <Draggable
            id="main-testimonials"
            items={testimonials}
            dragTrigger="handle"
            disabled={dragDisabled}
            onSortEnd={onSortEnd}
        >
            <Draggable.List>
                {(t, index) => {
                    const serial = index < 10 ? `0${index + 1}` : `${index + 1}`;
                    const platform = PLATFORMS.find((p) => p.value === t.platform);

                    return (
                        <Draggable.Item
                            key={t.id}
                            index={index}
                            id={t.id}
                            style={{ borderRadius: "15px", marginBottom: "8px" }}
                        >
                            <AccordionItem
                                id={`t-item-${t.id}`}
                                groupKey="testimonials"
                                triggerArea="header"
                                left={
                                    <div className="flex gap-4">
                                        <Draggable.Handle title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}>
                                            <GripVertical size={16} />
                                        </Draggable.Handle>
                                        {platform ? (
                                            <Badge variant="gradient-rainbow">
                                                {platform.emoji} {platform.label}
                                            </Badge>
                                        ) : (
                                            <Badge variant="gradient-rainbow">
                                                <Quote size={12} /> Review
                                            </Badge>
                                        )}
                                        {t.isFeatured && (
                                            <Badge variant="gradient-gold">⭐ Featured</Badge>
                                        )}
                                    </div>
                                }
                                title={t.authorName}
                                titleRight={
                                    <Badge variant={t.isVisible ? "gradient-gold" : "gradient"}>
                                        {t.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                }
                                serial={serial}
                                actions={
                                    <ButtonGroup>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={t.isVisible ? <Eye /> : <EyeOff />}
                                            onClick={() => onToggleVisible(t)}
                                            title={t.isVisible ? "Hide" : "Show"}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Star fill={t.isFeatured ? "currentColor" : "none"} />}
                                            onClick={() => onToggleFeatured(t)}
                                            title={t.isFeatured ? "Unfeature" : "Feature"}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Edit />}
                                            onClick={() => onEdit(t)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Trash />}
                                            onClick={() => onDelete(t)}
                                        />
                                    </ButtonGroup>
                                }
                                contentColor="grey"
                                showActionsWhenClosed={true}
                                footerLeft={[
                                    { text: <span className="font-medium text-amber-400">{[t.authorTitle, t.authorCompany].filter(Boolean).join(" · ") || "—"}</span> },
                                    { sep: true },
                                    {
                                        text: (
                                            <span className="flex items-center gap-0.5">
                                                {[1, 2, 3, 4, 5].map((n) => (
                                                    <Star key={n} size={11} className={n <= t.rating ? "text-amber-400" : "text-slate-700"} fill={n <= t.rating ? "currentColor" : "none"} />
                                                ))}
                                            </span>
                                        )
                                    },
                                    { sep: true },
                                    { text: `Status: ${t.isVisible ? "Visible" : "Hidden"}` },
                                    ...(t.authorUrl ? [{ sep: true }, { text: <a href={t.authorUrl} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline flex items-center gap-1" onClick={(e) => e.stopPropagation()}><Link size={11} /> Profile</a> }] : []),
                                ]}
                            >
                                <div className="flex flex-col gap-3">
                                    {/* Content */}
                                    <p className="text-sm text-slate-300 italic border-l-2 border-amber-500/40 pl-3 leading-relaxed">
                                        "{t.content}"
                                    </p>

                                    {/* Video link */}
                                    {t.videoUrl && (
                                        <a
                                            href={t.videoUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-xs text-amber-400 hover:underline flex items-center gap-1.5 w-fit"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Link size={11} /> Watch video testimonial
                                        </a>
                                    )}

                                    {/* Source note */}
                                    {t.source && (
                                        <p className="text-xs text-slate-500">Source: {t.source}</p>
                                    )}
                                </div>
                            </AccordionItem>
                        </Draggable.Item>
                    );
                }}
            </Draggable.List>
        </Draggable>
    );
}