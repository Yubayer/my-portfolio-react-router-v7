/**
 * @fileoverview Draggable — Self-contained drag-to-reorder compound component
 *
 * কোনো external hook বা dependency নেই।
 * সব drag logic এই একটা ফাইলে।
 *
 * ── Usage ──
 *
 *  <Draggable id items onSortEnd sortKey dragTrigger="handle | item">
 *    <Draggable.List as className style>
 *      {(item, i) => (
 *        <Draggable.Item key index id as className style>
 *          <Draggable.Handle as className style title>   ← dragTrigger="handle" হলে দাও
 *            <GripIcon />
 *          </Draggable.Handle>
 *          <YourContent />
 *        </Draggable.Item>
 *      )}
 *    </Draggable.List>
 *  </Draggable>
 *
 * @module Draggable
 */

import React, {
    useState,
    useCallback,
    useRef,
    useEffect,
    useMemo,
    useContext,
    createContext,
} from "react";


/* ─────────────────────────────────────────────────────────────────
   TYPEDEFS
   ───────────────────────────────────────────────────────────────── */

/**
 * @typedef {"item" | "handle"} DragTrigger
 *
 * - "item"   → পুরো item drag করলে move হবে (default)
 * - "handle" → শুধু Draggable.Handle ধরে drag করলে move হবে
 *              Handle ছাড়া accordion/button click safe থাকে
 */

/**
 * @typedef {Object} SortEndPayload
 * @property {Object[]} originalList          - drag শুরুর আগের list
 * @property {Object[]} sortedList            - নতুন order এ list (sortKey থাকলে renumbered)
 * @property {Object}   movedItem             - drag হওয়া item (নতুন sortKey value সহ)
 * @property {number}   from                  - drag শুরুর index
 * @property {number}   to                    - drop এর index
 * @property {number|null} previousSortValue  - আগের sortKey value
 * @property {number|null} newSortValue       - নতুন calculated sortKey value
 * @property {Object[]} changedItems          - শুধু যাদের position বদলেছে
 * @property {(list: Object[]) => Object[]} applyToList - immutable merge helper
 */

/**
 * @typedef {Object} DraggableProps
 * @property {string}       id                - Required. Unique container id।
 *                                              Multiple lists থাকলে প্রতিটার আলাদা id।
 * @property {Object[]}     items             - Required. Drag করার item list।
 *                                              প্রতিটা item এ id field থাকা জরুরি।
 * @property {(payload: SortEndPayload) => void} [onSortEnd]
 *                                            - Drag complete হলে call হয়।
 * @property {string}       [sortKey]         - কোন field দিয়ে sort হবে (e.g. "sortOrder")।
 * @property {DragTrigger}  [dragTrigger="item"]
 *                                            - "item" → পুরো item draggable।
 *                                              "handle" → শুধু Handle দিয়ে drag হবে।
 * @property {boolean}      [disabled=false]  - true হলে drag সম্পূর্ণ বন্ধ।
 * @property {number}       [sortStep=1000]   - sortKey gap size।
 * @property {React.ReactNode} children
 */

/**
 * @typedef {Object} DraggableListProps
 * @property {(item: Object, index: number) => React.ReactNode} children - Required. Render fn।
 * @property {keyof JSX.IntrinsicElements} [as="div"] - Wrapper HTML tag।
 * @property {string}  [className]
 * @property {React.CSSProperties} [style]
 */

/**
 * @typedef {Object} DraggableItemProps
 * @property {number}        index            - Required. এই item এর current index।
 * @property {string|number} id               - Required. Item এর unique id।
 * @property {React.ReactNode} children
 * @property {keyof JSX.IntrinsicElements} [as="div"]
 * @property {string}  [className]
 * @property {React.CSSProperties} [style]
 */

