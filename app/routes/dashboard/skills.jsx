import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { AccordionItem, Breadcrumbs, Button, ButtonGroup, Card, PageHeader } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { CheckboxField, SearchField, SelectField, TextField, TextArea } from "@/appComponents/formFields/formFields";
import { useToast } from "@/appComponents/toaster/useToast";
import prisma from "@/db.server";
import { AlertTriangle, Edit, Eye, EyeOff, GripVertical, Plus, Save, Star, Trash } from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { str, num, bool, useFormState } from "@/hooks/useFormStateV2";
import { Heading, Text } from "@/appComponents/components/Typography";
import Draggable from "@/appComponents/components/Dragable";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import SaveBar from "@/appComponents/savebar/SaveBar";

/* ─────────────────────────────────────────────
 * Constants
 * ───────────────────────────────────────────── */
const CATEGORIES = [
    { value: "frontend", label: "Frontend", emoji: "🎨" },
    { value: "backend", label: "Backend", emoji: "⚙️" },
    { value: "shopify", label: "Shopify", emoji: "🛍️" },
    { value: "database", label: "Database", emoji: "🗄️" },
    { value: "devops", label: "DevOps", emoji: "🚀" },
    { value: "tools", label: "Tools", emoji: "🔧" },
    { value: "other", label: "Other", emoji: "📦" },
];

const INTENT = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    TOGGLE_VISIBLE: "toggle_visible",
    TOGGLE_HIGHLIGHTED: "toggle_highlighted",
    UPDATE_ORDER: "update_order",
};

const SORT_STEP = 1000;

/* ─────────────────────────────────────────────
 * Form helpers
 * ───────────────────────────────────────────── */
const emptySkill = {
    name: "",
    category: CATEGORIES[0].value,
    proficiency: 80,
    iconName: "",
    description: "",
    isVisible: true,
    isHighlighted: false,
    yearsOfExperience: "",
    officialUrl: "",
};

const isEmoji = (str) => str && /\p{Emoji_Presentation}/u.test(str);

function buildFormState(data) {
    return {
        name: str(data?.name ?? ""),
        category: str(data?.category ?? CATEGORIES[0].value),
        proficiency: num(data?.proficiency ?? 80),
        iconName: str(data?.iconName ?? ""),
        description: str(data?.description ?? ""),
        isVisible: bool(data?.isVisible ?? true),
        isHighlighted: bool(data?.isHighlighted ?? false),
        yearsOfExperience: str(data?.yearsOfExperience != null ? String(data.yearsOfExperience) : ""),
        officialUrl: str(data?.officialUrl ?? ""),
    };
}

function buildSortFormState(data) {
    return { skills: data?.skills ?? [] };
}

function validateSkill(form) {
    const errors = {};
    if (!form.name?.trim()) errors.name = "Skill name is required";
    if (!form.category?.trim()) errors.category = "Category is required";
    return errors;
}

