/**
 * @file routes/frontend/faq.jsx
 * @description Public-facing FAQ page.
 *
 * Features:
 *  - Reads from FaqItem Prisma model (visible items only)
 *  - Category tab filter (All / General / Services / Pricing / Technical)
 *  - Silky-smooth accordion using CSS grid-template-rows trick
 *  - Numbered items, category colour dots
 *  - Staggered entrance animations
 *  - CTA strip at bottom linking to /contact
 */

import { useLoaderData } from "react-router";
import { useState, useId } from "react";
import { prisma } from "../../db.server.js";
import { Link } from "react-router";
import "../../css/frontend/faq.css";

// ─────────────────────────────────────────────────────────────────────────────
// Meta
// ─────────────────────────────────────────────────────────────────────────────

export function meta() {
    return [
        { title: "FAQ — Frequently Asked Questions" },
        { name: "description", content: "Answers to common questions about services, pricing, process, and technical details." },
    ];
}

// ─────────────────────────────────────────────────────────────────────────────
// Loader
// ─────────────────────────────────────────────────────────────────────────────

export async function loader() {
    const faqs = await prisma.faqItem.findMany({
        where: { isVisible: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
            id: true,
            question: true,
            answer: true,
            category: true,
            createdAt: true,
        },
    });

    return { faqs };
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const CATEGORIES = [
    { value: "all", label: "All" },
    { value: "general", label: "General" },
    { value: "services", label: "Services" },
    { value: "pricing", label: "Pricing" },
    { value: "technical", label: "Technical" },
];

// ─────────────────────────────────────────────────────────────────────────────
// FAQ item — accordion with CSS grid trick
// ─────────────────────────────────────────────────────────────────────────────

function FaqItem({ faq, index, isOpen, onToggle }) {
    const answerId = `faq-answer-${faq.id}`;
    const triggerId = `faq-trigger-${faq.id}`;

    const num = String(index + 1).padStart(2, "0");

    const createdDate = new Date(faq.createdAt).toLocaleDateString("en-US", {
        month: "short", year: "numeric",
    });

    return (
        <div
            className={`fq-item${isOpen ? " is-open" : ""}`}
            style={{ "--delay": `${0.35 + index * 0.055}s` }}
        >
            {/* ── Trigger ── */}
            <button
                id={triggerId}
                className="fq-trigger"
                onClick={onToggle}
                aria-expanded={isOpen}
                aria-controls={answerId}
            >
                <span className="fq-num" aria-hidden="true">{num}</span>
                <span className="fq-question">{faq.question}</span>
                <span className={`fq-dot fq-dot--${faq.category}`} aria-hidden="true" />
                <span className="fq-icon" aria-hidden="true">
                    <PlusIcon />
                </span>
            </button>

            {/*
       * ── Answer ──
       * grid-template-rows: 0fr → 1fr is the smoothest CSS-only way to
       * animate height: auto. The inner div must have overflow: hidden.
       * No JS height measurement, no layout thrashing, buttery smooth.
       */}
            <div
                id={answerId}
                className="fq-answer-outer"
                role="region"
                aria-labelledby={triggerId}
            >
                <div className="fq-answer-inner">
                    <div className="fq-answer">
                        <p className="fq-answer-text">{faq.answer}</p>
                        <div className="fq-answer-meta">
                            <span>{faq.category}</span>
                            <span>Added {createdDate}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page component
// ─────────────────────────────────────────────────────────────────────────────

export default function FaqPage() {
    const { faqs } = useLoaderData();
    const [activeTab, setActiveTab] = useState("all");
    const [openId, setOpenId] = useState(null);

    // Filter by active category
    const filtered = activeTab === "all"
        ? faqs
        : faqs.filter((f) => f.category === activeTab);

    function toggle(id) {
        setOpenId((prev) => prev === id ? null : id);
    }

    // Count per category for tab labels
    const counts = faqs.reduce((acc, f) => {
        acc[f.category] = (acc[f.category] ?? 0) + 1;
        return acc;
    }, {});

    return (
        <div className="fq">
            {/* Background */}
            <div className="fq-bg" aria-hidden="true">
                <div className="fq-bg-grid" />
                <div className="fq-orb fq-orb--1" />
                <div className="fq-orb fq-orb--2" />
            </div>

            {/* ── Hero ── */}
            <section className="fq-hero">
                <div className="fq-eyebrow">
                    <span className="fq-eyebrow-line" aria-hidden="true" />
                    Frequently asked questions
                    <span className="fq-eyebrow-line" aria-hidden="true" />
                </div>

                <h1 className="fq-title">
                    Got <span className="fq-title-accent">questions?</span><br />
                    We have answers.
                </h1>

                <p className="fq-subtitle">
                    Everything you need to know about working with me — from process
                    and pricing to technical details and timelines.
                </p>

                {/* Category tabs */}
                <div className="fq-tabs" role="tablist" aria-label="Filter FAQs by category">
                    {CATEGORIES.map((cat) => {
                        const count = cat.value === "all"
                            ? faqs.length
                            : (counts[cat.value] ?? 0);

                        if (count === 0 && cat.value !== "all") return null;

                        return (
                            <button
                                key={cat.value}
                                role="tab"
                                aria-selected={activeTab === cat.value}
                                className={`fq-tab${activeTab === cat.value ? " is-active" : ""}`}
                                data-cat={cat.value}
                                onClick={() => {
                                    setActiveTab(cat.value);
                                    setOpenId(null); // close open item on tab change
                                }}
                            >
                                {cat.label}
                                {count > 0 && (
                                    <span style={{ opacity: 0.55, marginLeft: "0.35rem" }}>
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* ── FAQ list ── */}
            <section className="fq-body">
                <p className="fq-count">
                    {filtered.length === 0
                        ? "No results"
                        : `${filtered.length} question${filtered.length !== 1 ? "s" : ""}`
                    }
                </p>

                {filtered.length === 0 ? (
                    <div className="fq-empty">
                        <FaqEmptyIcon />
                        <p className="fq-empty-title">No FAQs in this category yet</p>
                        <p className="fq-empty-desc">Check back soon or send us a message.</p>
                    </div>
                ) : (
                    <div className="fq-list" role="list">
                        {filtered.map((faq, i) => (
                            <FaqItem
                                key={faq.id}
                                faq={faq}
                                index={i}
                                isOpen={openId === faq.id}
                                onToggle={() => toggle(faq.id)}
                            />
                        ))}
                    </div>
                )}
            </section>

            {/* ── CTA strip ── */}
            <section className="fq-cta">
                <div className="fq-cta-card reveal">
                    <div>
                        <h2 className="fq-cta-title">Still have questions?</h2>
                        <p className="fq-cta-desc">
                            Can't find what you're looking for? Send me a message directly.
                        </p>
                    </div>
                    <Link to="/contact" className="fq-cta-btn">
                        Get in touch →
                    </Link>
                </div>
            </section>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────

function PlusIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
    );
}

function FaqEmptyIcon() {
    return (
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
    );
}