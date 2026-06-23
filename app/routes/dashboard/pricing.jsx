import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { Breadcrumbs, Card, PageHeader, Button, ButtonGroup } from "@/appComponents/components/Index";
import Modal from "@/appComponents/components/Modal";
import { CheckboxField, SearchField, TextField, TextArea, UrlField, FieldsetField } from "@/appComponents/formFields/formFields";
import { useToast } from "@/appComponents/toaster/useToast";
import prisma from "@/db.server";
import {
    DollarSign, Plus, Trash, Edit, Eye, EyeOff,
    Save, X, Star, Check, GripVertical,
    AlertTriangle, ExternalLink
} from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { str, bool, useFormState } from "@/hooks/useFormStateV2";
import { Text } from "@/appComponents/components/Typography";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import Sortable from "@/appComponents/components/Sortable";
import SaveBar from "@/appComponents/savebar/SaveBar";

/* ─────────────────────────────────────────────
 * Constants
 * ───────────────────────────────────────────── */
const INTENT = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    TOGGLE_VISIBLE: "toggle_visible",
    TOGGLE_POPULAR: "toggle_popular",
};

const SORT_STEP = 1000;
const BILLING_CYCLES = ["project", "hourly", "monthly", "yearly"];
const CURRENCIES = ["USD", "BDT", "EUR", "GBP"];

/* ─────────────────────────────────────────────
 * Form helpers
 * ───────────────────────────────────────────── */
const emptyPlan = {
    name: "",
    tagline: "",
    price: "",
    currency: "USD",
    billingCycle: "project",
    description: "",
    ctaLabel: "Get Started",
    ctaLink: "#contact",
    isPopular: false,
    isVisible: true,
};

function buildFormState(data) {
    return {
        name: str(data?.name ?? ""),
        tagline: str(data?.tagline ?? ""),
        price: str(data?.price?.toString() ?? ""),
        currency: str(data?.currency ?? "USD"),
        billingCycle: str(data?.billingCycle ?? "project"),
        description: str(data?.description ?? ""),
        ctaLabel: str(data?.ctaLabel ?? "Get Started"),
        ctaLink: str(data?.ctaLink ?? "#contact"),
        isPopular: bool(data?.isPopular ?? false),
        isVisible: bool(data?.isVisible ?? true),
    };
}

function validatePlan(form) {
    const errors = {};
    if (!form.name?.trim()) errors.name = "Plan name is required";
    if (!form.price?.toString().trim()) errors.price = "Price is required";
    return errors;
}

function parsePlanFromForm(formData) {
    const features = (() => {
        try { return JSON.parse(formData.get("features") ?? "[]"); } catch { return []; }
    })();
    return {
        name: formData.get("name")?.toString().trim() ?? "",
        tagline: formData.get("tagline")?.toString().trim() || null,
        price: Number(formData.get("price")) || 0,
        currency: formData.get("currency")?.toString() ?? "USD",
        billingCycle: formData.get("billingCycle")?.toString() ?? "project",
        description: formData.get("description")?.toString().trim() ?? "",
        ctaLabel: formData.get("ctaLabel")?.toString().trim() || "Get Started",
        ctaLink: formData.get("ctaLink")?.toString().trim() || "#contact",
        isPopular: formData.get("isPopular") === "true",
        isVisible: formData.get("isVisible") === "true",
        features,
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
    const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
    return { plans };
};

export const action = async ({ request }) => {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.CREATE: {
                const data = parsePlanFromForm(formData);
                if (!data.name) return { intent, error: "Plan name is required." };
                const last = await prisma.pricingPlan.findFirst({
                    orderBy: { sortOrder: "desc" },
                    select: { sortOrder: true },
                });
                const nextOrder = (last?.sortOrder ?? 0) + SORT_STEP;
                const plan = await prisma.pricingPlan.create({ data: { ...data, sortOrder: nextOrder } });
                return { intent, plan };
            }

            case INTENT.UPDATE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing plan id." };
                const data = parsePlanFromForm(formData);
                if (!data.name) return { intent, error: "Plan name is required." };
                const plan = await prisma.pricingPlan.update({ where: { id }, data });
                return { intent, plan };
            }

            case INTENT.DELETE: {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing plan id." };
                await prisma.pricingPlan.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing plan id." };
                const plan = await prisma.pricingPlan.update({ where: { id }, data: { isVisible } });
                return { intent, plan };
            }

            case INTENT.TOGGLE_POPULAR: {
                const id = formData.get("id")?.toString();
                const isPopular = formData.get("isPopular") === "true";
                if (!id) return { intent, error: "Missing plan id." };
                const plan = await prisma.pricingPlan.update({ where: { id }, data: { isPopular } });
                return { intent, plan };
            }

            default:
                return { error: "Unknown action." };
        }
    } catch (error) {
        console.error(`Pricing ${intent} failed:`, error);
        return { intent, error: `Failed to ${intent} plan. Please try again.` };
    }
};

