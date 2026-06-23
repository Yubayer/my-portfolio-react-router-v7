import { useState, useMemo } from "react";
import { Link, useLoaderData, useFetcher } from "react-router";
import prisma from "@/db.server";
import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { Card } from "@/appComponents/components/Card";
import {
    Breadcrumbs, Button, ButtonGroup, PageHeader,
} from "@/appComponents/components/Index";
import { SearchField } from "@/appComponents/formFields/formFields";
import SaveBar from "@/appComponents/savebar/SaveBar";
import Sortable from "@/appComponents/components/Sortable";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";
import { useToast } from "@/appComponents/toaster/useToast";
import Modal from "@/appComponents/components/Modal";
import { Heading, Text } from "@/appComponents/components/Typography";
import {
    Plus, Eye, EyeOff, Star, LayoutGrid, List,
    Globe, Lock, Pencil, ArrowUpRight, CalendarDays,
    Layers, GitBranch, GripVertical, Trash2, Save,
    Timer, Briefcase, User, BarChart2, AlertTriangle,
} from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────
const INTENT = {
    TOGGLE_VISIBLE: "toggle_visible",
    TOGGLE_FEATURED: "toggle_featured",
    UPDATE_ORDER: "update_order",
};

function toFormData(obj) {
    const fd = new FormData();
    Object.entries(obj).forEach(([k, v]) => fd.append(k, v == null ? "" : String(v)));
    return fd;
}

