import { Form, useActionData, useNavigation, useLoaderData } from "react-router";
import { data, redirect } from "react-router";
import { useEffect, useRef, useState } from "react";

// components.json aliases: @/components, @/lib/utils
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import {
    requireGuest,
    getFlash,
    verifyPassword,
    createAdminSession,
    setFlash,
    logAuthEvent,
    withRateLimit,
} from "../auth.server.js";
import { prisma } from "../db.server.js";

// ─────────────────────────────────────────────────────────────────────────────
// Rate limiter — simple in-memory sliding window.
// Swap for Redis/Upstash in production for multi-instance deployments.
// ─────────────────────────────────────────────────────────────────────────────
const _attempts = new Map();

/**
 * Returns true if the IP is within the allowed rate.
 * @param {string} ip
 * @param {number} [max=5]       Max attempts per window
 * @param {number} [windowMs=60000]
 */
function loginLimiter(ip, max = 5, windowMs = 60_000) {
    const now = Date.now();
    const slot = _attempts.get(ip) ?? { count: 0, reset: now + windowMs };
    if (now > slot.reset) { slot.count = 0; slot.reset = now + windowMs; }
    slot.count++;
    _attempts.set(ip, slot);
    return slot.count <= max;
}

// ─────────────────────────────────────────────────────────────────────────────
// Loader
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Redirect authenticated admins away from the login page,
 * then pass any pending flash messages to the component.
 */
export const loader = async ({ request }) => {
    await requireGuest(request);
    const { messages, cookie } = await getFlash(request);
    return data({ flash: messages }, { headers: { "Set-Cookie": cookie } });
}

// ─────────────────────────────────────────────────────────────────────────────
// Action
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Handles the login form submission:
 *   1. Rate-limit check
 *   2. Input validation
 *   3. Credential verification (timing-safe)
 *   4. Audit log
 *   5. Session creation + redirect
 */
