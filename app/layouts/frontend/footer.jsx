/**
 * @file Footer/index.jsx
 * @description Public-facing site footer.
 *
 * Features:
 *  - 4-column responsive grid (Brand + 3 nav columns)
 *  - Social links with hover animation
 *  - "Available for projects" live pulse badge
 *  - Animated gold dash on link hover
 *  - Tech stack badges
 *  - Bottom copyright bar
 *
 * Usage:
 *   import Footer from "~/components/frontend/Footer";
 *   <Footer />
 *
 * Customise:
 *   - FOOTER_COLS — nav link columns
 *   - SOCIAL_LINKS — social icon links
 *   - TECH_BADGES — tech stack labels
 *   - Brand description text in the JSX
 */

import { Link } from "react-router";
import "../../css/frontend/footer.css";

// ─────────────────────────────────────────────────────────────────────────────
// Configuration
// ─────────────────────────────────────────────────────────────────────────────

/** Nav link columns shown in the footer grid */
const FOOTER_COLS = [
    {
        title: "Work",
        links: [
            { label: "Projects", to: "/projects" },
            { label: "Shopify Themes", to: "/projects?cat=shopify-theme" },
            { label: "Shopify Apps", to: "/projects?cat=shopify-app" },
            { label: "React Apps", to: "/projects?cat=react" },
            { label: "Laravel", to: "/projects?cat=laravel" },
        ],
    },
    {
        title: "Pages",
        links: [
            { label: "About", to: "/about" },
            { label: "Services", to: "/services" },
            { label: "Blog", to: "/blog" },
            { label: "Pricing", to: "/pricing" },
            { label: "Contact", to: "/contact" },
        ],
    },
    {
        title: "More",
        links: [
            { label: "FAQ", to: "/faq" },
            { label: "Testimonials", to: "/testimonials" },
            { label: "Privacy", to: "/privacy" },
            { label: "Sitemap", to: "/sitemap" },
        ],
    },
];

/** Social icon links */
const SOCIAL_LINKS = [
    { label: "GitHub", href: "https://github.com", icon: <GithubIcon /> },
    { label: "LinkedIn", href: "https://linkedin.com", icon: <LinkedInIcon /> },
    { label: "Twitter", href: "https://twitter.com", icon: <TwitterIcon /> },
    { label: "Upwork", href: "https://upwork.com", icon: <UpworkIcon /> },
    { label: "Fiverr", href: "https://fiverr.com", icon: <FiverrIcon /> },
];

/** Bottom bar tech badges */
const TECH_BADGES = ["React Router", "Prisma", "MySQL", "Tailwind"];

/** Bottom bar legal/utility links */
const BOTTOM_LINKS = [
    { label: "Privacy", to: "/privacy" },
    { label: "Sitemap", to: "/sitemap" },
    { label: "Admin", to: "/dashboard/login" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Footer component
// ─────────────────────────────────────────────────────────────────────────────

export default function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer className="ftr">
            {/* Ambient glow */}
            <div className="ftr-glow" aria-hidden="true" />

            {/* ── Top grid ── */}
            <div className="ftr-top">

                {/* Brand column */}
                <div className="ftr-brand">
                    <Link to="/" className="ftr-logo" aria-label="Home">
                        <div className="ftr-logo-mark" aria-hidden="true">
                            <LogoIcon />
                        </div>
                        <span className="ftr-logo-text">
                            Portfolio<span className="ftr-logo-dot">.</span>
                        </span>
                    </Link>

                    <p className="ftr-desc">
                        Crafting exceptional digital experiences through thoughtful
                        design and clean, performant code. Available for freelance
                        and contract work worldwide.
                    </p>

                    {/* Social links */}
                    <div className="ftr-social" role="list" aria-label="Social links">
                        {SOCIAL_LINKS.map((s) => (
                            <a
                                key={s.label}
                                href={s.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ftr-social-link"
                                aria-label={s.label}
                                role="listitem"
                            >
                                {s.icon}
                            </a>
                        ))}
                    </div>

                    {/* Availability badge */}
                    <div className="ftr-badge" aria-label="Currently available for projects">
                        <span className="ftr-badge-dot" aria-hidden="true" />
                        Available for projects
                    </div>
                </div>

                {/* Nav columns */}
                {FOOTER_COLS.map((col) => (
                    <div key={col.title} className="ftr-col">
                        <span className="ftr-col-title">{col.title}</span>
                        <nav className="ftr-links" aria-label={`${col.title} links`}>
                            {col.links.map((link) => (
                                <Link key={link.to} to={link.to} className="ftr-link">
                                    {link.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                ))}
            </div>

            {/* ── Bottom bar ── */}
            <div className="ftr-bottom">
                <p className="ftr-copy">
                    © {year} Portfolio.{" "}
                    Built with <span className="ftr-copy-accent">♥</span> and lots of coffee.
                </p>

                {/* Tech badges */}
                <div className="ftr-tech" aria-label="Built with" role="list">
                    {TECH_BADGES.map((t) => (
                        <span key={t} className="ftr-tech-badge" role="listitem">{t}</span>
                    ))}
                </div>

                {/* Bottom links */}
                <nav className="ftr-bottom-links" aria-label="Footer utilities">
                    {BOTTOM_LINKS.map((link) => (
                        <Link key={link.to} to={link.to} className="ftr-bottom-link">
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </footer>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons — inline SVG, zero dependency
// ─────────────────────────────────────────────────────────────────────────────

function LogoIcon() {
    return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
        </svg>
    );
}

function GithubIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
        </svg>
    );
}

function LinkedInIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
            <rect x="2" y="9" width="4" height="12" />
            <circle cx="4" cy="4" r="2" />
        </svg>
    );
}

function TwitterIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
        </svg>
    );
}

function UpworkIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18.5 7c-1.5 0-2.9.6-3.9 1.6L12 12l-1.2-1.6a5 5 0 1 0 0 6.4L12 15l2.6 3.4A5 5 0 1 0 18.5 7z" />
        </svg>
    );
}

function FiverrIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z" />
            <path d="M8 12h8M12 8v8" />
        </svg>
    );
}