/**
 * @typedef {Object} DraggableHandleProps
 * @property {React.ReactNode} children       - Handle এর icon বা visual।
 * @property {keyof JSX.IntrinsicElements} [as="span"]
 * @property {string}  [className]
 * @property {React.CSSProperties} [style]
 * @property {string}  [title="Drag to reorder"]
 */


/* ─────────────────────────────────────────────────────────────────
   INTERNAL CONTEXT
   ───────────────────────────────────────────────────────────────── */

const DraggableContext = createContext(null);

function useDraggableContext(componentName) {
    const ctx = useContext(DraggableContext);
    if (!ctx) throw new Error(`<${componentName}> must be used inside <Draggable>`);
    return ctx;
}


/* ─────────────────────────────────────────────────────────────────
   MAIN COMPONENT — Draggable
   ───────────────────────────────────────────────────────────────── */

/**
 * Draggable — Compound component for drag-to-reorder lists.
 *
 * সব drag logic এই component এর ভেতরে। কোনো external hook লাগে না।
 *
 * @param {DraggableProps} props
 *
 * @example
 * // dragTrigger="item" (default) — পুরো item ধরে drag
 * <Draggable
 *   id="my-list"
 *   items={items}
 *   onSortEnd={({ sortedList, changedItems }) => save(changedItems)}
 * >
 *   <Draggable.List as="ul" className="space-y-2">
 *     {(item, i) => (
 *       <Draggable.Item key={item.id} index={i} id={item.id} as="li">
 *         <span>{item.label}</span>
 *       </Draggable.Item>
 *     )}
 *   </Draggable.List>
 * </Draggable>
 *
 * @example
 * // dragTrigger="handle" — Handle ধরে drag, accordion/button safe
 * <Draggable
 *   id="faq-list"
 *   items={faqs}
 *   dragTrigger="handle"
 *   sortKey="sortOrder"
 *   disabled={isFiltered}
 *   onSortEnd={({ sortedList }) => updateOrder(sortedList)}
 * >
 *   <Draggable.List>
 *     {(faq, i) => (
 *       <Draggable.Item key={faq.id} index={i} id={faq.id} style={{ borderRadius: 12 }}>
 *         <Draggable.Handle title="Drag to reorder">
 *           <GripVertical size={16} />
 *         </Draggable.Handle>
 *         <AccordionItem>{faq.question}</AccordionItem>
 *       </Draggable.Item>
 *     )}
 *   </Draggable.List>
 * </Draggable>
 *
 * @example
 * // All props
 * <Draggable
 *   id="tasks"
 *   items={tasks}
 *   dragTrigger="handle"       // "item" | "handle"
 *   sortKey="sortOrder"        // fractional indexing field
 *   sortStep={1000}            // sort value gap (default 1000)
 *   disabled={false}           // drag on/off toggle
 *   onSortEnd={({
 *     originalList,            // drag এর আগের list
 *     sortedList,              // নতুন order (sortKey renumbered)
 *     movedItem,               // drag হওয়া item
 *     from, to,                // index
 *     previousSortValue,       // আগের sortKey value
 *     newSortValue,            // নতুন sortKey value (fractional)
 *     changedItems,            // শুধু changed items — DB update efficient
 *     applyToList,             // applyToList(existingList) → merged list
 *   }) => save(changedItems)}
 * >
 *   <Draggable.List as="ol" className="gap-3" style={{ padding: 16 }}>
 *     {(task, i) => (
 *       <Draggable.Item
 *         key={task.id}
 *         index={i}
 *         id={task.id}
 *         as="li"
 *         className="task-row"
 *         style={{ borderRadius: 8 }}
 *       >
 *         <Draggable.Handle as="button" className="grip-btn" title="Reorder">
 *           <GripVertical />
 *         </Draggable.Handle>
 *         <TaskCard task={task} />
 *       </Draggable.Item>
 *     )}
 *   </Draggable.List>
 * </Draggable>
 */
