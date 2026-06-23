import { useEffect, useRef, useCallback, useMemo, useState } from "react";

/**
 * @typedef {"idle" | "submitting" | "loading"} FetcherState
 *   React Router fetcher এর তিনটি state।
 *   - idle: কিছু চলছে না (বা শেষ)
 *   - submitting: POST/PUT/DELETE/PATCH action সাবমিট হচ্ছে
 *   - loading: GET loader চলছে (অথবা action revalidation এর পর)
 */

/**
 * @typedef {Object} FetcherContext
 *   Callback গুলোতে পাঠানো context object।
 *
 * @property {any} data          - Server থেকে পাওয়া response
 * @property {FetcherState} state - বর্তমান fetcher state
 * @property {URLSearchParams | FormData | null} formData - submit এ পাঠানো data
 * @property {string | undefined} formMethod - HTTP method (POST/GET ইত্যাদি)
 * @property {string | undefined} formAction - কোন route এ submit হয়েছে
 * @property {number} attempt   - কততম try (retry এর সময় বাড়ে)
 */

/**
 * @typedef {Object} ToastConfig
 *   Built-in toast এর জন্য config। `toast` option set করলে এগুলো active হবে।
 *
 * @property {Object} toast - তোমার toast instance (যেমন useToast() থেকে)
 * @property {(data: any) => string | { title?: string, message: string }} [successMessage]
 *   Success এ কী toast দেখাবে সেটা generate করার function
 * @property {(data: any) => string | { title?: string, message: string }} [errorMessage]
 *   Error এ কী toast দেখাবে সেটা generate করার function
 * @property {string} [successVariant="success"] - Toast variant for success
 * @property {string} [errorVariant="error"]     - Toast variant for error
 */

/**
 * @typedef {Object} UseFetcherResponseOptions
 *
 * @property {(ctx: FetcherContext) => void | Promise<void>} [onSuccess]
 *   Action যখন সফল response return করে। `ctx.data` এ response পাবে।
 *
 * @property {(ctx: FetcherContext) => void | Promise<void>} [onError]
 *   Action যখন error return করে।
 *
 * @property {(ctx: FetcherContext) => void | Promise<void>} [onSettled]
 *   Success বা error যাই হোক — শেষে সবসময় কল হয়। cleanup এর জন্য।
 *
 * @property {(ctx: FetcherContext) => void} [onSubmit]
 *   Submission শুরু হলে (state "submitting" হলে) একবার কল হয়।
 *   Optimistic UI এর জন্য কাজে আসে।
 *
 * @property {(ctx: FetcherContext) => void} [onLoading]
 *   Loader revalidation শুরু হলে কল হয়।
 *
 * @property {(ctx: FetcherContext) => void} [onIdle]
 *   State আবার idle হলে কল হয় (response handle এর পর)।
 *
 * @property {(data: any) => boolean} [isError]
 *   কোন response কে error হিসেবে treat করবে সেটা decide করার predicate।
 *   Default: `data?.error` truthy হলে error।
 *
 * @property {boolean} [enabled=true]
 *   `false` হলে hook কোনো কাজ করবে না।
 *
 * @property {boolean} [resetOnSuccess=false]
 *   `true` হলে success এর পর dedupe ref reset হয় — একই data future এ আবার
 *   আসলে আবার process হবে।
 *
 * @property {ToastConfig} [toast]
 *   Built-in toast helper config। সরবরাহ করলে automatic toast দেখানো হবে
 *   onSuccess/onError ছাড়াও।
 *
 * @property {number} [retry=0]
 *   Error হলে কতবার auto-retry করবে। 0 মানে retry নেই।
 *
 * @property {number} [retryDelay=1000]
 *   প্রতিটা retry এর আগে ms তে delay।
 *
 * @property {(data: any, attempt: number) => boolean} [shouldRetry]
 *   কোন error retry করা উচিত সেটা decide করার predicate।
 *   Default: সব error retry করবে retry count শেষ না হওয়া পর্যন্ত।
 *
 * @property {() => void} [onRetry]
 *   Retry trigger হলে কল হয় (debug/UI feedback এর জন্য)।
 *
 * @property {number} [timeoutMs]
 *   কতক্ষণে submission timeout consider করবে। undefined হলে timeout নেই।
 *
 * @property {(ctx: FetcherContext) => void} [onTimeout]
 *   Timeout হলে কল হয়।
 *
 * @property {boolean} [debug=false]
 *   `true` দিলে console এ lifecycle log হবে — debug এ কাজে আসে।
 *
 * @property {string} [name]
 *   Debug log এ এই hook instance এর identifier (যেমন "create-faq")।
 *
 * @property {"latest" | "all"} [strategy="all"]
 *   "all": সব response process হবে (default)।
 *   "latest": শুধু সর্বশেষ submission এর response process হবে — race condition
 *   এ কাজে আসে।
 */

