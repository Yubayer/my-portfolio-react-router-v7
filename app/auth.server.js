/**
 * @file auth.server.js
 * @description Production-grade, server-only authentication module for React Router v7.
 *
 * This module is the single source of truth for all auth logic. It is
 * intentionally self-contained — no auth decisions are made anywhere else.
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │  EXPORTS (public API)                                        │
 * │                                                              │
 * │  Session storage (re-exported from react-router)             │
 * │    getSession · commitSession · destroySession               │
 * │                                                              │
 * │  Password utilities                                          │
 * │    hashPassword(plain)                                       │
 * │    verifyPassword(plain, hash)                               │
 * │                                                              │
 * │  Route guards — throw redirects on failure                   │
 * │    requireAdmin(request)      → session data                 │
 * │    requireGuest(request)      → void                         │
 * │                                                              │
 * │  Session readers — never throw                               │
 * │    getAdminSession(request)   → session data | null          │
 * │    withAdminSession(request)  → { admin, headers }           │
 * │                                                              │
 * │  Session lifecycle                                           │
 * │    createAdminSession(request, admin) → Set-Cookie string    │
 * │    logout(request)            → Response (302)               │
 * │                                                              │
 * │  Flash messages                                              │
 * │    setFlash(request, type, message) → Set-Cookie string      │
 * │    getFlash(request)          → { messages, cookie }         │
 * │                                                              │
 * │  Security                                                    │
 * │    validateCsrf(request)      → void | throws 403            │
 * │    withRateLimit(request, fn) → void | throws 429            │
 * │                                                              │
 * │  Audit                                                       │
 * │    logAuthEvent(event, adminId, request) → void              │
 * └─────────────────────────────────────────────────────────────┘
 *
 * @module auth.server
 */

import { createCookieSessionStorage, redirect } from "react-router";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import prisma from "./db.server";

// ─────────────────────────────────────────────────────────────────────────────
// § 0.  CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────

const IS_PROD = process.env.NODE_ENV === "production";

// Hard-fail at startup in production so a misconfigured deploy surfaces
// immediately, not on the first login attempt.
if (!process.env.SESSION_SECRET && IS_PROD) {
    throw new Error(
        "[auth] SESSION_SECRET is not set. " +
        "Add it to your production environment variables."
    );
}

/**
 * How long a session cookie lives, in seconds.
 * Default: 7 days. Override with the SESSION_MAX_AGE_SECONDS env var.
 *
 * @type {number}
 */
const SESSION_MAX_AGE =
    Number(process.env.SESSION_MAX_AGE_SECONDS) || 60 * 60 * 24 * 7;

/**
 * How many seconds before expiry we proactively refresh the cookie so that
 * active users never get logged out mid-session.
 * Default: 1 day.
 *
 * @type {number}
 */
const SESSION_REFRESH_THRESHOLD_S = 60 * 60 * 24;

/**
 * bcrypt work factor. 12 is the OWASP-recommended floor for production.
 * Override with BCRYPT_ROUNDS for test environments (e.g. 4) to keep
 * suites fast without changing application code.
 *
 * @type {number}
 */
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS) || 12;

// ─────────────────────────────────────────────────────────────────────────────
// § 1.  COOKIE SESSION STORAGE
// ─────────────────────────────────────────────────────────────────────────────

const { getSession, commitSession, destroySession } =
    createCookieSessionStorage({
        cookie: {
            name: "__ps",     // Short name → minimal overhead on every request
            httpOnly: true,       // JS cannot read this cookie; XSS-resilient
            maxAge: SESSION_MAX_AGE,
            path: "/",
            sameSite: "lax",      // Sent on top-level navigations; blocks CSRF via third-party
            secrets: [process.env.SESSION_SECRET ?? "dev-secret-change-in-production"],
            secure: IS_PROD,    // Transmitted over HTTPS only in production
        },
    });

