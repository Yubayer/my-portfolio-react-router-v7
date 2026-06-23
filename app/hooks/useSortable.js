import { useState, useCallback, useRef, useEffect, useMemo } from "react";

/**
 * @typedef {Object} SortEndPayload
 * @property {Array<Object>} originalList  - ড্র্যাগ শুরু হওয়ার আগের লিস্ট (sorted view, original references)
 * @property {Array<Object>} sortedList    - নতুন অর্ডারে সাজানো full লিস্ট। sortKey ব্যবহার হলে প্রতিটি আইটেমের
 *                                            sortKey ভ্যালু sequential renumber করা থাকে (Strategy A — full sync)
 * @property {Object} movedItem            - যেই আইটেম ড্র্যাগ হয়েছে। sortKey ব্যবহার হলে শুধু এর sortKey ভ্যালু
 *                                            fractional midpoint হিসেবে calculate করা থাকে (Strategy B — single update)
 * @property {number} from                 - শুরুর ইনডেক্স (sorted view তে)
 * @property {number} to                   - শেষের ইনডেক্স (sorted view তে)
 * @property {number|null} previousSortValue - movedItem এর আগের sortKey ভ্যালু (sortKey ব্যবহার হলে)
 * @property {number|null} newSortValue    - movedItem এর জন্য calculated নতুন fractional ভ্যালু (sortKey ব্যবহার হলে)
 * @property {Object[]} changedItems       - যাদের পজিশন আসলে পরিবর্তন হয়েছে শুধু তাদের লিস্ট (bulk update এর জন্য)
 * @property {(list: Object[]) => Object[]} applyToList - বাইরের state এ পরিবর্তন apply করার immutable helper।
 *                                            movedItem এর নতুন sortKey মার্জ করে নতুন লিস্ট রিটার্ন করে।
 */

/**
 * @typedef {Object} UseSortableOptions
 * @property {string} [sortKey]
 *   কোন property দিয়ে আইটেম sort হবে (যেমন `"sortOrder"`)। দিলে hook ইনপুট লিস্ট
 *   এই key অনুযায়ী ascending sort করে রাখবে এবং `onSortEnd` এ নতুন sortKey ভ্যালু calculate করে দেবে।
 *   না দিলে array এর existing অর্ডারই respect করবে (index-based mode)।
 * @property {(payload: SortEndPayload) => void | Promise<void>} [onSortEnd]
 *   ড্র্যাগ শেষে কল হবে — যদি পজিশন আসলেই পরিবর্তন হয়। DB sync, optimistic update, analytics ইত্যাদির জন্য।
 *   DB তে সেভ করা না করা সম্পূর্ণ caller এর ইচ্ছা — শুধু UI state এ রাখলে এই callback skip করো।
 * @property {boolean} [disabled=false]
 *   `true` হলে ড্র্যাগ-অ্যান্ড-ড্রপ সম্পূর্ণ ডিসেবল হবে।
 * @property {number} [sortStep=1000]
 *   sortKey এর জন্য default gap। sequential renumber বা edge drop এর সময় ব্যবহৃত হয়।
 *   বড় ভ্যালু (যেমন 1000) রাখলে fractional indexing এ অনেক বেশি drop accommodate করা যায়।
 */

/**
 * @typedef {Object} ItemPropsConfig
 * @property {string} [customClass] - ডিফল্ট ক্লাসের সাথে এক্সট্রা ক্লাস যোগ করার জন্য
 * @property {React.CSSProperties} [style] - ডিফল্ট স্টাইল ওভাররাইড/এক্সটেন্ড করার জন্য
 * @property {boolean} [useHandle=false]
 *   `true` হলে item নিজে draggable হবে না — শুধু `handleProps` যেই element এ
 *   spread করা হবে সেটা থেকে drag শুরু হবে। item এর ভিতরে accordion, button,
 *   form input এর মত interactive element থাকলে এটা ব্যবহার করো — না হলে
 *   এদের click event drag এ hijack হয়ে যায়।
 */

/**
 * @typedef {Object} UseSortableReturn
 * @property {Object[]} items                                    - বর্তমান লিস্ট (sortKey দিলে sorted view)
 * @property {() => Object} parentProps                          - প্যারেন্ট কন্টেইনারে স্প্রেড করার props
 * @property {(index: number, itemId: string|number, config?: ItemPropsConfig) => Object} itemProps
 *   প্রতিটি সর্টেবল আইটেমে স্প্রেড করার props
 * @property {(index: number) => Object} handleProps
 *   Drag handle element এ স্প্রেড করার props। শুধু `useHandle: true` মোডে কাজে আসে।
 * @property {React.Dispatch<React.SetStateAction<Object[]>>} setItems - বাইরে থেকে লিস্ট আপডেট করার সেটার
 */