/**
 * @typedef {Object} UseFetcherResponseReturn
 *
 * @property {boolean} isIdle       - state === "idle"
 * @property {boolean} isSubmitting - state === "submitting"
 * @property {boolean} isLoading    - state === "loading"
 * @property {boolean} isBusy       - submitting বা loading
 * @property {boolean} isSuccess    - শেষ response সফল ছিল কিনা
 * @property {boolean} isError      - শেষ response error ছিল কিনা
 * @property {any} data             - শেষ response data
 * @property {Error | null} error   - শেষ error (যদি থাকে)
 * @property {number} attempt       - বর্তমান attempt count
 * @property {() => void} reset     - Internal dedupe state reset করে
 * @property {() => void} retry     - Manually retry trigger করে (last submission)
 */

/**
 * React Router এর `useFetcher` এর response কে production-grade ভাবে handle
 * করার hook। dedupe, lifecycle hooks, toast, retry, timeout, race protection —
 * সব এক জায়গায়।
 *
 * # মূল ব্যবহার
 *
 * @example
 * // ── Basic ──
 * const fetcher = useFetcher();
 * useFetcherResponse(fetcher, {
 *   onSuccess: () => toast.show({ message: "Saved!" }),
 *   onError: ({ data }) => toast.show({ message: data.error, variant: "error" }),
 * });
 *
 * @example
 * // ── Built-in toast (no manual show calls) ──
 * useFetcherResponse(fetcher, {
 *   toast: {
 *     toast: useToast(),
 *     successMessage: () => "FAQ created successfully!",
 *     errorMessage: (data) => data.error,
 *   },
 *   onSuccess: () => setOpen(false),  // toast is auto, you just do cleanup
 * });
 *
 * @example
 * // ── Optimistic UI + lifecycle ──
 * useFetcherResponse(fetcher, {
 *   onSubmit: () => setOptimisticState(true),
 *   onSuccess: () => toast.show({ message: "Done" }),
 *   onError: () => setOptimisticState(false),
 *   onSettled: () => analytics.track("save_attempt"),
 * });
 *
 * @example
 * // ── Auto-retry on transient errors ──
 * useFetcherResponse(fetcher, {
 *   retry: 3,
 *   retryDelay: 2000,
 *   shouldRetry: (data) => data.error?.includes("network"),
 *   onRetry: () => toast.show({ message: "Retrying..." }),
 *   onSuccess: ...,
 *   onError: ...,
 * });
 *
 * @example
 * // ── Race protection ──
 * useFetcherResponse(fetcher, {
 *   strategy: "latest",  // ইউজার দ্রুত multiple submit করলে শুধু শেষেরটা handle
 *   onSuccess: ...,
 * });
 *
 * @example
 * // ── Reactive state usage ──
 * const { isSubmitting, isError, data } = useFetcherResponse(fetcher, { onSuccess, onError });
 * return <Button loading={isSubmitting}>Save</Button>;
 *
 * @param {ReturnType<import("react-router").useFetcher>} fetcher
 * @param {UseFetcherResponseOptions} [options={}]
 * @returns {UseFetcherResponseReturn}
 */
