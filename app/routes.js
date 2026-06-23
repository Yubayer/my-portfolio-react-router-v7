// app/routes.js
import { layout, route } from "@react-router/dev/routes";

export default [

    // ── Frontend ──────────────────────────────────────────────────────────────
    layout("layouts/frontend/index.jsx", [
        route("/", "routes/frontend/index.jsx"),
        route("/about", "routes/frontend/about.jsx"),

        // Projects — Project model (slug field → detail page)
        // route("/projects",                   "routes/frontend/projects.jsx"),
        // route("/projects/:slug",             "routes/frontend/projects.$slug.jsx"),    // Project detail / case study

        // Services — Service model (slug field → detail page)
        // route("/services",                   "routes/frontend/services.jsx"),
        // route("/services/:slug",             "routes/frontend/services.$slug.jsx"),    // Service detail

        // Blog — BlogPost, BlogCategory, BlogTag, BlogSeries models
        // route("/blog",                       "routes/frontend/blog.jsx"),
        // route("/blog/:slug",                 "routes/frontend/blog.$slug.jsx"),        // BlogPost detail
        // route("/blog/category/:slug",        "routes/frontend/blog.category.$slug.jsx"), // BlogCategory filter
        // route("/blog/tag/:slug",             "routes/frontend/blog.tag.$slug.jsx"),    // BlogTag filter
        // route("/blog/series/:slug",          "routes/frontend/blog.series.$slug.jsx"), // BlogSeries detail

        route("/contact", "routes/frontend/contact.jsx"),
        // route("/hire",                       "routes/frontend/hire.jsx"),              // WorkInquiry model (structured form, separate from general contact)
        // route("/pricing",                    "routes/frontend/pricing.jsx"),
        route("/faq", "routes/frontend/faq.jsx"),
        // route("/testimonials",               "routes/frontend/testimonials.jsx"),
    ]),

    // ── Dashboard ─────────────────────────────────────────────────────────────
    layout("layouts/dashboard/index.jsx", [
        route("/dashboard", "routes/dashboard/index.jsx"),

        // ── Profile & Settings ───────────────────────────────────────────────
        // Profile model
        route("/dashboard/profile", "routes/dashboard/profile.jsx"),
        // SiteSettings model
        route("/dashboard/settings", "routes/dashboard/settings.jsx"),

        // ── Skills ──────────────────────────────────────────────────────────
        // Skill model
        route("/dashboard/skills", "routes/dashboard/skills.jsx"),

        // ── Experience ──────────────────────────────────────────────────────
        // Experience model
        route("/dashboard/experience", "routes/dashboard/experience.jsx"),

        // ── Education ───────────────────────────────────────────────────────
        // Education model
        route("/dashboard/education", "routes/dashboard/education.jsx"),

        // ── Projects ────────────────────────────────────────────────────────
        // Project, ProjectView models
        route("/dashboard/projects", "routes/dashboard/projects/index.jsx"),
        route("/dashboard/projects/new", "routes/dashboard/projects/new.jsx"),
        route("/dashboard/projects/:id", "routes/dashboard/projects/$id.jsx"),

        // ── Services ────────────────────────────────────────────────────────
        // Service model
        // route("/dashboard/services",         "routes/dashboard/services/index.jsx"),
        // route("/dashboard/services/new",     "routes/dashboard/services/new.jsx"),
        // route("/dashboard/services/:id",     "routes/dashboard/services/$id.jsx"),

        // ── Pricing ─────────────────────────────────────────────────────────
        // PricingPlan model
        route("/dashboard/pricing", "routes/dashboard/pricing.jsx"),

        // ── Testimonials ─────────────────────────────────────────────────────
        // Testimonial model
        route("/dashboard/testimonials", "routes/dashboard/testimonials.jsx"),

        // ── Social Proof ─────────────────────────────────────────────────────
        // SocialProof model ("Trusted by" / client logos)
        // route("/dashboard/social-proof",     "routes/dashboard/social-proof.jsx"),

        // ── Blog Management ──────────────────────────────────────────────────
        // BlogPost, BlogCategory, BlogTag, BlogSeries, Comment models
        route("/dashboard/blogs", "routes/dashboard/blogs/index.jsx"),            // All posts
        route("/dashboard/blogs/new", "routes/dashboard/blogs/new.jsx"),              // Create post
        route("/dashboard/blogs/categories", "routes/dashboard/blogs/categories.jsx"),       // BlogCategory
        // route("/dashboard/blogs/tags",       "routes/dashboard/blogs/tags.jsx"),             // BlogTag
        // route("/dashboard/blogs/series",     "routes/dashboard/blogs/series.jsx"),           // BlogSeries
        route("/dashboard/blogs/comments", "routes/dashboard/blogs/all-comments.jsx"),     // All Comments

        // Dynamic Blog Routes
        route("/dashboard/blogs/:id", "routes/dashboard/blogs/$id/index.jsx"),        // View / Edit
        route("/dashboard/blogs/:id/edit", "routes/dashboard/blogs/$id/edit.jsx"),         // Edit page
        route("/dashboard/blogs/:id/comments", "routes/dashboard/blogs/$id/comments.jsx"),     // Post comments

        // ── FAQ ──────────────────────────────────────────────────────────────
        // FaqItem model
        route("/dashboard/faq", "routes/dashboard/faq.jsx"),

        // ── Feedback ─────────────────────────────────────────────────────────
        // Feedback model (site / project / blog reactions + ratings)
        // route("/dashboard/feedback",         "routes/dashboard/feedback.jsx"),

        // ── Messages & Conversations ─────────────────────────────────────────
        // Conversation, Message, MessageAttachment, EmailLog models
        route("/dashboard/messages", "routes/dashboard/messages.jsx"),               // All conversations (original)
        // route("/dashboard/messages/:id",     "routes/dashboard/messages/$id.jsx"),           // Single conversation thread

        // ── Work Inquiries ───────────────────────────────────────────────────
        // WorkInquiry model (structured project requests)
        // route("/dashboard/inquiries",        "routes/dashboard/inquiries/index.jsx"),        // All inquiries
        // route("/dashboard/inquiries/:id",    "routes/dashboard/inquiries/$id.jsx"),          // Single inquiry

        // ── Subscribers ──────────────────────────────────────────────────────
        // Subscriber model (newsletter)
        // route("/dashboard/subscribers",      "routes/dashboard/subscribers.jsx"),

        // ── Analytics ────────────────────────────────────────────────────────
        // VisitorSession, PageView, ProjectView models
        // route("/dashboard/analytics",          "routes/dashboard/analytics/index.jsx"),        // Overview
        // route("/dashboard/analytics/visitors", "routes/dashboard/analytics/visitors.jsx"),     // VisitorSession list
        // route("/dashboard/analytics/pages",    "routes/dashboard/analytics/pages.jsx"),        // PageView breakdown
        // route("/dashboard/analytics/projects", "routes/dashboard/analytics/projects.jsx"),     // ProjectView stats

        // ── Notifications ────────────────────────────────────────────────────
        // Notification, PopupNotification, PushSubscription models
        // route("/dashboard/notifications",        "routes/dashboard/notifications/index.jsx"),    // In-app notifications (bell)
        // route("/dashboard/notifications/popups", "routes/dashboard/notifications/popups.jsx"),   // PopupNotification manager
        // route("/dashboard/notifications/push",   "routes/dashboard/notifications/push.jsx"),     // PushSubscription list

        // ── Page Sections ────────────────────────────────────────────────────
        // PageSection model (per-section animation / visibility config)
        // route("/dashboard/pages",            "routes/dashboard/pages.jsx"),

        // ── Audit Logs ───────────────────────────────────────────────────────
        // AuditLog model
        // route("/dashboard/audit-logs",       "routes/dashboard/audit-logs.jsx"),

        // ── Dev / Test Utilities ─────────────────────────────────────────────
        route("/dashboard/form", "routes/dashboard/formFieldsUsecaseExample.jsx"),
        route("/dashboard/drag", "routes/dashboard/drag.jsx"),
        route("/dashboard/test", "routes/dashboard/test.jsx"),
        route("/dashboard/test2", "routes/dashboard/test2.jsx"),
        route("/dashboard/search", "routes/dashboard/search.jsx"),
        route("/dashboard/toast", "routes/dashboard/toast.jsx"),
        route("/dashboard/file", "routes/dashboard/test-file-upload.jsx"),
    ]),



    // ── No layout ─────────────────────────────────────────────────────────────
    route("/dashboard/login", "routes/dashboard_.login.jsx"),
    route("/dashboard/logout", "routes/dashboard_.logout.jsx"),
    route("*", "routes/$.jsx"),

];