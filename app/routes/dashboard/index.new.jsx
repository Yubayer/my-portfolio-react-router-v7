/**
 * @fileoverview Dashboard Home — /dashboard
 *
 * Layout (top → bottom):
 *   1. Greeting + system badge
 *   2. Primary stats row   — Projects | Skills | Experience | Blog Posts | Messages  (5 cards)
 *   3. Secondary stats row — Testimonials | FAQ | Pricing | Education | Comments     (5 cards)
 *   4. Recent Messages (2/3) + Admin Account (1/3)
 *   5. Quick Actions (1/2)  + Recent Activity (1/2)
 *   6. Top Projects table   + Recent Blog Posts table
 */

import { Link, redirect } from "react-router";
import { useLoaderData } from "react-router";
import { prisma } from "@/db.server";
import { requireAdmin } from "@/auth.server";
import { formatDistanceToNow } from "date-fns";
import {
    FolderKanban, Layers, Briefcase, GraduationCap,
    FileText, MessageSquare, Quote, HelpCircle, DollarSign,
    Plus, PenSquare, Star, Settings, ArrowRight,
    Activity, Mail, Shield, Zap, Eye, AlertCircle,
    TrendingUp, MessageCircle,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";

/* ═══════════════════════════════════════════════════════════════════════════
   LOADER
═══════════════════════════════════════════════════════════════════════════ */

export async function loader({ request }) {
    /* requireAdmin → { adminId, email, name, csrf, expiresAt } */
    const session = await requireAdmin(request);

    /* Fetch real admin record from DB */
    const admin = await prisma.admin.findUnique({
        where: { id: session.adminId },
        select: { id: true, name: true, email: true, createdAt: true },
    });
    // if (!admin) throw redirect("/dashboard/login");

    const [
        projectCount, featuredProjectCount, totalProjectViews,
        skillCount, highlightedSkillCount,
        experienceCount, currentRoleCount,
        educationCount,
        publishedBlogCount, draftBlogCount,
        pendingCommentCount, totalCommentCount, blogViewsAgg,
        totalConversations, unreadConversations, openConversations,
        testimonialCount, featuredTestimonialCount,
        faqCount, pricingCount, subscriberCount,
        recentConversations, recentActivity, topProjects, recentBlogs,
    ] = await Promise.all([

        /* projects */
        prisma.project.count(),
        prisma.project.count({ where: { featured: true } }),
        prisma.projectView.count(),

        /* skills */
        prisma.skill.count(),
        prisma.skill.count({ where: { isHighlighted: true } }),

        /* experience */
        prisma.experience.count(),
        prisma.experience.count({ where: { isCurrent: true } }),

        /* education */
        prisma.education.count(),

        /* blog */
        prisma.blogPost.count({ where: { status: "published" } }),
        prisma.blogPost.count({ where: { status: "draft" } }),
        prisma.comment.count({ where: { isApproved: false, isSpam: false } }),
        prisma.comment.count(),
        prisma.blogPost.aggregate({ _sum: { viewCount: true } }),

        /* messages */
        prisma.conversation.count(),
        prisma.conversation.count({ where: { isRead: false } }),
        prisma.conversation.count({ where: { status: "open" } }),

        /* testimonials */
        prisma.testimonial.count(),
        prisma.testimonial.count({ where: { isFeatured: true } }),

        /* misc */
        prisma.faqItem.count(),
        prisma.pricingPlan.count({ where: { isVisible: true } }),
        prisma.subscriber.count({ where: { isConfirmed: true } }),

        /* recent conversations (5) */
        prisma.conversation.findMany({
            take: 5, orderBy: { lastMessageAt: "desc" },
            include: { messages: { take: 1, orderBy: { createdAt: "desc" }, where: { isDeleted: false } } },
        }),

        /* audit log (8) */
        prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: "desc" } }),

        /* top 5 projects by view count */
        prisma.project.findMany({
            take: 5, where: { isVisible: true }, orderBy: { viewCount: "desc" },
            select: { id: true, title: true, category: true, viewCount: true, featured: true, slug: true },
        }),

        /* 5 most recent published blog posts */
        prisma.blogPost.findMany({
            take: 5, where: { status: "published" }, orderBy: { publishedAt: "desc" },
            select: { id: true, title: true, viewCount: true, readTime: true, publishedAt: true, likes: true },
        }),
    ]);

    return {
        admin,
        stats: {
            /* row 1 — primary */
            projects: projectCount, featuredProjects: featuredProjectCount, projectViews: totalProjectViews,
            skills: skillCount, highlightedSkills: highlightedSkillCount,
            experience: experienceCount, currentRole: currentRoleCount,
            blogTotal: publishedBlogCount + draftBlogCount,
            publishedBlogs: publishedBlogCount, draftBlogs: draftBlogCount,
            totalBlogViews: blogViewsAgg._sum.viewCount ?? 0,
            messages: totalConversations, unreadMessages: unreadConversations, openConversations,

            /* row 2 — secondary */
            testimonials: testimonialCount, featuredTestimonials: featuredTestimonialCount,
            faqItems: faqCount, pricingPlans: pricingCount,
            education: educationCount,
            pendingComments: pendingCommentCount, totalComments: totalCommentCount,
            subscribers: subscriberCount,
        },
        recentConversations, recentActivity, topProjects, recentBlogs,
    };
}

