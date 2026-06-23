/**
 * @file dashboardComponents/Footer/index.jsx
 * @description Dashboard footer — system status, copyright, links.
 *
 * Usage:
 *   import DashboardFooter from "~/dashboardComponents/Footer";
 *   <DashboardFooter />
 */

import { Link } from "react-router";
import "../../css/dashboard/footer.css";

export default function DashboardFooter() {
    const year = new Date().getFullYear();

    return (
        <footer className="ds-footer">
            <div className="ds-footer-left">
                <span className="ds-footer-dot" aria-hidden="true" />
                <span>System operational</span>
            </div>

            <div className="ds-footer-right">
                <span>© {year} Portfolio Admin</span>
                <span aria-hidden="true">·</span>
                <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ds-footer-link"
                >
                    View Site
                </a>
                <span aria-hidden="true">·</span>
                <Link to="/dashboard/settings" className="ds-footer-link">
                    Settings
                </Link>
            </div>
        </footer>
    );
}