/* ─────────────────────────────────────────────
 * FeatureListField — manage features array
 * ───────────────────────────────────────────── */
function FeatureListField({ value = [], setValue }) {
    const [input, setInput] = useState("");

    const add = () => {
        const trimmed = input.trim();
        if (!trimmed) return;
        setValue([...value, { text: trimmed, included: true }]);
        setInput("");
    };

    const toggle = (i) => setValue(value.map((f, idx) => idx === i ? { ...f, included: !f.included } : f));
    const remove = (i) => setValue(value.filter((_, idx) => idx !== i));

    return (
        <FieldsetField legend="Features" className="mb-3">
            <div className="flex flex-col gap-1">
                {value.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => toggle(i)}
                            style={{
                                width: 18, height: 18, borderRadius: 4, border: "none",
                                background: feat.included ? "var(--color-emerald, #34d399)" : "var(--color-surface-raised, #334155)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                cursor: "pointer", flexShrink: 0,
                            }}
                        >
                            {feat.included
                                ? <Check size={11} style={{ color: "#0f172a" }} />
                                : <X size={11} style={{ color: "var(--color-text-muted, #64748b)" }} />
                            }
                        </button>
                        <div className="flex-1">
                            <TextField
                                placeholder="Feature text…"
                                value={feat.text}
                                setValue={(v) => setValue(value.map((f, idx) => idx === i ? { ...f, text: v } : f))}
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
                <div className="flex gap-2 mt-1">
                    <div className="flex-1">
                        <TextField
                            placeholder="Add a feature…"
                            value={input}
                            setValue={setInput}
                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
                        />
                    </div>
                    <Button variant="outline" leftIcon={<Plus size={15} />} onClick={add} size="lg" type="button">
                        Add
                    </Button>
                </div>
            </div>
        </FieldsetField>
    );
}

/* ─────────────────────────────────────────────
/* ─────────────────────────────────────────────
 * PlanCard
 * ───────────────────────────────────────────── */
