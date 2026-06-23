import { useState, useMemo, useCallback, useEffect } from "react";
import { Link, useLoaderData, useRevalidator } from "react-router";
import prisma from "@/db.server";
import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { Button, ButtonGroup, PageHeader, Pagination } from "@/appComponents/components/Index";
import { SearchField } from "@/appComponents/formFields/formFields";
import { Select } from "@/appComponents/components/FormPanel";
import { Heading, Text } from "@/appComponents/components/Typography";
import { ConfirmDialog } from "@/appComponents/components/ConfirmDialog";
import { useToast } from "@/appComponents/toaster/useToast";
import {
    MessageSquare, Check, AlertTriangle, Trash2,
    ArrowLeft, User, Calendar, Reply, FileText,
    ChevronDown, ChevronUp,
} from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────
const PER_PAGE = 20;

// ── Loader / Action ───────────────────────────────────────────────────────────
export async function loader() {
    const [comments, posts] = await Promise.all([
        prisma.comment.findMany({
            orderBy: { createdAt: "desc" },
            include: {
                post: { select: { id: true, title: true, slug: true } },
                parent: { select: { id: true, authorName: true, content: true } },
                replies: { orderBy: { createdAt: "asc" }, include: { post: { select: { id: true, title: true } } } },
            },
        }),
        prisma.blogPost.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, title: true } }),
    ]);
    return { comments, posts };
}

export async function action({ request }) {
    const method = request.method.toUpperCase();
    const data = await request.json();
    if (method === "PATCH") {
        const { commentId, ...fields } = data;
        const allowed = ["isApproved", "isSpam", "content"];
        const update = Object.fromEntries(Object.entries(fields).filter(([k]) => allowed.includes(k)));
        await prisma.comment.update({ where: { id: commentId }, data: update });
        return { ok: true };
    }
    if (method === "DELETE") {
        await prisma.comment.delete({ where: { id: data.commentId } });
        return { ok: true };
    }
    return { ok: false };
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtDate(d) {
    const date = new Date(d), now = new Date(), diff = (now - date) / 1000;
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function getInitial(name) { return (name || "?").charAt(0).toUpperCase(); }
function getStatus(c) {
    if (c.isSpam) return { label: "Spam", variant: "danger" };
    if (c.isApproved) return { label: "Approved", variant: "solid-success" };
    return { label: "Pending", variant: "warning" };
}

// ── API helpers ───────────────────────────────────────────────────────────────
async function apiPatch(commentId, body) {
    return fetch("/dashboard/blogs/comments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commentId, ...body }) });
}
async function apiDeleteComment(commentId) {
    return fetch("/dashboard/blogs/comments", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commentId }) });
}

