/**
 * FILE: components/Tooltip/Tooltip.jsx
 *
 * 100% consistent tooltip gap solution.
 *
 * This version FIXES:
 * - top gap mismatch
 * - left gap mismatch
 * - right gap mismatch
 * - arrow rendering inconsistency
 *
 * HOW?
 * - Bubble position NEVER includes arrow math
 * - Arrow stays INSIDE tooltip layout
 * - SVG arrow used instead of rotated square
 * - All directions use identical geometry
 */

import {
    useState,
    useRef,
    useEffect,
    useCallback,
} from 'react';

import { createPortal } from 'react-dom';

import './Tooltip.css';

const VIEWPORT_PAD = 8;

/* ──────────────────────────────────────────────────────────────────────────
   Position helpers
────────────────────────────────────────────────────────────────────────── */

function pickSide(
    tr,
    bw,
    bh,
    preferred,
    gap,
) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const room = {
        top:
            tr.top - bh - gap >
            VIEWPORT_PAD,

        bottom:
            tr.bottom + bh + gap <
            vh - VIEWPORT_PAD,

        left:
            tr.left - bw - gap >
            VIEWPORT_PAD,

        right:
            tr.right + bw + gap <
            vw - VIEWPORT_PAD,
    };

    if (
        preferred !== 'auto' &&
        room[preferred]
    ) {
        return preferred;
    }

    const order = [
        'top',
        'bottom',
        'right',
        'left',
    ];

    for (const side of order) {
        if (room[side]) {
            return side;
        }
    }

    return 'bottom';
}

function getBubblePosition(
    tr,
    bw,
    bh,
    side,
    gap,
) {
    let top = 0;
    let left = 0;

    switch (side) {
        case 'top':
            top =
                tr.top -
                bh -
                gap;

            left =
                tr.left +
                (tr.width - bw) / 2;

            break;

        case 'bottom':
            top =
                tr.bottom +
                gap;

            left =
                tr.left +
                (tr.width - bw) / 2;

            break;

        case 'left':
            top =
                tr.top +
                (tr.height - bh) / 2;

            left =
                tr.left -
                bw -
                gap;

            break;

        case 'right':
            top =
                tr.top +
                (tr.height - bh) / 2;

            left =
                tr.right +
                gap;

            break;

        default:
            break;
    }

    return {
        top: Math.max(
            VIEWPORT_PAD,
            Math.min(
                top,
                window.innerHeight -
                bh -
                VIEWPORT_PAD,
            ),
        ),

        left: Math.max(
            VIEWPORT_PAD,
            Math.min(
                left,
                window.innerWidth -
                bw -
                VIEWPORT_PAD,
            ),
        ),
    };
}

/* ──────────────────────────────────────────────────────────────────────────
   SVG Arrow
────────────────────────────────────────────────────────────────────────── */

function TooltipArrow({
    side,
}) {
    return (
        <svg
            className={`tt-arrow tt-arrow--${side}`}
            width="10"
            height="10"
            viewBox="0 0 10 10"
            aria-hidden="true"
        >
            <path
                d="M0 10 L5 0 L10 10 Z"
                fill="#22212b"
                stroke="rgba(212,168,67,.45)"
                strokeWidth="1"
            />
        </svg>
    );
}

/* ──────────────────────────────────────────────────────────────────────────
   Component
────────────────────────────────────────────────────────────────────────── */

