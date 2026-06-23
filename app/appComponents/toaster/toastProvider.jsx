import {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";

import "./toast.css";

/* ====================== CONTEXT ====================== */
export const ToastContext = createContext(null);

/* ====================== CONSTANTS ====================== */
let toastCounter = 0;

const createToastId = () => {
    toastCounter += 1;
    return `toast-${Date.now()}-${toastCounter}`;
};

export const TOAST_POSITION = {
    TOP_LEFT: "top-left",
    TOP_CENTER: "top-center",
    TOP_RIGHT: "top-right",
    BOTTOM_LEFT: "bottom-left",
    BOTTOM_CENTER: "bottom-center",
    BOTTOM_RIGHT: "bottom-right",
};

export const TOAST_TYPE = {
    DEFAULT: "default",
    SUCCESS: "success",
    ERROR: "error",
    WARNING: "warning",
    INFO: "info",
    LOADING: "loading",
};

/**
 * Toast Provider - Premium Toast Notification System
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children
 * @param {number} [props.max=5]
 * @param {number} [props.duration=4500]
 * @param {string} [props.position=TOAST_POSITION.BOTTOM_RIGHT]
 */
export function ToastProvider({
    children,
    max = 5,
    duration = 4500,
    position = TOAST_POSITION.BOTTOM_RIGHT,
}) {
    const [toasts, setToasts] = useState([]);
    const [mounted, setMounted] = useState(false);

    const remove = useCallback((id) => {
        setToasts((prev) =>
            prev.map((toast) =>
                toast.id === id ? { ...toast, visible: false } : toast
            )
        );
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 350);
    }, []);

    /**
     * Show toast notification
     * @param {Object} options
     * @param {string} [options.title] - Toast title
     * @param {string} options.message - Main message
     * @param {string} [options.type="default"]
     * @param {number} [options.toastDuration] - Individual duration in ms
     * @param {string} [options.toastPosition]
     * @param {boolean} [options.closable=true]
     * @param {boolean} [options.persistent=false]
     * @returns {string} toast id
     */
    const show = useCallback(
        ({
            title,
            message,
            type = TOAST_TYPE.DEFAULT,
            toastDuration = duration,
            toastPosition = position,
            closable = true,
            persistent = false,
        }) => {
            const id = createToastId();

            const toast = {
                id,
                title,
                message,
                type,
                duration: toastDuration,
                position: toastPosition,
                closable,
                persistent,
                visible: true,
            };

            setToasts((prev) => {
                const next = [...prev, toast];
                return next.length > max ? next.slice(next.length - max) : next;
            });

            return id;
        },
        [duration, max, position]
    );

    const update = useCallback((id, updates) => {
        setToasts((prev) =>
            prev.map((toast) => (toast.id === id ? { ...toast, ...updates } : toast))
        );
    }, []);

    const clear = useCallback(() => setToasts([]), []);

    /** @type {Object} */
    const api = useMemo(() => ({
        show,

        /**
         * Show success toast
         * @param {Object} options
         */
        success: (options) => show({ ...options, type: TOAST_TYPE.SUCCESS }),

        /**
         * Show error toast
         * @param {Object} options
         */
        error: (options) => show({ ...options, type: TOAST_TYPE.ERROR }),

        /**
         * Show warning toast
         * @param {Object} options
         */
        warning: (options) => show({ ...options, type: TOAST_TYPE.WARNING }),

        /**
         * Show info toast
         * @param {Object} options
         */
        info: (options) => show({ ...options, type: TOAST_TYPE.INFO }),

        /**
         * Show loading toast (persistent)
         * @param {Object} options
         */
        loading: (options) =>
            show({
                ...options,
                type: TOAST_TYPE.LOADING,
                persistent: true,
                closable: false,
            }),

        remove,
        update,
        clear,
    }), [show, remove, update, clear]);

    const grouped = useMemo(() => {
        return toasts.reduce((acc, toast) => {
            const pos = toast.position;
            if (!acc[pos]) acc[pos] = [];
            acc[pos].push(toast);
            return acc;
        }, {});
    }, [toasts]);

    useEffect(() => setMounted(true), []);

    return (
        <ToastContext.Provider value={api}>
            {children}

            {mounted &&
                createPortal(
                    Object.entries(grouped).map(([pos, items]) => (
                        <div key={pos} className={`toast-viewport toast-viewport--${pos}`}>
                            {items.map((toast) => (
                                <ToastItem key={toast.id} toast={toast} remove={remove} />
                            ))}
                        </div>
                    )),
                    document.body
                )}
        </ToastContext.Provider>
    );
}

