/**
 * HomePage.jsx  v3
 *
 * Animations & effects:
 *  ✦ Custom gold cursor (dot + lagging ring, "View" state on project cards)
 *  ✦ Scroll progress bar
 *  ✦ Section nav dots (right-side, desktop)
 *  ✦ Per-section mouse spotlight glow
 *  ✦ Hero: typewriter cycling roles, parallax orbs, word reveal
 *  ✦ Shimmer-border profile card
 *  ✦ Magnetic CTA buttons
 *  ✦ 3-D tilt on project cards & testimonial cards
 *  ✦ 6 scroll-reveal variants (fade, left, right, scale, blur, clip)
 *  ✦ Count-up animated stats
 *  ✦ Animated skill bars (IntersectionObserver)
 *  ✦ FAQ accordion with smooth height animation
 *  ✦ Dual-row infinite testimonial marquee (pauses on hover)
 *  ✦ Back-to-top button
 *
 * Sections:
 *  Hero → About Strip → Stats → Tech Marquee →
 *  Services → Skills → Projects → Process →
 *  Experience → Education → Testimonials →
 *  Blog Preview → FAQ Teaser → CTA
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useLoaderData } from "react-router";
// import prisma from "@/db.server";
import "@/css/frontend/homePage/homePage2.css";
import DOMPurify from "isomorphic-dompurify";

/* ═══════════════════════════════════════════════════════════
   LOADER
═══════════════════════════════════════════════════════════ */
// export async function loader() {
//     const [profile, skills, projects, experiences, testimonials, educations, blogPosts, faqs] =
//         await Promise.all([
//             prisma.profile.findFirst(),

//             prisma.skill.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" } }),

//             prisma.project.findMany({ where: { featured: true, isVisible: true }, take: 3, orderBy: { sortOrder: "asc" } }),

//             prisma.experience.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" } }),

//             prisma.testimonial.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" } }),

//             prisma.education.findMany({ where: { isVisible: true }, take: 2, orderBy: { sortOrder: "asc" } }),

//             prisma.blogPost.findMany({ where: { status: "published" }, take: 3, orderBy: { publishedAt: "desc" } }),

//             prisma.faqItem.findMany({ where: { isVisible: true }, take: 4, orderBy: { sortOrder: "asc" } }),
//         ]);

//     return { profile, skills, projects, experiences, testimonials, educations, blogPosts, faqs };
// }

/* ═══════════════════════════════════════════════════════════
   HOOKS
═══════════════════════════════════════════════════════════ */

/** Adds "on" class when element enters viewport. One-shot. */
function useReveal(threshold = 0.12) {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([e]) => { if (e.isIntersecting) { el.classList.add("on"); io.disconnect(); } },
            { threshold }
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return ref;
}

/** Per-section mouse spotlight via CSS custom properties. */
function useSectionGlow() {
    const ref = useRef(null);
    const [glow, setGlow] = useState({ x: 0, y: 0, on: false });
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const mv = (e) => { const r = el.getBoundingClientRect(); setGlow({ x: e.clientX - r.left, y: e.clientY - r.top, on: true }); };
        const ml = () => setGlow(p => ({ ...p, on: false }));
        el.addEventListener("mousemove", mv);
        el.addEventListener("mouseleave", ml);
        return () => { el.removeEventListener("mousemove", mv); el.removeEventListener("mouseleave", ml); };
    }, []);
    return { ref, style: { "--mx": `${glow.x}px`, "--my": `${glow.y}px`, "--mg": glow.on ? 1 : 0 } };
}

/** Normalised mouse position (-1..1) for parallax. */
function useMouseParallax() {
    const [p, setP] = useState({ x: 0, y: 0 });
    useEffect(() => {
        const h = (e) => setP({ x: (e.clientX / window.innerWidth - .5) * 2, y: (e.clientY / window.innerHeight - .5) * 2 });
        window.addEventListener("mousemove", h);
        return () => window.removeEventListener("mousemove", h);
    }, []);
    return p;
}

