/**
 * @file Header/index.jsx
 * @description Public-facing site header.
 *
 * Features:
 *  - Scroll-based shrink + glass blur
 *  - Gold shimmer underline on scroll
 *  - Simple dropdown menus
 *  - Mega menu with featured card + 2-col grid
 *  - Active route highlighting
 *  - Mobile full-screen overlay menu
 *  - Logo hover animation
 *
 * Usage:
 *   import Header from "~/components/frontend/Header";
 *   <Header />
 *
 * Customise:
 *   - NAV_ITEMS array below — add/remove/reorder nav entries
 *   - Logo text in the JSX (search "Portfolio.")
 *   - CTA links at the bottom of the file
 */

import { Link, NavLink, useLocation } from "react-router";
import { useState, useEffect } from "react";
import "../../css/frontend/header.css";

// ─────────────────────────────────────────────────────────────────────────────
// Navigation configuration
// Edit this array to change the nav links, dropdowns, and mega menus.
// ─────────────────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
    {
        label: "Home",
        to: "/",
        end: true,
    },
    {
        label: "About",
        to: "/about",
    },
    {
        // Mega menu — "Work" expands to a featured card + grid of categories
        label: "Work",
        mega: true,
        sections: [
            {
                featured: {
                    to: "/projects",
                    label: "All Projects",
                    desc: "Browse my complete portfolio of work.",
                    icon: <GridIcon size={20} />,
                },
            },
            {
                label: "By Category",
                items: [
                    { to: "/projects?cat=shopify-theme", label: "Shopify Themes", desc: "Custom storefronts", icon: <ShopifyIcon /> },
                    { to: "/projects?cat=shopify-app", label: "Shopify Apps", desc: "Bespoke app builds", icon: <AppIcon /> },
                    { to: "/projects?cat=react", label: "React Projects", desc: "Web applications", icon: <ReactIcon /> },
                    { to: "/projects?cat=laravel", label: "Laravel Projects", desc: "Backend & full-stack", icon: <ServerIcon /> },
                ],
            },
        ],
    },
    {
        // Simple dropdown — "Services"
        label: "Services",
        dropdown: [
            { to: "/services#shopify", label: "Shopify Development", desc: "Theme & app builds", icon: <ShopifyIcon /> },
            { to: "/services#react", label: "React Development", desc: "Modern web apps", icon: <ReactIcon /> },
            { to: "/services#consulting", label: "Consulting", desc: "Strategy & code review", icon: <ConsultIcon /> },
        ],
    },
    {
        label: "Blog",
        to: "/blog",
    },
    {
        label: "Contact",
        to: "/contact",
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Header component
// ─────────────────────────────────────────────────────────────────────────────

export default function Header() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openItem, setOpenItem] = useState(null); // nav item label | null
    const { pathname } = useLocation();

    // ── Scroll detection ──
    useEffect(() => {
        const onScroll = () => setIsScrolled(window.scrollY > 24);
        onScroll(); // run once on mount
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // ── Close mobile menu on route change ──
    useEffect(() => {
        setMobileOpen(false);
        setOpenItem(null);
    }, [pathname]);

    // ── Close dropdown on outside click ──
    useEffect(() => {
        const close = () => setOpenItem(null);
        document.addEventListener("click", close);
        return () => document.removeEventListener("click", close);
    }, []);

    return (
        <>
            {/* ── Header bar ── */}
            <header className={`hdr${isScrolled ? " is-scrolled" : ""}`}>

                {/* Logo */}
                <Link to="/" className="hdr-logo" aria-label="Home">
                    <div className="hdr-logo-mark" aria-hidden="true">
                        <LogoIcon />
                    </div>
                    <span className="hdr-logo-text">
                        Portfolio<span className="hdr-logo-dot">.</span>
                    </span>
                </Link>

                {/* ── Desktop nav ── */}
                <nav className="hdr-nav" aria-label="Main navigation">
                    {NAV_ITEMS.map((item) => {

                        // Plain link — no dropdown
                        if (!item.dropdown && !item.mega) {
                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.end}
                                    className={({ isActive }) =>
                                        `hdr-link${isActive ? " is-active" : ""}`
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            );
                        }

                        const isOpen = openItem === item.label;

                        return (
                            <div
                                key={item.label}
                                className={`hdr-nav-item${isOpen ? " is-open" : ""}`}
                                onMouseEnter={() => setOpenItem(item.label)}
                                onMouseLeave={() => setOpenItem(null)}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {/* Trigger button */}
                                <button
                                    className="hdr-link"
                                    aria-expanded={isOpen}
                                    aria-haspopup="true"
                                    onClick={() => setOpenItem(isOpen ? null : item.label)}
                                >
                                    {item.label}
                                    <ChevronIcon className="hdr-chevron" />
                                </button>

                                {/* Simple dropdown */}
                                {item.dropdown && (
                                    <div className="hdr-dropdown" role="menu">
                                        {item.dropdown.map((d) => (
                                            <Link key={d.to} to={d.to} className="hdr-dd-item" role="menuitem">
                                                <div className="hdr-dd-icon" aria-hidden="true">{d.icon}</div>
                                                <div>
                                                    <span className="hdr-dd-label">{d.label}</span>
                                                    <span className="hdr-dd-desc">{d.desc}</span>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                {/* Mega menu */}
                                {item.mega && (
                                    <div className="hdr-mega" role="menu">
                                        {item.sections.map((section, si) => (
                                            <div key={si}>
                                                {section.featured && (
                                                    <Link
                                                        to={section.featured.to}
                                                        className="hdr-mega-featured"
                                                        role="menuitem"
                                                    >
                                                        <div className="hdr-mega-feat-icon" aria-hidden="true">
                                                            {section.featured.icon}
                                                        </div>
                                                        <div>
                                                            <span className="hdr-mega-feat-title">{section.featured.label}</span>
                                                            <span className="hdr-mega-feat-desc">{section.featured.desc}</span>
                                                        </div>
                                                    </Link>
                                                )}

                                                {section.label && (
                                                    <>
                                                        <div className="hdr-mega-divider" aria-hidden="true" />
                                                        <span className="hdr-mega-label">{section.label}</span>
                                                    </>
                                                )}

                                                {section.items && (
                                                    <div className="hdr-mega-grid">
                                                        {section.items.map((sub) => (
                                                            <Link
                                                                key={sub.to}
                                                                to={sub.to}
                                                                className="hdr-dd-item"
                                                                role="menuitem"
                                                            >
                                                                <div className="hdr-dd-icon" aria-hidden="true">{sub.icon}</div>
                                                                <div>
                                                                    <span className="hdr-dd-label">{sub.label}</span>
                                                                    <span className="hdr-dd-desc">{sub.desc}</span>
                                                                </div>
                                                            </Link>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                {/* ── Desktop CTA ── */}
                <div className="hdr-actions">
                    <Link to="/contact" className="hdr-btn-ghost">Say hello</Link>
                    <Link to="/projects" className="hdr-btn-primary">View Work</Link>
                </div>

                {/* ── Mobile toggle button ── */}
                <button
                    className="hdr-mobile-btn"
                    onClick={() => setMobileOpen((v) => !v)}
                    aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
                    aria-expanded={mobileOpen}
                    aria-controls="mobile-menu"
                >
                    {mobileOpen ? <CloseIcon /> : <MenuIcon />}
                </button>
            </header>

            {/* ── Mobile menu ── */}
            {mobileOpen && (
                <nav
                    id="mobile-menu"
                    className="hdr-mobile-menu"
                    aria-label="Mobile navigation"
                >
                    <span className="hdr-mobile-section">Navigation</span>

                    {NAV_ITEMS.map((item) => {
                        // Flatten dropdown/mega items for mobile
                        if (item.dropdown || item.mega) {
                            const subItems = item.dropdown
                                ?? item.sections?.flatMap((s) => s.items ?? [])
                                ?? [];

                            return (
                                <div key={item.label}>
                                    <span className="hdr-mobile-section">{item.label}</span>
                                    {subItems.map((sub) => (
                                        <Link
                                            key={sub.to}
                                            to={sub.to}
                                            className="hdr-mobile-link"
                                        >
                                            <span style={{ opacity: 0.55 }}>{sub.icon}</span>
                                            {sub.label}
                                        </Link>
                                    ))}
                                </div>
                            );
                        }

                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                className={({ isActive }) =>
                                    `hdr-mobile-link${isActive ? " is-active" : ""}`
                                }
                            >
                                {item.label}
                            </NavLink>
                        );
                    })}

                    <div className="hdr-mobile-divider" aria-hidden="true" />

                    <div className="hdr-mobile-cta">
                        <Link to="/contact" className="hdr-btn-ghost">Say hello</Link>
                        <Link to="/projects" className="hdr-btn-primary">View Work</Link>
                    </div>
                </nav>
            )}
        </>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons — inline SVG, zero dependency
// ─────────────────────────────────────────────────────────────────────────────

function LogoIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
        </svg>
    );
}

function ChevronIcon({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
        </svg>
    );
}

function MenuIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    );
}

function GridIcon({ size = 15 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    );
}

function ShopifyIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
    );
}

function AppIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="2" width="14" height="20" rx="2" />
            <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
    );
}

function ReactIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="2" />
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
        </svg>
    );
}

function ServerIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="2" width="20" height="8" rx="2" />
            <rect x="2" y="14" width="20" height="8" rx="2" />
            <line x1="6" y1="6" x2="6.01" y2="6" />
            <line x1="6" y1="18" x2="6.01" y2="18" />
        </svg>
    );
}

function ConsultIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    );
}