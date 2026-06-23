import { useLoaderData, useFetcher } from "react-router";
import { data } from "react-router";
import { useState, useCallback, useEffect, useRef } from "react";
import { requireAdmin } from "../../auth.server.js";
import { prisma } from "../../db.server.js";
import "../../css/dashboard/messages.css";

// ─────────────────────────────────────────────────────────────────────────────
// Loader
// ─────────────────────────────────────────────────────────────────────────────

export async function loader({ request }) {
    await requireAdmin(request);

    const messages = await prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
    });

    return { messages };
}

// ─────────────────────────────────────────────────────────────────────────────
// Action
// ─────────────────────────────────────────────────────────────────────────────

export async function action({ request }) {
    await requireAdmin(request);

    const form = await request.formData();
    const _action = form.get("_action");

    if (_action === "markRead") {
        const id = String(form.get("id") ?? "");
        await prisma.contactMessage.update({ where: { id }, data: { isRead: true } });
        return data({ success: "Marked as read." });
    }

    if (_action === "markUnread") {
        const id = String(form.get("id") ?? "");
        await prisma.contactMessage.update({ where: { id }, data: { isRead: false } });
        return data({ success: "Marked as unread." });
    }

    if (_action === "markReplied") {
        const id = String(form.get("id") ?? "");
        await prisma.contactMessage.update({
            where: { id },
            data: { repliedAt: new Date(), isRead: true },
        });
        return data({ success: "Marked as replied." });
    }

    if (_action === "delete") {
        const id = String(form.get("id") ?? "");
        await prisma.contactMessage.delete({ where: { id } });
        return data({ success: "Message deleted." });
    }

    if (_action === "markAllRead") {
        await prisma.contactMessage.updateMany({
            where: { isRead: false },
            data: { isRead: true },
        });
        return data({ success: "All messages marked as read." });
    }

    return data({ error: "Unknown action." }, { status: 400 });
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getInitials(name) {
    return name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase();
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;

    // Less than 24 hours
    if (diff < 86_400_000) {
        return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    }
    // Less than 7 days
    if (diff < 604_800_000) {
        return date.toLocaleDateString("en-US", { weekday: "short" });
    }
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatFullDate(dateStr) {
    return new Date(dateStr).toLocaleString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

// Avatar color based on name
const AVATAR_COLORS = [
    ["#c9a84c", "#7a5e1a"],
    ["#60a5fa", "#1d4ed8"],
    ["#4ade80", "#15803d"],
    ["#f87171", "#b91c1c"],
    ["#c084fc", "#7e22ce"],
    ["#fb923c", "#c2410c"],
    ["#34d399", "#065f46"],
    ["#818cf8", "#3730a3"],
];

function getAvatarColors(name) {
    const idx = name.charCodeAt(0) % AVATAR_COLORS.length;
    return AVATAR_COLORS[idx];
}

// ─────────────────────────────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────────────────────────────

function Toast({ message, type, onDone }) {
    useEffect(() => {
        const id = setTimeout(onDone, 3200);
        return () => clearTimeout(id);
    }, [onDone]);

    return (
        <div className={`msg-toast msg-toast--${type}`}>
            {type === "success" ? <CheckIcon /> : <AlertIcon />}
            <span>{message}</span>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Message Detail Modal
// ─────────────────────────────────────────────────────────────────────────────

function MessageModal({ message, onClose }) {
    const fetcher = useFetcher();
    const [colors] = useState(() => getAvatarColors(message.name));
    const isReplied = Boolean(message.repliedAt);

    // Auto-mark as read when opened
    useEffect(() => {
        if (!message.isRead) {
            const fd = new FormData();
            fd.set("_action", "markRead");
            fd.set("id", message.id);
            fetcher.submit(fd, { method: "post" });
        }
    }, [message.id, message.isRead]);

    function handleReply() {
        if (isReplied) return;
        const fd = new FormData();
        fd.set("_action", "markReplied");
        fd.set("id", message.id);
        fetcher.submit(fd, { method: "post" });
    }

    return (
        <div
            className="msg-modal-overlay"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="msg-modal" role="dialog" aria-modal="true" aria-labelledby="msg-modal-title">

                {/* ── Modal header ── */}
                <div className="msg-modal-header">
                    <div className="msg-modal-sender">
                        <div
                            className="msg-avatar msg-avatar--lg"
                            style={{ "--c1": colors[0], "--c2": colors[1] }}
                        >
                            {getInitials(message.name)}
                        </div>
                        <div>
                            <h2 className="msg-modal-name" id="msg-modal-title">{message.name}</h2>
                            <a href={`mailto:${message.email}`} className="msg-modal-email">
                                {message.email}
                            </a>
                        </div>
                    </div>
                    <button className="msg-modal-close" onClick={onClose} aria-label="Close">
                        <CloseIcon />
                    </button>
                </div>

                {/* ── Subject + date ── */}
                <div className="msg-modal-meta">
                    {message.subject && (
                        <div className="msg-modal-subject">
                            <SubjectIcon />
                            <span>{message.subject}</span>
                        </div>
                    )}
                    <div className="msg-modal-date">
                        <ClockIcon />
                        <span>{formatFullDate(message.createdAt)}</span>
                    </div>
                    {isReplied && (
                        <div className="msg-modal-replied">
                            <CheckIcon />
                            <span>Replied {formatFullDate(message.repliedAt)}</span>
                        </div>
                    )}
                </div>

                {/* ── Message body ── */}
                <div className="msg-modal-body">
                    <p className="msg-modal-text">{message.message}</p>
                </div>

                {/* ── Actions ── */}
                <div className="msg-modal-actions">
                    <a
                        href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject ?? "Your message")}`}
                        className="msg-btn-reply"
                        onClick={handleReply}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <ReplyIcon />
                        Reply via Email
                    </a>
                    {!isReplied && (
                        <button
                            className="msg-btn-mark-replied"
                            onClick={handleReply}
                            disabled={fetcher.state !== "idle"}
                        >
                            <CheckIcon />
                            Mark Replied
                        </button>
                    )}
                    <button className="msg-btn-close-modal" onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Delete Confirm Modal
// ─────────────────────────────────────────────────────────────────────────────

function DeleteModal({ message, onClose }) {
    const fetcher = useFetcher();

    useEffect(() => {
        if (fetcher.data?.success) onClose();
    }, [fetcher.data, onClose]);

    return (
        <div
            className="msg-modal-overlay"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="msg-delete-modal" role="dialog" aria-modal="true">
                <div className="msg-delete-icon">
                    <TrashIcon size={22} />
                </div>
                <h2 className="msg-delete-title">Delete Message?</h2>
                <p className="msg-delete-desc">
                    This will permanently delete the message from <strong>{message.name}</strong>. This action cannot be undone.
                </p>
                {message.subject && (
                    <div className="msg-delete-preview">"{message.subject}"</div>
                )}
                <div className="msg-delete-actions">
                    <button className="msg-btn-cancel" onClick={onClose}>Cancel</button>
                    <fetcher.Form method="post">
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="id" value={message.id} />
                        <button
                            type="submit"
                            className="msg-btn-delete-confirm"
                            disabled={fetcher.state !== "idle"}
                        >
                            {fetcher.state !== "idle" ? "Deleting…" : "Delete Forever"}
                        </button>
                    </fetcher.Form>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Single Message Row
// ─────────────────────────────────────────────────────────────────────────────

function MessageRow({ message, onView, onDelete, index }) {
    const fetcher = useFetcher();
    const [colors] = useState(() => getAvatarColors(message.name));

    // Optimistic read state
    const isRead = fetcher.data?.success
        ? fetcher.formData?.get("_action") === "markRead"
        : message.isRead;

    const isReplied = Boolean(message.repliedAt);

    function toggleRead(e) {
        e.stopPropagation();
        const fd = new FormData();
        fd.set("_action", isRead ? "markUnread" : "markRead");
        fd.set("id", message.id);
        fetcher.submit(fd, { method: "post" });
    }

    function handleDelete(e) {
        e.stopPropagation();
        onDelete(message);
    }

    return (
        <div
            className={[
                "msg-row",
                !isRead ? "msg-row--unread" : "",
                isReplied ? "msg-row--replied" : "",
            ].filter(Boolean).join(" ")}
            onClick={() => onView(message)}
            style={{ "--delay": `${index * 0.04}s` }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onView(message)}
        >
            {/* Unread dot */}
            <div className="msg-unread-dot-wrap">
                {!isRead && <span className="msg-unread-dot" />}
            </div>

            {/* Avatar */}
            <div
                className="msg-avatar"
                style={{ "--c1": colors[0], "--c2": colors[1] }}
            >
                {getInitials(message.name)}
            </div>

            {/* Content */}
            <div className="msg-row-content">
                <div className="msg-row-top">
                    <span className="msg-row-name">{message.name}</span>
                    <div className="msg-row-badges">
                        {isReplied && (
                            <span className="msg-badge msg-badge--replied">
                                <CheckIcon size={9} /> Replied
                            </span>
                        )}
                        {!isRead && (
                            <span className="msg-badge msg-badge--new">New</span>
                        )}
                    </div>
                    <span className="msg-row-date">{formatDate(message.createdAt)}</span>
                </div>
                <div className="msg-row-subject">
                    {message.subject || <em className="msg-no-subject">No subject</em>}
                </div>
                <div className="msg-row-preview">{message.message}</div>
            </div>

            {/* Actions */}
            <div className="msg-row-actions" onClick={(e) => e.stopPropagation()}>
                <button
                    className={`msg-action-btn msg-action-btn--read ${isRead ? "read" : "unread"}`}
                    onClick={toggleRead}
                    title={isRead ? "Mark as unread" : "Mark as read"}
                    aria-label={isRead ? "Mark as unread" : "Mark as read"}
                >
                    {isRead ? <MailOpenIcon /> : <MailIcon />}
                </button>
                <button
                    className="msg-action-btn msg-action-btn--view"
                    onClick={(e) => { e.stopPropagation(); onView(message); }}
                    title="View message"
                    aria-label="View message"
                >
                    <EyeIcon />
                </button>
                <button
                    className="msg-action-btn msg-action-btn--delete"
                    onClick={handleDelete}
                    title="Delete"
                    aria-label="Delete message"
                >
                    <TrashIcon />
                </button>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

const FILTERS = [
    { value: "all", label: "All" },
    { value: "unread", label: "Unread" },
    { value: "read", label: "Read" },
    { value: "replied", label: "Replied" },
];

export default function MessagesPage() {
    const { messages: initialMessages } = useLoaderData();

    const [messages, setMessages] = useState(initialMessages);
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState("all");
    const [viewMessage, setViewMessage] = useState(null);
    const [deleteMessage, setDeleteMessage] = useState(null);
    const [toast, setToast] = useState(null);

    const markAllFetcher = useFetcher();

    // Sync with loader
    useEffect(() => { setMessages(initialMessages); }, [initialMessages]);

    // Toast on loader action data (if needed)
    const loaderData = useLoaderData();
    useEffect(() => {
        if (loaderData?.success) setToast({ message: loaderData.success, type: "success" });
        if (loaderData?.error) setToast({ message: loaderData.error, type: "error" });
    }, [loaderData]);

    // Toast from markAll
    useEffect(() => {
        if (markAllFetcher.data?.success) {
            setToast({ message: markAllFetcher.data.success, type: "success" });
        }
    }, [markAllFetcher.data]);

    // ── Stats ──
    const totalCount = messages.length;
    const unreadCount = messages.filter((m) => !m.isRead).length;
    const readCount = messages.filter((m) => m.isRead).length;
    const repliedCount = messages.filter((m) => m.repliedAt).length;

    // ── Filter + Search ──
    const filtered = messages.filter((m) => {
        let match = true;
        if (activeFilter === "unread") match = !m.isRead;
        else if (activeFilter === "read") match = m.isRead;
        else if (activeFilter === "replied") match = Boolean(m.repliedAt);

        if (search) {
            const q = search.toLowerCase();
            match = match && (
                m.name.toLowerCase().includes(q) ||
                m.email.toLowerCase().includes(q) ||
                (m.subject ?? "").toLowerCase().includes(q) ||
                m.message.toLowerCase().includes(q)
            );
        }
        return match;
    });

    function handleMarkAllRead() {
        const fd = new FormData();
        fd.set("_action", "markAllRead");
        markAllFetcher.submit(fd, { method: "post" });
    }

    const showDone = useCallback(() => setToast(null), []);

    return (
        <div className="msg-root">

            {/* ── Header ── */}
            <div className="msg-header">
                <div className="msg-header-left">
                    <div className="msg-header-title-row">
                        <h1>Messages</h1>
                        {unreadCount > 0 && (
                            <span className="msg-unread-badge">{unreadCount}</span>
                        )}
                    </div>
                    <p>All contact form submissions from your site.</p>
                </div>
                {unreadCount > 0 && (
                    <button
                        className="msg-mark-all-btn"
                        onClick={handleMarkAllRead}
                        disabled={markAllFetcher.state !== "idle"}
                    >
                        <CheckDoubleIcon />
                        {markAllFetcher.state !== "idle" ? "Updating…" : "Mark All Read"}
                    </button>
                )}
            </div>

            {/* ── Stats ── */}
            <div className="msg-stats">
                <div className="msg-stat">
                    <span className="msg-stat-value">{totalCount}</span>
                    <span className="msg-stat-label">Total</span>
                </div>
                <div className="msg-stat-divider" />
                <div className="msg-stat">
                    <span className="msg-stat-value msg-stat-value--gold">{unreadCount}</span>
                    <span className="msg-stat-label">Unread</span>
                </div>
                <div className="msg-stat-divider" />
                <div className="msg-stat">
                    <span className="msg-stat-value">{readCount}</span>
                    <span className="msg-stat-label">Read</span>
                </div>
                <div className="msg-stat-divider" />
                <div className="msg-stat">
                    <span className="msg-stat-value msg-stat-value--green">{repliedCount}</span>
                    <span className="msg-stat-label">Replied</span>
                </div>
            </div>

            {/* ── Toolbar ── */}
            <div className="msg-toolbar">
                {/* Search */}
                <div className="msg-search-wrap">
                    <SearchIcon />
                    <input
                        className="msg-search"
                        placeholder="Search name, email, subject, message…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                        <button
                            className="msg-search-clear"
                            onClick={() => setSearch("")}
                            aria-label="Clear search"
                        >
                            <CloseIcon size={12} />
                        </button>
                    )}
                </div>

                {/* Filter tabs */}
                <div className="msg-filters">
                    {FILTERS.map((f) => {
                        const count = f.value === "all" ? totalCount
                            : f.value === "unread" ? unreadCount
                                : f.value === "read" ? readCount
                                    : repliedCount;
                        return (
                            <button
                                key={f.value}
                                className={`msg-filter-btn${activeFilter === f.value ? " active" : ""}`}
                                onClick={() => setActiveFilter(f.value)}
                            >
                                {f.label}
                                <span className="msg-filter-count">{count}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Result count ── */}
            {search && (
                <div className="msg-result-info">
                    {filtered.length === 0
                        ? "No messages match your search."
                        : `${filtered.length} result${filtered.length !== 1 ? "s" : ""} for "${search}"`}
                </div>
            )}

            {/* ── Message list ── */}
            {filtered.length === 0 ? (
                <div className="msg-empty">
                    <InboxIcon />
                    <h3>{search || activeFilter !== "all" ? "No results" : "Inbox zero"}</h3>
                    <p>
                        {search || activeFilter !== "all"
                            ? "Try adjusting your search or filter."
                            : "No contact messages yet. They'll show up here when people reach out."}
                    </p>
                </div>
            ) : (
                <div className="msg-list">
                    {filtered.map((m, i) => (
                        <MessageRow
                            key={m.id}
                            message={m}
                            index={i}
                            onView={setViewMessage}
                            onDelete={setDeleteMessage}
                        />
                    ))}
                </div>
            )}

            {/* ── Modals ── */}
            {viewMessage && (
                <MessageModal message={viewMessage} onClose={() => setViewMessage(null)} />
            )}
            {deleteMessage && (
                <DeleteModal message={deleteMessage} onClose={() => setDeleteMessage(null)} />
            )}

            {/* ── Toast ── */}
            {toast && (
                <Toast message={toast.message} type={toast.type} onDone={showDone} />
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────

function SearchIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
    );
}

function CloseIcon({ size = 14 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    );
}

function MailIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
        </svg>
    );
}

function MailOpenIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8l10 7 10-7" />
            <path d="M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8z" />
        </svg>
    );
}

function EyeIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function TrashIcon({ size = 13 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" /><path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
    );
}

function CheckIcon({ size = 14 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
        </svg>
    );
}

function CheckDoubleIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2 12 7 17 16 8" />
            <polyline points="8 12 13 17 22 8" />
        </svg>
    );
}

function AlertIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
    );
}

function ReplyIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 17 4 12 9 7" />
            <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
        </svg>
    );
}

function SubjectIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="4" y1="12" x2="14" y2="12" />
            <line x1="4" y1="18" x2="17" y2="18" />
        </svg>
    );
}

function ClockIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    );
}

function InboxIcon() {
    return (
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
    );
}