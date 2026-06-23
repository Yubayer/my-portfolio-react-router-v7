/**
 * @file layouts/frontend/index.jsx
 * @description Frontend layout shell — Header + main content + Footer.
 *
 * This file is intentionally thin. All header/footer logic lives in
 * their own component folders so they can be modified independently.
 *
 * Also exports useScrollReveal() — call it once in this layout so
 * every child page gets scroll-reveal animations for free.
 *
 * Usage in routes.js:
 *   layout("layouts/frontend/index.jsx", [
 *     route("/",         "routes/_index.jsx"),
 *     route("/about",    "routes/about.jsx"),
 *     route("/projects", "routes/projects.jsx"),
 *     // ... other public routes
 *   ])
 */

import { Outlet } from "react-router";
import { useEffect } from "react";
import Header from "./header";
import Footer from "./footer";
import "../../css/frontend/layoutIndex.css";

// ─────────────────────────────────────────────────────────────────────────────
// Scroll reveal hook
//
// Add className="reveal" (or "reveal-left" / "reveal-scale") to any
// element you want to animate in on scroll. Optional stagger classes:
//   reveal-delay-1 through reveal-delay-5
//
// The hook uses IntersectionObserver — no library needed.
// ─────────────────────────────────────────────────────────────────────────────

function useScrollReveal() {
    useEffect(() => {
        const selector = ".reveal, .reveal-left, .reveal-scale";
        const els = document.querySelectorAll(selector);
        if (!els.length) return;

        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("revealed");
                        io.unobserve(entry.target); // animate once, then stop watching
                    }
                });
            },
            { threshold: 0.1 }
        );

        els.forEach((el) => io.observe(el));

        return () => io.disconnect();
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Layout
// ─────────────────────────────────────────────────────────────────────────────

export default function FrontendLayout() {
    useScrollReveal();

    return (
        <div className="fe-shell">
            <Header />
            <main className="fe-main">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}