/**
 * HomePage.jsx  —  Portfolio Home Page  v2
 *
 * Features:
 *  - 100% dynamic data via React Router v7 loader + Prisma
 *  - Custom gold cursor (dot + lagging ring)
 *  - Scroll progress bar
 *  - Per-section mouse-spotlight glow effect
 *  - Hero: shimmer-border profile card, word-by-word heading reveal,
 *          parallax orbs, floating tech badges
 *  - Sections: Stats, Tech Marquee, Services, Skills (tabbed),
 *              Projects, Experience, Education, Testimonials (dual marquee), CTA
 *  - Back-to-top button
 *  - Fully responsive (mobile / tablet / desktop)
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useLoaderData } from "react-router";
// import prisma from "@/db.server";
import "@/css/frontend/homePage/homePage1.css";

/* ═══════════════════════════════════════════════════════════════════════════
   ROUTE LOADER  —  all data fetched server-side
   ═══════════════════════════════════════════════════════════════════════════ */

// export async function loader() {
//     const [profile, skills, projects, experiences, testimonials, educations] =
//         await Promise.all([
//             prisma.profile.findFirst(),

//             prisma.skill.findMany({
//                 where: { isVisible: true },
//                 orderBy: { sortOrder: "asc" },
//             }),

//             prisma.project.findMany({
//                 where: { featured: true, isVisible: true },
//                 take: 3,
//                 orderBy: { sortOrder: "asc" },
//             }),

//             prisma.experience.findMany({
//                 where: { isVisible: true },
//                 orderBy: { sortOrder: "asc" },
//             }),

//             prisma.testimonial.findMany({
//                 where: { isVisible: true },
//                 orderBy: { sortOrder: "asc" },
//             }),

//             prisma.education.findMany({
//                 where: { isVisible: true },
//                 take: 2,
//                 orderBy: { sortOrder: "asc" },
//             }),
//         ]);

//     return { profile, skills, projects, experiences, testimonials, educations };
// }

/* ═══════════════════════════════════════════════════════════════════════════
   CUSTOM HOOKS
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Adds "is-visible" to the returned ref's element when it enters the
 * viewport. Disconnects after the first trigger (one-shot animation).
 */
function useScrollReveal(threshold = 0.12) {
    const ref = useRef(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.classList.add("is-visible");
                    io.disconnect();
                }
            },
            { threshold }
        );

        io.observe(el);
        return () => io.disconnect();
    }, []);

    return ref;
}

/**
 * Tracks mouse position relative to the section element and exposes CSS
 * custom properties --mx, --my, --mg so the ::after spotlight in .glow-section
 * follows the cursor smoothly.
 *
 * Usage:
 *   const { glowRef, glowStyle } = useSectionGlow();
 *   <section ref={glowRef} style={glowStyle} className="glow-section">
 */