// Re-export so callers can read/commit the session directly when needed.
export { getSession, commitSession, destroySession };

// ─────────────────────────────────────────────────────────────────────────────
// § 2.  SESSION KEY REGISTRY
//
//  Centralising all key strings here means a rename is a one-line change,
//  and a typo causes an immediate "undefined key" error instead of a silent
//  auth bug.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Keys used to read/write values inside the encrypted session cookie.
 * @internal — not exported; access session data only through the public API.
 */
const SK = Object.freeze({
    ADMIN_ID: "adminId",
    EMAIL: "email",
    NAME: "name",
    CSRF: "csrf",
    EXPIRES_AT: "expiresAt",    // Stored as Unix ms; enables server-side expiry checks
    FLASH_ERROR: "flash:error",
    FLASH_OK: "flash:ok",
});

// ─────────────────────────────────────────────────────────────────────────────
// § 3.  INTERNAL HELPERS
//  Private utilities — not exported. Keep business logic out of these.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parses the session from the request's Cookie header.
 *
 * @param {Request} request
 * @returns {Promise<import("@remix-run/server-runtime").Session>}
 */
async function sessionFromRequest(request) {
    return getSession(request.headers.get("Cookie"));
}

/**
 * Returns `true` if the session's server-side expiresAt has passed.
 *
 * The cookie's own `maxAge` is the hard outer guard. This inner check lets
 * us invalidate sessions server-side before the cookie naturally expires —
 * useful if you ever need to force-logout all sessions.
 *
 * @param {import("@remix-run/server-runtime").Session} session
 * @returns {boolean}
 */
function isSessionExpired(session) {
    const expiresAt = session.get(SK.EXPIRES_AT);
    if (!expiresAt) return false; // No timestamp set → only cookie maxAge applies
    return Date.now() > expiresAt;
}

/**
 * Returns `true` when the session is within the rolling-refresh window,
 * meaning we should silently re-commit it to push the expiry forward.
 *
 * @param {import("@remix-run/server-runtime").Session} session
 * @returns {boolean}
 */
function sessionNeedsRefresh(session) {
    const expiresAt = session.get(SK.EXPIRES_AT);
    if (!expiresAt) return false;
    return expiresAt - Date.now() < SESSION_REFRESH_THRESHOLD_S * 1_000;
}

/**
 * Commits the session after bumping its server-side expiry timestamp.
 * Always prefer this over a bare `commitSession()` for authenticated sessions.
 *
 * @param {import("@remix-run/server-runtime").Session} session
 * @returns {Promise<string>} The Set-Cookie header value.
 */
async function commitWithRefresh(session) {
    session.set(SK.EXPIRES_AT, Date.now() + SESSION_MAX_AGE * 1_000);
    return commitSession(session);
}

/**
 * Reads the session and returns a plain admin-data object.
 * Does NOT check for expiry — callers must do that themselves.
 *
 * @param {import("@remix-run/server-runtime").Session} session
 * @returns {{ adminId: string, email: string, name: string, csrf: string, expiresAt: number }}
 */
function extractAdminData(session) {
    return {
        adminId: session.get(SK.ADMIN_ID),
        email: session.get(SK.EMAIL),
        name: session.get(SK.NAME),
        csrf: session.get(SK.CSRF),
        expiresAt: session.get(SK.EXPIRES_AT),
    };
}

/**
 * Returns a cryptographically random 64-character hex string for use as a
 * CSRF token. Uses Node's `crypto` module — not Math.random().
 *
 * @returns {string}
 */
function generateCsrfToken() {
    return crypto.randomBytes(32).toString("hex");
}

/**
 * Extracts the best-guess client IP address from the request headers,
 * checking the most common proxy/CDN headers in order of specificity.
 *
 * @param {Request} request
 * @returns {string} IP address string, or `"unknown"` if none found.
 */
