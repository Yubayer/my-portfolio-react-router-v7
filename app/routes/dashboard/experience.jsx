import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { AccordionItem, Breadcrumbs, Button, ButtonGroup, Card, PageHeader } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { CheckboxField, SearchField, SelectField, TagsField, TextField, TextArea, UrlField, FieldsetField } from "@/appComponents/formFields/formFields";
import { useToast } from "@/appComponents/toaster/useToast";
import prisma from "@/db.server";
import { AlertTriangle, Briefcase, Calendar, Edit, Eye, EyeOff, GripVertical, Link, MapPin, Plus, Save, Trash, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { str, bool, useFormState } from "@/hooks/useFormStateV2";
import { Heading, Text } from "@/appComponents/components/Typography";
import Draggable from "@/appComponents/components/Dragable";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import SaveBar from "@/appComponents/savebar/SaveBar";

/* ─────────────────────────────────────────────
 * Constants
 * ───────────────────────────────────────────── */
const EMPLOYMENT_TYPES = [
    { value: "full-time", label: "Full-time", emoji: "💼" },
    { value: "part-time", label: "Part-time", emoji: "🕐" },
    { value: "freelance", label: "Freelance", emoji: "🧑‍💻" },
    { value: "contract", label: "Contract", emoji: "📝" },
    { value: "internship", label: "Internship", emoji: "🎓" },
];

const INTENT = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    TOGGLE_VISIBLE: "toggle_visible",
    UPDATE_ORDER: "update_order",
};

const SORT_STEP = 1000;

/* ─────────────────────────────────────────────
 * Form helpers
 * ───────────────────────────────────────────── */
const emptyExperience = {
    company: "",
    role: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
    companyUrl: "",
    companyLogoUrl: "",
    iconName: "",
    employmentType: "",
    isVisible: true,
};

function toTagsArray(val) {
    if (Array.isArray(val)) return val;
    return [];
}

function buildFormState(data) {
    return {
        company: str(data?.company ?? ""),
        role: str(data?.role ?? ""),
        location: str(data?.location ?? ""),
        startDate: str(data?.startDate ?? ""),
        endDate: str(data?.endDate ?? ""),
        isCurrent: bool(data?.isCurrent ?? false),
        description: str(data?.description ?? ""),
        companyUrl: str(data?.companyUrl ?? ""),
        companyLogoUrl: str(data?.companyLogoUrl ?? ""),
        iconName: str(data?.iconName ?? ""),
        employmentType: str(data?.employmentType ?? ""),
        isVisible: bool(data?.isVisible ?? true),
    };
}

function buildSortFormState(data) {
    return { experiences: data?.experiences ?? [] };
}

function validateExperience(form) {
    const errors = {};
    if (!form.company?.trim()) errors.company = "Company name is required";
    if (!form.role?.trim()) errors.role = "Role / position is required";
    if (!form.startDate?.trim()) errors.startDate = "Start date is required";
    return errors;
}

