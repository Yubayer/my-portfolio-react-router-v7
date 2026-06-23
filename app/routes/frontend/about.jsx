/**
 * @file routes/frontend/about.jsx
 * @description Public About page — cinematic editorial layout.
 * Pulls Profile, Skills, Experience, Education from Prisma.
 */

import { useLoaderData } from "react-router";
import { Link } from "react-router";
import { useState, useEffect, useRef } from "react";
import { prisma } from "../../db.server.js";
import "../../css/frontend/about.css";

// ─────────────────────────────────────────────────────────────────────────────
// Meta
// ─────────────────────────────────────────────────────────────────────────────

export function meta({ data }) {
    const name = data?.profile?.name ?? "About";
    return [
        { title: `About — ${name}` },
        { name: "description", content: data?.profile?.tagline ?? "Background, skills, and experience." },
    ];
}

// ─────────────────────────────────────────────────────────────────────────────
// Loader
// ─────────────────────────────────────────────────────────────────────────────

export async function loader() {
    const [profile, skills, experiences, educations] = await Promise.all([
        prisma.profile.findFirst(),
        prisma.skill.findMany({
            where: { isVisible: true },
            orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
        }),
        prisma.experience.findMany({
            where: { isVisible: true },
            orderBy: [{ isCurrent: "desc" }, { sortOrder: "asc" }],
        }),
        prisma.education.findMany({
            where: { isVisible: true },
            orderBy: [{ sortOrder: "asc" }],
        }),
    ]);
    return { profile, skills, experiences, educations };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function initials(name = "") {
    return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function fmtDate(str) {
    if (!str) return "";
    const [y, m] = str.split("-");
    return m
        ? new Date(+y, +m - 1).toLocaleDateString("en-US", { month: "short", year: "numeric" })
        : y;
}

// ─────────────────────────────────────────────────────────────────────────────
// Counter — animates number up when element enters viewport
// ─────────────────────────────────────────────────────────────────────────────

function Counter({ to, suffix = "" }) {
    const [val, setVal] = useState(0);
    const ref = useRef(null);
    const ran = useRef(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting && !ran.current) {
                ran.current = true;
                const start = performance.now();
                const dur = 1400;
                const tick = (now) => {
                    const t = Math.min((now - start) / dur, 1);
                    const ease = 1 - Math.pow(1 - t, 3);
                    setVal(Math.round(ease * to));
                    if (t < 1) requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            }
        }, { threshold: 0.5 });
        io.observe(el);
        return () => io.disconnect();
    }, [to]);

    return <span ref={ref}>{val}{suffix}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

const SKILL_CATS = [
    { value: "all", label: "All" },
    { value: "frontend", label: "Frontend" },
    { value: "backend", label: "Backend" },
    { value: "shopify", label: "Shopify" },
    { value: "tools", label: "Tools" },
    { value: "other", label: "Other" },
];