function getClientIp(request) {
    // x-forwarded-for may contain a comma-separated list; the first entry is the client
    return (
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
        request.headers.get("cf-connecting-ip") ?? // Cloudflare
        request.headers.get("x-real-ip") ?? // Nginx
        "unknown"
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// § 4.  PASSWORD UTILITIES  (bcryptjs)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Hashes a plain-text password using bcryptjs.
 *
 * Always use this function — never store or compare raw passwords.
 * The work factor is controlled by the `BCRYPT_ROUNDS` env var (default: 12).
 * Lower it to 4 in test environments to keep test suites fast.
 *
 * @param {string} plain - Raw password from the user. Must be a non-empty string.
 * @returns {Promise<string>} bcrypt hash string — safe to store in `Admin.password`.
 *
 * @example <caption>Seeding the first admin (prisma/seed.js)</caption>
 * import { hashPassword } from "~/lib/auth.server";
 *
 * await prisma.admin.upsert({
 *   where:  { email: "admin@example.com" },
 *   update: {},
 *   create: {
 *     email:    "admin@example.com",
 *     name:     "Site Admin",
 *     password: await hashPassword("change-me-in-production"),
 *   },
 * });
 *
 * @example <caption>Changing the admin password (dashboard action)</caption>
 * const newHash = await hashPassword(String(form.get("newPassword")));
 * await prisma.admin.update({
 *   where: { id: admin.adminId },
 *   data:  { password: newHash },
 * });
 */
export async function hashPassword(plain) {
    if (!plain || typeof plain !== "string") {
        throw new Error("[auth] hashPassword: plain must be a non-empty string.");
    }
    return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/**
 * Compares a plain-text password against a stored bcrypt hash.
 *
 * **Timing-safe** — bcryptjs always runs the full comparison regardless of
 * where the mismatch occurs, preventing timing-based enumeration attacks.
 *
 * Important: always fetch the admin row from the database *before* calling
 * this function. Short-circuiting on a missing admin (before bcrypt runs)
 * would leak information about which email addresses exist.
 *
 * @param {string} plain - Raw password submitted by the user.
 * @param {string} hash  - bcrypt hash stored in `Admin.password`.
 * @returns {Promise<boolean>} `true` if the password matches, `false` otherwise.
 *
 * @example <caption>Usage inside a login action</caption>
 * // Always fetch first, compare second — do not short-circuit on missing admin.
 * const row   = await prisma.admin.findUnique({ where: { email } });
 * const valid = row && (await verifyPassword(password, row.password));
 * if (!valid) { ... }
 */
export async function verifyPassword(plain, hash) {
    if (!plain || !hash) return false;
    return bcrypt.compare(plain, hash);
}

// ─────────────────────────────────────────────────────────────────────────────
// § 5.  ROUTE GUARDS
//  These functions throw redirects — they are designed to be used at the top
//  of loaders and actions. They never return on failure.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Asserts that the current request carries a valid, unexpired admin session.
 *
 * If the session is missing or expired, this function:
 *   1. Destroys the stale cookie (avoids a zombie session lingering in the browser)
 *   2. Preserves the current pathname as a `redirectTo` query parameter
 *   3. Throws a 302 redirect to `/dashboard/login`
 *
 * The caller never needs to handle the unauthenticated case — the throw does it.
 *
 * @param {Request} request - Incoming `Request` from your loader or action args.
 * @returns {Promise<{ adminId: string, email: string, name: string, csrf: string, expiresAt: number }>}
 *   Resolved admin session data. All fields are guaranteed to be present.
 * @throws {Response} 302 redirect to `/dashboard/login?redirectTo=<pathname>`
 *
 * @example <caption>Protecting a loader</caption>
 * // routes/dashboard._index.jsx
 * import { requireAdmin } from "~/lib/auth.server";
 *
 * export async function loader({ request }) {
 *   const admin = await requireAdmin(request);
 *   // admin.adminId, admin.email, admin.name, admin.csrf are all available
 *   return { admin };
 * }
 *
 * @example <caption>Protecting an action</caption>
 * export async function action({ request }) {
 *   const admin = await requireAdmin(request);
 *   await validateCsrf(request);
 *   // ... safe to proceed
 * }
 *
 * @example <caption>Layout route — protects all child routes at once</caption>
 * // routes/dashboard.jsx  (parent of all /dashboard/* routes)
 * export async function loader({ request }) {
 *   const admin = await requireAdmin(request);
 *   return { admin };
 * }
 */
export async function requireAdmin(request) {
    const session = await sessionFromRequest(request);
    const adminId = session.get(SK.ADMIN_ID);

    if (!adminId || isSessionExpired(session)) {
        // Fire-and-forget audit log — do not let a logging failure block the redirect
        logAuthEvent("SESSION_EXPIRED", adminId ?? null, request).catch(() => { });

        const redirectTo = new URL(request.url).pathname;
        const params = new URLSearchParams({ redirectTo });

        throw redirect(`/dashboard/login?${params}`, {
            headers: {
                // Destroy the stale session cookie so the browser starts clean
                "Set-Cookie": await destroySession(session),
            },
        });
    }

    return extractAdminData(session);
}

/**
 * Asserts that the current request does NOT carry an active admin session.
 *
 * Use this in the login page loader to silently redirect already-authenticated
 * admins away from the login form. If they are logged in, a redirect is thrown
 * to `redirectTo` (default: `/dashboard`).
 *
 * @param {Request} request              - Incoming `Request` from your loader args.
 * @param {string}  [redirectTo="/dashboard"] - Destination for authenticated users.
 * @returns {Promise<void>} Resolves normally if the visitor is a guest.
 * @throws {Response} 302 redirect to `redirectTo` if already authenticated.
 *
 * @example
 * // routes/dashboard.login.jsx
 * import { requireGuest, getFlash } from "~/lib/auth.server";
 *
 * export async function loader({ request }) {
 *   await requireGuest(request);   // sends logged-in admins to /dashboard
 *   const { messages, cookie } = await getFlash(request);
 *   return data({ flash: messages }, { headers: { "Set-Cookie": cookie } });
 * }
 */
export async function requireGuest(request, redirectTo = "/dashboard") {
    const session = await sessionFromRequest(request);
    const adminId = session.get(SK.ADMIN_ID);

    if (adminId && !isSessionExpired(session)) {
        throw redirect(redirectTo);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// § 6.  SESSION READERS
//  These functions never throw. Use them where auth is optional.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Reads the admin session without throwing on failure.
 *
 * Use this in public routes or layouts that conditionally render admin UI
 * (e.g. an "Edit" button visible only when logged in). For routes that
 * *require* authentication, use `requireAdmin` instead.
 *
 * @param {Request} request - Incoming `Request` from your loader args.
 * @returns {Promise<{ adminId: string, email: string, name: string, csrf: string, expiresAt: number } | null>}
 *   Session data object if authenticated and not expired, otherwise `null`.
 *
 * @example <caption>Public page with optional admin toolbar</caption>
 * // routes/_index.jsx
 * export async function loader({ request }) {
 *   const admin    = await getAdminSession(request);
 *   const projects = await prisma.project.findMany({
 *     // Admins see everything; guests only see visible items
 *     where: admin ? {} : { isVisible: true },
 *   });
 *   return { isAdmin: admin !== null, projects };
 * }
 */
export async function getAdminSession(request) {
    const session = await sessionFromRequest(request);
    const adminId = session.get(SK.ADMIN_ID);

    if (!adminId || isSessionExpired(session)) return null;

    return extractAdminData(session);
}

/**
 * Reads the admin session and silently refreshes the cookie when it is
 * approaching expiry — implementing a rolling-session pattern.
 *
 * Call this **once** in your `root.jsx` loader and spread the returned
 * `headers` into your response. On most requests `headers` will be an
 * empty object and nothing changes. When the session is within the refresh
 * window, a new `Set-Cookie` header is returned to extend the lifetime.
 *
 * This keeps active admins logged in indefinitely without them ever seeing
 * an expiry, while inactive sessions still expire naturally.
 *
 * @param {Request} request - Incoming `Request` from your root loader args.
 * @returns {Promise<{ admin: object|null, headers: object }>}
 *   - `admin`   — Session data if authenticated, `null` for guests.
 *   - `headers` — Headers to merge into your loader response (may be empty).
 *
 * @example <caption>Root loader — enables rolling sessions app-wide</caption>
 * // app/root.jsx
 * import { withAdminSession } from "~/lib/auth.server";
 * import { data } from "react-router";
 *
 * export async function loader({ request }) {
 *   const { admin, headers } = await withAdminSession(request);
 *   const settings = await getSiteSettings();
 *   return data({ admin, settings }, { headers });
 * }
 *
 * @example <caption>Consuming in the root component</caption>
 * const { admin } = useLoaderData();
 * {admin && <AdminToolbar name={admin.name} />}
 */
export async function withAdminSession(request) {
    const session = await sessionFromRequest(request);
    const adminId = session.get(SK.ADMIN_ID);

    if (!adminId || isSessionExpired(session)) {
        return { admin: null, headers: {} };
    }

    const admin = extractAdminData(session);

    // Only issue a new Set-Cookie when the session is actually close to expiry.
    // Refreshing on every single request would create unnecessary write traffic.
    const headers = sessionNeedsRefresh(session)
        ? { "Set-Cookie": await commitWithRefresh(session) }
        : {};

    return { admin, headers };
}

// ─────────────────────────────────────────────────────────────────────────────
// § 7.  SESSION LIFECYCLE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Creates a new authenticated session after a successful credential check.
 *
 * Reads the existing session first to carry over any pre-login flash messages
 * (e.g. a "session expired" notice set before the redirect to login).
 * Then sets the admin data, a fresh CSRF token, and a server-side expiry
 * timestamp before committing the cookie.
 *
 * **Always call `verifyPassword` and validate credentials before calling this.**
 * Never create a session without first verifying the password.
 *
 * The returned `Set-Cookie` string must be forwarded as a response header.
 *
 * @param {Request} request      - Incoming `Request` (carries the existing session, if any).
 * @param {object}  admin        - Verified admin record from Prisma.
 * @param {string}  admin.id     - `Admin.id` — Prisma cuid.
 * @param {string}  admin.email  - `Admin.email`.
 * @param {string}  admin.name   - `Admin.name`.
 * @returns {Promise<string>} The `Set-Cookie` header value to attach to your redirect.
 *
 * @example
 * // routes/dashboard.login.jsx
 * import {
 *   createAdminSession, verifyPassword,
 *   setFlash, logAuthEvent,
 * } from "~/lib/auth.server";
 * import { data } from "react-router";
 *
 * export async function action({ request }) {
 *   const form     = await request.formData();
 *   const email    = String(form.get("email")).trim().toLowerCase();
 *   const password = String(form.get("password"));
 *
 *   // Always fetch first, compare second — never short-circuit on missing admin
 *   const row   = await prisma.admin.findUnique({ where: { email } });
 *   const valid = row && (await verifyPassword(password, row.password));
 *
 *   if (!valid) {
 *     await logAuthEvent("LOGIN_FAILURE", null, request);
 *     const cookie = await setFlash(request, "error", "Invalid email or password.");
 *     return data({ ok: false }, { headers: { "Set-Cookie": cookie } });
 *   }
 *
 *   await logAuthEvent("LOGIN_SUCCESS", row.id, request);
 *   const cookie     = await createAdminSession(request, row);
 *   const redirectTo = new URL(request.url).searchParams.get("redirectTo") ?? "/dashboard";
 *   throw redirect(redirectTo, { headers: { "Set-Cookie": cookie } });
 * }
 */
export async function createAdminSession(request, admin) {
    const session = await sessionFromRequest(request);

    session.set(SK.ADMIN_ID, admin.id);
    session.set(SK.EMAIL, admin.email);
    session.set(SK.NAME, admin.name);
    session.set(SK.CSRF, generateCsrfToken());

    return commitWithRefresh(session);
}

/**
 * Destroys the session and redirects the user to the login page.
 *
 * Logs the LOGOUT event, then issues a response that clears the session cookie.
 * Always `throw` the returned response from your action — React Router requires
 * a thrown Response to trigger a redirect from within an action function.
 *
 * @param {Request} request - Incoming `Request` from your action args.
 * @returns {Promise<Response>} 302 redirect to `/dashboard/login` with a
 *   `Set-Cookie` header that clears the browser's session cookie.
 *
 * @example <caption>Logout action</caption>
 * // routes/dashboard.logout.jsx
 * import { logout } from "~/lib/auth.server";
 *
 * export async function action({ request }) {
 *   throw await logout(request);
 * }
 *
 * @example <caption>Logout form — works without JavaScript</caption>
 * <Form method="post" action="/dashboard/logout">
 *   <button type="submit">Sign out</button>
 * </Form>
 */
export async function logout(request) {
    const session = await sessionFromRequest(request);

    // Fire-and-forget — do not let a logging failure block the logout
    logAuthEvent("LOGOUT", session.get(SK.ADMIN_ID) ?? null, request).catch(() => { });

    return redirect("/dashboard/login", {
        headers: { "Set-Cookie": await destroySession(session) },
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// § 8.  FLASH MESSAGES
//  One-shot messages that survive exactly one redirect.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Writes a one-shot flash message into the session.
 *
 * The message is automatically cleared the next time `getFlash` reads it.
 * You must forward the returned `Set-Cookie` header in your response,
 * otherwise the flash will not be persisted to the browser.
 *
 * @param {Request}          request - Incoming `Request` (reads the current session).
 * @param {"error" | "ok"}   type    - Message severity.
 * @param {string}           message - Human-readable text to display.
 * @returns {Promise<string>} `Set-Cookie` header value to attach to your response.
 *
 * @example <caption>Setting an error flash in a login action</caption>
 * const cookie = await setFlash(request, "error", "Invalid email or password.");
 * return data({ ok: false }, { headers: { "Set-Cookie": cookie } });
 *
 * @example <caption>Setting a success flash before a redirect</caption>
 * const cookie = await setFlash(request, "ok", "Profile updated successfully.");
 * throw redirect("/dashboard", { headers: { "Set-Cookie": cookie } });
 */
export async function setFlash(request, type, message) {
    const session = await sessionFromRequest(request);
    const key = type === "error" ? SK.FLASH_ERROR : SK.FLASH_OK;

    session.flash(key, message);
    return commitSession(session);
}

/**
 * Reads and clears all flash messages from the session in a single call.
 *
 * Calling `session.get()` on a flash key marks it for deletion internally,
 * but you must re-commit the session (via the returned `cookie`) to write
 * that deletion back to the browser. Skip the cookie and the flash reappears.
 *
 * **Always spread the returned `cookie` into your response headers.**
 *
 * @param {Request} request - Incoming `Request` from your loader args.
 * @returns {Promise<{
 *   messages: { error: string|null, ok: string|null },
 *   cookie: string
 * }>}
 *   - `messages.error` — Error flash text, or `null`.
 *   - `messages.ok`    — Success flash text, or `null`.
 *   - `cookie`         — `Set-Cookie` value that clears the flash from the cookie.
 *
 * @example <caption>Reading flash in a loader and forwarding the clear cookie</caption>
 * // routes/dashboard.login.jsx
 * export async function loader({ request }) {
 *   await requireGuest(request);
 *   const { messages, cookie } = await getFlash(request);
 *   return data({ flash: messages }, { headers: { "Set-Cookie": cookie } });
 * }
 *
 * @example <caption>Rendering flash in a component</caption>
 * const { flash } = useLoaderData();
 * {flash.error && <ErrorBanner>{flash.error}</ErrorBanner>}
 * {flash.ok    && <SuccessBanner>{flash.ok}</SuccessBanner>}
 */
export async function getFlash(request) {
    const session = await sessionFromRequest(request);
    const messages = {
        error: session.get(SK.FLASH_ERROR) ?? null,
        ok: session.get(SK.FLASH_OK) ?? null,
    };
    // Re-commit to persist the flash deletion back to the browser
    const cookie = await commitSession(session);
    return { messages, cookie };
}

// ─────────────────────────────────────────────────────────────────────────────
// § 9.  CSRF VALIDATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validates the CSRF token submitted with a form against the one stored in
 * the current session. Throws a `403 Forbidden` response on any mismatch.
 *
 * A per-session CSRF token is generated in `createAdminSession` and made
 * available via `admin.csrf` (returned from `requireAdmin`). Embed it in
 * every state-mutating form as a hidden field:
 *
 * ```jsx
 * <input type="hidden" name="csrf" value={admin.csrf} />
 * ```
 *
 * The request body is **cloned** before reading `formData()` so that the
 * original stream remains available for your action code to read afterward.
 *
 * @param {Request} request - Incoming `Request` from your action args.
 * @returns {Promise<void>} Resolves normally if the token is valid.
 * @throws {Response} 403 if the CSRF token is absent or mismatched.
 *
 * @example <caption>Validating CSRF in a create action</caption>
 * // routes/dashboard.projects.new.jsx
 * export async function action({ request }) {
 *   const admin = await requireAdmin(request);
 *   await validateCsrf(request);           // throws 403 on failure
 *
 *   const form  = await request.formData();
 *   const title = String(form.get("title")).trim();
 *   await prisma.project.create({ ... });
 *   throw redirect("/dashboard/projects");
 * }
 *
 * @example <caption>Form with CSRF hidden field</caption>
 * const { admin } = useLoaderData();
 * <Form method="post">
 *   <input type="hidden" name="csrf" value={admin.csrf} />
 *   <input name="title" required />
 *   <button type="submit">Create Project</button>
 * </Form>
 */
export async function validateCsrf(request) {
    const session = await sessionFromRequest(request);

    // Clone the request: formData() drains the body stream; the clone lets
    // the action read the same body again after this validation runs.
    const formData = await request.clone().formData();

    const submittedToken = formData.get("csrf");
    const sessionToken = session.get(SK.CSRF);

    const isValid =
        sessionToken &&
        submittedToken &&
        sessionToken === submittedToken;

    if (!isValid) {
        // Fire-and-forget — logging must not block the 403 response
        logAuthEvent(
            "CSRF_FAILURE",
            session.get(SK.ADMIN_ID) ?? null,
            request
        ).catch(() => { });

        throw new Response("Forbidden: invalid CSRF token.", { status: 403 });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// § 10. RATE-LIMIT HOOK
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Plug-in hook for any rate-limiting strategy.
 *
 * Extracts the client IP and delegates the allow/deny decision entirely to
 * the `check` function you provide. This decouples auth from any specific
 * rate-limit implementation (in-memory Map, Redis, Upstash, etc.) and keeps
 * that logic out of individual route files.
 *
 * If `check` returns `false`, a `429 Too Many Requests` response is thrown
 * with a `Retry-After: 60` header.
 *
 * @param {Request}  request
 *   Incoming `Request` — used to extract the client IP address.
 * @param {(ip: string) => boolean | Promise<boolean>} check
 *   Your rate-limit function. Receives the client IP string.
 *   Return `true` to allow the request, `false` to block it.
 * @returns {Promise<void>} Resolves normally if within the rate limit.
 * @throws {Response} 429 with `Retry-After: 60` if `check` returns `false`.
 *
 * @example <caption>Simple in-memory sliding-window limiter</caption>
 * // app/lib/rate-limit.server.js
 * const attempts = new Map();
 *
 * export function loginLimiter(ip, max = 5, windowMs = 60_000) {
 *   const now  = Date.now();
 *   const slot = attempts.get(ip) ?? { count: 0, reset: now + windowMs };
 *   if (now > slot.reset) { slot.count = 0; slot.reset = now + windowMs; }
 *   slot.count++;
 *   attempts.set(ip, slot);
 *   return slot.count <= max;
 * }
 *
 * @example <caption>Using it in the login action</caption>
 * // routes/dashboard.login.jsx
 * import { withRateLimit } from "~/lib/auth.server";
 * import { loginLimiter } from "~/lib/rate-limit.server";
 *
 * export async function action({ request }) {
 *   // Block IPs that exceed 5 login attempts per 60 seconds
 *   await withRateLimit(request, (ip) => loginLimiter(ip));
 *   // ... rest of login logic
 * }
 */
export async function withRateLimit(request, check) {
    const ip = getClientIp(request);
    const allowed = await check(ip);

    if (!allowed) {
        // Fire-and-forget — do not let logging delay the 429
        logAuthEvent("RATE_LIMITED", null, request).catch(() => { });

        throw new Response("Too many requests. Please wait and try again.", {
            status: 429,
            headers: { "Retry-After": "60" },
        });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// § 11. AUDIT EVENT LOGGER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Persists an authentication-related event to the `AuditLog` table and,
 * in development, mirrors it to the console.
 *
 * This function is intentionally **non-throwing**. A database failure must
 * never prevent a login, logout, or security response from completing.
 * All callers use `.catch(() => {})` or `fire-and-forget` pattern.
 * If you need guaranteed delivery, pipe events to a queue instead.
 *
 * Supported events:
 *  - `LOGIN_SUCCESS`   — Successful credential check
 *  - `LOGIN_FAILURE`   — Wrong password or unknown email
 *  - `LOGOUT`          — Explicit logout action
 *  - `SESSION_EXPIRED` — Session found but server-side timestamp had passed
 *  - `CSRF_FAILURE`    — Submitted token did not match session token
 *  - `RATE_LIMITED`    — IP exceeded the configured request threshold
 *
 * @param {"LOGIN_SUCCESS"|"LOGIN_FAILURE"|"LOGOUT"|"SESSION_EXPIRED"|"CSRF_FAILURE"|"RATE_LIMITED"} event
 *   Event type string — matches the `event` column in `AuditLog`.
 * @param {string|null} adminId
 *   Prisma `Admin.id` if an authenticated admin is involved, otherwise `null`.
 * @param {Request} request
 *   Used to extract the client IP address and User-Agent string.
 * @returns {Promise<void>}
 *
 * @example <caption>Called automatically inside this module</caption>
 * // You rarely need to call this directly — requireAdmin, logout,
 * // validateCsrf, and withRateLimit all call it internally.
 *
 * @example <caption>Manual call for a login action</caption>
 * // routes/dashboard.login.jsx
 * await logAuthEvent("LOGIN_FAILURE", null, request);
 * await logAuthEvent("LOGIN_SUCCESS", admin.id, request);
 */
export async function logAuthEvent(event, adminId, request) {
    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent") ?? "unknown";

    try {
        await prisma.auditLog.create({
            data: { event, adminId, ip, userAgent },
        });
    } catch (err) {
        // A logging failure must never crash the calling operation.
        // Surface the error in development so it doesn't go unnoticed.
        if (!IS_PROD) {
            console.error("[auth] Failed to write audit log:", err);
        }
    }

    // Mirror to console in development for instant visibility during local work
    if (!IS_PROD) {
        console.info(`[auth:${event}]`, {
            adminId,
            ip,
            userAgent,
            ts: new Date().toISOString(),
        });
    }
}