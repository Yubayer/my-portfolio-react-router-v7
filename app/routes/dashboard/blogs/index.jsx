import { useState, useMemo } from "react";
import { Link, useLoaderData } from "react-router";
import prisma from "@/db.server";
import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { Button, ButtonGroup, PageHeader } from "@/appComponents/components/Index";
import { SearchField } from "@/appComponents/formFields/formFields";
import { Heading, Text } from "@/appComponents/components/Typography";
import {
    Plus, Eye, EyeOff, Star, Pin, LayoutGrid, List,
    MessageSquare, Clock, Pencil, CalendarDays, BookOpen,
    Tag, ArrowUpRight,
} from "lucide-react";

// ── Loader ────────────────────────────────────────────────────────────────────
export async function loader() {
    const [posts, categories] = await Promise.all([
        prisma.blogPost.findMany({
            orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
            include: {
                category: true,
                tags: { include: { tag: true } },
                _count: { select: { comments: true } },
            },
        }),
        prisma.blogCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
    return { posts, categories };
}

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CFG = {
    published: { variant: "solid-success", label: "Published", dot: true, dotAnim: "live" },
    draft: { variant: "warning", label: "Draft", dot: true },
    archived: { variant: "neutral", label: "Archived" },
};
function statusCfg(s) { return STATUS_CFG[s] ?? STATUS_CFG.draft; }

// ── Category color helpers (all dynamic → inline justified) ───────────────────
const catBg = c => c ? c + "1a" : "rgba(124,110,228,0.1)";
const catBorder = c => c ? c + "45" : "rgba(124,110,228,0.3)";
const catColor = c => c || "var(--color-primary, #7c6ee4)";

// ── Cover placeholder ─────────────────────────────────────────────────────────
function CoverPlaceholder({ category }) {
    const col = category?.color || "#7c6ee4";
    return (
        <div style={{
            width: "100%", height: "100%", position: "relative", overflow: "hidden",
            background: `linear-gradient(135deg, ${col}15 0%, rgba(6,6,14,0.95) 100%)`,
        }}>
            <div style={{
                position: "absolute", inset: 0,
                backgroundImage: `linear-gradient(${col}18 1px, transparent 1px),
                                  linear-gradient(90deg, ${col}18 1px, transparent 1px)`,
                backgroundSize: "22px 22px",
            }} />
            <div style={{
                position: "absolute", inset: 0,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 10,
            }}>
                <div style={{
                    width: 48, height: 48, borderRadius: 13,
                    background: col + "20",
                    border: `1.5px solid ${col}45`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: col, boxShadow: `0 0 24px ${col}28`,
                }}>
                    <BookOpen size={22} />
                </div>
                {category?.name && (
                    <span style={{
                        fontSize: 10, fontWeight: 700, letterSpacing: "0.12em",
                        color: col, opacity: 0.55, textTransform: "uppercase",
                    }}>
                        {category.name}
                    </span>
                )}
            </div>
        </div>
    );
}

// ── CategoryPill — used in card body and filter bar ───────────────────────────
// Renders ONLY the category name (no iconName slug)
function CategoryPill({ category, size = "sm" }) {
    if (!category) return null;
    const fontSize = size === "xs" ? 10 : 11;
    return (
        <span style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            padding: size === "xs" ? "1px 7px" : "2px 9px",
            borderRadius: 999, fontSize, fontWeight: 600,
            background: catBg(category.color),
            color: catColor(category.color),
            border: `1px solid ${catBorder(category.color)}`,
            whiteSpace: "nowrap",
        }}>
            {category.name}
        </span>
    );
}

// ── Stat item — icon + value together cleanly ─────────────────────────────────
function Stat({ icon, value }) {
    return (
        <span style={{
            display: "inline-flex", alignItems: "center", gap: 3,
            fontSize: 11, color: "var(--color-text-muted, #64748b)",
        }}>
            {icon}
            {value}
        </span>
    );
}