/**
 * একটি প্রোডাকশন-গ্রেড React hook যা যেকোনো লিস্টে নেটিভ HTML5 Drag-and-Drop
 * দিয়ে সর্টিং ফাংশনালিটি যোগ করে। কোনো এক্সটার্নাল লাইব্রেরি লাগে না।
 *
 * দুইটা mode এ কাজ করে:
 *  1. **Index mode** (default) — array এর existing অর্ডার respect করে
 *  2. **Key mode** — `sortKey` option দিলে সেই property দিয়ে sort করে এবং
 *     fractional sortKey ভ্যালু calculate করে দেয়
 *
 * Hook কখনো আইটেম mutate করে না — সব পরিবর্তন immutable copy এ হয়।
 * DB update তোমার ইচ্ছা — `onSortEnd` থেকে যা পাও সব দিয়ে যেকোনো strategy follow করতে পারো:
 *   - **Strategy A** (renumber all): `sortedList` বা `changedItems` দিয়ে bulk update
 *   - **Strategy B** (single update): `movedItem` ও `newSortValue` দিয়ে শুধু একটা row update — fast
 *   - **No DB sync**: শুধু UI তে রাখতে চাইলে `onSortEnd` skip করো
 *
 * @param {string} containerId        - ইউনিক আইডি (একই পেইজে একাধিক লিস্ট আলাদা রাখার জন্য)
 * @param {Object[]} initialItems     - ইনিশিয়াল আইটেম লিস্ট
 * @param {UseSortableOptions} [options={}] - কনফিগারেশন অপশন
 * @returns {UseSortableReturn}
 */
export function useSortable(containerId, initialItems, options = {}) {
    const { sortKey, onSortEnd, disabled = false, sortStep = 1000 } = options;

    // sortKey দিলে ইনপুট লিস্ট আগে sort করে নেওয়া হয় (ascending, null সবার শেষে)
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

    // ডাইনামিক/async ডাটা আপডেট হলে স্টেট সিঙ্ক
    useEffect(() => {
        setItems(normalizedInitial);
        originalListRef.current = normalizedInitial;
    }, [normalizedInitial]);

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

        const targetElement = e.target.closest(`[data-sort-container="${containerId}"]`);
        if (!targetElement) return;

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

                // Strategy B: fractional midpoint — শুধু moved আইটেমের জন্য
                const aboveVal = to > 0 ? items[to - 1]?.[sortKey] : null;
                const belowVal = to < items.length - 1 ? items[to + 1]?.[sortKey] : null;

                if (aboveVal != null && belowVal != null) {
                    newSortValue = (aboveVal + belowVal) / 2;
                } else if (aboveVal != null) {
                    newSortValue = aboveVal + sortStep;
                } else if (belowVal != null) {
                    newSortValue = belowVal - sortStep;
                } else {
                    newSortValue = sortStep;
                }

                movedItemWithKey = { ...movedItemOriginal, [sortKey]: newSortValue };

                // Strategy A: পুরো লিস্ট sequential renumber
                sortedListWithKeys = items.map((item, idx) => ({
                    ...item,
                    [sortKey]: (idx + 1) * sortStep,
                }));

                // changedItems: শুধু যাদের আগের sortKey != নতুন sortKey
                changedItems = sortedListWithKeys.filter((item) => {
                    const original = originalList.find((o) => o?.id === item?.id);
                    if (!original) return true;
                    return original[sortKey] !== item[sortKey];
                });
            } else {
                // Index mode — যাদের পজিশন পরিবর্তন হয়েছে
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

    const parentProps = useCallback(() => ({
        ref: containerRef,
        id: `sortable-parent-${containerId}`,
        className: `sortable-parent-wrapper container-${containerId}`,
        onDragOver: (e) => e.preventDefault(),
        onDragLeave: handleDragLeave,
        onDrop: handleDragEnd,
    }), [containerId, handleDragLeave, handleDragEnd]);

    const itemProps = useCallback((index, itemId, config = {}) => {
        const isDragging = draggingIndex === index;
        const isHovered = hoveredIndex === index && !isDragging;
        const baseClass = `sortable-item item-${itemId} ${isDragging ? "dragging" : ""} ${isHovered ? "hovered" : ""}`;
        const useHandle = config.useHandle === true;

        return {
            /* useHandle: true হলে item নিজে draggable না — শুধু handleProps যেই element এ
             * spread করা হবে সেটা থেকে drag শুরু হবে। এতে item এর ভিতরের অন্য click
             * handlers (যেমন accordion expand, button click) drag এ hijack হয় না। */
            draggable: !disabled && !useHandle,
            id: `sortable-item-${containerId}-${itemId}`,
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
                border: isDragging ? "2px dashed #4f46e5" : "2px solid transparent",
                boxShadow: isHovered ? "0 10px 20px rgba(79, 70, 229, 0.15)" : "0 1px 3px rgba(0,0,0,0.05)",
                ...config.style,
            },
        };
    }, [disabled, draggingIndex, hoveredIndex, containerId, handleDragStart, handleDragOver, handleDragEnd]);

    /**
     * Drag handle props — শুধু একটা specific element থেকে drag শুরু করতে চাইলে।
     * `itemProps(idx, id, { useHandle: true })` এর সাথে pair করে ব্যবহার করো।
     *
     * @example
     * <div {...itemProps(i, faq.id, { useHandle: true })}>
     *   <span {...handleProps(i)}>☰</span>   // ← শুধু এটা থেকে drag শুরু হবে
     *   <AccordionItem ... />                // ← click ঠিকভাবে কাজ করবে
     * </div>
     */
    const handleProps = useCallback((index) => ({
        draggable: !disabled,
        onDragStart: (e) => handleDragStart(e, index),
        "data-sort-handle": "true",
        style: {
            cursor: disabled ? "default" : draggingIndex === index ? "grabbing" : "grab",
            touchAction: "none",
        },
    }), [disabled, draggingIndex, handleDragStart]);

    return { items, parentProps, itemProps, handleProps, setItems };
}