/* ═══════════════════════════════════════════════════════════════════════════
   GLASS HOVER UTILITY
   Applied via JS handlers — avoids Tailwind JIT missing dynamic CSS vars.
═══════════════════════════════════════════════════════════════════════════ */

const BASE_STYLE = {
    background: "#13161f",
    borderColor: "#1c2035",
    boxShadow: "0 2px 16px rgba(0,0,0,0.45)",
    transition: "border-color 200ms ease, box-shadow 200ms ease, background 200ms ease",
};

const HOVER_STYLE = {
    borderColor: "rgba(212,168,83,0.45)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.55), 0 0 0 1px rgba(212,168,83,0.07), inset 0 1px 0 rgba(255,255,255,0.04)",
    background: "rgba(20,24,36,0.90)",
};

const onHover = (e) => Object.assign(e.currentTarget.style, HOVER_STYLE);
const offHover = (e) => Object.assign(e.currentTarget.style, BASE_STYLE);

/* ═══════════════════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════════════════ */

function initials(name = "") {
    return name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

function ago(date) {
    if (!date) return "—";
    return formatDistanceToNow(new Date(date), { addSuffix: true });
}

function fmtEvent(event = "") {
    return event.replace(/_/g, " ").replace(/\./g, " › ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function eventMeta(event = "") {
    const e = event.toLowerCase();
    if (e.includes("login")) return { Icon: Shield, color: "#3b82f6" };
    if (e.includes("project")) return { Icon: FolderKanban, color: "#a855f7" };
    if (e.includes("blog")) return { Icon: FileText, color: "#14b8a6" };
    if (e.includes("settings")) return { Icon: Settings, color: "#f59e0b" };
    if (e.includes("comment")) return { Icon: MessageCircle, color: "#22c55e" };
    if (e.includes("message")) return { Icon: Mail, color: "#ec4899" };
    if (e.includes("skill")) return { Icon: Zap, color: "#d4a853" };
    if (e.includes("logout")) return { Icon: Shield, color: "#6b7094" };
    return { Icon: Activity, color: "#6b7094" };
}

function blogSub(stats) {
    const p = [];
    if (stats.publishedBlogs) p.push(`${stats.publishedBlogs} published`);
    if (stats.draftBlogs) p.push(`${stats.draftBlogs} draft`);
    return p.join(" · ") || null;
}

/* ═══════════════════════════════════════════════════════════════════════════
   COMPONENTS
═══════════════════════════════════════════════════════════════════════════ */

/** Metric card — large (row 1) or compact (row 2) */
function StatCard({ icon: Icon, iconBg, iconColor, value, label, sub, subColor, href, size = "lg" }) {
    const pad = size === "lg" ? "p-5" : "p-4";
    const num = size === "lg" ? "text-[2rem]" : "text-2xl";
    const iSz = size === "lg" ? "w-11 h-11" : "w-9 h-9";
    const iIco = size === "lg" ? 21 : 17;

    const card = (
        <div
            className={`group rounded-2xl border cursor-pointer ${pad}`}
            style={BASE_STYLE}
            onMouseEnter={onHover}
            onMouseLeave={offHover}
        >
            <div className="flex items-start justify-between mb-4">
                <span
                    className={`inline-flex items-center justify-center rounded-xl ${iSz}`}
                    style={{ background: iconBg, color: iconColor }}
                >
                    <Icon size={iIco} />
                </span>
                {href && <ArrowRight size={13} style={{ color: "#3d4260", marginTop: 2 }} />}
            </div>

            <p className={`font-bold leading-none tabular-nums ${num} mb-1.5`} style={{ color: "#f0f2f8" }}>
                {(value ?? 0).toLocaleString()}
            </p>
            <p className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: "#6b7094" }}>
                {label}
            </p>
            {sub && (
                <p className="text-xs mt-1.5 font-medium" style={{ color: subColor ?? "#6b7094" }}>{sub}</p>
            )}
        </div>
    );

    return href ? <Link to={href} className="block h-full">{card}</Link> : card;
}

