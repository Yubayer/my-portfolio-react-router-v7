import React, {
    useState,
    useCallback,
    useRef,
    useEffect,
    useMemo,
    useContext,
    createContext,
} from "react";

/* ═══════════════════════════════════════════════════════════════════════════
 * useDraggable — production-grade drag-to-reorder hook
 *
 * দুইটা API expose করে:
 *
 *  1. PROVIDER + COMPONENTS API (recommended, less boilerplate)
 *     <DraggableProvider id items onSortEnd>
 *       <DraggableList>
 *         {(item, i) => (
 *           <DraggableItem key index id>
 *             <DragHandle><Icon /></DragHandle>
 *             <YourContent />
 *           </DraggableItem>
 *         )}
 *       </DraggableList>
 *     </DraggableProvider>
 *
 *  2. RAW HOOK API (escape hatch, full control)
 *     const { parentProps, itemProps, handleProps } = useDraggable(id, items, opts);
 *     ...manual spread...
 *
 * দুই API একই internal state ব্যবহার করে — যেকোনোটায় mix করা যায়।
 * ═══════════════════════════════════════════════════════════════════════════ */


/* ───────────────────────────────────────────────────────────────────────────
   TYPE DEFINITIONS (JSDoc)
   ─────────────────────────────────────────────────────────────────────────── */

/**
 * @typedef {Object} SortEndPayload
 * @property {Array<Object>} originalList   - drag শুরুর আগের লিস্ট
 * @property {Array<Object>} sortedList     - নতুন order এ লিস্ট (sortKey ব্যবহার হলে renumbered)
 * @property {Object} movedItem             - যেই আইটেম drag হয়েছে (sortKey এর নতুন value সহ)
 * @property {number} from                  - শুরুর index
 * @property {number} to                    - শেষের index
 * @property {number|null} previousSortValue - movedItem এর আগের sortKey value
 * @property {number|null} newSortValue     - movedItem এর জন্য নতুন calculated value
 * @property {Object[]} changedItems        - যাদের পজিশন আসলে পরিবর্তন হয়েছে শুধু তাদের লিস্ট
 * @property {(list: Object[]) => Object[]} applyToList - immutable merge helper
 */

/**
 * @typedef {Object} UseDraggableOptions
 * @property {string} [sortKey]            - কোন property দিয়ে sort হবে (e.g., "sortOrder")
 * @property {(payload: SortEndPayload) => void | Promise<void>} [onSortEnd]
 * @property {boolean} [disabled=false]    - true হলে drag সম্পূর্ণ disable
 * @property {number} [sortStep=1000]      - sortKey gap (fractional indexing এর জন্য)
 */


/* ───────────────────────────────────────────────────────────────────────────
   CORE HOOK — পুরো drag logic, internally use হয় দুই API তেই
   ─────────────────────────────────────────────────────────────────────────── */

/**
 * Raw hook API — manual spread এর জন্য escape hatch।
 * নতুন কোডে DraggableProvider + components ব্যবহার করো — এটা শুধু complex
 * nesting বা custom rendering এর জন্য।
 *
 * @param {string} containerId
 * @param {Object[]} initialItems
 * @param {UseDraggableOptions} [options={}]
 */
