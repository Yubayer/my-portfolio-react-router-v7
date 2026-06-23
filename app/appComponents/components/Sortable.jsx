/**
 * @fileoverview Sortable — Zero-dependency, SSR-safe drag-and-drop list reordering for React.
 *
 * Three render patterns — all work with the same drag engine:
 *
 * @example
 * // ── Pattern 1: render prop (Sortable renders the list) ───────────────────
 * <Sortable items={faqs} keepSorted dragTrigger="handle"
 *   onSortEnd={({ sortedList }) => save(sortedList)}
 * >
 *   {(faq, i) => (
 *     <AccordionItem key={faq.id} className="sortable-item">
 *       <span className="sortable-item-key">⠿</span>
 *       {faq.question}
 *     </AccordionItem>
 *   )}
 * </Sortable>
 *
 * @example
 * // ── Pattern 2: Sortable.List compound (explicit wrapper control) ─────────
 * <Sortable items={faqs} keepSorted dragTrigger="handle"
 *   onSortEnd={({ sortedList }) => save(sortedList)}
 * >
 *   <Sortable.List as="ul" className="gap-2">
 *     {(faq, i) => (
 *       <SortableItem key={faq.id} as="li">
 *         <SortableItemHandle>⠿</SortableItemHandle>
 *         {faq.question}
 *       </SortableItem>
 *     )}
 *   </Sortable.List>
 * </Sortable>
 *
 * @example
 * // ── Pattern 3: manual (you control render + state) ────────────────────────
 * <Sortable items={faqs} onSortEnd={({ sortedList }) => setFaqs(sortedList)}>
 *   {faqs.map((faq) => (
 *     <li key={faq.id} className="sortable-item">{faq.question}</li>
 *   ))}
 * </Sortable>
 */

import {
    useRef, useEffect, useLayoutEffect, useCallback,
    useState, useMemo, useContext, createContext, startTransition,
} from "react";

// ─── Constants ────────────────────────────────────────────────────────────────

const ITEM_CLASS = "sortable-item";
const ITEM_SELECTOR = `.${ITEM_CLASS}`;
const HANDLE_CLASS = "sortable-item-key";
const SLOT_ATTR = "data-sortable-slot";
const SLOT_STYLE_ID = "__sortable_slot_style__";

const DEFAULTS = {
    ghost: {
        opacity: 0.92,
        scale: 1.03,
        rotate: 1.5,
        shadow: "0 8px 24px rgba(0,0,0,0.13)",
        transition: "transform 0.12s ease",
        zIndex: 99999,
    },
    slot: {
        borderStyle: "dashed",
        borderWidth: "1.5px",
        borderColor: "#7F77DD",
        borderRadius: "10px",
        background: "rgba(127,119,221,0.04)",
    },
};

// ─── Internal context (used by Sortable.List) ─────────────────────────────────

const SortableContext = createContext(null);

const useSortableContext = (component) => {
    const ctx = useContext(SortableContext);
    if (!ctx) throw new Error(`<${component}> must be used inside <Sortable>`);
    return ctx;
};

// ─── SSR guard ────────────────────────────────────────────────────────────────

/**
 * Returns true only in a browser environment.
 * Prevents `window`/`document` access during SSR and React Router hydration.
 * @returns {boolean}
 */
const isBrowser = () =>
    typeof window !== "undefined" && typeof document !== "undefined";

// ─── DOM helpers ──────────────────────────────────────────────────────────────

/**
 * Walks up from `el` toward `container` returning the first `.sortable-item`.
 * @param {Element}     el
 * @param {HTMLElement} container
 * @returns {HTMLElement|null}
 */
const closestItem = (el, container) => {
    while (el && el !== container) {
        if (el.matches?.(ITEM_SELECTOR)) return el;
        el = el.parentElement;
    }
    return null;
};

/**
 * Returns all `.sortable-item` elements sharing the same direct parent
 * (first sibling group inside `container`).
 * @param {HTMLElement} container
 * @returns {HTMLElement[]}
 */
const getSortableItems = (container) => {
    const all = [...container.querySelectorAll(ITEM_SELECTOR)];
    if (!all.length) return [];
    const parent = all[0].parentElement;
    return all.filter((el) => el.parentElement === parent);
};

/**
 * Stamps `data-sortable-index` on every `.sortable-item` in `container`.
 * @param {HTMLElement} container
 */
const stampIndices = (container) => {
    getSortableItems(container).forEach((el, i) => {
        el.dataset.sortableIndex = String(i);
    });
};

// ─── Ghost ────────────────────────────────────────────────────────────────────

/**
 * Clones `itemEl`, positions the clone over the original using `position: fixed`,
 * and appends it to `document.body` so it floats above all content during drag.
 * @param {HTMLElement} itemEl
 * @param {number}      clientX
 * @param {number}      clientY
 * @param {GhostConfig} cfg
 * @returns {{ clone: HTMLElement, offsetX: number, offsetY: number }}
 */
const spawnGhost = (itemEl, clientX, clientY, cfg) => {
    const rect = itemEl.getBoundingClientRect();
    const offsetX = clientX - rect.left;
    const offsetY = clientY - rect.top;
    const clone = itemEl.cloneNode(true);
    const cs = window.getComputedStyle(itemEl);

    Object.assign(clone.style, {
        position: "fixed",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        margin: "0",
        padding: cs.padding,
        border: cs.border,
        borderRadius: cs.borderRadius,
        background: cs.background,
        boxSizing: "border-box",
        boxShadow: cfg.shadow ?? DEFAULTS.ghost.shadow,
        opacity: String(Math.min(1, Math.max(0, cfg.opacity ?? DEFAULTS.ghost.opacity))),
        transform: `rotate(${cfg.rotate ?? DEFAULTS.ghost.rotate}deg) scale(${cfg.scale ?? DEFAULTS.ghost.scale})`,
        transition: cfg.transition ?? DEFAULTS.ghost.transition,
        zIndex: String(cfg.zIndex ?? DEFAULTS.ghost.zIndex),
        pointerEvents: "none",
        cursor: "grabbing",
    });

    clone.setAttribute("data-sortable-ghost", "true");
    clone.setAttribute("aria-hidden", "true");
    document.body.appendChild(clone);

    return { clone, offsetX, offsetY };
};