export default function AboutPage() {
    const { profile, skills, experiences, educations } = useLoaderData();
    const [skillCat, setSkillCat] = useState("all");

    const heroStats = Array.isArray(profile?.heroStats) ? profile.heroStats : [];
    const socialLinks = profile?.socialLinks ?? {};

    const filteredSkills = skillCat === "all"
        ? skills
        : skills.filter(s => s.category === skillCat);

    return (
        <div className="ab">

            {/* ── Background ── */}
            <div className="ab-bg" aria-hidden="true">
                <div className="ab-bg-grid" />
                <div className="ab-orb ab-orb-1" />
                <div className="ab-orb ab-orb-2" />
            </div>

            {/* ─────────────────────────────────────────────────────────────────
          § 1  HERO
      ───────────────────────────────────────────────────────────────── */}
            <section className="ab-hero">
                <div className="ab-wrap">
                    <div className="ab-hero-grid">

                        {/* Left — text */}
                        <div>
                            <div className="ab-eyebrow">
                                <span className="ab-eyebrow-dash" aria-hidden="true" />
                                About me
                            </div>

                            <h1 className="ab-name">{profile?.name ?? "Your Name"}</h1>
                            <p className="ab-role">{profile?.tagline ?? "Full-Stack Developer"}</p>
                            <p className="ab-bio">{profile?.bio ?? "Building exceptional digital experiences through thoughtful design and clean code."}</p>

                            <div className="ab-btns">
                                {profile?.resumeUrl && (
                                    <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="ab-btn-primary">
                                        <DownloadIcon /> Download CV
                                    </a>
                                )}
                                <Link to="/contact" className="ab-btn-ghost">
                                    <MailIcon /> Let's talk
                                </Link>
                                {socialLinks.github && (
                                    <a href={socialLinks.github} target="_blank" rel="noopener noreferrer" className="ab-btn-ghost">
                                        <GithubIcon /> GitHub
                                    </a>
                                )}
                            </div>

                            {heroStats.length > 0 && (
                                <div className="ab-stats">
                                    {heroStats.map((s, i) => {
                                        const num = parseInt(s.value) || 0;
                                        const suf = s.value?.replace(/\d/g, "") ?? "";
                                        return (
                                            <div key={i} className="ab-stat">
                                                <div className="ab-stat-num">
                                                    <Counter to={num} suffix={suf} />
                                                </div>
                                                <div className="ab-stat-label">{s.label}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Right — avatar */}
                        <div className="ab-avatar-wrap">
                            <div className="ab-avatar">
                                {profile?.avatarUrl
                                    ? <img src={profile.avatarUrl} alt={profile.name} />
                                    : <span className="ab-avatar-initials">{initials(profile?.name ?? "AB")}</span>
                                }
                            </div>

                            <div className="ab-badge ab-badge-avail">
                                <span className="ab-avail-dot" />
                                {profile?.availableForWork !== false ? "Available for work" : "Currently engaged"}
                            </div>

                            {profile?.location && (
                                <div className="ab-badge ab-badge-loc">
                                    <PinIcon /> {profile.location}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <div className="ab-rule" aria-hidden="true" />

            {/* ─────────────────────────────────────────────────────────────────
          § 2  SKILLS
      ───────────────────────────────────────────────────────────────── */}
            {skills.length > 0 && (
                <section className="ab-section">
                    <div className="ab-wrap">
                        <div className="ab-sec-head reveal">
                            <h2 className="ab-sec-title">Skills & <span>Technologies</span></h2>

                            {/* Category filter */}
                            <div className="ab-skill-filters">
                                {SKILL_CATS.filter(c =>
                                    c.value === "all" || skills.some(s => s.category === c.value)
                                ).map(cat => (
                                    <button
                                        key={cat.value}
                                        className={`ab-skill-tab${skillCat === cat.value ? " on" : ""}`}
                                        onClick={() => setSkillCat(cat.value)}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="ab-skills-grid">
                            {filteredSkills.map((skill, i) => (
                                <div
                                    key={skill.id}
                                    className="ab-skill"
                                    data-c={skill.category}
                                    style={{ "--d": `${i * 0.04}s` }}
                                >
                                    <div className="ab-skill-icon">
                                        <SkillIcon cat={skill.category} />
                                    </div>
                                    <div className="ab-skill-name">{skill.name}</div>
                                    <div className="ab-skill-cat">{skill.category}</div>
                                    <div className="ab-skill-bar-bg">
                                        <div
                                            className="ab-skill-bar"
                                            style={{ width: `${skill.proficiency}%` }}
                                            role="progressbar"
                                            aria-valuenow={skill.proficiency}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-label={`${skill.name}: ${skill.proficiency}%`}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            <div className="ab-rule" aria-hidden="true" />

            {/* ─────────────────────────────────────────────────────────────────
          § 3  EXPERIENCE
      ───────────────────────────────────────────────────────────────── */}
            {experiences.length > 0 && (
                <section className="ab-section">
                    <div className="ab-wrap">
                        <div className="ab-sec-head reveal">
                            <h2 className="ab-sec-title">Work <span>Experience</span></h2>
                            <span className="ab-sec-sub">{experiences.length} position{experiences.length !== 1 ? "s" : ""}</span>
                        </div>

                        <div className="ab-timeline">
                            {experiences.map((exp, i) => {
                                const tags = Array.isArray(exp.tags) ? exp.tags : [];
                                return (
                                    <div
                                        key={exp.id}
                                        className="ab-exp"
                                        style={{ "--d": `${0.1 + i * 0.1}s` }}
                                    >
                                        {/* Dot + line column */}
                                        <div className="ab-exp-dot-wrap">
                                            <div className="ab-exp-dot" />
                                            <div className="ab-exp-line" />
                                        </div>

                                        {/* Card */}
                                        <div className="ab-exp-card">
                                            <div className="ab-exp-header">
                                                <div className="ab-exp-titles">
                                                    <div className="ab-exp-role">{exp.role}</div>
                                                    <div className="ab-exp-meta">
                                                        <BriefcaseIcon />
                                                        {exp.companyUrl
                                                            ? <a href={exp.companyUrl} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>{exp.company}</a>
                                                            : exp.company
                                                        }
                                                        {exp.location && (
                                                            <>
                                                                <span className="ab-exp-meta-sep">·</span>
                                                                <span className="ab-exp-location">{exp.location}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="ab-exp-right">
                                                    <div className="ab-exp-date">
                                                        {fmtDate(exp.startDate)} — {exp.isCurrent ? "Present" : fmtDate(exp.endDate)}
                                                    </div>
                                                    {exp.isCurrent && (
                                                        <span className="ab-current-badge">Current</span>
                                                    )}
                                                </div>
                                            </div>

                                            {exp.description && (
                                                <p className="ab-exp-desc">{exp.description}</p>
                                            )}

                                            {tags.length > 0 && (
                                                <div className="ab-tags">
                                                    {tags.map(tag => (
                                                        <span key={tag} className="ab-tag">{tag}</span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            <div className="ab-rule" aria-hidden="true" />

            {/* ─────────────────────────────────────────────────────────────────
          § 4  EDUCATION
      ───────────────────────────────────────────────────────────────── */}
            {educations.length > 0 && (
                <section className="ab-section">
                    <div className="ab-wrap">
                        <div className="ab-sec-head reveal">
                            <h2 className="ab-sec-title"><span>Education</span></h2>
                            <span className="ab-sec-sub">{educations.length} institution{educations.length !== 1 ? "s" : ""}</span>
                        </div>

                        <div className="ab-edu-grid">
                            {educations.map((edu, i) => (
                                <div
                                    key={edu.id}
                                    className="ab-edu"
                                    style={{ "--d": `${0.1 + i * 0.1}s` }}
                                >
                                    <div className="ab-edu-icon"><GraduationIcon /></div>
                                    <div className="ab-edu-degree">{edu.degree}</div>
                                    <div className="ab-edu-field">{edu.field}</div>
                                    <div className="ab-edu-school">{edu.institution}</div>
                                    <div className="ab-edu-years">
                                        {edu.startYear} — {edu.endYear ?? "Present"}
                                        {edu.grade && ` · ${edu.grade}`}
                                    </div>
                                    {edu.description && (
                                        <p className="ab-edu-desc">{edu.description}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ─────────────────────────────────────────────────────────────────
          § 5  CTA
      ───────────────────────────────────────────────────────────────── */}
            <section className="ab-cta">
                <div className="ab-wrap">
                    <div className="ab-cta-card reveal">
                        <h2 className="ab-cta-title">
                            Ready to build something <span>exceptional?</span>
                        </h2>
                        <p className="ab-cta-desc">
                            I'm currently available for new projects. Let's discuss how I can
                            help bring your ideas to life.
                        </p>
                        <div className="ab-cta-btns">
                            <Link to="/contact" className="ab-btn-primary">
                                <MailIcon /> Start a project
                            </Link>
                            {profile?.resumeUrl && (
                                <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="ab-btn-ghost">
                                    <DownloadIcon /> Download CV
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────

function SkillIcon({ cat }) {
    if (cat === "frontend") return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
        </svg>
    );
    if (cat === "backend") return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="8" rx="2" /><rect x="2" y="14" width="20" height="8" rx="2" />
            <line x1="6" y1="6" x2="6.01" y2="6" /><line x1="6" y1="18" x2="6.01" y2="18" />
        </svg>
    );
    if (cat === "shopify") return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 01-8 0" />
        </svg>
    );
    if (cat === "tools") return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
        </svg>
    );
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
        </svg>
    );
}

function MailIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7" />
        </svg>
    );
}

function DownloadIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
        </svg>
    );
}

function GithubIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22" />
        </svg>
    );
}

function PinIcon() {
    return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" />
        </svg>
    );
}

function BriefcaseIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
            <line x1="12" y1="12" x2="12" y2="12" />
        </svg>
    );
}

function GraduationIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
    );
}