function PlanCard({ plan, onEdit, onDelete, onToggleVisible, onTogglePopular, sortDisabled }) {
    const currencySymbol = plan.currency === "USD" ? "$" : plan.currency === "EUR" ? "€" : plan.currency === "GBP" ? "£" : plan.currency + " ";
    const features = Array.isArray(plan.features) ? plan.features : [];
    const includedCount = features.filter(f => f.included).length;

    return (
        <Card
            hoverable
            muted={!plan.isVisible}
            status={plan.isPopular ? "gold" : undefined}
            glow={plan.isPopular}
            floatBadge={plan.isPopular ? (
                <span style={{
                    display: "inline-flex", alignItems: "center", gap: "4px",
                    fontSize: "11px", fontWeight: 700, padding: "3px 10px",
                    borderRadius: "999px", background: "var(--gold, #fbbf24)",
                    color: "#0f172a", letterSpacing: "0.03em", whiteSpace: "nowrap",
                }}>
                    <Star size={9} fill="currentColor" /> Popular
                </span>
            ) : null}
            leftAction={
                <span style={{
                    display: "flex", alignItems: "center", justifyContent: "center",
                    width: 36, height: 36, borderRadius: "10px", flexShrink: 0,
                    background: plan.isPopular
                        ? "linear-gradient(135deg, rgba(251,191,36,0.25), rgba(251,191,36,0.1))"
                        : "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(99,102,241,0.08))",
                    border: plan.isPopular
                        ? "1px solid rgba(251,191,36,0.3)"
                        : "1px solid rgba(99,102,241,0.2)",
                    color: plan.isPopular ? "var(--gold, #fbbf24)" : "rgba(139,143,255,0.9)",
                    fontSize: "13px", fontWeight: 700, letterSpacing: "-0.01em",
                    fontFamily: "var(--font-display, sans-serif)",
                }}>
                    {plan.name?.slice(0, 2).toUpperCase()}
                </span>
            }
            title={plan.name}
            subtitle={plan.tagline || undefined}
            overlay={
                <ButtonGroup>
                    {!sortDisabled && (
                        <Button
                            variant="ghost" size="sm"
                            title="Drag to reorder"
                            leftIcon={<GripVertical size={15} />}
                            className="sortable-item-key"
                            style={{ cursor: "grab" }}
                        />
                    )}
                    <Button variant="outline" size="sm" title="Edit"
                        leftIcon={<Edit size={15} />} onClick={() => onEdit(plan)}
                    />
                    <Button variant="outline" size="sm" title={plan.isVisible ? "Hide" : "Show"}
                        leftIcon={plan.isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                        onClick={() => onToggleVisible(plan)}
                    />
                    <Button variant="ghost" size="sm" title={plan.isPopular ? "Remove popular" : "Mark popular"}
                        leftIcon={<Star size={15} fill={plan.isPopular ? "currentColor" : "none"} />}
                        onClick={() => onTogglePopular(plan)}
                        style={{ color: plan.isPopular ? "var(--gold, #fbbf24)" : undefined }}
                    />
                    <Button variant="ghost" size="sm" title="Delete"
                        leftIcon={<Trash size={15} />} onClick={() => onDelete(plan)}
                        style={{ color: "var(--danger, #f87171)" }}
                    />
                </ButtonGroup>
            }
        >
            {/* Status badge */}
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                <Badge variant={plan.isPopular ? "gold" : plan.isVisible ? "success" : "default"}>
                    {plan.isVisible ? (plan.isPopular ? "Popular" : "Visible") : "Hidden"}
                </Badge>
            </div>

            {/* Price */}
            <div style={{
                display: "flex", alignItems: "baseline", gap: "4px",
                marginBottom: "12px", paddingBottom: "12px",
                borderBottom: "1px solid var(--border-subtle, rgba(255,255,255,0.06))",
            }}>
                <span style={{ fontSize: "28px", fontWeight: 800, color: "var(--text-primary, #f1f5f9)", lineHeight: 1 }}>
                    {currencySymbol}{Number(plan.price).toLocaleString()}
                </span>
                <span style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", fontWeight: 500 }}>
                    / {plan.billingCycle}
                </span>
            </div>

            {/* Description */}
            {plan.description && (
                <p style={{ fontSize: "12.5px", color: "var(--text-secondary, #cbd5e1)", lineHeight: 1.6, margin: "0 0 12px" }}>
                    {plan.description}
                </p>
            )}

            {/* Features */}
            {features.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {features.map((feat, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{
                                width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                background: feat.included ? "rgba(52,211,153,0.15)" : "rgba(255,255,255,0.04)",
                            }}>
                                {feat.included
                                    ? <Check size={9} style={{ color: "var(--success, #34d399)" }} />
                                    : <X size={9} style={{ color: "var(--text-muted, #64748b)" }} />
                                }
                            </span>
                            <span style={{
                                fontSize: "12.5px",
                                color: feat.included ? "var(--text-secondary, #cbd5e1)" : "var(--text-muted, #475569)",
                                textDecoration: feat.included ? "none" : "line-through",
                            }}>
                                {feat.text}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {/* Footer */}
            <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                marginTop: "12px", paddingTop: "10px",
                borderTop: "1px solid var(--border-subtle, rgba(255,255,255,0.06))",
            }}>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)" }}>
                    {includedCount}/{features.length} features
                </span>
                {plan.ctaLink && (
                    <a href={plan.ctaLink} target="_blank" rel="noopener noreferrer"
                        style={{ color: "var(--gold, #fbbf24)", fontSize: "11px", display: "flex", alignItems: "center", gap: "3px", textDecoration: "none" }}
                        onClick={e => e.stopPropagation()}
                    >
                        {plan.ctaLabel} <ExternalLink size={10} />
                    </a>
                )}
            </div>
        </Card>
    );
}

function RenderPlans({ plans, onEdit, onDelete, onToggleVisible, onTogglePopular, onSortEnd, sortDisabled }) {
    if (!plans?.length) {
        return (
            <div style={{ textAlign: "center", padding: "40px 0", color: "var(--color-text-muted, #64748b)" }}>
                <DollarSign size={32} style={{ margin: "0 auto 12px", opacity: 0.3, display: "block" }} />
                <Text>No pricing plans yet. Add your first plan.</Text>
            </div>
        );
    }

    return (
        <Sortable
            items={plans}
            keepSorted
            dragTrigger="handle"
            disabled={sortDisabled}
            onSortEnd={onSortEnd}
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "16px",
                alignItems: "stretch",
            }}
        >
            {(plan) => (
                <div key={plan.id} className="sortable-item">
                    <PlanCard
                        plan={plan}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onToggleVisible={onToggleVisible}
                        onTogglePopular={onTogglePopular}
                        sortDisabled={sortDisabled}
                    />
                </div>
            )}
        </Sortable>
    );
}

