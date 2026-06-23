
/**
 * FileUploader.jsx — FILE OBJECT FIX
 *
 * KEY CHANGE:
 *   onChange now passes the actual File object (not just a blob URL).
 *   Parent (ProfilePage) receives File → stores it → sends via FormData on save.
 *
 *   onChange signature:
 *     - avatar/single mode: onChange(file: File, previewUrl: string)
 *     - multiple mode:      onChange(files: File[], previewUrls: string[])
 *
 *   If uploadFn is provided, the old behavior (server URL) is preserved.
 *   If uploadFn is NOT provided (local save flow), File object is passed.
 */

import { useState, useRef, useCallback, useEffect, useId } from "react";
import "../css/dashboard/fileUploader.css";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtSize(bytes) {
    if (!bytes) return "0 B";
    const u = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / 1024 ** i).toFixed(i > 0 ? 1 : 0)} ${u[i]}`;
}

function fileType(mime = "") {
    if (mime.startsWith("image/")) return "image";
    if (mime.startsWith("video/")) return "video";
    if (mime === "application/pdf") return "pdf";
    if (mime.includes("word") || mime.includes("document")) return "doc";
    if (mime.includes("zip") || mime.includes("compressed")) return "zip";
    return "other";
}

const TYPE_LABELS = { image: "IMG", video: "VID", pdf: "PDF", doc: "DOC", zip: "ZIP", other: "FILE" };

let _uid = 0;
const uid = () => `fu-${++_uid}`;

function parseAcceptChips(accept) {
    if (!accept || accept === "*") return [];
    return accept.split(",")
        .map(s => s.trim().replace(/^(image|video)\//, "").replace(".", "").toUpperCase())
        .filter(Boolean).slice(0, 6);
}

function makeEntry(file) {
    const type = fileType(file.type);
    return {
        id: uid(), file,
        name: file.name, size: file.size, mime: file.type, type,
        status: "queued", progress: 0, url: null, error: null,
        preview: (type === "image" || type === "video") ? URL.createObjectURL(file) : null,
    };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TypeBadge({ type }) {
    return <span className={`fu-file-thumb-icon fu-type--${type}`}>{TYPE_LABELS[type] ?? "FILE"}</span>;
}

function StatusIcon({ status }) {
    if (status === "uploading") return <span className="fu-status-icon fu-status-icon--spinner"><SpinIcon /></span>;
    if (status === "done") return <span className="fu-status-icon fu-status-icon--success"><CheckIcon /></span>;
    if (status === "error") return <span className="fu-status-icon fu-status-icon--error"><AlertIcon /></span>;
    return null;
}

function FileRow({ entry, onRemove, onRetry }) {
    const [copied, setCopied] = useState(false);
    const copy = useCallback(async () => {
        if (!entry.url) return;
        try { await navigator.clipboard.writeText(entry.url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
        catch { /* silent */ }
    }, [entry.url]);

    return (
        <div className={`fu-file fu-file--${entry.status}`}>
            <div className="fu-file-thumb">
                {entry.preview && entry.type === "image"
                    ? <img src={entry.preview} alt={entry.name} />
                    : <TypeBadge type={entry.type} />}
            </div>
            <div className="fu-file-info">
                <div className="fu-file-name" title={entry.name}>{entry.name}</div>
                <div className="fu-file-meta">
                    <span>{fmtSize(entry.size)}</span>
                    <span className="fu-file-meta-dot" />
                    <span>{entry.mime.split("/")[1]?.toUpperCase() ?? "—"}</span>
                    {entry.url && !entry.url.startsWith("blob:") && (
                        <><span className="fu-file-meta-dot" />
                            <span className="fu-file-url" title={entry.url} onClick={copy}>{copied ? "✓ Copied!" : entry.url}</span></>
                    )}
                    {entry.error && (
                        <><span className="fu-file-meta-dot" />
                            <span style={{ color: "var(--fu-error)" }}>{entry.error}</span></>
                    )}
                </div>
                {entry.status !== "queued" && (
                    <div className="fu-progress-wrap">
                        <div
                            className={`fu-progress-bar fu-progress-bar--${entry.status === "uploading" ? "uploading" : entry.status}`}
                            style={{ width: `${entry.progress}%` }}
                        />
                    </div>
                )}
            </div>
            <div className="fu-file-actions">
                <StatusIcon status={entry.status} />
                {entry.url && !entry.url.startsWith("blob:") && (
                    <button className="fu-file-btn fu-file-btn--copy" onClick={copy} title="Copy URL">
                        {copied ? <CheckIcon /> : <CopyIcon />}
                    </button>
                )}
                {entry.status === "error" && (
                    <button className="fu-file-btn fu-file-btn--retry" onClick={() => onRetry(entry.id)} title="Retry">
                        <RetryIcon />
                    </button>
                )}
                <button className="fu-file-btn fu-file-btn--remove" onClick={() => onRemove(entry.id)} title="Remove">
                    <TrashIcon />
                </button>
            </div>
        </div>
    );
}

function MediaCell({ entry, onRemove, onRetry, idx }) {
    return (
        <div className="fu-media-cell" style={{ animationDelay: `${idx * 40}ms` }}>
            {entry.preview && entry.type === "image" && <img src={entry.preview} alt={entry.name} />}
            {entry.preview && entry.type === "video" && <video src={entry.preview} muted />}
            {!entry.preview && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
                    <TypeBadge type={entry.type} />
                </div>
            )}
            {entry.status === "uploading" && (
                <div className="fu-media-cell-progress">
                    <SpinIcon size={16} style={{ color: "var(--fu-gold)", animation: "fu-spin 0.75s linear infinite" }} />
                    <span className="fu-media-cell-pct">{Math.round(entry.progress)}%</span>
                </div>
            )}
            {entry.status !== "uploading" && (
                <div className="fu-media-cell-overlay">
                    {entry.status === "error" && (
                        <button onClick={() => onRetry(entry.id)} title="Retry"><RetryIcon size={10} /></button>
                    )}
                    <button onClick={() => onRemove(entry.id)} title="Remove"><TrashIcon size={10} /></button>
                </div>
            )}
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FileUploader({
    mode = "single",
    accept = "*",
    maxSize = 10 * 1024 * 1024,
    maxFiles = 10,
    layout = "list",
    label,
    hint,
    compact = false,
    uploadFn,        // optional: if provided, uploads immediately and calls onChange(serverUrl)
    value,           // controlled: string URL or array of string URLs
    onChange,        // (file: File, previewUrl: string) | (files: File[], previewUrls: string[])
    disabled = false,
    showPaste = false,
}) {
    const [entries, setEntries] = useState([]);
    const [dragging, setDragging] = useState(false);
    const [zoneErr, setZoneErr] = useState(null);
    const [ripple, setRipple] = useState(false);

    const inputRef = useRef(null);
    const inputId = useId();
    const entriesRef = useRef([]);

    const setEntriesSync = useCallback((updater) => {
        setEntries(prev => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            entriesRef.current = next;
            return next;
        });
    }, []);

    // ── Init from controlled value ───────────────────────────────────
    const initialised = useRef(false);
    useEffect(() => {
        if (initialised.current) return;
        initialised.current = true;
        if (!value) return;
        const urls = (Array.isArray(value) ? value : [value]).filter(Boolean);
        if (!urls.length) return;
        const preloaded = urls.map(url => ({
            id: uid(), file: null,
            name: url.split("/").pop() || "file",
            size: 0, mime: "",
            type: /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(url) ? "image"
                : /\.(mp4|webm|mov)$/i.test(url) ? "video" : "other",
            status: "done", progress: 100, url, error: null,
            preview: /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(url) ? url : null,
        }));
        setEntriesSync(preloaded);
    }, []); // eslint-disable-line

    // ── Validate ─────────────────────────────────────────────────────
    const validate = useCallback((file) => {
        if (file.size > maxSize) return `File too large (max ${fmtSize(maxSize)})`;
        if (accept !== "*") {
            const parts = accept.split(",").map(s => s.trim());
            const ok = parts.some(a => {
                if (a.startsWith(".")) return file.name.toLowerCase().endsWith(a.toLowerCase());
                if (a.endsWith("/*")) return file.type.startsWith(a.slice(0, -2));
                return file.type === a;
            });
            if (!ok) return `Type not allowed (${file.type || file.name.split(".").pop()})`;
        }
        return null;
    }, [accept, maxSize]);

    // ── Upload one entry (only used when uploadFn is provided) ───────
    const uploadEntry = useCallback(async (entry) => {
        if (!uploadFn) return null;

        setEntriesSync(prev => prev.map(e =>
            e.id === entry.id ? { ...e, status: "uploading", progress: 10 } : e
        ));

        const tick = setInterval(() => {
            setEntriesSync(prev => prev.map(e =>
                e.id === entry.id && e.status === "uploading" && e.progress < 85
                    ? { ...e, progress: Math.min(85, e.progress + Math.random() * 12) }
                    : e
            ));
        }, 350);

        try {
            const serverUrl = await uploadFn(entry.file);
            clearInterval(tick);
            setEntriesSync(prev => prev.map(e =>
                e.id === entry.id ? { ...e, status: "done", progress: 100, url: serverUrl } : e
            ));
            return serverUrl;
        } catch (err) {
            clearInterval(tick);
            const msg = err?.message ?? "Upload failed";
            setEntriesSync(prev => prev.map(e =>
                e.id === entry.id ? { ...e, status: "error", progress: 0, error: msg } : e
            ));
            return null;
        }
    }, [uploadFn, setEntriesSync]);

    // ── Process files ─────────────────────────────────────────────────
    const processFiles = useCallback(async (rawFiles) => {
        setZoneErr(null);
        const isMulti = mode === "multiple";
        const files = Array.from(rawFiles);

        const used = entriesRef.current.filter(e => e.status !== "error").length;
        const slots = isMulti ? maxFiles - used : 1;

        if (isMulti && used >= maxFiles) {
            setZoneErr(`Maximum ${maxFiles} files reached.`);
            return;
        }

        const toProcess = files.slice(0, slots);
        if (isMulti && files.length > slots) setZoneErr(`Only ${slots} slot(s) remaining.`);

        const newEntries = [];
        for (const file of toProcess) {
            const err = validate(file);
            if (err) { setZoneErr(err); continue; }
            const entry = makeEntry(file);
            entry.status = "done";
            entry.progress = 100;
            entry.url = entry.preview ?? entry.name; // blob URL or filename as temp
            newEntries.push(entry);
        }
        if (!newEntries.length) return;

        // Update UI entries
        if (isMulti) {
            setEntriesSync(prev => [...prev, ...newEntries]);
        } else {
            setEntriesSync(newEntries);
        }

        // ── NO uploadFn: pass File objects to parent for FormData submit ──
        if (!uploadFn) {
            if (onChange) {
                if (isMulti) {
                    const allEntries = [...entriesRef.current];
                    const files = allEntries.map(e => e.file).filter(Boolean);
                    const previews = allEntries.map(e => e.url).filter(Boolean);
                    onChange(files, previews);
                } else {
                    // Pass (file, previewUrl) — parent stores both
                    onChange(newEntries[0].file, newEntries[0].preview ?? null);
                }
            }
            return;
        }

        // ── With uploadFn: upload immediately, pass server URLs ──
        const serverUrls = await Promise.all(newEntries.map(e => uploadEntry(e)));

        if (onChange) {
            if (isMulti) {
                const allEntries = entriesRef.current;
                const finalUrls = allEntries.filter(e => e.url && !e.url.startsWith("blob:")).map(e => e.url);
                if (finalUrls.length) onChange(finalUrls);
            } else {
                const finalUrl = serverUrls.find(Boolean);
                if (finalUrl) onChange(finalUrl, finalUrl);
            }
        }
    }, [mode, maxFiles, validate, uploadEntry, uploadFn, onChange, setEntriesSync]);

    // ── Input handler ─────────────────────────────────────────────────
    const onInputChange = useCallback((e) => {
        if (e.target.files?.length) processFiles(e.target.files);
        e.target.value = "";
    }, [processFiles]);

    // ── Open dialog ───────────────────────────────────────────────────
    const openDialog = useCallback(() => {
        if (!disabled) inputRef.current?.click();
    }, [disabled]);

    // ── Drag & drop ───────────────────────────────────────────────────
    const onDragOver = useCallback((e) => { e.preventDefault(); setDragging(true); }, []);
    const onDragLeave = useCallback((e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
    }, []);
    const onDrop = useCallback((e) => {
        e.preventDefault();
        setDragging(false);
        setRipple(true);
        setTimeout(() => setRipple(false), 700);
        processFiles(e.dataTransfer.files);
    }, [processFiles]);

    // ── Paste ─────────────────────────────────────────────────────────
    useEffect(() => {
        if (!showPaste) return;
        const handler = (e) => {
            const files = Array.from(e.clipboardData?.items ?? [])
                .filter(i => i.kind === "file").map(i => i.getAsFile()).filter(Boolean);
            if (files.length) processFiles(files);
        };
        window.addEventListener("paste", handler);
        return () => window.removeEventListener("paste", handler);
    }, [showPaste, processFiles]);

    // ── Remove ────────────────────────────────────────────────────────
    const remove = useCallback((id) => {
        setEntriesSync(prev => {
            const next = prev.filter(e => e.id !== id);
            if (onChange) {
                if (mode === "multiple") {
                    const files = next.map(e => e.file).filter(Boolean);
                    const urls = next.map(e => e.url).filter(Boolean);
                    onChange(files, urls);
                } else {
                    onChange(null, null);
                }
            }
            return next;
        });
    }, [mode, onChange, setEntriesSync]);

    // ── Retry ─────────────────────────────────────────────────────────
    const retry = useCallback(async (id) => {
        const entry = entriesRef.current.find(e => e.id === id);
        if (!entry?.file || !uploadFn) return;
        const serverUrl = await uploadEntry(entry);
        if (serverUrl && onChange) {
            if (mode === "multiple") {
                const urls = entriesRef.current.filter(e => e.url).map(e => e.url);
                onChange(urls, urls);
            } else {
                onChange(serverUrl, serverUrl);
            }
        }
    }, [mode, uploadEntry, uploadFn, onChange]);

    // ── Clear all ─────────────────────────────────────────────────────
    const clearAll = useCallback(() => {
        setEntriesSync([]);
        if (onChange) {
            mode === "multiple" ? onChange([], []) : onChange(null, null);
        }
    }, [mode, onChange, setEntriesSync]);

    // ── Derived ───────────────────────────────────────────────────────
    const isAvatar = mode === "avatar";
    const isMultiple = mode === "multiple";
    const doneCount = entries.filter(e => e.status === "done").length;
    const totalSize = entries.reduce((s, e) => s + e.size, 0);
    const chips = parseAcceptChips(accept);

    // ════════════════════════════════════════════════════════════════
    // AVATAR MODE
    // ════════════════════════════════════════════════════════════════
    if (isAvatar) {
        const current = entries.find(e => e.status === "done") ?? entries[0];
        const preview = current?.preview ?? (typeof value === "string" ? value : null);
        const uploading = entries.some(e => e.status === "uploading");

        return (
            <div className="fu-root" style={{ width: 96, flexDirection: "row" }}>
                <input
                    id={inputId} ref={inputRef} type="file"
                    accept={accept} disabled={disabled}
                    onChange={onInputChange}
                    style={{ display: "none" }} tabIndex={-1} aria-hidden="true"
                />
                <div
                    className={`fu-zone fu-zone--avatar${disabled ? " fu-zone--disabled" : ""}`}
                    onClick={openDialog}
                    onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
                    role="button" tabIndex={disabled ? -1 : 0}
                    onKeyDown={(e) => e.key === "Enter" && openDialog()}
                    aria-label="Upload avatar"
                >
                    <div className="fu-zone-content">
                        {preview ? (
                            <>
                                <img src={preview} alt="avatar" className="fu-avatar-preview" />
                                <div className="fu-avatar-overlay">
                                    {uploading
                                        ? <SpinIcon size={16} style={{ animation: "fu-spin 0.75s linear infinite", color: "#fff" }} />
                                        : <CameraIcon />}
                                    <span>{uploading ? "Uploading…" : "Change"}</span>
                                </div>
                            </>
                        ) : (
                            <div className="fu-zone-icon">
                                {uploading
                                    ? <SpinIcon size={22} style={{ animation: "fu-spin 0.75s linear infinite" }} />
                                    : <CameraIcon size={22} />}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // ════════════════════════════════════════════════════════════════
    // SINGLE / MULTIPLE MODE
    // ════════════════════════════════════════════════════════════════
    const showList = entries.length > 0 && layout === "list";
    const showGrid = entries.length > 0 && layout === "grid";
    const showFooter = isMultiple && entries.length > 1;
    const hideZone = mode === "single" && doneCount > 0 && layout === "list";

    return (
        <div className="fu-root">
            {label && (
                <div style={{ fontSize: "0.68rem", fontFamily: "var(--fu-font-display)", fontWeight: 500, letterSpacing: "0.09em", textTransform: "uppercase", color: "var(--fu-muted)" }}>
                    {label}
                </div>
            )}

            <input
                id={inputId} ref={inputRef} type="file"
                accept={accept} multiple={isMultiple} disabled={disabled}
                onChange={onInputChange}
                style={{ display: "none" }} tabIndex={-1} aria-hidden="true"
            />

            {!hideZone && (
                <div
                    className={["fu-zone", dragging ? "fu-zone--drag" : "", compact ? "fu-zone--compact" : "", disabled ? "fu-zone--disabled" : ""].filter(Boolean).join(" ")}
                    onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
                    onClick={openDialog}
                    role="button" tabIndex={disabled ? -1 : 0}
                    onKeyDown={(e) => e.key === "Enter" && openDialog()}
                    aria-label="Upload files"
                >
                    {ripple && <div className="fu-drag-ripple" />}
                    <div className="fu-zone-content">
                        <div className="fu-zone-icon">
                            {dragging ? <ArrowDownIcon size={compact ? 18 : 24} /> : <UploadIcon size={compact ? 18 : 24} />}
                        </div>
                        <div>
                            <div className="fu-zone-title">
                                {dragging ? "Drop to upload" : compact ? "Click or drop file" : "Drag & drop or click to browse"}
                            </div>
                            {!compact && (
                                <div className="fu-zone-sub">
                                    {hint ?? (isMultiple ? `Up to ${maxFiles} files` : "Select a file to upload")}
                                </div>
                            )}
                        </div>
                        {chips.length > 0 && (
                            <div className="fu-zone-hint">
                                {chips.map(c => <span key={c} className="fu-zone-chip">{c}</span>)}
                            </div>
                        )}
                        <div className="fu-zone-size">MAX {fmtSize(maxSize)}</div>
                    </div>
                </div>
            )}

            {showPaste && !compact && (
                <div className="fu-paste-hint"><ClipboardIcon size={13} /> Paste with <kbd>Ctrl</kbd>+<kbd>V</kbd></div>
            )}

            {zoneErr && <div className="fu-error-msg"><AlertIcon size={14} /> {zoneErr}</div>}

            {showList && (
                <div className="fu-list">
                    {entries.map(entry => <FileRow key={entry.id} entry={entry} onRemove={remove} onRetry={retry} />)}
                </div>
            )}

            {showGrid && (
                <div className="fu-media-grid">
                    {entries.map((entry, idx) => <MediaCell key={entry.id} entry={entry} onRemove={remove} onRetry={retry} idx={idx} />)}
                </div>
            )}

            {showFooter && (
                <div className="fu-footer">
                    <span>{doneCount} / {entries.length} uploaded{totalSize > 0 && ` · ${fmtSize(totalSize)} total`}</span>
                    <button className="fu-footer-clear" onClick={clearAll}>Clear all</button>
                </div>
            )}
        </div>
    );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function mkIcon(d, { size = 16, style, ...rest } = {}) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round"
            strokeLinejoin="round" style={style} {...rest}>{d}</svg>
    );
}

export function UploadIcon(p) { return mkIcon(<><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></>, p); }
export function ArrowDownIcon(p) { return mkIcon(<><line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" /></>, p); }
export function CameraIcon(p) { return mkIcon(<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></>, p); }
export function TrashIcon(p) { return mkIcon(<><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>, p); }
export function CheckIcon(p) { return mkIcon(<polyline points="20 6 9 17 4 12" />, p); }
export function AlertIcon(p) { return mkIcon(<><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></>, p); }
export function SpinIcon(p) { return mkIcon(<path d="M21 12a9 9 0 1 1-9-9" />, p); }
export function CopyIcon(p) { return mkIcon(<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>, p); }
export function RetryIcon(p) { return mkIcon(<><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.5" /></>, p); }
export function ClipboardIcon(p) { return mkIcon(<><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /></>, p); }