/**
 * @file dashboardComponents/Header/index.jsx
 * @description Dashboard top header — breadcrumb, live clock, action buttons.
 *
 * Usage:
 *   import DashboardHeader from "~/dashboardComponents/Header";
 *   <DashboardHeader unreadCount={unreadCount} onMenuToggle={fn} />
 */

import { Link, useLocation } from "react-router";
import { useState, useEffect } from "react";
import "../../css/dashboard/header.css";

// ─────────────────────────────────────────────────────────────────────────────
// Breadcrumb — auto-generated from current pathname
// ─────────────────────────────────────────────────────────────────────────────

function useBreadcrumb() {
    const { pathname } = useLocation();
    const segments = pathname.replace("/dashboard", "").split("/").filter(Boolean);

    if (segments.length === 0) {
        return [{ label: "Dashboard", to: "/dashboard" }];
    }

    const crumbs = [{ label: "Dashboard", to: "/dashboard" }];
    let path = "/dashboard";

    segments.forEach((seg) => {
        path += `/${seg}`;
        const label = seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
        crumbs.push({ label, to: path });
    });

    return crumbs;
}

// ─────────────────────────────────────────────────────────────────────────────
// Live clock — updates every second
// ─────────────────────────────────────────────────────────────────────────────

function useClock() {
    const fmt = () =>
        new Date().toLocaleTimeString("en-US", {
            hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
        });

    const [time, setTime] = useState(fmt);

    useEffect(() => {
        const id = setInterval(() => setTime(fmt()), 1000);
        return () => clearInterval(id);
    }, []);

    return time;
}

// ─────────────────────────────────────────────────────────────────────────────
// Header component
// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardHeader({ unreadCount, onMenuToggle }) {
    const breadcrumbs = useBreadcrumb();
    const time = useClock();

    return (
        <header className="ds-header">

            {/* Mobile toggle */}
            <button
                className="ds-mobile-menu-btn"
                onClick={onMenuToggle}
                aria-label="Toggle navigation"
            >
                <MenuIcon />
            </button>

            {/* Breadcrumb */}
            <nav className="ds-header-breadcrumb" aria-label="Breadcrumb">
                {breadcrumbs.map((crumb, i) => (
                    <span
                        key={crumb.to}
                        style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
                    >
                        {i > 0 && <span className="ds-breadcrumb-sep" aria-hidden="true">/</span>}
                        {i === breadcrumbs.length - 1 ? (
                            <span className="ds-breadcrumb-current" aria-current="page">
                                {crumb.label}
                            </span>
                        ) : (
                            <Link to={crumb.to} className="ds-breadcrumb-home">
                                {crumb.label}
                            </Link>
                        )}
                    </span>
                ))}
            </nav>

            {/* Actions */}
            <div className="ds-header-actions">
                <span className="ds-header-time" aria-label="Current time">{time}</span>

                <div className="ds-header-divider" aria-hidden="true" />

                <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ds-header-btn"
                    title="View live site"
                    aria-label="View live site"
                >
                    <ExternalIcon />
                </a>

                <Link
                    to="/dashboard/messages"
                    className="ds-header-btn"
                    title="Messages"
                    aria-label={unreadCount > 0 ? `Messages — ${unreadCount} unread` : "Messages"}
                >
                    <MessageIcon />
                    {unreadCount > 0 && <span className="ds-header-btn-badge" aria-hidden="true" />}
                </Link>

                <Link
                    to="/dashboard/settings"
                    className="ds-header-btn"
                    title="Settings"
                    aria-label="Settings"
                >
                    <SettingsIcon />
                </Link>
            </div>
        </header>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────────────────────

function MenuIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
    );
}

function ExternalIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
    );
}

function MessageIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    );
}

function SettingsIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
    );
}