const moveGhost = (clone, clientX, clientY, ox, oy) => {
    clone.style.left = `${clientX - ox}px`;
    clone.style.top = `${clientY - oy}px`;
};

const removeGhost = (clone) => {
    if (clone?.parentNode) clone.parentNode.removeChild(clone);
};

// ─── Slot ─────────────────────────────────────────────────────────────────────

const ensureSlotStyleTag = () => {
    if (!isBrowser() || document.getElementById(SLOT_STYLE_ID)) return;
    const tag = document.createElement("style");
    tag.id = SLOT_STYLE_ID;
    tag.textContent = `[${SLOT_ATTR}]>*{visibility:hidden!important}`;
    document.head.appendChild(tag);
};

/**
 * Marks `el` as the drop-slot — applies border/background, hides children.
 * @param {HTMLElement} el
 * @param {SlotConfig}  cfg
 */
const applySlotStyle = (el, cfg) => {
    ensureSlotStyleTag();
    el.setAttribute(SLOT_ATTR, "true");
    Object.assign(el.style, {
        pointerEvents: "none",
        borderStyle: cfg.borderStyle ?? DEFAULTS.slot.borderStyle,
        borderWidth: cfg.borderWidth ?? DEFAULTS.slot.borderWidth,
        borderColor: cfg.borderColor ?? DEFAULTS.slot.borderColor,
        borderRadius: cfg.borderRadius ?? DEFAULTS.slot.borderRadius,
        background: cfg.background ?? DEFAULTS.slot.background,
        boxSizing: "border-box",
        opacity: "1",
        transition: "border-color 0.15s ease",
    });
};

/**
 * Clears all slot styles from `el` after drag ends.
 * @param {HTMLElement} el
 */
const clearSlotStyle = (el) => {
    el.removeAttribute(SLOT_ATTR);
    Object.assign(el.style, {
        pointerEvents: "",
        borderStyle: "",
        borderWidth: "",
        borderColor: "",
        borderRadius: "",
        background: "",
        boxSizing: "",
        opacity: "",
        transition: "",
    });
};

// ─── sortKey helpers ──────────────────────────────────────────────────────────

/**
 * Calculates a fractional sort value for an item at `toIndex` using its neighbors.
 * @param {Object[]} list
 * @param {number}   toIndex
 * @param {string}   sortKey
 * @param {number}   sortStep
 * @returns {number}
 */
const calcNewSortValue = (list, toIndex, sortKey, sortStep) => {
    const above = toIndex > 0 ? list[toIndex - 1]?.[sortKey] : null;
    const below = toIndex < list.length - 1 ? list[toIndex + 1]?.[sortKey] : null;
    if (above != null && below != null) return (above + below) / 2;
    if (above != null) return above + sortStep;
    if (below != null) return below - sortStep;
    return sortStep;
};

/**
 * Renumbers every item's sortKey sequentially: sortStep, 2×sortStep …
 * @param {Object[]} list
 * @param {string}   sortKey
 * @param {number}   sortStep
 * @returns {Object[]}
 */
const renumberSortKeys = (list, sortKey, sortStep) =>
    list.map((item, i) => ({ ...item, [sortKey]: (i + 1) * sortStep }));

// ─── JSDoc types ──────────────────────────────────────────────────────────────

/**
 * @typedef {Object} GhostConfig
 *
 * Controls the visual appearance of the floating ghost clone that follows
 * the pointer during drag. The ghost is a fixed-position clone of the
 * dragged item appended to `document.body`.
 *
 * @property {number} [opacity=0.92]
 *   Opacity of the ghost clone. Clamped to 0–1.
 *   Lower values make it more transparent.
 *   @type {number}
 *   @example
 *   ghost={{ opacity: 0.8 }}   // more transparent
 *   ghost={{ opacity: 1 }}     // fully opaque
 *
 * @property {number} [scale=1.03]
 *   CSS scale applied to the ghost via `transform`. Values above 1 make it
 *   slightly larger than the original, giving a "lifted" feel.
 *   @type {number}
 *   @example
 *   ghost={{ scale: 1 }}       // same size as original
 *   ghost={{ scale: 1.05 }}    // 5% larger
 *
 * @property {number} [rotate=1.5]
 *   Rotation in degrees applied to the ghost via `transform`.
 *   Use 0 for no tilt. Negative values rotate counter-clockwise.
 *   @type {number}
 *   @example
 *   ghost={{ rotate: 0 }}      // no rotation
 *   ghost={{ rotate: 2 }}      // slight clockwise tilt
 *   ghost={{ rotate: -1.5 }}   // slight counter-clockwise tilt
 *
 * @property {string} [shadow="0 8px 24px rgba(0,0,0,0.13)"]
 *   CSS `box-shadow` applied to the ghost.
 *   @type {string}
 *   @example
 *   ghost={{ shadow: "none" }}
 *   ghost={{ shadow: "0 4px 16px rgba(0,0,0,0.2)" }}
 *   ghost={{ shadow: "0 12px 32px rgba(127,119,221,0.25)" }}
 *
 * @property {string} [transition="transform 0.12s ease"]
 *   CSS `transition` on the ghost element. Applied at spawn — controls how
 *   the rotate/scale animation eases in on drag start.
 *   @type {string}
 *   @example
 *   ghost={{ transition: "none" }}
 *   ghost={{ transition: "transform 0.2s ease" }}
 *
 * @property {number} [zIndex=99999]
 *   `z-index` of the ghost on `document.body`. Increase if the ghost
 *   appears behind fixed headers or modals.
 *   @type {number}
 *   @example
 *   ghost={{ zIndex: 9999 }}
 *   ghost={{ zIndex: 100000 }}
 */