// ── BlogCard (grid) ───────────────────────────────────────────────────────────
function BlogCard({ post }) {
    const [hov, setHov] = useState(false);
    const cfg = statusCfg(post.status);
    const tagList = (post.tags || []).map(t => t?.tag?.name ?? t?.name ?? t).filter(Boolean);
    const visibleTags = tagList.slice(0, 3);
    const extraTags = tagList.length - visibleTags.length;

    const date = post.publishedAt ?? post.createdAt;
    const formattedDate = date
        ? new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        : null;

    return (
        <article
            style={{
                background: "var(--color-surface, #0e0e18)",
                border: `1px solid ${post.isFeatured ? "rgba(251,191,36,0.28)" : "rgba(255,255,255,0.07)"}`,
                borderRadius: 16, overflow: "hidden",
                display: "flex", flexDirection: "column",
                transition: "box-shadow 0.22s, transform 0.22s",
                boxShadow: hov ? "0 12px 40px rgba(0,0,0,0.45)" : "0 2px 8px rgba(0,0,0,0.25)",
                transform: hov ? "translateY(-3px)" : "translateY(0)",
                cursor: "default",
            }}
            onMouseEnter={() => setHov(true)}
            onMouseLeave={() => setHov(false)}
        >
            {/* Cover */}
            <div style={{ position: "relative", aspectRatio: "16/9", overflow: "hidden", flexShrink: 0 }}>
                {post.coverImageUrl
                    ? <img
                        src={post.coverImageUrl}
                        alt={post.coverImageAlt || post.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 0.35s", transform: hov ? "scale(1.05)" : "scale(1)" }}
                    />
                    : <CoverPlaceholder category={post.category} />
                }

                {/* Featured / Pinned badge */}
                {(post.isFeatured || post.isPinned) && (
                    <div style={{ position: "absolute", top: 10, left: 10, zIndex: 2 }}>
                        {post.isFeatured
                            ? <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 9px", borderRadius: 999, background: "#fbbf24", color: "#0f172a", fontSize: 10, fontWeight: 800 }}>
                                <Star size={9} fill="currentColor" /> Featured
                            </span>
                            : <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 9px", borderRadius: 999, background: "rgba(8,8,20,0.88)", color: "#94a3b8", fontSize: 10, fontWeight: 700, border: "1px solid rgba(255,255,255,0.1)" }}>
                                <Pin size={9} /> Pinned
                            </span>
                        }
                    </div>
                )}

                {/* Hover action overlay */}
                <div style={{
                    position: "absolute", inset: 0, zIndex: 1,
                    background: "rgba(4,4,14,0.68)", backdropFilter: "blur(4px)",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                    opacity: hov ? 1 : 0,
                    transition: "opacity 0.2s ease",
                    pointerEvents: hov ? "auto" : "none",
                }}>
                    <Link to={`/dashboard/blogs/${post.id}`} onClick={e => e.stopPropagation()}>
                        <button
                            title="Edit"
                            style={{
                                display: "inline-flex", alignItems: "center", gap: 6,
                                padding: "7px 14px", borderRadius: 999,
                                background: "rgba(255,255,255,0.1)", backdropFilter: "blur(8px)",
                                border: "1px solid rgba(255,255,255,0.18)",
                                color: "#f1f5f9", fontSize: 12, fontWeight: 600, cursor: "pointer",
                                transition: "background 0.12s",
                            }}
                        >
                            <Pencil size={13} /> Edit
                        </button>
                    </Link>
                    <Link to={`/dashboard/blogs/${post.id}/comments`} onClick={e => e.stopPropagation()}>
                        <button
                            title="Comments"
                            style={{
                                display: "inline-flex", alignItems: "center", gap: 6,
                                padding: "7px 14px", borderRadius: 999,
                                background: "rgba(255,255,255,0.08)", backdropFilter: "blur(8px)",
                                border: "1px solid rgba(255,255,255,0.14)",
                                color: "#94a3b8", fontSize: 12, fontWeight: 600, cursor: "pointer",
                                transition: "background 0.12s",
                            }}
                        >
                            <MessageSquare size={13} />
                            {post._count?.comments > 0 ? post._count.comments : "0"}
                        </button>
                    </Link>
                    {post.liveUrl && (
                        <a href={post.liveUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                            <button
                                title="View Live"
                                style={{
                                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                                    width: 34, height: 34, borderRadius: 999,
                                    background: "rgba(255,255,255,0.08)", backdropFilter: "blur(8px)",
                                    border: "1px solid rgba(255,255,255,0.14)",
                                    color: "#94a3b8", cursor: "pointer",
                                }}
                            >
                                <ArrowUpRight size={14} />
                            </button>
                        </a>
                    )}
                </div>
            </div>

            {/* Body */}
            <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>

                {/* Status + category */}
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Badge variant={cfg.variant} size="sm" pill dot={cfg.dot} dotAnimation={cfg.dotAnim}>
                        {cfg.label}
                    </Badge>
                    <CategoryPill category={post.category} size="sm" />
                </div>

                {/* Title */}
                <Heading as="h3" size="sm" style={{ lineHeight: 1.45, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {post.title}
                </Heading>

                {/* Excerpt */}
                {post.excerpt && (
                    <Text size="sm" color="muted" style={{ lineHeight: 1.65, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {post.excerpt}
                    </Text>
                )}

                {/* Tags */}
                {visibleTags.length > 0 && (
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                        <Tag size={10} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                        {visibleTags.map((t, i) => (
                            <Badge key={t + i} variant="secondary" size="xs">{t}</Badge>
                        ))}
                        {extraTags > 0 && <Badge variant="neutral" size="xs">+{extraTags}</Badge>}
                    </div>
                )}

                {/* Spacer */}
                <div style={{ flex: 1 }} />

                {/* Footer */}
                <div style={{
                    paddingTop: 10, marginTop: 4,
                    borderTop: "1px solid rgba(255,255,255,0.05)",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {post.readTime > 0 && <Stat icon={<Clock size={11} />} value={`${post.readTime}m`} />}
                        <Stat icon={<Eye size={11} />} value={(post.viewCount ?? 0).toLocaleString()} />
                        <Stat icon={<MessageSquare size={11} />} value={post._count?.comments ?? 0} />
                    </div>
                    {formattedDate && (
                        <Stat icon={<CalendarDays size={10} />} value={formattedDate} />
                    )}
                </div>
            </div>
        </article>
    );
}

// ── BlogRowCard (list) ────────────────────────────────────────────────────────
function BlogRowCard({ post }) {
    const cfg = statusCfg(post.status);
    const tagList = (post.tags || []).map(t => t?.tag?.name ?? t?.name ?? t).filter(Boolean);

    const date = post.publishedAt ?? post.createdAt;
    const formattedDate = date
        ? new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        : null;

    // Dynamic left border color — state-based → inline justified
    const borderLeftColor =
        post.isFeatured ? "#fbbf24"
            : post.status === "published" ? "#34d399"
                : post.status === "archived" ? "rgba(100,116,139,0.2)"
                    : "rgba(251,191,36,0.4)"; // draft

    return (
        <div style={{
            display: "flex", alignItems: "stretch",
            background: "var(--color-surface, #0e0e18)",
            border: `1px solid ${post.isFeatured ? "rgba(251,191,36,0.2)" : "rgba(255,255,255,0.07)"}`,
            borderLeft: `3px solid ${borderLeftColor}`,
            borderRadius: 14, overflow: "hidden",
            opacity: post.status === "archived" ? 0.65 : 1,
            transition: "box-shadow 0.18s",
        }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 28px rgba(0,0,0,0.35)"}
            onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
        >
            {/* Thumbnail */}
            <div style={{ position: "relative", flexShrink: 0, width: 200, minHeight: 120, alignSelf: "stretch" }}>
                {post.coverImageUrl
                    ? <img src={post.coverImageUrl} alt={post.title} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    : <CoverPlaceholder category={post.category} />
                }
                {post.isFeatured && (
                    <div style={{ position: "absolute", top: 8, left: 8 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 999, background: "#fbbf24", color: "#0f172a", fontSize: 9, fontWeight: 800 }}>
                            <Star size={7} fill="currentColor" /> Featured
                        </span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 8 }}>

                {/* Row 1: title + actions */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <Heading as="h3" size="sm" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {post.title}
                        </Heading>
                        {post.excerpt && (
                            <Text size="sm" color="muted" style={{ marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", lineHeight: 1.55 }}>
                                {post.excerpt}
                            </Text>
                        )}
                    </div>
                    <ButtonGroup style={{ flexShrink: 0 }}>
                        <Link to={`/dashboard/blogs/${post.id}`} style={{ display: "contents" }}>
                            <Button variant="outline" size="xs" leftIcon={<Pencil size={12} />} title="Edit" />
                        </Link>
                        <Link to={`/dashboard/blogs/${post.id}/comments`} style={{ display: "contents" }}>
                            <Button variant="outline" size="xs" leftIcon={<MessageSquare size={12} />} title="Comments" />
                        </Link>
                        {post.liveUrl && (
                            <a href={post.liveUrl} target="_blank" rel="noopener noreferrer" style={{ display: "contents" }}>
                                <Button variant="outline" size="xs" leftIcon={<ArrowUpRight size={12} />} title="View Live" />
                            </a>
                        )}
                    </ButtonGroup>
                </div>

                {/* Divider */}
                <div style={{ height: 1, background: "rgba(255,255,255,0.05)" }} />

                {/* Row 2: status + category + feature/pin */}
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Badge variant={cfg.variant} size="xs" pill dot={cfg.dot} dotAnimation={cfg.dotAnim}>
                        {cfg.label}
                    </Badge>
                    <CategoryPill category={post.category} size="xs" />
                    {post.isFeatured && (
                        <Badge variant="gradient-gold" size="xs" pill>
                            <Star size={8} fill="currentColor" style={{ marginRight: 3 }} /> Featured
                        </Badge>
                    )}
                    {post.isPinned && (
                        <Badge variant="secondary" size="xs" pill>
                            <Pin size={8} style={{ marginRight: 3 }} /> Pinned
                        </Badge>
                    )}
                </div>

                {/* Row 3: tags + stats */}
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {/* Tags */}
                    {tagList.slice(0, 5).map((t, i) => (
                        <Badge key={t + i} variant="info" size="xs">{t}</Badge>
                    ))}
                    {tagList.length > 5 && <Badge variant="neutral" size="xs">+{tagList.length - 5}</Badge>}

                    {/* Stats pushed right */}
                    <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                        {post.readTime > 0 && <Stat icon={<Clock size={10} />} value={`${post.readTime}m`} />}
                        <Stat icon={<Eye size={10} />} value={(post.viewCount ?? 0).toLocaleString()} />
                        <Stat icon={<MessageSquare size={10} />} value={post._count?.comments ?? 0} />
                        {formattedDate && <Stat icon={<CalendarDays size={10} />} value={formattedDate} />}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function BlogsPage() {
    const { posts = [], categories = [] } = useLoaderData();

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [viewMode, setViewMode] = useState("grid");

    const filtered = useMemo(() => posts.filter(p => {
        const q = search.toLowerCase();
        const matchSearch = !q
            || p.title?.toLowerCase().includes(q)
            || p.excerpt?.toLowerCase().includes(q)
            || p.authorName?.toLowerCase().includes(q);
        const matchStatus = statusFilter === "all" || p.status === statusFilter;
        const matchCat = categoryFilter === "all" || p.categoryId === categoryFilter;
        return matchSearch && matchStatus && matchCat;
    }), [posts, search, statusFilter, categoryFilter]);

    const total = posts.length;
    const published = posts.filter(p => p.status === "published").length;
    const drafts = posts.filter(p => p.status === "draft").length;
    const featured = posts.filter(p => p.isFeatured).length;

    return (
        <div className="p-10">
            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="Blog Posts"
                    subtitle="Write and manage your blog content"
                    badges={<Badge>{total} Posts</Badge>}
                    actions={
                        <Button href="/dashboard/blogs/new" size="md" leftIcon={<Plus size={16} />}>
                            New Post
                        </Button>
                    }
                />
            </div>

            <div className="max-w-6xl mx-auto">

                {/* ── Search ── */}
                <div style={{ marginBottom: 16 }}>
                    <SearchField value={search} setValue={setSearch} debounce={300} placeholder="Search title, excerpt, author…" />
                </div>

                {/* ── Filter bar ── */}
                <div style={{
                    marginBottom: 20,
                    background: "var(--color-surface, #0e0e18)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 12,
                    overflow: "hidden",
                }}>
                    {/* Row 1: Status + view toggle */}
                    <div style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "8px 12px",
                        borderBottom: categories.length > 0
                            ? "1px solid rgba(255,255,255,0.05)"
                            : "none",
                    }}>
                        <Text as="span" size="xs" color="muted" style={{ flexShrink: 0, width: 46 }}>Status</Text>
                        <div style={{ display: "flex", alignItems: "center", gap: 4, flex: 1, flexWrap: "wrap" }}>
                            {[
                                { value: "all", label: "All" },
                                { value: "published", label: "Published" },
                                { value: "draft", label: "Draft" },
                                { value: "archived", label: "Archived" },
                            ].map(opt => (
                                <Button
                                    key={opt.value}
                                    variant={statusFilter === opt.value ? "outline" : "ghost"}
                                    size="sm"
                                    onClick={() => setStatusFilter(opt.value)}
                                >
                                    {opt.label}
                                </Button>
                            ))}
                        </div>
                        {/* View toggle — right side of row 1 */}
                        <div style={{
                            display: "flex", alignItems: "center", gap: 2, flexShrink: 0,
                            background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: 2,
                            border: "1px solid rgba(255,255,255,0.07)",
                        }}>
                            <Button variant={viewMode === "grid" ? "outline" : "ghost"} size="sm" leftIcon={<LayoutGrid size={13} />} onClick={() => setViewMode("grid")} title="Grid" />
                            <Button variant={viewMode === "list" ? "outline" : "ghost"} size="sm" leftIcon={<List size={13} />} onClick={() => setViewMode("list")} title="List" />
                        </div>
                    </div>

                    {/* Row 2: Categories (only if exist) */}
                    {categories.length > 0 && (
                        <div style={{
                            display: "flex", alignItems: "center", gap: 6,
                            padding: "8px 12px",
                            flexWrap: "wrap",
                        }}>
                            <Text as="span" size="xs" color="muted" style={{ flexShrink: 0, width: 46 }}>Category</Text>
                            <Button
                                variant={categoryFilter === "all" ? "outline" : "ghost"}
                                size="sm"
                                onClick={() => setCategoryFilter("all")}
                            >
                                All
                            </Button>
                            {categories.map(cat => (
                                <button
                                    key={cat.id}
                                    onClick={() => setCategoryFilter(prev => prev === cat.id ? "all" : cat.id)}
                                    style={{
                                        display: "inline-flex", alignItems: "center",
                                        padding: "4px 12px", borderRadius: 8,
                                        fontSize: 12, fontWeight: 600, cursor: "pointer",
                                        border: "1px solid",
                                        // Dynamic color values → inline justified
                                        borderColor: categoryFilter === cat.id ? catBorder(cat.color) : "rgba(148,163,184,0.13)",
                                        background: categoryFilter === cat.id ? catBg(cat.color) : "transparent",
                                        color: categoryFilter === cat.id ? catColor(cat.color) : "var(--color-text-muted)",
                                        transition: "all 0.12s ease",
                                    }}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* ── Stats ── */}
                <BadgeGroup gap={4} style={{ marginBottom: 24 }}>
                    <Badge variant="gradient-ocean">Total: {total}</Badge>
                    <Badge variant="gradient-rainbow">Published: {published}</Badge>
                    <Badge variant="gradient-fire">Drafts: {drafts}</Badge>
                    <Badge variant="gradient-gold">Featured: {featured}</Badge>
                    <Badge variant="gradient">Showing: {filtered.length}</Badge>
                </BadgeGroup>

                {/* ── Empty state ── */}
                {filtered.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "72px 0" }}>
                        <div style={{
                            width: 60, height: 60, borderRadius: 16, margin: "0 auto 18px",
                            background: "rgba(124,110,228,0.1)", border: "1px solid rgba(124,110,228,0.2)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: "var(--color-primary)",
                        }}>
                            <BookOpen size={28} />
                        </div>
                        <Heading as="p" size="sm" style={{ marginBottom: 8 }}>No posts found</Heading>
                        <Text size="sm" color="muted" style={{ marginBottom: 28 }}>
                            {search ? "Try a different search term" : "Write your first blog post to get started"}
                        </Text>
                        <Link to="/dashboard/blogs/new">
                            <Button leftIcon={<Plus />}>New Post</Button>
                        </Link>
                    </div>

                ) : viewMode === "list" ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {filtered.map(post => <BlogRowCard key={post.id} post={post} />)}
                    </div>
                ) : (
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
                        gap: 20,
                        alignItems: "stretch",
                    }}>
                        {filtered.map(post => <BlogCard key={post.id} post={post} />)}
                    </div>
                )}
            </div>
        </div>
    );
}