export function useDraggable(containerId, initialItems, options = {}) {
    const { sortKey, onSortEnd, disabled = false, sortStep = 1000 } = options;

    /* sortKey দিলে input list আগে ascending sort করে নেওয়া */
    const normalizedInitial = useMemo(() => {
        if (!sortKey) return initialItems;
        return [...initialItems].sort((a, b) => {
            const va = a?.[sortKey];
            const vb = b?.[sortKey];
            if (va == null && vb == null) return 0;
            if (va == null) return 1;
            if (vb == null) return -1;
            return va - vb;
        });
    }, [initialItems, sortKey]);

    const [items, setItems] = useState(normalizedInitial);
    const [draggingIndex, setDraggingIndex] = useState(null);
    const [hoveredIndex, setHoveredIndex] = useState(null);

    const startIndexRef = useRef(null);
    const originalListRef = useRef(normalizedInitial);
    const containerRef = useRef(null);

    /* dynamic data sync */
    useEffect(() => {
        setItems(normalizedInitial);
        originalListRef.current = normalizedInitial;
    }, [normalizedInitial]);

    /* ──────────── handlers ──────────── */
    const handleDragStart = useCallback((e, index) => {
        if (disabled) return;
        setDraggingIndex(index);
        startIndexRef.current = index;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", index.toString());
    }, [disabled]);

    const handleDragOver = useCallback((e, targetIndex) => {
        if (disabled || draggingIndex === null) return;
        e.preventDefault();

        const targetEl = e.target.closest(`[data-sort-container="${containerId}"]`);
        if (!targetEl) return;

        setHoveredIndex(targetIndex);
        if (draggingIndex === targetIndex) return;

        setItems((prev) => {
            const next = [...prev];
            const [dragged] = next.splice(draggingIndex, 1);
            next.splice(targetIndex, 0, dragged);
            return next;
        });
        setDraggingIndex(targetIndex);
    }, [disabled, draggingIndex, containerId]);

    const handleDragEnd = useCallback(() => {
        const from = startIndexRef.current;
        const to = draggingIndex;
        const orderChanged = onSortEnd && from !== null && to !== null && from !== to;

        if (orderChanged) {
            const originalList = originalListRef.current;
            const movedItemOriginal = items[to];

            let newSortValue = null;
            let previousSortValue = null;
            let sortedListWithKeys = items;
            let movedItemWithKey = movedItemOriginal;
            let changedItems;

            if (sortKey) {
                previousSortValue = movedItemOriginal?.[sortKey] ?? null;
                const aboveVal = to > 0 ? items[to - 1]?.[sortKey] : null;
                const belowVal = to < items.length - 1 ? items[to + 1]?.[sortKey] : null;

                if (aboveVal != null && belowVal != null) newSortValue = (aboveVal + belowVal) / 2;
                else if (aboveVal != null) newSortValue = aboveVal + sortStep;
                else if (belowVal != null) newSortValue = belowVal - sortStep;
                else newSortValue = sortStep;

                movedItemWithKey = { ...movedItemOriginal, [sortKey]: newSortValue };
                sortedListWithKeys = items.map((item, idx) => ({
                    ...item,
                    [sortKey]: (idx + 1) * sortStep,
                }));
                changedItems = sortedListWithKeys.filter((item) => {
                    const original = originalList.find((o) => o?.id === item?.id);
                    if (!original) return true;
                    return original[sortKey] !== item[sortKey];
                });
            } else {
                changedItems = items.filter((item, idx) => originalList[idx] !== item);
            }

            const applyToList = (list) => {
                if (!sortKey) return sortedListWithKeys;
                const movedId = movedItemOriginal?.id;
                if (movedId == null) return sortedListWithKeys;
                return list.map((it) =>
                    it?.id === movedId ? { ...it, [sortKey]: newSortValue } : it
                );
            };

            onSortEnd({
                originalList,
                sortedList: sortedListWithKeys,
                movedItem: movedItemWithKey,
                from,
                to,
                previousSortValue,
                newSortValue,
                changedItems,
                applyToList,
            });
        }

        originalListRef.current = items;
        setDraggingIndex(null);
        setHoveredIndex(null);
        startIndexRef.current = null;
    }, [items, draggingIndex, onSortEnd, sortKey, sortStep]);

    const handleDragLeave = useCallback((e) => {
        if (containerRef.current && !containerRef.current.contains(e.relatedTarget)) {
            setHoveredIndex(null);
        }
    }, []);

    /* ──────────── prop builders (raw API) ──────────── */
    const parentProps = useCallback(() => ({
        ref: containerRef,
        id: `draggable-parent-${containerId}`,
        className: `draggable-parent-wrapper container-${containerId}`,
        onDragOver: (e) => e.preventDefault(),
        onDragLeave: handleDragLeave,
        onDrop: handleDragEnd,
    }), [containerId, handleDragLeave, handleDragEnd]);

    const itemProps = useCallback((index, itemId, config = {}) => {
        const isDragging = draggingIndex === index;
        const isHovered = hoveredIndex === index && !isDragging;
        const baseClass = `draggable-item item-${itemId} ${isDragging ? "dragging" : ""} ${isHovered ? "hovered" : ""}`;
        const useHandle = config.useHandle === true;

        return {
            draggable: !disabled && !useHandle,
            id: `draggable-item-${containerId}-${itemId}`,
            className: config.customClass ? `${config.customClass} ${baseClass}` : baseClass,
            "data-sort-index": index,
            "data-sort-container": containerId,
            onDragStart: useHandle ? undefined : (e) => handleDragStart(e, index),
            onDragOver: (e) => handleDragOver(e, index),
            onDragEnd: handleDragEnd,
            style: {
                cursor: disabled ? "default" : useHandle ? "default" : isDragging ? "grabbing" : "grab",
                transition: "all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)",
                opacity: isDragging ? 0.4 : 1,
                transform: isHovered ? "scale(1.02)" : "scale(1)",
                ...config.style,
            },
        };
    }, [disabled, draggingIndex, hoveredIndex, containerId, handleDragStart, handleDragOver, handleDragEnd]);

    const handleProps = useCallback((index) => ({
        draggable: !disabled,
        onDragStart: (e) => handleDragStart(e, index),
        "data-sort-handle": "true",
        style: {
            cursor: disabled ? "default" : draggingIndex === index ? "grabbing" : "grab",
            touchAction: "none",
        },
    }), [disabled, draggingIndex, handleDragStart]);

    /* internal state — context API তে শেয়ার হবে */
    const _internal = useMemo(() => ({
        containerId,
        items,
        draggingIndex,
        hoveredIndex,
        disabled,
        handleDragStart,
        handleDragOver,
        handleDragEnd,
        handleDragLeave,
        containerRef,
    }), [containerId, items, draggingIndex, hoveredIndex, disabled, handleDragStart, handleDragOver, handleDragEnd, handleDragLeave]);

    return { items, parentProps, itemProps, handleProps, setItems, _internal };
}


