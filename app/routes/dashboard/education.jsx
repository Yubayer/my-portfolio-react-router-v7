import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { AccordionItem, Breadcrumbs, Button, ButtonGroup, Card, PageHeader } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { CheckboxField, SearchField, TextField, TextArea, UrlField, FieldsetField } from "@/appComponents/formFields/formFields";
import { useToast } from "@/appComponents/toaster/useToast";
import prisma from "@/db.server";
import { AlertTriangle, GraduationCap, Calendar, Edit, Eye, EyeOff, GripVertical, Award, Plus, Save, Trash, X, ExternalLink, Star, Activity } from "lucide-react";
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
const emptyEducation = {
    institution: "",
    degree: "",
    field: "",
    startYear: "",
    endYear: "",
    grade: "",
    description: "",
    logoUrl: "",
    institutionUrl: "",
    isVisible: true,
};

function toArrayVal(val) {
    if (Array.isArray(val)) return val;
    return [];
}

function buildFormState(data) {
    return {
        institution: str(data?.institution ?? ""),
        degree: str(data?.degree ?? ""),
        field: str(data?.field ?? ""),
        startYear: str(data?.startYear ?? ""),
        endYear: str(data?.endYear ?? ""),
        grade: str(data?.grade ?? ""),
        description: str(data?.description ?? ""),
        logoUrl: str(data?.logoUrl ?? ""),
        institutionUrl: str(data?.institutionUrl ?? ""),
        isVisible: bool(data?.isVisible ?? true),
    };
}

function buildSortFormState(data) {
    return { educations: data?.educations ?? [] };
}

function validateEducation(form) {
    const errors = {};
    if (!form.institution?.trim()) errors.institution = "Institution name is required";
    if (!form.degree?.trim()) errors.degree = "Degree is required";
    if (!form.startYear?.trim()) errors.startYear = "Start year is required";
    return errors;
}

