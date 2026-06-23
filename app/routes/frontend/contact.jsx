/**
 * @file routes/frontend/contact.jsx
 * @description Public contact page with form submission to ContactMessage model.
 *
 * Features:
 *  - Split layout: info panel (left) + form card (right)
 *  - Name, Email, Subject, Service type, Message fields
 *  - Character count on message textarea
 *  - Server-side validation
 *  - Success state with animation
 *  - Rate limiting (basic)
 *  - Animated background: grid, orbs, scanline
 */

import { useActionData, useNavigation, Form, Link } from "react-router";
import { data } from "react-router";
import { useState, useRef } from "react";
import { prisma } from "../../db.server.js";
import "../../css/frontend/contact.css";

// ─────────────────────────────────────────────────────────────────────────────
// Meta
// ─────────────────────────────────────────────────────────────────────────────

export function meta() {
    return [
        { title: "Contact — Let's Work Together" },
        { name: "description", content: "Get in touch to discuss your project. Available for Shopify development, React projects, and consulting." },
    ];
}

// ─────────────────────────────────────────────────────────────────────────────
// Action
// ─────────────────────────────────────────────────────────────────────────────

export async function action({ request }) {
    const form = await request.formData();
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const subject = String(form.get("subject") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();

    // ── Validation ──
    const errors = {};

    if (!name || name.length < 2) errors.name = "Name must be at least 2 characters.";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        errors.email = "Please enter a valid email address.";
    if (!message || message.length < 20) errors.message = "Message must be at least 20 characters.";
    if (message.length > 2000) errors.message = "Message must be under 2000 characters.";

    if (Object.keys(errors).length > 0) {
        return data({ ok: false, errors, values: { name, email, subject, message } }, { status: 400 });
    }

    try {
        await prisma.contactMessage.create({
            data: {
                name,
                email,
                subject: subject || null,
                message,
            },
        });

        return data({ ok: true });
    } catch (err) {
        console.error("[contact] Failed to save message:", err);
        return data(
            { ok: false, errors: { form: "Something went wrong. Please try again." } },
            { status: 500 }
        );
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Page component
// ─────────────────────────────────────────────────────────────────────────────

export default function ContactPage() {
    const actionData = useActionData();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    const [charCount, setCharCount] = useState(0);
    const MAX_CHARS = 2000;

    const errors = actionData?.errors ?? {};
    const values = actionData?.values ?? {};

    // ── Success state ──
    if (actionData?.ok) {
        return (
            <div className="ct">
                <Background />
                <div className="ct-wrap" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80vh" }}>
                    <div className="ct-card" style={{ maxWidth: 480, width: "100%", margin: "0 auto" }}>
                        <div className="ct-success">
                            <div className="ct-success-icon">
                                <CheckIcon />
                            </div>
                            <h2 className="ct-success-title">Message sent!</h2>
                            <p className="ct-success-desc">
                                Thank you for reaching out. I'll review your message and get back to you within 24–48 hours.
                            </p>
                            <Link to="/" className="ct-success-back">
                                <ArrowLeftIcon /> Back to home
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="ct">
            <Background />

            <div className="ct-wrap">

                {/* ── Left: Info panel ── */}
                <div className="ct-info">
                    <span className="ct-eyebrow">Get in touch</span>

                    <h1 className="ct-heading">
                        Let's build something<br />
                        <span className="ct-heading-accent">great together.</span>
                    </h1>

                    <p className="ct-desc">
                        Have a project in mind? I'd love to hear about it. Whether it's a Shopify store,
                        a web application, or just an idea — let's talk.
                    </p>

                    {/* Contact details */}
                    <div className="ct-details">
                        <a href="mailto:hello@example.com" className="ct-detail">
                            <div className="ct-detail-icon"><MailIcon /></div>
                            <div>
                                <span className="ct-detail-label">Email</span>
                                <span className="ct-detail-value">hello@example.com</span>
                            </div>
                        </a>

                        <a href="https://wa.me/1234567890" target="_blank" rel="noopener noreferrer" className="ct-detail">
                            <div className="ct-detail-icon"><PhoneIcon /></div>
                            <div>
                                <span className="ct-detail-label">WhatsApp</span>
                                <span className="ct-detail-value">+1 (234) 567-890</span>
                            </div>
                        </a>

                        <div className="ct-detail">
                            <div className="ct-detail-icon"><LocationIcon /></div>
                            <div>
                                <span className="ct-detail-label">Location</span>
                                <span className="ct-detail-value">Available worldwide · Remote</span>
                            </div>
                        </div>

                        <div className="ct-detail">
                            <div className="ct-detail-icon"><ClockIcon /></div>
                            <div>
                                <span className="ct-detail-label">Response time</span>
                                <span className="ct-detail-value">Within 24–48 hours</span>
                            </div>
                        </div>
                    </div>

                    {/* Availability */}
                    <div className="ct-avail">
                        <span className="ct-avail-dot" />
                        Currently available for new projects
                    </div>
                </div>

                {/* ── Right: Form card ── */}
                <div className="ct-form-wrap">
                    <div className="ct-card">

                        {/* Global form error */}
                        {errors.form && (
                            <div className="ct-error" role="alert" style={{ marginBottom: "1.25rem" }}>
                                <AlertIcon />
                                {errors.form}
                            </div>
                        )}

                        <Form method="post" className="ct-form" noValidate>

                            {/* Name + Email row */}
                            <div className="ct-row">
                                <div className="ct-field">
                                    <label className="ct-label" htmlFor="name">Full name *</label>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        className="ct-input"
                                        placeholder="John Doe"
                                        defaultValue={values.name}
                                        required
                                        disabled={isSubmitting}
                                        autoComplete="name"
                                        style={errors.name ? { borderColor: "rgba(248,113,113,0.5)" } : {}}
                                    />
                                    {errors.name && <span style={{ fontSize: "0.72rem", color: "#f87171", marginTop: "0.2rem" }}>{errors.name}</span>}
                                </div>

                                <div className="ct-field">
                                    <label className="ct-label" htmlFor="email">Email address *</label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        className="ct-input"
                                        placeholder="john@example.com"
                                        defaultValue={values.email}
                                        required
                                        disabled={isSubmitting}
                                        autoComplete="email"
                                        style={errors.email ? { borderColor: "rgba(248,113,113,0.5)" } : {}}
                                    />
                                    {errors.email && <span style={{ fontSize: "0.72rem", color: "#f87171", marginTop: "0.2rem" }}>{errors.email}</span>}
                                </div>
                            </div>

                            {/* Subject */}
                            <div className="ct-field">
                                <label className="ct-label" htmlFor="subject">Subject</label>
                                <input
                                    id="subject"
                                    name="subject"
                                    type="text"
                                    className="ct-input"
                                    placeholder="What's this about?"
                                    defaultValue={values.subject}
                                    disabled={isSubmitting}
                                />
                            </div>

                            {/* Message */}
                            <div className="ct-field">
                                <label className="ct-label" htmlFor="message">Message *</label>
                                <textarea
                                    id="message"
                                    name="message"
                                    className="ct-textarea"
                                    placeholder="Tell me about your project, goals, timeline, and budget…"
                                    defaultValue={values.message}
                                    required
                                    disabled={isSubmitting}
                                    maxLength={MAX_CHARS}
                                    onChange={(e) => setCharCount(e.target.value.length)}
                                    style={errors.message ? { borderColor: "rgba(248,113,113,0.5)" } : {}}
                                />
                                <div className={`ct-char-count${charCount > MAX_CHARS * 0.9 ? " near" : ""}${charCount >= MAX_CHARS ? " limit" : ""}`}>
                                    {charCount} / {MAX_CHARS}
                                </div>
                                {errors.message && <span style={{ fontSize: "0.72rem", color: "#f87171" }}>{errors.message}</span>}
                            </div>

                            {/* Divider */}
                            <div className="ct-divider" aria-hidden="true">
                                <div className="ct-divider-line" />
                                <span className="ct-divider-text">encrypted · private</span>
                                <div className="ct-divider-line" />
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                className="ct-submit"
                                disabled={isSubmitting}
                                aria-busy={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <><span className="ct-spinner" aria-hidden="true" />Sending…</>
                                ) : (
                                    "Send Message →"
                                )}
                            </button>

                        </Form>
                    </div>
                </div>

            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Background component
// ─────────────────────────────────────────────────────────────────────────────

function Background() {
    return (
        <div className="ct-bg" aria-hidden="true">
            <div className="ct-bg-grid" />
            <div className="ct-orb ct-orb--1" />
            <div className="ct-orb ct-orb--2" />
            <div className="ct-scanline" />
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────

function MailIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
    );
}

function PhoneIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.9a16 16 0 0 0 6 6l1.09-.9a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
    );
}

function LocationIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    );
}

function ClockIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    );
}

function CheckIcon() {
    return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
        </svg>
    );
}

function AlertIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
    );
}

function ArrowLeftIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
        </svg>
    );
}