/**
 * @typedef {Object} SlotConfig
 *
 * Controls what the dragged item looks like in the list while it is being dragged.
 *
 * **Two modes — controlled by `show`:**
 *
 * - `show: false` (default) — the original item stays fully visible in the list.
 *   The ghost clone floats above it. Two visual copies exist during drag.
 *   Good for most cases.
 *
 * - `show: true` — the original item is hidden and replaced by a styled outline
 *   (dashed border + subtle background). Only the ghost moves. Classic sortable feel.
 *
 * The border/background style props only apply when `show: true`.
 *
 * @property {boolean} [show=false]
 *   Whether to show the slot outline in place of the dragged item.
 *   `false` — original visible (default).
 *   `true` — original hidden, dashed outline shown.
 *   @type {boolean}
 *   @example
 *   slot={{ show: false }}    // default — original item visible
 *   slot={{ show: true }}     // slot outline replaces original
 *
 * @property {string} [borderStyle="dashed"]
 *   CSS `border-style` for the slot outline. Only used when `show: true`.
 *   @type {string}
 *   Possible values: "dashed" | "solid" | "dotted" | "double"
 *   @example
 *   slot={{ show: true, borderStyle: "dashed" }}
 *   slot={{ show: true, borderStyle: "solid" }}
 *
 * @property {string} [borderWidth="1.5px"]
 *   CSS `border-width` for the slot outline. Only used when `show: true`.
 *   @type {string}
 *   @example
 *   slot={{ show: true, borderWidth: "1px" }}
 *   slot={{ show: true, borderWidth: "2px" }}
 *
 * @property {string} [borderColor="#7F77DD"]
 *   CSS `border-color` for the slot outline. Only used when `show: true`.
 *   @type {string}
 *   @example
 *   slot={{ show: true, borderColor: "#7F77DD" }}
 *   slot={{ show: true, borderColor: "var(--color-border-primary)" }}
 *
 * @property {string} [borderRadius="10px"]
 *   CSS `border-radius` for the slot outline. Only used when `show: true`.
 *   Should match your item's border-radius for a clean look.
 *   @type {string}
 *   @example
 *   slot={{ show: true, borderRadius: "8px" }}
 *   slot={{ show: true, borderRadius: "0px" }}
 *
 * @property {string} [background="rgba(127,119,221,0.04)"]
 *   CSS `background` fill for the slot outline. Only used when `show: true`.
 *   @type {string}
 *   @example
 *   slot={{ show: true, background: "transparent" }}
 *   slot={{ show: true, background: "rgba(127,119,221,0.08)" }}
 */

/**
 * @typedef {Object} SortResult
 *
 * The result object passed to `onSortEnd` after every successful drag-and-drop.
 * Contains everything you need — data arrays, indices, DOM elements.
 *
 * @property {number} from
 *   The list index where the drag started (before any movement).
 *   @type {number}
 *   @example
 *   // item was at position 2 before drag
 *   onSortEnd({ from }) // from === 2
 *
 * @property {number} to
 *   The list index where the item was dropped (final position).
 *   @type {number}
 *   @example
 *   // item ended at position 0
 *   onSortEnd({ to }) // to === 0
 *
 * @property {Object[]} originalList
 *   Snapshot of the `items` array at the moment drag started.
 *   Useful for undo/revert functionality.
 *   @type {Object[]}
 *
 * @property {Object[]} sortedList
 *   The `items` array reordered to match the new drag position.
 *   When `sortKey` is provided, every item's sortKey field is renumbered sequentially.
 *   @type {Object[]}
 *   @example
 *   onSortEnd({ sortedList }) => setFaqs(sortedList)
 *
 * @property {Object} movedItem
 *   The dragged item object at its new position.
 *   When `sortKey` is provided, its sortKey value reflects the new fractional position.
 *   @type {Object}
 *
 * @property {number|null} previousSortValue
 *   The dragged item's sortKey value before the drag.
 *   `null` when `sortKey` prop is not provided.
 *   @type {number|null}
 *
 * @property {number|null} newSortValue
 *   The dragged item's new fractional sortKey value (midpoint between neighbors).
 *   `null` when `sortKey` prop is not provided.
 *   @type {number|null}
 *
 * @property {Object[]} changedItems
 *   Only the items whose position or sortKey actually changed.
 *   Use this for efficient DB updates instead of saving the full list.
 *   @type {Object[]}
 *   @example
 *   onSortEnd({ changedItems }) => api.patch('/faqs/reorder', { items: changedItems })
 *
 * @property {(existingList: Object[]) => Object[]} applyToList
 *   Immutable merge helper. Pass any list that shares the same item ids —
 *   returns that list with only the moved item's sortKey patched.
 *   Useful for filtered or derived lists that shouldn't be fully replaced.
 *   @type {Function}
 *   @example
 *   onSortEnd({ applyToList }) => setFiltered(applyToList(filteredFaqs))
 *
 * @property {number[]} sortedIndices
 *   The new order expressed as original indices.
 *   Index `i` in this array is the original index of the item now at position `i`.
 *   @type {number[]}
 *   @example
 *   // [2, 0, 1] means: item originally at 2 is now first, 0 is second, 1 is third
 *
 * @property {HTMLElement[]} originalDOMItems
 *   The `.sortable-item` DOM elements in their original order (before drag started).
 *   @type {HTMLElement[]}
 *
 * @property {HTMLElement[]} sortedDOMItems
 *   The `.sortable-item` DOM elements in their final order (after drop).
 *   @type {HTMLElement[]}
 */