/** Count from 0 → target with ease-out cubic. Starts on viewport entry. */
function useCountUp(target, dur = 1800) {
    const [val, setVal] = useState(0);
    const [run, setRun] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect(); } }, { threshold: .5 });
        if (ref.current) io.observe(ref.current);
        return () => io.disconnect();
    }, []);
    useEffect(() => {
        if (!run) return;
        let raf;
        const t0 = performance.now();
        const tick = (now) => {
            const p = Math.min((now - t0) / dur, 1);
            setVal(Math.floor((1 - Math.pow(1 - p, 3)) * target));
            if (p < 1) raf = requestAnimationFrame(tick); else setVal(target);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [run, target, dur]);
    return { val, ref };
}

/** Typewriter cycling through an array of strings. */
function useTypewriter(words, typing = 90, deleting = 50, pause = 1800) {
    const [txt, setTxt] = useState("");
    const [idx, setIdx] = useState(0);
    const [phase, setPhase] = useState("type");
    useEffect(() => {
        const w = words[idx];
        let timer;
        if (phase === "type") {
            if (txt.length < w.length) timer = setTimeout(() => setTxt(w.slice(0, txt.length + 1)), typing);
            else timer = setTimeout(() => setPhase("del"), pause);
        } else {
            if (txt.length > 0) timer = setTimeout(() => setTxt(txt.slice(0, -1)), deleting);
            else { setIdx(i => (i + 1) % words.length); setPhase("type"); }
        }
        return () => clearTimeout(timer);
    }, [txt, phase, idx, words, typing, deleting, pause]);
    return txt;
}

/** 3-D tilt on mouse move using RAF + lerp. Touch-safe. */
function useTilt(maxDeg = 9) {
    const ref = useRef(null);
    useEffect(() => {
        if (window.matchMedia("(pointer:coarse)").matches) return;
        const el = ref.current;
        if (!el) return;
        let raf, tgt = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
        const lerp = (a, b, t) => a + (b - a) * t;
        const mv = (e) => { const r = el.getBoundingClientRect(); tgt.x = ((e.clientX - r.left) / r.width - .5) * maxDeg * 2; tgt.y = ((e.clientY - r.top) / r.height - .5) * -maxDeg * 2; };
        const ml = () => { tgt = { x: 0, y: 0 }; };
        const tick = () => { cur.x = lerp(cur.x, tgt.x, .1); cur.y = lerp(cur.y, tgt.y, .1); el.style.transform = `perspective(900px) rotateY(${cur.x}deg) rotateX(${cur.y}deg) translateZ(6px)`; raf = requestAnimationFrame(tick); };
        el.addEventListener("mousemove", mv); el.addEventListener("mouseleave", ml);
        raf = requestAnimationFrame(tick);
        return () => { el.removeEventListener("mousemove", mv); el.removeEventListener("mouseleave", ml); cancelAnimationFrame(raf); el.style.transform = ""; };
    }, [maxDeg]);
    return ref;
}

/** Magnetic attraction toward mouse center. */
function useMagnetic(strength = 0.38) {
    const ref = useRef(null);
    useEffect(() => {
        if (window.matchMedia("(pointer:coarse)").matches) return;
        const el = ref.current;
        if (!el) return;
        let raf, tgt = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
        const lerp = (a, b, t) => a + (b - a) * t;
        const mv = (e) => { const r = el.getBoundingClientRect(); tgt.x = (e.clientX - (r.left + r.width / 2)) * strength; tgt.y = (e.clientY - (r.top + r.height / 2)) * strength; };
        const ml = () => { tgt = { x: 0, y: 0 }; };
        const tick = () => { pos.x = lerp(pos.x, tgt.x, .12); pos.y = lerp(pos.y, tgt.y, .12); el.style.transform = `translate(${pos.x}px,${pos.y}px)`; raf = requestAnimationFrame(tick); };
        el.addEventListener("mousemove", mv); el.addEventListener("mouseleave", ml);
        raf = requestAnimationFrame(tick);
        return () => { el.removeEventListener("mousemove", mv); el.removeEventListener("mouseleave", ml); cancelAnimationFrame(raf); el.style.transform = ""; };
    }, [strength]);
    return ref;
}

/* ═══════════════════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════════════════ */
const TW_ROLES = ["Shopify Developer", "React Engineer", "Frontend Craftsman", "App Builder", "Performance Nerd"];

const SKILL_TABS = [
    { k: "all", l: "All" }, { k: "shopify", l: "Shopify" }, { k: "frontend", l: "Frontend" }, { k: "backend", l: "Backend" }, { k: "tools", l: "Tools" },
];

const SERVICES = [
    { num: "01", icon: "🛍", title: "Shopify Development", desc: "Custom Shopify 2.0 themes from scratch — Section Rendering API, AJAX filters, infinite scroll, variant selectors, and CI/CD GitHub workflows. 99 Lighthouse guaranteed." },
    { num: "02", icon: "⚛️", title: "React & Frontend Eng.", desc: "Modern full-stack apps with React Router v7, TypeScript, and Prisma ORM. Clean architecture, optimised rendering, zero unnecessary re-renders." },
    { num: "03", icon: "🔧", title: "Shopify App Development", desc: "Private and public Shopify apps using Polaris UI, GraphQL Admin API, Shopify CLI 3, and OAuth 2.0 — from concept to App Store listing." },
    { num: "04", icon: "⚡", title: "Performance Optimisation", desc: "Core Web Vitals audit, image pipeline, critical CSS, deferred JS, and lazy loading. I've taken stores from 32 → 99 Lighthouse in under 3 weeks." },
];

const PROCESS = [
    { num: "01", icon: "🔍", title: "Discovery", desc: "Deep-dive brief — your goals, audience, and tech requirements. I ask the questions others skip." },
    { num: "02", icon: "✏️", title: "Design", desc: "Figma wireframes reviewed and approved before a single line of code is written." },
    { num: "03", icon: "⚙️", title: "Development", desc: "Clean, documented code. Live staging link and weekly check-ins throughout." },
    { num: "04", icon: "🚀", title: "Launch & Care", desc: "Full device testing, handover documentation, and 30 days of post-launch support included." },
];

const TECH_STACK = [
    "Shopify Liquid", "Section Rendering API", "React", "TypeScript", "Next.js",
    "React Router v7", "Node.js", "Prisma ORM", "MySQL", "Tailwind CSS",
    "GSAP", "GraphQL", "Shopify CLI", "Git & GitHub", "Figma", "Laravel", "Polaris",
];

/* Section IDs for nav dots */
const NAV_SECTIONS = [
    { id: "hp-hero", label: "Hero" },
    { id: "hp-services", label: "Services" },
    { id: "hp-skills", label: "Skills" },
    { id: "hp-projects", label: "Projects" },
    { id: "hp-process", label: "Process" },
    { id: "hp-experience", label: "Experience" },
    { id: "hp-testimonials", label: "Testimonials" },
    { id: "hp-blog", label: "Blog" },
    { id: "hp-cta", label: "Contact" },
];

/* ═══════════════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════════════ */
const fmtDate = (s) => {
    if (!s) return "";
    const [y, m] = s.split("-");
    return new Date(+y, +m - 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

const initials = (name = "") => name.split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase();

const fmtPublished = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

/* ═══════════════════════════════════════════════════════════
   GLOBAL UI COMPONENTS
═══════════════════════════════════════════════════════════ */

/** Custom cursor: instant gold dot + lagging ring + "View" state on .proj-tilt */
function CustomCursor() {
    const dotRef = useRef(null);
    const ringRef = useRef(null);
    const mouse = useRef({ x: 0, y: 0 });
    const ring = useRef({ x: 0, y: 0 });
    const raf = useRef(null);
    const [st, setSt] = useState("default"); // "default" | "hov" | "view"

    useEffect(() => {
        const mv = (e) => {
            mouse.current = { x: e.clientX, y: e.clientY };
            if (dotRef.current)
                dotRef.current.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
        };

        const lerp = (a, b, t) => a + (b - a) * t;
        const animate = () => {
            ring.current.x = lerp(ring.current.x, mouse.current.x, .1);
            ring.current.y = lerp(ring.current.y, mouse.current.y, .1);
            if (ringRef.current)
                ringRef.current.style.transform = `translate(${ring.current.x}px,${ring.current.y}px) translate(-50%,-50%)`;
            raf.current = requestAnimationFrame(animate);
        };

        const ov = (e) => {
            if (e.target.closest(".proj-tilt")) setSt("view");
            else if (e.target.closest("a,button,[role='button'],.svc-card,.t-card,.skill-card")) setSt("hov");
        };
        const ou = (e) => {
            if (e.target.closest(".proj-tilt,.proj-tilt *,.svc-card,.t-card,.skill-card,a,button")) setSt("default");
        };

        raf.current = requestAnimationFrame(animate);
        window.addEventListener("mousemove", mv);
        document.addEventListener("mouseover", ov);
        document.addEventListener("mouseout", ou);
        return () => {
            cancelAnimationFrame(raf.current);
            window.removeEventListener("mousemove", mv);
            document.removeEventListener("mouseover", ov);
            document.removeEventListener("mouseout", ou);
        };
    }, []);

    return (
        <>
            <div ref={dotRef} className={`cur-dot${st === "hov" ? " hov" : st === "view" ? " view" : ""}`} aria-hidden="true">
                {st === "view" && "VIEW"}
            </div>
            <div ref={ringRef} className={`cur-ring${st === "hov" ? " hov" : st === "view" ? " view" : ""}`} aria-hidden="true" />
        </>
    );
}

/** Thin gold progress bar at page top. */
function ScrollProgress() {
    const ref = useRef(null);
    useEffect(() => {
        const h = () => {
            if (!ref.current) return;
            const s = window.scrollY, t = document.body.scrollHeight - window.innerHeight;
            ref.current.style.width = t > 0 ? `${(s / t) * 100}%` : "0%";
        };
        window.addEventListener("scroll", h, { passive: true });
        return () => window.removeEventListener("scroll", h);
    }, []);
    return <div ref={ref} className="sp-bar" aria-hidden="true" />;
}

/** Right-side section navigation dots. */
function SectionNavDots() {
    const [active, setActive] = useState(0);

    useEffect(() => {
        const els = NAV_SECTIONS.map(s => document.getElementById(s.id)).filter(Boolean);
        const io = new IntersectionObserver(
            (entries) => entries.forEach(e => { if (e.isIntersecting) setActive(NAV_SECTIONS.findIndex(s => s.id === e.target.id)); }),
            { threshold: .4 }
        );
        els.forEach(el => io.observe(el));
        return () => io.disconnect();
    }, []);

    const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

    return (
        <nav className="nav-dots" aria-label="Section navigation">
            {NAV_SECTIONS.map((s, i) => (
                <button key={s.id} className={`nav-dot${i === active ? " active" : ""}`}
                    data-label={s.label} onClick={() => go(s.id)} aria-label={`Go to ${s.label}`} />
            ))}
        </nav>
    );
}

/** Back-to-top button, appears after 400px scroll. */
function BackToTop() {
    const ref = useRef(null);
    useEffect(() => {
        const h = () => ref.current?.classList.toggle("on", window.scrollY > 400);
        window.addEventListener("scroll", h, { passive: true });
        return () => window.removeEventListener("scroll", h);
    }, []);
    return <button ref={ref} className="btt" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button>;
}

/** Magnetic wrapper for CTA buttons. */
function Mag({ children, str = 0.38, className = "" }) {
    const ref = useMagnetic(str);
    return <div ref={ref} className={className}>{children}</div>;
}

/* ═══════════════════════════════════════════════════════════
   SMALL REUSABLE COMPONENTS
═══════════════════════════════════════════════════════════ */

function StatItem({ stat }) {
    const n = parseInt(stat.value, 10) || 0;
    const { val, ref } = useCountUp(n, 1800);
    const suffix = stat.value?.toString().replace(/\d+/, "") || "+";
    return (
        <div className="stat-item" ref={ref}>
            <div className="stat__v">{val}{suffix}</div>
            <div className="stat__l">{stat.label}</div>
        </div>
    );
}

function SkillCard({ skill }) {
    const ref = useReveal(0.3);
    return (
        <div className="skill-card rv rv-s" ref={ref} style={{ "--fill": `${skill.proficiency}%` }}>
            <div className="skill-card__row">
                <span className="skill-card__nm">{skill.name}</span>
                <span className="skill-card__pct">{skill.proficiency}%</span>
            </div>
            <div className="skill-card__track"><div className="skill-card__fill" aria-hidden="true" /></div>
        </div>
    );
}

function ProjectCard({ project, index }) {
    const tiltRef = useTilt(8);
    const revRef = useReveal(0.12);

    return (
        <div className="proj-tilt rv rv-s" ref={(el) => { tiltRef.current = el; revRef.current = el; }}
            style={{ transitionDelay: `${index * .11}s` }}>
            <article className="proj-card">
                {/* Thumb */}
                <div className={`proj-card__thumb proj-card__thumb--${project.category || "other"}`}>
                    <span className="proj-card__num" aria-hidden="true">0{index + 1}</span>
                    <span className="proj-card__cat">{project.category}</span>
                    {/* Hover overlay */}
                    <div className="proj-card__overlay" aria-hidden="true">
                        <p className="proj-card__overlay-title">{project.title}</p>
                        <div className="proj-card__overlay-links">
                            {project.liveUrl && <a href={project.liveUrl} className="ov-link" target="_blank" rel="noopener noreferrer">↗ Live</a>}
                            {project.repoUrl && <a href={project.repoUrl} className="ov-link" target="_blank" rel="noopener noreferrer">⌥ Code</a>}
                            <Link to={`/projects/${project.slug}`} className="ov-link">→ Case Study</Link>
                        </div>
                    </div>
                </div>

                <div className="proj-card__body">
                    <h3 className="proj-card__title">{project.title}</h3>
                    <p className="proj-card__desc">{project.shortDesc}</p>
                    {Array.isArray(project.results) && project.results.length > 0 && (
                        <div className="proj-card__res">
                            {project.results.map(r => <span key={r} className="res-tag">{r}</span>)}
                        </div>
                    )}
                    {Array.isArray(project.techStack) && project.techStack.length > 0 && (
                        <div className="proj-card__stack">
                            {project.techStack.map(t => <span key={t} className="stk-tag">{t}</span>)}
                        </div>
                    )}
                    <div className="proj-card__links">
                        {project.liveUrl && <a href={project.liveUrl} className="plink plink--live" target="_blank" rel="noopener noreferrer">↗ Live Demo</a>}
                        {project.repoUrl && <a href={project.repoUrl} className="plink" target="_blank" rel="noopener noreferrer">⌥ Source</a>}
                    </div>
                </div>
            </article>
        </div>
    );
}

function TlItem({ exp }) {
    const start = fmtDate(exp.startDate);
    const end = exp.isCurrent ? "Present" : fmtDate(exp.endDate);
    return (
        <div className={`tl-item${exp.isCurrent ? " cur" : ""}`}>
            <div className="tl-dot" aria-hidden="true"><div className="tl-ring" /></div>
            <div className="tl-card">
                <div className="tl-card__top">
                    <h3 className="tl-card__role">{exp.role}</h3>
                    {exp.isCurrent && <span className="tl-badge">Current</span>}
                </div>
                <div className="tl-card__co">{exp.company}</div>
                <div className="tl-card__dt">{start} — {end}</div>
                <p className="tl-card__dsc">{exp.description}</p>
                {Array.isArray(exp.tags) && exp.tags.length > 0 && (
                    <div className="tl-card__tags">{exp.tags.map(t => <span key={t} className="tltag">{t}</span>)}</div>
                )}
            </div>
        </div>
    );
}

function EduCard({ edu }) {
    const ref = useReveal(0.2);
    const yr = [edu.startYear, edu.endYear].filter(Boolean).join(" — ");
    return (
        <div className="edu-card rv" ref={ref}>
            <div className="edu-card__top">
                <h3 className="edu-card__inst">{edu.institution}</h3>
                {yr && <span className="edu-card__yr">{yr}</span>}
            </div>
            <div className="edu-card__deg">{edu.degree}</div>
            <div className="edu-card__fld">{edu.field}</div>
            {edu.description && <p className="edu-card__dsc">{edu.description}</p>}
        </div>
    );
}

function TCard({ t }) {
    const tiltRef = useTilt(5);
    return (
        <blockquote className="t-card" ref={tiltRef}>
            <div className="t-card__stars" aria-label={`${t.rating} stars`}>{"★".repeat(t.rating || 5)}</div>
            <p className="t-card__q">"{t.content}"</p>
            <footer className="t-card__by">
                <div className="t-card__av" aria-hidden="true">{initials(t.authorName)}</div>
                <div>
                    <div className="t-card__nm">{t.authorName}</div>
                    <div className="t-card__mt">{[t.authorTitle, t.authorCompany].filter(Boolean).join(" · ")}</div>
                </div>
            </footer>
        </blockquote>
    );
}

/** FAQ accordion item with smooth max-height animation */
function FaqItem({ faq }) {
    const [open, setOpen] = useState(false);
    const bodyRef = useRef(null);
    return (
        <div className={`faq-item${open ? " open" : ""}`}>
            <button className="faq-item__q" onClick={() => setOpen(o => !o)} aria-expanded={open}>
                {faq.question}
                <span className="faq-item__icon" aria-hidden="true">+</span>
            </button>
            <div className="faq-item__body" ref={bodyRef}
                style={{ maxHeight: open ? bodyRef.current?.scrollHeight + "px" : 0 }}>
                <div className="faq-item__body-inner">{faq.answer}</div>
            </div>
        </div>
    );
}

function BlogCard({ post, featured = false }) {
    const ref = useReveal(0.15);
    const firstTag = Array.isArray(post.tags) ? post.tags[0] : null;
    return (
        <div className={`blog-card${featured ? " blog-card--featured" : ""} rv`} ref={ref}>
            <div className="blog-card__meta">
                {firstTag && <span className="blog-card__tag">{firstTag}</span>}
                <span className="blog-card__rt">{post.readTime}m read</span>
                <span className="blog-card__date">{fmtPublished(post.publishedAt)}</span>
            </div>
            <Link to={`/blog/${post.slug}`} className="blog-card__title">{post.title}</Link>
            {featured && <p className="blog-card__exc">{post.excerpt}</p>}
            <Link to={`/blog/${post.slug}`} className="blog-card__cta">Read article →</Link>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════
   PAGE SECTIONS
═══════════════════════════════════════════════════════════ */

function HeroSection({ profile, mouse }) {
    const tw = useTypewriter(TW_ROLES, 90, 50, 1800);
    const stats = Array.isArray(profile.heroStats) ? profile.heroStats : [];
    const social = profile.socialLinks || {};

    return (
        <section id="hp-hero" className="hero glow-s" aria-label="Introduction">
            {/* Background */}
            <div className="hero__mesh" aria-hidden="true">
                <div className="hero__grid" />
                <div className="hero__orb hero__orb--a" style={{ transform: `translate(${mouse.x * -28}px,${mouse.y * -22}px)` }} />
                <div className="hero__orb hero__orb--b" style={{ transform: `translate(${mouse.x * 18}px,${mouse.y * 18}px)` }} />
                <div className="hero__orb hero__orb--c" style={{ transform: `translate(${mouse.x * -14}px,${mouse.y * -10}px)` }} />
            </div>

            <div className="wrap">
                <div className="hero__inner">

                    {/* Left */}
                    <div className="hero__content">
                        {profile.availableForWork && (
                            <div className="hero__avail"><span className="avail-dot" aria-hidden="true" />Available for Work</div>
                        )}

                        {profile.name && <p className="hero__iam">Hi, I'm <strong>{profile.name}</strong></p>}

                        {/* Static first line + animated typewriter line */}
                        <h1 className="hero__h1">
                            Building<br />
                            <em>great</em> things.
                        </h1>

                        <div className="hero__tw-wrap" aria-live="polite">
                            <span className="hero__tw-text">{tw}</span>
                            <span className="hero__cursor" aria-hidden="true" />
                        </div>

                        {/* {profile.bio && <p className="hero__tag">{profile.bio}</p>} */}

                        {profile.bio && (
                            <div
                                className="hero__tag rich-text"
                                dangerouslySetInnerHTML={{
                                    __html: DOMPurify.sanitize(profile.bio),
                                }}
                            />
                        )}

                        <div className="hero__ctas">
                            <Mag str={0.35}><Link to="/projects" className="btn-g">View My Work →</Link></Mag>
                            <Mag str={0.35}><Link to="/contact" className="btn-o">Say Hello</Link></Mag>
                        </div>

                        {Object.values(social).some(Boolean) && (
                            <div className="hero__social">
                                {social.github && <a href={social.github} target="_blank" rel="noopener noreferrer" className="hero__soc" aria-label="GitHub">GH</a>}
                                {social.linkedin && <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="hero__soc" aria-label="LinkedIn">LI</a>}
                                {social.twitter && <a href={social.twitter} target="_blank" rel="noopener noreferrer" className="hero__soc" aria-label="Twitter">TW</a>}
                            </div>
                        )}

                        <div className="hero__scroll" aria-hidden="true">
                            <span className="scroll-line" />Scroll to explore
                        </div>
                    </div>

                    {/* Right — profile card */}
                    <div className="hero__visual" aria-hidden="true">
                        <div className="pcard">
                            <div className="pcard__in">
                                <div className="pcard__dots"><span className="pd pd--r" /><span className="pd pd--y" /><span className="pd pd--g" /></div>
                                <div className="pcard__av">{initials(profile.name)}</div>
                                <p className="pcard__name">{profile.name}</p>
                                <p className="pcard__role">Shopify Developer · Frontend Eng.</p>
                                {stats.length > 0 && (
                                    <div className="pcard__stats">
                                        {stats.slice(0, 3).map(s => (
                                            <div key={s.label} className="ps">
                                                <div className="ps__v">{s.value}</div>
                                                <div className="ps__l">{s.label.split(" ")[0]}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div className="pcard__tags">
                                    {["Shopify", "React", "TypeScript", "Node.js"].map(t => <span key={t} className="ptag">{t}</span>)}
                                </div>
                            </div>
                        </div>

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

function AboutStrip({ profile }) {
    const ref = useReveal();
    return (
        <div className="about-strip">
            <div className="wrap">
                <div className="about-strip__inner rv" ref={ref}>
                    <blockquote className="about-strip__quote">
                        I don't just write code — I build experiences that convert visitors into customers and ideas into products people love.
                    </blockquote>
                    <div className="about-strip__cta">
                        {profile?.location && <p className="about-strip__loc">📍 <span>{profile.location}</span></p>}
                        <Mag><Link to="/about" className="btn-o">About Me</Link></Mag>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatsBar({ heroStats }) {
    const stats = Array.isArray(heroStats) ? heroStats : [];
    if (!stats.length) return null;
    return (
        <div className="stats-bar">
            <div className="wrap">
                <div className="stats-bar__grid">
                    {stats.map(s => <StatItem key={s.label} stat={s} />)}
                </div>
            </div>
        </div>
    );
}

function TechMarquee() {
    const doubled = [...TECH_STACK, ...TECH_STACK];
    return (
        <div className="tmq" aria-hidden="true">
            <div className="tmq-track">
                {doubled.map((t, i) => (
                    <span key={i} className="ti"><span className="ti-dot" />{t}</span>
                ))}
            </div>
        </div>
    );
}

function ServicesSection() {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    return (
        <section id="hp-services" className="section glow-s" ref={ref} style={style} aria-labelledby="svc-h">
            <div className="wrap">
                <div className="rv" ref={hRef}>
                    <div className="slabel">What I Do</div>
                    <h2 className="sheading" id="svc-h">Services &amp; <span>Specialties</span></h2>
                </div>
                <div className="svc__grid">
                    {SERVICES.map((s, i) => {
                        const cr = useReveal(0.15);
                        return (
                            <div key={s.num} className={`svc-card rv rv-s d${i + 1}`} ref={cr}>
                                <div className="svc-card__num" aria-hidden="true">{s.num}</div>
                                <span className="svc-card__icon" aria-hidden="true">{s.icon}</span>
                                <h3 className="svc-card__title">{s.title}</h3>
                                <p className="svc-card__desc">{s.desc}</p>
                                <span className="svc-card__arrow">Learn more →</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

function SkillsSection({ skills }) {
    const [tab, setTab] = useState("all");
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    const filtered = tab === "all" ? skills : skills.filter(s => s.category === tab);
    return (
        <section id="hp-skills" className="section section--raised glow-s" ref={ref} style={style} aria-labelledby="sk-h">
            <div className="wrap">
                <div className="skills__hdr">
                    <div className="rv" ref={hRef}>
                        <div className="slabel">What I Work With</div>
                        <h2 className="sheading" id="sk-h">Skills &amp; <span>Expertise</span></h2>
                    </div>
                    <div className="skills__tabs" role="tablist">
                        {SKILL_TABS.map(t => (
                            <button key={t.k} role="tab" aria-selected={tab === t.k}
                                className={`skills__tab${tab === t.k ? " act" : ""}`} onClick={() => setTab(t.k)}>{t.l}</button>
                        ))}
                    </div>
                </div>
                <div className="skills__grid" role="tabpanel">
                    {filtered.map(sk => <SkillCard key={sk.id} skill={sk} />)}
                </div>
            </div>
        </section>
    );
}

function ProjectsSection({ projects }) {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    return (
        <section id="hp-projects" className="section glow-s" ref={ref} style={style} aria-labelledby="proj-h">
            <div className="wrap">
                <div className="projects__hdr rv" ref={hRef}>
                    <div className="slabel slabel--c">Selected Work</div>
                    <h2 className="sheading" id="proj-h" style={{ textAlign: "center" }}>Featured <span>Projects</span></h2>
                    <p style={{ color: "var(--tx-2)", maxWidth: "46ch", marginInline: "auto", marginTop: ".875rem", fontSize: ".92rem", lineHeight: "1.78", textAlign: "center" }}>
                        High-performance Shopify themes, custom apps, and full-stack applications — built for real results.
                    </p>
                </div>
                <div className="projects__grid">
                    {projects.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
                </div>
                <div className="projects__more">
                    <Mag><Link to="/projects" className="btn-o">View All Projects →</Link></Mag>
                </div>
            </div>
        </section>
    );
}

function ProcessSection() {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    return (
        <section id="hp-process" className="section section--raised glow-s" ref={ref} style={style} aria-labelledby="proc-h">
            <div className="wrap">
                <div className="rv" ref={hRef} style={{ textAlign: "center", marginBottom: "0" }}>
                    <div className="slabel slabel--c">How I Work</div>
                    <h2 className="sheading" id="proc-h" style={{ textAlign: "center" }}>My <span>Process</span></h2>
                </div>
                <div className="process__grid">
                    {PROCESS.map((s, i) => {
                        const pr = useReveal(0.2);
                        return (
                            <div key={s.num} className={`proc-step rv d${i + 1}`} ref={pr}>
                                <div className="proc-step__num" aria-hidden="true">{s.num}</div>
                                <span className="proc-step__icon" aria-hidden="true">{s.icon}</span>
                                <h3 className="proc-step__title">{s.title}</h3>
                                <p className="proc-step__desc">{s.desc}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

function ExperienceSection({ experiences }) {
    const { ref, style } = useSectionGlow();
    const aRef = useReveal();
    const tRef = useReveal();
    return (
        <section id="hp-experience" className="section glow-s" ref={ref} style={style} aria-labelledby="exp-h">
            <div className="wrap">
                <div className="exp__layout">
                    <div className="exp__aside rv-l" ref={aRef}>
                        <div className="slabel">Career Path</div>
                        <h2 className="sheading" id="exp-h">Work <span>Experience</span></h2>
                        <p className="exp__sub">Building production-grade e-commerce solutions and web applications across agencies, studios, and freelance work.</p>
                    </div>
                    <div className="tl rv-r" ref={tRef}>
                        {experiences.map(e => <TlItem key={e.id} exp={e} />)}
                    </div>
                </div>
            </div>
        </section>
    );
}

function EducationSection({ educations }) {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    if (!educations?.length) return null;
    return (
        <section className="section section--raised glow-s" ref={ref} style={style} aria-labelledby="edu-h">
            <div className="wrap">
                <div className="rv" ref={hRef}>
                    <div className="slabel">Academic</div>
                    <h2 className="sheading" id="edu-h">Education &amp; <span>Learning</span></h2>
                </div>
                <div className="edu__grid">{educations.map(e => <EduCard key={e.id} edu={e} />)}</div>
            </div>
        </section>
    );
}

function TestimonialsSection({ testimonials }) {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    const doubled = [...testimonials, ...testimonials];
    const reversed = [...doubled].reverse();
    return (
        <section id="hp-testimonials" className="section glow-s" ref={ref} style={style} aria-labelledby="testi-h">
            <div className="wrap">
                <div className="testi__hdr rv" ref={hRef}>
                    <div className="slabel slabel--c">Kind Words</div>
                    <h2 className="sheading" id="testi-h" style={{ textAlign: "center" }}>Client <span>Testimonials</span></h2>
                </div>
            </div>
            <div className="mq-outer" aria-label="Client testimonials">
                <div className="mq-rows">
                    <div className="mq-row" aria-hidden="true">{doubled.map((t, i) => <TCard key={`r1-${t.id}-${i}`} t={t} />)}</div>
                    <div className="mq-row mq-row--rev" aria-hidden="true">{reversed.map((t, i) => <TCard key={`r2-${t.id}-${i}`} t={t} />)}</div>
                </div>
            </div>
        </section>
    );
}

function BlogPreviewSection({ blogPosts }) {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    if (!blogPosts?.length) return null;
    const [featured, ...rest] = blogPosts;
    return (
        <section id="hp-blog" className="section section--raised glow-s" ref={ref} style={style} aria-labelledby="blog-h">
            <div className="wrap">
                <div className="blog__hdr rv" ref={hRef}>
                    <div>
                        <div className="slabel">From the Blog</div>
                        <h2 className="sheading" id="blog-h">Latest <span>Articles</span></h2>
                    </div>
                    <Mag><Link to="/blog" className="btn-o">All Posts →</Link></Mag>
                </div>
                <div className="blog__grid">
                    <BlogCard post={featured} featured />
                    {rest.map(p => <BlogCard key={p.id} post={p} />)}
                </div>
            </div>
        </section>
    );
}

function FaqTeaserSection({ faqs }) {
    const { ref, style } = useSectionGlow();
    const hRef = useReveal();
    if (!faqs?.length) return null;
    return (
        <section className="section glow-s" ref={ref} style={style} aria-labelledby="faq-h">
            <div className="wrap">
                <div className="faq__hdr rv" ref={hRef}>
                    <div>
                        <div className="slabel">Got Questions?</div>
                        <h2 className="sheading" id="faq-h">Frequently <span>Asked</span></h2>
                    </div>
                    <Mag><Link to="/faq" className="btn-o">All FAQs →</Link></Mag>
                </div>
                <div className="faq-list">
                    {faqs.map(f => <FaqItem key={f.id} faq={f} />)}
                </div>
            </div>
        </section>
    );
}

function CtaSection({ profile }) {
    const { ref, style } = useSectionGlow();
    const iRef = useReveal();
    return (
        <section id="hp-cta" className="section glow-s" ref={ref}
            style={{ ...style, background: "radial-gradient(ellipse 72% 80% at 50% 50%,rgba(201,162,39,.07) 0%,transparent 72%)" }}>
            <div className="wrap">
                <div className="cta-inner rv" ref={iRef}>
                    <h2 className="cta__h">Ready to build<br />something <span>great?</span></h2>
                    <p className="cta__sub">Have a project in mind? Whether it's a Shopify store, a web app, or just an idea — I'd love to hear about it.</p>
                    <div className="cta__acts">
                        <Mag str={0.4}><Link to="/contact" className="btn-g">Start a Project →</Link></Mag>
                        {profile?.resumeUrl && <Mag str={0.4}><a href={profile.resumeUrl} className="btn-o" download target="_blank" rel="noopener noreferrer">Download CV</a></Mag>}
                    </div>
                    {profile?.email && (
                        <p className="cta__email">Or email me: <a href={`mailto:${profile.email}`}>{profile.email}</a></p>
                    )}
                </div>
            </div>
        </section>
    );
}

/* ═══════════════════════════════════════════════════════════
   PAGE COMPONENT
═══════════════════════════════════════════════════════════ */
export default function HomePage2() {
    const { profile, skills, projects, experiences, testimonials, educations, blogPosts, faqs } = useLoaderData();
    const mouse = useMouseParallax();

    if (!profile) return (
        <main className="hp" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100svh" }}>
            <p style={{ color: "var(--tx-2)" }}>No profile found. Add one in the admin dashboard.</p>
        </main>
    );

    return (
        <main className="hp">
            {/* Global overlays */}
            <CustomCursor />
            <ScrollProgress />
            <SectionNavDots />
            <BackToTop />

            {/* Sections */}
            <HeroSection profile={profile} mouse={mouse} />
            <AboutStrip profile={profile} />
            <StatsBar heroStats={profile.heroStats} />
            <TechMarquee />

            <div className="hp-div" />
            <ServicesSection />

            <div className="hp-div" />
            <SkillsSection skills={skills} />

            <div className="hp-div" />
            <ProjectsSection projects={projects} />

            <div className="hp-div" />
            <ProcessSection />

            <div className="hp-div" />
            <ExperienceSection experiences={experiences} />

            {educations?.length > 0 && <>
                <div className="hp-div" />
                <EducationSection educations={educations} />
            </>}

            <div className="hp-div" />
            <TestimonialsSection testimonials={testimonials} />

            {blogPosts?.length > 0 && <>
                <div className="hp-div" />
                <BlogPreviewSection blogPosts={blogPosts} />
            </>}

            {faqs?.length > 0 && <>
                <div className="hp-div" />
                <FaqTeaserSection faqs={faqs} />
            </>}

            <div className="hp-div" />
            <CtaSection profile={profile} />
        </main>
    );
}