// ── ReplyItem ─────────────────────────────────────────────────────────────────
function ReplyItem({ reply, onRefresh }) {
    const status = getStatus(reply);
    const [busy, setBusy] = useState(false);

    async function act(fn) { setBusy(true); try { await fn(); await onRefresh(); } finally { setBusy(false); } }

    return (
        <div
            className="flex flex-col gap-xs"
            style={{ padding: "10px 12px", background: "var(--color-surface-2, rgba(255,255,255,0.03))", border: "1px solid var(--color-border)", borderRadius: 10, marginLeft: 16 }}
        >
            <div className="flex items-center gap-xs flex-wrap">
                <div style={{ width: 24, height: 24, borderRadius: 999, background: "var(--color-surface-3, rgba(255,255,255,0.08))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                    {reply.authorAvatarUrl ? <img src={reply.authorAvatarUrl} alt={reply.authorName} style={{ width: "100%", height: "100%", borderRadius: "inherit", objectFit: "cover" }} /> : getInitial(reply.authorName)}
                </div>
                <Text as="span" size="xs" weight={600}>{reply.authorName}</Text>
                <Badge variant={status.variant} size="xs" pill>{status.label}</Badge>
                <Text as="span" size="xs" color="muted" style={{ marginLeft: "auto" }}>{fmtDate(reply.createdAt)}</Text>
            </div>
            <Text size="sm" color="muted">{reply.content}</Text>
            <div className="flex items-center gap-xs">
                {!reply.isApproved && !reply.isSpam && (
                    <Button variant="success" size="xs" leftIcon={<Check size={11} />} disabled={busy} onClick={() => act(() => apiPatch(reply.id, { isApproved: true }))}>Approve</Button>
                )}
                {reply.isApproved && !reply.isSpam && (
                    <Button variant="warning" size="xs" leftIcon={<AlertTriangle size={11} />} disabled={busy} onClick={() => act(() => apiPatch(reply.id, { isSpam: true, isApproved: false }))}>Spam</Button>
                )}
                {reply.isSpam && (
                    <Button variant="outline" size="xs" disabled={busy} onClick={() => act(() => apiPatch(reply.id, { isSpam: false, isApproved: true }))}>↩ Restore</Button>
                )}
                <Button variant="ghost" size="xs" leftIcon={<Trash2 size={11} />} disabled={busy} onClick={() => act(() => apiDeleteComment(reply.id))} style={{ color: "#f87171", marginLeft: "auto" }} />
            </div>
        </div>
    );
}

// ── CommentCard ───────────────────────────────────────────────────────────────
function CommentCard({ comment, selected, onSelect, onRefresh, onDeleteRequest }) {
    const status = getStatus(comment);
    const [busy, setBusy] = useState(false);
    const [showReplies, setShowReplies] = useState(false);
    const replies = comment.replies || [];

    async function act(fn) { setBusy(true); try { await fn(); await onRefresh(); } finally { setBusy(false); } }

    return (
        <div
            style={{
                background: "var(--color-surface)",
                border: `1px solid ${selected ? "rgba(124,110,228,0.4)" : comment.isSpam ? "rgba(248,113,113,0.2)" : !comment.isApproved ? "rgba(251,191,36,0.2)" : "var(--color-border)"}`,
                borderLeft: `3px solid ${comment.isSpam ? "#f87171" : comment.isApproved ? "#34d399" : "#fbbf24"}`,
                borderRadius: 12, overflow: "hidden",
                opacity: comment.isSpam ? 0.75 : 1,
            }}
        >
            {/* Header */}
            <div className="flex items-center gap-sm" style={{ padding: "12px 16px", borderBottom: "1px solid rgba(148,163,184,0.08)" }}>
                <input type="checkbox" checked={selected} onChange={() => onSelect(comment.id)} style={{ width: 15, height: 15, flexShrink: 0, cursor: "pointer" }} />
                <div style={{ width: 32, height: 32, borderRadius: 999, background: "var(--color-surface-2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, flexShrink: 0, overflow: "hidden" }}>
                    {comment.authorAvatarUrl ? <img src={comment.authorAvatarUrl} alt={comment.authorName} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : getInitial(comment.authorName)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <Text as="div" size="sm" weight={600}>{comment.authorName}</Text>
                    {comment.authorEmail && <Text as="div" size="xs" color="muted">{comment.authorEmail}</Text>}
                </div>
                <div className="flex items-center gap-xs flex-wrap justify-end">
                    {comment.post && (
                        <Link to={`/dashboard/blogs/${comment.post.id}/comments`} style={{ textDecoration: "none" }}>
                            <Badge variant="secondary" size="xs" icon={<FileText size={9} />} truncate style={{ maxWidth: 140 }}>
                                {comment.post.title}
                            </Badge>
                        </Link>
                    )}
                    <Badge variant={status.variant} size="xs" pill>{status.label}</Badge>
                    {comment.parentId && <Badge variant="info" size="xs" pill><Reply size={8} /> Reply</Badge>}
                    {replies.length > 0 && <Badge variant="secondary" size="xs"><MessageSquare size={9} /> {replies.length}</Badge>}
                    <Text as="span" size="xs" color="muted">{fmtDate(comment.createdAt)}</Text>
                </div>
            </div>

            {/* Body */}
            <div style={{ padding: "10px 16px" }}>
                {comment.parentId && comment.parent && (
                    <div className="flex gap-xs" style={{ padding: "6px 10px", background: "rgba(148,163,184,0.06)", borderRadius: 8, marginBottom: 8, borderLeft: "2px solid rgba(148,163,184,0.2)" }}>
                        <Reply size={12} style={{ color: "var(--color-text-muted)", flexShrink: 0, marginTop: 2 }} />
                        <div>
                            <Text as="div" size="xs" color="muted">Replying to {comment.parent.authorName}</Text>
                            <Text as="div" size="xs" color="muted" lineClamp={2}>{comment.parent.content}</Text>
                        </div>
                    </div>
                )}
                <Text size="sm">{comment.content}</Text>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between" style={{ padding: "8px 16px", borderTop: "1px solid rgba(148,163,184,0.07)" }}>
                <div className="flex items-center gap-xs">
                    {!comment.isApproved && !comment.isSpam && (
                        <Button variant="success" size="xs" leftIcon={<Check size={11} />} disabled={busy} onClick={() => act(() => apiPatch(comment.id, { isApproved: true }))}>Approve</Button>
                    )}
                    {comment.isApproved && !comment.isSpam && (
                        <Button variant="warning" size="xs" leftIcon={<AlertTriangle size={11} />} disabled={busy} onClick={() => act(() => apiPatch(comment.id, { isSpam: true, isApproved: false }))}>Spam</Button>
                    )}
                    {comment.isSpam && (
                        <Button variant="outline" size="xs" disabled={busy} onClick={() => act(() => apiPatch(comment.id, { isSpam: false, isApproved: true }))}>↩ Restore</Button>
                    )}
                    {replies.length > 0 && (
                        <Button variant="ghost" size="xs" leftIcon={showReplies ? <ChevronUp size={12} /> : <ChevronDown size={12} />} onClick={() => setShowReplies(v => !v)}>
                            {replies.length} {replies.length === 1 ? "Reply" : "Replies"}
                        </Button>
                    )}
                </div>
                <Button variant="ghost" size="xs" leftIcon={<Trash2 size={12} />} disabled={busy} onClick={() => onDeleteRequest([comment.id])} style={{ color: "#f87171" }} />
            </div>

            {/* Replies */}
            {showReplies && replies.length > 0 && (
                <div className="flex flex-col gap-xs" style={{ padding: "0 16px 12px" }}>
                    {replies.map(r => <ReplyItem key={r.id} reply={r} onRefresh={onRefresh} />)}
                </div>
            )}
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AllCommentsPage() {
    const { comments: initial = [], posts = [] } = useLoaderData();
    const { revalidate } = useRevalidator();
    const toast = useToast();

    const [comments, setComments] = useState(initial);
    const [search, setSearch] = useState("");
    const [tabFilter, setTabFilter] = useState("all");
    const [postFilter, setPostFilter] = useState("all");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [selected, setSelected] = useState(new Set());
    const [page, setPage] = useState(1);
    const [delModal, setDelModal] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [bulkBusy, setBulkBusy] = useState(false);

    useEffect(() => { setComments(initial); }, [initial]);

    const refresh = useCallback(async () => { await revalidate(); setSelected(new Set()); }, [revalidate]);

    // ── Stats ─────────────────────────────────────────────────────────────────
    const total = comments.length;
    const approved = comments.filter(c => c.isApproved && !c.isSpam).length;
    const pending = comments.filter(c => !c.isApproved && !c.isSpam).length;
    const spam = comments.filter(c => c.isSpam).length;
    const replies = comments.filter(c => !!c.parentId).length;
    const today = comments.filter(c => new Date(c.createdAt).toDateString() === new Date().toDateString()).length;

    // ── Filter ────────────────────────────────────────────────────────────────
    const filtered = useMemo(() => {
        const q = search.toLowerCase();
        return comments.filter(c => {
            const matchQ = !q || c.authorName?.toLowerCase().includes(q) || c.authorEmail?.toLowerCase().includes(q) || c.content?.toLowerCase().includes(q) || c.post?.title?.toLowerCase().includes(q);
            const matchTab = tabFilter === "all" ? true : tabFilter === "pending" ? !c.isApproved && !c.isSpam : tabFilter === "approved" ? c.isApproved && !c.isSpam : tabFilter === "spam" ? c.isSpam : tabFilter === "replies" ? !!c.parentId : true;
            const matchPost = postFilter === "all" || c.postId === postFilter;
            const d = new Date(c.createdAt);
            const matchFrom = !dateFrom || d >= new Date(dateFrom);
            const matchTo = !dateTo || d <= new Date(dateTo + "T23:59:59");
            return matchQ && matchTab && matchPost && matchFrom && matchTo;
        });
    }, [comments, search, tabFilter, postFilter, dateFrom, dateTo]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    // ── Selection ─────────────────────────────────────────────────────────────
    function toggleSelect(id) { setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
    function toggleAll() { selected.size === paged.length ? setSelected(new Set()) : setSelected(new Set(paged.map(c => c.id))); }

    // ── Delete ────────────────────────────────────────────────────────────────
    async function handleDelete(ids) {
        setDeleting(true);
        try {
            await Promise.all(ids.map(id => apiDeleteComment(id)));
            await refresh();
            toast.success({ title: "Deleted", message: `${ids.length} comment${ids.length > 1 ? "s" : ""} deleted.` });
        } catch {
            toast.error({ title: "Error", message: "Delete failed." });
        } finally { setDeleting(false); setDelModal(null); }
    }

    // ── Bulk ──────────────────────────────────────────────────────────────────
    async function bulkApprove() {
        setBulkBusy(true);
        try { await Promise.all([...selected].map(id => apiPatch(id, { isApproved: true, isSpam: false }))); await refresh(); toast.success({ title: "Approved", message: `${selected.size} comments approved.` }); }
        finally { setBulkBusy(false); }
    }
    async function bulkSpam() {
        setBulkBusy(true);
        try { await Promise.all([...selected].map(id => apiPatch(id, { isSpam: true, isApproved: false }))); await refresh(); toast.success({ title: "Marked spam", message: `${selected.size} comments marked as spam.` }); }
        finally { setBulkBusy(false); }
    }

    const TABS = [
        { key: "all", label: "All", count: total },
        { key: "pending", label: "Pending", count: pending },
        { key: "approved", label: "Approved", count: approved },
        { key: "spam", label: "Spam", count: spam },
        { key: "replies", label: "Replies", count: replies },
    ];

    return (
        <div className="p-10">
            <ConfirmDialog
                open={!!delModal}
                variant="danger"
                title={`Delete ${delModal?.length > 1 ? `${delModal.length} Comments` : "Comment"}?`}
                message="This will permanently delete the selected comment(s) and all their replies. This action cannot be undone."
                confirmLabel="Delete"
                loading={deleting}
                onConfirm={() => handleDelete(delModal)}
                onCancel={() => setDelModal(null)}
            />

            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title="All Comments"
                    subtitle="Moderate comments across all blog posts"
                    badges={
                        <>
                            <Badge>{total} Total</Badge>
                            {pending > 0 && <Badge variant="warning" dot dotAnimation="live">{pending} Pending</Badge>}
                        </>
                    }
                    actions={
                        <div className="flex items-center gap-xs">
                            <Link to="/dashboard/blogs">
                                <Button variant="ghost" size="md" leftIcon={<ArrowLeft size={14} />}>Blog Posts</Button>
                            </Link>
                            {selected.size > 0 && (
                                <ButtonGroup>
                                    <Button variant="success" size="md" leftIcon={<Check size={14} />} disabled={bulkBusy} onClick={bulkApprove}>Approve {selected.size}</Button>
                                    <Button variant="warning" size="md" leftIcon={<AlertTriangle size={14} />} disabled={bulkBusy} onClick={bulkSpam}>Spam {selected.size}</Button>
                                    <Button variant="danger" size="md" leftIcon={<Trash2 size={14} />} disabled={bulkBusy} onClick={() => setDelModal([...selected])}>Delete {selected.size}</Button>
                                </ButtonGroup>
                            )}
                        </div>
                    }
                />
            </div>

            <div className="max-w-6xl mx-auto">

                {/* Stats */}
                <BadgeGroup gap={4}>
                    <Badge variant="gradient-ocean">Total: {total}</Badge>
                    <Badge variant="gradient-rainbow">Approved: {approved}</Badge>
                    <Badge variant="gradient-fire">Pending: {pending}</Badge>
                    <Badge variant="gradient-gold">Spam: {spam}</Badge>
                    <Badge variant="gradient">Today: {today}</Badge>
                </BadgeGroup>

                <br />

                {/* Toolbar */}
                <div className="flex flex-col gap-sm mb-4">
                    <SearchField value={search} setValue={setSearch} debounce={300} placeholder="Search author, email, content, post…" />

                    <div className="flex items-center gap-xs flex-wrap">
                        {/* Tab filters */}
                        {TABS.map(t => (
                            <Button key={t.key} variant={tabFilter === t.key ? "outline" : "secondary"} size="sm" onClick={() => { setTabFilter(t.key); setPage(1); }}>
                                {t.label}
                                <Badge variant="neutral" size="xs" style={{ marginLeft: 4 }}>{t.count}</Badge>
                            </Button>
                        ))}

                        {/* Post filter */}
                        <Select value={postFilter} onChange={e => { setPostFilter(e.target.value); setPage(1); }} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 8, height: 32 }}>
                            <option value="all">All Posts</option>
                            {posts.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                        </Select>

                        {/* Date range */}
                        <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }} title="From date" style={{ fontSize: 12, padding: "4px 10px", borderRadius: 8, height: 32, background: "var(--color-surface-2)", border: "1px solid var(--color-border)", color: "var(--color-text-primary)" }} />
                        <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }} title="To date" style={{ fontSize: 12, padding: "4px 10px", borderRadius: 8, height: 32, background: "var(--color-surface-2)", border: "1px solid var(--color-border)", color: "var(--color-text-primary)" }} />
                        {(dateFrom || dateTo) && (
                            <Button variant="ghost" size="sm" onClick={() => { setDateFrom(""); setDateTo(""); }}>✕ Clear dates</Button>
                        )}
                    </div>
                </div>

                {/* Bulk bar */}
                {selected.size > 0 && (
                    <div className="flex items-center gap-sm" style={{ padding: "10px 16px", background: "rgba(124,110,228,0.08)", border: "1px solid rgba(124,110,228,0.2)", borderRadius: 10, marginBottom: 12 }}>
                        <Text as="span" size="sm" weight={600}>{selected.size} selected</Text>
                        <div style={{ width: 1, height: 16, background: "rgba(148,163,184,0.2)" }} />
                        <Button variant="success" size="xs" leftIcon={<Check size={11} />} disabled={bulkBusy} onClick={bulkApprove}>Approve All</Button>
                        <Button variant="warning" size="xs" leftIcon={<AlertTriangle size={11} />} disabled={bulkBusy} onClick={bulkSpam}>Mark Spam</Button>
                        <Button variant="danger" size="xs" leftIcon={<Trash2 size={11} />} disabled={bulkBusy} onClick={() => setDelModal([...selected])}>Delete All</Button>
                        <Button variant="ghost" size="xs" onClick={() => setSelected(new Set())} style={{ marginLeft: "auto" }}>✕ Deselect</Button>
                    </div>
                )}

                {/* Select-all row */}
                {paged.length > 0 && (
                    <div className="flex items-center gap-sm" style={{ marginBottom: 8 }}>
                        <input type="checkbox" id="select-all" checked={selected.size === paged.length && paged.length > 0} onChange={toggleAll} style={{ width: 15, height: 15, cursor: "pointer" }} />
                        <label htmlFor="select-all">
                            <Text as="span" size="xs" color="muted">
                                {selected.size === paged.length && paged.length > 0 ? `Deselect all ${paged.length}` : `Select all ${paged.length} on page`}
                            </Text>
                        </label>
                        <Text as="span" size="xs" color="muted" style={{ marginLeft: "auto" }}>
                            {filtered.length} result{filtered.length !== 1 ? "s" : ""}{filtered.length !== total ? ` of ${total}` : ""}
                        </Text>
                    </div>
                )}

                {/* Comment list */}
                {paged.length === 0 ? (
                    <div className="flex flex-col items-center justify-center" style={{ padding: "64px 0", textAlign: "center" }}>
                        <MessageSquare size={32} style={{ color: "var(--color-text-muted)", marginBottom: 12 }} />
                        <Heading as="p" size="sm" style={{ marginBottom: 6 }}>
                            {search || tabFilter !== "all" || postFilter !== "all" || dateFrom || dateTo ? "No comments match your filters" : "No comments yet"}
                        </Heading>
                        <Text size="sm" color="muted">
                            {search || tabFilter !== "all" ? "Try adjusting your filters" : "Comments from your blog posts will appear here"}
                        </Text>
                    </div>
                ) : (
                    <div className="flex flex-col gap-sm">
                        {paged.map(c => (
                            <CommentCard
                                key={c.id}
                                comment={c}
                                selected={selected.has(c.id)}
                                onSelect={toggleSelect}
                                onRefresh={refresh}
                                onDeleteRequest={ids => setDelModal(ids)}
                            />
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div style={{ marginTop: 24 }}>
                        <Pagination
                            page={page}
                            total={totalPages}
                            totalItems={filtered.length}
                            showSummary
                            onPageChange={n => { setPage(n); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}