/**
 * @typedef {Object} SortableProps
 *
 * @property {React.ReactNode | ((item: Object, index: number) => React.ReactNode)} children
 *   Three render patterns are supported — detected automatically from `children` type:
 *
 *   **Pattern 1 — render prop** (`children` is a function):
 *   Sortable maps over `items` and calls your function for each item.
 *   This is the simplest pattern — you only write the item template.
 *   ```jsx
 *   <Sortable items={faqs} keepSorted>
 *     {(faq, i) => <div key={faq.id} className="sortable-item">{faq.question}</div>}
 *   </Sortable>
 *   ```
 *
 *   **Pattern 2 — `Sortable.List` compound** (`children` contains `<Sortable.List>`):
 *   The `<Sortable.List>` wrapper controls the list tag and reads order from context.
 *   Use when you need a specific HTML tag (ul/ol) wrapping the list.
 *   ```jsx
 *   <Sortable items={faqs} keepSorted>
 *     <Sortable.List as="ul">
 *       {(faq, i) => <SortableItem key={faq.id} as="li">{faq.question}</SortableItem>}
 *     </Sortable.List>
 *   </Sortable>
 *   ```
 *
 *   **Pattern 3 — manual** (`children` is static JSX):
 *   You render and manage state entirely. Sortable only provides drag behavior.
 *   ```jsx
 *   <Sortable items={faqs} onSortEnd={({ sortedList }) => setFaqs(sortedList)}>
 *     {faqs.map((faq) => <li key={faq.id} className="sortable-item">{faq.question}</li>)}
 *   </Sortable>
 *   ```
 *
 * @property {Object[]} [items=[]]
 *   The data array to render. Each item should have a unique `id` field.
 *   Required for `sortedList`, `changedItems`, `movedItem`, and `applyToList` in `onSortEnd`.
 *   Works together with `keepSorted` to control who manages list order.
 *   @type {Object[]}
 *   @example
 *   items={faqs}
 *   items={tasks}
 *   items={products}
 *
 * @property {boolean} [keepSorted=false]
 *   Controls whether Sortable persists the sorted order internally.
 *
 *   `false` (default) — **controlled mode**. Sortable does NOT remember the new order
 *   after drag. You must call `setFaqs(sortedList)` inside `onSortEnd` to update the
 *   parent state — otherwise the list resets to the original order on next render.
 *
 *   `true` — **self-managed mode**. Sortable keeps the sorted order in its own internal
 *   state. You do NOT need to update state in `onSortEnd`. Use `onSortEnd` only to
 *   persist to a server or trigger side effects.
 *   @type {boolean}
 *   @example
 *   keepSorted={true}    // Sortable manages order — no setFaqs() needed
 *   keepSorted={false}   // you must call setFaqs(sortedList) in onSortEnd
 *
 * @property {string} [sortKey]
 *   The field name on each item that stores its sort position (e.g. `sortOrder`).
 *   When provided, `onSortEnd` automatically calculates a fractional `newSortValue`
 *   (midpoint between neighbors) and renumbers all `sortKey` values in `sortedList`.
 *   Omit if you don't track sort order per-item.
 *   @type {string}
 *   @example
 *   sortKey="sortOrder"
 *   sortKey="position"
 *   sortKey="rank"
 *
 * @property {number} [sortStep=1000]
 *   The gap between sequential sort values when renumbering.
 *   Higher values leave more room between items for future fractional insertions.
 *   Only used when `sortKey` is provided.
 *   @type {number}
 *   @example
 *   sortStep={1000}    // items get values 1000, 2000, 3000 …
 *   sortStep={100}     // items get values 100, 200, 300 …
 *
 * @property {"full"|"handle"} [dragTrigger="full"]
 *   Controls what triggers a drag.
 *
 *   `"full"` (default) — the entire `.sortable-item` element is the drag trigger.
 *   Clicking anywhere on the item starts the drag.
 *
 *   `"handle"` — only `.sortable-item-key` / `<SortableItemHandle>` triggers drag.
 *   The full item still moves — only the grab zone is restricted.
 *   Use this when items contain interactive elements (accordions, buttons, inputs)
 *   that should not accidentally start a drag.
 *   @type {"full"|"handle"}
 *   @example
 *   dragTrigger="full"      // entire item draggable (default)
 *   dragTrigger="handle"    // only ⠿ handle triggers drag
 *
 * @property {boolean} [disabled=false]
 *   Disables all drag interactions when `true`.
 *   Handle cursors switch to `not-allowed`. No events are attached.
 *   Useful for loading, filtered, or read-only states.
 *   @type {boolean}
 *   @example
 *   disabled={isLoading}
 *   disabled={isFiltered}
 *   disabled={!canEdit}
 *
 * @property {number} [swapThreshold=0.3]
 *   How far the pointer must travel into a target item (as a fraction of its height)
 *   before the list reorders. Clamped to 0–0.5.
 *   Lower = more sensitive (swaps sooner). Higher = more stable (less jitter).
 *   `0` — swap as soon as pointer enters the item.
 *   `0.5` — swap only at exact midpoint (most stable).
 *   @type {number}
 *   @example
 *   swapThreshold={0}     // instant — swap on enter
 *   swapThreshold={0.3}   // default — 30% into item
 *   swapThreshold={0.5}   // midpoint — most stable, least jitter
 *
 * @property {GhostConfig} [ghost]
 *   Visual configuration for the floating ghost clone that follows the pointer.
 *   All properties are optional — unset properties fall back to defaults.
 *   @type {GhostConfig}
 *   @example
 *   ghost={{ opacity: 0.9, rotate: 1.5, scale: 1.02 }}
 *   ghost={{ opacity: 0.85, rotate: 0, scale: 1, shadow: "none" }}
 *   ghost={{ opacity: 0.9, rotate: 2, scale: 1.03, shadow: "0 8px 24px rgba(127,119,221,0.25)", zIndex: 100000 }}
 *
 * @property {SlotConfig} [slot]
 *   Controls the dragged item's visual in the list during drag.
 *   Omitting `slot` (or `slot={{ show: false }}`) keeps the original item visible.
 *   Set `slot={{ show: true }}` for the classic "outline slot" look.
 *   @type {SlotConfig}
 *   @example
 *   slot={{ show: false }}    // original item visible (default)
 *   slot={{ show: true }}     // dashed outline with default style
 *   slot={{ show: true, borderStyle: "dashed", borderColor: "#7F77DD", borderRadius: "10px", background: "rgba(127,119,221,0.06)" }}
 *
 * @property {(result: SortResult) => void} [onSortEnd]
 *   Callback fired after a successful drop — only when the position actually changed.
 *   Receives a rich `SortResult` object with data arrays, indices, and DOM elements.
 *   @type {Function}
 *   @example
 *   // minimal — update state
 *   onSortEnd={({ sortedList }) => setFaqs(sortedList)}
 *
 *   // efficient DB update — only save changed items
 *   onSortEnd={({ changedItems }) => api.patch('/faqs/reorder', { items: changedItems })}
 *
 *   // with keepSorted — no state update needed, just persist
 *   onSortEnd={({ sortedList, from, to }) => {
 *     console.log(`Moved from ${from} → ${to}`);
 *     api.patch('/faqs/reorder', { items: sortedList });
 *   }}
 *
 *   // with sortKey — use fractional value for minimal DB writes
 *   onSortEnd={({ movedItem, newSortValue }) => {
 *     api.patch(`/faqs/${movedItem.id}`, { sortOrder: newSortValue });
 *   }}
 *
 * @property {string} [className]
 *   Additional class name(s) applied to the Sortable wrapper `<div>`.
 *   @type {string}
 *   @example
 *   className="faq-list"
 *   className="space-y-2"
 *
 * @property {React.CSSProperties} [style]
 *   Inline styles applied to the Sortable wrapper `<div>`.
 *   @type {React.CSSProperties}
 *   @example
 *   style={{ gap: "8px", display: "flex", flexDirection: "column" }}
 */

