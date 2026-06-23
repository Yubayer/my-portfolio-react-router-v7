import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { AccordionItem, Breadcrumbs, Button, ButtonGroup, Card, PageHeader } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { CheckboxField, SearchField, SelectField, TextArea, TextField } from "@/appComponents/formFields/formFields";
import { useToast } from "@/appComponents/toaster/useToast";
import prisma from "@/db.server";
import { AlertTriangle, Edit, Eye, EyeOff, FileQuestion, Plus, Save, Trash, GripVertical } from "lucide-react";
import { useEffect, useState } from "react";
import { BsQuestion } from "react-icons/bs";
import { useFetcher, useLoaderData } from "react-router";
import { str, bool, useFormState } from "@/hooks/useFormStateV2";
import { Heading, Text } from "@/appComponents/components/Typography";
import Draggable from "@/appComponents/components/Dragable";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import SaveBar from "@/appComponents/savebar/SaveBar";

const CATEGORIES = [
    { value: "general", label: "General" },
    { value: "services", label: "Services" },
    { value: "pricing", label: "Pricing" },
    { value: "technical", label: "Technical" },
];

const INTENT = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    TOGGLE_VISIBLE: "toggle_visible",
    UPDATE_ORDER: "update_order",
};

const SORT_STEP = 1000;

const emptyFormStateForNewFAQ = {
    question: "",
    answer: "",
    category: CATEGORIES[0].value,
    isVisible: true,
};

function buildFormState(data) {
    return {
        question: str(data?.question ?? ""),
        answer: str(data?.answer ?? ""),
        category: str(data?.category ?? CATEGORIES[0].value),
        isVisible: bool(data?.isVisible ?? true),
    };
}

/* sort-form: পুরো faqs লিস্ট form এ রাখি, যাতে isDirty/reset/submit hook ই দেখভাল করতে পারে */
function buildSortFormState(data) {
    return {
        faqs: data?.faqs ?? []
    };
}

function validateFaq(form) {
    const errors = {};
    if (!form.question?.trim()) errors.question = "Question field required";
    if (!form.answer?.trim()) errors.answer = "Answer field required";
    if (!form.category?.trim()) errors.category = "Category is required";
    return errors;
}

function parseFaqFromForm(formData) {
    return {
        question: formData.get("question")?.toString().trim() ?? "",
        answer: formData.get("answer")?.toString().trim() ?? "",
        category: formData.get("category")?.toString().trim() ?? "",
        isVisible: formData.get("isVisible") === "true",
    };
}

function toFormData(obj) {
    const fd = new FormData();
    Object.entries(obj).forEach(([k, v]) => {
        fd.append(k, v == null ? "" : String(v));
    });
    return fd;
}

export const loader = async () => {
    const faqs = await prisma.faqItem.findMany({
        orderBy: { sortOrder: "asc" },
    });
    return { faqs };
};