/* ───────────────────────────────────────────────────────────────────────────
   CONTEXT API — provider + components
   ─────────────────────────────────────────────────────────────────────────── */

const DraggableContext = createContext(null);

/**
 * useDraggableContext — DraggableItem এর ভিতরে internal state access করার জন্য।
 * Component API এর সব child component এটা ব্যবহার করে।
 */
function useDraggableContext() {
    const ctx = useContext(DraggableContext);
    if (!ctx) {
        throw new Error(
            "DraggableItem/DraggableList/DragHandle must be used inside <DraggableProvider>"
        );
    }
    return ctx;
}


/**
 * @typedef {Object} DraggableProviderProps
 * @property {string} id                   - unique container id (multiple lists এর জন্য)
 * @property {Object[]} items              - drag করার লিস্ট
 * @property {string} [sortKey]            - কোন property দিয়ে sort হবে
 * @property {(payload: SortEndPayload) => void} [onSortEnd]
 * @property {boolean} [disabled=false]
 * @property {number} [sortStep=1000]
 * @property {React.ReactNode} children
 */

/**
 * DraggableProvider — drag context provide করে children এ।
 *
 * @example
 * <DraggableProvider id="faqs" items={faqs} sortKey="sortOrder" onSortEnd={fn}>
 *   <DraggableList>
 *     {(item, i) => <DraggableItem index={i} id={item.id}>...</DraggableItem>}
 *   </DraggableList>
 * </DraggableProvider>
 */
export function DraggableProvider({ id, items, sortKey, onSortEnd, disabled, sortStep, children }) {
    const draggable = useDraggable(id, items, { sortKey, onSortEnd, disabled, sortStep });

    /* Items expose করি যাতে DraggableList consumer এ pass করতে পারে */
    const contextValue = useMemo(() => ({
        ...draggable._internal,
        items: draggable.items,
        itemProps: draggable.itemProps,
        handleProps: draggable.handleProps,
        parentProps: draggable.parentProps,
        setItems: draggable.setItems,
    }), [draggable.items, draggable._internal, draggable.itemProps, draggable.handleProps, draggable.parentProps, draggable.setItems]);

    return (
        <DraggableContext.Provider value={contextValue}>
            {children}
        </DraggableContext.Provider>
    );
}


/**
 * @typedef {Object} DraggableListProps
 * @property {(item: Object, index: number) => React.ReactNode} children
 *   Render function — প্রতিটি item কে কীভাবে render করবে
 * @property {keyof JSX.IntrinsicElements} [as="div"] - wrapper tag (default div)
 * @property {string} [className]
 * @property {React.CSSProperties} [style]
 */

/**
 * DraggableList — items এর uপর iterate করে render করে।
 * Wrapper element auto-spreads parentProps (drag events attach হয়)।
 *
 * @example
 * <DraggableList as="ul" className="space-y-2">
 *   {(faq, i) => (
 *     <DraggableItem key={faq.id} index={i} id={faq.id}>
 *       <FaqContent faq={faq} />
 *     </DraggableItem>
 *   )}
 * </DraggableList>
 */