/* ====================== INTERNAL COMPONENTS ====================== */

function ToastItem({ toast, remove }) {
    const { id, title, message, type, duration, persistent, closable, visible } = toast;
    const timeoutRef = useRef(null);
    const remainingRef = useRef(duration);
    const startedAtRef = useRef(null);
    const progressBarRef = useRef(null);

    const startTimer = useCallback(() => {
        if (persistent || remainingRef.current <= 0) return;
        startedAtRef.current = Date.now();
        timeoutRef.current = setTimeout(() => remove(id), remainingRef.current);
    }, [id, persistent, remove]);

    const pauseTimer = useCallback(() => {
        if (persistent || !startedAtRef.current) return;
        clearTimeout(timeoutRef.current);
        remainingRef.current -= Date.now() - startedAtRef.current;
        startedAtRef.current = null;

        // Pause progress bar animation
        if (progressBarRef.current) {
            const computed = getComputedStyle(progressBarRef.current);
            const elapsed = parseFloat(computed.animationDuration) * 1000 - remainingRef.current;
            progressBarRef.current.style.animationPlayState = "paused";
        }
    }, [persistent]);

    const resumeTimer = useCallback(() => {
        if (persistent || startedAtRef.current) return;
        startTimer();

        // Resume progress bar animation
        if (progressBarRef.current) {
            progressBarRef.current.style.animationPlayState = "running";
        }
    }, [persistent, startTimer]);

    useEffect(() => {
        if (persistent) return;
        startTimer();
        return () => clearTimeout(timeoutRef.current);
    }, [startTimer, persistent]);

    // Set progress bar duration via CSS custom property
    useEffect(() => {
        if (progressBarRef.current && !persistent) {
            progressBarRef.current.style.animationDuration = `${duration}ms`;
        }
    }, [duration, persistent]);

    return (
        <div
            className={`toast toast--${type} ${visible ? "toast--show" : "toast--hide"}`}
            onMouseEnter={pauseTimer}
            onMouseLeave={resumeTimer}
        >
            <div className="toast-icon">
                <ToastIcon type={type} />
            </div>

            <div className="toast-content">
                {title && <div className="toast-title">{title}</div>}
                {message && <div className="toast-message">{message}</div>}
            </div>

            {closable && (
                <button
                    type="button"
                    className="toast-close"
                    onClick={() => remove(id)}
                    aria-label="Close toast"
                >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            )}

            {!persistent && (
                <div className="toast-progress">
                    <div
                        ref={progressBarRef}
                        className="toast-progress-bar"
                    />
                </div>
            )}
        </div>
    );
}

function ToastIcon({ type }) {
    const base = {
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2.5",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: "toast-icon-svg",
    };

    switch (type) {
        case TOAST_TYPE.SUCCESS:
            return (
                <svg {...base}>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            );
        case TOAST_TYPE.ERROR:
            return (
                <svg {...base}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
            );
        case TOAST_TYPE.WARNING:
            return (
                <svg {...base}>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3H20.47a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="1" />
                </svg>
            );
        case TOAST_TYPE.INFO:
            return (
                <svg {...base}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <circle cx="12" cy="8" r="0.5" fill="currentColor" strokeWidth="1" />
                </svg>
            );
        case TOAST_TYPE.LOADING:
            return <div className="toast-spinner" />;
        default:
            return (
                <svg {...base}>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <circle cx="12" cy="8" r="0.5" fill="currentColor" strokeWidth="1" />
                </svg>
            );
    }
}