export const action = async ({ request }) => {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    // await new Promise(resolve => setTimeout(() => resolve(), 5000))

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const data = parseFaqFromForm(formData);
                if (!data.question || !data.answer) {
                    return { intent, error: "Question and answer are required." };
                }
                const last = await prisma.faqItem.findFirst({
                    orderBy: { sortOrder: "desc" },
                    select: { sortOrder: true },
                });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const faq = await prisma.faqItem.create({
                    data: { ...data, sortOrder: nextOrder },
                });
                return { intent, faq };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing FAQ id." };
                const data = parseFaqFromForm(formData);
                if (!data.question || !data.answer) {
                    return { intent, error: "Question and answer are required." };
                }
                const faq = await prisma.faqItem.update({ where: { id }, data });
                return { intent, faq };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing FAQ id." };
                await prisma.faqItem.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing FAQ id." };
                const faq = await prisma.faqItem.update({
                    where: { id },
                    data: { isVisible },
                });
                return { intent, faq };
            }

            case INTENT.UPDATE_ORDER: {
                const sortedIds = JSON.parse(formData.get("sortedIds") ?? "[]");
                if (!Array.isArray(sortedIds) || sortedIds.length === 0) {
                    return { intent, error: "No order to update." };
                }
                await prisma.$transaction(
                    sortedIds.map((id, index) =>
                        prisma.faqItem.update({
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
        console.error(`FAQ ${intent} failed:`, error);
        return { intent, error: `Failed to ${intent} FAQ. Please try again.` };
    }
};

export default function Test2() {
    const { faqs } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [filteredFaqs, setFilteredFaqs] = useState(faqs);
    const [queryStr, setQueryStr] = useState("");
    const [searchCategory, setSearchCategory] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);
    const [editingFaq, setEditingFaq] = useState(null);
    const [deletingFaq, setDeletingFaq] = useState(null);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    /* ── SORT FORM: পুরো faqs লিস্ট form এ থাকবে, isDirty/reset/submit hook ই handle করবে ── */
    const sortForm = useFormState({ faqs }, buildSortFormState, {
        onSubmit: async (values) => {
            orderFetcher.submit(
                toFormData({
                    intent: INTENT.UPDATE_ORDER,
                    sortedIds: JSON.stringify(values.faqs.map((f) => f.id)),
                }),
                { method: "post" }
            );
        },
    });

    /* loader থেকে নতুন data আসলে sortForm এর snapshot সিঙ্ক */
    useEffect(() => {
        sortForm.syncSaved({ faqs });
    }, [faqs]);

    /* drag-end handler — Draggable এ pass হবে */

    const handleSortEnd = ({ sortedList }) => {
        sortForm.setList(
            "faqs", sortedList
        );
    };

    /* ── CREATE form ── */
    const createForm = useFormState(emptyFormStateForNewFAQ, buildFormState, {
        validateOnChange: true,
        validate: validateFaq,
        onSubmit: async (values) => {
            createFetcher.submit(
                toFormData({ ...values, intent: INTENT.CREATE }),
                { method: "post" }
            );
        },
    });

    /* ── UPDATE form ── */
    const updateForm = useFormState(emptyFormStateForNewFAQ, buildFormState, {
        validateOnChange: true,
        validate: validateFaq,
        onSubmit: async (values) => {
            if (!editingFaq?.id) return;
            updateFetcher.submit(
                toFormData({
                    ...values,
                    intent: INTENT.UPDATE,
                    id: editingFaq.id,
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => {
        if (editingFaq) updateForm.syncSaved(editingFaq);
    }, [editingFaq?.id]);

    /* ═══════════════════════════════════════════════════════════════
     * RESPONSE HANDLERS — useFetcherResponse দিয়ে ৫টা একসাথে
     * ═══════════════════════════════════════════════════════════════ */

    /* common error handler — সব fetcher এর জন্য একই */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            createForm.reset();
            toast.show({ title: "Success", message: "FAQ created successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingFaq(null);
            toast.show({ title: "Success", message: "FAQ updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingFaq(null);
            toast.show({ title: "Deleted", message: "FAQ deleted successfully.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) => toast.show({
            title: "Updated",
            message: `FAQ is now ${data.faq.isVisible ? "visible" : "hidden"}.`,
            variant: "success",
        }),
        onError: handleError,
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => toast.show({ title: "Saved", message: "FAQ order updated.", variant: "success" }),
        onError: handleError,
    });

    /* ═══════════════════════════════════════════════════════════════ */

    /* Filter (display only — form এর faqs ই source of truth অর্ডারের জন্য) */
    useEffect(() => {
        const orderedIds = sortForm.form.faqs.map((f) => f.id);
        const faqById = new Map(faqs.map((f) => [f.id, f]));
        let ordered = orderedIds.map((id) => faqById.get(id)).filter(Boolean);

        if (searchCategory !== "all") {
            ordered = ordered.filter(
                (f) => f?.category?.toLowerCase()?.trim() === searchCategory?.toLowerCase()?.trim()
            );
        }

        const q = queryStr?.toLowerCase()?.trim();
        if (q) {
            ordered = ordered.filter(
                (f) =>
                    f?.category?.toLowerCase()?.includes(q) ||
                    f?.question?.toLowerCase()?.includes(q) ||
                    f?.answer?.toLowerCase()?.includes(q)
            );
        }
        setFilteredFaqs(ordered);
    }, [searchCategory, queryStr, faqs, sortForm.form.faqs]);

    /* ── Handlers ── */
    const openCreateModal = () => {
        createForm.reset();
        setCreateOpen(true);
    };
    const closeCreateModal = () => {
        if (isCreating) return;
        setCreateOpen(false);
        createForm.reset();
    };
    const openEditModal = (faq) => setEditingFaq(faq);
    const closeEditModal = () => {
        if (isUpdating) return;
        setEditingFaq(null);
    };
    const confirmDelete = () => {
        if (!deletingFaq?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingFaq.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => {
        if (isDeleting) return;
        setDeletingFaq(null);
    };
    const handleToggleVisible = (faq) => {
        toggleFetcher.submit(
            toFormData({
                intent: INTENT.TOGGLE_VISIBLE,
                id: faq.id,
                isVisible: !faq.isVisible,
            }),
            { method: "post" }
        );
    };

    /* search/filter active থাকলে order save আটকানো — ভুল order সেভ হওয়া থেকে বাঁচানো */
    const isFiltered = searchCategory !== "all" || queryStr.trim() !== "";

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="FAQ Management"
                    subtitle="Manage all frequently asked questions"
                    badges={<Badge>FAQ's</Badge>}
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "faq" },
                            ]}
                        />
                    }
                    actions={
                        <Button onClick={openCreateModal} size="md" leftIcon={<Plus />}>
                            Create New FAQ
                        </Button>
                    }
                />
            </div>

            <div className="max-w-5xl mx-auto">
                <div className="grid grid-cols-12 gap-10 md:gap-4">
                    <div className="lg:col-span-4 md:col-span-12">
                        <SearchField
                            value={queryStr}
                            setValue={setQueryStr}
                            debounce={300}
                            throttle={300}
                        />
                    </div>
                    <div className="lg:col-span-8 md:col-span-12 flex items-center justify-end md:justify-start gap-2">
                        <Button
                            onClick={() => setSearchCategory("all")}
                            variant={searchCategory === "all" ? "outline" : "secondary"}
                            size="md"
                            key="all"
                        >
                            ALL
                        </Button>
                        {CATEGORIES?.map((cat) => (
                            <Button
                                onClick={() => setSearchCategory(cat?.value)}
                                variant={searchCategory === cat?.value ? "outline" : "secondary"}
                                size="md"
                                key={cat.value}
                            >
                                {cat?.label?.toUpperCase()}
                            </Button>
                        ))}
                    </div>
                </div>

                <SaveBar
                    visible={sortForm.isDirty}
                    position="bottom-center"
                    message="You've reordered the FAQs"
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


                <BadgeGroup gap={4}>
                    <Badge variant="gradient-ocean">Total: {faqs?.length}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {faqs?.filter(f => f.isVisible)?.length}</Badge>
                    <Badge variant="gradient-fire">Hidden: {faqs?.filter(f => !f.isVisible)?.length}</Badge>
                    <Badge variant="gradient-gold">Filtered: {filteredFaqs?.length}</Badge>
                </BadgeGroup>

                <br />
                <br />
                <RenderFaq
                    faqs={filteredFaqs}
                    onEdit={openEditModal}
                    onDelete={setDeletingFaq}
                    onToggleVisible={handleToggleVisible}
                    onSortEnd={handleSortEnd}
                    dragDisabled={isFiltered || isReordering}
                />
            </div>

            {/* ── CREATE MODAL ── */}
            <Modal
                open={createOpen}
                title="Create new FAQ"
                subtitle="Create your new FAQ with site visibility and category"
                titleIcon={<BsQuestion />}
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
                <TextField
                    label="Question"
                    placeholder="What is your role?"
                    leftIcon={<FileQuestion />}
                    value={createForm.form?.question}
                    setValue={(value) => createForm.set("question", value)}
                    onBlur={() => createForm.touch("question")}
                    error={createForm.errorFor("question")}
                    showError={!!createForm.errorFor("question")}
                />
                <TextArea
                    label="Answer"
                    placeholder="My current role is Admin"
                    rows={3}
                    value={createForm.form?.answer}
                    setValue={(value) => createForm.set("answer", value)}
                    onBlur={() => createForm.touch("answer")}
                    error={createForm.errorFor("answer")}
                    showError={!!createForm.errorFor("answer")}
                />
                <SelectField
                    label="FAQ Category"
                    value={createForm.form?.category}
                    setValue={(value) => createForm.set("category", value)}
                    options={CATEGORIES}
                    placeholder="Select category"
                    onBlur={() => createForm.touch("category")}
                    error={createForm.errorFor("category")}
                    showError={!!createForm.errorFor("category")}
                />
                <CheckboxField
                    label="Visible on site"
                    value={createForm.form?.isVisible}
                    setValue={(value) => createForm.set("isVisible", value)}
                />
            </Modal>

            {/* ── EDIT MODAL ── */}
            <Modal
                open={!!editingFaq}
                title="Edit FAQ"
                subtitle="Update this FAQ's content, category, or visibility"
                titleIcon={<BsQuestion />}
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
                <TextField
                    label="Question"
                    placeholder="What is your role?"
                    leftIcon={<FileQuestion />}
                    value={updateForm.form?.question}
                    setValue={(value) => updateForm.set("question", value)}
                    onBlur={() => updateForm.touch("question")}
                    error={updateForm.errorFor("question")}
                    showError={!!updateForm.errorFor("question")}
                />
                <TextArea
                    label="Answer"
                    placeholder="My current role is Admin"
                    rows={3}
                    value={updateForm.form?.answer}
                    setValue={(value) => updateForm.set("answer", value)}
                    onBlur={() => updateForm.touch("answer")}
                    error={updateForm.errorFor("answer")}
                    showError={!!updateForm.errorFor("answer")}
                />
                <SelectField
                    label="FAQ Category"
                    value={updateForm.form?.category}
                    setValue={(value) => updateForm.set("category", value)}
                    options={CATEGORIES}
                    placeholder="Select category"
                    onBlur={() => updateForm.touch("category")}
                    error={updateForm.errorFor("category")}
                    showError={!!updateForm.errorFor("category")}
                />
                <CheckboxField
                    label="Visible on site"
                    value={updateForm.form?.isVisible}
                    setValue={(value) => updateForm.set("isVisible", value)}
                />
            </Modal>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingFaq}
                title="Delete this FAQ?"
                subtitle="This action cannot be undone."
                titleIcon={<AlertTriangle />}
                onDismiss={closeDeleteModal}
                closeOnOverlay={false}
                dismissable={!isDeleting}
                accentBar="danger"
                footerRight={
                    <>
                        <Button
                            disabled={isDeleting}
                            variant="secondary"
                            onClick={closeDeleteModal}
                        >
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
                <Text color="#c3c2ed">You are about to permanently delete the following FAQ: This action can't be undone.</Text>

                {deletingFaq && (
                    <div className="mt-3">
                        <Card
                            title={
                                <Heading color="Darkgray" left={"FAQ"} iconShape="pill" iconAsChip iconSize={25} level={3} size="lg" weight="semibold" letterSpacing={0.5} capitalize>
                                    {deletingFaq.question}
                                </Heading>
                            }
                            footer={
                                <BadgeGroup gap={4}>
                                    <Badge variant="gradient-rainbow">{deletingFaq.category}</Badge>
                                    <Badge variant={deletingFaq.isVisible ? "gradient-gold" : "gradient"}>
                                        {deletingFaq.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                </BadgeGroup>
                            }
                        >
                            {deletingFaq.answer && <Text>{deletingFaq.answer}</Text>}
                        </Card>
                    </div>
                )}
            </Modal>
        </div>
    );
}

function RenderFaq({ faqs, onEdit, onDelete, onToggleVisible, onSortEnd, dragDisabled }) {
    if (!faqs?.length) {
        return <div className="text-center py-10 text-gray-500">No FAQs found.</div>;
    }

    return (
        <Draggable
            id="main-faqs"
            items={faqs}
            // sortKey="sortOrder"
            dragTrigger="handle"
            disabled={dragDisabled}
            onSortEnd={onSortEnd}
        >
            <Draggable.List>
                {(faq, index) => {
                    const createdAt = new Date(faq.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                    });
                    const serial = index < 10 ? `0${index + 1}` : `${index + 1}`;

                    return (
                        <Draggable.Item
                            key={faq.id}
                            index={index}
                            id={faq.id}
                            style={{ borderRadius: "15px", marginBottom: "8px" }}
                        >
                            <AccordionItem
                                id={`faq-item-${faq.id}`}
                                groupKey="faqs"
                                triggerArea="header"
                                left={<div className="flex gap-4">
                                    <Draggable.Handle title={dragDisabled ? "Clear filters to reorder" : "Drag to reorder"}>
                                        <GripVertical size={16} />
                                    </Draggable.Handle>
                                    <Badge variant="gradient-rainbow">{faq?.category}</Badge>
                                </div>}
                                title={faq?.question}
                                titleRight={
                                    <Badge variant={faq?.isVisible ? "gradient-gold" : "gradient"}>
                                        {faq?.isVisible ? "Visible" : "Hidden"}
                                    </Badge>
                                }
                                serial={serial}
                                actions={
                                    <ButtonGroup>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={faq?.isVisible ? <Eye /> : <EyeOff />}
                                            onClick={() => onToggleVisible(faq)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Edit />}
                                            onClick={() => onEdit(faq)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            leftIcon={<Trash />}
                                            onClick={() => onDelete(faq)}
                                        />
                                    </ButtonGroup>
                                }
                                contentColor={"grey"}
                                showActionsWhenClosed={true}
                                footerLeft={[
                                    { text: createdAt },
                                    { sep: true },
                                    {
                                        text: (
                                            <span>
                                                Status: {faq?.isVisible ? "Visible" : "Hidden"}
                                            </span>
                                        ),
                                    },
                                ]}
                            >
                                {faq?.answer}
                            </AccordionItem>
                        </Draggable.Item>
                    );
                }}
            </Draggable.List>
        </Draggable>
    );
}