/**
 * @typedef {Object} SortableListProps
 * Props for `<Sortable.List>` — the compound list wrapper (Pattern 2).
 * Reads the live list order from context and maps over it automatically.
 *
 * @property {(item: Object, index: number) => React.ReactNode} children
 *   Render function called for each item. Must return a keyed React element.
 *   @type {Function}
 *   @example
 *   {(faq, i) => <SortableItem key={faq.id} as="li">{faq.question}</SortableItem>}
 *
 * @property {string} [as="div"]
 *   HTML tag for the list wrapper element.
 *   @type {string}
 *   Possible values: any valid HTML tag — "ul" | "ol" | "div" | "section"
 *   @example
 *   as="ul"
 *   as="ol"
 *
 * @property {string} [className]
 *   Class name applied to the list wrapper element.
 *   @type {string}
 *   @example
 *   className="space-y-2"
 *   className="gap-3 flex flex-col"
 *
 * @property {React.CSSProperties} [style]
 *   Inline styles on the list wrapper element.
 *   @type {React.CSSProperties}
 */

/**
 * @typedef {Object} SortableItemProps
 * Props for `<SortableItem>` — individual item wrapper.
 * Automatically injects the `sortable-item` class required by the drag engine.
 *
 * @property {React.ReactNode} children
 *   Item content. Can include `<SortableItemHandle>` for handle-mode drag.
 *   @type {React.ReactNode}
 *
 * @property {string} [as="div"]
 *   HTML tag to render as.
 *   @type {string}
 *   Possible values: any valid HTML tag — "li" | "div" | "article" | "section"
 *   @example
 *   as="li"
 *   as="article"
 *
 * @property {string} [className]
 *   Additional class names merged with `sortable-item`.
 *   @type {string}
 *   @example
 *   className="faq-card"
 *   className="rounded-lg border p-4"
 *
 * @property {React.CSSProperties} [style]
 *   Inline styles for the item element.
 *   @type {React.CSSProperties}
 */

/**
 * @typedef {Object} SortableItemHandleProps
 * Props for `<SortableItemHandle>` — the drag handle trigger.
 * Only functional when `dragTrigger="handle"` is set on `<Sortable>`.
 *
 * @property {React.ReactNode} children
 *   Handle content — typically a grip icon.
 *   @type {React.ReactNode}
 *   @example
 *   children={<GripVerticalIcon size={16} />}
 *   children="⠿"
 *
 * @property {string} [as="div"]
 *   HTML tag to render as.
 *   @type {string}
 *   Possible values: "div" | "span" | "button" | any valid HTML tag
 *   @example
 *   as="span"
 *   as="button"
 *
 * @property {string} [className]
 *   Additional class names merged with `sortable-item-key`.
 *   @type {string}
 *   @example
 *   className="grip-btn"
 *   className="text-gray-400 hover:text-gray-600"
 *
 * @property {string} [title="Drag to reorder"]
 *   Tooltip shown on hover. Passed as the HTML `title` attribute.
 *   @type {string}
 *   @example
 *   title="Drag to reorder"
 *   title="Reorder item"
 *
 * @property {React.CSSProperties} [style]
 *   Inline styles for the handle element.
 *   @type {React.CSSProperties}
 */

// ─── SortableItemHandle ───────────────────────────────────────────────────────

/**
 * Drag handle element for `<SortableItem>` or `.sortable-item`.
 *
 * Only functional when `dragTrigger="handle"` is set on the parent `<Sortable>`.
 * The entire `.sortable-item` still moves — only the grab trigger is restricted to this element.
 *
 * Built-in `onClick` `stopPropagation` keeps accordion / button clicks safe when
 * the handle is placed alongside interactive content.
 *
 * @param {SortableItemHandleProps} props
 * @returns {JSX.Element}
 *
 * @example
 * // Basic usage inside SortableItem
 * <SortableItem as="li">
 *   <SortableItemHandle as="span" title="Drag to reorder">
 *     <GripVerticalIcon size={16} />
 *   </SortableItemHandle>
 *   Task title
 * </SortableItem>
 *
 * @example
 * // All props
 * <SortableItemHandle
 *   as="button"
 *   className="grip-btn text-gray-400"
 *   title="Reorder this item"
 *   style={{ padding: "4px 6px" }}
 * >
 *   ⠿
 * </SortableItemHandle>
 */
