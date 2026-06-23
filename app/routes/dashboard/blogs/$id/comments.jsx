import { useState, useMemo, useCallback } from "react";
import { Link, useLoaderData, useRevalidator } from "react-router";
import prisma from "@/db.server";
import Badge, { BadgeGroup } from "@/appComponents/components/Badge";
import { Button, ButtonGroup, PageHeader, Pagination } from "@/appComponents/components/Index";
import { SearchField } from "@/appComponents/formFields/formFields";
import { Heading, Text } from "@/appComponents/components/Typography";
import { ConfirmDialog } from "@/appComponents/components/ConfirmDialog";
import { useToast } from "@/appComponents/toaster/useToast";
import {
    ArrowLeft, Check, AlertTriangle, Trash2,
    MessageSquare, Reply, ChevronDown, ChevronUp,
} from "lucide-react";

// ── Loader / Action ───────────────────────────────────────────────────────────
export async function loader({ params }) {
    const [post, comments] = await Promise.all([
        prisma.blogPost.findUniqueOrThrow({
            where: { id: params.id },
            select: { id: true, title: true, slug: true, status: true },
        }),
        prisma.comment.findMany({
            where: { postId: params.id, parentId: null },
            orderBy: { createdAt: "desc" },
            include: { replies: { orderBy: { createdAt: "asc" } } },
        }),
    ]);
    return { post, comments };
}

export async function action({ request, params }) {
    const method = request.method.toUpperCase();
    const data = await request.json();

    if (method === "POST") {
        const comment = await prisma.comment.create({
            data: { postId: params.id, parentId: data.parentId || null, authorName: data.authorName || "Admin", authorEmail: data.authorEmail || null, content: data.content, isApproved: data.isApproved ?? false, isSpam: false },
        });
        return { ok: true, id: comment.id };
    }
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
function formatDate(d) {
    return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function getInitial(name) { return (name || "?").charAt(0).toUpperCase(); }
function getStatus(c) {
    if (c.isSpam) return { label: "Spam", variant: "danger" };
    if (c.isApproved) return { label: "Approved", variant: "solid-success" };
    return { label: "Pending", variant: "warning" };
}

// ── API helpers ───────────────────────────────────────────────────────────────
async function patchComment(postId, commentId, body) {
    return fetch(`/dashboard/blogs/${postId}/comments`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commentId, ...body }) });
}
async function deleteComment(postId, commentId) {
    return fetch(`/dashboard/blogs/${postId}/comments`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commentId }) });
}

