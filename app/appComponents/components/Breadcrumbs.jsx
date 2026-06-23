/* FILE: components/Breadcrumbs/Breadcrumbs.jsx */
import React from "react";
import "./Breadcrumbs.css";

/**
 * @typedef {Object} CrumbDef
 * @property {string}           label    - Display text
 * @property {string}           [href]   - URL. Omit for the current (last) crumb
 * @property {React.ReactNode}  [icon]   - Optional leading icon
 * @property {Function}         [onClick]- Click handler (if using a router Link wrapper)
 */

/**
 * Breadcrumbs — navigational hierarchy trail.
 *
 * Pass `renderLink` to swap the `<a>` tag for a router Link component
 * (React Router, Next.js `<Link>`, etc.).
 *
 * @param {Object}      props
 * @param {CrumbDef[]}  props.crumbs              - Ordered list of crumb definitions
 * @param {React.ReactNode} [props.separator='/'] - Custom separator node
 * @param {'sm'|'md'|'lg'} [props.size='md']      - Font size scale
 * @param {Function}    [props.renderLink]         - (crumb, children) => ReactNode
 * @param {string}      [props.className]
 *
 * @example
 * // ── USE CASE 1: Simple static breadcrumbs (matches screenshot) ───────
 * <Breadcrumbs
 *   crumbs={[
 *     { label: "Dashboard", href: "/" },
 *     { label: "Projects",  href: "/projects" },
 *     { label: "New" },
 *   ]}
 * />
 *
 * @example
 * // ── USE CASE 2: Custom separator + icons + router link ───────────────
 * import { Link } from "react-router-dom";
 * <Breadcrumbs
 *   separator={<ChevronRight size={12} />}
 *   crumbs={[
 *     { label: "Home",     href: "/",        icon: <HomeIcon size={13} /> },
 *     { label: "Products", href: "/products" },
 *     { label: "Edit #42" },
 *   ]}
 *   renderLink={(crumb, children) => (
 *     <Link to={crumb.href}>{children}</Link>
 *   )}
 * />
 */
export default function Breadcrumbs({
    crumbs = [],
    separator = "/",
    size = "md",
    renderLink,
    className = "",
    ...rest
}) {
    return (
        <nav aria-label="Breadcrumb" {...rest}>
            <ol
                className={[
                    "pui-breadcrumbs",
                    size !== "md" ? `pui-breadcrumbs--${size}` : "",
                    className,
                ]
                    .filter(Boolean)
                    .join(" ")}
            >
                {crumbs.map((crumb, i) => {
                    const isLast = i === crumbs.length - 1;
                    const isCurrent = isLast;

                    /* Inner label node */
                    const labelContent = (
                        <>
                            {crumb.icon && (
                                <span className="pui-crumb__icon" aria-hidden="true">
                                    {crumb.icon}
                                </span>
                            )}
                            {crumb.label}
                        </>
                    );

                    /* Link or span */
                    let labelNode;
                    if (isCurrent || !crumb.href) {
                        labelNode = (
                            <span
                                className="pui-crumb__label"
                                aria-current={isCurrent ? "page" : undefined}
                            >
                                {labelContent}
                            </span>
                        );
                    } else if (renderLink) {
                        labelNode = (
                            <span className="pui-crumb__label">
                                {renderLink(crumb, labelContent)}
                            </span>
                        );
                    } else {
                        labelNode = (
                            <a
                                href={crumb.href}
                                className="pui-crumb__label"
                                onClick={crumb.onClick}
                            >
                                {labelContent}
                            </a>
                        );
                    }

                    return (
                        <li
                            key={i}
                            className={`pui-crumb ${isCurrent ? "pui-crumb--active" : ""}`}
                        >
                            {/* Separator before every crumb except the first */}
                            {i > 0 && (
                                <span className="pui-crumb__sep" aria-hidden="true">
                                    {separator}
                                </span>
                            )}
                            {labelNode}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}