export const SortableItemHandle = ({
    children,
    as: Tag = "div",
    className = "",
    title = "Drag to reorder",
    style,
}) => (
    <Tag
        className={[HANDLE_CLASS, className].filter(Boolean).join(" ")}
        title={title}
        style={{
            cursor: "grab",
            userSelect: "none",
            touchAction: "none",
            display: "inline-flex",
            alignItems: "center",
            flexShrink: 0,
            ...style,
        }}
        onClick={(e) => e.stopPropagation()}
    >
        {children}
    </Tag>
);

// ─── SortableItem ─────────────────────────────────────────────────────────────

/**
 * Wrapper for each sortable item. Automatically injects the `sortable-item` class
 * required by the drag engine. Works identically to adding `className="sortable-item"`
 * manually — both patterns can be mixed freely.
 *
 * @param {SortableItemProps} props
 * @returns {JSX.Element}
 *
 * @example
 * // Basic usage
 * <SortableItem as="li">
 *   Task title
 * </SortableItem>
 *
 * @example
 * // All props — with handle inside
 * <SortableItem
 *   as="li"
 *   className="faq-card rounded-lg border p-4"
 *   style={{ marginBottom: "8px" }}
 * >
 *   <SortableItemHandle as="span" title="Drag to reorder">⠿</SortableItemHandle>
 *   Task content
 * </SortableItem>
 */
export const SortableItem = ({
    children,
    as: Tag = "div",
    className = "",
    style,
}) => (
    <Tag
        className={[ITEM_CLASS, className].filter(Boolean).join(" ")}
        style={style}
    >
        {children}
    </Tag>
);

// ─── Sortable ─────────────────────────────────────────────────────────────────

/**
 * Zero-dependency, SSR-safe drag-and-drop list reordering for React.
 * Mouse + touch supported. Three render patterns. Fully prop-customizable.
 *
 * @param {SortableProps} props
 * @returns {JSX.Element}
 *
 * @example
 * // ── Pattern 1: render prop — simplest, recommended for most cases ─────────
 * <Sortable
 *   items={faqs}
 *   keepSorted
 *   sortKey="sortOrder"
 *   sortStep={1000}
 *   dragTrigger="handle"
 *   disabled={isFiltered}
 *   ghost={{ opacity: 0.9, rotate: 1.5, scale: 1.02, shadow: "0 8px 24px rgba(0,0,0,0.13)", zIndex: 99999 }}
 *   slot={{ show: true, borderStyle: "dashed", borderWidth: "1.5px", borderColor: "#7F77DD", borderRadius: "10px", background: "rgba(127,119,221,0.04)" }}
 *   onSortEnd={({ from, to, sortedList, changedItems, movedItem, newSortValue, applyToList }) => {
 *     api.patch(`/faqs/${movedItem.id}`, { sortOrder: newSortValue });
 *   }}
 *   className="faq-sortable"
 *   style={{ display: "flex", flexDirection: "column", gap: "8px" }}
 * >
 *   {(faq, i) => (
 *     <div key={faq.id} className="sortable-item faq-card">
 *       <span className="sortable-item-key">⠿</span>
 *       {faq.question}
 *     </div>
 *   )}
 * </Sortable>
 *
 * @example
 * // ── Pattern 2: Sortable.List compound — explicit list wrapper tag ──────────
 * <Sortable
 *   items={tasks}
 *   keepSorted
 *   dragTrigger="handle"
 *   onSortEnd={({ sortedList }) => api.post('/tasks/reorder', sortedList)}
 * >
 *   <Sortable.List as="ul" className="task-list" style={{ listStyle: "none", padding: 0 }}>
 *     {(task, i) => (
 *       <SortableItem key={task.id} as="li" className="task-card">
 *         <SortableItemHandle as="span" title="Drag to reorder">⠿</SortableItemHandle>
 *         {task.title}
 *       </SortableItem>
 *     )}
 *   </Sortable.List>
 * </Sortable>
 *
 * @example
 * // ── Pattern 3: manual — you control render + state ────────────────────────
 * <Sortable
 *   items={faqs}
 *   onSortEnd={({ sortedList }) => setFaqs(sortedList)}
 * >
 *   {faqs.map((faq) => (
 *     <li key={faq.id} className="sortable-item">{faq.question}</li>
 *   ))}
 * </Sortable>
 */