function parseExperienceFromForm(formData) {
    const parseTags = (key) => {
        try { return JSON.parse(formData.get(key) ?? "[]"); } catch { return []; }
    };
    return {
        company: formData.get("company")?.toString().trim() ?? "",
        role: formData.get("role")?.toString().trim() ?? "",
        location: formData.get("location")?.toString().trim() ?? "",
        startDate: formData.get("startDate")?.toString().trim() ?? "",
        endDate: formData.get("endDate")?.toString().trim() || null,
        isCurrent: formData.get("isCurrent") === "true",
        description: formData.get("description")?.toString().trim() ?? "",
        tags: parseTags("tags"),
        achievements: parseTags("achievements"),
        companyUrl: formData.get("companyUrl")?.toString().trim() ?? "",
        companyLogoUrl: formData.get("companyLogoUrl")?.toString().trim() ?? "",
        iconName: formData.get("iconName")?.toString().trim() ?? "",
        employmentType: formData.get("employmentType")?.toString().trim() || null,
        isVisible: formData.get("isVisible") === "true",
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
    const experiences = await prisma.experience.findMany({ orderBy: { sortOrder: "asc" } });
    return { experiences };
};

export const action = async ({ request }) => {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const data = parseExperienceFromForm(formData);
                if (!data.company) return { intent, error: "Company name is required." };
                if (!data.role) return { intent, error: "Role is required." };
                const last = await prisma.experience.findFirst({
                    orderBy: { sortOrder: "desc" },
                    select: { sortOrder: true },
                });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const experience = await prisma.experience.create({ data: { ...data, sortOrder: nextOrder } });
                return { intent, experience };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing experience id." };
                const data = parseExperienceFromForm(formData);
                if (!data.company) return { intent, error: "Company name is required." };
                if (!data.role) return { intent, error: "Role is required." };
                const experience = await prisma.experience.update({ where: { id }, data });
                return { intent, experience };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing experience id." };
                await prisma.experience.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing experience id." };
                const experience = await prisma.experience.update({ where: { id }, data: { isVisible } });
                return { intent, experience };
            }

            case INTENT.UPDATE_ORDER: {
                const sortedIds = JSON.parse(formData.get("sortedIds") ?? "[]");
                if (!Array.isArray(sortedIds) || sortedIds.length === 0) {
                    return { intent, error: "No order to update." };
                }
                await prisma.$transaction(
                    sortedIds.map((id, index) =>
                        prisma.experience.update({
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
        console.error(`Experience ${intent} failed:`, error);
        return { intent, error: `Failed to ${intent} experience. Please try again.` };
    }
};

/* ─────────────────────────────────────────────
 * AchievementsField — one TextField per achievement row
 * ───────────────────────────────────────────── */
function AchievementsField({ value = [], setValue, label = "Achievements" }) {
    const add = () => setValue([...value, ""]);
    const update = (i, v) => setValue(value.map((item, idx) => idx === i ? v : item));
    const remove = (i) => setValue(value.filter((_, idx) => idx !== i));

    return (
        <FieldsetField
            legend={label}
            className="mb-3"
        >
            <div className="flex flex-col gap-1">
                {value.map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <div className="flex-1">
                            <TextField
                                placeholder="e.g. Increased performance by 45%"
                                value={item}
                                setValue={(v) => update(i, v)}
                            />
                        </div>
                        <Button
                            variant="ghost"
                            size="lg"
                            leftIcon={<Trash size={20} />}
                            onClick={() => remove(i)}
                            type="button"
                            style={{ color: "var(--color-error, #f87171)", marginTop: "4px" }}
                        />
                    </div>
                ))}

                <Button
                    variant="outline"
                    leftIcon={<Plus size={15} />}
                    onClick={add}
                    size="lg"
                >
                    Add Achievement
                </Button>
            </div>
        </FieldsetField>
    );
}
/* ─────────────────────────────────────────────
 * Page component
 * ───────────────────────────────────────────── */
export default function ExperiencePage() {
    const { experiences } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [filteredExperiences, setFilteredExperiences] = useState(experiences);
    const [queryStr, setQueryStr] = useState("");
    const [typeFilter, setTypeFilter] = useState("all");
    const [visibilityFilter, setVisibilityFilter] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);
    const [editingExp, setEditingExp] = useState(null);
    const [deletingExp, setDeletingExp] = useState(null);

    // Tags & achievements are arrays — managed outside useFormState
    const [createTags, setCreateTags] = useState([]);
    const [createAchiev, setCreateAchiev] = useState([]);
    const [editTags, setEditTags] = useState([]);
    const [editAchiev, setEditAchiev] = useState([]);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    /* ── Sort form ── */
    const sortForm = useFormState({ experiences }, buildSortFormState, {
        onSubmit: async (values) => {
            orderFetcher.submit(
                toFormData({
                    intent: INTENT.UPDATE_ORDER,
                    sortedIds: JSON.stringify(values.experiences.map((e) => e.id)),
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => { sortForm.syncSaved({ experiences }); }, [experiences]);

    const handleSortEnd = ({ sortedList }) => sortForm.setList("experiences", sortedList);

    /* ── Create form ── */
    const createForm = useFormState(emptyExperience, buildFormState, {
        validateOnChange: true,
        validate: validateExperience,
        onSubmit: async (values) => {
            createFetcher.submit(
                toFormData({
                    ...values,
                    tags: JSON.stringify(createTags),
                    achievements: JSON.stringify(createAchiev),
                    intent: INTENT.CREATE,
                }),
                { method: "post" }
            );
        },
    });

    /* ── Update form ── */
    const updateForm = useFormState(emptyExperience, buildFormState, {
        validateOnChange: true,
        validate: validateExperience,
        onSubmit: async (values) => {
            if (!editingExp?.id) return;
            updateFetcher.submit(
                toFormData({
                    ...values,
                    tags: JSON.stringify(editTags),
                    achievements: JSON.stringify(editAchiev),
                    intent: INTENT.UPDATE,
                    id: editingExp.id,
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => {
        if (editingExp) {
            updateForm.syncSaved(editingExp);
            setEditTags(toTagsArray(editingExp.tags));
            setEditAchiev(toTagsArray(editingExp.achievements));
        }
    }, [editingExp?.id]);

    // dirty check for tags/achievements arrays (outside useFormState)
    const isEditArrayDirty = (() => {
        if (!editingExp) return false;
        const origTags = toTagsArray(editingExp.tags);
        const origAchiev = toTagsArray(editingExp.achievements);
        return JSON.stringify(editTags) !== JSON.stringify(origTags) ||
            JSON.stringify(editAchiev) !== JSON.stringify(origAchiev);
    })();
    const isEditDirty = updateForm.isDirty || isEditArrayDirty;

    /* ── Fetcher response handlers ── */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            createForm.reset();
            setCreateTags([]);
            setCreateAchiev([]);
            toast.show({ title: "Success", message: "Experience created successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingExp(null);
            toast.show({ title: "Success", message: "Experience updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingExp(null);
            toast.show({ title: "Deleted", message: "Experience deleted successfully.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Experience is now ${data.experience.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => toast.show({ title: "Saved", message: "Experience order updated.", variant: "success" }),
        onError: handleError,
    });

    /* ── Filter ── */
    useEffect(() => {
        const orderedIds = sortForm.form.experiences.map((e) => e.id);
        const expById = new Map(experiences.map((e) => [e.id, e]));
        let ordered = orderedIds.map((id) => expById.get(id)).filter(Boolean);

        if (typeFilter !== "all") {
            ordered = ordered.filter((e) => e?.employmentType === typeFilter);
        }
        if (visibilityFilter === "visible") ordered = ordered.filter((e) => e.isVisible);
        if (visibilityFilter === "hidden") ordered = ordered.filter((e) => !e.isVisible);

        const q = queryStr?.toLowerCase().trim();
        if (q) {
            ordered = ordered.filter(
                (e) =>
                    e?.company?.toLowerCase().includes(q) ||
                    e?.role?.toLowerCase().includes(q) ||
                    e?.location?.toLowerCase().includes(q) ||
                    e?.description?.toLowerCase().includes(q) ||
                    (Array.isArray(e?.tags) && e.tags.some((t) => t.toLowerCase().includes(q)))
            );
        }

        setFilteredExperiences(ordered);
    }, [typeFilter, visibilityFilter, queryStr, experiences, sortForm.form.experiences]);

    /* ── Handlers ── */
    const openCreateModal = () => { createForm.reset(); setCreateTags([]); setCreateAchiev([]); setCreateOpen(true); };
    const closeCreateModal = () => { if (isCreating) return; setCreateOpen(false); createForm.reset(); setCreateTags([]); setCreateAchiev([]); };
    const closeEditModal = () => { if (isUpdating) return; setEditingExp(null); };

    const confirmDelete = () => {
        if (!deletingExp?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingExp.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingExp(null); };

    const handleToggleVisible = (exp) => {
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: exp.id, isVisible: !exp.isVisible }),
            { method: "post" }
        );
    };

    const isFiltered = typeFilter !== "all" || visibilityFilter !== "all" || queryStr.trim() !== "";

    /* ── Modal fields — takes form + tags/achievements state ── */
    const renderExpFields = (form, tags, setTags, achiev, setAchiev) => (
        <>
            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="Company"
                    placeholder="e.g. Acme Corp"
                    value={form.form?.company}
                    setValue={(v) => form.set("company", v)}
                    onBlur={() => form.touch("company")}
                    error={form.errorFor("company")}
                    showError={!!form.errorFor("company")}
                />
                <TextField
                    label="Role / Position"
                    placeholder="e.g. Senior Developer"
                    value={form.form?.role}
                    setValue={(v) => form.set("role", v)}
                    onBlur={() => form.touch("role")}
                    error={form.errorFor("role")}
                    showError={!!form.errorFor("role")}
                />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="Location"
                    placeholder="Remote / City, Country"
                    value={form.form?.location}
                    setValue={(v) => form.set("location", v)}
                />
                <SelectField
                    label="Employment Type"
                    value={form.form?.employmentType}
                    setValue={(v) => form.set("employmentType", v)}
                    options={EMPLOYMENT_TYPES}
                    placeholder="Select type"
                />
            </div>

            <FieldsetField
                legend="Working"
            >
                <CheckboxField
                    label="Currently working here"
                    value={form.form?.isCurrent}
                    setValue={(v) => form.set("isCurrent", v)}
                />
                <div className="grid grid-cols-2 gap-4">
                    <TextField
                        label="Start Date"
                        placeholder="2022-01"
                        value={form.form?.startDate}
                        setValue={(v) => form.set("startDate", v)}
                        onBlur={() => form.touch("startDate")}
                        error={form.errorFor("startDate")}
                        showError={!!form.errorFor("startDate")}
                        hint="Format: YYYY-MM"
                    />
                    <TextField
                        label="End Date"
                        placeholder={form.form?.isCurrent ? "Present" : "2024-03"}
                        value={form.form?.endDate}
                        setValue={(v) => form.set("endDate", v)}
                        disabled={!!form.form?.isCurrent}
                        hint="Leave empty if current"
                    />
                </div>
            </FieldsetField>

            <UrlField
                label="Company URL"
                placeholder="https://company.com"
                value={form.form?.companyUrl}
                setValue={(v) => form.set("companyUrl", v)}
                hint="Optional"
            />

            <TextArea
                label="Description"
                placeholder="Describe your role and responsibilities..."
                rows={3}
                value={form.form?.description}
                setValue={(v) => form.set("description", v)}
            />

            <TagsField
                label="Tags / Tech Stack"
                placeholder="Add technology..."
                value={tags}
                setValue={setTags}
                hint="Press Enter or comma to add"
            />

            <AchievementsField
                label="Achievements"
                value={achiev}
                setValue={setAchiev}
            />

            <CheckboxField
                label="Visible on portfolio"
                value={form.form?.isVisible}
                setValue={(v) => form.set("isVisible", v)}
            />
        </>
    );

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Experience"
                    subtitle="Manage your work history and career timeline"
                    badges={<Badge>Experience</Badge>}
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Experience" },
                            ]}
                        />
                    }
                    actions={
                        <Button onClick={openCreateModal} size="md" leftIcon={<Plus />}>
                            Add Experience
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

                    {/* Row 2: Employment Type filters */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Type</span>
                        <Button
                            onClick={() => setTypeFilter("all")}
                            variant={typeFilter === "all" ? "outline" : "secondary"}
                            size="sm"
                        >
                            ALL
                        </Button>
                        {EMPLOYMENT_TYPES.map((t) => (
                            <Button
                                key={t.value}
                                onClick={() => setTypeFilter(t.value)}
                                variant={typeFilter === t.value ? "outline" : "secondary"}
                                size="sm"
                            >
                                {t.emoji} {t.label}
                            </Button>
                        ))}
                    </div>

                    {/* Row 3: Visibility filter */}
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
                </div>

                {/* ── Save order bar ── */}
                <SaveBar
                    visible={sortForm.isDirty}
                    position="bottom-center"
                    message="You've reordered the experiences"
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
                    <Badge variant="gradient-ocean">Total: {experiences?.length}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {experiences?.filter((e) => e.isVisible)?.length}</Badge>
                    <Badge variant="gradient-fire">Hidden: {experiences?.filter((e) => !e.isVisible)?.length}</Badge>
                    <Badge variant="gradient-gold">Current: {experiences?.filter((e) => e.isCurrent)?.length}</Badge>
                    <Badge variant="gradient">Filtered: {filteredExperiences?.length}</Badge>
                </BadgeGroup>

                <br />
                <br />

                {/* ── Experience list ── */}
                <RenderExperiences
                    experiences={filteredExperiences}
                    onEdit={setEditingExp}
                    onDelete={setDeletingExp}
                    onToggleVisible={handleToggleVisible}
                    onSortEnd={handleSortEnd}
                    dragDisabled={isFiltered || isReordering}
                />
            </div>

            {/* ── CREATE MODAL ── */}
            <Modal
                open={createOpen}
                title="Add New Experience"
                subtitle="Add a work experience with company, role, and timeline"
                titleIcon={<Briefcase />}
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
                {renderExpFields(createForm, createTags, setCreateTags, createAchiev, setCreateAchiev)}
            </Modal>

            {/* ── EDIT MODAL ── */}
            <Modal
                size="lg"
                open={!!editingExp}
                title="Edit Experience"
                subtitle="Update this experience's details, role, or visibility"
                titleIcon={<Briefcase />}
                onDismiss={closeEditModal}
                closeOnOverlay={false}
                dismissable={!isUpdating}
                footerRight={
                    <>
                        <Button
                            disabled={!isEditDirty || isUpdating}
                            variant="secondary"
                            onClick={() => { updateForm.reset(); setEditTags(toTagsArray(editingExp?.tags)); setEditAchiev(toTagsArray(editingExp?.achievements)); }}
                        >
                            Discard
                        </Button>
                        <Button
                            disabled={!isEditDirty || !updateForm.isValid || isUpdating}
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
                {renderExpFields(updateForm, editTags, setEditTags, editAchiev, setEditAchiev)}
            </Modal>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingExp}
                title="Delete this Experience?"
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
                <Text color="#c3c2ed">You are about to permanently delete this experience. This action can't be undone.</Text>
                {deletingExp && (
                    <div className="mt-3">
                        <Card
                            title={
                                <Heading color="Darkgray" left={"Experience"} iconShape="pill" iconAsChip iconSize={25} level={3} size="lg" weight="semibold" letterSpacing={0.5} capitalize>
                                    {deletingExp.role} @ {deletingExp.company}
                                </Heading>
                            }
                            footer={
                                <BadgeGroup gap={4}>
                                    <Badge variant="gradient-rainbow">{deletingExp.company}</Badge>
                                    {deletingExp.employmentType && (
                                        <Badge variant="gradient-gold">{deletingExp.employmentType}</Badge>
                                    )}
                                    <Badge variant={deletingExp.isVisible ? "gradient-gold" : "gradient"}>
                                        {deletingExp.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                </BadgeGroup>
                            }
                        >
                            {deletingExp.description && <Text>{deletingExp.description}</Text>}
                        </Card>
                    </div>
                )}
            </Modal>
        </div>
    );
}

/* ─────────────────────────────────────────────
 * RenderExperiences — Draggable + AccordionItem
 * ───────────────────────────────────────────── */
function RenderExperiences({ experiences, onEdit, onDelete, onToggleVisible, onSortEnd, dragDisabled }) {
    if (!experiences?.length) {
        return <div className="text-center py-10 text-gray-500">No experiences found.</div>;
    }

    return (
        <Draggable
            id="main-experiences"
            items={experiences}
            dragTrigger="handle"
            disabled={dragDisabled}
            onSortEnd={onSortEnd}
        >
            <Draggable.List>
                {(exp, index) => {
                    const serial = index < 10 ? `0${index + 1}` : `${index + 1}`;
                    const empType = EMPLOYMENT_TYPES.find((t) => t.value === exp.employmentType);
                    const dateRange = `${exp.startDate} — ${exp.isCurrent ? "Present" : (exp.endDate ?? "?")}`;
                    const tags = Array.isArray(exp.tags) ? exp.tags : [];
                    const achieve = Array.isArray(exp.achievements) ? exp.achievements : [];

                    return (
                        <Draggable.Item
                            key={exp.id}
                            index={index}
                            id={exp.id}
                            style={{ borderRadius: "15px", marginBottom: "8px" }}
                        >
                            <AccordionItem
                                id={`exp-item-${exp.id}`}
                                groupKey="experiences"
                                triggerArea="header"
                                left={
                                    <div className="flex gap-4">
                                        <Draggable.Handle title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}>
                                            <GripVertical size={16} />
                                        </Draggable.Handle>
                                        {empType ? (
                                            <Badge variant="gradient-rainbow">
                                                {empType.emoji} {empType.label}
                                            </Badge>
                                        ) : (
                                            <Badge variant="gradient-rainbow">
                                                <Briefcase size={12} /> Experience
                                            </Badge>
                                        )}
                                        {exp.isCurrent && (
                                            <Badge variant="gradient-gold">Current</Badge>
                                        )}
                                    </div>
                                }
                                title={exp.role}
                                titleRight={
                                    <Badge variant={exp.isVisible ? "gradient-gold" : "gradient"}>
                                        {exp.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                }
                                serial={serial}
                                actions={
                                    <ButtonGroup>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={exp.isVisible ? <Eye /> : <EyeOff />}
                                            onClick={() => onToggleVisible(exp)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Edit />}
                                            onClick={() => onEdit(exp)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Trash />}
                                            onClick={() => onDelete(exp)}
                                        />
                                    </ButtonGroup>
                                }
                                contentColor="grey"
                                showActionsWhenClosed={true}
                                footerLeft={[
                                    { text: <span className="font-medium text-amber-400">{exp.company}</span> },
                                    { sep: true },
                                    { text: <span className="flex items-center gap-1"><Calendar size={11} />{dateRange}</span> },
                                    { sep: true },
                                    ...(exp.location ? [{ text: <span className="flex items-center gap-1"><MapPin size={11} />{exp.location}</span> }, { sep: true }] : []),
                                    { text: `Status: ${exp.isVisible ? "Visible" : "Hidden"}` },
                                    ...(exp.companyUrl ? [{ sep: true }, { text: <a href={exp.companyUrl} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline flex items-center gap-1" onClick={e => e.stopPropagation()}><Link size={11} /> Company Site</a> }] : []),
                                ]}
                            >
                                <div className="flex flex-col gap-3">
                                    {/* Description */}
                                    {exp.description
                                        ? <p className="text-sm text-slate-300">{exp.description}</p>
                                        : <span className="text-slate-500 italic text-sm">No description provided.</span>
                                    }

                                    {/* Achievements */}
                                    {achieve.length > 0 && (
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1.5">Achievements</p>
                                            <ul className="space-y-1">
                                                {achieve.map((a, i) => (
                                                    <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                                        <span className="text-amber-400 mt-0.5">▸</span> {a}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Tags */}
                                    {tags.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {tags.map((tag) => (
                                                <Badge key={tag} variant="gradient">{tag}</Badge>
                                            ))}
                                        </div>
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