export function Tooltip({
    content,
    placement = 'auto',
    wide = false,
    delay = 120,
    gap = 10,
    children,
}) {
    const [mounted, setMounted] =
        useState(false);

    const [visible, setVisible] =
        useState(false);

    const [geometry, setGeometry] =
        useState(null);

    const wrapRef =
        useRef(null);

    const bubbleRef =
        useRef(null);

    const sideRef =
        useRef('bottom');

    const resizeObserverRef =
        useRef(null);

    const showTimerRef =
        useRef(null);

    const hideTimerRef =
        useRef(null);

    /* ──────────────────────────────────────────────────────────────────
       Measure
    ───────────────────────────────────────────────────────────────── */

    const measure =
        useCallback(
            (forcedSide) => {
                if (
                    !wrapRef.current ||
                    !bubbleRef.current
                ) {
                    return;
                }

                const tr =
                    wrapRef.current.getBoundingClientRect();

                const br =
                    bubbleRef.current.getBoundingClientRect();

                if (
                    !br.width ||
                    !br.height
                ) {
                    return;
                }

                const side =
                    forcedSide ??
                    pickSide(
                        tr,
                        br.width,
                        br.height,
                        placement,
                        gap,
                    );

                sideRef.current =
                    side;

                const bubblePosition =
                    getBubblePosition(
                        tr,
                        br.width,
                        br.height,
                        side,
                        gap,
                    );

                setGeometry({
                    side,
                    bubblePosition,
                });
            },
            [placement, gap],
        );

    /* ──────────────────────────────────────────────────────────────────
       Show
    ───────────────────────────────────────────────────────────────── */

    const show =
        useCallback(() => {
            clearTimeout(
                showTimerRef.current,
            );

            clearTimeout(
                hideTimerRef.current,
            );

            setVisible(false);

            setMounted(true);

            showTimerRef.current =
                setTimeout(() => {
                    setVisible(true);
                }, delay);
        }, [delay]);

    /* ──────────────────────────────────────────────────────────────────
       Hide
    ───────────────────────────────────────────────────────────────── */

    const hide =
        useCallback(() => {
            clearTimeout(
                showTimerRef.current,
            );

            clearTimeout(
                hideTimerRef.current,
            );

            setVisible(false);

            hideTimerRef.current =
                setTimeout(() => {
                    setMounted(false);
                    setGeometry(null);
                }, 160);
        }, []);

    /* ──────────────────────────────────────────────────────────────────
       ResizeObserver
    ───────────────────────────────────────────────────────────────── */

    useEffect(() => {
        if (!mounted) {
            resizeObserverRef.current?.disconnect();

            resizeObserverRef.current =
                null;

            return;
        }

        if (!bubbleRef.current) {
            return;
        }

        resizeObserverRef.current =
            new ResizeObserver(() => {
                measure();
            });

        resizeObserverRef.current.observe(
            bubbleRef.current,
        );

        return () => {
            resizeObserverRef.current?.disconnect();

            resizeObserverRef.current =
                null;
        };
    }, [mounted, measure]);

    /* ──────────────────────────────────────────────────────────────────
       Scroll / Resize
    ───────────────────────────────────────────────────────────────── */

    useEffect(() => {
        if (!mounted) {
            return;
        }

        const update = () => {
            measure(
                sideRef.current,
            );
        };

        window.addEventListener(
            'scroll',
            update,
            true,
        );

        window.addEventListener(
            'resize',
            update,
        );

        return () => {
            window.removeEventListener(
                'scroll',
                update,
                true,
            );

            window.removeEventListener(
                'resize',
                update,
            );
        };
    }, [mounted, measure]);

    /* ──────────────────────────────────────────────────────────────────
       Cleanup
    ───────────────────────────────────────────────────────────────── */

    useEffect(() => {
        return () => {
            clearTimeout(
                showTimerRef.current,
            );

            clearTimeout(
                hideTimerRef.current,
            );

            resizeObserverRef.current?.disconnect();
        };
    }, []);

    /* ──────────────────────────────────────────────────────────────────
       Render
    ───────────────────────────────────────────────────────────────── */

    const side =
        geometry?.side ??
        'bottom';

    const bubbleClassName = [
        'tt-bubble',

        `tt-bubble--${side}`,

        wide &&
        'tt-bubble--wide',

        visible &&
        geometry &&
        'tt-bubble--visible',
    ]
        .filter(Boolean)
        .join(' ');

    const bubbleStyle = {
        top: geometry
            ? geometry
                .bubblePosition.top
            : -9999,

        left: geometry
            ? geometry
                .bubblePosition.left
            : -9999,
    };

    return (
        <div
            ref={wrapRef}
            className="tt-wrap"
            onMouseEnter={show}
            onMouseLeave={hide}
            onFocus={show}
            onBlur={hide}
        >
            {children}

            {mounted &&
                content &&
                createPortal(
                    <div
                        ref={bubbleRef}
                        role="tooltip"
                        className={
                            bubbleClassName
                        }
                        style={
                            bubbleStyle
                        }
                        onMouseEnter={
                            show
                        }
                        onMouseLeave={
                            hide
                        }
                    >
                        <TooltipArrow
                            side={side}
                        />

                        <div className="tt-content">
                            {content}
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}

export default Tooltip;