function parseEducationFromForm(formData) {
    const parseTags = (key) => {
        try { return JSON.parse(formData.get(key) ?? "[]"); } catch { return []; }
    };
    return {
        institution: formData.get("institution")?.toString().trim() ?? "",
        degree: formData.get("degree")?.toString().trim() ?? "",
        field: formData.get("field")?.toString().trim() ?? "",
        startYear: formData.get("startYear")?.toString().trim() ?? "",
        endYear: formData.get("endYear")?.toString().trim() || null,
        grade: formData.get("grade")?.toString().trim() || null,
        description: formData.get("description")?.toString().trim() ?? "",
        logoUrl: formData.get("logoUrl")?.toString().trim() || null,
        institutionUrl: formData.get("institutionUrl")?.toString().trim() || null,
        activities: parseTags("activities"),
        achievements: parseTags("achievements"),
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
    const educations = await prisma.education.findMany({ orderBy: { sortOrder: "asc" } });
    return { educations };
};

export const action = async ({ request }) => {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const data = parseEducationFromForm(formData);
                if (!data.institution) return { intent, error: "Institution name is required." };
                if (!data.degree) return { intent, error: "Degree is required." };
                const last = await prisma.education.findFirst({
                    orderBy: { sortOrder: "desc" },
                    select: { sortOrder: true },
                });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const education = await prisma.education.create({ data: { ...data, sortOrder: nextOrder } });
                return { intent, education };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing education id." };
                const data = parseEducationFromForm(formData);
                if (!data.institution) return { intent, error: "Institution name is required." };
                if (!data.degree) return { intent, error: "Degree is required." };
                const education = await prisma.education.update({ where: { id }, data });
                return { intent, education };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing education id." };
                await prisma.education.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing education id." };
                const education = await prisma.education.update({ where: { id }, data: { isVisible } });
                return { intent, education };
            }

            case INTENT.UPDATE_ORDER: {
                const sortedIds = JSON.parse(formData.get("sortedIds") ?? "[]");
                if (!Array.isArray(sortedIds) || sortedIds.length === 0) {
                    return { intent, error: "No order to update." };
                }
                await prisma.$transaction(
                    sortedIds.map((id, index) =>
                        prisma.education.update({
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
        console.error(`Education ${intent} failed:`, error);
        return { intent, error: `Failed to ${intent} education. Please try again.` };
    }
};

/* ─────────────────────────────────────────────
 * ListField — one TextField per row (activities / achievements)
 * ───────────────────────────────────────────── */
function ListField({ value = [], setValue, label, placeholder }) {
    const add = () => setValue([...value, ""]);
    const update = (i, v) => setValue(value.map((item, idx) => idx === i ? v : item));
    const remove = (i) => setValue(value.filter((_, idx) => idx !== i));

    return (
        <FieldsetField legend={label} className="mb-3">
            <div className="flex flex-col gap-1">
                {value.map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <div className="flex-1">
                            <TextField
                                placeholder={placeholder}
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
                <Button variant="outline" leftIcon={<Plus size={15} />} onClick={add} size="lg">
                    Add {label}
                </Button>
            </div>
        </FieldsetField>
    );
}

/* ─────────────────────────────────────────────
 * Page component
 * ───────────────────────────────────────────── */
export default function EducationPage() {
    const { educations } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [filteredEducations, setFilteredEducations] = useState(educations);
    const [queryStr, setQueryStr] = useState("");
    const [visibilityFilter, setVisibilityFilter] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);
    const [editingEdu, setEditingEdu] = useState(null);
    const [deletingEdu, setDeletingEdu] = useState(null);

    // Arrays managed outside useFormState
    const [createActivities, setCreateActivities] = useState([]);
    const [createAchiev, setCreateAchiev] = useState([]);
    const [editActivities, setEditActivities] = useState([]);
    const [editAchiev, setEditAchiev] = useState([]);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    /* ── Sort form ── */
    const sortForm = useFormState({ educations }, buildSortFormState, {
        onSubmit: async (values) => {
            orderFetcher.submit(
                toFormData({
                    intent: INTENT.UPDATE_ORDER,
                    sortedIds: JSON.stringify(values.educations.map((e) => e.id)),
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => { sortForm.syncSaved({ educations }); }, [educations]);

    const handleSortEnd = ({ sortedList }) => sortForm.setList("educations", sortedList);

    /* ── Create form ── */
    const createForm = useFormState(emptyEducation, buildFormState, {
        validateOnChange: true,
        validate: validateEducation,
        onSubmit: async (values) => {
            createFetcher.submit(
                toFormData({
                    ...values,
                    activities: JSON.stringify(createActivities),
                    achievements: JSON.stringify(createAchiev),
                    intent: INTENT.CREATE,
                }),
                { method: "post" }
            );
        },
    });

    /* ── Update form ── */
    const updateForm = useFormState(emptyEducation, buildFormState, {
        validateOnChange: true,
        validate: validateEducation,
        onSubmit: async (values) => {
            if (!editingEdu?.id) return;
            updateFetcher.submit(
                toFormData({
                    ...values,
                    activities: JSON.stringify(editActivities),
                    achievements: JSON.stringify(editAchiev),
                    intent: INTENT.UPDATE,
                    id: editingEdu.id,
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => {
        if (editingEdu) {
            updateForm.syncSaved(editingEdu);
            setEditActivities(toArrayVal(editingEdu.activities));
            setEditAchiev(toArrayVal(editingEdu.achievements));
        }
    }, [editingEdu?.id]);

    const isEditArrayDirty = (() => {
        if (!editingEdu) return false;
        return (
            JSON.stringify(editActivities) !== JSON.stringify(toArrayVal(editingEdu.activities)) ||
            JSON.stringify(editAchiev) !== JSON.stringify(toArrayVal(editingEdu.achievements))
        );
    })();
    const isEditDirty = updateForm.isDirty || isEditArrayDirty;

    /* ── Fetcher response handlers ── */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            createForm.reset();
            setCreateActivities([]);
            setCreateAchiev([]);
            toast.show({ title: "Success", message: "Education created successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingEdu(null);
            toast.show({ title: "Success", message: "Education updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingEdu(null);
            toast.show({ title: "Deleted", message: "Education deleted successfully.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Education is now ${data.education.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => toast.show({ title: "Saved", message: "Education order updated.", variant: "success" }),
        onError: handleError,
    });

    /* ── Filter ── */
    useEffect(() => {
        const orderedIds = sortForm.form.educations.map((e) => e.id);
        const eduById = new Map(educations.map((e) => [e.id, e]));
        let ordered = orderedIds.map((id) => eduById.get(id)).filter(Boolean);

        if (visibilityFilter === "visible") ordered = ordered.filter((e) => e.isVisible);
        if (visibilityFilter === "hidden") ordered = ordered.filter((e) => !e.isVisible);

        const q = queryStr?.toLowerCase().trim();
        if (q) {
            ordered = ordered.filter(
                (e) =>
                    e?.institution?.toLowerCase().includes(q) ||
                    e?.degree?.toLowerCase().includes(q) ||
                    e?.field?.toLowerCase().includes(q) ||
                    e?.grade?.toLowerCase().includes(q) ||
                    e?.description?.toLowerCase().includes(q)
            );
        }

        setFilteredEducations(ordered);
    }, [visibilityFilter, queryStr, educations, sortForm.form.educations]);

    /* ── Handlers ── */
    const openCreateModal = () => { createForm.reset(); setCreateActivities([]); setCreateAchiev([]); setCreateOpen(true); };
    const closeCreateModal = () => { if (isCreating) return; setCreateOpen(false); createForm.reset(); setCreateActivities([]); setCreateAchiev([]); };
    const closeEditModal = () => { if (isUpdating) return; setEditingEdu(null); };

    const confirmDelete = () => {
        if (!deletingEdu?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingEdu.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingEdu(null); };

    const handleToggleVisible = (edu) => {
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: edu.id, isVisible: !edu.isVisible }),
            { method: "post" }
        );
    };

    const isFiltered = visibilityFilter !== "all" || queryStr.trim() !== "";

    /* ── Modal fields ── */
    const renderEduFields = (form, activities, setActivities, achiev, setAchiev) => (
        <>
            <TextField
                label="Institution"
                placeholder="e.g. BUET, Harvard University"
                value={form.form?.institution}
                setValue={(v) => form.set("institution", v)}
                onBlur={() => form.touch("institution")}
                error={form.errorFor("institution")}
                showError={!!form.errorFor("institution")}
            />

            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="Degree"
                    placeholder="B.Sc, HSC, MBA..."
                    value={form.form?.degree}
                    setValue={(v) => form.set("degree", v)}
                    onBlur={() => form.touch("degree")}
                    error={form.errorFor("degree")}
                    showError={!!form.errorFor("degree")}
                />
                <TextField
                    label="Field of Study"
                    placeholder="Computer Science & Engineering"
                    value={form.form?.field}
                    setValue={(v) => form.set("field", v)}
                />
            </div>

            <FieldsetField legend="Duration">
                <div className="grid grid-cols-2 gap-4">
                    <TextField
                        label="Start Year"
                        placeholder="2018"
                        value={form.form?.startYear}
                        setValue={(v) => form.set("startYear", v)}
                        onBlur={() => form.touch("startYear")}
                        error={form.errorFor("startYear")}
                        showError={!!form.errorFor("startYear")}
                        hint="Format: YYYY"
                    />
                    <TextField
                        label="End Year"
                        placeholder="2022"
                        value={form.form?.endYear}
                        setValue={(v) => form.set("endYear", v)}
                        hint="Leave empty if ongoing"
                    />
                </div>
            </FieldsetField>

            <TextField
                label="Grade / GPA"
                placeholder="3.72/4.00 or First Class"
                value={form.form?.grade}
                setValue={(v) => form.set("grade", v)}
                hint="Optional"
            />

            <UrlField
                label="Institution URL"
                placeholder="https://buet.ac.bd"
                value={form.form?.institutionUrl}
                setValue={(v) => form.set("institutionUrl", v)}
                hint="Optional"
            />

            <UrlField
                label="Logo URL"
                placeholder="https://..."
                value={form.form?.logoUrl}
                setValue={(v) => form.set("logoUrl", v)}
                hint="Optional"
            />

            <TextArea
                label="Description"
                placeholder="Thesis, major coursework, research focus..."
                rows={3}
                value={form.form?.description}
                setValue={(v) => form.set("description", v)}
            />

            <ListField
                label="Achievements"
                placeholder="e.g. Dean's List, Scholarship Award"
                value={achiev}
                setValue={setAchiev}
            />

            <ListField
                label="Activities"
                placeholder="e.g. Robotics Club, Student Council"
                value={activities}
                setValue={setActivities}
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
                    title="Education"
                    subtitle="Manage your academic background and qualifications"
                    badges={<Badge>Education</Badge>}
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Education" },
                            ]}
                        />
                    }
                    actions={
                        <Button onClick={openCreateModal} size="md" leftIcon={<Plus />}>
                            Add Education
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
                    message="You've reordered the educations"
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
                    <Badge variant="gradient-ocean">Total: {educations?.length}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {educations?.filter((e) => e.isVisible)?.length}</Badge>
                    <Badge variant="gradient-fire">Hidden: {educations?.filter((e) => !e.isVisible)?.length}</Badge>
                    <Badge variant="gradient">Filtered: {filteredEducations?.length}</Badge>
                </BadgeGroup>

                <br />
                <br />

                {/* ── Education list ── */}
                <RenderEducations
                    educations={filteredEducations}
                    onEdit={setEditingEdu}
                    onDelete={setDeletingEdu}
                    onToggleVisible={handleToggleVisible}
                    onSortEnd={handleSortEnd}
                    dragDisabled={isFiltered || isReordering}
                />
            </div>

            {/* ── CREATE MODAL ── */}
            <Modal
                open={createOpen}
                title="Add New Education"
                subtitle="Add an academic qualification with institution, degree, and timeline"
                titleIcon={<GraduationCap />}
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
                {renderEduFields(createForm, createActivities, setCreateActivities, createAchiev, setCreateAchiev)}
            </Modal>

            {/* ── EDIT MODAL ── */}
            <Modal
                size="lg"
                open={!!editingEdu}
                title="Edit Education"
                subtitle="Update this education's details or visibility"
                titleIcon={<GraduationCap />}
                onDismiss={closeEditModal}
                closeOnOverlay={false}
                dismissable={!isUpdating}
                footerRight={
                    <>
                        <Button
                            disabled={!isEditDirty || isUpdating}
                            variant="secondary"
                            onClick={() => {
                                updateForm.reset();
                                setEditActivities(toArrayVal(editingEdu?.activities));
                                setEditAchiev(toArrayVal(editingEdu?.achievements));
                            }}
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
                {renderEduFields(updateForm, editActivities, setEditActivities, editAchiev, setEditAchiev)}
            </Modal>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingEdu}
                title="Delete this Education?"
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
                <Text color="#c3c2ed">You are about to permanently delete this education entry. This action can't be undone.</Text>
                {deletingEdu && (
                    <div className="mt-3">
                        <Card
                            status="danger"
                            title={
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                    <span style={{
                                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                                        width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                                        background: "rgba(124,110,228,0.15)", color: "var(--color-primary, #7c6ee4)",
                                        border: "1px solid rgba(124,110,228,0.25)",
                                    }}>
                                        <GraduationCap size={13} />
                                    </span>
                                    {deletingEdu.degree}{deletingEdu.field ? ` · ${deletingEdu.field}` : ""}
                                </span>
                            }
                            subtitle={deletingEdu.institution}
                            footer={
                                <BadgeGroup gap={4}>
                                    <Badge variant="gradient-rainbow">{deletingEdu.institution}</Badge>
                                    <Badge variant="secondary" size="sm">
                                        {deletingEdu.startYear} – {deletingEdu.endYear ?? "Present"}
                                    </Badge>
                                    {deletingEdu.grade && (
                                        <Badge variant="gradient-gold">{deletingEdu.grade}</Badge>
                                    )}
                                    <Badge variant={deletingEdu.isVisible ? "solid-success" : "neutral"} size="sm" pill>
                                        {deletingEdu.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                </BadgeGroup>
                            }
                        >
                            {deletingEdu.description && <Text size="sm" color="var(--color-text-secondary, #cbd5e1)">{deletingEdu.description}</Text>}
                        </Card>
                    </div>
                )}
            </Modal>
        </div>
    );
}

/* ─────────────────────────────────────────────
 * EducationCard — beautiful single card for each entry
 * ───────────────────────────────────────────── */
function EducationCard({ edu, index, onEdit, onDelete, onToggleVisible, dragDisabled }) {
    const dateRange = `${edu.startYear} – ${edu.endYear ?? "Present"}`;
    const achievements = Array.isArray(edu.achievements) ? edu.achievements : [];
    const activities = Array.isArray(edu.activities) ? edu.activities : [];
    const hasDetails = edu.description || achievements.length > 0 || activities.length > 0;

    const LogoOrInitial = () => {
        if (edu.logoUrl) {
            return (
                <img
                    src={edu.logoUrl}
                    alt={edu.institution}
                    style={{
                        width: 44,
                        height: 44,
                        borderRadius: "10px",
                        objectFit: "contain",
                        background: "var(--color-surface-2, #1e1e2e)",
                        padding: "4px",
                        border: "1px solid var(--color-border, rgba(255,255,255,0.08))",
                        flexShrink: 0,
                    }}
                />
            );
        }
        const initials = edu.institution?.slice(0, 2).toUpperCase() ?? "ED";
        return (
            <div style={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "linear-gradient(135deg, var(--color-primary, #7c6ee4) 0%, var(--color-accent, #a78bfa) 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "15px",
                color: "#fff",
                letterSpacing: "0.5px",
                flexShrink: 0,
                boxShadow: "0 2px 8px rgba(124,110,228,0.35)",
            }}>
                {initials}
            </div>
        );
    };

    return (
        <Card
            hoverable
            status={edu.isVisible ? "success" : undefined}
            leftAction={
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <Draggable.Handle title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}>
                        <GripVertical size={15} style={{ opacity: 0.4, cursor: dragDisabled ? "not-allowed" : "grab" }} />
                    </Draggable.Handle>
                    <LogoOrInitial />
                </div>
            }
            title={
                <span style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontWeight: 600, fontSize: "15px", lineHeight: 1.3 }}>
                        {edu.degree}{edu.field ? ` · ${edu.field}` : ""}
                    </span>
                    <span style={{
                        fontSize: "12.5px",
                        fontWeight: 500,
                        color: "var(--color-amber, #fbbf24)",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                    }}>
                        {edu.institutionUrl
                            ? (
                                <a
                                    href={edu.institutionUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: "inherit", textDecoration: "none", display: "flex", alignItems: "center", gap: "4px" }}
                                    onClick={e => e.stopPropagation()}
                                >
                                    {edu.institution} <ExternalLink size={10} />
                                </a>
                            )
                            : edu.institution
                        }
                    </span>
                </span>
            }
            headerMeta={
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                    <span style={{
                        fontSize: "11.5px",
                        color: "var(--color-text-muted, #94a3b8)",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                    }}>
                        <Calendar size={11} /> {dateRange}
                    </span>
                    {edu.grade && (
                        <span style={{
                            fontSize: "11px",
                            color: "var(--color-emerald, #34d399)",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            fontWeight: 600,
                        }}>
                            <Award size={11} /> {edu.grade}
                        </span>
                    )}
                </div>
            }
            badge={edu.isVisible ? "Visible" : "Hidden"}
            badgeVariant={edu.isVisible ? "gold" : "default"}
            actions={
                <ButtonGroup>
                    <Button
                        variant="ghost"
                        size="sm"
                        title={edu.isVisible ? "Hide from portfolio" : "Show on portfolio"}
                        leftIcon={edu.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                        onClick={() => onToggleVisible(edu)}
                    />
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Edit"
                        leftIcon={<Edit size={14} />}
                        onClick={() => onEdit(edu)}
                    />
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Delete"
                        leftIcon={<Trash size={14} />}
                        onClick={() => onDelete(edu)}
                        style={{ color: "var(--color-error, #f87171)" }}
                    />
                </ButtonGroup>
            }
        >
            {hasDetails && (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {edu.description && (
                        <p style={{
                            fontSize: "13px",
                            color: "var(--color-text-secondary, #cbd5e1)",
                            lineHeight: 1.6,
                            margin: 0,
                        }}>
                            {edu.description}
                        </p>
                    )}

                    {achievements.length > 0 && (
                        <div>
                            <p style={{
                                fontSize: "10.5px",
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                color: "var(--color-text-muted, #64748b)",
                                fontWeight: 600,
                                marginBottom: "6px",
                                display: "flex",
                                alignItems: "center",
                                gap: "5px",
                            }}>
                                <Star size={10} /> Achievements
                            </p>
                            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
                                {achievements.map((a, i) => (
                                    <li key={i} style={{
                                        fontSize: "12.5px",
                                        color: "var(--color-text-secondary, #cbd5e1)",
                                        display: "flex",
                                        alignItems: "flex-start",
                                        gap: "8px",
                                    }}>
                                        <span style={{ color: "var(--color-amber, #fbbf24)", marginTop: "2px", fontSize: "10px" }}>▸</span>
                                        {a}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {activities.length > 0 && (
                        <div>
                            <p style={{
                                fontSize: "10.5px",
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                color: "var(--color-text-muted, #64748b)",
                                fontWeight: 600,
                                marginBottom: "6px",
                                display: "flex",
                                alignItems: "center",
                                gap: "5px",
                            }}>
                                <Activity size={10} /> Activities
                            </p>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {activities.map((act, i) => (
                                    <Badge key={i} variant="gradient">{act}</Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </Card>
    );
}

/* ─────────────────────────────────────────────
 * RenderEducations — Draggable list using EducationCard
 * ───────────────────────────────────────────── */
function RenderEducations({ educations, onEdit, onDelete, onToggleVisible, onSortEnd, dragDisabled }) {
    if (!educations?.length) {
        return <div className="text-center py-10 text-gray-500">No education entries found.</div>;
    }

    return (
        <Draggable
            id="main-educations"
            items={educations}
            dragTrigger="handle"
            disabled={dragDisabled}
            onSortEnd={onSortEnd}
        >
            <Draggable.List>
                {(edu, index) => (
                    <Draggable.Item
                        key={edu.id}
                        index={index}
                        id={edu.id}
                        style={{ borderRadius: "12px", marginBottom: "8px" }}
                    >
                        <EducationCard
                            edu={edu}
                            index={index}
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