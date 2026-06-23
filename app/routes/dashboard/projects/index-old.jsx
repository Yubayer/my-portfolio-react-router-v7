import { useState, useMemo } from "react";
import { Link, useLoaderData } from "react-router";
import "../../../css/dashboard/projects/index.css";
import prisma from "../../../db.server";

// ── Skeleton card ─────────────────────────────────────────────────────────────
function SkeletonCard() {
    return (
        <div className="proj-card" style={{ pointerEvents: "none" }}>
            <div className="proj-skeleton-thumb" />
            <div className="proj-card-body">
                <div className="proj-skeleton-line" style={{ width: "40%", marginBottom: 12 }} />
                <div className="proj-skeleton-line" style={{ width: "80%" }} />
                <div className="proj-skeleton-line" style={{ width: "60%" }} />
                <div className="proj-skeleton-line" style={{ width: "30%", marginTop: 16 }} />
            </div>
        </div>
    );
}

// ── Single project card ───────────────────────────────────────────────────────
function ProjectCard({ project, index }) {
    const formattedDate = project.createdAt
        ? new Date(project.createdAt).toLocaleDateString("en-US", {
            year: "numeric", month: "short", day: "numeric",
        })
        : null;

    const techList = Array.isArray(project.techStack) ? project.techStack : [];
    const tagList = Array.isArray(project.tags) ? project.tags : [];
    const visibleTC = techList.slice(0, 4);
    const extraTC = techList.length - visibleTC.length;

    return (
        <article
            className="proj-card"
            style={{ "--delay": `${index * 55}ms` }}
        >
            {/* Thumbnail */}
            <div className="proj-card-thumb-wrap">
                {project.thumbnailUrl ? (
                    <img
                        src={project.thumbnailUrl}
                        alt={project.title}
                        loading="lazy"
                    />
                ) : (
                    <div className="proj-thumb-placeholder">◈</div>
                )}

                {/* Hover overlay */}
                <div className="proj-thumb-overlay">
                    <Link
                        to={`/dashboard/projects/${project.id}`}
                        className="proj-overlay-btn"
                        onClick={e => e.stopPropagation()}
                    >
                        ✎ Edit
                    </Link>
                    {project.liveUrl && (
                        <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="proj-overlay-btn"
                            onClick={e => e.stopPropagation()}
                        >
                            ↗ Live
                        </a>
                    )}
                </div>
            </div>

            {/* Body */}
            <div className="proj-card-body">
                <div className="proj-card-meta">
                    {project.category && (
                        <span className="proj-card-category">{project.category}</span>
                    )}
                    <span className="proj-card-visibility">
                        <span className={`vis-dot ${project.isVisible ? "visible" : ""}`} />
                        {project.isVisible ? "Public" : "Hidden"}
                    </span>
                </div>

                <h3 className="proj-card-title">{project.title}</h3>

                {project.shortDesc && (
                    <p className="proj-card-desc">{project.shortDesc}</p>
                )}

                {/* Tech + Tags */}
                {(visibleTC.length > 0 || tagList.length > 0) && (
                    <div className="proj-card-tech">
                        {visibleTC.map((t, i) => (
                            <span key={t + i} className="proj-tech-pill">{t}</span>
                        ))}
                        {extraTC > 0 && (
                            <span className="proj-tech-pill">+{extraTC}</span>
                        )}
                        {tagList.slice(0, 2).map((t, i) => (
                            <span key={t + i} className="proj-tag-pill">{t}</span>
                        ))}
                    </div>
                )}

                {/* Footer */}
                <div className="proj-card-footer">
                    <span className="proj-card-date">
                        {formattedDate ?? "—"}
                    </span>
                    <div className="proj-card-links">
                        {project.liveUrl && (
                            <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="proj-link-icon"
                                title="Live Preview"
                            >↗</a>
                        )}
                        {project.repoUrl && (
                            <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="proj-link-icon"
                                title="Source Code"
                            >⌥</a>
                        )}
                        <Link
                            to={`/dashboard/projects/${project.id}`}
                            className="proj-link-icon"
                            title="Edit"
                        >✎</Link>
                    </div>
                </div>
            </div>
        </article>
    );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ProjectsPage() {
    const { projects = [] } = useLoaderData();

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");   // all | visible | hidden
    const [viewMode, setViewMode] = useState("grid");  // grid | list

    const CATEGORIES = useMemo(() => {
        const cats = [...new Set(projects.map(p => p.category).filter(Boolean))];
        return cats;
    }, [projects]);

    const [activeCategory, setActiveCategory] = useState("all");

    const filtered = useMemo(() => {
        return projects.filter(p => {
            const q = search.toLowerCase();
            const matchesSearch =
                !q ||
                p.title?.toLowerCase().includes(q) ||
                p.shortDesc?.toLowerCase().includes(q) ||
                p.techStack?.some(t => t.toLowerCase().includes(q)) ||
                p.tags?.some(t => t.toLowerCase().includes(q));

            const matchesVis =
                filter === "all" ||
                (filter === "visible" && p.isVisible) ||
                (filter === "hidden" && !p.isVisible);

            const matchesCat =
                activeCategory === "all" || p.category === activeCategory;

            return matchesSearch && matchesVis && matchesCat;
        });
    }, [projects, search, filter, activeCategory]);

    // Stats
    const total = projects.length;
    const visible = projects.filter(p => p.isVisible).length;
    const hidden = total - visible;

    return (
        <div className="proj-root">

            {/* ── Top nav ─────────────────────────────────────────────────── */}
            <div className="proj-top-nav">
                <div>
                    <div className="proj-breadcrumb">Dashboard</div>
                    <h1 className="proj-page-title">Projects</h1>
                </div>
                <div className="proj-nav-right">
                    <Link to="/dashboard/projects/new" className="btn-new-project">
                        <span>+</span> New Project
                    </Link>
                </div>
            </div>

            {/* ── Stats row ───────────────────────────────────────────────── */}
            <div className="proj-stats-row">
                <div className="proj-stat-card">
                    <span className="proj-stat-label">Total</span>
                    <span className="proj-stat-value">{total}</span>
                    <span className="proj-stat-sub">All projects</span>
                </div>
                <div className="proj-stat-card">
                    <span className="proj-stat-label">Published</span>
                    <span className="proj-stat-value">{visible}</span>
                    <span className="proj-stat-sub">Publicly visible</span>
                </div>
                <div className="proj-stat-card">
                    <span className="proj-stat-label">Hidden</span>
                    <span className="proj-stat-value">{hidden}</span>
                    <span className="proj-stat-sub">Not visible</span>
                </div>
                <div className="proj-stat-card">
                    <span className="proj-stat-label">Showing</span>
                    <span className="proj-stat-value">{filtered.length}</span>
                    <span className="proj-stat-sub">After filters</span>
                </div>
            </div>

            {/* ── Toolbar ─────────────────────────────────────────────────── */}
            <div className="proj-toolbar">
                {/* Search */}
                <div className="proj-search-wrap">
                    <span className="proj-search-icon">⌕</span>
                    <input
                        className="proj-search"
                        type="text"
                        placeholder="Search title, tech, tags…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                {/* Visibility filter */}
                {["all", "visible", "hidden"].map(v => (
                    <button
                        key={v}
                        className={`proj-filter-btn ${filter === v ? "active" : ""}`}
                        onClick={() => setFilter(v)}
                    >
                        {v.charAt(0).toUpperCase() + v.slice(1)}
                    </button>
                ))}

                {/* Category filter */}
                {CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        className={`proj-filter-btn ${activeCategory === cat ? "active" : ""}`}
                        onClick={() => setActiveCategory(prev => prev === cat ? "all" : cat)}
                    >
                        {cat}
                    </button>
                ))}

                {/* View toggle */}
                <div className="proj-view-toggle">
                    <button
                        className={`proj-view-btn ${viewMode === "grid" ? "active" : ""}`}
                        onClick={() => setViewMode("grid")}
                        title="Grid view"
                    >⊞</button>
                    <button
                        className={`proj-view-btn ${viewMode === "list" ? "active" : ""}`}
                        onClick={() => setViewMode("list")}
                        title="List view"
                    >☰</button>
                </div>
            </div>

            {/* ── Grid ────────────────────────────────────────────────────── */}
            <div className={`proj-grid ${viewMode === "list" ? "list-view" : ""}`}>
                {filtered.length === 0 ? (
                    <div className="proj-empty">
                        <div className="proj-empty-icon">◈</div>
                        <h3 className="proj-empty-title">No projects found</h3>
                        <p className="proj-empty-sub">
                            {search ? "Try a different search term" : "Create your first project to get started"}
                        </p>
                        <Link to="/dashboard/projects/new" className="btn-new-project">
                            + New Project
                        </Link>
                    </div>
                ) : (
                    filtered.map((project, i) => (
                        <ProjectCard key={project.id} project={project} index={i} />
                    ))
                )}
            </div>
        </div>
    );
}

// ── Loader ────────────────────────────────────────────────────────────────────
export async function loader({ request }) {
    const projects = await prisma.project.findMany({
        orderBy: { createdAt: "desc" },
    });
    // Replace with your actual DB fetch
    // e.g. const projects = await db.project.findMany({ orderBy: { createdAt: "desc" } });
    // return { projects };
    return { projects };
}