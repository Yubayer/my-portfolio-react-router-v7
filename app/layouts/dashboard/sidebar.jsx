/**
 * @file dashboardComponents/Sidebar/index.jsx
 * @description Dashboard sidebar — brand, nav sections, nested groups, user/logout.
 *
 * Usage:
 *   import Sidebar from "~/dashboardComponents/Sidebar";
 *   <Sidebar admin={admin} unreadCount={unreadCount} open={open} onClose={onClose} />
 *
 * Customise:
 *   Edit the NAV array below to add/remove/reorder navigation items.
 */

import { NavLink, Link, Form, useLocation } from "react-router";
import { useState } from "react";
import "../../css/dashboard/sidebar.css";

// ─────────────────────────────────────────────────────────────────────────────
// Navigation config — edit here to change the sidebar nav
// ─────────────────────────────────────────────────────────────────────────────

export const NAV = [
    {
        section: "Overview",
        items: [
            { to: "/dashboard", label: "Dashboard", icon: <DashboardIcon />, end: true },
        ],
    },
    {
        section: "Content",
        items: [
            // { to: "/dashboard/projects", label: "Projects", icon: <ProjectIcon /> },
            {
                label: "Projects",
                icon: <ProjectIcon />,
                children: [
                    { to: "/dashboard/projects", label: "All Projects" },
                    { to: "/dashboard/projects/new", label: "New Project" },
                ],
            },
            {
                label: "Blog",
                icon: <BlogIcon />,
                children: [
                    { to: "/dashboard/blogs", label: "All Posts" },
                    { to: "/dashboard/blogs/categories", label: "Categories" },
                    { to: "/dashboard/blogs/new", label: "New Post" },
                    { to: "/dashboard/blogs/comments", label: "Comments" },
                ],
            },
            { to: "/dashboard/skills", label: "Skills", icon: <SkillIcon /> },
            { to: "/dashboard/experience", label: "Experience", icon: <ExperienceIcon /> },
            { to: "/dashboard/education", label: "Education", icon: <EducationIcon /> },
        ],
    },
    {
        section: "Engagement",
        items: [
            { to: "/dashboard/messages", label: "Messages", icon: <MessageIcon />, badge: "unread" },
            { to: "/dashboard/testimonials", label: "Testimonials", icon: <TestimonialIcon /> },
            { to: "/dashboard/faq", label: "FAQ", icon: <FaqIcon /> },
        ],
    },
    {
        section: "Monetisation",
        items: [
            { to: "/dashboard/pricing", label: "Pricing Plans", icon: <PricingIcon /> },
        ],
    },
    {
        section: "Site",
        items: [
            { to: "/dashboard/profile", label: "Profile", icon: <ProfileIcon /> },
            { to: "/dashboard/pages", label: "Page Sections", icon: <PagesIcon /> },
            { to: "/dashboard/settings", label: "Settings", icon: <SettingsIcon /> },
        ],
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getNavDelay(sectionIdx, itemIdx) {
    const base = 0.12;
    const step = 0.04;
    let count = 0;
    for (let s = 0; s < sectionIdx; s++) count += NAV[s].items.length + 1;
    count += itemIdx;
    return `${base + count * step}s`;
}

function initials(name = "") {
    return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// NavGroup — collapsible nested section
// ─────────────────────────────────────────────────────────────────────────────

function NavGroup({ item, delay }) {
    const { pathname } = useLocation();
    const isAnyChildActive = item.children.some((c) => pathname.startsWith(c.to));
    const [open, setOpen] = useState(isAnyChildActive);

    return (
        <div className="ds-nav-group">
            <button
                className={`ds-nav-group-trigger${open ? " open" : ""}`}
                style={{ animationDelay: delay }}
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
            >
                <span className="ds-nav-icon">{item.icon}</span>
                <span className="ds-nav-label">{item.label}</span>
                <ChevronIcon className="ds-nav-chevron" />
            </button>

            <div className={`ds-nav-children${open ? " open" : ""}`}>
                {item.children.map((child) => (
                    <NavLink
                        key={child.to}
                        to={child.to}
                        className={({ isActive }) =>
                            `ds-nav-child${isActive ? " active" : ""}`
                        }
                    >
                        {child.label}
                    </NavLink>
                ))}
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar component
// ─────────────────────────────────────────────────────────────────────────────

export default function Sidebar({ admin, unreadCount, open, onClose }) {
    return (
        <aside
            className={`ds-sidebar${open ? " open" : ""}`}
            aria-label="Dashboard navigation"
        >
            {/* Brand */}
            <Link to="/dashboard" className="ds-brand" onClick={onClose}>
                <div className="ds-brand-icon" aria-hidden="true">
                    <LogoIcon />
                </div>
                <div className="ds-brand-text">
                    <span className="ds-brand-name">Portfolio</span>
                    <span className="ds-brand-tag">Admin Panel</span>
                </div>
            </Link>

            {/* Navigation */}
            <nav className="ds-nav" aria-label="Main navigation">
                {NAV.map((section, si) => (
                    <div key={section.section}>
                        <div
                            className="ds-nav-section"
                            style={{ animationDelay: `${0.1 + si * 0.05}s` }}
                        >
                            {section.section}
                        </div>

                        {section.items.map((item, ii) => {
                            const delay = getNavDelay(si, ii);

                            if (item.children) {
                                return (
                                    <NavGroup key={item.label} item={item} delay={delay} />
                                );
                            }

                            const badge =
                                item.badge === "unread" && unreadCount > 0
                                    ? unreadCount
                                    : null;

                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.end}
                                    onClick={onClose}
                                    style={{ animationDelay: delay }}
                                    className={({ isActive }) =>
                                        `ds-nav-item${isActive ? " active" : ""}`
                                    }
                                >
                                    <span className="ds-nav-icon" aria-hidden="true">{item.icon}</span>
                                    <span className="ds-nav-label">{item.label}</span>
                                    {badge && (
                                        <span className="ds-nav-badge ds-nav-badge--red" aria-label={`${badge} unread`}>
                                            {badge}
                                        </span>
                                    )}
                                </NavLink>
                            );
                        })}
                    </div>
                ))}
            </nav>

            {/* User / logout */}
            <div className="ds-sidebar-footer">
                <Form method="post" action="/dashboard/logout">
                    <button
                        type="submit"
                        className="ds-user"
                        style={{ width: "100%", border: "none", background: "none", cursor: "pointer" }}
                    >
                        <div className="ds-user-avatar" aria-hidden="true">
                            {initials(admin.name)}
                        </div>
                        <div className="ds-user-info">
                            <div className="ds-user-name">{admin.name}</div>
                            <div className="ds-user-role">Super Admin</div>
                        </div>
                        <span className="ds-logout-btn" aria-label="Sign out">
                            <LogoutIcon />
                        </span>
                    </button>
                </Form>
            </div>
        </aside>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────

function LogoIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
        </svg>
    );
}
function DashboardIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    );
}
function ProjectIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3h7v7H3z" /><path d="M14 3h7v7h-7z" /><path d="M14 14h7v7h-7z" /><path d="M3 14h7v7H3z" />
        </svg>
    );
}
function BlogIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
    );
}
function SkillIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    );
}
function ExperienceIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        </svg>
    );
}
function EducationIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
    );
}
function MessageIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    );
}
function TestimonialIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
        </svg>
    );
}
function FaqIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
    );
}
function PricingIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
    );
}
function ProfileIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
        </svg>
    );
}
function PagesIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M9 21V9" />
        </svg>
    );
}
function SettingsIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
    );
}
function LogoutIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
        </svg>
    );
}
function ChevronIcon({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
        </svg>
    );
}