export const action = async ({ request }) => {
    await requireGuest(request);

    // Rate limiting — returns a data response instead of throwing so the
    // component can render the error message inline.
    try {
        await withRateLimit(request, (ip) => loginLimiter(ip));
    } catch {
        return data(
            { error: "Too many login attempts. Please wait 60 seconds and try again." },
            { status: 429 }
        );
    }

    const form = await request.formData();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    // Basic presence check — HTML required attr is the first line; this is the server guard
    if (!email || !password) {
        return data({ error: "Email and password are required." }, { status: 400 });
    }



    // Always fetch the row before running bcrypt to avoid timing leaks
    // const row = await prisma.admin.findUnique({ where: { email } });
    const row = await prisma.admin.findFirst({ where: { email } });
    const valid = row && (await verifyPassword(password, row.password));

    if (!valid) {
        await logAuthEvent("LOGIN_FAILURE", null, request);
        const cookie = await setFlash(request, "error", "Invalid email or password.");
        return data(
            { error: "Invalid email or password." },
            { status: 401, headers: { "Set-Cookie": cookie } }
        );
    }

    await logAuthEvent("LOGIN_SUCCESS", row.id, request);

    const cookie = await createAdminSession(request, row);
    const redirectTo = new URL(request.url).searchParams.get("redirectTo") ?? "/dashboard";

    throw redirect(redirectTo, { headers: { "Set-Cookie": cookie } });
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

/** Password visibility toggle icon */
function EyeIcon({ open }) {
    return open ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
    ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

/** Animated geometric grid — pure CSS, no JS */
function GridBackground() {
    return (
        <div className="login-grid" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => (
                <div key={`h${i}`} className="grid-line grid-line--h" style={{ "--i": i }} />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
                <div key={`v${i}`} className="grid-line grid-line--v" style={{ "--i": i }} />
            ))}
            <div className="grid-dot grid-dot--tl" />
            <div className="grid-dot grid-dot--br" />
            <div className="glow-orb glow-orb--gold" />
            <div className="glow-orb glow-orb--indigo" />
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page component
// ─────────────────────────────────────────────────────────────────────────────

export default function LoginPage() {
    const { flash } = useLoaderData();
    const actionData = useActionData();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    const [showPassword, setShowPassword] = useState(false);
    const [mounted, setMounted] = useState(false);
    const emailRef = useRef(null);

    // Trigger entrance animation after first paint
    useEffect(() => {
        const id = setTimeout(() => setMounted(true), 40);
        return () => clearTimeout(id);
    }, []);

    // Auto-focus email field
    useEffect(() => { emailRef.current?.focus(); }, []);

    const errorMessage = actionData?.error ?? flash?.error ?? null;

    return (
        <>
            {/* ── Scoped styles ─────────────────────────────────────────────────── */}
            <style>{`
        /* Google Fonts — Oxanium (Mira heading font) + DM Sans body */
        @import url('https://fonts.googleapis.com/css2?family=Oxanium:wght@400;600;700&family=DM+Sans:wght@300;400;500&display=swap');

        /* ── Design tokens ── */
        .login-root {
          --gold:          #c9a84c;
          --gold-mid:      #c9a84c55;
          --gold-dim:      #c9a84c22;
          --gold-glow:     #c9a84c14;
          --bg:            #0d0d10;
          --bg-card:       #12121a;
          --bg-input:      #0d0d14;
          --border:        rgba(255,255,255,0.07);
          --border-focus:  var(--gold);
          --border-gold:   rgba(201,168,76,0.25);
          --text:          #e6e6e8;
          --text-muted:    #666;
          --text-dimmer:   #777;
          --error-bg:      rgba(255,60,60,0.08);
          --error-border:  rgba(255,60,60,0.2);
          --error-text:    #ff8a8a;
          --radius-card:   16px;
          --radius-field:  9px;
          --font-display:  'Oxanium', monospace;
          --font-body:     'DM Sans', system-ui, sans-serif;
          --transition:    0.2s ease;
        }

        /* ── Page shell ── */
        .login-root {
          min-height: 100vh;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-body);
          color: var(--text);
          position: relative;
          overflow: hidden;
        }

        /* ── Grid background ── */
        .login-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
          z-index: 0;
        }

        .grid-line {
          position: absolute;
          background: var(--border);
          opacity: 0;
          animation: gridReveal 2.4s ease forwards;
          animation-delay: calc(var(--i) * 70ms);
        }
        .grid-line--h { left: 0; right: 0; height: 1px; top: calc(var(--i) * 8.5%); }
        .grid-line--v { top: 0; bottom: 0; width: 1px; left: calc(var(--i) * 11%); }

        @keyframes gridReveal {
          0%   { opacity: 0; }
          100% { opacity: 1; }
        }

        .grid-dot {
          position: absolute;
          width: 5px; height: 5px;
          border-radius: 50%;
          background: var(--gold);
          box-shadow: 0 0 12px 3px var(--gold-mid);
          animation: dotPulse 2.8s ease-in-out infinite;
        }
        .grid-dot--tl { top: 22%; left: 14%; animation-delay: 0s; }
        .grid-dot--br { bottom: 22%; right: 13%; animation-delay: 1.4s; }

        @keyframes dotPulse {
          0%, 100% { opacity: 0.35; transform: scale(1); }
          50%       { opacity: 1;    transform: scale(1.5); }
        }

        .glow-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(90px);
          pointer-events: none;
          animation: orbFloat 9s ease-in-out infinite alternate;
        }
        .glow-orb--gold {
          width: 480px; height: 480px;
          top: -120px; right: -80px;
          background: radial-gradient(circle, #c9a84c15, transparent 70%);
          animation-duration: 9s;
        }
        .glow-orb--indigo {
          width: 360px; height: 360px;
          bottom: -80px; left: -60px;
          background: radial-gradient(circle, #6366f112, transparent 70%);
          animation-duration: 11s;
          animation-direction: alternate-reverse;
        }

        @keyframes orbFloat {
          from { transform: translate(0px, 0px); }
          to   { transform: translate(24px, 18px); }
        }

        /* ── Card ── */
        .login-card {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 408px;
          margin: 1.5rem;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-card);
          padding: 2.75rem 2.5rem 2.25rem;
          box-shadow:
            0 0 0 1px var(--border),
            0 40px 80px rgba(0,0,0,0.6),
            0 0 60px var(--gold-glow);

          /* Entrance */
          opacity: 0;
          transform: translateY(24px) scale(0.975);
          transition:
            opacity  0.65s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .login-card.is-visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        /* Gold shimmer top edge */
        .login-card::before {
          content: '';
          position: absolute;
          top: -1px; left: 12%; right: 12%;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--gold), transparent);
          border-radius: 1px;
          opacity: 0.8;
        }

        /* Subtle inner highlight */
        .login-card::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: linear-gradient(160deg, rgba(255,255,255,0.025) 0%, transparent 50%);
          pointer-events: none;
        }

        /* ── Header ── */
        .login-header {
          text-align: center;
          margin-bottom: 2.25rem;
          opacity: 0;
          transform: translateY(10px);
          transition: opacity 0.55s ease 0.18s, transform 0.55s ease 0.18s;
        }
        .login-header.is-visible { opacity: 1; transform: none; }

        .login-icon-wrap {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 50px; height: 50px;
          background: linear-gradient(145deg, #1a1a22, #111118);
          border: 1px solid var(--border-gold);
          border-radius: 12px;
          margin-bottom: 1.25rem;
          box-shadow:
            0 0 20px var(--gold-glow),
            inset 0 1px 0 rgba(255,255,255,0.04);
        }

        .login-icon-wrap svg { color: var(--gold); }

        .login-title {
          font-family: var(--font-display);
          font-size: 1.625rem;
          font-weight: 600;
          letter-spacing: -0.01em;
          color: var(--text);
          margin-bottom: 0.3rem;
          line-height: 1.2;
        }

        .login-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
          letter-spacing: 0.1em;
          text-transform: uppercase;
          font-weight: 300;
        }

        /* ── Form ── */
        .login-form {
          display: flex;
          flex-direction: column;
          gap: 1.125rem;
          opacity: 0;
          transform: translateY(10px);
          transition: opacity 0.55s ease 0.32s, transform 0.55s ease 0.32s;
        }
        .login-form.is-visible { opacity: 1; transform: none; }

        /* Field wrapper */
        .lf-field { display: flex; flex-direction: column; gap: 0.45rem; }

        .lf-label {
          font-size: 0.7rem;
          font-weight: 500;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: var(--text-muted);
          font-family: var(--font-display);
        }

        /* Override shadcn Input — force our dark theme */
        .login-root .lf-input-wrap { position: relative; }

        .login-root .lf-input-wrap input {
          width: 100%;
          background: var(--bg-input) !important;
          border: 1px solid var(--border) !important;
          border-radius: var(--radius-field) !important;
          color: var(--text) !important;
          font-family: var(--font-body) !important;
          font-size: 0.875rem !important;
          padding: 0.625rem 0.875rem !important;
          height: auto !important;
          line-height: 1.5 !important;
          outline: none !important;
          transition:
            border-color var(--transition),
            box-shadow var(--transition) !important;
          -webkit-appearance: none;
        }

        .login-root .lf-input-wrap input:focus {
          border-color: var(--border-focus) !important;
          box-shadow: 0 0 0 3px var(--gold-glow) !important;
        }

        .login-root .lf-input-wrap input::placeholder { color: #2e2e3a !important; }

        .login-root .lf-input-wrap input[data-has-toggle] {
          padding-right: 2.75rem !important;
        }

        /* Password toggle button */
        .pw-btn {
          position: absolute;
          right: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: var(--text-muted);
          padding: 0.2rem;
          display: flex;
          align-items: center;
          transition: color var(--transition);
          z-index: 2;
        }
        .pw-btn:hover { color: var(--gold); }
        .pw-btn:focus-visible {
          outline: 2px solid var(--gold);
          outline-offset: 2px;
          border-radius: 4px;
        }

        /* ── Error banner ── */
        .error-banner {
          display: flex;
          align-items: flex-start;
          gap: 0.6rem;
          background: var(--error-bg);
          border: 1px solid var(--error-border);
          border-radius: var(--radius-field);
          padding: 0.7rem 0.875rem;
          font-size: 0.8125rem;
          color: var(--error-text);
          line-height: 1.45;
          animation: errorSlide 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .error-banner svg { flex-shrink: 0; margin-top: 1px; }

        @keyframes errorSlide {
          from { opacity: 0; transform: translateY(-5px); }
          to   { opacity: 1; transform: none; }
        }

        /* ── Divider ── */
        .lf-divider {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin: 0.125rem 0;
        }
        .lf-divider-line { flex: 1; height: 1px; background: var(--border); }
        .lf-divider-label {
          font-size: 0.65rem;
          color: var(--text-dimmer);
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-family: var(--font-display);
          white-space: nowrap;
        }

        /* ── Submit button — override shadcn Button ── */
        .login-root .lf-btn {
          width: 100%;
          background: linear-gradient(135deg, #c9a84c 0%, #9e7828 100%) !important;
          color: #0d0d10 !important;
          border: none !important;
          border-radius: var(--radius-field) !important;
          font-family: var(--font-display) !important;
          font-size: 0.825rem !important;
          font-weight: 600 !important;
          letter-spacing: 0.06em !important;
          padding: 0.7rem 1rem !important;
          height: auto !important;
          cursor: pointer;
          box-shadow: 0 4px 18px var(--gold-mid);
          transition:
            opacity var(--transition),
            transform var(--transition),
            box-shadow var(--transition) !important;
          position: relative;
          overflow: hidden;
          margin-top: 0.25rem;
        }

        /* Shine overlay */
        .login-root .lf-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, rgba(255,255,255,0.18) 0%, transparent 60%);
          opacity: 0;
          transition: opacity var(--transition);
        }
        .login-root .lf-btn:hover:not(:disabled)::before { opacity: 1; }
        .login-root .lf-btn:hover:not(:disabled) {
          transform: translateY(-1px) !important;
          box-shadow: 0 8px 28px var(--gold-mid) !important;
        }
        .login-root .lf-btn:active:not(:disabled) { transform: none !important; }
        .login-root .lf-btn:disabled {
          opacity: 0.55 !important;
          cursor: not-allowed !important;
        }

        /* Loading spinner */
        .lf-spinner {
          display: inline-block;
          width: 13px; height: 13px;
          border: 2px solid rgba(13,13,16,0.3);
          border-top-color: #0d0d10;
          border-radius: 50%;
          animation: spin 0.55s linear infinite;
          margin-right: 0.5rem;
          vertical-align: text-bottom;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Footer ── */
        .login-footer {
          margin-top: 1.75rem;
          padding-top: 1.25rem;
          border-top: 1px solid var(--border);
          text-align: center;
          font-size: 0.7rem;
          color: var(--text-dimmer);
          letter-spacing: 0.05em;
          opacity: 0;
          transition: opacity 0.5s ease 0.5s;
        }
        .login-footer.is-visible { opacity: 1; }
      `}</style>

            {/* ── Page ──────────────────────────────────────────────────────────── */}
            <div className="login-root">
                <GridBackground />

                {/* ── Card ── */}
                <div className={cn("login-card", mounted && "is-visible")}>

                    {/* ── Header ── */}
                    <div className={cn("login-header", mounted && "is-visible")}>
                        <div className="login-icon-wrap" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                                <path d="M2 17l10 5 10-5" />
                                <path d="M2 12l10 5 10-5" />
                            </svg>
                        </div>
                        <h1 className="login-title">Welcome back</h1>
                        <p className="login-subtitle">Admin dashboard · Restricted access</p>
                    </div>

                    {/* ── Form ── */}
                    <Form
                        method="post"
                        className={cn("login-form", mounted && "is-visible")}
                        noValidate
                    >
                        {/* Error banner */}
                        {errorMessage && (
                            <div className="error-banner" role="alert" aria-live="assertive">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                                {errorMessage}
                            </div>
                        )}

                        {/* Email field */}
                        <div className="lf-field">
                            <Label htmlFor="email" className="lf-label">
                                Email address
                            </Label>
                            <div className="lf-input-wrap">
                                <Input
                                    ref={emailRef}
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="admin@example.com"
                                    required
                                    disabled={isSubmitting}
                                    aria-describedby={errorMessage ? "login-error" : undefined}
                                />
                            </div>
                        </div>

                        {/* Password field */}
                        <div className="lf-field">
                            <Label htmlFor="password" className="lf-label">
                                Password
                            </Label>
                            <div className="lf-input-wrap">
                                <Input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="current-password"
                                    placeholder="••••••••••••"
                                    required
                                    disabled={isSubmitting}
                                    data-has-toggle=""
                                />
                                <button
                                    type="button"
                                    className="pw-btn"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    tabIndex={-1}
                                >
                                    <EyeIcon open={showPassword} />
                                </button>
                            </div>
                        </div>

                        {/* Divider */}
                        <div className="lf-divider" aria-hidden="true">
                            <div className="lf-divider-line" />
                            <span className="lf-divider-label">secure · encrypted</span>
                            <div className="lf-divider-line" />
                        </div>

                        {/* Submit */}
                        <Button
                            type="submit"
                            className="lf-btn"
                            disabled={isSubmitting}
                            aria-busy={isSubmitting}
                        >
                            {isSubmitting
                                ? <><span className="lf-spinner" aria-hidden="true" />Signing in…</>
                                : "Sign in to Dashboard"
                            }
                        </Button>
                    </Form>

                    {/* ── Footer ── */}
                    <p className={cn("login-footer", mounted && "is-visible")}>
                        Unauthorised access to this system is prohibited and may be subject to legal action.
                    </p>
                </div>
            </div>
        </>
    );
}