// ── ReplyCard ─────────────────────────────────────────────────────────────────
function ReplyCard({ reply, postId, onRefresh }) {
    const status = getStatus(reply);
    const [busy, setBusy] = useState(false);

    async function act(fn) { setBusy(true); try { await fn(); await onRefresh(); } finally { setBusy(false); } }

    return (
        <div
            style={{
                padding: "10px 12px",
                background: "var(--color-surface-2, rgba(255,255,255,0.03))",
                border: `1px solid ${reply.isSpam ? "rgba(248,113,113,0.2)" : !reply.isApproved ? "rgba(251,191,36,0.15)" : "var(--color-border)"}`,
                borderRadius: 10, marginLeft: 20,
            }}
        >
            <div className="flex items-center gap-xs flex-wrap" style={{ marginBottom: 6 }}>
                <div style={{ width: 24, height: 24, borderRadius: 999, background: "var(--color-surface-3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0, overflow: "hidden" }}>
                    {reply.authorAvatarUrl ? <img src={reply.authorAvatarUrl} alt={reply.authorName} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : getInitial(reply.authorName)}
                </div>
                <Text as="span" size="xs" weight={600}>{reply.authorName}</Text>
                {reply.authorEmail && <Text as="span" size="xs" color="muted">{reply.authorEmail}</Text>}
                <Badge variant={status.variant} size="xs" pill style={{ marginLeft: "auto" }}>{status.label}</Badge>
                <Text as="span" size="xs" color="muted">{formatDate(reply.createdAt)}</Text>
            </div>
            <Text size="sm" style={{ marginBottom: 8 }}>{reply.content}</Text>
            <div className="flex items-center gap-xs">
                {!reply.isApproved && !reply.isSpam && (
                    <Button variant="success" size="xs" leftIcon={<Check size={11} />} disabled={busy} onClick={() => act(() => patchComment(postId, reply.id, { isApproved: true }))}>Approve</Button>
                )}
                {reply.isApproved && !reply.isSpam && (
                    <Button variant="warning" size="xs" leftIcon={<AlertTriangle size={11} />} disabled={busy} onClick={() => act(() => patchComment(postId, reply.id, { isSpam: true, isApproved: false }))}>Spam</Button>
                )}
                {reply.isSpam && (
                    <Button variant="outline" size="xs" disabled={busy} onClick={() => act(() => patchComment(postId, reply.id, { isSpam: false, isApproved: true }))}>↩ Restore</Button>
                )}
                <Button variant="ghost" size="xs" leftIcon={<Trash2 size={11} />} disabled={busy} onClick={() => act(() => deleteComment(postId, reply.id))} style={{ color: "#f87171", marginLeft: "auto" }} />
            </div>
        </div>
    );
}

// ── CommentCard ───────────────────────────────────────────────────────────────
function CommentCard({ comment, postId, selected, onSelect, onRefresh }) {
    const status = getStatus(comment);
    const [busy, setBusy] = useState(false);
    const [showReply, setShowReply] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [replyText, setReplyText] = useState("");
    const [posting, setPosting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showReplies, setShowReplies] = useState(false);
    const replies = comment.replies || [];

    async function act(fn) { setBusy(true); try { await fn(); await onRefresh(); } finally { setBusy(false); } }

    async function submitReply() {
        if (!replyText.trim()) return;
        setPosting(true);
        try {
            await fetch(`/dashboard/blogs/${postId}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ parentId: comment.id, content: replyText, authorName: "Admin", isApproved: true }) });
            setReplyText(""); setShowReply(false); await onRefresh();
        } finally { setPosting(false); }
    }

    async function handleDelete() {
        setDeleting(true);
        try { await deleteComment(postId, comment.id); await onRefresh(); }
        finally { setDeleting(false); setShowDelete(false); }
    }

    return (
        <>
            <ConfirmDialog
                open={showDelete}
                variant="danger"
                title="Delete Comment?"
                message="This will permanently delete the comment and all its replies. This action cannot be undone."
                confirmLabel="Delete"
                loading={deleting}
                onConfirm={handleDelete}
                onCancel={() => setShowDelete(false)}
            />

            <div
                style={{
                    background: "var(--color-surface)",
                    border: `1px solid ${selected ? "rgba(124,110,228,0.4)" : comment.isSpam ? "rgba(248,113,113,0.2)" : !comment.isApproved ? "rgba(251,191,36,0.18)" : "var(--color-border)"}`,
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
                        <Badge variant={status.variant} size="xs" pill>{status.label}</Badge>
                        {replies.length > 0 && <Badge variant="info" size="xs"><Reply size={8} /> {replies.length}</Badge>}
                        <Text as="span" size="xs" color="muted">{formatDate(comment.createdAt)}</Text>
                    </div>
                </div>

                {/* Body */}
                <div style={{ padding: "10px 16px" }}>
                    <Text size="sm">{comment.content}</Text>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between" style={{ padding: "8px 16px", borderTop: "1px solid rgba(148,163,184,0.07)" }}>
                    <div className="flex items-center gap-xs">
                        {!comment.isApproved && !comment.isSpam && (
                            <Button variant="success" size="xs" leftIcon={<Check size={11} />} disabled={busy} onClick={() => act(() => patchComment(postId, comment.id, { isApproved: true }))}>Approve</Button>
                        )}
                        {comment.isApproved && !comment.isSpam && (
                            <Button variant="warning" size="xs" leftIcon={<AlertTriangle size={11} />} disabled={busy} onClick={() => act(() => patchComment(postId, comment.id, { isSpam: true, isApproved: false }))}>Spam</Button>
                        )}
                        {comment.isSpam && (
                            <Button variant="outline" size="xs" disabled={busy} onClick={() => act(() => patchComment(postId, comment.id, { isSpam: false, isApproved: true }))}>↩ Restore</Button>
                        )}
                        {!comment.isSpam && (
                            <Button variant="ghost" size="xs" leftIcon={<Reply size={11} />} onClick={() => setShowReply(v => !v)}>
                                {showReply ? "Cancel" : "Reply"}
                            </Button>
                        )}
                        {replies.length > 0 && (
                            <Button variant="ghost" size="xs" leftIcon={showReplies ? <ChevronUp size={11} /> : <ChevronDown size={11} />} onClick={() => setShowReplies(v => !v)}>
                                {replies.length} {replies.length === 1 ? "reply" : "replies"}
                            </Button>
                        )}
                    </div>
                    <Button variant="ghost" size="xs" leftIcon={<Trash2 size={12} />} onClick={() => setShowDelete(true)} style={{ color: "#f87171" }} />
                </div>

                {/* Reply editor */}
                {showReply && (
                    <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(148,163,184,0.07)", background: "rgba(124,110,228,0.04)" }}>
                        <Text as="div" size="xs" color="muted" style={{ marginBottom: 6 }}>↩ Reply to {comment.authorName}</Text>
                        <textarea
                            rows={3}
                            placeholder="Write a reply as Admin…"
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            onKeyDown={e => { if (e.ctrlKey && e.key === "Enter") submitReply(); }}
                            style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid var(--color-border)", background: "var(--color-surface-2)", color: "var(--color-text-primary)", fontSize: 13, resize: "vertical", marginBottom: 8 }}
                        />
                        <div className="flex items-center gap-xs justify-end">
                            <Button variant="ghost" size="xs" onClick={() => { setShowReply(false); setReplyText(""); }}>Cancel</Button>
                            <Button variant="primary" size="xs" disabled={posting || !replyText.trim()} loading={posting} onClick={submitReply}>Post Reply</Button>
                        </div>
                    </div>
                )}

                {/* Nested replies */}
                {showReplies && replies.length > 0 && (
                    <div className="flex flex-col gap-xs" style={{ padding: "0 16px 12px" }}>
                        {replies.map(r => <ReplyCard key={r.id} reply={r} postId={postId} onRefresh={onRefresh} />)}
                    </div>
                )}
            </div>
        </>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function CommentsPage() {
    const { post, comments: initialComments = [] } = useLoaderData();
    const { revalidate } = useRevalidator();
    const toast = useToast();

    const [comments, setComments] = useState(initialComments);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [selected, setSelected] = useState(new Set());
    const [bulkActioning, setBulkActioning] = useState(false);
    const [showBulkDel, setShowBulkDel] = useState(false);
    const [page, setPage] = useState(1);

    const PER_PAGE = 15;

    const refresh = useCallback(async () => { await revalidate(); setSelected(new Set()); }, [revalidate]);

    // ── Stats ─────────────────────────────────────────────────────────────────
    const total = comments.length;
    const approved = comments.filter(c => c.isApproved && !c.isSpam).length;
    const pending = comments.filter(c => !c.isApproved && !c.isSpam).length;
    const spam = comments.filter(c => c.isSpam).length;
    const replied = comments.filter(c => (c.replies?.length || 0) > 0).length;

    // ── Filter ────────────────────────────────────────────────────────────────
    const filtered = useMemo(() => {
        const q = search.toLowerCase();
        return comments.filter(c => {
            const matchQ = !q || c.authorName?.toLowerCase().includes(q) || c.authorEmail?.toLowerCase().includes(q) || c.content?.toLowerCase().includes(q);
            const matchF =
                filter === "all" ? true :
                    filter === "pending" ? !c.isApproved && !c.isSpam :
                        filter === "approved" ? c.isApproved && !c.isSpam :
                            filter === "spam" ? c.isSpam :
                                filter === "replied" ? (c.replies?.length || 0) > 0 : true;
            return matchQ && matchF;
        });
    }, [comments, search, filter]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    // ── Selection ─────────────────────────────────────────────────────────────
    function toggleSelect(id) { setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
    function toggleAll() { selected.size === paged.length ? setSelected(new Set()) : setSelected(new Set(paged.map(c => c.id))); }

    // ── Bulk ──────────────────────────────────────────────────────────────────
    async function bulkApprove() {
        setBulkActioning(true);
        try { await Promise.all([...selected].map(id => patchComment(post.id, id, { isApproved: true, isSpam: false }))); await refresh(); toast.success({ title: "Approved", message: `${selected.size} approved.` }); }
        finally { setBulkActioning(false); }
    }
    async function bulkSpam() {
        setBulkActioning(true);
        try { await Promise.all([...selected].map(id => patchComment(post.id, id, { isSpam: true, isApproved: false }))); await refresh(); toast.success({ title: "Marked spam" }); }
        finally { setBulkActioning(false); }
    }
    async function bulkDelete() {
        setBulkActioning(true);
        try { await Promise.all([...selected].map(id => deleteComment(post.id, id))); await refresh(); toast.success({ title: "Deleted", message: `${selected.size} comments deleted.` }); }
        finally { setBulkActioning(false); setShowBulkDel(false); }
    }

    const FILTERS = [
        { key: "all", label: "All", count: total },
        { key: "pending", label: "Pending", count: pending },
        { key: "approved", label: "Approved", count: approved },
        { key: "spam", label: "Spam", count: spam },
        { key: "replied", label: "Replied", count: replied },
    ];

    return (
        <div className="p-10">
            <ConfirmDialog
                open={showBulkDel}
                variant="danger"
                title={`Delete ${selected.size} Comments?`}
                message="This will permanently delete the selected comments and all their replies."
                confirmLabel="Delete All"
                loading={bulkActioning}
                onConfirm={bulkDelete}
                onCancel={() => setShowBulkDel(false)}
            />

            <div className="max-w-10xl mx-auto">
                <PageHeader
                    title={`Comments: ${post.title}`}
                    subtitle="Dashboard / Blog / Comments"
                    badges={
                        <>
                            <Badge>{total} Total</Badge>
                            {pending > 0 && <Badge variant="warning" dot dotAnimation="live">{pending} Pending</Badge>}
                        </>
                    }
                    actions={
                        <div className="flex items-center gap-xs">
                            <Link to={`/dashboard/blogs/${post.id}`}>
                                <Button variant="ghost" size="md" leftIcon={<ArrowLeft size={14} />}>Edit Post</Button>
                            </Link>
                            <Link to="/dashboard/blogs">
                                <Button variant="ghost" size="md">All Posts</Button>
                            </Link>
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
                    <Badge variant="gradient">Showing: {filtered.length}</Badge>
                </BadgeGroup>

                <br />

                {/* Toolbar */}
                <div className="flex flex-col gap-sm mb-4">
                    <SearchField value={search} setValue={setSearch} debounce={300} placeholder="Search by author, email, content…" />
                    <div className="flex items-center gap-xs flex-wrap">
                        {FILTERS.map(f => (
                            <Button key={f.key} variant={filter === f.key ? "outline" : "secondary"} size="sm" onClick={() => { setFilter(f.key); setPage(1); }}>
                                {f.label}
                                <Badge variant="neutral" size="xs" style={{ marginLeft: 4 }}>{f.count}</Badge>
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Bulk bar */}
                {selected.size > 0 && (
                    <div className="flex items-center gap-sm" style={{ padding: "10px 16px", background: "rgba(124,110,228,0.08)", border: "1px solid rgba(124,110,228,0.2)", borderRadius: 10, marginBottom: 12 }}>
                        <Text as="span" size="sm" weight={600}>{selected.size} selected</Text>
                        <div style={{ width: 1, height: 16, background: "rgba(148,163,184,0.2)" }} />
                        <Button variant="success" size="xs" disabled={bulkActioning} onClick={bulkApprove}>✓ Approve All</Button>
                        <Button variant="warning" size="xs" disabled={bulkActioning} onClick={bulkSpam}>⚑ Mark Spam</Button>
                        <Button variant="danger" size="xs" disabled={bulkActioning} onClick={() => setShowBulkDel(true)}>Delete All</Button>
                        <Button variant="ghost" size="xs" onClick={() => setSelected(new Set())} style={{ marginLeft: "auto" }}>✕ Deselect</Button>
                    </div>
                )}

                {/* Select-all */}
                {paged.length > 0 && (
                    <div className="flex items-center gap-sm" style={{ marginBottom: 8 }}>
                        <input type="checkbox" checked={selected.size === paged.length && paged.length > 0} onChange={toggleAll} style={{ width: 15, height: 15, cursor: "pointer" }} />
                        <Text as="span" size="xs" color="muted">
                            {selected.size === paged.length && paged.length > 0 ? "Deselect all" : "Select all on page"}
                        </Text>
                    </div>
                )}

                {/* Comment list */}
                {paged.length === 0 ? (
                    <div className="flex flex-col items-center justify-center" style={{ padding: "64px 0", textAlign: "center" }}>
                        <MessageSquare size={32} style={{ color: "var(--color-text-muted)", marginBottom: 12 }} />
                        <Heading as="p" size="sm" style={{ marginBottom: 6 }}>
                            {search ? "No comments match your search" : "No comments yet"}
                        </Heading>
                        <Text size="sm" color="muted">
                            {search ? "Try a different search term" : "Comments on this post will appear here"}
                        </Text>
                    </div>
                ) : (
                    <div className="flex flex-col gap-sm">
                        {paged.map((c, i) => (
                            <CommentCard key={c.id} comment={c} postId={post.id} selected={selected.has(c.id)} onSelect={toggleSelect} onRefresh={refresh} />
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