function useSectionGlow() {
    const glowRef = useRef(null);
    const [glow, setGlow] = useState({ x: 0, y: 0, active: false });

    useEffect(() => {
        const el = glowRef.current;
        if (!el) return;

        const onMove = (e) => {
            const rect = el.getBoundingClientRect();
            setGlow({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
        };

        const onLeave = () => setGlow((p) => ({ ...p, active: false }));

        el.addEventListener("mousemove", onMove);
        el.addEventListener("mouseleave", onLeave);
        return () => {
            el.removeEventListener("mousemove", onMove);
            el.removeEventListener("mouseleave", onLeave);
        };
    }, []);

    const glowStyle = {
        "--mx": `${glow.x}px`,
        "--my": `${glow.y}px`,
        "--mg": glow.active ? 1 : 0,
    };

    return { glowRef, glowStyle };
}

/**
 * Normalised mouse position (-1 to 1) relative to the full viewport.
 * Used for the hero background parallax orbs.
 */
function useMouseParallax() {
    const [pos, setPos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const onMove = (e) =>
            setPos({
                x: (e.clientX / window.innerWidth - 0.5) * 2,
                y: (e.clientY / window.innerHeight - 0.5) * 2,
            });

        window.addEventListener("mousemove", onMove);
        return () => window.removeEventListener("mousemove", onMove);
    }, []);

    return pos;
}

/**
 * Counts from 0 to `target` with an ease-out cubic, starting only once the
 * returned `ref` element enters the viewport.
 */
function useCountUp(target, duration = 1800) {
    const [value, setValue] = useState(0);
    const [active, setActive] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([entry]) => { if (entry.isIntersecting) { setActive(true); io.disconnect(); } },
            { threshold: 0.5 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    useEffect(() => {
        if (!active) return;
        let raf;
        const t0 = performance.now();
        const tick = (now) => {
            const p = Math.min((now - t0) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setValue(Math.floor(eased * target));
            if (p < 1) { raf = requestAnimationFrame(tick); } else { setValue(target); }
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [active, target, duration]);

    return { value, ref };
}

/* ═══════════════════════════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════════════════════════ */

/** "2023-01" → "Jan 2023" */
function fmtDate(s) {
    if (!s) return "";
    const [y, m] = s.split("-");
    return new Date(Number(y), Number(m) - 1).toLocaleDateString("en-US", {
        month: "short", year: "numeric",
    });
}

/** First two initials from a full name */
function initials(name) {
    return (name ?? "")
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase();
}

/* ═══════════════════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════════════════ */

const SKILL_TABS = [
    { key: "all", label: "All" },
    { key: "shopify", label: "Shopify" },
    { key: "frontend", label: "Frontend" },
    { key: "backend", label: "Backend" },
    { key: "tools", label: "Tools" },
];

const SERVICES = [
    {
        icon: "🛍",
        title: "Shopify Development",
        desc: "Custom Shopify themes, Section Rendering API integrations, AJAX filters, app development and Shopify CLI / GitHub CI-CD workflows.",
    },
    {
        icon: "⚛️",
        title: "React & Frontend Engineering",
        desc: "Modern React apps with TypeScript, Next.js, React Router v7, and Prisma. Clean component architecture, optimized for performance.",
    },
    {
        icon: "⚡",
        title: "Performance Optimization",
        desc: "99 Lighthouse scores. Lazy loading, critical CSS, image optimization, and Core Web Vitals tuning for maximum conversion impact.",
    },
];

/* Tech stack items for the marquee */
const TECH_STACK = [
    "Shopify Liquid", "React", "TypeScript", "Next.js", "Node.js",
    "Prisma ORM", "MySQL", "Tailwind CSS", "GSAP", "Git & GitHub",
    "Figma", "Shopify CLI", "Section Rendering API", "REST APIs", "Vite",
];

/* ═══════════════════════════════════════════════════════════════════════════
   GLOBAL UI COMPONENTS
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Custom cursor — a gold dot that moves instantly and a larger ring that
 * follows with a smooth lerp (linear interpolation).
 * Hidden automatically on touch devices via CSS.
 */
function CustomCursor() {
    const dotRef = useRef(null);
    const ringRef = useRef(null);
    const mouse = useRef({ x: 0, y: 0 });
    const ring = useRef({ x: 0, y: 0 });
    const raf = useRef(null);
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
        /* Move dot instantly */
        const onMove = (e) => {
            mouse.current = { x: e.clientX, y: e.clientY };
            if (dotRef.current) {
                dotRef.current.style.transform =
                    `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
            }
        };

        /* Lerp ring toward dot each frame */
        const lerp = (a, b, t) => a + (b - a) * t;
        const animate = () => {
            ring.current.x = lerp(ring.current.x, mouse.current.x, 0.1);
            ring.current.y = lerp(ring.current.y, mouse.current.y, 0.1);
            if (ringRef.current) {
                ringRef.current.style.transform =
                    `translate(${ring.current.x}px, ${ring.current.y}px) translate(-50%, -50%)`;
            }
            raf.current = requestAnimationFrame(animate);
        };

        /* Expand ring when hovering interactive elements */
        const onOver = (e) => {
            if (e.target.closest("a, button, [role='button'], .skill-card, .proj-card, .svc-card, .t-card")) {
                setHovered(true);
            }
        };
        const onOut = (e) => {
            if (e.target.closest("a, button, [role='button'], .skill-card, .proj-card, .svc-card, .t-card")) {
                setHovered(false);
            }
        };

        raf.current = requestAnimationFrame(animate);
        window.addEventListener("mousemove", onMove);
        document.addEventListener("mouseover", onOver);
        document.addEventListener("mouseout", onOut);

        return () => {
            cancelAnimationFrame(raf.current);
            window.removeEventListener("mousemove", onMove);
            document.removeEventListener("mouseover", onOver);
            document.removeEventListener("mouseout", onOut);
        };
    }, []);

    return (
        <>
            <div ref={dotRef} className={`cur-dot${hovered ? " hovered" : ""}`} aria-hidden="true" />
            <div ref={ringRef} className={`cur-ring${hovered ? " hovered" : ""}`} aria-hidden="true" />
        </>
    );
}

/**
 * Thin gold progress bar at the very top of the page that tracks scroll depth.
 */
function ScrollProgressBar() {
    const barRef = useRef(null);

    useEffect(() => {
        const onScroll = () => {
            const el = barRef.current;
            if (!el) return;
            const scrolled = window.scrollY;
            const total = document.body.scrollHeight - window.innerHeight;
            el.style.width = total > 0 ? `${(scrolled / total) * 100}%` : "0%";
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return <div ref={barRef} className="scroll-progress" aria-hidden="true" />;
}

/**
 * Floating "back to top" button that appears after scrolling 400 px.
 */
function BackToTop() {
    const btnRef = useRef(null);

    useEffect(() => {
        const onScroll = () => {
            if (btnRef.current) {
                btnRef.current.classList.toggle("visible", window.scrollY > 400);
            }
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

    return (
        <button ref={btnRef} className="back-top" onClick={scrollTop} aria-label="Back to top">
            ↑
        </button>
    );
}

/* ═══════════════════════════════════════════════════════════════════════════
   SMALL RE-USABLE COMPONENTS
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Renders the hero heading with each word wrapped in a span that plays the
 * word-reveal CSS animation at a staggered delay.
 */
function AnimatedHeading({ lines }) {
    let wordIndex = 0;

    return (
        <h1 className="hero__heading">
            {lines.map((line, li) => (
                <span key={li} style={{ display: "block" }}>
                    {line.words.map((word, wi) => {
                        const delay = `${0.55 + wordIndex++ * 0.09}s`;
                        return (
                            <span key={wi} className="word-wrap">
                                <span className="word" style={{ animationDelay: delay }}>
                                    {word.em
                                        ? <em>{word.text}</em>
                                        : word.text}
                                </span>
                            </span>
                        );
                    })}
                </span>
            ))}
        </h1>
    );
}

/** Availability badge with pulsing green dot */
function AvailBadge({ available }) {
    if (!available) return null;
    return (
        <div className="hero__avail" aria-label="Available for work">
            <span className="avail-dot" aria-hidden="true" />
            Available for Work
        </div>
    );
}

/** Social icon links */
function SocialLinks({ links }) {
    const items = [
        { key: "github", label: "GH", href: links?.github },
        { key: "linkedin", label: "LI", href: links?.linkedin },
        { key: "twitter", label: "TW", href: links?.twitter },
    ].filter((s) => s.href);

    if (!items.length) return null;

    return (
        <div className="hero__social">
            {items.map((s) => (
                <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer"
                    className="hero__soc-link" aria-label={s.key}>
                    {s.label}
                </a>
            ))}
        </div>
    );
}

/** Profile card displayed in the hero right column */
function ProfileCard({ profile }) {
    const stats = Array.isArray(profile.heroStats) ? profile.heroStats : [];

    return (
        <div className="pcard" aria-label="Profile summary">
            <div className="pcard__body">
                {/* Traffic-light dots */}
                <div className="pcard__dots" aria-hidden="true">
                    <span className="pcard-dot pcard-dot--r" />
                    <span className="pcard-dot pcard-dot--y" />
                    <span className="pcard-dot pcard-dot--g" />
                </div>

                {/* Avatar */}
                <div className="pcard__av" aria-hidden="true">
                    {initials(profile.name)}
                </div>

                <p className="pcard__name">{profile.name}</p>
                <p className="pcard__role">Shopify Developer · Frontend Engineer</p>

                {/* Stats from DB heroStats JSON field */}
                {stats.length > 0 && (
                    <div className="pcard__stats">
                        {stats.slice(0, 3).map((s) => (
                            <div key={s.label} className="pcard__stat">
                                <div className="pcard__stat-val">{s.value}</div>
                                <div className="pcard__stat-lbl">
                                    {/* Shorten label for the tight card space */}
                                    {(s.label ?? "").split(" ")[0]}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Top skills as tags */}
                <div className="pcard__tags">
                    {["Shopify", "React", "TypeScript", "Node.js"].map((t) => (
                        <span key={t} className="pcard__tag">{t}</span>
                    ))}
                </div>
            </div>
        </div>
    );
}

/** Single stat with count-up animation */
function StatItem({ stat }) {
    const { value, ref } = useCountUp(Number(stat.value) || 0, 1800);
    return (
        <div className="stat" ref={ref}>
            <div className="stat__val">{value}{stat.suffix ?? "+"}</div>
            <div className="stat__lbl">{stat.label}</div>
        </div>
    );
}

/** Skill card with animated fill bar triggered by scroll reveal */
function SkillCard({ skill }) {
    const ref = useScrollReveal(0.3);
    return (
        <div
            className="skill-card reveal"
            ref={ref}
            style={{ "--fill": `${skill.proficiency}%` }}
        >
            <div className="skill-card__row">
                <span className="skill-card__nm">{skill.name}</span>
                <span className="skill-card__pct">{skill.proficiency}%</span>
            </div>
            <div className="skill-card__track">
                <div className="skill-card__fill" aria-hidden="true" />
            </div>
        </div>
    );
}

/** Project card with category-tinted thumbnail */
function ProjectCard({ project, index }) {
    const ref = useScrollReveal(0.15);
    return (
        <article
            className="proj-card reveal"
            ref={ref}
            style={{ transitionDelay: `${index * 0.10}s` }}
        >
            {/* Thumbnail */}
            <div className={`proj-card__thumb proj-card__thumb--${project.category ?? "other"}`}>
                <span className="proj-card__num" aria-hidden="true">0{index + 1}</span>
                <span className="proj-card__cat">{project.category}</span>
            </div>

            {/* Body */}
            <div className="proj-card__body">
                <h3 className="proj-card__title">{project.title}</h3>
                <p className="proj-card__desc">{project.shortDesc}</p>

                {/* Results */}
                {Array.isArray(project.results) && project.results.length > 0 && (
                    <div className="proj-card__results">
                        {project.results.map((r) => (
                            <span key={r} className="result-tag">{r}</span>
                        ))}
                    </div>
                )}

                {/* Tech stack */}
                {Array.isArray(project.techStack) && project.techStack.length > 0 && (
                    <div className="proj-card__stack">
                        {project.techStack.map((t) => (
                            <span key={t} className="stack-tag">{t}</span>
                        ))}
                    </div>
                )}

                {/* Links */}
                <div className="proj-card__links">
                    {project.liveUrl && (
                        <a href={project.liveUrl} className="proj-link proj-link--live"
                            target="_blank" rel="noopener noreferrer">
                            ↗ Live Demo
                        </a>
                    )}
                    {project.repoUrl && (
                        <a href={project.repoUrl} className="proj-link"
                            target="_blank" rel="noopener noreferrer">
                            ⌥ Source
                        </a>
                    )}
                    {!project.liveUrl && !project.repoUrl && (
                        <Link to={`/projects/${project.slug}`} className="proj-link proj-link--live">
                            → View Case Study
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
}

/** Single experience item in the timeline */
function TlItem({ exp }) {
    const start = fmtDate(exp.startDate);
    const end = exp.isCurrent ? "Present" : fmtDate(exp.endDate);

    return (
        <div className={`tl-item${exp.isCurrent ? " current" : ""}`}>
            <div className="tl-dot" aria-hidden="true">
                <div className="tl-dot-ring" />
            </div>
            <div className="tl-card">
                <div className="tl-card__top">
                    <h3 className="tl-card__role">{exp.role}</h3>
                    {exp.isCurrent && <span className="tl-badge">Current</span>}
                </div>
                <div className="tl-card__co">{exp.company}</div>
                <div className="tl-card__dt">{start} — {end}</div>
                <p className="tl-card__dsc">{exp.description}</p>
                {Array.isArray(exp.tags) && exp.tags.length > 0 && (
                    <div className="tl-card__tags">
                        {exp.tags.map((t) => <span key={t} className="tl-tag">{t}</span>)}
                    </div>
                )}
            </div>
        </div>
    );
}

/** Education card */
function EduCard({ edu }) {
    const ref = useScrollReveal(0.2);
    const yr = [edu.startYear, edu.endYear].filter(Boolean).join(" — ");

    return (
        <div className="edu-card reveal" ref={ref}>
            <div className="edu-card__top">
                <h3 className="edu-card__inst">{edu.institution}</h3>
                {yr && <span className="edu-card__yr">{yr}</span>}
            </div>
            <div className="edu-card__deg">{edu.degree}</div>
            <div className="edu-card__field">{edu.field}</div>
            {edu.description && <p className="edu-card__desc">{edu.description}</p>}
        </div>
    );
}

/** Testimonial card used in both marquee rows */
function TCard({ t }) {
    return (
        <blockquote className="t-card">
            <div className="t-card__stars" aria-label={`${t.rating} stars`}>
                {"★".repeat(t.rating ?? 5)}
            </div>
            <p className="t-card__q">"{t.content}"</p>
            <footer className="t-card__by">
                <div className="t-card__av" aria-hidden="true">{initials(t.authorName)}</div>
                <div>
                    <div className="t-card__nm">{t.authorName}</div>
                    <div className="t-card__mt">
                        {[t.authorTitle, t.authorCompany].filter(Boolean).join(" · ")}
                    </div>
                </div>
            </footer>
        </blockquote>
    );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE SECTIONS
   ═══════════════════════════════════════════════════════════════════════════ */

function HeroSection({ profile, mouse }) {
    /* Hero heading broken into lines + word objects */
    const headingLines = [
        { words: [{ text: "Crafting" }] },
        { words: [{ text: "digital", em: true }] },
        { words: [{ text: "experiences." }] },
    ];

    const stats = Array.isArray(profile.heroStats) ? profile.heroStats : [];
    const social = typeof profile.socialLinks === "object" && profile.socialLinks !== null
        ? profile.socialLinks
        : {};

    return (
        <section className="hero glow-section" aria-label="Hero introduction">
            {/* Background layers */}
            <div className="hero__canvas" aria-hidden="true">
                <div className="hero__grid" />
                {/* Parallax orbs follow mouse */}
                <div className="hero__orb hero__orb--a"
                    style={{ transform: `translate(${mouse.x * -28}px, ${mouse.y * -22}px)` }} />
                <div className="hero__orb hero__orb--b"
                    style={{ transform: `translate(${mouse.x * 18}px, ${mouse.y * 18}px)` }} />
                <div className="hero__orb hero__orb--c"
                    style={{ transform: `translate(${mouse.x * -12}px, ${mouse.y * -10}px)` }} />
            </div>

            <div className="container">
                <div className="hero__inner">

                    {/* ── Left: copy ── */}
                    <div className="hero__content">
                        <AvailBadge available={profile.availableForWork} />

                        {profile.name && (
                            <p className="hero__sub">
                                Hi, I'm <strong>{profile.name}</strong>
                            </p>
                        )}

                        <AnimatedHeading lines={headingLines} />

                        {profile.bio && (
                            <p className="hero__tag">{profile.bio}</p>
                        )}

                        <div className="hero__ctas">
                            <Link to="/projects" className="btn-gold">View My Work →</Link>
                            <Link to="/contact" className="btn-ghost">Say Hello</Link>
                        </div>

                        <SocialLinks links={social} />

                        <div className="hero__scroll" aria-hidden="true">
                            <span className="scroll-line" />
                            Scroll to explore
                        </div>
                    </div>

                    {/* ── Right: profile card ── */}
                    <div className="hero__visual" aria-hidden="true">
                        <ProfileCard profile={profile} />

                        {/* Floating achievement badges */}
                        <div className="hero__floats">
                            <span className="fbadge fbadge--1">🛍 Shopify Expert</span>
                            <span className="fbadge fbadge--2">⚛️ React Dev</span>
                            <span className="fbadge fbadge--3">📘 TypeScript</span>
                            <span className="fbadge fbadge--4">⚡ 99 Lighthouse</span>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}

function StatsBar({ heroStats }) {
    const stats = Array.isArray(heroStats) ? heroStats : [];
    if (!stats.length) return null;

    return (
        <div className="stats-bar">
            <div className="container">
                <div className="stats-bar__grid">
                    {stats.map((s) => <StatItem key={s.label} stat={s} />)}
                </div>
            </div>
        </div>
    );
}

/* Scrolling tech-stack marquee between stats and services */
function TechMarquee() {
    /* Double for seamless loop */
    const doubled = [...TECH_STACK, ...TECH_STACK];
    return (
        <div className="tech-marquee" aria-hidden="true">
            <div className="tech-track">
                {doubled.map((t, i) => (
                    <span key={i} className="tech-item">
                        <span className="tech-dot" />
                        {t}
                    </span>
                ))}
            </div>
        </div>
    );
}

function ServicesSection() {
    const { glowRef, glowStyle } = useSectionGlow();
    const hRef = useScrollReveal();

    return (
        <section
            className="section glow-section"
            ref={glowRef}
            style={glowStyle}
            aria-labelledby="svc-heading"
        >
            <div className="container">
                <div className="svc__hdr reveal" ref={hRef}>
                    <div className="s-label">What I Do</div>
                    <h2 className="s-heading" id="svc-heading">
                        Services &amp; <span>Specialties</span>
                    </h2>
                </div>

                <div className="svc__grid">
                    {SERVICES.map((s, i) => (
                        <div key={s.title} className={`svc-card reveal d${i + 1}`} ref={useScrollReveal(0.15)}>
                            <span className="svc-card__icon" aria-hidden="true">{s.icon}</span>
                            <h3 className="svc-card__title">{s.title}</h3>
                            <p className="svc-card__desc">{s.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function SkillsSection({ skills }) {
    const [activeTab, setActiveTab] = useState("all");
    const { glowRef, glowStyle } = useSectionGlow();
    const hRef = useScrollReveal();

    const filtered = activeTab === "all"
        ? skills
        : skills.filter((s) => s.category === activeTab);

    return (
        <section
            className="section section--raised glow-section"
            ref={glowRef}
            style={glowStyle}
            aria-labelledby="skills-heading"
        >
            <div className="container">
                <div className="skills__hdr">
                    <div className="reveal" ref={hRef}>
                        <div className="s-label">What I Work With</div>
                        <h2 className="s-heading" id="skills-heading">
                            Skills &amp; <span>Expertise</span>
                        </h2>
                    </div>

                    {/* Category filter tabs */}
                    <div className="skills__tabs" role="tablist" aria-label="Filter skills by category">
                        {SKILL_TABS.map((tab) => (
                            <button
                                key={tab.key}
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                className={`skills__tab${activeTab === tab.key ? " active" : ""}`}
                                onClick={() => setActiveTab(tab.key)}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="skills__grid" role="tabpanel">
                    {filtered.map((skill) => (
                        <SkillCard key={skill.id} skill={skill} />
                    ))}
                </div>
            </div>
        </section>
    );
}

function ProjectsSection({ projects }) {
    const { glowRef, glowStyle } = useSectionGlow();
    const hRef = useScrollReveal();

    return (
        <section
            className="section glow-section"
            ref={glowRef}
            style={glowStyle}
            aria-labelledby="proj-heading"
        >
            <div className="container">
                <div className="projects__hdr reveal" ref={hRef}>
                    <div className="s-label s-label--center">Selected Work</div>
                    <h2 className="s-heading" id="proj-heading" style={{ textAlign: "center" }}>
                        Featured <span>Projects</span>
                    </h2>
                    <p style={{
                        color: "var(--tx-2)", maxWidth: "46ch", marginInline: "auto",
                        marginTop: "0.875rem", fontSize: "0.92rem", lineHeight: "1.78", textAlign: "center"
                    }}>
                        A curated selection — from high-performance Shopify themes to full-stack
                        web applications.
                    </p>
                </div>

                <div className="projects__grid">
                    {projects.map((p, i) => (
                        <ProjectCard key={p.id} project={p} index={i} />
                    ))}
                </div>

                <div className="projects__more">
                    <Link to="/projects" className="btn-ghost">View All Projects →</Link>
                </div>
            </div>
        </section>
    );
}

function ExperienceSection({ experiences }) {
    const { glowRef, glowStyle } = useSectionGlow();
    const asideRef = useScrollReveal();
    const timelineRef = useScrollReveal();

    return (
        <section
            className="section section--raised glow-section"
            ref={glowRef}
            style={glowStyle}
            aria-labelledby="exp-heading"
        >
            <div className="container">
                <div className="exp__layout">
                    {/* Sticky left heading */}
                    <div className="exp__aside reveal-left" ref={asideRef}>
                        <div className="s-label">Career Path</div>
                        <h2 className="s-heading" id="exp-heading">
                            Work <span>Experience</span>
                        </h2>
                        <p className="exp__sub">
                            Building production-grade e-commerce solutions and web applications
                            across agencies, studios, and freelance work.
                        </p>
                    </div>

                    {/* Timeline */}
                    <div className="tl reveal-right" ref={timelineRef}
                        aria-label="Work experience timeline">
                        {experiences.map((exp) => (
                            <TlItem key={exp.id} exp={exp} />
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

function EducationSection({ educations }) {
    const { glowRef, glowStyle } = useSectionGlow();
    const hRef = useScrollReveal();

    if (!educations?.length) return null;

    return (
        <section
            className="section glow-section"
            ref={glowRef}
            style={glowStyle}
            aria-labelledby="edu-heading"
        >
            <div className="container">
                <div className="reveal" ref={hRef}>
                    <div className="s-label">Academic Background</div>
                    <h2 className="s-heading" id="edu-heading">
                        Education &amp; <span>Learning</span>
                    </h2>
                </div>

                <div className="edu__grid">
                    {educations.map((edu) => (
                        <EduCard key={edu.id} edu={edu} />
                    ))}
                </div>
            </div>
        </section>
    );
}

function TestimonialsSection({ testimonials }) {
    const { glowRef, glowStyle } = useSectionGlow();
    const hRef = useScrollReveal();

    /* Double for seamless loop on each row */
    const doubled = [...testimonials, ...testimonials];
    const reversed = [...doubled].reverse();

    return (
        <section
            className="section section--raised glow-section"
            ref={glowRef}
            style={glowStyle}
            aria-labelledby="testi-heading"
        >
            {/* Header inside the max-width container */}
            <div className="container">
                <div className="testimonials__hdr reveal" ref={hRef}>
                    <div className="s-label s-label--center">Kind Words</div>
                    <h2 className="s-heading" id="testi-heading" style={{ textAlign: "center" }}>
                        Client <span>Testimonials</span>
                    </h2>
                </div>
            </div>

            {/* Full-width marquee */}
            <div className="marquee-wrap" aria-label="Client testimonials">
                <div className="marquee-rows">
                    <div className="marquee-row" aria-hidden="true">
                        {doubled.map((t, i) => <TCard key={`r1-${t.id}-${i}`} t={t} />)}
                    </div>
                    <div className="marquee-row marquee-row--rev" aria-hidden="true">
                        {reversed.map((t, i) => <TCard key={`r2-${t.id}-${i}`} t={t} />)}
                    </div>
                </div>
            </div>
        </section>
    );
}

function CtaSection({ profile }) {
    const { glowRef, glowStyle } = useSectionGlow();
    const ref = useScrollReveal();

    return (
        <section
            className="section glow-section"
            ref={glowRef}
            style={{
                ...glowStyle,
                /* Extra centred ambient glow for this section */
                background: "radial-gradient(ellipse 70% 80% at 50% 50%, rgba(201,162,39,0.06) 0%, transparent 70%)",
            }}
            aria-labelledby="cta-heading"
        >
            <div className="container">
                <div className="cta__inner reveal" ref={ref}>
                    <h2 className="cta__heading" id="cta-heading">
                        Ready to build<br />
                        something <span>great?</span>
                    </h2>
                    <p className="cta__sub">
                        Have a project in mind? Whether it's a Shopify store, a web app,
                        or just an idea — I'd love to hear about it.
                    </p>
                    <div className="cta__acts">
                        <Link to="/contact" className="btn-gold">Start a Project →</Link>
                        {profile?.resumeUrl && (
                            <a href={profile.resumeUrl} className="btn-ghost"
                                download target="_blank" rel="noopener noreferrer">
                                Download CV
                            </a>
                        )}
                    </div>
                    {profile?.email && (
                        <p className="cta__email">
                            Or email me directly at{" "}
                            <a href={`mailto:${profile.email}`}>{profile.email}</a>
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */

export default function HomePage1() {
    const { profile, skills, projects, experiences, testimonials, educations } =
        useLoaderData();

    const mouse = useMouseParallax();

    /* Fallback: if profile is missing, render nothing gracefully */
    if (!profile) {
        return (
            <main className="hp" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100svh" }}>
                <p style={{ color: "var(--tx-2)" }}>
                    No profile found. Add one via the admin dashboard.
                </p>
            </main>
        );
    }

    return (
        <main className="hp">
            {/* Global UI */}
            <CustomCursor />
            <ScrollProgressBar />
            <BackToTop />

            {/* Page content */}
            <HeroSection profile={profile} mouse={mouse} />

            <StatsBar heroStats={profile.heroStats} />

            <TechMarquee />

            <div className="hp-divider" />

            <ServicesSection />

            <div className="hp-divider" />

            <SkillsSection skills={skills} />

            <div className="hp-divider" />

            <ProjectsSection projects={projects} />

            <div className="hp-divider" />

            <ExperienceSection experiences={experiences} />

            {educations?.length > 0 && (
                <>
                    <div className="hp-divider" />
                    <EducationSection educations={educations} />
                </>
            )}

            <div className="hp-divider" />

            <TestimonialsSection testimonials={testimonials} />

            <div className="hp-divider" />

            <CtaSection profile={profile} />
        </main>
    );
}