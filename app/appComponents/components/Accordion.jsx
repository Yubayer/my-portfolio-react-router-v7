/* FILE: components/Accordion/Accordion.jsx
 * ════════════════════════════════════════════════════════════
 * Accordion + AccordionItem — v5
 *
 * CHANGES vs v4
 * ─────────────────────────────────────────────────────────────
 * • titleIcon  → large icon (font-size 16px) — left of title text
 * • subtitleIcon → small icon (font-size 11px) — left of subtitle
 * • titleRight / subtitleRight badges REMOVED from demo defaults
 * • rightGap prop → controls gap between dot / actions / chevron
 * • No conic-spin animation on open
 * • Body top padding increased to 12px
 *
 * CHANGES vs v5
 * ─────────────────────────────────────────────────────────────
 * • serial      — styled badge (border + bg) showing a number/string
 * • serialIcon  — icon inside same badge shape; when set, serial text hidden
 * • showSerial  — prop to hide/show the serial/icon badge entirely
 * • left prop still available for fully custom far-left content
 * ════════════════════════════════════════════════════════════ */

import React, { useState, useId, useEffect, useSyncExternalStore, Children, isValidElement, cloneElement } from "react";
import "./Accordion.css";

/* ─────────────────────────────────────────────────────────────
   Group store — same-groupKey items এর মধ্যে single-open coordination
   ─────────────────────────────────────────────────────────────
   AccordionItem self-contained — Accordion wrapper এর দরকার নেই।
   কিন্তু একই groupKey এর items এর মধ্যে radio behavior চাইলে
   এই module-level store শেয়ার করে openId track করে।

   ব্যবহার:
     - groupKey না দিলে → independent (যেটা যেটা open সেটা open থাকে)
     - groupKey দিলে → same groupKey এর সবাই radio behavior তে চলে
                       (একটা open হলে সিবলিংরা auto close)
   ───────────────────────────────────────────────────────────── */
const groupStore = (() => {
    const groups = new Map();  // groupKey -> { openId, listeners }

    function ensure(key) {
        if (!groups.has(key)) groups.set(key, { openId: null, listeners: new Set() });
        return groups.get(key);
    }

    return {
        subscribe(key, listener) {
            const g = ensure(key);
            g.listeners.add(listener);
            return () => g.listeners.delete(listener);
        },
        getOpenId(key) {
            return groups.get(key)?.openId ?? null;
        },
        setOpenId(key, id) {
            const g = ensure(key);
            if (g.openId === id) return;
            g.openId = id;
            g.listeners.forEach((fn) => fn());
        },
    };
})();

