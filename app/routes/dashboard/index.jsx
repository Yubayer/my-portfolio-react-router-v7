import { Link, useLoaderData, useRouteLoaderData } from "react-router";
import { requireAdmin } from "../../auth.server.js";
import { prisma } from "../../db.server.js";
import "../../css/dashboard/index.css";

// ─────────────────────────────────────────────────────────────────────────────
// Loader — fetch all dashboard stats in parallel
// ─────────────────────────────────────────────────────────────────────────────

export async function loader({ request }) {
    await requireAdmin(request);

    // Run all queries in parallel — no sequential waterfalls
    const [
        projectCount,
        skillCount,
        experienceCount,
        blogTotal,
        blogPublished,
        blogDraft,
        messageTotal,
        messageUnread,
        testimonialCount,
        faqCount,
        recentMessages,
        recentAuditLogs,
    ] = await Promise.all([
        prisma.project.count(),
        prisma.skill.count(),
        prisma.experience.count(),
        prisma.blogPost.count(),
        prisma.blogPost.count({ where: { status: "published" } }),
        prisma.blogPost.count({ where: { status: "draft" } }),
        prisma.contactMessage.count(),
        prisma.contactMessage.count({ where: { isRead: false } }),
        prisma.testimonial.count(),
        prisma.faqItem.count(),

        // 5 most recent contact messages
        prisma.contactMessage.findMany({
            orderBy: { createdAt: "desc" },
            take: 5,
            select: {
                id: true,
                name: true,
                email: true,
                subject: true,
                message: true,
                isRead: true,
                createdAt: true,
            },
        }),

        // 6 most recent audit log events
        prisma.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            select: {
                id: true,
                event: true,
                ip: true,
                createdAt: true,
            },
        }),
    ]);

    return {
        stats: {
            projects: projectCount,
            skills: skillCount,
            experience: experienceCount,
            blogTotal,
            blogPublished,
            blogDraft,
            messageTotal,
            messageUnread,
            testimonials: testimonialCount,
            faqs: faqCount,
        },
        recentMessages,
        recentAuditLogs,
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Format a Date to a relative time string */
function timeAgo(date) {
    const d = new Date(date);
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

/** Get initials from a name */
function initials(name = "") {
    return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

/** Audit event → human label */
const EVENT_LABELS = {
    LOGIN_SUCCESS: { label: "Successful login", color: "#4ade80" },
    LOGIN_FAILURE: { label: "Failed login attempt", color: "#f87171" },
    LOGOUT: { label: "Signed out", color: "#6b6b7a" },
    SESSION_EXPIRED: { label: "Session expired", color: "#fbbf24" },
    CSRF_FAILURE: { label: "CSRF validation failed", color: "#f87171" },
    RATE_LIMITED: { label: "Rate limit triggered", color: "#fb923c" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Stat card sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({ icon, value, label, sub, subVariant = "", iconVariant = "gold" }) {
    return (
        <div className="di-stat">
            <div className={`di-stat-icon di-stat-icon--${iconVariant}`}>
                {icon}
            </div>
            <div className="di-stat-value">{value}</div>
            <div className="di-stat-label">{label}</div>
            {sub && (
                <div className={`di-stat-sub di-stat-sub--${subVariant}`}>
                    {sub}
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page component
// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardIndex() {
    const { stats, recentMessages, recentAuditLogs } = useLoaderData();

    // Get admin from root loader
    const rootData = useRouteLoaderData("root");
    const admin = rootData?.admin;

    const now = new Date();
    const hour = now.getHours();
    const greeting =
        hour < 12 ? "Good morning" :
            hour < 17 ? "Good afternoon" :
                "Good evening";

    const dateStr = now.toLocaleDateString("en-US", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
    });

    return (
        <div className="di-root">

            {/* ── Page header ── */}
            <div className="di-header">
                <div className="di-header-left">
                    <h1 className="di-greeting">
                        {greeting},{" "}
                        <span>{admin?.name?.split(" ")[0] ?? "Admin"}</span> 👋
                    </h1>
                    <p className="di-date">{dateStr}</p>
                </div>
                <div className="di-header-badge">System online</div>
            </div>

            {/* ── Stats grid ── */}
            <div className="di-stats">
                <StatCard
                    icon={<ProjectIcon />}
                    value={stats.projects}
                    label="Projects"
                    iconVariant="gold"
                />
                <StatCard
                    icon={<SkillIcon />}
                    value={stats.skills}
                    label="Skills"
                    iconVariant="blue"
                />
                <StatCard
                    icon={<ExperienceIcon />}
                    value={stats.experience}
                    label="Experience"
                    iconVariant="amber"
                />
                <StatCard
                    icon={<BlogIcon />}
                    value={stats.blogTotal}
                    label="Blog Posts"
                    sub={`${stats.blogPublished} published · ${stats.blogDraft} draft`}
                    iconVariant="green"
                />
                <StatCard
                    icon={<MessageIcon />}
                    value={stats.messageTotal}
                    label="Messages"
                    sub={stats.messageUnread > 0
                        ? `${stats.messageUnread} unread`
                        : "All read"
                    }
                    subVariant={stats.messageUnread > 0 ? "amber" : "green"}
                    iconVariant="red"
                />
                <StatCard
                    icon={<TestimonialIcon />}
                    value={stats.testimonials}
                    label="Testimonials"
                    iconVariant="gold"
                />
                <StatCard
                    icon={<FaqIcon />}
                    value={stats.faqs}
                    label="FAQ Items"
                    iconVariant="blue"
                />
            </div>

            {/* ── Bento grid ── */}
            <div className="di-bento">

                {/* Recent messages */}
                <div className="di-card di-card--span2">
                    <div className="di-card-header">
                        <span className="di-card-title">Recent Messages</span>
                        <Link to="/dashboard/messages" className="di-card-action">
                            View all →
                        </Link>
                    </div>
                    {recentMessages.length === 0 ? (
                        <div className="di-empty">
                            <MessageIcon />
                            <span>No messages yet</span>
                        </div>
                    ) : (
                        <div className="di-msg-list">
                            {recentMessages.map((msg) => (
                                <div key={msg.id} className="di-msg-item">
                                    {!msg.isRead && <div className="di-unread-dot" />}
                                    <div className="di-msg-avatar">{initials(msg.name)}</div>
                                    <div className="di-msg-body">
                                        <div className="di-msg-name">{msg.name}</div>
                                        <div className="di-msg-preview">
                                            {msg.subject ?? msg.message.slice(0, 60)}
                                        </div>
                                    </div>
                                    <div className="di-msg-time">{timeAgo(msg.createdAt)}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Profile card */}
                <div className="di-card">
                    <div className="di-card-header">
                        <span className="di-card-title">Admin Account</span>
                    </div>
                    <div className="di-profile">
                        <div className="di-profile-avatar">
                            {initials(admin?.name ?? "A")}
                        </div>
                        <div className="di-profile-name">{admin?.name ?? "—"}</div>
                        <div className="di-profile-email">{admin?.email ?? "—"}</div>
                        <div className="di-profile-divider" />
                        <div className="di-profile-meta">
                            <div className="di-profile-meta-row">
                                <span>Role</span>
                                <span>Super Admin</span>
                            </div>
                            <div className="di-profile-meta-row">
                                <span>Session</span>
                                <span style={{ color: "var(--green)" }}>Active</span>
                            </div>
                            <div className="di-profile-meta-row">
                                <span>2FA</span>
                                <span style={{ color: "var(--text-muted)" }}>Not set</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick actions */}
                <div className="di-card">
                    <div className="di-card-header">
                        <span className="di-card-title">Quick Actions</span>
                    </div>
                    <div className="di-actions">
                        {[
                            { to: "/dashboard/projects/new", icon: <ProjectIcon />, label: "New Project", desc: "Add portfolio item", color: "gold" },
                            { to: "/dashboard/blog/new", icon: <BlogIcon />, label: "New Post", desc: "Write a blog post", color: "green" },
                            { to: "/dashboard/skills", icon: <SkillIcon />, label: "Edit Skills", desc: "Update skill list", color: "blue" },
                            { to: "/dashboard/messages", icon: <MessageIcon />, label: "Messages", desc: `${stats.messageUnread} unread`, color: "red" },
                            { to: "/dashboard/testimonials", icon: <TestimonialIcon />, label: "Testimonials", desc: "Manage reviews", color: "amber" },
                            { to: "/dashboard/settings", icon: <SettingsIcon />, label: "Settings", desc: "Site configuration", color: "gold" },
                        ].map((action) => (
                            <Link key={action.to} to={action.to} className="di-action-btn">
                                <div className={`di-action-icon di-stat-icon--${action.color}`}>
                                    {action.icon}
                                </div>
                                <div className="di-action-label">{action.label}</div>
                                <div className="di-action-desc">{action.desc}</div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Audit log / activity feed */}
                <div className="di-card di-card--span2">
                    <div className="di-card-header">
                        <span className="di-card-title">Recent Activity</span>
                    </div>
                    {recentAuditLogs.length === 0 ? (
                        <div className="di-empty">No activity yet</div>
                    ) : (
                        <div className="di-activity">
                            {recentAuditLogs.map((log, i) => {
                                const ev = EVENT_LABELS[log.event] ?? { label: log.event, color: "#6b6b7a" };
                                return (
                                    <div key={log.id} className="di-activity-item">
                                        <div
                                            className="di-activity-dot"
                                            style={{ background: ev.color, boxShadow: `0 0 6px ${ev.color}` }}
                                        />
                                        {i < recentAuditLogs.length - 1 && (
                                            <div className="di-activity-line" />
                                        )}
                                        <div className="di-activity-content">
                                            <div className="di-activity-text">
                                                <strong>{ev.label}</strong>
                                                {log.ip !== "unknown" && (
                                                    <span style={{ color: "var(--text-muted)" }}> from {log.ip}</span>
                                                )}
                                            </div>
                                            <div className="di-activity-time">{timeAgo(log.createdAt)}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons — inline SVGs, no dependency
// ─────────────────────────────────────────────────────────────────────────────

function ProjectIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    );
}

function SkillIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
        </svg>
    );
}

function ExperienceIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
            <line x1="12" y1="12" x2="12" y2="16" /><line x1="10" y1="14" x2="14" y2="14" />
        </svg>
    );
}

function BlogIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
    );
}

function MessageIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    );
}

function TestimonialIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
        </svg>
    );
}

function FaqIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
    );
}

function SettingsIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
    );
}