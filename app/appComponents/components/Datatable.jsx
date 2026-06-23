/* FILE: components/DataTable/DataTable.jsx */
import React, { useState, useMemo } from "react";
import "./DataTable.css";

/* ─────────────────────────────────────────────────────────────── */
/*  Internal icons                                                  */
/* ─────────────────────────────────────────────────────────────── */

function SortIcon() {
    return (
        <span className="pui-sort-icon" aria-hidden="true">
            <svg className="sort-up" width="8" height="5" viewBox="0 0 8 5"><path d="M4 0L8 5H0z" fill="currentColor" /></svg>
            <svg className="sort-down" width="8" height="5" viewBox="0 0 8 5"><path d="M4 5L0 0h8z" fill="currentColor" /></svg>
        </span>
    );
}

function SearchIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M9.5 9.5L12 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

/* ─────────────────────────────────────────────────────────────── */
/*  InlinePagination — used only inside DataTable.                  */
/*  Mirrors the standalone Pagination component logic.              */
/* ─────────────────────────────────────────────────────────────── */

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

function InlinePagination({ page, total, onPageChange, perPage, perPageOptions, onPerPageChange, totalItems }) {
    const pages = useMemo(() => buildPages(page, total), [page, total]);
    const from = (page - 1) * perPage + 1;
    const to = Math.min(page * perPage, totalItems);

    return (
        <div className="pui-table-footer">
            <div className="pui-pagination-info">
                <span className="pui-table-result-count">Showing {from}–{to} of {totalItems}</span>
                {perPageOptions && (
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

            <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                <button type="button" className="pui-page-btn" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>

                {pages.map((p, i) =>
                    p === "..." ? (
                        <span key={`e-${i}`} className="pui-page-ellipsis">…</span>
                    ) : (
                        <button
                            key={p} type="button"
                            className={`pui-page-btn ${p === page ? "pui-page-btn--active" : ""}`}
                            onClick={() => p !== page && onPageChange(p)}
                            aria-label={`Page ${p}`}
                            aria-current={p === page ? "page" : undefined}
                        >{p}</button>
                    )
                )}

                <button type="button" className="pui-page-btn" onClick={() => onPageChange(page + 1)} disabled={page >= total} aria-label="Next page">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
            </div>
        </div>
    );
}

/* ─────────────────────────────────────────────────────────────── */
/*  BulkActionBar                                                   */
/* ─────────────────────────────────────────────────────────────── */

/**
 * BulkActionBar — standalone action bar for bulk row operations.
 * Exported so it can be used outside DataTable in a composable setup.
 *
 * @param {Object}          props
 * @param {number}          props.count      - Number of selected rows
 * @param {React.ReactNode} props.children   - Action buttons
 * @param {string}          [props.className]
 */
export function BulkActionBar({ count, children, className = "" }) {
    return (
        <div className={`pui-bulk-bar ${className}`} role="toolbar" aria-label="Bulk actions">
            <span className="pui-bulk-bar__count">{count} selected</span>
            <div className="pui-bulk-bar__actions">{children}</div>
        </div>
    );
}

/* ─────────────────────────────────────────────────────────────── */
/*  DataTable                                                       */
/* ─────────────────────────────────────────────────────────────── */

/**
 * @typedef {Object} ColumnDef
 * @property {string}   key           - Unique key matching a row data property
 * @property {string}   label         - Header display text
 * @property {boolean}  [sortable]    - Enable click-to-sort on this column
 * @property {boolean}  [searchable]  - Include this column's value in the internal search filter
 * @property {string}   [align]       - 'left' | 'center' | 'right'
 * @property {string}   [width]       - CSS width (e.g. "120px", "20%")
 * @property {Function} [render]      - (value, row) => ReactNode — custom cell renderer
 */

/**
 * DataTable — full-featured data grid supporting two modes simultaneously:
 *
 * SELF-CONTAINED MODE:
 *   Pass all rows + set `searchable` and/or `paginated`.
 *   DataTable handles filtering, sorting, and pagination internally.
 *   <DataTable rows={allRows} searchable paginated perPageOptions={[10,25,50]} ... />
 *
 * COMPOSABLE MODE:
 *   Pre-filter/paginate rows yourself (e.g. from an API).
 *   Render a standalone <Pagination> component outside.
 *   All internal features stay off by default.
 *   <DataTable rows={pageOfRows} ... />
 *   <Pagination page={page} total={total} onPageChange={setPage} />
 *
 * @param {Object}      props
 * @param {ColumnDef[]} props.columns
 * @param {Object[]}    props.rows                    - Each row must have a unique `id`
 *
 * Search:
 * @param {boolean}     [props.searchable]            - Show internal search bar
 * @param {string}      [props.searchPlaceholder]     - Placeholder for search input
 * @param {React.ReactNode} [props.toolbarRight]      - Extra slot on the right of the toolbar
 *
 * Pagination:
 * @param {boolean}     [props.paginated]             - Show internal pagination footer
 * @param {number}      [props.defaultPerPage=10]     - Initial rows per page
 * @param {number[]}    [props.perPageOptions]        - Shows a per-page selector if provided
 *
 * Selection:
 * @param {boolean}     [props.selectable]            - Show row checkboxes
 * @param {Function}    [props.onSelectionChange]     - (selectedIds: string[]) => void
 * @param {React.ReactNode} [props.bulkActions]       - Rendered inside BulkActionBar
 *
 * Misc:
 * @param {string}      [props.emptyMessage]
 * @param {boolean}     [props.loading]
 * @param {string}      [props.className]
 *
 * @example
 * // ── USE CASE 1: Self-contained — search + pagination built-in ────────
 * <DataTable
 *   columns={[
 *     { key: "title",  label: "Project", sortable: true, searchable: true },
 *     { key: "client", label: "Client",  sortable: true, searchable: true },
 *     { key: "status", label: "Status",
 *       render: (v) => <StatusBadge label={v} variant={v === "Live" ? "success" : "warning"} size="xs" /> },
 *     { key: "date",   label: "Updated", sortable: true,
 *       render: (v) => <span className="cell-mono">{v}</span> },
 *     { key: "actions", label: "",
 *       render: (_, row) => (
 *         <div className="cell-actions">
 *           <Button variant="ghost"  size="xs">Edit</Button>
 *           <Button variant="danger" size="xs">Delete</Button>
 *         </div>
 *       )},
 *   ]}
 *   rows={allProjects}
 *   searchable
 *   searchPlaceholder="Search projects…"
 *   paginated
 *   defaultPerPage={10}
 *   perPageOptions={[10, 25, 50]}
 *   selectable
 *   bulkActions={<Button variant="danger" size="sm">Delete Selected</Button>}
 * />
 *
 * @example
 * // ── USE CASE 2: Composable — API-driven, external Pagination ─────────
 * const [page, setPage] = useState(1);
 * const { data, total } = useProjectsQuery({ page, perPage: 20 });
 *
 * <>
 *   <DataTable columns={cols} rows={data} selectable
 *     bulkActions={<Button variant="danger" size="sm">Archive</Button>}
 *   />
 *   <Pagination
 *     page={page} total={Math.ceil(total / 20)}
 *     totalItems={total} perPage={20}
 *     onPageChange={setPage} showSummary
 *   />
 * </>
 */
export default function DataTable({
    /* Data */
    columns = [],
    rows = [],
    /* Search */
    searchable = false,
    searchPlaceholder = "Search…",
    toolbarRight,
    /* Pagination */
    paginated = false,
    defaultPerPage = 10,
    perPageOptions,
    /* Selection */
    selectable = false,
    onSelectionChange,
    bulkActions,
    /* Misc */
    emptyMessage = "No data found.",
    loading = false,
    className = "",
    ...rest
}) {
    /* ── State ───────────────────────────────────────────────────── */
    const [query, setQuery] = useState("");
    const [sortKey, setSortKey] = useState(null);
    const [sortDir, setSortDir] = useState("asc");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(defaultPerPage);
    const [selected, setSelected] = useState(new Set());

    /* ── Which columns feed the search ──────────────────────────── */
    const searchKeys = useMemo(
        () => columns.filter((c) => c.searchable).map((c) => c.key),
        [columns]
    );

    /* ── Pipeline: filter → sort → paginate ─────────────────────── */

    /* 1. Filter */
    const filteredRows = useMemo(() => {
        if (!searchable || !query.trim()) return rows;
        const q = query.trim().toLowerCase();
        return rows.filter((row) =>
            searchKeys.some((key) => String(row[key] ?? "").toLowerCase().includes(q))
        );
    }, [rows, searchable, query, searchKeys]);

    /* 2. Sort */
    const sortedRows = useMemo(() => {
        if (!sortKey) return filteredRows;
        return [...filteredRows].sort((a, b) => {
            const cmp = String(a[sortKey] ?? "").localeCompare(
                String(b[sortKey] ?? ""), undefined, { numeric: true }
            );
            return sortDir === "asc" ? cmp : -cmp;
        });
    }, [filteredRows, sortKey, sortDir]);

    /* 3. Paginate (only when self-contained) */
    const visibleRows = useMemo(() => {
        if (!paginated) return sortedRows;
        const start = (page - 1) * perPage;
        return sortedRows.slice(start, start + perPage);
    }, [sortedRows, paginated, page, perPage]);

    const totalPages = Math.max(1, Math.ceil(sortedRows.length / perPage));

    /* ── Handlers ────────────────────────────────────────────────── */
    function handleSort(key) {
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir("asc");
        }
    }

    function handleQueryChange(e) {
        setQuery(e.target.value);
        setPage(1); /* reset to page 1 on new search */
    }

    function handlePerPageChange(n) {
        setPerPage(n);
        setPage(1);
    }

    /* Selection is scoped to visibleRows only */
    const selectedOnPage = visibleRows.filter((r) => selected.has(r.id)).length;
    const allChecked = visibleRows.length > 0 && selectedOnPage === visibleRows.length;
    const someChecked = selectedOnPage > 0 && selectedOnPage < visibleRows.length;

    function handleSelectAll(e) {
        const next = new Set(selected);
        if (e.target.checked) {
            visibleRows.forEach((r) => next.add(r.id));
        } else {
            visibleRows.forEach((r) => next.delete(r.id));
        }
        setSelected(next);
        onSelectionChange?.(Array.from(next));
    }

    function handleSelectRow(id, checked) {
        const next = new Set(selected);
        if (checked) next.add(id);
        else next.delete(id);
        setSelected(next);
        onSelectionChange?.(Array.from(next));
    }

    const showBulkBar = selectable && selected.size > 0;
    const showToolbar = searchable || toolbarRight;

    /* ── Render ──────────────────────────────────────────────────── */
    return (
        <div className={`pui-table-wrap ${className}`} {...rest}>

            {/* Toolbar: search + optional right slot */}
            {showToolbar && (
                <div className="pui-table-toolbar">
                    {searchable && (
                        <div className="pui-table-search">
                            <span className="pui-table-search__icon"><SearchIcon /></span>
                            <input
                                type="search"
                                className="pui-table-search__input"
                                placeholder={searchPlaceholder}
                                value={query}
                                onChange={handleQueryChange}
                                aria-label={searchPlaceholder}
                            />
                            {query && (
                                <button
                                    type="button"
                                    className="pui-table-search__clear"
                                    onClick={() => { setQuery(""); setPage(1); }}
                                    aria-label="Clear search"
                                >
                                    <CloseIcon />
                                </button>
                            )}
                        </div>
                    )}

                    <div className="pui-table-toolbar__right">
                        {searchable && query && (
                            <span className="pui-table-result-count">
                                {filteredRows.length} result{filteredRows.length !== 1 ? "s" : ""}
                            </span>
                        )}
                        {toolbarRight}
                    </div>
                </div>
            )}

            {/* BulkActionBar — appears on selection */}
            {showBulkBar && (
                <BulkActionBar count={selected.size}>{bulkActions}</BulkActionBar>
            )}

            {/* Table */}
            <div className="pui-table-scroll">
                <table className="pui-table" aria-busy={loading}>
                    <thead>
                        <tr>
                            {selectable && (
                                <th className="th-check">
                                    <input
                                        type="checkbox"
                                        className="pui-check"
                                        checked={allChecked}
                                        ref={(el) => { if (el) el.indeterminate = someChecked; }}
                                        onChange={handleSelectAll}
                                        aria-label="Select all visible rows"
                                    />
                                </th>
                            )}
                            {columns.map((col) => {
                                const isSorted = sortKey === col.key;
                                return (
                                    <th
                                        key={col.key}
                                        className={[
                                            col.sortable ? "sortable" : "",
                                            isSorted ? `sort-${sortDir}` : "",
                                        ].filter(Boolean).join(" ")}
                                        style={{ width: col.width, textAlign: col.align || "left" }}
                                        onClick={col.sortable ? () => handleSort(col.key) : undefined}
                                        aria-sort={isSorted ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                                    >
                                        <span className="pui-th-inner">
                                            {col.label}
                                            {col.sortable && <SortIcon />}
                                        </span>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody>
                        {visibleRows.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length + (selectable ? 1 : 0)} className="pui-table-empty">
                                    {query ? `No results for "${query}"` : emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            visibleRows.map((row) => {
                                const isSelected = selected.has(row.id);
                                return (
                                    <tr key={row.id} className={isSelected ? "row--selected" : ""}>
                                        {selectable && (
                                            <td className="td-check">
                                                <input
                                                    type="checkbox"
                                                    className="pui-check"
                                                    checked={isSelected}
                                                    onChange={(e) => handleSelectRow(row.id, e.target.checked)}
                                                    aria-label={`Select row ${row.id}`}
                                                />
                                            </td>
                                        )}
                                        {columns.map((col) => (
                                            <td key={col.key} style={{ textAlign: col.align || "left" }}>
                                                {col.render ? col.render(row[col.key], row) : row[col.key]}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Internal pagination footer */}
            {paginated && sortedRows.length > 0 && (
                <InlinePagination
                    page={page}
                    total={totalPages}
                    onPageChange={setPage}
                    perPage={perPage}
                    perPageOptions={perPageOptions}
                    onPerPageChange={handlePerPageChange}
                    totalItems={sortedRows.length}
                />
            )}

        </div>
    );
}