export function useFetcherResponse(fetcher, options = {}) {
    const {
        onSuccess,
        onError,
        onSettled,
        onSubmit,
        onLoading,
        onIdle,
        isError: isErrorPredicate,
        enabled = true,
        resetOnSuccess = false,
        toast: toastConfig,
        retry = 0,
        retryDelay = 1000,
        shouldRetry,
        onRetry,
        timeoutMs,
        onTimeout,
        debug = false,
        name = "useFetcherResponse",
        strategy = "all",
    } = options;

    /* ───────────────── refs (mutable state without re-renders) ─────────── */
    const handledRef = useRef(null);              // dedupe — শেষ যেই data process হয়েছে
    const submissionIdRef = useRef(0);            // race tracking
    const lastSubmissionIdRef = useRef(0);        // latest strategy এর জন্য
    const attemptRef = useRef(0);                 // retry counter
    const timeoutIdRef = useRef(null);            // active timeout
    const retryTimeoutRef = useRef(null);         // active retry delay
    const prevStateRef = useRef("idle");          // state transition detect
    const lastSubmissionContextRef = useRef(null); // manual retry এর জন্য

    /* ───────────────── reactive state (returned values) ────────────────── */
    const [reactiveState, setReactiveState] = useState({
        isSuccess: false,
        isError: false,
        data: null,
        error: null,
        attempt: 0,
    });

    /* ───────────────── helpers ─────────────────────────────────────────── */
    const log = useCallback((...args) => {
        if (debug) console.log(`[${name}]`, ...args);
    }, [debug, name]);

    const buildContext = useCallback((overrides = {}) => ({
        data: fetcher.data,
        state: fetcher.state,
        formData: fetcher.formData ?? null,
        formMethod: fetcher.formMethod,
        formAction: fetcher.formAction,
        attempt: attemptRef.current,
        ...overrides,
    }), [fetcher.data, fetcher.state, fetcher.formData, fetcher.formMethod, fetcher.formAction]);

    const detectError = useCallback((data) => {
        if (typeof isErrorPredicate === "function") return isErrorPredicate(data);
        return Boolean(data?.error);
    }, [isErrorPredicate]);

    const showToast = useCallback((kind, data) => {
        if (!toastConfig?.toast) return;
        const { toast, successMessage, errorMessage, successVariant = "success", errorVariant = "error" } = toastConfig;

        const generator = kind === "success" ? successMessage : errorMessage;
        if (!generator) return;

        const result = generator(data);
        const payload = typeof result === "string" ? { message: result } : result;
        if (!payload) return;

        toast.show({
            ...payload,
            variant: kind === "success" ? successVariant : errorVariant,
        });
    }, [toastConfig]);

    const clearTimers = useCallback(() => {
        if (timeoutIdRef.current) {
            clearTimeout(timeoutIdRef.current);
            timeoutIdRef.current = null;
        }
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
            retryTimeoutRef.current = null;
        }
    }, []);

    /* ───────────────── manual reset (clear dedupe) ─────────────────────── */
    const reset = useCallback(() => {
        handledRef.current = null;
        attemptRef.current = 0;
        clearTimers();
        setReactiveState({ isSuccess: false, isError: false, data: null, error: null, attempt: 0 });
        log("reset called");
    }, [clearTimers, log]);

    /* ───────────────── manual retry (re-submit last context) ───────────── */
    const retryFn = useCallback(() => {
        const last = lastSubmissionContextRef.current;
        if (!last) {
            log("retry called but no last submission to retry");
            return;
        }
        log("manual retry triggered", last);
        attemptRef.current += 1;
        handledRef.current = null;
        onRetry?.();
        fetcher.submit(last.formData, { method: last.formMethod, action: last.formAction });
    }, [fetcher, onRetry, log]);

    /* ───────────────── lifecycle: state transitions ────────────────────── */
    useEffect(() => {
        if (!enabled) return;

        const prev = prevStateRef.current;
        const curr = fetcher.state;

        /* idle → submitting */
        if (prev === "idle" && curr === "submitting") {
            submissionIdRef.current += 1;
            lastSubmissionIdRef.current = submissionIdRef.current;
            attemptRef.current = attemptRef.current === 0 ? 1 : attemptRef.current;

            /* manual retry এর জন্য context সেভ */
            lastSubmissionContextRef.current = {
                formData: fetcher.formData,
                formMethod: fetcher.formMethod,
                formAction: fetcher.formAction,
            };

            log("submission started", { submissionId: submissionIdRef.current, attempt: attemptRef.current });
            onSubmit?.(buildContext());

            /* timeout setup */
            if (timeoutMs && timeoutMs > 0) {
                timeoutIdRef.current = setTimeout(() => {
                    log("timeout reached", timeoutMs);
                    onTimeout?.(buildContext());
                }, timeoutMs);
            }
        }

        /* idle → loading */
        if (prev === "idle" && curr === "loading") {
            log("revalidation started");
            onLoading?.(buildContext());
        }

        /* any → idle */
        if (prev !== "idle" && curr === "idle") {
            log("returned to idle");
            clearTimers();
            onIdle?.(buildContext());
        }

        prevStateRef.current = curr;
    }, [fetcher.state, enabled, onSubmit, onLoading, onIdle, onTimeout, timeoutMs, buildContext, clearTimers, log]);

    /* ───────────────── main: response handling ─────────────────────────── */
    useEffect(() => {
        if (!enabled) return;

        const data = fetcher.data;
        if (fetcher.state !== "idle" || !data) return;
        if (handledRef.current === data) return;

        /* latest strategy — শুধু সর্বশেষ submission এর response process করো */
        if (strategy === "latest" && submissionIdRef.current !== lastSubmissionIdRef.current) {
            log("skipping stale response (latest strategy)");
            handledRef.current = data;
            return;
        }

        handledRef.current = data;
        const errored = detectError(data);
        const ctx = buildContext({ data });

        log(errored ? "error received" : "success received", data);

        if (errored) {
            const shouldAttemptRetry =
                retry > 0 &&
                attemptRef.current <= retry &&
                (shouldRetry ? shouldRetry(data, attemptRef.current) : true);

            if (shouldAttemptRetry) {
                log(`scheduling retry ${attemptRef.current}/${retry} in ${retryDelay}ms`);
                attemptRef.current += 1;
                retryTimeoutRef.current = setTimeout(() => {
                    handledRef.current = null;
                    onRetry?.();
                    const last = lastSubmissionContextRef.current;
                    if (last?.formData) {
                        fetcher.submit(last.formData, {
                            method: last.formMethod,
                            action: last.formAction,
                        });
                    }
                }, retryDelay);
                return;
            }

            /* retry exhausted বা retry off — error হিসেবে treat */
            showToast("error", data);
            onError?.(ctx);
            setReactiveState({
                isSuccess: false,
                isError: true,
                data,
                error: data.error ?? data,
                attempt: attemptRef.current,
            });
        } else {
            showToast("success", data);
            onSuccess?.(ctx);
            setReactiveState({
                isSuccess: true,
                isError: false,
                data,
                error: null,
                attempt: attemptRef.current,
            });
            if (resetOnSuccess) {
                handledRef.current = null;
                attemptRef.current = 0;
            }
        }

        /* settled — সব ক্ষেত্রে শেষে কল হয় */
        onSettled?.(ctx);
    }, [fetcher.state, fetcher.data, enabled]);  // eslint-disable-line react-hooks/exhaustive-deps

    /* ───────────────── cleanup on unmount ──────────────────────────────── */
    useEffect(() => clearTimers, [clearTimers]);

    /* ───────────────── derived reactive flags ──────────────────────────── */
    const isIdle = fetcher.state === "idle";
    const isSubmitting = fetcher.state === "submitting";
    const isLoading = fetcher.state === "loading";
    const isBusy = isSubmitting || isLoading;

    return useMemo(() => ({
        isIdle,
        isSubmitting,
        isLoading,
        isBusy,
        isSuccess: reactiveState.isSuccess,
        isError: reactiveState.isError,
        data: reactiveState.data,
        error: reactiveState.error,
        attempt: reactiveState.attempt,
        reset,
        retry: retryFn,
    }), [isIdle, isSubmitting, isLoading, isBusy, reactiveState, reset, retryFn]);
}