function parseSkillFromForm(formData) {
    const yoe = formData.get("yearsOfExperience")?.toString().trim();
    return {
        name: formData.get("name")?.toString().trim() ?? "",
        category: formData.get("category")?.toString().trim() ?? "",
        proficiency: Number(formData.get("proficiency") ?? 80),
        iconName: formData.get("iconName")?.toString().trim() ?? "",
        description: formData.get("description")?.toString().trim() ?? "",
        isVisible: formData.get("isVisible") === "true",
        isHighlighted: formData.get("isHighlighted") === "true",
        yearsOfExperience: yoe ? parseFloat(yoe) : null,
        officialUrl: formData.get("officialUrl")?.toString().trim() ?? "",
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
    const skills = await prisma.skill.findMany({ orderBy: { sortOrder: "asc" } });
    return { skills };
};

export const action = async ({ request }) => {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const data = parseSkillFromForm(formData);
                if (!data.name) return { intent, error: "Skill name is required." };
                const last = await prisma.skill.findFirst({
                    orderBy: { sortOrder: "desc" },
                    select: { sortOrder: true },
                });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const skill = await prisma.skill.create({ data: { ...data, sortOrder: nextOrder } });
                return { intent, skill };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing skill id." };
                const data = parseSkillFromForm(formData);
                if (!data.name) return { intent, error: "Skill name is required." };
                const skill = await prisma.skill.update({ where: { id }, data });
                return { intent, skill };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing skill id." };
                await prisma.skill.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing skill id." };
                const skill = await prisma.skill.update({ where: { id }, data: { isVisible } });
                return { intent, skill };
            }

            case INTENT.TOGGLE_HIGHLIGHTED: {
                const id = formData.get("id")?.toString();
                const isHighlighted = formData.get("isHighlighted") === "true";
                if (!id) return { intent, error: "Missing skill id." };
                const skill = await prisma.skill.update({ where: { id }, data: { isHighlighted } });
                return { intent, skill };
            }

            case INTENT.UPDATE_ORDER: {
                const sortedIds = JSON.parse(formData.get("sortedIds") ?? "[]");
                if (!Array.isArray(sortedIds) || sortedIds.length === 0) {
                    return { intent, error: "No order to update." };
                }
                await prisma.$transaction(
                    sortedIds.map((id, index) =>
                        prisma.skill.update({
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
        console.error(`Skill ${intent} failed:`, error);
        return { intent, error: `Failed to ${intent} skill. Please try again.` };
    }
};

/* ─────────────────────────────────────────────
 * Page component
 * ───────────────────────────────────────────── */
export default function SkillsPage() {
    const { skills } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const highlightFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [filteredSkills, setFilteredSkills] = useState(skills);
    const [queryStr, setQueryStr] = useState("");
    const [searchCategory, setSearchCategory] = useState("all");
    const [visibilityFilter, setVisibilityFilter] = useState("all"); // "all" | "visible" | "hidden"
    const [highlightedFilter, setHighlightedFilter] = useState("all"); // "all" | "highlighted"

    const [createOpen, setCreateOpen] = useState(false);
    const [editingSkill, setEditingSkill] = useState(null);
    const [deletingSkill, setDeletingSkill] = useState(null);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    /* ── Sort form ── */
    const sortForm = useFormState({ skills }, buildSortFormState, {
        onSubmit: async (values) => {
            orderFetcher.submit(
                toFormData({
                    intent: INTENT.UPDATE_ORDER,
                    sortedIds: JSON.stringify(values.skills.map((s) => s.id)),
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => { sortForm.syncSaved({ skills }); }, [skills]);

    const handleSortEnd = ({ sortedList }) => sortForm.setList("skills", sortedList);

    /* ── Create form ── */
    const createForm = useFormState(emptySkill, buildFormState, {
        validateOnChange: true,
        validate: validateSkill,
        onSubmit: async (values) => {
            createFetcher.submit(
                toFormData({ ...values, intent: INTENT.CREATE }),
                { method: "post" }
            );
        },
    });

    /* ── Update form ── */
    const updateForm = useFormState(emptySkill, buildFormState, {
        validateOnChange: true,
        validate: validateSkill,
        onSubmit: async (values) => {
            if (!editingSkill?.id) return;
            updateFetcher.submit(
                toFormData({ ...values, intent: INTENT.UPDATE, id: editingSkill.id }),
                { method: "post" }
            );
        },
    });

    useEffect(() => {
        if (editingSkill) updateForm.syncSaved(editingSkill);
    }, [editingSkill?.id]);

    /* ── Fetcher response handlers ── */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            createForm.reset();
            toast.show({ title: "Success", message: "Skill created successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingSkill(null);
            toast.show({ title: "Success", message: "Skill updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingSkill(null);
            toast.show({ title: "Deleted", message: "Skill deleted successfully.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Skill is now ${data.skill.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(highlightFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Skill is now ${data.skill.isHighlighted ? "highlighted" : "unhighlighted"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => toast.show({ title: "Saved", message: "Skill order updated.", variant: "success" }),
        onError: handleError,
    });

    /* ── Filter ── */
    useEffect(() => {
        const orderedIds = sortForm.form.skills.map((s) => s.id);
        const skillById = new Map(skills.map((s) => [s.id, s]));
        let ordered = orderedIds.map((id) => skillById.get(id)).filter(Boolean);

        if (searchCategory !== "all") {
            ordered = ordered.filter(
                (s) => s?.category?.toLowerCase().trim() === searchCategory.toLowerCase().trim()
            );
        }

        if (visibilityFilter === "visible") ordered = ordered.filter((s) => s.isVisible);
        if (visibilityFilter === "hidden") ordered = ordered.filter((s) => !s.isVisible);
        if (highlightedFilter === "highlighted") ordered = ordered.filter((s) => s.isHighlighted);
        if (highlightedFilter === "unhighlighted") ordered = ordered.filter((s) => !s.isHighlighted);

        const q = queryStr?.toLowerCase().trim();
        if (q) {
            ordered = ordered.filter(
                (s) =>
                    s?.name?.toLowerCase().includes(q) ||
                    s?.category?.toLowerCase().includes(q) ||
                    s?.description?.toLowerCase().includes(q)
            );
        }

        setFilteredSkills(ordered);
    }, [searchCategory, queryStr, visibilityFilter, highlightedFilter, skills, sortForm.form.skills]);

    /* ── Handlers ── */
    const openCreateModal = () => { createForm.reset(); setCreateOpen(true); };
    const closeCreateModal = () => { if (isCreating) return; setCreateOpen(false); createForm.reset(); };
    const closeEditModal = () => { if (isUpdating) return; setEditingSkill(null); };
    const confirmDelete = () => {
        if (!deletingSkill?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingSkill.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingSkill(null); };
    const handleToggleVisible = (skill) => {
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: skill.id, isVisible: !skill.isVisible }),
            { method: "post" }
        );
    };

    const handleToggleHighlighted = (skill) => {
        highlightFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_HIGHLIGHTED, id: skill.id, isHighlighted: !skill.isHighlighted }),
            { method: "post" }
        );
    };

    const isFiltered = searchCategory !== "all" || visibilityFilter !== "all" || highlightedFilter !== "all" || queryStr.trim() !== "";

    /* ── Shared modal fields ── */
    const renderSkillFields = (form) => (
        <>
            <TextField
                label="Skill Name"
                placeholder="e.g. React, Node.js..."
                value={form.form?.name}
                setValue={(v) => form.set("name", v)}
                onBlur={() => form.touch("name")}
                error={form.errorFor("name")}
                showError={!!form.errorFor("name")}
            />
            <SelectField
                label="Category"
                value={form.form?.category}
                setValue={(v) => form.set("category", v)}
                options={CATEGORIES}
                placeholder="Select category"
                onBlur={() => form.touch("category")}
                error={form.errorFor("category")}
                showError={!!form.errorFor("category")}
            />
            <TextField
                label="Icon (Emoji)"
                placeholder="e.g. ⚛️ 🐘 🛍️"
                value={form.form?.iconName}
                setValue={(v) => form.set("iconName", v)}
                hint="Paste or type an emoji to represent this skill"
            />
            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="Proficiency (%)"
                    type="number"
                    placeholder="0 - 100"
                    value={form.form?.proficiency}
                    setValue={(v) => form.set("proficiency", Number(v))}
                />
                <TextField
                    label="Years of Experience"
                    type="number"
                    placeholder="e.g. 2.5"
                    value={form.form?.yearsOfExperience}
                    setValue={(v) => form.set("yearsOfExperience", v)}
                    hint="Optional"
                />
            </div>
            <TextField
                label="Official URL"
                placeholder="https://reactjs.org"
                value={form.form?.officialUrl}
                setValue={(v) => form.set("officialUrl", v)}
                hint="Optional — link to official docs or website"
            />
            <TextArea
                label="Description (optional)"
                placeholder="Brief description..."
                rows={2}
                value={form.form?.description}
                setValue={(v) => form.set("description", v)}
            />
            <div className="flex flex-col gap-3">
                <CheckboxField
                    label="Visible on site"
                    value={form.form?.isVisible}
                    setValue={(v) => form.set("isVisible", v)}
                />
                <CheckboxField
                    label="Highlighted (featured)"
                    value={form.form?.isHighlighted}
                    setValue={(v) => form.set("isHighlighted", v)}
                />
            </div>
        </>
    );

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Skills"
                    subtitle="Manage your skill set and proficiency levels"
                    badges={<Badge>Skills</Badge>}
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Skills" },
                            ]}
                        />
                    }
                    actions={
                        <Button onClick={openCreateModal} size="md" leftIcon={<Plus />}>
                            Add Skill
                        </Button>
                    }
                />
            </div>

            <div className="max-w-5xl mx-auto">
                {/* ── Search & filters block ── */}
                <div className="flex flex-col gap-3 mb-5">
                    {/* Row 1: Search */}
                    <SearchField
                        value={queryStr}
                        setValue={setQueryStr}
                        debounce={300}
                        throttle={300}
                    />

                    {/* Row 2: Category filters */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Category</span>
                        <Button
                            onClick={() => setSearchCategory("all")}
                            variant={searchCategory === "all" ? "outline" : "secondary"}
                            size="sm"
                        >
                            ALL
                        </Button>
                        {CATEGORIES.map((cat) => (
                            <Button
                                key={cat.value}
                                onClick={() => setSearchCategory(cat.value)}
                                variant={searchCategory === cat.value ? "outline" : "secondary"}
                                size="sm"
                            >
                                {cat.emoji} {cat.label}
                            </Button>
                        ))}
                    </div>

                    {/* Row 3: Visibility + Highlight filters */}
                    <div className="flex items-center gap-4 flex-wrap">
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

                        <div className="w-px h-4 bg-slate-700" />

                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 w-16 shrink-0">Highlight</span>
                            {[
                                { value: "all", label: "All" },
                                { value: "highlighted", label: "Highlighted", icon: <Star size={12} fill="currentColor" /> },
                                { value: "unhighlighted", label: "Unhighlighted", icon: <Star size={12} /> },
                            ].map((opt) => (
                                <Button
                                    key={opt.value}
                                    onClick={() => setHighlightedFilter(opt.value)}
                                    variant={highlightedFilter === opt.value ? "outline" : "secondary"}
                                    size="sm"
                                    leftIcon={opt.icon}
                                >
                                    {opt.label}
                                </Button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ── Save order bar ── */}
                <SaveBar
                    visible={sortForm.isDirty}
                    position="bottom-center"
                    message="You've reordered the skills"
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
                    <Badge variant="gradient-ocean">Total: {skills?.length}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {skills?.filter((s) => s.isVisible)?.length}</Badge>
                    <Badge variant="gradient-fire">Hidden: {skills?.filter((s) => !s.isVisible)?.length}</Badge>
                    <Badge variant="gradient-gold">Highlighted: {skills?.filter((s) => s.isHighlighted)?.length}</Badge>
                    <Badge variant="gradient">Filtered: {filteredSkills?.length}</Badge>
                </BadgeGroup>

                <br />
                <br />

                {/* ── Skills list ── */}
                <RenderSkills
                    skills={filteredSkills}
                    onEdit={setEditingSkill}
                    onDelete={setDeletingSkill}
                    onToggleVisible={handleToggleVisible}
                    onToggleHighlighted={handleToggleHighlighted}
                    onSortEnd={handleSortEnd}
                    dragDisabled={isFiltered || isReordering}
                />
            </div>

            {/* ── CREATE MODAL ── */}
            <Modal
                open={createOpen}
                title="Add New Skill"
                subtitle="Add a skill with category, proficiency, and visibility"
                titleIcon={<Star />}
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
                {renderSkillFields(createForm)}
            </Modal>

            {/* ── EDIT MODAL ── */}
            <Modal
                open={!!editingSkill}
                title="Edit Skill"
                subtitle="Update this skill's details, category, or visibility"
                titleIcon={<Star />}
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
                {renderSkillFields(updateForm)}
            </Modal>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingSkill}
                title="Delete this Skill?"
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
                <Text color="#c3c2ed">You are about to permanently delete this skill. This action can't be undone.</Text>
                {deletingSkill && (
                    <div className="mt-3">
                        <Card
                            title={
                                <Heading color="Darkgray" left={"Skill"} iconShape="pill" iconAsChip iconSize={25} level={3} size="lg" weight="semibold" letterSpacing={0.5} capitalize>
                                    {deletingSkill.name}
                                </Heading>
                            }
                            footer={
                                <BadgeGroup gap={4}>
                                    <Badge variant="gradient-rainbow">{deletingSkill.category}</Badge>
                                    <Badge variant="gradient-gold">{deletingSkill.proficiency}%</Badge>
                                    <Badge variant={deletingSkill.isVisible ? "gradient-gold" : "gradient"}>
                                        {deletingSkill.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                </BadgeGroup>
                            }
                        >
                            {deletingSkill.description && <Text>{deletingSkill.description}</Text>}
                        </Card>
                    </div>
                )}
            </Modal>
        </div>
    );
}

/* ─────────────────────────────────────────────
 * RenderSkills — Draggable + AccordionItem (FAQ style)
 * ───────────────────────────────────────────── */
function RenderSkills({ skills, onEdit, onDelete, onToggleVisible, onToggleHighlighted, onSortEnd, dragDisabled }) {
    if (!skills?.length) {
        return <div className="text-center py-10 text-gray-500">No skills found.</div>;
    }

    return (
        <Draggable
            id="main-skills"
            items={skills}
            dragTrigger="handle"
            disabled={dragDisabled}
            onSortEnd={onSortEnd}
        >
            <Draggable.List>
                {(skill, index) => {
                    const serial = index < 10 ? `0${index + 1}` : `${index + 1}`;

                    return (
                        <Draggable.Item
                            key={skill.id}
                            index={index}
                            id={skill.id}
                            style={{ borderRadius: "15px", marginBottom: "8px" }}
                        >
                            <AccordionItem
                                id={`skill-item-${skill.id}`}
                                groupKey="skills"
                                triggerArea="header"
                                left={
                                    <div className="flex gap-4">
                                        <Draggable.Handle title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}>
                                            <GripVertical size={16} />
                                        </Draggable.Handle>
                                        <Badge variant="gradient-rainbow">
                                            {CATEGORIES.find(c => c.value === skill.category)?.emoji} {skill.category}
                                        </Badge>
                                    </div>
                                }
                                title={skill.name}
                                titleRight={
                                    <div className="flex items-center gap-3">
                                        {/* Proficiency bar — header এ দেখাবে */}
                                        <div className="flex items-center gap-2 w-36">
                                            <div className="h-1.5 flex-1 bg-slate-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400"
                                                    style={{ width: `${skill.proficiency}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-amber-400 font-medium w-8 text-right">
                                                {skill.proficiency}%
                                            </span>
                                        </div>
                                        <Badge variant={skill.isVisible ? "gradient-gold" : "gradient"}>
                                            {skill.isVisible ? "Visible" : "Hidden"}
                                        </Badge>
                                    </div>
                                }
                                serial={serial}
                                actions={
                                    <ButtonGroup>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={skill.isHighlighted
                                                ? <Star fill="currentColor" />
                                                : <Star />
                                            }
                                            title={skill.isHighlighted ? "Remove highlight" : "Highlight skill"}
                                            style={skill.isHighlighted ? { color: "#f59e0b" } : {}}
                                            onClick={() => onToggleHighlighted(skill)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={skill.isVisible ? <Eye /> : <EyeOff />}
                                            onClick={() => onToggleVisible(skill)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Edit />}
                                            onClick={() => onEdit(skill)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Trash />}
                                            onClick={() => onDelete(skill)}
                                        />
                                    </ButtonGroup>
                                }
                                contentColor="grey"
                                showActionsWhenClosed={true}
                                footerLeft={[
                                    { text: `Proficiency: ${skill.proficiency}%` },
                                    { sep: true },
                                    { text: `Status: ${skill.isVisible ? "Visible" : "Hidden"}` },
                                    ...(skill.yearsOfExperience != null ? [{ sep: true }, { text: `${skill.yearsOfExperience} yrs` }] : []),
                                    ...(skill.isHighlighted ? [{ sep: true }, { text: "⭐ Highlighted" }] : []),
                                    ...(skill.officialUrl ? [{ sep: true }, { text: <a href={skill.officialUrl} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline" onClick={e => e.stopPropagation()}>Official Site</a> }] : []),
                                ]}
                            >
                                <div className="flex flex-col gap-3">
                                    {isEmoji(skill.iconName) && (
                                        <div className="flex items-center gap-2">
                                            <span className="text-3xl">{skill.iconName}</span>
                                            <span className="text-xs text-slate-500">Skill icon</span>
                                        </div>
                                    )}
                                    {skill.description
                                        ? <p className="text-sm text-slate-300">{skill.description}</p>
                                        : <span className="text-slate-500 italic text-sm">No description provided.</span>
                                    }
                                </div>
                            </AccordionItem>
                        </Draggable.Item>
                    );
                }}
            </Draggable.List>
        </Draggable>
    );
}