// ── Loader ────────────────────────────────────────────────────────────────────
export async function loader() {
    const projects = await prisma.project.findMany({
        orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return { projects };
}

// ── Action ────────────────────────────────────────────────────────────────────
export async function action({ request }) {
    const formData = await request.formData();
    const intent = formData.get("intent")?.toString();

    try {
        switch (intent) {
            case INTENT.TOGGLE_VISIBLE: {
                const id = formData.get("id")?.toString();
                const isVisible = formData.get("isVisible") === "true";
                if (!id) return { intent, error: "Missing id." };
                const project = await prisma.project.update({ where: { id }, data: { isVisible } });
                return { intent, project };
            }

            case INTENT.TOGGLE_FEATURED: {
                const id = formData.get("id")?.toString();
                const featured = formData.get("featured") === "true";
                if (!id) return { intent, error: "Missing id." };
                const project = await prisma.project.update({ where: { id }, data: { featured } });
                return { intent, project };
            }

            case INTENT.UPDATE_ORDER: {
                const ids = JSON.parse(formData.get("sortedIds") ?? "[]");
                await Promise.all(
                    ids.map((id, i) =>
                        prisma.project.update({
                            where: { id },
                            data: { sortOrder: (i + 1) * 1000 },
                        })
                    )
                );
                return { intent, ok: true };
            }

            case "delete_project": {
                const id = formData.get("id")?.toString();
                if (!id) return { intent, error: "Missing id." };
                await prisma.project.delete({ where: { id } });
                return { intent, deletedId: id };
            }

            default:
                return { error: "Unknown intent." };
        }
    } catch (e) {
        console.error(`Project ${intent} failed:`, e);
        return { intent, error: `Failed to ${intent}.` };
    }
}

// ── Category color map ────────────────────────────────────────────────────────
const CATEGORY_COLORS = {
    shopify: { bg: "rgba(149,222,92,0.13)", color: "#78c832", border: "rgba(120,200,50,0.25)" },
    react: { bg: "rgba(97,218,251,0.12)", color: "#38bdf8", border: "rgba(56,189,248,0.25)" },
    fullstack: { bg: "rgba(168,139,250,0.13)", color: "#a78bfa", border: "rgba(167,139,250,0.25)" },
    "ui-ux": { bg: "rgba(251,113,133,0.12)", color: "#fb7185", border: "rgba(251,113,133,0.25)" },
    mobile: { bg: "rgba(52,211,153,0.12)", color: "#34d399", border: "rgba(52,211,153,0.25)" },
    backend: { bg: "rgba(251,191,36,0.12)", color: "#fbbf24", border: "rgba(251,191,36,0.25)" },
    other: { bg: "rgba(148,163,184,0.10)", color: "#94a3b8", border: "rgba(148,163,184,0.2)" },
};
function getCatStyle(cat) {
    return CATEGORY_COLORS[cat?.toLowerCase()] ?? CATEGORY_COLORS.other;
}

// Image hover icon button (glass circle)
const imgIconBtn = (extra = {}) => ({
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: 36, height: 36, borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.18)",
    background: "rgba(10,10,20,0.80)", backdropFilter: "blur(10px)",
    color: "#e2e8f0", cursor: "pointer",
    boxShadow: "0 2px 10px rgba(0,0,0,0.5)",
    transition: "all 0.12s ease",
    ...extra,
});

// Footer icon button
const footerIconBtn = {
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: 28, height: 28, borderRadius: 7,
    border: "1px solid var(--color-border, rgba(255,255,255,0.07))",
    background: "var(--color-surface-2, rgba(255,255,255,0.04))",
    cursor: "pointer", color: "var(--color-text-muted, #64748b)",
    transition: "all 0.12s ease",
};

// Placeholder with hover-reveal action icons
function PlaceholderWithHover({ catStyle, project, sortDisabled, onToggleVisible, onToggleFeatured, onDelete }) {
    const [hov, setHov] = useState(false);
    return (
        <div
            style={{
                width: "calc(100% + 32px)", aspectRatio: "16/9",
                marginTop: -16, marginLeft: -16, marginRight: -16, marginBottom: 12,
                position: "relative", overflow: "hidden", flexShrink: 0,
            }}
            onMouseEnter={() => setHov(true)}
            onMouseLeave={() => setHov(false)}
        >
            <div style={{
                width: "100%", height: "100%",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexDirection: "column", gap: 8,
                background: `linear-gradient(135deg, ${catStyle.bg.replace("0.13)", "0.18)")} 0%, rgba(15,15,25,0.6) 100%)`,
                position: "relative",
            }}>
                <div style={{
                    position: "absolute", inset: 0,
                    backgroundImage: `linear-gradient(${catStyle.color}18 1px, transparent 1px), linear-gradient(90deg, ${catStyle.color}18 1px, transparent 1px)`,
                    backgroundSize: "28px 28px",
                }} />
                <div style={{
                    position: "relative", zIndex: 1,
                    width: 52, height: 52, borderRadius: 14,
                    background: catStyle.bg, border: `1.5px solid ${catStyle.border}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: catStyle.color, boxShadow: `0 0 24px ${catStyle.color}28`,
                }}><Layers size={24} /></div>
                <span style={{
                    position: "relative", zIndex: 1,
                    fontSize: 11, fontWeight: 600, letterSpacing: "0.08em",
                    color: catStyle.color, textTransform: "uppercase", opacity: 0.7,
                }}>{project.category ?? "project"}</span>
            </div>
            {/* Hover overlay with icons */}
            <div style={{
                position: "absolute", inset: 0,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                background: "rgba(5,5,15,0.6)", backdropFilter: "blur(4px)",
                opacity: hov ? 1 : 0, transition: "opacity 0.18s ease",
                pointerEvents: hov ? "auto" : "none",
            }}>
                {!sortDisabled && (
                    <button className="sortable-item-key" title="Drag" style={imgIconBtn({ cursor: "grab" })}>
                        <GripVertical size={15} />
                    </button>
                )}
                <Link to={`/dashboard/projects/${project.id}`}>
                    <button title="Edit" style={imgIconBtn()}><Pencil size={15} /></button>
                </Link>
                <button title={project.isVisible ? "Hide" : "Show"} style={imgIconBtn()} onClick={() => onToggleVisible(project)}>
                    {project.isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button
                    title={project.featured ? "Unfeature" : "Feature"}
                    style={imgIconBtn({ color: project.featured ? "#fbbf24" : undefined, borderColor: project.featured ? "rgba(251,191,36,0.5)" : undefined })}
                    onClick={() => onToggleFeatured(project)}
                >
                    <Star size={15} fill={project.featured ? "currentColor" : "none"} />
                </button>
                {project.liveUrl && (
                    <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                        <button title="Live" style={imgIconBtn()}><ArrowUpRight size={15} /></button>
                    </a>
                )}
                <button title="Delete" style={imgIconBtn({ color: "#f87171", borderColor: "rgba(248,113,113,0.35)" })} onClick={() => onDelete(project)}>
                    <Trash2 size={15} />
                </button>
            </div>
        </div>
    );
}

// ── ProjectCard ───────────────────────────────────────────────────────────────
function ProjectCard({ project, sortDisabled, onToggleVisible, onToggleFeatured, onDelete }) {
    const techStack = Array.isArray(project.techStack) ? project.techStack : [];
    const metrics = project.metrics && typeof project.metrics === "object" ? project.metrics : null;
    const visibleTech = techStack.slice(0, 3);
    const extraTech = techStack.length - visibleTech.length;
    const catStyle = getCatStyle(project.category);

    const formattedDate = project.completionDate
        ? new Date(project.completionDate).toLocaleDateString("en-US", { year: "numeric", month: "short" })
        : project.createdAt
            ? new Date(project.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short" })
            : null;

    return (
        <Card
            hoverable
            muted={!project.isVisible}
            glow={project.featured}
            status={project.featured ? "gold" : project.isVisible ? "success" : undefined}
            floatBadge={project.featured ? (
                <>

                    <Button
                        variant="gradient-gold"
                        size="sm"
                        leftIcon={<Star size={20} fill="currentColor" />}
                        pill
                        compact
                    >
                        Featured
                    </Button>

                </>
            ) : null}

            image={project.thumbnailUrl || undefined}
            imageAspect="16-9"
            imageAlt={project.title}

            /* ── Image hover: icon-only action buttons ── */
            imageActions={
                <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                    {!sortDisabled && (
                        <button
                            className="sortable-item-key"
                            title="Drag to reorder"
                            style={imgIconBtn({ cursor: "grab" })}
                        >
                            <GripVertical size={15} />
                        </button>
                    )}
                    <Link to={`/dashboard/projects/${project.id}`}>
                        <button title="Edit" style={imgIconBtn()}>
                            <Pencil size={15} />
                        </button>
                    </Link>
                    <button
                        title={project.isVisible ? "Hide" : "Show"}
                        style={imgIconBtn()}
                        onClick={() => onToggleVisible(project)}
                    >
                        {project.isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                        title={project.featured ? "Remove featured" : "Mark featured"}
                        style={imgIconBtn({ color: project.featured ? "#fbbf24" : undefined, borderColor: project.featured ? "rgba(251,191,36,0.5)" : undefined })}
                        onClick={() => onToggleFeatured(project)}
                    >
                        <Star size={15} fill={project.featured ? "currentColor" : "none"} />
                    </button>
                    {project.liveUrl && (
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                            <button title="Live" style={imgIconBtn()}><ArrowUpRight size={15} /></button>
                        </a>
                    )}
                    <button
                        title="Delete"
                        style={imgIconBtn({ color: "#f87171", borderColor: "rgba(248,113,113,0.35)" })}
                        onClick={() => onDelete(project)}
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            }

            title={
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {project.category && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", justifyContent: "center",
                            width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                            background: catStyle.bg, color: catStyle.color, border: `1px solid ${catStyle.border}`,
                        }}>
                            <Layers size={12} />
                        </span>
                    )}
                    <Heading as="h3" size="sm">{project.title}</Heading>
                </span>
            }

            footerMeta={
                formattedDate ? (
                    <span style={{
                        display: "flex", alignItems: "center", gap: 4,
                        fontSize: 11, color: "var(--color-text-muted, #64748b)",
                    }}>
                        <CalendarDays size={11} /> {formattedDate}
                    </span>
                ) : null
            }
            footerActions={
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    {project.repoUrl && (
                        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                            <button title="Source Code" style={footerIconBtn}><GitBranch size={13} /></button>
                        </a>
                    )}
                    {project.liveUrl && (
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                            <button title="Live Preview" style={footerIconBtn}><Globe size={13} /></button>
                        </a>
                    )}
                    {project.isProtected && (
                        <button title="Password Protected" style={footerIconBtn}><Lock size={13} /></button>
                    )}
                </div>
            }
        >
            {/* Placeholder when no thumbnail — with hover actions */}
            {!project.thumbnailUrl && (
                <PlaceholderWithHover
                    catStyle={catStyle}
                    project={project}
                    sortDisabled={sortDisabled}
                    onToggleVisible={onToggleVisible}
                    onToggleFeatured={onToggleFeatured}
                    onDelete={onDelete}
                />
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {/* Category + Visibility row */}
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    {project.category && (
                        <Badge variant="secondary" size="sm" icon={<Layers size={10} />} pill>
                            {project.category}
                        </Badge>
                    )}
                    <Badge
                        variant={project.isVisible ? "solid-success" : "neutral"}
                        size="sm"
                        pill
                        dot
                        dotAnimation={project.isVisible ? "live" : undefined}
                    >
                        {project.isVisible ? "Public" : "Hidden"}
                    </Badge>
                </div>
                {(project.clientName || project.projectType) && (
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                        {project.clientName && (
                            <span style={{
                                display: "inline-flex", alignItems: "center", gap: 5,
                                padding: "2px 8px", borderRadius: 6, fontSize: 11,
                                background: "rgba(148,163,184,0.06)", border: "1px solid rgba(148,163,184,0.12)",
                            }}>
                                <Briefcase size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                                <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Client</span>
                                <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.clientName}</span>
                            </span>
                        )}
                        {project.projectType && (
                            <span style={{
                                display: "inline-flex", alignItems: "center", gap: 5,
                                padding: "2px 8px", borderRadius: 6, fontSize: 11,
                                background: "rgba(52,211,153,0.07)", border: "1px solid rgba(52,211,153,0.15)",
                            }}>
                                <span style={{ color: "#64748b", fontWeight: 500 }}>Type</span>
                                <span style={{ color: "#34d399", fontWeight: 600 }}>{project.projectType}</span>
                            </span>
                        )}
                    </div>
                )}
                {(project.role || project.duration) && (
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                        {project.role && (
                            <span style={{
                                display: "inline-flex", alignItems: "center", gap: 5,
                                padding: "2px 8px", borderRadius: 6, fontSize: 11,
                                background: "rgba(148,163,184,0.06)", border: "1px solid rgba(148,163,184,0.12)",
                            }}>
                                <User size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                                <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Role</span>
                                <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.role}</span>
                            </span>
                        )}
                        {project.duration && (
                            <span style={{
                                display: "inline-flex", alignItems: "center", gap: 5,
                                padding: "2px 8px", borderRadius: 6, fontSize: 11,
                                background: "rgba(148,163,184,0.06)", border: "1px solid rgba(148,163,184,0.12)",
                            }}>
                                <Timer size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                                <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Duration</span>
                                <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.duration}</span>
                            </span>
                        )}
                    </div>
                )}
                {metrics && Object.keys(metrics).length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
                        <span style={{ fontSize: 10, fontWeight: 600, color: "var(--color-text-muted, #64748b)", textTransform: "uppercase", letterSpacing: "0.06em", marginRight: 2 }}>
                            Metrics
                        </span>
                        {Object.entries(metrics).slice(0, 3).map(([k, v]) => (
                            <span key={k} style={{
                                display: "inline-flex", alignItems: "center", gap: 4,
                                padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                                background: "rgba(251,191,36,0.08)", color: "#fbbf24",
                                border: "1px solid rgba(251,191,36,0.18)",
                            }}>
                                <BarChart2 size={10} />
                                <span style={{ opacity: 0.7, textTransform: "capitalize" }}>{k}:</span> {v}
                            </span>
                        ))}
                    </div>
                )}
                {/* Tech stack badges */}
                {(visibleTech.length > 0 || extraTech > 0) && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center", marginTop: 2 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, color: "var(--color-text-muted, #64748b)", textTransform: "uppercase", letterSpacing: "0.06em", marginRight: 2 }}>
                            Stack
                        </span>
                        {visibleTech.map((t, i) => (
                            <span key={t + i} style={{
                                display: "inline-flex", alignItems: "center",
                                padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                                background: "rgba(127,119,221,0.12)", color: "var(--color-primary, #7c6ee4)",
                                border: "1px solid rgba(127,119,221,0.18)",
                            }}>{t}</span>
                        ))}
                        {extraTech > 0 && (
                            <span style={{
                                padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                                background: "rgba(148,163,184,0.08)", color: "var(--color-text-muted, #64748b)",
                                border: "1px solid rgba(148,163,184,0.14)",
                            }}>+{extraTech}</span>
                        )}
                    </div>
                )}
                {project.viewCount > 0 && (
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--color-text-muted, #64748b)" }}>
                        <Eye size={11} /> {project.viewCount.toLocaleString()} views
                    </div>
                )}
            </div>
        </Card>
    );
}

// ── ProjectRowCard ────────────────────────────────────────────────────────────
function ProjectRowCard({ project, sortDisabled, onToggleVisible, onToggleFeatured, onDelete }) {
    const techStack = Array.isArray(project.techStack) ? project.techStack : [];
    const metrics = project.metrics && typeof project.metrics === "object" ? project.metrics : null;
    const visibleTech = techStack.slice(0, 4);
    const extraTech = techStack.length - visibleTech.length;
    const catStyle = getCatStyle(project.category);

    const formattedDate = project.completionDate
        ? new Date(project.completionDate).toLocaleDateString("en-US", { year: "numeric", month: "short" })
        : project.createdAt
            ? new Date(project.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short" })
            : null;

    return (
        <div style={{
            display: "flex", alignItems: "stretch",
            background: "var(--color-surface, #111118)",
            border: `1px solid ${project.featured ? "rgba(251,191,36,0.28)" : "var(--color-border, rgba(255,255,255,0.07))"}`,
            borderLeft: `3px solid ${project.featured ? "#fbbf24" : project.isVisible ? "#34d399" : "rgba(100,116,139,0.25)"}`,
            borderRadius: 14, overflow: "hidden",
            opacity: project.isVisible ? 1 : 0.62,
            transition: "box-shadow 0.18s",
        }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 24px rgba(0,0,0,0.28)"}
            onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
        >
            {/* ── Thumbnail — fixed 16:9 ratio, 180px wide ── */}
            <div style={{ position: "relative", flexShrink: 0, width: 180, aspectRatio: "16/9", alignSelf: "center" }}>
                {project.thumbnailUrl ? (
                    <img
                        src={project.thumbnailUrl}
                        alt={project.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                ) : (
                    <div style={{
                        width: "100%", height: "100%",
                        display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6,
                        background: `linear-gradient(135deg, ${catStyle.bg.replace("0.13)", "0.22)")} 0%, rgba(10,10,20,0.7) 100%)`,
                        position: "relative", overflow: "hidden",
                    }}>
                        <div style={{
                            position: "absolute", inset: 0,
                            backgroundImage: `linear-gradient(${catStyle.color}18 1px, transparent 1px), linear-gradient(90deg, ${catStyle.color}18 1px, transparent 1px)`,
                            backgroundSize: "20px 20px",
                        }} />
                        <div style={{
                            position: "relative", zIndex: 1, width: 36, height: 36, borderRadius: 9,
                            background: catStyle.bg, border: `1.5px solid ${catStyle.border}`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: catStyle.color, boxShadow: `0 0 14px ${catStyle.color}28`,
                        }}><Layers size={16} /></div>
                        <span style={{
                            position: "relative", zIndex: 1,
                            fontSize: 8, fontWeight: 700, letterSpacing: "0.1em",
                            color: catStyle.color, textTransform: "uppercase", opacity: 0.6,
                        }}>{project.category ?? "project"}</span>
                    </div>
                )}
                {/* Featured pip */}
                {project.featured && (
                    <div style={{
                        position: "absolute", top: 6, left: 6,
                        display: "inline-flex", alignItems: "center", gap: 3,
                        padding: "2px 6px", borderRadius: 999,
                        background: "#fbbf24", color: "#0f172a",
                        fontSize: 8, fontWeight: 700, letterSpacing: "0.05em",
                    }}>
                        <Star size={7} fill="currentColor" /> Featured
                    </div>
                )}
            </div>

            {/* ── Content ── */}
            <div style={{ flex: 1, minWidth: 0, padding: "14px 16px 14px 14px", display: "flex", flexDirection: "column", gap: 10 }}>

                {/* Row 1: drag handle + title + actions */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    {!sortDisabled && (
                        <button
                            className="sortable-item-key"
                            title="Drag to reorder"
                            style={{
                                display: "inline-flex", alignItems: "center", justifyContent: "center",
                                width: 20, height: 20, borderRadius: 5, flexShrink: 0, marginTop: 3,
                                border: "none", background: "transparent",
                                color: "var(--color-text-muted, #64748b)", cursor: "grab",
                            }}
                        >
                            <GripVertical size={13} />
                        </button>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <Heading as="h3" size="sm" style={{
                            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        }}>{project.title}</Heading>
                        {project.shortDesc && (
                            <Text size="sm" color="muted" style={{
                                marginTop: 3,
                                overflow: "hidden", textOverflow: "ellipsis",
                                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                                whiteSpace: "normal",
                            }}>{project.shortDesc}</Text>
                        )}
                    </div>
                    {/* Action buttons — icon-only */}
                    <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, paddingTop: 1 }}>
                        <ButtonGroup>
                            <Link to={`/dashboard/projects/${project.id}`} style={{ display: "contents" }}>
                                <Button variant="outline" size="xs" leftIcon={<Pencil size={12} />} title="Edit" />
                            </Link>
                            <Button variant="outline" size="xs"
                                leftIcon={project.isVisible ? <EyeOff size={12} /> : <Eye size={12} />}
                                title={project.isVisible ? "Hide" : "Show"}
                                onClick={() => onToggleVisible(project)}
                            />
                            <Button variant="outline" size="xs"
                                leftIcon={<Star size={12} fill={project.featured ? "currentColor" : "none"} />}
                                title={project.featured ? "Unfeature" : "Feature"}
                                onClick={() => onToggleFeatured(project)}
                                style={project.featured ? { color: "#fbbf24", borderColor: "rgba(251,191,36,0.4)" } : {}}
                            />
                            <Button variant="outline" size="xs"
                                leftIcon={<Trash2 size={12} />}
                                title="Delete"
                                onClick={() => onDelete(project)}
                                style={{ color: "#f87171", borderColor: "rgba(248,113,113,0.3)" }}
                            />
                        </ButtonGroup>
                    </div>
                </div>

                {/* Divider */}
                <div style={{ height: 1, background: "rgba(148,163,184,0.08)", marginLeft: sortDisabled ? 0 : 28 }} />

                {/* Row 2: meta info — labeled chips */}
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginLeft: sortDisabled ? 0 : 28 }}>
                    {/* Status */}
                    {project.category && (
                        <Badge variant="secondary" size="xs" icon={<Layers size={9} />} pill>
                            {project.category}
                        </Badge>
                    )}
                    <Badge
                        variant={project.isVisible ? "solid-success" : "neutral"}
                        size="xs" pill dot
                        dotAnimation={project.isVisible ? "live" : undefined}
                    >
                        {project.isVisible ? "Public" : "Hidden"}
                    </Badge>

                    {/* Labeled meta items */}
                    {project.clientName && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", gap: 5,
                            padding: "2px 8px", borderRadius: 6, fontSize: 11,
                            background: "rgba(148,163,184,0.06)",
                            border: "1px solid rgba(148,163,184,0.12)",
                        }}>
                            <Briefcase size={10} style={{ color: "var(--color-text-muted, #64748b)", flexShrink: 0 }} />
                            <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Client</span>
                            <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.clientName}</span>
                        </span>
                    )}
                    {project.projectType && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", gap: 5,
                            padding: "2px 8px", borderRadius: 6, fontSize: 11,
                            background: "rgba(52,211,153,0.07)",
                            border: "1px solid rgba(52,211,153,0.15)",
                        }}>
                            <span style={{ color: "#64748b", fontWeight: 500 }}>Type</span>
                            <span style={{ color: "#34d399", fontWeight: 600 }}>{project.projectType}</span>
                        </span>
                    )}
                    {project.role && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", gap: 5,
                            padding: "2px 8px", borderRadius: 6, fontSize: 11,
                            background: "rgba(148,163,184,0.06)",
                            border: "1px solid rgba(148,163,184,0.12)",
                        }}>
                            <User size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                            <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Role</span>
                            <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.role}</span>
                        </span>
                    )}
                    {project.duration && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", gap: 5,
                            padding: "2px 8px", borderRadius: 6, fontSize: 11,
                            background: "rgba(148,163,184,0.06)",
                            border: "1px solid rgba(148,163,184,0.12)",
                        }}>
                            <Timer size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                            <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Duration</span>
                            <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.duration}</span>
                        </span>
                    )}
                    {formattedDate && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", gap: 5,
                            padding: "2px 8px", borderRadius: 6, fontSize: 11,
                            background: "rgba(148,163,184,0.06)",
                            border: "1px solid rgba(148,163,184,0.12)",
                        }}>
                            <CalendarDays size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                            <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Completed</span>
                            <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{formattedDate}</span>
                        </span>
                    )}
                    {project.viewCount > 0 && (
                        <span style={{
                            display: "inline-flex", alignItems: "center", gap: 5,
                            padding: "2px 8px", borderRadius: 6, fontSize: 11,
                            background: "rgba(148,163,184,0.06)",
                            border: "1px solid rgba(148,163,184,0.12)",
                        }}>
                            <Eye size={10} style={{ color: "#64748b", flexShrink: 0 }} />
                            <span style={{ color: "var(--color-text-muted, #64748b)", fontWeight: 500 }}>Views</span>
                            <span style={{ color: "var(--color-text-primary, #f1f5f9)", fontWeight: 600 }}>{project.viewCount.toLocaleString()}</span>
                        </span>
                    )}
                </div>

                {/* Row 3: tech stack + metrics + quick links */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center", marginLeft: sortDisabled ? 0 : 28 }}>
                    {/* Tech label */}
                    {visibleTech.length > 0 && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: "var(--color-text-muted, #64748b)", textTransform: "uppercase", letterSpacing: "0.06em", marginRight: 2 }}>
                            Stack
                        </span>
                    )}
                    {visibleTech.map((t, i) => (
                        <Badge key={t + i} variant="info" size="xs" pill={false}>{t}</Badge>
                    ))}
                    {extraTech > 0 && (
                        <Badge variant="neutral" size="xs">+{extraTech}</Badge>
                    )}

                    {/* Metrics */}
                    {metrics && Object.keys(metrics).length > 0 && (
                        <span style={{ width: 1, height: 12, background: "rgba(148,163,184,0.15)", display: "inline-block", margin: "0 4px" }} />
                    )}
                    {metrics && Object.entries(metrics).slice(0, 3).map(([k, v]) => (
                        <Badge key={k} variant="warning" size="xs" icon={<BarChart2 size={9} />}>
                            <span style={{ opacity: 0.75, textTransform: "capitalize" }}>{k}:</span> {v}
                        </Badge>
                    ))}

                    {/* Quick links pushed right */}
                    {(project.repoUrl || project.liveUrl) && (
                        <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
                            {project.repoUrl && (
                                <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                                    <button title="Source" style={footerIconBtn}><GitBranch size={12} /></button>
                                </a>
                            )}
                            {project.liveUrl && (
                                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                                    <button title="Live" style={footerIconBtn}><Globe size={12} /></button>
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── RenderProjects ────────────────────────────────────────────────────────────
function RenderProjects({ projects, viewMode, onSortEnd, sortDisabled, sortResetKey, onToggleVisible, onToggleFeatured, onDelete }) {
    const sharedProps = { sortDisabled, onToggleVisible, onToggleFeatured, onDelete };

    const sortableStyle = viewMode === "list"
        ? { display: "flex", flexDirection: "column", gap: 8 }
        : {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 16,
            alignItems: "stretch",
        };

    return (
        <Sortable
            key={sortResetKey}
            items={projects}
            keepSorted
            dragTrigger="handle"
            disabled={sortDisabled}
            onSortEnd={onSortEnd}
            style={sortableStyle}
        >
            {(project) => (
                <div key={project.id} className="sortable-item">
                    {viewMode === "list"
                        ? <ProjectRowCard project={project} {...sharedProps} />
                        : <ProjectCard project={project} {...sharedProps} />
                    }
                </div>
            )}
        </Sortable>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProjectsPage() {
    const { projects: loaderProjects = [] } = useLoaderData();
    const toast = useToast();

    const toggleFetcher = useFetcher();
    const featuredFetcher = useFetcher();
    const orderFetcher = useFetcher();
    const deleteFetcher = useFetcher();

    // ── Optimistic local state ─────────────────────────────────────────────────
    const [localProjects, setLocalProjects] = useState(loaderProjects);
    const [deletingProject, setDeletingProject] = useState(null);

    // Sync when loader revalidates (after server confirms)
    // We keep local state leading so UI is instant
    const [search, setSearch] = useState("");
    const [visibilityFilter, setVisibilityFilter] = useState("all");
    const [activeCategory, setActiveCategory] = useState("all");
    const [viewMode, setViewMode] = useState("grid");
    const [sortedIds, setSortedIds] = useState(null);
    const [sortResetKey, setSortResetKey] = useState(0);

    const isSortDirty = sortedIds !== null;
    const isReordering = orderFetcher.state !== "idle";
    const isDeleting = deleteFetcher.state !== "idle";

    // ── Toggle handlers (optimistic) ──────────────────────────────────────────
    const handleToggleVisible = (project) => {
        const next = !project.isVisible;
        // Optimistic update
        setLocalProjects(prev =>
            prev.map(p => p.id === project.id ? { ...p, isVisible: next } : p)
        );
        toggleFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_VISIBLE, id: project.id, isVisible: next }),
            { method: "post" }
        );
    };

    const handleToggleFeatured = (project) => {
        const next = !project.featured;
        // Optimistic update
        setLocalProjects(prev =>
            prev.map(p => p.id === project.id ? { ...p, featured: next } : p)
        );
        featuredFetcher.submit(
            toFormData({ intent: INTENT.TOGGLE_FEATURED, id: project.id, featured: next }),
            { method: "post" }
        );
    };

    // ── Fetcher responses ──────────────────────────────────────────────────────
    useFetcherResponse(toggleFetcher, {
        onSuccess: ({ data }) => {
            // Server confirmed — sync local state with server value
            setLocalProjects(prev =>
                prev.map(p => p.id === data.project.id ? { ...p, isVisible: data.project.isVisible } : p)
            );
            toast.show({
                title: "Updated",
                message: `Project is now ${data.project.isVisible ? "visible" : "hidden"}.`,
                variant: "success",
            });
        },
        onError: ({ data }) => {
            // Rollback optimistic update
            setLocalProjects(loaderProjects);
            toast.show({ title: "Error", message: data.error, variant: "error" });
        },
    });

    useFetcherResponse(featuredFetcher, {
        onSuccess: ({ data }) => {
            setLocalProjects(prev =>
                prev.map(p => p.id === data.project.id ? { ...p, featured: data.project.featured } : p)
            );
            toast.show({
                title: "Updated",
                message: `Project ${data.project.featured ? "marked as featured" : "removed from featured"}.`,
                variant: "success",
            });
        },
        onError: ({ data }) => {
            setLocalProjects(loaderProjects);
            toast.show({ title: "Error", message: data.error, variant: "error" });
        },
    });

    useFetcherResponse(orderFetcher, {
        onSuccess: () => {
            setSortedIds(null);
            toast.show({ title: "Saved", message: "Project order updated.", variant: "success" });
        },
        onError: ({ data }) =>
            toast.show({ title: "Error", message: data.error, variant: "error" }),
    });

    // ── Sort handlers ──────────────────────────────────────────────────────────
    const handleSortEnd = ({ sortedList }) => {
        setSortedIds(sortedList.map(p => p.id));
    };

    const submitOrder = () => {
        if (!sortedIds) return;
        orderFetcher.submit(
            toFormData({ intent: INTENT.UPDATE_ORDER, sortedIds: JSON.stringify(sortedIds) }),
            { method: "post" }
        );
    };

    const discardOrder = () => {
        setSortedIds(null);
        setLocalProjects(loaderProjects);
        // Force Sortable to remount so its internal list resets to loaderProjects order
        setSortResetKey(k => k + 1);
    };

    // ── Delete handlers ──────────────────────────────────────────────────────
    const confirmDelete = () => {
        if (!deletingProject?.id) return;
        deleteFetcher.submit(
            toFormData({ intent: "delete_project", id: deletingProject.id }),
            { method: "post" }
        );
    };
    const closeDeleteModal = () => { if (isDeleting) return; setDeletingProject(null); };

    useFetcherResponse(deleteFetcher, {
        onSuccess: ({ data }) => {
            setLocalProjects(prev => prev.filter(p => p.id !== data.deletedId));
            setDeletingProject(null);
            toast.show({ title: "Deleted", message: "Project deleted successfully.", variant: "success" });
        },
        onError: ({ data }) =>
            toast.show({ title: "Error", message: data.error, variant: "error" }),
    });

    // ── Derived ────────────────────────────────────────────────────────────────
    const categories = useMemo(() =>
        [...new Set(localProjects.map(p => p.category).filter(Boolean))],
        [localProjects]
    );

    const isFiltered = visibilityFilter !== "all" || activeCategory !== "all" || search.trim() !== "";

    const filtered = useMemo(() => localProjects.filter(p => {
        const q = search.toLowerCase().trim();
        const matchesSearch =
            !q ||
            p.title?.toLowerCase().includes(q) ||
            p.shortDesc?.toLowerCase().includes(q) ||
            (Array.isArray(p.techStack) && p.techStack.some(t => t?.toLowerCase().includes(q))) ||
            (Array.isArray(p.tags) && p.tags.some(t => t?.toLowerCase().includes(q)));

        const matchesVis =
            visibilityFilter === "all" ||
            (visibilityFilter === "visible" && p.isVisible) ||
            (visibilityFilter === "hidden" && !p.isVisible) ||
            (visibilityFilter === "featured" && p.featured);

        const matchesCat = activeCategory === "all" || p.category === activeCategory;

        return matchesSearch && matchesVis && matchesCat;
    }), [localProjects, search, visibilityFilter, activeCategory]);

    const total = localProjects.length;
    const totalVisible = localProjects.filter(p => p.isVisible).length;
    const totalHidden = total - totalVisible;
    const totalFeatured = localProjects.filter(p => p.featured).length;

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Projects"
                    subtitle="Manage your portfolio projects and case studies"
                    badges={<Badge>{total} Total</Badge>}
                    actions={
                        <Button href='/dashboard/projects/new' size="md" leftIcon={<Plus />}>New Project</Button>
                    }
                />
            </div>

            <div className="max-w-6xl mx-auto">

                {/* ── Search & filters ── */}
                <div className="flex flex-col gap-3 mb-5">
                    <SearchField
                        value={search}
                        setValue={setSearch}
                        debounce={300}
                        placeholder="Search title, tech, tags…"
                    />

                    <div className="flex items-center gap-2 flex-wrap">
                        {/* <span className="text-xs text-slate-500 w-16 shrink-0">Status</span> */}
                        <Text size="xs" color="muted" as='span'>Status</Text>
                        {[
                            { value: "all", label: "All" },
                            { value: "visible", label: "Visible", icon: <Eye size={12} /> },
                            { value: "hidden", label: "Hidden", icon: <EyeOff size={12} /> },
                            { value: "featured", label: "Featured", icon: <Star size={12} /> },
                        ].map(opt => (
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

                        {categories.length > 0 && (
                            <>
                                {/* <span className="text-xs text-slate-500 w-16 shrink-0 ml-2">Category</span> */}
                                <Text size="xs" color="muted" className="ml-auto" as={'span'}>Category</Text>
                                <Button
                                    onClick={() => setActiveCategory("all")}
                                    variant={activeCategory === "all" ? "outline" : "secondary"}
                                    size="sm"
                                >All</Button>
                                {categories.map(cat => {
                                    const cs = getCatStyle(cat);
                                    return (
                                        <button
                                            key={cat}
                                            onClick={() => setActiveCategory(prev => prev === cat ? "all" : cat)}
                                            style={{
                                                padding: "4px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600,
                                                letterSpacing: "0.04em", cursor: "pointer", border: "1px solid",
                                                borderColor: activeCategory === cat ? cs.border : "rgba(148,163,184,0.18)",
                                                background: activeCategory === cat ? cs.bg : "transparent",
                                                color: activeCategory === cat ? cs.color : "var(--color-text-muted, #64748b)",
                                                textTransform: "uppercase", transition: "all 0.12s ease",
                                            }}
                                        >
                                            {cat}
                                        </button>
                                    );
                                })}
                            </>
                        )}

                        {/* View toggle */}
                        <div className="ml-auto flex items-center gap-1" style={{
                            background: "var(--color-surface-2, #1e1e2e)",
                            borderRadius: 8, padding: 2,
                            border: "1px solid var(--color-border, rgba(255,255,255,0.08))",
                        }}>
                            <Button
                                variant={viewMode === "grid" ? "outline" : "ghost"}
                                size="sm" leftIcon={<LayoutGrid size={13} />}
                                onClick={() => setViewMode("grid")} title="Grid view"
                            />
                            <Button
                                variant={viewMode === "list" ? "outline" : "ghost"}
                                size="sm" leftIcon={<List size={13} />}
                                onClick={() => setViewMode("list")} title="List view"
                            />
                        </div>
                    </div>
                </div>

                {/* ── SaveBar ── */}
                <SaveBar
                    visible={isSortDirty}
                    position="bottom-center"
                    message="You've reordered the projects"
                    actions={
                        <ButtonGroup>
                            <Button variant="secondary" onClick={discardOrder}>Discard</Button>
                            <Button
                                leftIcon={<Save />}
                                loading={isReordering}
                                disabled={isReordering || isFiltered}
                                onClick={submitOrder}
                            >
                                Save Order
                            </Button>
                        </ButtonGroup>
                    }
                />

                {/* ── Stats ── */}
                <BadgeGroup gap={4}>
                    <Badge variant="gradient-ocean">Total: {total}</Badge>
                    <Badge variant="gradient-rainbow">Visible: {totalVisible}</Badge>
                    <Badge variant="gradient-fire">Hidden: {totalHidden}</Badge>
                    <Badge variant="gradient-gold">Featured: {totalFeatured}</Badge>
                    <Badge variant="gradient">Showing: {filtered.length}</Badge>
                </BadgeGroup>

                <br /><br />

                {/* ── Empty state ── */}
                {filtered.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "64px 0", color: "var(--color-text-muted, #64748b)" }}>
                        <div style={{
                            width: 56, height: 56, borderRadius: 14, margin: "0 auto 16px",
                            background: "rgba(127,119,221,0.10)", border: "1px solid rgba(127,119,221,0.2)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: "var(--color-primary, #7c6ee4)",
                        }}>
                            <Layers size={26} />
                        </div>
                        <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 6, color: "var(--color-text-primary, #f1f5f9)" }}>
                            No projects found
                        </p>
                        <p style={{ fontSize: 13, opacity: 0.7, marginBottom: 24 }}>
                            {search ? "Try a different search term" : "Create your first project to get started"}
                        </p>
                        <Link to="/dashboard/projects/new">
                            <Button leftIcon={<Plus />}>New Project</Button>
                        </Link>
                    </div>
                ) : (
                    <RenderProjects
                        projects={filtered}
                        viewMode={viewMode}
                        onSortEnd={handleSortEnd}
                        sortDisabled={isFiltered}
                        sortResetKey={sortResetKey}
                        onToggleVisible={handleToggleVisible}
                        onToggleFeatured={handleToggleFeatured}
                        onDelete={setDeletingProject}
                    />
                )}
            </div>

            {/* ── DELETE CONFIRM MODAL ── */}
            <Modal
                open={!!deletingProject}
                title="Delete this Project?"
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
                            leftIcon={<Trash2 />}
                            onClick={confirmDelete}
                            variant="danger"
                        >
                            Delete
                        </Button>
                    </>
                }
            >
                <Text color="#c3c2ed">You are about to permanently delete this project. This action can't be undone.</Text>
                {deletingProject && (
                    <div style={{ marginTop: 12 }}>
                        <Card
                            title={
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                    {deletingProject.category && (
                                        <span style={{
                                            display: "inline-flex", alignItems: "center", justifyContent: "center",
                                            width: 20, height: 20, borderRadius: 5, flexShrink: 0,
                                            background: getCatStyle(deletingProject.category).bg,
                                            color: getCatStyle(deletingProject.category).color,
                                            border: `1px solid ${getCatStyle(deletingProject.category).border}`,
                                        }}>
                                            <Layers size={11} />
                                        </span>
                                    )}
                                    <Heading as="h4" size="xs">{deletingProject.title}</Heading>
                                </span>
                            }
                            subtitle={deletingProject.shortDesc}
                            footer={
                                <BadgeGroup gap={4}>
                                    {deletingProject.category && (
                                        <Badge variant="secondary" size="sm" pill>{deletingProject.category}</Badge>
                                    )}
                                    <Badge
                                        variant={deletingProject.isVisible ? "solid-success" : "neutral"}
                                        size="sm"
                                        pill
                                    >
                                        {deletingProject.isVisible ? "Public" : "Hidden"}
                                    </Badge>
                                    {deletingProject.featured && (
                                        <Badge variant="gradient-gold" size="sm" pill>
                                            <Star size={9} /> Featured
                                        </Badge>
                                    )}
                                </BadgeGroup>
                            }
                        />
                    </div>
                )}
            </Modal>
        </div>
    );
}