/* ── Default chevron SVG ──────────────────────────────────── */
function DefaultChevronIcon() {
    return (
        <svg
            className="pui-accordion-chevron-icon pui-accordion-chevron-icon--default"
            viewBox="0 0 13 13"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path
                d="M2.5 4.5l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/* ─────────────────────────────────────────────────────────────
   AccordionItem
   ─────────────────────────────────────────────────────────────

   HEADER LAYOUT
   ─────────────────────────────────────────────────────────────

   ┌──────────────────────────────────────────────────────────────────────────────┐
   │  [serial|serialIcon|left]  [titleIcon][title][titleRight?]  [dot][actions][chevron] │
   │                            [subtitleIcon][subtitle][subtitleRight?]                 │
   └──────────────────────────────────────────────────────────────────────────────┘
   └────── far-left ──────────┘ └─────────── center (flex:1) ───────────┘ └── right ──┘

   Far-left rendering priority (mutually exclusive display):
     1. serialIcon set  → icon badge shown, serial text hidden
     2. serial set      → number/text badge shown
     3. left set        → fully custom ReactNode (serial/serialIcon ignored)
     4. showSerial=false → nothing shown

   • titleIcon    — displayed at ~16px (visual weight matches the title)
   • subtitleIcon — displayed at ~11px (inline weight matches subtitle)
   • right cluster order: dot → actions → chevron (chevron ALWAYS last)
   • rightGap controls the gap between dot / actions / chevron

   FOOTER LAYOUT (single inline row)
   ─────────────────────────────────────────────────────────────
   [footerLeft meta chips …]              [footerRight buttons]

   ─────────────────────────────────────────────────────────────
   PROPS
   ─────────────────────────────────────────────────────────────

   Injected by <Accordion> — do not pass manually:
   @prop {boolean}     isOpen
   @prop {function}    onToggle

   Identity:
   @prop {string}      [id]           — auto-generated via useId if omitted
   @prop {string}      [groupKey]     — radio-group key; items sharing the same
                                        key behave like a radio group — only one
                                        open at a time, opening one closes others.
                                        works across the entire app (module-level store),
                                        not just inside an Accordion wrapper.

   Open state — three modes (priority order):
   @prop {boolean}    [isOpen]        — CONTROLLED mode: parent passes current state
   @prop {function}   [onToggle]      — controlled toggle callback (also fired in uncontrolled
                                        mode after state change, for analytics/syncing)
   @prop {boolean}    [defaultOpen=false] — uncontrolled initial state. with groupKey, the
                                            first item with defaultOpen=true wins.

   If neither isOpen nor groupKey is provided, AccordionItem manages its own state
   internally via useState. No <Accordion> wrapper is needed.

   Header — far-left area (choose one approach):
   @prop {string|number} [serial]           — styled badge showing this number/text
   @prop {ReactNode}     [serialIcon]       — icon instead of serial text (no border/bg)
   @prop {boolean}       [showSerial=true]  — hide/show the serial/icon badge
   @prop {boolean}       [serialBorder=false] — show border on serial badge (default: no border)
   @prop {ReactNode}     [left]             — fully custom far-left slot; overrides serial/serialIcon

   Header — center (title row):
   @prop {ReactNode}   title                   required
   @prop {ReactNode}   [titleIcon]             — icon LEFT of title, rendered large (~16px)
   @prop {ReactNode}   [titleRight]            — slot RIGHT of title (badge, tag…)
   @prop {number}      [titleIconGap=8]        — gap (px) between titleIcon and title text

   Header — center (subtitle row):
   @prop {ReactNode}   [subtitle]              — secondary line below title
   @prop {ReactNode}   [subtitleIcon]          — icon LEFT of subtitle, rendered small (~11px)
   @prop {ReactNode}   [subtitleRight]         — slot RIGHT of subtitle
   @prop {number}      [subtitleIconGap=5]     — gap (px) between subtitleIcon and subtitle text

   Header — right cluster:
   @prop {DotDef}        [dot]                    — status indicator dot
   @prop {ReactNode}     [actions]                — any ReactNode (icon buttons, etc.)
   @prop {boolean}       [showActionsWhenClosed=true] — hide actions when item is closed
   @prop {number|string} [actionsGap=6]           — margin between dot and actions slot
   @prop {number|string} [chevronGap=6]           — margin between actions (or dot) and chevron
   @prop {ReactNode}     [chevronUp]              — icon when CLOSED
   @prop {ReactNode}     [chevronDown]            — icon when OPEN
   @prop {boolean}       [showChevron=true]
   @prop {'header'|'chevron'} [triggerArea='header']
     যেখানে click করলে accordion toggle হবে:
       'header'  → পুরো header click এ toggle (default)
       'chevron' → শুধু chevron icon click এ toggle (header click ignored)
     `chevron` mode এ showChevron automatic true হিসেবে treat হবে।

   Title / subtitle / content typography:
   @prop {number|string} [titleFontSize]          — overrides default 16px, e.g. 18 or '1.2rem'
   @prop {string}        [titleColor]             — overrides title color (closed state)
   @prop {number|string} [subtitleFontSize]       — overrides default 11.5px
   @prop {string}        [subtitleColor]          — overrides subtitle color
   @prop {number|string} [contentFontSize]        — overrides default 13.5px
   @prop {string}        [contentColor]           — overrides body text color

   Footer:
   @prop {FooterMetaDef[]}    [footerLeft]    — meta chips on the left
   @prop {FooterActionDef[]}  [footerRight]   — action buttons on the right
   @prop {boolean}            [showFooter=true]

   ─────────────────────────────────────────────────────────────
   TYPE DEFINITIONS
   ─────────────────────────────────────────────────────────────

   @typedef {Object} DotDef
   @property {'success'|'warning'|'danger'|'info'|'purple'|'muted'} [color='muted']
   @property {'blink'|'ping'|'none'} [animation='none']
   @property {CSSProperties}         [style]   — e.g. { background: '#ff6b35' }

   @typedef {Object} FooterMetaDef
   @property {ReactNode} [icon]
   @property {string}    [text]
   @property {boolean}   [sep=false]   — renders a vertical separator instead

   @typedef {Object} FooterActionDef
   @property {string}    label
   @property {'default'|'primary'|'danger'|'success'|'info'|'warning'} [variant='default']
   @property {ReactNode} [icon]
   @property {function}  [onClick]

   ─────────────────────────────────────────────────────────────
   EXAMPLE — all props
   ─────────────────────────────────────────────────────────────

   @example
   ```jsx
   <Accordion defaultOpenIds={["q1"]}>
     <AccordionItem
       id="q1"
       groupKey="faq"
       serial="01"
       showSerial={true}
       titleIcon={<i className="ti ti-briefcase" />}
       titleIconGap={8}
       title="What services do you offer?"
       titleRight={null}
       subtitleIcon={<i className="ti ti-clock" />}
       subtitleIconGap={5}
       subtitle="Shopify development & full-stack engineering"
       subtitleRight={null}
       dot={{ color: "success", animation: "ping" }}
       rightGap={8}
       actions={
         <>
           <IconBtn icon={<i className="ti ti-pencil" />} label="Edit"  variant="edit"   onClick={() => {}} />
           <IconBtn icon={<i className="ti ti-x" />}      label="Close" variant="delete" onClick={() => {}} />
         </>
       }
       chevronUp={null}
       chevronDown={null}
       showChevron={true}
       flush={false}
       footerLeft={[
         { icon: <i className="ti ti-tag" />,      text: "Services" },
         { sep: true },
         { icon: <i className="ti ti-calendar" />, text: "May 2026" },
         { sep: true },
         { text: "Visible" },
       ]}
       footerRight={[
         { label: "Discard", variant: "default", onClick: () => {} },
         { label: "Save",    variant: "primary", onClick: () => {} },
       ]}
       showFooter={true}
     >
       I specialise in Shopify theme development (Shopify 2.0, Liquid, Section Rendering API),
       custom Shopify app development (Polaris, GraphQL Admin API), and performance optimisation.
     </AccordionItem>

     <AccordionItem
       id="q2"
       groupKey="faq"
       serialIcon={<i className="ti ti-clock" />}
       showSerial={true}
       title="What is your typical project timeline?"
       subtitle="Scope-dependent delivery windows"
       dot={{ color: "success", animation: "blink" }}
       rightGap={6}
       actions={<IconBtn icon={<i className="ti ti-plus" />} label="Add" variant="add" onClick={() => {}} />}
       footerLeft={[
         { icon: <i className="ti ti-tag" />,      text: "Services" },
         { sep: true },
         { icon: <i className="ti ti-calendar" />, text: "May 2026" },
       ]}
       footerRight={[
         { label: "Delete", variant: "danger",  onClick: () => {} },
         { label: "Save",   variant: "primary", onClick: () => {} },
       ]}
     >
       Project timelines vary based on scope. A standard Shopify theme customisation takes
       1–2 weeks. A full custom theme build ranges from 3–6 weeks.
     </AccordionItem>

     <AccordionItem
       id="q3"
       groupKey="faq"
       serial="03"
       showSerial={false}
       title="Serial hidden on this item"
       dot={{ color: "info", animation: "none" }}
     >
       showSerial=false hides the serial badge entirely.
     </AccordionItem>
   </Accordion>
   ```

   @example — dot with custom color, no chevron
   ```jsx
   <AccordionItem
     id="custom"
     title="Custom dot, no chevron"
     dot={{ animation: "blink", style: { background: "#ff6b35" } }}
     showChevron={false}
     rightGap={4}
   >
     Content.
   </AccordionItem>
   ```
*/
export function AccordionItem({
    /* injected by Accordion (legacy / controlled mode) — both optional now */
    isOpen: isOpenProp,
    onToggle: onToggleProp,
    /* identity */
    id,
    groupKey,
    /* uncontrolled mode initial state */
    defaultOpen = false,
    /* header far-left */
    serial,
    serialIcon,
    showSerial = true,
    serialBorder = false,
    left,
    /* header center — title row */
    title,
    titleIcon,
    titleIconGap = 8,
    titleRight,
    /* header center — subtitle row */
    subtitle,
    subtitleIcon,
    subtitleIconGap = 5,
    subtitleRight,
    /* header right cluster */
    dot,
    actions,
    showActionsWhenClosed = true,
    actionsGap = 6,
    chevronGap = 6,
    chevronUp,
    chevronDown,
    showChevron = true,
    /**
     * কোথায় click করলে accordion expand/collapse হবে।
     *  - "header"  (default): পুরো header click করলে toggle হবে
     *  - "chevron": শুধু chevron icon click করলে toggle হবে
     *
     * Note: chevron mode এ `showChevron` automatic true হিসেবে treat হবে
     * (না হলে toggle করার কোনো রাস্তা থাকবে না)। keyboard (Enter/Space)
     * এখনো header focus এ কাজ করবে যেকোনো mode এ — accessibility এর জন্য।
     */
    triggerArea = "header",
    /* body */
    children,
    flush = false,
    size = "md",
    /* typography overrides */
    titleFontSize,
    titleColor,
    subtitleFontSize,
    subtitleColor,
    contentFontSize,
    contentColor,
    /* footer */
    footerLeft,
    footerRight,
    showFooter = true,
    className = "",
}) {
    const autoId = useId();
    const itemId = id ?? autoId;
    const headingId = `pui-acc-h-${itemId}`;
    const panelId = `pui-acc-p-${itemId}`;

    /* ─────────────────────────────────────────────────────────
       OPEN STATE — তিনটা mode সাপোর্ট, priority অনুযায়ী:
       1. Controlled (isOpen prop দেওয়া)   → parent fully manages
       2. Grouped (groupKey দেওয়া)         → groupStore থেকে openId
       3. Uncontrolled (default)            → internal useState
       ───────────────────────────────────────────────────────── */
    const isControlled = isOpenProp !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);

    /* Group store থেকে এই groupKey এর current openId — না হলে null */
    const groupOpenId = useSyncExternalStore(
        (cb) => (groupKey ? groupStore.subscribe(groupKey, cb) : () => { }),
        () => (groupKey ? groupStore.getOpenId(groupKey) : null),
        () => null
    );

    /* defaultOpen + groupKey দিলে mount এ group এর openId সেট করো */
    useEffect(() => {
        if (groupKey && defaultOpen && groupStore.getOpenId(groupKey) === null) {
            groupStore.setOpenId(groupKey, itemId);
        }
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, []);

    const isOpen = isControlled
        ? isOpenProp
        : groupKey
            ? groupOpenId === itemId
            : internalOpen;

    const onToggle = () => {
        /* controlled mode — parent কে delegate */
        if (isControlled) {
            onToggleProp?.();
            return;
        }
        /* grouped mode — groupStore update, সিবলিংরা auto close */
        if (groupKey) {
            const currently = groupStore.getOpenId(groupKey);
            groupStore.setOpenId(groupKey, currently === itemId ? null : itemId);
            onToggleProp?.();
            return;
        }
        /* uncontrolled — local state */
        setInternalOpen((v) => !v);
        onToggleProp?.();
    };

    /* Which chevron icon to render */
    function renderChevronContent() {
        if (chevronUp || chevronDown) {
            const icon = isOpen ? (chevronDown ?? chevronUp) : chevronUp;
            return (
                <span className="pui-accordion-chevron-icon" aria-hidden="true">
                    {icon}
                </span>
            );
        }
        return <DefaultChevronIcon />;
    }

    /* Dot class string */
    function dotCls() {
        const c = ["pui-accordion-dot"];
        if (dot?.color) c.push(`pui-accordion-dot--${dot.color}`);
        if (dot?.animation === "blink") c.push("pui-accordion-dot--blink");
        if (dot?.animation === "ping") c.push("pui-accordion-dot--ping");
        return c.join(" ");
    }

    const hasSubtitleRow = subtitle || subtitleIcon || subtitleRight;
    const hasFooter = showFooter && (footerLeft?.length || footerRight?.length);

    const toCSS = (v) => v == null ? undefined : (typeof v === "number" ? `${v}px` : v);

    /* CSS custom props applied to item root */
    const itemStyle = {
        ...(titleFontSize && { "--pui-title-size": toCSS(titleFontSize) }),
        ...(titleColor && { "--pui-title-color": titleColor }),
        ...(subtitleFontSize && { "--pui-subtitle-size": toCSS(subtitleFontSize) }),
        ...(subtitleColor && { "--pui-subtitle-color": subtitleColor }),
        ...(contentFontSize && { "--pui-content-size": toCSS(contentFontSize) }),
        ...(contentColor && { "--pui-content-color": contentColor }),
        ...(actionsGap !== 6 && { "--pui-acc-actions-gap": toCSS(actionsGap) }),
        ...(chevronGap !== 6 && { "--pui-acc-chevron-gap": toCSS(chevronGap) }),
    };

    return (
        <div
            className={[
                "pui-accordion-item",
                isOpen ? "pui-accordion-item--open" : "",
                size !== "md" ? `pui-accordion-item--size-${size}` : "",
                className,
            ].filter(Boolean).join(" ")}
            style={Object.keys(itemStyle).length ? itemStyle : undefined}
        >
            {/* accent bar */}
            <div className="pui-accordion-bar" aria-hidden="true" />

            {/* ── HEADER ── */}
            <div
                className={[
                    "pui-accordion-header",
                    triggerArea === "chevron" ? "pui-accordion-header--chevron-only" : "",
                ].filter(Boolean).join(" ")}
                id={headingId}
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={triggerArea === "header" ? onToggle : undefined}
                onKeyDown={(e) => {
                    /* keyboard accessibility — যেকোনো triggerArea mode এ Enter/Space কাজ করবে */
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggle?.();
                    }
                }}
            >
                {/* far-left: custom left overrides serial; serialIcon shows icon-only */}
                {left ? (
                    <div className="pui-accordion-left" aria-hidden="true">
                        {left}
                    </div>
                ) : (serial != null || serialIcon) && showSerial ? (
                    <div className="pui-accordion-left" aria-hidden="true">
                        {serialIcon ? (
                            <span className="pui-accordion-serial-icon">{serialIcon}</span>
                        ) : (
                            <span className={[
                                "pui-accordion-serial",
                                serialBorder ? "pui-accordion-serial--bordered" : "",
                            ].filter(Boolean).join(" ")}>{serial}</span>
                        )}
                    </div>
                ) : null}

                {/* CENTER */}
                <div className="pui-accordion-center">
                    {/* Title row */}
                    <div
                        className="pui-accordion-title-row"
                        style={{ gap: titleIcon ? `${titleIconGap}px` : 0 }}
                    >
                        {titleIcon && (
                            <span className="pui-accordion-title-icon" aria-hidden="true">
                                {titleIcon}
                            </span>
                        )}
                        <span className="pui-accordion-title">{title}</span>
                        {titleRight && (
                            <span className="pui-accordion-slot-r">{titleRight}</span>
                        )}
                    </div>

                    {/* Subtitle row */}
                    {hasSubtitleRow && (
                        <div
                            className="pui-accordion-subtitle-row"
                            style={{ gap: subtitleIcon ? `${subtitleIconGap}px` : 0 }}
                        >
                            {subtitleIcon && (
                                <span className="pui-accordion-subtitle-icon" aria-hidden="true">
                                    {subtitleIcon}
                                </span>
                            )}
                            {subtitle && (
                                <span className="pui-accordion-subtitle">{subtitle}</span>
                            )}
                            {subtitleRight && (
                                <span className="pui-accordion-slot-r">{subtitleRight}</span>
                            )}
                        </div>
                    )}
                </div>

                {/* RIGHT CLUSTER: dot · actions · chevron (LAST) */}
                <div
                    className="pui-accordion-right"
                    onClick={(e) => e.stopPropagation()}
                >
                    {dot && (
                        <span
                            className={dotCls()}
                            style={dot.style}
                            aria-label={`Status: ${dot.color ?? "indicator"}`}
                        />
                    )}

                    {actions && (isOpen || showActionsWhenClosed) && (
                        <div className="pui-accordion-actions">
                            {actions}
                        </div>
                    )}

                    {/* triggerArea === "chevron" হলে showChevron কে force করা হয় true,
                     * নাহলে toggle করার কোনো রাস্তা থাকবে না (header click off) */}
                    {(showChevron || triggerArea === "chevron") && (
                        <div
                            className="pui-accordion-chevron"
                            onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
                            aria-hidden="true"
                        >
                            {renderChevronContent()}
                        </div>
                    )}
                </div>
            </div>

            {/* ── BODY ── */}
            <div
                id={panelId}
                className="pui-accordion-body-wrap"
                role="region"
                aria-labelledby={headingId}
            >
                <div className="pui-accordion-body-inner">
                    <div
                        className={[
                            "pui-accordion-body",
                            flush ? "pui-accordion-body--flush" : "",
                        ].filter(Boolean).join(" ")}
                    >
                        {children}
                    </div>

                    {/* ── FOOTER ── */}
                    {hasFooter && (
                        <div className="pui-accordion-footer">
                            <div className="pui-accordion-footer-left">
                                {footerLeft?.map((item, i) =>
                                    item.sep ? (
                                        <span key={i} className="pui-accordion-meta-sep" aria-hidden="true" />
                                    ) : (
                                        <span key={i} className="pui-accordion-meta">
                                            {item.icon && <span aria-hidden="true">{item.icon}</span>}
                                            {item.text}
                                        </span>
                                    )
                                )}
                            </div>
                            <div className="pui-accordion-footer-right">
                                {footerRight?.map((btn, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        className={`pui-accordion-footer-btn pui-accordion-footer-btn--${btn.variant || "default"}`}
                                        onClick={btn.onClick}
                                    >
                                        {btn.icon && <span aria-hidden="true">{btn.icon}</span>}
                                        {btn.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ─────────────────────────────────────────────────────────────
   Accordion (LEGACY WRAPPER — কোনো নতুন কোডে দরকার নেই)
   ─────────────────────────────────────────────────────────────

   AccordionItem এখন self-contained — internal state নিজেই manage করে।
   একই open/close behavior পেতে এই wrapper এর দরকার নেই:

     // ❌ old way (still works, kept for backward compat)
     <Accordion defaultOpenIds={["q1"]}>
       <AccordionItem id="q1" title="Q1">A1</AccordionItem>
       <AccordionItem id="q2" title="Q2">A2</AccordionItem>
     </Accordion>

     // ✓ preferred — no wrapper, use defaultOpen / groupKey directly
     <AccordionItem id="q1" defaultOpen title="Q1">A1</AccordionItem>
     <AccordionItem id="q2"             title="Q2">A2</AccordionItem>

     // ✓ single-open across siblings (radio behavior) — use groupKey
     <AccordionItem id="q1" groupKey="faqs" title="Q1">A1</AccordionItem>
     <AccordionItem id="q2" groupKey="faqs" title="Q2">A2</AccordionItem>
     // ← একটা open করলে আরেকটা auto close

   এই wrapper শুধু backward compatibility এর জন্য রাখা — যদি project এ
   কোথাও <Accordion> ব্যবহার করা থাকে সেগুলো ভাঙবে না।

   ─────────────────────────────────────────────────────────────
   PROPS (legacy)
   ─────────────────────────────────────────────────────────────

   @prop {ReactNode}  children                  — <AccordionItem> elements
   @prop {boolean}    [allowMultiple=false]     — allow multiple panels open
   @prop {string[]}   [defaultOpenIds=[]]       — ids open on first render
   @prop {string}     [className]
*/
export default function Accordion({
    children,
    allowMultiple = false,
    defaultOpenIds = [],
    className = "",
    ...rest
}) {
    const [openIds, setOpenIds] = useState(() => new Set(defaultOpenIds));

    function buildGroupMap() {
        const map = {};
        Children.forEach(children, (child) => {
            if (!isValidElement(child) || !child.props.groupKey) return;
            const { groupKey, id } = child.props;
            if (!map[groupKey]) map[groupKey] = [];
            if (id) map[groupKey].push(id);
        });
        return map;
    }

    function toggle(id, groupKey) {
        setOpenIds((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
                return next;
            }

            if (groupKey) {
                const groupMap = buildGroupMap();
                (groupMap[groupKey] ?? []).forEach((sibId) => {
                    if (sibId !== id) next.delete(sibId);
                });
            } else if (!allowMultiple) {
                next.clear();
            }

            next.add(id);
            return next;
        });
    }

    return (
        <div
            className={["pui-accordion", className].filter(Boolean).join(" ")}
            {...rest}
        >
            {Children.map(children, (child) => {
                if (!isValidElement(child)) return child;
                const { id, groupKey } = child.props;
                return cloneElement(child, {
                    isOpen: openIds.has(id),
                    onToggle: () => toggle(id, groupKey),
                });
            })}
        </div>
    );
}