const Sortable = ({
    children,
    items = [],
    keepSorted = false,
    sortKey,
    sortStep = 1000,
    dragTrigger = "full",
    disabled = false,
    swapThreshold = 0.3,
    ghost = {},
    slot = {},
    onSortEnd,
    className,
    style,
}) => {
    const containerRef = useRef(null);
    const handleSelector = dragTrigger === "handle" ? `.${HANDLE_CLASS}` : null;

    // ─── List state ─────────────────────────────────────────────────────────────

    const [list, setList] = useState(() => [...items]);

    // Full reset when item ids change (add/remove/external reorder)
    const itemsIdKey = useMemo(() => items.map((it) => it?.id).join(","), [items]);
    useEffect(() => {
        setList([...items]);
        dragState.current.originalList = [...items];
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsIdKey]);

    // Field-only sync when data changes (toggle, edit) — preserves drag order
    const itemsDataKey = useMemo(() => JSON.stringify(items), [items]);
    useEffect(() => {
        if (dragState.current.active) return;
        setList((prev) => {
            const byId = new Map(items.map((it) => [it?.id, it]));
            return prev.map((it) => byId.get(it?.id) ?? it);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsDataKey]);

    // ─── All mutable drag state in one ref — no stale closures ─────────────────

    const dragState = useRef({
        active: false,
        ghost: null,
        slotEl: null,
        slotCfg: {},
        offsetX: 0,
        offsetY: 0,
        fromIndex: -1,
        currentIndex: -1,
        originalList: [...items],
        touchId: null,
        keepSorted: keepSorted,
        swapThreshold: swapThreshold,
    });

    dragState.current.keepSorted = keepSorted;
    dragState.current.swapThreshold = Math.min(0.5, Math.max(0, swapThreshold));

    // ─── Stamp indices after every render ───────────────────────────────────────
    // useLayoutEffect runs synchronously after DOM mutations but before paint —
    // indices are always accurate by the time the browser draws, eliminating flicker.
    useLayoutEffect(() => {
        const container = containerRef.current;
        if (container) stampIndices(container);
    });

    // ─── Drag handlers ───────────────────────────────────────────────────────────

    const startDrag = useCallback((itemEl, index, clientX, clientY) => {
        const ds = dragState.current;
        ds.active = true;
        ds.fromIndex = index;
        ds.currentIndex = index;
        ds.originalList = [...list];
        ds.touchId = null;

        // slot.show=true → hide original item, show dashed outline in its place
        // slot.show=false (default) → original item stays fully visible
        if (slot?.show) {
            applySlotStyle(itemEl, { ...DEFAULTS.slot, ...slot });
            ds.slotEl = itemEl;
            ds.slotCfg = { ...DEFAULTS.slot, ...slot };
        } else {
            ds.slotEl = null;
            ds.slotCfg = {};
        }

        const { clone, offsetX, offsetY } = spawnGhost(
            itemEl, clientX, clientY,
            { ...DEFAULTS.ghost, ...ghost }
        );
        ds.ghost = clone;
        ds.offsetX = offsetX;
        ds.offsetY = offsetY;
    }, [list, slot, ghost]);

    const moveDrag = useCallback((clientX, clientY) => {
        const ds = dragState.current;
        if (!ds.active) return;

        moveGhost(ds.ghost, clientX, clientY, ds.offsetX, ds.offsetY);

        ds.ghost.style.display = "none";
        const elBelow = document.elementFromPoint(clientX, clientY);
        ds.ghost.style.display = "";

        if (!elBelow) return;

        const targetItem = closestItem(elBelow, containerRef.current);
        if (!targetItem) return;

        const targetIndex = parseInt(targetItem.dataset.sortableIndex ?? "-1", 10);
        if (isNaN(targetIndex) || targetIndex < 0) return;
        if (targetIndex === ds.currentIndex) return;

        // Hysteresis guard — only swap when pointer has crossed past 30% into the
        // target item, not just entered its bounding box. This eliminates the rapid
        // back-and-forth flicker that occurs near item boundaries.
        const targetRect = targetItem.getBoundingClientRect();
        const threshold = targetRect.height * ds.swapThreshold;
        const isMovingDown = targetIndex > ds.currentIndex;
        const relativeY = clientY - targetRect.top;

        if (isMovingDown && relativeY < threshold) return;
        if (!isMovingDown && relativeY > targetRect.height - threshold) return;

        const from = ds.currentIndex;
        ds.currentIndex = targetIndex;

        // Clear slot style from old element before reorder
        if (ds.slotEl) clearSlotStyle(ds.slotEl);

        // startTransition marks this as a non-urgent update — React will not block
        // the main thread for ghost movement while the list reorders.
        startTransition(() => {
            setList((prev) => {
                const next = [...prev];
                const [moved] = next.splice(from, 1);
                next.splice(targetIndex, 0, moved);
                return next;
            });
        });

        // After reorder, the dragged item is now at targetIndex in the DOM —
        // find it and re-apply slot style if slot mode is active
        if (ds.slotEl !== null) {
            requestAnimationFrame(() => {
                const container = containerRef.current;
                if (!container) return;
                const items = getSortableItems(container);
                const newSlotEl = items[targetIndex];
                if (newSlotEl) {
                    applySlotStyle(newSlotEl, { ...DEFAULTS.slot, ...ds.slotCfg });
                    ds.slotEl = newSlotEl;
                }
            });
        }
    }, []);

    const endDrag = useCallback(() => {
        const ds = dragState.current;
        const container = containerRef.current;
        if (!ds.active) return;

        const from = ds.fromIndex;
        const to = ds.currentIndex;

        removeGhost(ds.ghost);

        ds.active = false;
        ds.ghost = null;
        ds.slotEl = null;
        ds.slotCfg = {};
        ds.offsetX = 0;
        ds.offsetY = 0;
        ds.fromIndex = -1;
        ds.currentIndex = -1;
        ds.touchId = null;

        if (from !== to) {
            setList((currentList) => {
                const originalList = ds.originalList;
                const originalById = new Map(originalList.map((it, i) => [it?.id, i]));
                const sortedIndices = currentList.map((it) => originalById.get(it?.id) ?? -1);

                const allDOMItems = container ? getSortableItems(container) : [];
                const originalDOMItems = [...allDOMItems].sort(
                    (a, b) => parseInt(a.dataset.sortableIndex, 10) - parseInt(b.dataset.sortableIndex, 10)
                );

                let sortedList = [...currentList];
                let movedItem = currentList[to];
                let previousSortValue = null;
                let newSortValue = null;
                let changedItems;

                if (sortKey) {
                    previousSortValue = originalList.find((it) => it?.id === movedItem?.id)?.[sortKey] ?? null;
                    newSortValue = calcNewSortValue(currentList, to, sortKey, sortStep);
                    movedItem = { ...movedItem, [sortKey]: newSortValue };
                    sortedList = renumberSortKeys(currentList, sortKey, sortStep);
                    changedItems = sortedList.filter((item) => {
                        const orig = originalList.find((o) => o?.id === item?.id);
                        return !orig || orig[sortKey] !== item[sortKey];
                    });
                } else {
                    changedItems = currentList.filter((item, idx) => originalList[idx] !== item);
                }

                const movedId = movedItem?.id;
                const applyToList = (existingList) => {
                    if (!sortKey || movedId == null) return sortedList;
                    return existingList.map((it) =>
                        it?.id === movedId ? { ...it, [sortKey]: newSortValue } : it
                    );
                };

                if (onSortEnd) {
                    onSortEnd({
                        from,
                        to,
                        originalList,
                        sortedList,
                        movedItem,
                        previousSortValue,
                        newSortValue,
                        changedItems,
                        applyToList,
                        sortedIndices,
                        originalDOMItems,
                        sortedDOMItems: [...allDOMItems],
                    });
                }

                // keepSorted=true  → persist reordered list in internal state
                // keepSorted=false → return currentList; parent must update items prop
                return ds.keepSorted ? sortedList : currentList;
            });
        }
    }, [onSortEnd, sortKey, sortStep]);

    // ─── Event wiring ────────────────────────────────────────────────────────────

    useEffect(() => {
        if (!isBrowser()) return;
        const container = containerRef.current;
        if (!container) return;

        if (handleSelector) {
            container.querySelectorAll(handleSelector).forEach((el) => {
                el.style.cursor = disabled ? "not-allowed" : "grab";
            });
        }

        if (disabled) return;

        const onMouseDown = (e) => {
            if (handleSelector && !e.target.closest(handleSelector)) return;
            const itemEl = closestItem(e.target, container);
            if (!itemEl) return;
            const index = parseInt(itemEl.dataset.sortableIndex ?? "-1", 10);
            if (isNaN(index) || index < 0) return;
            e.preventDefault();
            startDrag(itemEl, index, e.clientX, e.clientY);
        };

        const onMouseMove = (e) => {
            if (!dragState.current.active) return;
            moveDrag(e.clientX, e.clientY);
        };

        const onMouseUp = () => {
            if (!dragState.current.active) return;
            endDrag();
        };

        const onTouchStart = (e) => {
            if (dragState.current.touchId !== null) return;
            const touch = e.touches[0];
            const target = document.elementFromPoint(touch.clientX, touch.clientY);
            if (!target) return;
            if (handleSelector && !target.closest(handleSelector)) return;
            const itemEl = closestItem(target, container);
            if (!itemEl) return;
            const index = parseInt(itemEl.dataset.sortableIndex ?? "-1", 10);
            if (isNaN(index) || index < 0) return;
            dragState.current.touchId = touch.identifier;
            startDrag(itemEl, index, touch.clientX, touch.clientY);
        };

        const onTouchMove = (e) => {
            if (!dragState.current.active) return;
            e.preventDefault();
            const touch = e.touches[0];
            moveDrag(touch.clientX, touch.clientY);
        };

        const onTouchEnd = () => {
            if (!dragState.current.active) return;
            endDrag();
        };

        container.addEventListener("mousedown", onMouseDown);
        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
        container.addEventListener("touchstart", onTouchStart, { passive: false });
        container.addEventListener("touchmove", onTouchMove, { passive: false });
        container.addEventListener("touchend", onTouchEnd);

        return () => {
            container.removeEventListener("mousedown", onMouseDown);
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
            container.removeEventListener("touchstart", onTouchStart);
            container.removeEventListener("touchmove", onTouchMove);
            container.removeEventListener("touchend", onTouchEnd);
        };
    }, [disabled, handleSelector, startDrag, moveDrag, endDrag]);

    // ─── Render ──────────────────────────────────────────────────────────────────

    // Detect render pattern from children type
    const isRenderProp = typeof children === "function";
    const isCompound = !isRenderProp && hasCompoundList(children);
    const isManual = !isRenderProp && !isCompound;

    const ctx = useMemo(() => ({ list }), [list]);

    return (
        <SortableContext.Provider value={ctx}>
            <div
                ref={containerRef}
                className={className}
                style={{
                    cursor: disabled || handleSelector ? undefined : "grab",
                    ...style,
                }}
            >
                {isRenderProp
                    ? list.map((item, i) => children(item, i))
                    : children
                }
            </div>
        </SortableContext.Provider>
    );
};

// ─── Sortable.List ────────────────────────────────────────────────────────────

/**
 * Compound list wrapper for `<Sortable>` — Pattern 2.
 *
 * Reads the current (live-reordered) list from Sortable's context and maps over it.
 * Must be a direct child of `<Sortable>`. Use when you need explicit control over
 * the list wrapper HTML tag (e.g. `<ul>` or `<ol>`).
 *
 * @param {SortableListProps} props
 * @returns {JSX.Element}
 *
 * @example
 * // Basic usage
 * <Sortable items={faqs} keepSorted>
 *   <Sortable.List as="ul">
 *     {(faq, i) => (
 *       <SortableItem key={faq.id} as="li">{faq.question}</SortableItem>
 *     )}
 *   </Sortable.List>
 * </Sortable>
 *
 * @example
 * // All props
 * <Sortable items={faqs} keepSorted dragTrigger="handle">
 *   <Sortable.List
 *     as="ul"
 *     className="faq-list space-y-2"
 *     style={{ listStyle: "none", padding: 0 }}
 *   >
 *     {(faq, i) => (
 *       <SortableItem key={faq.id} as="li" className="faq-card">
 *         <SortableItemHandle title="Drag to reorder">⠿</SortableItemHandle>
 *         {faq.question}
 *       </SortableItem>
 *     )}
 *   </Sortable.List>
 * </Sortable>
 */
Sortable.List = function SortableList({
    children,
    as: Tag = "div",
    className,
    style,
}) {
    const { list } = useSortableContext("Sortable.List");
    return (
        <Tag className={className} style={style}>
            {list.map((item, i) => children(item, i))}
        </Tag>
    );
};

Sortable.List.displayName = "Sortable.List";

// ─── Helper — detect Sortable.List in children ────────────────────────────────

/**
 * Returns true if any child in the tree is a `Sortable.List`.
 * @param {React.ReactNode} children
 * @returns {boolean}
 */
function hasCompoundList(children) {
    if (!children) return false;
    const arr = Array.isArray(children) ? children : [children];
    return arr.some(
        (child) => child?.type?.displayName === "Sortable.List"
    );
}

export default Sortable;