/** Quick action tile */
function ActionCard({ icon: Icon, iconColor, label, desc, href }) {
    return (
        <Link to={href} className="block">
            <div
                className="group flex flex-col gap-3 p-4 rounded-xl border cursor-pointer"
                style={BASE_STYLE}
                onMouseEnter={onHover}
                onMouseLeave={offHover}
            >
                <span
                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl"
                    style={{ background: `${iconColor}18`, color: iconColor }}
                >
                    <Icon size={18} />
                </span>
                <div>
                    <p className="font-semibold text-sm group-hover:text-[#d4a853] transition-colors" style={{ color: "#f0f2f8" }}>
                        {label}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "#6b7094" }}>{desc}</p>
                </div>
            </div>
        </Link>
    );
}

/** Conversation preview row */
function MsgRow({ conv }) {
    const body = conv.messages?.[0]?.body ?? conv.subject ?? "";
    const preview = body.replace(/<[^>]*>/g, "").slice(0, 65);

    return (
        <Link
            to="/dashboard/messages"
            className="group flex items-start gap-3 p-3 rounded-xl"
            style={{ transition: "background 150ms ease" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#181c28")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
            <div className="relative mt-0.5 shrink-0">
                <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: "#d4a85322", color: "#d4a853", border: "1px solid #1c2035" }}
                >
                    {initials(conv.visitorName)}
                </div>
                {!conv.isRead && (
                    <span
                        className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                        style={{ background: "#d4a853", borderColor: "#13161f" }}
                    />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold truncate group-hover:text-[#d4a853] transition-colors" style={{ color: "#f0f2f8" }}>
                        {conv.visitorName}
                    </p>
                    <span className="text-[11px] shrink-0" style={{ color: "#6b7094" }}>{ago(conv.lastMessageAt)}</span>
                </div>
                <p className="text-xs truncate mt-0.5" style={{ color: "#6b7094" }}>{preview || "—"}</p>
            </div>
        </Link>
    );
}

/** Audit log row */
function LogRow({ log }) {
    const { Icon, color } = eventMeta(log.event);
    return (
        <div className="flex items-start gap-3 py-2.5">
            <span
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 mt-0.5"
                style={{ background: `${color}18`, color }}
            >
                <Icon size={13} />
            </span>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-snug" style={{ color }}>
                    {fmtEvent(log.event)}
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: "#6b7094" }}>from {log.ip ?? "unknown"}</p>
            </div>
            <span className="text-[11px] shrink-0 mt-0.5" style={{ color: "#6b7094" }}>{ago(log.createdAt)}</span>
        </div>
    );
}

/** Reusable panel card */
function Panel({ title, action, actionHref, children, className = "" }) {
    return (
        <div
            className={`rounded-2xl border overflow-hidden ${className}`}
            style={{ background: "#13161f", borderColor: "#1c2035", boxShadow: "0 2px 16px rgba(0,0,0,0.45)" }}
        >
            <div className="px-5 py-4 flex items-center justify-between">
                <p className="text-[11px] font-semibold tracking-widest uppercase" style={{ color: "#6b7094" }}>
                    {title}
                </p>
                {action && (
                    <Link
                        to={actionHref}
                        className="text-xs font-medium flex items-center gap-1"
                        style={{ color: "#d4a853" }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "#e0bc78")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "#d4a853")}
                    >
                        {action} <ArrowRight size={11} />
                    </Link>
                )}
            </div>
            <div style={{ height: "1px", background: "#1c2035" }} />
            {children}
        </div>
    );
}