export function DraggableList({ children, as: Tag = "div", className, style }) {
    const ctx = useDraggableContext();
    const baseProps = ctx.parentProps();

    return (
        <Tag
            {...baseProps}
            className={[baseProps.className, className].filter(Boolean).join(" ")}
            style={style}
        >
            {ctx.items.map((item, index) => children(item, index))}
        </Tag>
    );
}


/**
 * @typedef {Object} DraggableItemProps
 * @property {number} index                - এই item এর index
 * @property {string|number} id            - unique id
 * @property {React.ReactNode} children
 * @property {keyof JSX.IntrinsicElements} [as="div"] - wrapper tag
 * @property {string} [className]
 * @property {React.CSSProperties} [style]
 */

/**
 * DraggableItem — একটা item কে drag-aware wrapper এ wrap করে।
 *
 * - যদি child এর ভিতরে <DragHandle> থাকে → item নিজে draggable হবে না, শুধু handle
 * - <DragHandle> না থাকলে → পুরো item draggable
 *
 * Detection automatic — কোনো extra prop দিতে হয় না।
 *
 * @example
 * // With handle (recommended for items with clickable children)
 * <DraggableItem index={i} id={faq.id}>
 *   <DragHandle><Move /></DragHandle>
 *   <AccordionItem ... />
 * </DraggableItem>
 *
 * @example
 * // Without handle (entire item draggable)
 * <DraggableItem index={i} id={faq.id}>
 *   <SimpleCard ... />
 * </DraggableItem>
 */
export function DraggableItem({ index, id, children, as: Tag = "div", className, style }) {
    const ctx = useDraggableContext();

    /* children এর মধ্যে <DragHandle> আছে কিনা detect করি (recursive) */
    const hasHandle = useMemo(() => containsDragHandle(children), [children]);

    const props = ctx.itemProps(index, id, { useHandle: hasHandle, style });

    return (
        <Tag
            {...props}
            className={[props.className, className].filter(Boolean).join(" ")}
        >
            {children}
        </Tag>
    );
}


/**
 * @typedef {Object} DragHandleProps
 * @property {React.ReactNode} children    - handle এর icon/visual
 * @property {keyof JSX.IntrinsicElements} [as="span"]
 * @property {string} [className]
 * @property {React.CSSProperties} [style]
 * @property {string} [title="Drag to reorder"]
 */

/**
 * DragHandle — একটা specific element কে drag handle বানায়।
 *
 * - parent DraggableItem এর index automatic detect করে (context থেকে)
 * - onClick stopPropagation built-in — accordion/button click এ interfere করে না
 * - cursor: grab/grabbing automatic
 *
 * @example
 * <DragHandle><Move /></DragHandle>
 */
export function DragHandle({ children, as: Tag = "span", className, style, title = "Drag to reorder" }) {
    const ctx = useDraggableContext();

    /* এই handle কোন item এর জন্য সেটা DOM ancestry থেকে বের করা লাগবে।
     * সবচেয়ে safe way — closest data-sort-index attribute read করা runtime এ। */
    const handleRef = useRef(null);

    const onDragStart = useCallback((e) => {
        const itemEl = handleRef.current?.closest("[data-sort-index]");
        if (!itemEl) return;
        const index = parseInt(itemEl.getAttribute("data-sort-index"), 10);
        if (isNaN(index)) return;
        ctx.handleDragStart(e, index);
    }, [ctx]);

    if (ctx.disabled) {
        /* disabled হলে non-interactive — শুধু visual */
        return <Tag className={className} style={style}>{children}</Tag>;
    }

    return (
        <Tag
            ref={handleRef}
            draggable
            onDragStart={onDragStart}
            onClick={(e) => e.stopPropagation()}
            data-sort-handle="true"
            title={title}
            className={className}
            style={{
                cursor: "grab",
                touchAction: "none",
                display: "inline-flex",
                alignItems: "center",
                ...style,
            }}
        >
            {children}
        </Tag>
    );
}


/* ───────────────────────────────────────────────────────────────────────────
   INTERNAL — helper to detect DragHandle in children tree
   ─────────────────────────────────────────────────────────────────────────── */

function containsDragHandle(children) {
    let found = false;
    React.Children.forEach(children, (child) => {
        if (found) return;
        if (!React.isValidElement(child)) return;
        if (child.type === DragHandle) {
            found = true;
            return;
        }
        if (child.props?.children) {
            if (containsDragHandle(child.props.children)) {
                found = true;
            }
        }
    });
    return found;
}