function Draggable({
    id,
    items,
    onSortEnd,
    sortKey,
    dragTrigger = "item",
    disabled = false,
    sortStep = 1000,
    children,
}) {
    /* items prop যে order এ আসে সেই order ই trust করো।
     * sortKey শুধু drop এর সময় নতুন value calculate করতে ব্যবহার হয়,
     * display order control করে parent (filteredFaqs via sortForm.form.faqs)।
     * এখানে sort করলে parent এর reset/discard কাজ করে না। */
    const normalizedInitial = useMemo(() => [...items], [items]);

    const [list, setList] = useState(normalizedInitial);
    const [draggingIndex, setDraggingIndex] = useState(null);
    const [hoveredIndex, setHoveredIndex] = useState(null);

    const startIndexRef = useRef(null);
    const originalListRef = useRef(normalizedInitial);
    const containerRef = useRef(null);

    /* id order দিয়ে drag reorder detect করি,
     * কিন্তু isVisible / question / answer এর মতো field বদলালেও
     * internal list sync হওয়া দরকার — তাই JSON stringify দিয়ে সব field compare করি। */
    const itemsKey = JSON.stringify(items.map((it) => it?.id));
    const itemsDataKey = JSON.stringify(items);
    useEffect(() => {
        setList([...items]);
        originalListRef.current = [...items];
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsKey]);

    /* drag ছাড়া field update (toggle, edit) হলে শুধু data sync করি,
     * order ঠিক রেখে নতুন field values merge করি */
    useEffect(() => {
        if (draggingIndex !== null) return; // drag চলাকালীন sync করব না
        setList(prev => {
            const incomingById = new Map(items.map(it => [it?.id, it]));
            return prev.map(it => incomingById.get(it?.id) ?? it);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsDataKey]);

    /* ── drag handlers ── */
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
        const targetEl = e.target.closest(`[data-sort-container="${id}"]`);
        if (!targetEl) return;
        setHoveredIndex(targetIndex);
        if (draggingIndex === targetIndex) return;
        setList((prev) => {
            const next = [...prev];
            const [dragged] = next.splice(draggingIndex, 1);
            next.splice(targetIndex, 0, dragged);
            return next;
        });
        setDraggingIndex(targetIndex);
    }, [disabled, draggingIndex, id]);

    const handleDragEnd = useCallback(() => {
        const from = startIndexRef.current;
        const to = draggingIndex;
        const orderChanged = onSortEnd && from !== null && to !== null && from !== to;

        if (orderChanged) {
            const originalList = originalListRef.current;
            const movedItemOriginal = list[to];
            let newSortValue = null, previousSortValue = null;
            let sortedListWithKeys = list;
            let movedItemWithKey = movedItemOriginal;
            let changedItems;

            if (sortKey) {
                previousSortValue = movedItemOriginal?.[sortKey] ?? null;
                const aboveVal = to > 0 ? list[to - 1]?.[sortKey] : null;
                const belowVal = to < list.length - 1 ? list[to + 1]?.[sortKey] : null;

                if (aboveVal != null && belowVal != null) newSortValue = (aboveVal + belowVal) / 2;
                else if (aboveVal != null) newSortValue = aboveVal + sortStep;
                else if (belowVal != null) newSortValue = belowVal - sortStep;
                else newSortValue = sortStep;

                movedItemWithKey = { ...movedItemOriginal, [sortKey]: newSortValue };
                sortedListWithKeys = list.map((item, idx) => ({
                    ...item,
                    [sortKey]: (idx + 1) * sortStep,
                }));
                changedItems = sortedListWithKeys.filter((item) => {
                    const original = originalList.find((o) => o?.id === item?.id);
                    return !original || original[sortKey] !== item[sortKey];
                });
            } else {
                changedItems = list.filter((item, idx) => originalList[idx] !== item);
            }

            const applyToList = (existingList) => {
                if (!sortKey) return sortedListWithKeys;
                const movedId = movedItemOriginal?.id;
                if (movedId == null) return sortedListWithKeys;
                return existingList.map((it) =>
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

        originalListRef.current = list;
        setDraggingIndex(null);
        setHoveredIndex(null);
        startIndexRef.current = null;
    }, [list, draggingIndex, onSortEnd, sortKey, sortStep]);

    const handleDragLeave = useCallback((e) => {
        if (containerRef.current && !containerRef.current.contains(e.relatedTarget)) {
            setHoveredIndex(null);
        }
    }, []);

    const ctx = useMemo(() => ({
        items: list,
        containerId: id,
        draggingIndex,
        hoveredIndex,
        disabled,
        dragTrigger,
        containerRef,
        handleDragStart,
        handleDragOver,
        handleDragEnd,
        handleDragLeave,
    }), [list, id, draggingIndex, hoveredIndex, disabled, dragTrigger, handleDragStart, handleDragOver, handleDragEnd, handleDragLeave]);

    return (
        <DraggableContext.Provider value={ctx}>
            {children}
        </DraggableContext.Provider>
    );
}


/* ─────────────────────────────────────────────────────────────────
   Draggable.List
   ───────────────────────────────────────────────────────────────── */

/**
 * Draggable.List — Item list এর wrapper।
 *
 * Items এর উপর iterate করে render function call করে।
 * Drag event handlers automatic attach হয়।
 *
 * @param {DraggableListProps} props
 *
 * @example
 * <Draggable.List as="ul" className="space-y-2">
 *   {(item, i) => (
 *     <Draggable.Item key={item.id} index={i} id={item.id} as="li">
 *       {item.name}
 *     </Draggable.Item>
 *   )}
 * </Draggable.List>
 */
Draggable.List = function DraggableList({ children, as: Tag = "div", className, style }) {
    const { items, containerId, containerRef, handleDragEnd, handleDragLeave } =
        useDraggableContext("Draggable.List");

    return (
        <Tag
            ref={containerRef}
            id={`draggable-list-${containerId}`}
            className={["draggable-list", className].filter(Boolean).join(" ")}
            style={style}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={handleDragLeave}
            onDrop={handleDragEnd}
        >
            {items.map((item, index) => children(item, index))}
        </Tag>
    );
};

Draggable.List.displayName = "Draggable.List";


/* ─────────────────────────────────────────────────────────────────
   Draggable.Item
   ───────────────────────────────────────────────────────────────── */

/**
 * Draggable.Item — Single draggable item wrapper।
 *
 * dragTrigger="item"   → পুরো item draggable (Handle দরকার নেই)
 * dragTrigger="handle" → Item নিজে drag হবে না; ভেতরে Handle রাখলে সেটা trigger করবে।
 *                        Complex content (accordion, button) এ এটাই সঠিক।
 *
 * @param {DraggableItemProps} props
 *
 * @example
 * // dragTrigger="item" mode
 * <Draggable.Item index={i} id={item.id}>
 *   <Card>{item.label}</Card>
 * </Draggable.Item>
 *
 * @example
 * // dragTrigger="handle" mode
 * <Draggable.Item index={i} id={item.id} style={{ borderRadius: 8 }}>
 *   <Draggable.Handle><GripVertical /></Draggable.Handle>
 *   <AccordionItem>{item.question}</AccordionItem>
 * </Draggable.Item>
 */
Draggable.Item = function DraggableItem({ index, id, children, as: Tag = "div", className, style }) {
    const {
        draggingIndex, hoveredIndex, disabled,
        dragTrigger, containerId,
        handleDragStart, handleDragOver, handleDragEnd,
    } = useDraggableContext("Draggable.Item");

    const isDragging = draggingIndex === index;
    const isHovered = hoveredIndex === index && !isDragging;
    const isItemTrigger = dragTrigger === "item";

    return (
        <Tag
            id={`draggable-item-${containerId}-${id}`}
            data-sort-index={index}
            data-sort-container={containerId}
            draggable={!disabled && isItemTrigger}
            className={[
                "draggable-item",
                isDragging ? "draggable-item--dragging" : "",
                isHovered ? "draggable-item--hovered" : "",
                className,
            ].filter(Boolean).join(" ")}
            style={{
                cursor: disabled
                    ? "default"
                    : isItemTrigger
                        ? isDragging ? "grabbing" : "grab"
                        : "default",
                transition: "opacity 0.2s ease, transform 0.15s ease",
                opacity: isDragging ? 0.4 : 1,
                transform: isHovered ? "scale(1.02)" : "scale(1)",
                ...style,
            }}
            onDragStart={isItemTrigger ? (e) => handleDragStart(e, index) : undefined}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragEnd={handleDragEnd}
        >
            {children}
        </Tag>
    );
};

Draggable.Item.displayName = "Draggable.Item";


/* ─────────────────────────────────────────────────────────────────
   Draggable.Handle
   ───────────────────────────────────────────────────────────────── */

/**
 * Draggable.Handle — Drag trigger element।
 *
 * dragTrigger="handle" mode এ: এই element ধরে drag করলে parent Item move হয়।
 * dragTrigger="item"   mode এ: শুধু visual — drag trigger করে না।
 *
 * - cursor: grab / grabbing automatic
 * - onClick stopPropagation built-in (accordion/button click safe)
 * - disabled হলে grab cursor বা drag event নেই
 *
 * @param {DraggableHandleProps} props
 *
 * @example
 * <Draggable.Handle title="Drag to reorder">
 *   <GripVertical size={16} />
 * </Draggable.Handle>
 *
 * @example
 * // Custom tag
 * <Draggable.Handle as="button" className="grip-btn">⠿</Draggable.Handle>
 */
Draggable.Handle = function DragHandle({ children, as: Tag = "span", className, style, title = "Drag to reorder" }) {
    const { disabled, dragTrigger, draggingIndex, handleDragStart } =
        useDraggableContext("Draggable.Handle");

    const handleRef = useRef(null);
    const isHandleMode = dragTrigger === "handle";

    const onDragStart = useCallback((e) => {
        if (disabled || !isHandleMode) return;
        const itemEl = handleRef.current?.closest("[data-sort-index]");
        if (!itemEl) return;
        const index = parseInt(itemEl.getAttribute("data-sort-index"), 10);
        if (isNaN(index)) return;

        /* Ghost image — handle ধরে drag করলেও পুরো item দেখাবে।
         * Mouse pointer এর relative position বের করি যাতে
         * ghost টা item এর সঠিক জায়গায় attach হয়। */
        const rect = itemEl.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;
        e.dataTransfer.setDragImage(itemEl, offsetX, offsetY);

        handleDragStart(e, index);
    }, [disabled, isHandleMode, handleDragStart]);

    const getParentIndex = () => {
        const itemEl = handleRef.current?.closest("[data-sort-index]");
        return itemEl ? parseInt(itemEl.getAttribute("data-sort-index"), 10) : -1;
    };

    const isThisDragging = !disabled && isHandleMode && draggingIndex === getParentIndex();

    return (
        <Tag
            ref={handleRef}
            draggable={!disabled && isHandleMode}
            data-sort-handle="true"
            title={title}
            className={["draggable-handle", className].filter(Boolean).join(" ")}
            style={{
                cursor: disabled
                    ? "default"
                    : !isHandleMode
                        ? "inherit"
                        : isThisDragging ? "grabbing" : "grab",
                touchAction: "none",
                display: "inline-flex",
                alignItems: "center",
                userSelect: "none",
                flexShrink: 0,
                ...style,
            }}
            onDragStart={onDragStart}
            onClick={(e) => e.stopPropagation()}
        >
            {children}
        </Tag>
    );
};

Draggable.Handle.displayName = "Draggable.Handle";


export default Draggable;