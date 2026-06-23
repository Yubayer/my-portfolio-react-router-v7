/* FILE: components/Pagination/Pagination.jsx */
import React, { useMemo } from "react";
import "./Pagination.css";

/* ── Chevron arrows ─────────────────────────────────────────── */
function PrevIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
function NextIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/**
 * Build the page number list with ellipsis logic.
 * Always shows first, last, current ±1, and ellipsis gaps.
 *
 * @param {number} current
 * @param {number} total
 * @returns {(number|'...')[]}
 */
function buildPages(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages = new Set([1, total, current - 1, current, current + 1]);
    const valid = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);

    const result = [];
    for (let i = 0; i < valid.length; i++) {
        if (i > 0 && valid[i] - valid[i - 1] > 1) result.push("...");
        result.push(valid[i]);
    }
    return result;
}

/**
 * Pagination — full-featured page navigator with optional per-page selector
 * and total-count summary.
 *
 * @param {Object}   props
 * @param {number}   props.page              - Current page (1-based)
 * @param {number}   props.total             - Total number of pages
 * @param {Function} props.onPageChange      - (page: number) => void
 * @param {number}   [props.perPage]         - Current per-page value
 * @param {number[]} [props.perPageOptions]  - Options for per-page selector
 * @param {Function} [props.onPerPageChange] - (perPage: number) => void
 * @param {number}   [props.totalItems]      - Total record count (for summary text)
 * @param {boolean}  [props.showSummary]     - Show "X–Y of Z" text
 * @param {'sm'|'md'|'lg'} [props.size]
 * @param {string}   [props.className]
 *
 * @example
 * // ── USE CASE 1: Table pagination with per-page selector ──────────────
 * const [page,    setPage]    = useState(1);
 * const [perPage, setPerPage] = useState(10);
 *
 * <Pagination
 *   page={page}
 *   total={Math.ceil(totalItems / perPage)}
 *   totalItems={totalItems}
 *   perPage={perPage}
 *   perPageOptions={[10, 25, 50, 100]}
 *   onPageChange={setPage}
 *   onPerPageChange={(n) => { setPerPage(n); setPage(1); }}
 *   showSummary
 * />
 *
 * @example
 * // ── USE CASE 2: Minimal prev/next only ───────────────────────────────
 * <Pagination
 *   page={currentPage}
 *   total={pageCount}
 *   onPageChange={setCurrentPage}
 *   size="sm"
 * />
 */
export default function Pagination({
    page,
    total,
    onPageChange,
    perPage,
    perPageOptions,
    onPerPageChange,
    totalItems,
    showSummary = false,
    size = "md",
    className = "",
    ...rest
}) {
    const pages = useMemo(() => buildPages(page, total), [page, total]);

    /* Summary: "11–20 of 47" */
    const summaryText = useMemo(() => {
        if (!showSummary || totalItems == null || perPage == null) return null;
        const from = (page - 1) * perPage + 1;
        const to = Math.min(page * perPage, totalItems);
        return `${from}–${to} of ${totalItems}`;
    }, [showSummary, page, perPage, totalItems]);

    return (
        <div
            className={[
                "pui-pagination",
                size !== "md" ? `pui-pagination--${size}` : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            role="navigation"
            aria-label="Pagination"
            {...rest}
        >
            {/* Summary + per-page */}
            {(summaryText || perPageOptions) && (
                <div className="pui-pagination-info">
                    {summaryText && <span>{summaryText}</span>}
                    {perPageOptions && onPerPageChange && (
                        <select
                            className="pui-per-page-select"
                            value={perPage}
                            onChange={(e) => onPerPageChange(Number(e.target.value))}
                            aria-label="Rows per page"
                        >
                            {perPageOptions.map((n) => (
                                <option key={n} value={n}>{n} / page</option>
                            ))}
                        </select>
                    )}
                </div>
            )}

            {/* Previous */}
            <button
                type="button"
                className="pui-page-btn"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
            >
                <PrevIcon />
            </button>

            {/* Page numbers */}
            {pages.map((p, i) =>
                p === "..." ? (
                    <span key={`ellipsis-${i}`} className="pui-page-ellipsis">…</span>
                ) : (
                    <button
                        key={p}
                        type="button"
                        className={`pui-page-btn ${p === page ? "pui-page-btn--active" : ""}`}
                        onClick={() => p !== page && onPageChange(p)}
                        aria-label={`Page ${p}`}
                        aria-current={p === page ? "page" : undefined}
                    >
                        {p}
                    </button>
                )
            )}

            {/* Next */}
            <button
                type="button"
                className="pui-page-btn"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= total}
                aria-label="Next page"
            >
                <NextIcon />
            </button>
        </div>
    );
}