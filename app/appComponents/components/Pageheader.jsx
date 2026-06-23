/* FILE: components/PageHeader/PageHeader.jsx */
import React from "react";
import "./PageHeader.css";

/**
 * PageHeader — top-of-page title block with breadcrumbs, badges, subtitle,
 * and an actions slot.
 *
 * @param {Object}          props
 * @param {React.ReactNode} props.title                - Page title (string or node)
 * @param {React.ReactNode} [props.subtitle]           - Supporting text below the title
 * @param {React.ReactNode} [props.breadcrumbs]        - <Breadcrumbs> component
 * @param {React.ReactNode} [props.badges]             - StatusBadge(s) inline with title
 * @param {React.ReactNode} [props.actions]            - Button(s) on the right side
 * @param {React.ReactNode} [props.backHref]           - URL — renders a "← Back" link
 * @param {Function}        [props.onBack]             - Back button click handler
 * @param {'sm'|'md'|'lg'}  [props.size='md']          - Title size scale
 * @param {boolean}         [props.flush]              - Remove bottom border/padding
 * @param {string}          [props.className]
 *
 * @example
 * // ── USE CASE 1: Standard page header matching the screenshot ────────
 * <PageHeader
 *   breadcrumbs={
 *     <Breadcrumbs crumbs={[
 *       { label: "Dashboard", href: "/" },
 *       { label: "Projects",  href: "/projects" },
 *       { label: "New" },
 *     ]} />
 *   }
 *   title="New Project"
 *   badges={<StatusBadge label="Draft" variant="warning" size="sm" />}
 *   subtitle="Fill in the details below to publish your project."
 *   actions={
 *     <>
 *       <Button variant="ghost">Discard</Button>
 *       <Button variant="primary">Save Project</Button>
 *     </>
 *   }
 * />
 *
 * @example
 * // ── USE CASE 2: Detail page with back link and danger badge ─────────
 * <PageHeader
 *   backHref="/projects"
 *   title="Edit: Hydrogen Storefront"
 *   badges={[
 *     <StatusBadge key="live"    label="Live"    variant="success" size="sm" />,
 *     <StatusBadge key="shopify" label="Shopify" variant="info"    size="sm" />,
 *   ]}
 *   size="lg"
 *   actions={
 *     <>
 *       <Button variant="danger" leftIcon={<TrashIcon />}>Delete</Button>
 *       <Button variant="primary">Update</Button>
 *     </>
 *   }
 * />
 */
export default function PageHeader({
    title,
    subtitle,
    breadcrumbs,
    badges,
    actions,
    backHref,
    onBack,
    size = "md",
    flush = false,
    className = "",
    ...rest
}) {
    return (
        <header
            className={[
                "pui-page-header",
                size !== "md" ? `pui-page-header--${size}` : "",
                flush ? "pui-page-header--flush" : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            {...rest}
        >
            {/* ── Left ─────────────────────────────────────────────── */}
            <div className="pui-page-header__left">
                {/* Back link */}
                {(backHref || onBack) && (
                    <a
                        href={backHref || "#"}
                        className="pui-page-header__back"
                        onClick={onBack}
                        aria-label="Go back"
                    >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path
                                d="M9 2L4 7l5 5"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                        Back
                    </a>
                )}

                {/* Breadcrumbs row */}
                {breadcrumbs && (
                    <div className="pui-page-header__meta">{breadcrumbs}</div>
                )}

                {/* Title + inline badges */}
                <div className="pui-page-header__title-row">
                    <h1 className="pui-page-header__title">{title}</h1>
                    {badges && (
                        <div className="pui-page-header__badges">
                            {badges}
                        </div>
                    )}
                </div>

                {/* Subtitle */}
                {subtitle && (
                    <p className="pui-page-header__subtitle">{subtitle}</p>
                )}
            </div>

            {/* ── Actions ──────────────────────────────────────────── */}
            {actions && (
                <div className="pui-page-header__actions">{actions}</div>
            )}
        </header>
    );
}