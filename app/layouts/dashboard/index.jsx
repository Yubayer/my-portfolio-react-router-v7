/**
 * @file layouts/dashboard/index.jsx
 * @description Dashboard layout shell — Sidebar + Header + content + Footer.
 *
 * This file is intentionally thin. All logic lives in the component folders:
 *   Sidebar → app/dashboardComponents/Sidebar/index.jsx
 *   Header  → app/dashboardComponents/Header/index.jsx
 *   Footer  → app/dashboardComponents/Footer/index.jsx
 */

import { Outlet, useLoaderData, useLocation } from "react-router";
import { useState, useEffect } from "react";
import Sidebar from "./sidebar";
import DashboardHeader from "./header";
import DashboardFooter from "./footer";
import { requireAdmin } from "@/auth.server.js";
import prisma from "@/db.server.js";
import "@/css/dashboard/layoutIndex.css";
import "@/appComponents/formFields/formFields.css"
import "@/css/dashboard/dashboard.css"
import "@/css/flexGrid.css"
import "@/appComponents/components/Token.css"
import "@/appComponents/components/Animation.css"

import { ToastProvider } from "@/appComponents/toaster/ToastProvider";


// ─────────────────────────────────────────────────────────────────────────────
// Loader — runs on every /dashboard/* request
// ─────────────────────────────────────────────────────────────────────────────

export async function loader({ request }) {
    const admin = await requireAdmin(request);

    const unreadCount = await prisma.contactMessage.count({
        where: { isRead: false },
    });

    return { admin, unreadCount };
}

// ─────────────────────────────────────────────────────────────────────────────
// Layout
// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardLayout() {
    const { admin, unreadCount } = useLoaderData();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { pathname } = useLocation();

    // Close sidebar on route change (mobile)
    useEffect(() => setSidebarOpen(false), [pathname]);

    return (
        <ToastProvider max={5} duration={7500} position="top-right" theme="light">
            <div className="ds-shell">
                {/* Mobile overlay — closes sidebar on backdrop click */}
                {sidebarOpen && (
                    <div
                        className="ds-mobile-overlay"
                        onClick={() => setSidebarOpen(false)}
                        aria-hidden="true"
                    />
                )}

                <Sidebar
                    admin={admin}
                    unreadCount={unreadCount}
                    open={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                />

                <div className="ds-main">
                    <DashboardHeader
                        unreadCount={unreadCount}
                        onMenuToggle={() => setSidebarOpen((v) => !v)}
                    />
                    <main className="ds-content">
                        <Outlet />
                    </main>
                    <DashboardFooter />
                </div>
            </div>
        </ToastProvider>
    );
}