/** Admin info row */
function InfoRow({ label, value, valueColor = "#a8adc4" }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span style={{ color: "#6b7094" }}>{label}</span>
            <span className="font-semibold" style={{ color: valueColor }}>{value}</span>
        </div>
    );
}

/** Empty placeholder */
function Empty({ icon: Icon, msg }) {
    return (
        <div className="flex flex-col items-center gap-2 py-10" style={{ color: "#3d4260" }}>
            <Icon size={26} strokeWidth={1.5} />
            <p className="text-sm">{msg}</p>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */

export default function DashboardIndex() {
    const { admin, stats, recentConversations, recentActivity, topProjects, recentBlogs } = useLoaderData();

    const hr = new Date().getHours();
    const greeting = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    const gEmoji = hr < 12 ? "☀️" : hr < 17 ? "👋" : "🌙";
    const dateStr = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

    /* ─── Row 1 config — 5 primary equal-height cards ───────────── */
    const row1 = [
        {
            icon: FolderKanban, iconBg: "#a855f718", iconColor: "#a855f7",
            value: stats.projects, label: "Projects",
            sub: (() => {
                const p = [];
                if (stats.featuredProjects) p.push(`${stats.featuredProjects} featured`);
                if (stats.projectViews) p.push(`${stats.projectViews.toLocaleString()} views`);
                return p.join(" · ") || null;
            })(),
            href: "/dashboard/projects",
        },
        {
            icon: Layers, iconBg: "#3b82f618", iconColor: "#3b82f6",
            value: stats.skills, label: "Skills",
            sub: stats.highlightedSkills ? `${stats.highlightedSkills} highlighted` : null,
            href: "/dashboard/skills",
        },
        {
            icon: Briefcase, iconBg: "#f59e0b18", iconColor: "#f59e0b",
            value: stats.experience, label: "Experience",
            sub: stats.currentRole ? `${stats.currentRole} current` : null,
            subColor: "#22c55e",
            href: "/dashboard/experience",
        },
        {
            icon: FileText, iconBg: "#14b8a618", iconColor: "#14b8a6",
            value: stats.blogTotal, label: "Blog Posts",
            sub: blogSub(stats),
            subColor: stats.draftBlogs ? "#f59e0b" : "#6b7094",
            href: "/dashboard/blogs",
        },
        {
            icon: MessageSquare, iconBg: "#ec489918", iconColor: "#ec4899",
            value: stats.messages, label: "Messages",
            sub: stats.unreadMessages
                ? `${stats.unreadMessages} unread · ${stats.openConversations} open`
                : "All read",
            subColor: stats.unreadMessages ? "#f59e0b" : "#22c55e",
            href: "/dashboard/messages",
        },
    ];

    /* ─── Row 2 config — 5 secondary compact cards ───────────────── */
    const row2 = [
        {
            icon: Quote, iconBg: "#d4a85318", iconColor: "#d4a853",
            value: stats.testimonials, label: "Testimonials",
            sub: stats.featuredTestimonials ? `${stats.featuredTestimonials} featured` : null,
            href: "/dashboard/testimonials",
        },
        {
            icon: HelpCircle, iconBg: "#22c55e18", iconColor: "#22c55e",
            value: stats.faqItems, label: "FAQ Items",
            href: "/dashboard/faq",
        },
        {
            icon: DollarSign, iconBg: "#14b8a618", iconColor: "#14b8a6",
            value: stats.pricingPlans, label: "Pricing Plans",
            href: "/dashboard/pricing",
        },
        {
            icon: GraduationCap, iconBg: "#3b82f618", iconColor: "#3b82f6",
            value: stats.education, label: "Education",
            href: "/dashboard/education",
        },
        {
            icon: MessageCircle,
            iconBg: stats.pendingComments ? "#f59e0b18" : "#6b709418",
            iconColor: stats.pendingComments ? "#f59e0b" : "#6b7094",
            value: stats.totalComments, label: "Comments",
            sub: stats.pendingComments ? `${stats.pendingComments} pending` : "All approved",
            subColor: stats.pendingComments ? "#f59e0b" : "#22c55e",
            href: "/dashboard/blogs/comments",
        },
    ];

    /* ─── Quick actions ─────────────────────────────────────────── */
    const actions = [
        { icon: Plus, iconColor: "#a855f7", label: "New Project", desc: "Add portfolio item", href: "/dashboard/projects/new" },
        { icon: PenSquare, iconColor: "#14b8a6", label: "New Post", desc: "Write a blog post", href: "/dashboard/blogs/new" },
        { icon: Layers, iconColor: "#3b82f6", label: "Edit Skills", desc: "Update skill list", href: "/dashboard/skills" },
        {
            icon: MessageSquare, iconColor: "#ec4899", label: "Messages",
            desc: stats.unreadMessages ? `${stats.unreadMessages} unread` : "All read", href: "/dashboard/messages"
        },
        { icon: Star, iconColor: "#f59e0b", label: "Testimonials", desc: "Manage reviews", href: "/dashboard/testimonials" },
        { icon: Settings, iconColor: "#d4a853", label: "Settings", desc: "Site configuration", href: "/dashboard/settings" },
    ];

    /* ─── render ─────────────────────────────────────────────────── */
    return (
        <TooltipProvider>
            <div className="min-h-screen p-6 lg:p-8 space-y-6" style={{ background: "#0b0d13" }}>

                {/* 1 — Greeting */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl lg:text-4xl font-bold" style={{ color: "#f0f2f8" }}>
                            {greeting},{" "}
                            <span style={{ color: "#d4a853" }}>{admin?.name ?? "Admin"}</span>{" "}
                            <span className="inline-block">{gEmoji}</span>
                        </h1>
                        <p className="text-sm mt-1" style={{ color: "#6b7094" }}>{dateStr}</p>
                    </div>
                    <div
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold self-start sm:self-auto"
                        style={{ borderColor: "#22c55e", background: "#22c55e12", color: "#22c55e" }}
                    >
                        <span className="pulse-dot" />
                        SYSTEM ONLINE
                    </div>
                </div>

                {/* gold divider */}
                <div className="gold-line" />

                {/* 2 — Primary stats (5 equal-height cards) */}
                <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {row1.map((c) => <StatCard key={c.label} size="lg" {...c} />)}
                </section>

                {/* 3 — Secondary stats (5 compact cards) */}
                <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {row2.map((c) => <StatCard key={c.label} size="sm" {...c} />)}
                </section>

                {/* 4 — Recent Messages + Admin Account */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    <Panel title="Recent Messages" action="View all" actionHref="/dashboard/messages" className="lg:col-span-2">
                        <div className="p-3 space-y-0.5">
                            {recentConversations.length === 0
                                ? <Empty icon={MessageSquare} msg="No messages yet" />
                                : recentConversations.map((c) => <MsgRow key={c.id} conv={c} />)
                            }
                        </div>
                    </Panel>

                    <Panel title="Admin Account">
                        <div className="p-5">
                            <div className="flex flex-col items-center gap-3 mb-6">
                                <div
                                    className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold border-2"
                                    style={{ background: "#d4a85318", color: "#d4a853", borderColor: "rgba(212,168,83,0.3)" }}
                                >
                                    {initials(admin?.name)}
                                </div>
                                <div className="text-center">
                                    <p className="font-semibold" style={{ color: "#f0f2f8" }}>{admin?.name}</p>
                                    <p className="text-xs mt-0.5" style={{ color: "#6b7094" }}>{admin?.email}</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <InfoRow label="Role" value="Super Admin" valueColor="#d4a853" />
                                <div style={{ height: "1px", background: "#1c2035" }} />
                                <InfoRow label="Session" value="Active" valueColor="#22c55e" />
                                <div style={{ height: "1px", background: "#1c2035" }} />
                                <InfoRow label="2FA" value="Not set" valueColor="#6b7094" />
                                <div style={{ height: "1px", background: "#1c2035" }} />
                                <InfoRow
                                    label="Member since"
                                    value={admin?.createdAt
                                        ? new Date(admin.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })
                                        : "—"
                                    }
                                />
                            </div>

                            <Link to="/dashboard/profile">
                                <button
                                    className="w-full mt-5 py-2 px-4 rounded-xl text-xs font-semibold tracking-wide border"
                                    style={{ borderColor: "rgba(212,168,83,0.3)", color: "#d4a853", background: "#d4a85318", transition: "all 150ms ease" }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = "#d4a85328"; e.currentTarget.style.borderColor = "rgba(212,168,83,0.5)"; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = "#d4a85318"; e.currentTarget.style.borderColor = "rgba(212,168,83,0.3)"; }}
                                >
                                    Edit Profile
                                </button>
                            </Link>
                        </div>
                    </Panel>
                </section>

                {/* 5 — Quick Actions + Recent Activity */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    <Panel title="Quick Actions">
                        <div className="p-5">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {actions.map((a) => <ActionCard key={a.label} {...a} />)}
                            </div>
                        </div>
                    </Panel>

                    <Panel title="Recent Activity">
                        <div className="px-4 py-1 divide-y" style={{ borderColor: "#1c2035" }}>
                            {recentActivity.length === 0
                                ? <Empty icon={Activity} msg="No activity yet" />
                                : recentActivity.map((l) => <LogRow key={l.id} log={l} />)
                            }
                        </div>
                    </Panel>
                </section>

                {/* 6 — Top Projects + Recent Blog Posts */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    <Panel title="Top Projects" action="View all" actionHref="/dashboard/projects">
                        <div className="p-1">
                            {topProjects.length === 0
                                ? <Empty icon={FolderKanban} msg="No projects yet" />
                                : topProjects.map((p, i) => (
                                    <Link
                                        key={p.id}
                                        to={`/dashboard/projects/${p.id}`}
                                        className="group flex items-center gap-3 px-4 py-3 rounded-xl"
                                        style={{ transition: "background 150ms ease" }}
                                        onMouseEnter={(e) => (e.currentTarget.style.background = "#181c28")}
                                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                                    >
                                        <span
                                            className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                                            style={{
                                                background: i === 0 ? "#d4a85322" : "#1c2035",
                                                color: i === 0 ? "#d4a853" : "#6b7094",
                                            }}
                                        >
                                            {i + 1}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate group-hover:text-[#d4a853] transition-colors" style={{ color: "#f0f2f8" }}>
                                                {p.title}
                                            </p>
                                            <p className="text-[11px] capitalize" style={{ color: "#6b7094" }}>{p.category}</p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0 text-xs tabular-nums" style={{ color: "#6b7094" }}>
                                            <Eye size={12} />
                                            {p.viewCount.toLocaleString()}
                                        </div>
                                        {p.featured && (
                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "#d4a85318", color: "#d4a853" }}>
                                                ★
                                            </span>
                                        )}
                                    </Link>
                                ))
                            }
                        </div>
                    </Panel>

                    <Panel title="Recent Blog Posts" action="View all" actionHref="/dashboard/blogs">
                        <div className="p-1">
                            {recentBlogs.length === 0
                                ? <Empty icon={FileText} msg="No published posts" />
                                : recentBlogs.map((post) => (
                                    <Link
                                        key={post.id}
                                        to={`/dashboard/blogs/${post.id}`}
                                        className="group flex items-center gap-3 px-4 py-3 rounded-xl"
                                        style={{ transition: "background 150ms ease" }}
                                        onMouseEnter={(e) => (e.currentTarget.style.background = "#181c28")}
                                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                                    >
                                        <div
                                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                                            style={{ background: "#14b8a618" }}
                                        >
                                            <FileText size={14} style={{ color: "#14b8a6" }} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate group-hover:text-[#d4a853] transition-colors" style={{ color: "#f0f2f8" }}>
                                                {post.title}
                                            </p>
                                            <p className="text-[11px]" style={{ color: "#6b7094" }}>
                                                {post.readTime > 0 ? `${post.readTime} min read` : ""}
                                                {post.publishedAt ? `${post.readTime > 0 ? " · " : ""}${ago(post.publishedAt)}` : ""}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0" style={{ color: "#6b7094" }}>
                                            <span className="flex items-center gap-1 text-xs tabular-nums">
                                                <Eye size={11} />
                                                {post.viewCount.toLocaleString()}
                                            </span>
                                            {post.likes > 0 && (
                                                <span className="flex items-center gap-1 text-xs tabular-nums">
                                                    <TrendingUp size={11} />
                                                    {post.likes}
                                                </span>
                                            )}
                                        </div>
                                    </Link>
                                ))
                            }
                        </div>
                    </Panel>
                </section>

            </div>
        </TooltipProvider>
    );
}