/* ─────────────────────────────────────────────
 * Page component
 * ───────────────────────────────────────────── */
export default function PricingPlansPage() {
    const { plans: loaderPlans } = useLoaderData();
    const toast = useToast();

    const createFetcher = useFetcher();
    const updateFetcher = useFetcher();
    const deleteFetcher = useFetcher();
    const toggleFetcher = useFetcher();
    const popularFetcher = useFetcher();
    const orderFetcher = useFetcher();

    const [filteredPlans, setFilteredPlans] = useState(loaderPlans);
    const [sortedIds, setSortedIds] = useState(null);
    const isSortDirty = sortedIds !== null;
    const [queryStr, setQueryStr] = useState("");
    const [visibilityFilter, setVisibilityFilter] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [deletingPlan, setDeletingPlan] = useState(null);

    const [createFeatures, setCreateFeatures] = useState([]);
    const [editFeatures, setEditFeatures] = useState([]);

    const isCreating = createFetcher.state !== "idle";
    const isUpdating = updateFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";
    const isReordering = orderFetcher.state !== "idle";

    /* ── Create form ── */
    const createForm = useFormState(emptyPlan, buildFormState, {
        validateOnChange: true,
        validate: validatePlan,
        onSubmit: async (values) => {
            createFetcher.submit(
                toFormData({
                    ...values,
                    features: JSON.stringify(createFeatures),
                    intent: INTENT.CREATE,
                }),
                { method: "post" }
            );
        },
    });

    /* ── Update form ── */
    const updateForm = useFormState(emptyPlan, buildFormState, {
        validateOnChange: true,
        validate: validatePlan,
        onSubmit: async (values) => {
            if (!editingPlan?.id) return;
            updateFetcher.submit(
                toFormData({
                    ...values,
                    features: JSON.stringify(editFeatures),
                    intent: INTENT.UPDATE,
                    id: editingPlan.id,
                }),
                { method: "post" }
            );
        },
    });

    useEffect(() => {
        if (editingPlan) {
            updateForm.syncSaved(editingPlan);
            setEditFeatures(Array.isArray(editingPlan.features) ? editingPlan.features : []);
        }
    }, [editingPlan?.id]);

    const isEditFeaturesDirty = editingPlan
        ? JSON.stringify(editFeatures) !== JSON.stringify(Array.isArray(editingPlan.features) ? editingPlan.features : [])
        : false;
    const isEditDirty = updateForm.isDirty || isEditFeaturesDirty;

    /* ── Fetcher responses ── */
    const handleError = ({ data }) =>
        toast.show({ title: "Error", message: data.error, variant: "error" });

    useFetcherResponse(createFetcher, {
        onSuccess: () => {
            setCreateOpen(false);
            createForm.reset();
            setCreateFeatures([]);
            toast.show({ title: "Success", message: "Pricing plan created!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(updateFetcher, {
        onSuccess: () => {
            setEditingPlan(null);
            toast.show({ title: "Success", message: "Plan updated successfully!", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(deleteFetcher, {
        onSuccess: () => {
            setDeletingPlan(null);
            toast.show({ title: "Deleted", message: "Plan deleted successfully.", variant: "success" });
        },
        onError: handleError,
    });

    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Plan is now ${data.plan.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    useFetcherResponse(popularFetcher, {
        onSuccess: ({ data }) =>
            toast.show({
                title: "Updated",
                message: `Plan marked as ${data.plan.isPopular ? "popular" : "standard"}.`,
                variant: "success",
            }),
        onError: handleError,
    });

    /* ── Filter ── */
    useEffect(() => {
        let ordered = [...loaderPlans];

        if (visibilityFilter === "visible") ordered = ordered.filter((p) => p.isVisible);
        if (visibilityFilter === "hidden") ordered = ordered.filter((p) => !p.isVisible);
        if (visibilityFilter === "popular") ordered = ordered.filter((p) => p.isPopular);

        const q = queryStr?.toLowerCase().trim();
        if (q) {
            ordered = ordered.filter(
                (p) =>
                    p?.name?.toLowerCase().includes(q) ||
                    p?.tagline?.toLowerCase().includes(q) ||
                    p?.description?.toLowerCase().includes(q)
            );
        }

        setFilteredPlans(ordered);
    }, [visibilityFilter, queryStr, loaderPlans]);

    const handleSortEnd = ({ sortedList }) => {
        setSortedIds(sortedList.map((p) => p.id));
    };

    const submitOrder = () => {
        if (!sortedIds) return;
        orderFetcher.submit(
            toFormData({ intent: "update_order", sortedIds: JSON.stringify(sortedIds) }),
            { method: "post" }
        );
    };

    const discardOrder = () => setSortedIds(null);

    /* ── Handlers ── */
    const openCreateModal = () => { createForm.reset(); setCreateFeatures([]); setCreateOpen(true); };
    const closeCreateModal = () => { if (isCreating) return; setCreateOpen(false); createForm.reset(); setCreateFeatures([]); };
    const closeEditModal = () => { if (isUpdating) return; setEditingPlan(null); };

    const confirmDelete = () => {
        if (!deletingPlan?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: INTENT.DELETE, id: deletingPlan.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingPlan(null); };

    const handleToggleVisible = (plan) => {
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: plan.id, isVisible: !plan.isVisible }),
            { method: "post" }
        );
    };

    const handleTogglePopular = (plan) => {
        popularFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_POPULAR, id: plan.id, isPopular: !plan.isPopular }),
            { method: "post" }
        );
    };


    /* ── Shared modal fields ── */
    const renderPlanFields = (form, features, setFeatures) => (
        <>
            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="Plan Name"
                    placeholder="Starter, Pro, Enterprise…"
                    value={form.form?.name}
                    setValue={(v) => form.set("name", v)}
                    onBlur={() => form.touch("name")}
                    error={form.errorFor("name")}
                    showError={!!form.errorFor("name")}
                />
                <TextField
                    label="Tagline"
                    placeholder="Short description…"
                    value={form.form?.tagline}
                    setValue={(v) => form.set("tagline", v)}
                />
            </div>

            <div className="grid grid-cols-3 gap-4">
                <TextField
                    label="Price"
                    placeholder="299"
                    value={form.form?.price}
                    setValue={(v) => form.set("price", v)}
                    onBlur={() => form.touch("price")}
                    error={form.errorFor("price")}
                    showError={!!form.errorFor("price")}
                />
                <TextField
                    label="Currency"
                    value={form.form?.currency}
                    setValue={(v) => form.set("currency", v)}
                    select
                    options={CURRENCIES.map(c => ({ label: c, value: c }))}
                />
                <TextField
                    label="Billing Cycle"
                    value={form.form?.billingCycle}
                    setValue={(v) => form.set("billingCycle", v)}
                    select
                    options={BILLING_CYCLES.map(c => ({ label: c, value: c }))}
                />
            </div>

            <TextArea
                label="Description"
                placeholder="Brief plan description…"
                value={form.form?.description}
                setValue={(v) => form.set("description", v)}
                rows={2}
            />

            <div className="grid grid-cols-2 gap-4">
                <TextField
                    label="CTA Label"
                    placeholder="Get Started"
                    value={form.form?.ctaLabel}
                    setValue={(v) => form.set("ctaLabel", v)}
                />
                <UrlField
                    label="CTA Link"
                    placeholder="#contact"
                    value={form.form?.ctaLink}
                    setValue={(v) => form.set("ctaLink", v)}
                />
            </div>

            <FeatureListField value={features} setValue={setFeatures} />

            <div className="grid grid-cols-2 gap-4">
                <CheckboxField
                    label="Visible on portfolio"
                    checked={form.form?.isVisible}
                    onChange={(v) => form.set("isVisible", v)}
                />
                <CheckboxField
                    label="Mark as popular"
                    checked={form.form?.isPopular}
                    onChange={(v) => form.set("isPopular", v)}
                />
            </div>
        </>
    );

    useFetcherResponse(orderFetcher, {
        onSuccess: () => {
            setSortedIds(null);
            toast.show({ title: "Saved", message: "Plan order updated.", variant: "success" });
        },
        onError: handleError,
    });

    /* ── Stats ── */
    const totalVisible = loaderPlans.filter(p => p.isVisible).length;
    const totalPopular = loaderPlans.filter(p => p.isPopular).length;

    const isFiltered = visibilityFilter !== "all" || queryStr.trim() !== "";

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Pricing Plans"
                    subtitle="Manage your service packages and pricing"
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Pricing Plans" },
                            ]}
                        />
                    }
                    actions={
                        <Button
                            size="md"
                            leftIcon={<Plus />}
                            onClick={openCreateModal}
                        >
                            Add Plan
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
                    />
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-16 shrink-0">Filter</span>
                        {[
                            { value: "all", label: "All" },
                            { value: "visible", label: "Visible", icon: <Eye size={12} /> },
                            { value: "hidden", label: "Hidden", icon: <EyeOff size={12} /> },
                            { value: "popular", label: "Popular", icon: <Star size={12} /> },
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

                {/* ── SaveBar for sort order ── */}
                <SaveBar
                    visible={isSortDirty}
                    position="bottom-center"
                    message="You've reordered the plans"
                    actions={
                        <ButtonGroup>
                            <Button variant="secondary" onClick={discardOrder}>Discard</Button>
                            <Button
                                leftIcon={<Save />}
                                loading={isReordering}
                                disabled={isReordering || isFiltered}
                                onClick={submitOrder}
                            >
                                Update Order
                            </Button>
                        </ButtonGroup>
                    }
                />

                <br />

                {/* ── Stats badges ── */}
                <BadgeGroup gap={4}>
                    <Badge variant="gradient-ocean">Total: {loaderPlans.length}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {totalVisible}</Badge>
                    <Badge variant="gradient-fire">Hidden: {loaderPlans.filter(p => !p.isVisible).length}</Badge>
                    <Badge variant="gradient">Popular: {totalPopular}</Badge>
                </BadgeGroup>

                <br />
                <br />

                {/* ── card grid ── */}
                {filteredPlans.length > 0 ? (
                    <RenderPlans
                        plans={filteredPlans}
                        onEdit={setEditingPlan}
                        onDelete={setDeletingPlan}
                        onToggleVisible={handleToggleVisible}
                        onTogglePopular={handleTogglePopular}
                        onSortEnd={handleSortEnd}
                        sortDisabled={isFiltered}
                    />
                ) : (
                    <div style={{ textAlign: "center", padding: "48px 0", color: "var(--color-text-muted, #64748b)" }}>
                        <DollarSign size={32} style={{ margin: "0 auto 12px", opacity: 0.25, display: "block" }} />
                        <Text>{isFiltered ? "No plans match your filter." : "No pricing plans yet. Add your first plan."}</Text>
                    </div>
                )}

            </div>

            {/* ── Create Modal ── */}
            <Modal
                open={createOpen}
                onClose={closeCreateModal}
                title="Add Pricing Plan"
                size="lg"
                footer={
                    <div className="flex gap-3 justify-end">
                        <Button variant="outline" onClick={closeCreateModal} disabled={isCreating}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            leftIcon={<Save size={14} />}
                            onClick={() => createForm.submit()}
                            loading={isCreating}
                            disabled={!createForm.isValid || isCreating}
                        >
                            Create Plan
                        </Button>
                    </div>
                }
            >
                <div className="flex flex-col gap-4">
                    {renderPlanFields(createForm, createFeatures, setCreateFeatures)}
                </div>
            </Modal>

            {/* ── Edit Modal ── */}
            <Modal
                open={!!editingPlan}
                onClose={closeEditModal}
                title="Edit Pricing Plan"
                size="lg"
                footer={
                    <div className="flex gap-3 justify-end">
                        <Button variant="outline" onClick={closeEditModal} disabled={isUpdating}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            leftIcon={<Save size={14} />}
                            onClick={() => updateForm.submit()}
                            loading={isUpdating}
                            disabled={!isEditDirty || !updateForm.isValid || isUpdating}
                        >
                            Save Changes
                        </Button>
                    </div>
                }
            >
                <div className="flex flex-col gap-4">
                    {renderPlanFields(updateForm, editFeatures, setEditFeatures)}
                </div>
            </Modal>

            {/* ── Delete Confirm Modal ── */}
            <Modal
                open={!!deletingPlan}
                onClose={closeDeleteModal}
                title="Delete Plan"
                size="sm"
                footer={
                    <div className="flex gap-3 justify-end">
                        <Button variant="outline" onClick={closeDeleteModal} disabled={isDeleting}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            leftIcon={<Trash size={14} />}
                            onClick={confirmDelete}
                            loading={isDeleting}
                        >
                            Delete Plan
                        </Button>
                    </div>
                }
            >
                <div className="flex flex-col gap-3">
                    <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                        <AlertTriangle size={18} style={{ color: "var(--color-error, #f87171)", flexShrink: 0, marginTop: 2 }} />
                        <div>
                            <Text>
                                Are you sure you want to delete <strong>{deletingPlan?.name}</strong>? This action cannot be undone.
                            </Text>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
}