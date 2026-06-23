// prisma/seed.ts
// Run: npx prisma db seed

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const db = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // ════════════════════════════════════════════════════════════
  // ADMIN
  // ════════════════════════════════════════════════════════════

  await db.admin.upsert({
    where: { email: "admin@yoursite.com" },
    update: {},
    create: {
      email: "admin@yoursite.com",
      password: await bcrypt.hash("changeme123", 12),
      name: "Admin",
    },
  });

  // ════════════════════════════════════════════════════════════
  // PROFILE
  // ════════════════════════════════════════════════════════════

  await db.profile.upsert({
    where: { id: "main" },
    update: {},
    create: {
      id: "main",
      name: "MD. Ariful Islam",
      tagline: "Senior Shopify Theme & App Developer",
      bio: "I'm a passionate Shopify developer with 3+ years of experience building high-performance storefronts, custom Shopify apps, and modern full-stack web applications. Currently working at ArticMaze × MCLBX delivering production-grade e-commerce solutions for clients across the US, UK, and Australia.",
      location: "Khulna, Bangladesh",
      email: "hello@yoursite.com",
      phone: "+880 1700-000000",
      availableForWork: true,
      openToRemote: true,
      preferredContact: "email",
      timezone: "Asia/Dhaka",
      yearsOfExperience: 3,
      projectsCompleted: 40,
      clientsServed: 25,
      socialLinks: {
        github:   "https://github.com/yourusername",
        linkedin: "https://linkedin.com/in/yourusername",
        twitter:  "https://twitter.com/yourusername",
        upwork:   "https://upwork.com/freelancers/yourusername",
      },
      heroStats: [
        { label: "Years Experience", value: "3+", suffix: "" },
        { label: "Projects Delivered", value: "40+", suffix: "" },
        { label: "Happy Clients", value: "25+", suffix: "" },
      ],
    },
  });

  // ════════════════════════════════════════════════════════════
  // SITE SETTINGS
  // ════════════════════════════════════════════════════════════

  const defaultSettings = [
    // General
    { key: "site_title",     value: "MD. Ariful Islam",          group: "general", label: "Site Title",        type: "text"   },
    { key: "site_tagline",   value: "Senior Shopify Developer",   group: "general", label: "Tagline",           type: "text"   },
    { key: "site_copyright", value: "2025 MD. Ariful Islam. All rights reserved.", group: "general", label: "Copyright", type: "text" },

    // Theme
    { key: "theme_accent_color",      value: "#c9a227", group: "theme", label: "Accent Color",      type: "color"  },
    { key: "theme_accent_secondary",  value: "#22c55e", group: "theme", label: "Secondary Accent",  type: "color"  },
    { key: "theme_dark_mode_default", value: "true",    group: "theme", label: "Dark Mode Default", type: "toggle" },

    // Header
    { key: "header_logo_text",      value: "Ariful.dev", group: "header", label: "Logo Text",         type: "text"   },
    { key: "header_sticky",         value: "true",       group: "header", label: "Sticky Header",     type: "toggle" },
    { key: "header_blur_on_scroll", value: "true",       group: "header", label: "Blur on Scroll",    type: "toggle" },
    { key: "header_show_hire_btn",  value: "true",       group: "header", label: "Show Hire Button",  type: "toggle" },
    { key: "header_hire_btn_text",  value: "Hire me ✦",  group: "header", label: "Hire Button Text",  type: "text"   },

    // Footer
    { key: "footer_show_wave", value: "true",                                             group: "footer", label: "Show Wave Animation", type: "toggle" },
    { key: "footer_tagline",   value: "Crafting Shopify experiences from Bangladesh 🇧🇩", group: "footer", label: "Footer Tagline",      type: "text"   },

    // SEO
    { key: "seo_meta_description", value: "Senior Shopify Theme & App Developer based in Khulna, Bangladesh. Building fast, beautiful e-commerce experiences.", group: "seo", label: "Meta Description", type: "text" },
    { key: "seo_og_image",         value: "",  group: "seo", label: "OG Image URL",  type: "text" },

    // Cursor
    { key: "cursor_global_type", value: "glow", group: "cursor", label: "Global Cursor Type", type: "select" },
  ];

  for (const s of defaultSettings) {
    await db.siteSettings.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // ════════════════════════════════════════════════════════════
  // SKILLS
  // ════════════════════════════════════════════════════════════

  const skills = [
    { id: "skill-1",  name: "Shopify Liquid",        category: "shopify",  proficiency: 95, yearsOfExperience: 3.0, isHighlighted: true,  iconName: "shopping-cart",    description: "Deep expertise in Liquid templating — themes, sections, blocks, and metafields.",                         sortOrder: 1  },
    { id: "skill-2",  name: "Shopify Theme Dev",      category: "shopify",  proficiency: 95, yearsOfExperience: 3.0, isHighlighted: true,  iconName: "layout",           description: "Building custom Shopify 2.0 themes from scratch with Section Rendering API and Online Store 2.0.",        sortOrder: 2  },
    { id: "skill-3",  name: "Shopify App Dev",        category: "shopify",  proficiency: 88, yearsOfExperience: 2.0, isHighlighted: true,  iconName: "apps",             description: "Custom public and private Shopify apps using Shopify CLI, Polaris, and GraphQL Admin API.",               sortOrder: 3  },
    { id: "skill-4",  name: "Shopify Polaris",        category: "shopify",  proficiency: 85, yearsOfExperience: 2.0, isHighlighted: false, iconName: "brand-shopify",    description: "Admin UI development with Shopify's official Polaris React component library.",                           sortOrder: 4  },
    { id: "skill-5",  name: "Section Rendering API",  category: "shopify",  proficiency: 92, yearsOfExperience: 2.5, isHighlighted: false, iconName: "api",              description: "AJAX-driven UI updates using Shopify's Section Rendering API for filters, carts, and dynamic content.",   sortOrder: 5  },
    { id: "skill-6",  name: "React.js",               category: "frontend", proficiency: 85, yearsOfExperience: 2.5, isHighlighted: true,  iconName: "brand-react",      description: "Component-based UIs with hooks, context, and React Router v7.",                                           sortOrder: 6  },
    { id: "skill-7",  name: "React Router v7",        category: "frontend", proficiency: 82, yearsOfExperience: 1.0, isHighlighted: false, iconName: "route",            description: "Full-stack React apps with file-based routing, loaders, and actions.",                                    sortOrder: 7  },
    { id: "skill-8",  name: "TypeScript",             category: "frontend", proficiency: 78, yearsOfExperience: 2.0, isHighlighted: false, iconName: "brand-typescript", description: "Type-safe JavaScript for scalable frontend and backend code.",                                           sortOrder: 8  },
    { id: "skill-9",  name: "Tailwind CSS",           category: "frontend", proficiency: 90, yearsOfExperience: 2.5, isHighlighted: false, iconName: "brand-tailwind",   description: "Utility-first CSS for rapid, responsive, and consistent UI development.",                                sortOrder: 9  },
    { id: "skill-10", name: "JavaScript ES6+",        category: "frontend", proficiency: 92, yearsOfExperience: 3.5, isHighlighted: true,  iconName: "brand-javascript", description: "Modern JavaScript — async/await, modules, destructuring, and DOM manipulation.",                        sortOrder: 10 },
    { id: "skill-11", name: "Laravel",                category: "backend",  proficiency: 82, yearsOfExperience: 1.5, isHighlighted: false, iconName: "brand-laravel",    description: "PHP web application framework for RESTful APIs and backend services.",                                   sortOrder: 11 },
    { id: "skill-12", name: "Node.js",                category: "backend",  proficiency: 78, yearsOfExperience: 2.0, isHighlighted: false, iconName: "brand-nodejs",     description: "Server-side JavaScript for APIs, Shopify webhooks, and automation scripts.",                             sortOrder: 12 },
    { id: "skill-13", name: "MySQL",                  category: "backend",  proficiency: 80, yearsOfExperience: 3.0, isHighlighted: false, iconName: "database",         description: "Relational database design, queries, and optimization.",                                                  sortOrder: 13 },
    { id: "skill-14", name: "Prisma ORM",             category: "backend",  proficiency: 80, yearsOfExperience: 1.5, isHighlighted: false, iconName: "database-cog",     description: "Type-safe database access and migrations with Prisma ORM.",                                             sortOrder: 14 },
    { id: "skill-15", name: "Git & GitHub",           category: "tools",    proficiency: 88, yearsOfExperience: 3.5, isHighlighted: false, iconName: "brand-github",     description: "Version control, branching strategies, PRs, and CI/CD via GitHub Actions.",                             sortOrder: 15 },
    { id: "skill-16", name: "Figma",                  category: "tools",    proficiency: 70, yearsOfExperience: 2.0, isHighlighted: false, iconName: "brand-figma",      description: "Design inspection, asset export, and prototype-to-code workflow.",                                       sortOrder: 16 },
    { id: "skill-17", name: "Shopify CLI",            category: "tools",    proficiency: 88, yearsOfExperience: 3.0, isHighlighted: false, iconName: "terminal",         description: "Theme development, app scaffolding, and deployment via Shopify CLI 3.",                                  sortOrder: 17 },
  ];

  for (const skill of skills) {
    await db.skill.upsert({
      where: { id: skill.id },
      update: {},
      create: skill,
    });
  }

  // ════════════════════════════════════════════════════════════
  // EXPERIENCE
  // ════════════════════════════════════════════════════════════

  await db.experience.upsert({
    where: { id: "exp-1" },
    update: {},
    create: {
      id: "exp-1",
      company: "ArticMaze × MCLBX",
      role: "Senior Shopify Developer",
      location: "Bangladesh & USA (Remote)",
      startDate: "2022-01",
      isCurrent: true,
      employmentType: "full-time",
      companyUrl: "https://articmaze.com",
      iconName: "building-store",
      description: "Building high-performance Shopify themes and public apps in a collaborative setup between ArticMaze (Bangladesh) and MCLBX (USA). Responsible for full-cycle development — from UI design handoff to production deployment. Implemented Section Rendering API-based AJAX filters, Shopify 2.0 section architecture, custom app integrations, and GitHub CI/CD pipelines for multi-developer workflows.",
      tags: ["Shopify 2.0", "Liquid", "React", "Node.js", "Polaris", "GraphQL", "GitHub Actions"],
      achievements: [
        "Delivered 15+ production Shopify themes with 90+ Lighthouse scores",
        "Built and launched StockPilot app — 200+ installs, 4.8★ rating",
        "Reduced average theme load time by 3.2× across client projects",
      ],
      sortOrder: 1,
    },
  });

  await db.experience.upsert({
    where: { id: "exp-2" },
    update: {},
    create: {
      id: "exp-2",
      company: "Luminous Lab",
      role: "Laravel Developer",
      location: "Khulna, Bangladesh",
      startDate: "2021-07",
      endDate: "2021-12",
      isCurrent: false,
      employmentType: "full-time",
      iconName: "code",
      description: "Backend web development using Laravel. Built RESTful APIs for mobile clients, internal admin panels, and automated reporting tools. Collaborated closely with the frontend team on API contracts and performance requirements.",
      tags: ["Laravel", "PHP", "MySQL", "REST API", "Vue.js"],
      achievements: [
        "Built 3 RESTful API systems consumed by React Native mobile apps",
        "Reduced report generation time from 8s to under 1s via query optimization",
      ],
      sortOrder: 2,
    },
  });

  await db.experience.upsert({
    where: { id: "exp-3" },
    update: {},
    create: {
      id: "exp-3",
      company: "Freelance",
      role: "Shopify & Web Developer",
      location: "Remote",
      startDate: "2020-06",
      endDate: "2021-06",
      isCurrent: false,
      employmentType: "freelance",
      iconName: "device-laptop",
      description: "Delivered 15+ custom Shopify stores and WordPress sites for clients across the US, UK, and Australia. Handled everything from theme customization and speed optimization to custom section building and third-party app integration.",
      tags: ["Shopify", "Liquid", "JavaScript", "WordPress", "Figma"],
      achievements: [
        "Completed 15+ projects with 5-star ratings on Upwork",
        "Maintained 100% Job Success Score across 18 months",
      ],
      sortOrder: 3,
    },
  });

  // ════════════════════════════════════════════════════════════
  // EDUCATION
  // ════════════════════════════════════════════════════════════

  await db.education.upsert({
    where: { id: "edu-1" },
    update: {},
    create: {
      id: "edu-1",
      institution: "Bangladesh University of Business and Technology (BUBT)",
      degree: "Bachelor of Science",
      field: "Computer Science and Engineering",
      startYear: "2017",
      endYear: "2021",
      institutionUrl: "https://bubt.edu.bd",
      description: "Graduated with a BSc in Computer Science and Engineering. Core coursework covered algorithms, data structures, software engineering, database systems, and web development. Completed a final-year project on an automated inventory management system built with Laravel and Vue.js.",
      activities: ["Programming Club Member", "Inter-university coding contest participant"],
      achievements: ["Dean's List — 2019", "Best Final Year Project — Batch 2021"],
      sortOrder: 1,
    },
  });

  await db.education.upsert({
    where: { id: "edu-2" },
    update: {},
    create: {
      id: "edu-2",
      institution: "Govt. BL College, Khulna",
      degree: "Higher Secondary Certificate (HSC)",
      field: "Science",
      startYear: "2014",
      endYear: "2016",
      description: "Completed HSC with a focus on Physics, Chemistry, and Mathematics. Participated in inter-college programming contests.",
      activities: ["Inter-college programming contest participant"],
      achievements: [],
      sortOrder: 2,
    },
  });

  // ════════════════════════════════════════════════════════════
  // SERVICES
  // ════════════════════════════════════════════════════════════

  const services = [
    {
      id: "svc-1",
      title: "Shopify Theme Development",
      slug: "shopify-theme-development",
      iconName: "layout",
      shortDesc: "Custom Shopify 2.0 themes built from scratch — fast, beautiful, and fully editable via the theme editor.",
      description: "I build high-performance Shopify 2.0 themes tailored to your brand. Every theme is coded from the ground up using Liquid, vanilla JS, and SCSS — no bloated frameworks. Section Rendering API, AJAX filters, infinite scroll, and a 99 Lighthouse score are standard.",
      features: [
        "Custom Shopify 2.0 theme from scratch",
        "Section Rendering API (AJAX filters & cart)",
        "Mobile-first responsive design",
        "99 Lighthouse performance target",
        "Fully editable via Online Store editor",
        "30-day post-launch support",
      ],
      startingPrice: 800,
      currency: "USD",
      ctaLabel: "Get a Quote",
      ctaLink: "/contact",
      isVisible: true,
      isFeatured: true,
      sortOrder: 1,
    },
    {
      id: "svc-2",
      title: "Shopify App Development",
      slug: "shopify-app-development",
      iconName: "apps",
      shortDesc: "Custom private or public Shopify apps — Polaris admin UI, GraphQL API integration, OAuth, webhooks.",
      description: "Need functionality that no off-the-shelf app provides? I build custom Shopify apps using Node.js, Shopify Polaris, and the GraphQL Admin API. From embedded admin tools to storefront-facing features, I handle the full app lifecycle — architecture, development, testing, and App Store submission.",
      features: [
        "Custom embedded admin app (Polaris UI)",
        "Shopify GraphQL Admin API integration",
        "OAuth 2.0 secure app installation",
        "Webhook-driven automation",
        "Public or private app",
        "App Store submission support",
      ],
      startingPrice: 1200,
      currency: "USD",
      ctaLabel: "Discuss Your App",
      ctaLink: "/contact",
      isVisible: true,
      isFeatured: true,
      sortOrder: 2,
    },
    {
      id: "svc-3",
      title: "Performance Optimisation",
      slug: "shopify-performance-optimisation",
      iconName: "rocket",
      shortDesc: "Lighthouse audit + full speed optimisation — most stores go from 30–50 to 90+ within 2–3 weeks.",
      description: "Slow stores lose customers. I perform a full Lighthouse and Core Web Vitals audit, then implement a prioritised list of fixes covering images, JavaScript, CSS, Liquid rendering, and third-party script management. Most projects see a 2–3× improvement in load time.",
      features: [
        "Full Lighthouse & Core Web Vitals audit",
        "Image optimisation (WebP, responsive srcsets)",
        "JavaScript defer & async strategy",
        "Critical CSS inlining",
        "Third-party script impact analysis",
        "Written performance report",
      ],
      startingPrice: 300,
      currency: "USD",
      ctaLabel: "Get an Audit",
      ctaLink: "/contact",
      isVisible: true,
      isFeatured: false,
      sortOrder: 3,
    },
    {
      id: "svc-4",
      title: "Full-Stack Web Development",
      slug: "fullstack-web-development",
      iconName: "code",
      shortDesc: "Full-stack web apps with React Router v7, Prisma, and MySQL — from MVPs to production-ready products.",
      description: "Beyond Shopify, I build full-stack web applications using React Router v7 (formerly Remix), Prisma ORM, and MySQL/MariaDB. Whether it's a custom CMS, an admin dashboard, or a complete SaaS product, I handle everything from database schema design to UI.",
      features: [
        "React Router v7 full-stack architecture",
        "Prisma ORM + MySQL / MariaDB",
        "Custom admin dashboard",
        "Authentication & session management",
        "REST or GraphQL API layer",
        "Railway / VPS deployment",
      ],
      startingPrice: 1000,
      currency: "USD",
      ctaLabel: "Start a Project",
      ctaLink: "/contact",
      isVisible: true,
      isFeatured: false,
      sortOrder: 4,
    },
  ];

  for (const svc of services) {
    await db.service.upsert({
      where: { id: svc.id },
      update: {},
      create: svc,
    });
  }

  // ════════════════════════════════════════════════════════════
  // PROJECTS
  // ════════════════════════════════════════════════════════════

  await db.project.upsert({
    where: { slug: "urbanthread-shopify-theme" },
    update: {},
    create: {
      id: "proj-1",
      title: "UrbanThread — Custom Shopify Theme",
      slug: "urbanthread-shopify-theme",
      category: "shopify",
      shortDesc: "A high-performance Shopify 2.0 theme for a US-based streetwear brand, built with AJAX collection filters, Section Rendering API, and a 99 Lighthouse score.",
      content: `<h2>Overview</h2>
<p>UrbanThread needed a blazing-fast custom Shopify theme to replace their sluggish, bloated off-the-shelf template. The brief called for a dark, editorial aesthetic with smooth micro-animations and the ability to filter 500+ products without page reloads.</p>
<h2>What I Built</h2>
<ul>
  <li>Full custom Shopify 2.0 theme from scratch using Liquid, vanilla JS, and SCSS.</li>
  <li>AJAX-powered collection filter system using Shopify's Section Rendering API — no page reload on filter change.</li>
  <li>Infinite scroll pagination replacing standard page numbers.</li>
  <li>Custom variant selector with real-time availability checking via Storefront API.</li>
  <li>Sticky header with scroll-triggered blur, mega menu with category imagery.</li>
  <li>Lazy-loaded images using Intersection Observer, webp format negotiation.</li>
</ul>
<h2>Results</h2>
<p>The new theme launched with a 99 Lighthouse performance score (mobile and desktop) and drove a 38% uplift in conversion rate within the first 30 days.</p>`,
      thumbnailUrl: null,
      images: [],
      liveUrl: "https://example-urbanthread.myshopify.com",
      repoUrl: null,
      tags: ["Shopify", "Liquid", "AJAX", "Performance", "Streetwear"],
      techStack: ["Shopify Liquid", "JavaScript ES6+", "CSS/SCSS", "Section Rendering API"],
      toolsUsed: ["Shopify CLI", "Figma", "GitHub"],
      clientName: "UrbanThread Co.",
      projectType: "Freelance",
      completionDate: new Date("2023-09-15"),
      duration: "6 weeks",
      challenge: "The store had 500+ products and a fragmented codebase. Their old theme scored 32 on Lighthouse mobile, and customers were abandoning the filter experience due to full page reloads on every filter click.",
      solution: "Rebuilt the theme from scratch following Shopify 2.0 best practices. Implemented Section Rendering API for filter updates, deferred non-critical JS, and optimised every image asset with responsive srcsets.",
      results: ["+38% Conversion Rate", "99 Lighthouse Score", "3.2× Faster Load Time"],
      metrics: { conversion: "+38%", lighthouse: "99", loadTime: "1.1s" },
      role: "Lead Shopify Developer",
      responsibilities: [
        "UI/UX implementation from Figma designs",
        "Section Rendering API integration",
        "Performance optimisation",
        "Client testing & handover",
      ],
      colorPalette: ["#0a0a0a", "#ffffff", "#e8c547", "#222222"],
      typography: { heading: "Barlow Condensed", body: "DM Sans" },
      featured: true,
      isVisible: true,
      sortOrder: 1,
    },
  });

  await db.project.upsert({
    where: { slug: "stockpilot-shopify-app" },
    update: {},
    create: {
      id: "proj-2",
      title: "StockPilot — Shopify Inventory App",
      slug: "stockpilot-shopify-app",
      category: "shopify",
      shortDesc: "A public Shopify app that gives merchants real-time low-stock alerts, automated reorder triggers, and a Polaris admin dashboard for inventory health at a glance.",
      content: `<h2>Overview</h2>
<p>StockPilot was built to solve a common pain point for Shopify merchants: running out of popular stock without warning. The app hooks into Shopify's webhook system to fire low-stock emails and Slack notifications when inventory falls below merchant-defined thresholds.</p>
<h2>Technical Stack</h2>
<ul>
  <li>Node.js + Express backend deployed on Railway.</li>
  <li>Shopify App Bridge + Polaris for the embedded admin UI.</li>
  <li>GraphQL Admin API for inventory reads and webhook registration.</li>
  <li>Prisma + MySQL for merchant settings and alert history storage.</li>
  <li>Shopify's OAuth 2.0 flow for secure app installation.</li>
</ul>`,
      thumbnailUrl: null,
      images: [],
      liveUrl: "https://apps.shopify.com",
      tags: ["Shopify App", "Node.js", "Polaris", "GraphQL", "Inventory"],
      techStack: ["Node.js", "Express", "Shopify Polaris", "GraphQL", "Prisma", "MySQL"],
      toolsUsed: ["Shopify CLI", "Railway", "GitHub Actions", "Postman"],
      clientName: "ArticMaze × MCLBX",
      projectType: "Agency",
      completionDate: new Date("2024-02-01"),
      duration: "10 weeks",
      challenge: "Merchants were manually checking inventory levels across hundreds of SKUs and frequently missing restock windows, resulting in lost revenue from out-of-stock situations.",
      solution: "Built a webhook-driven app that listens to Shopify's inventory update events and fires multi-channel alerts. Used a queuing system to handle bursts of inventory changes during flash sales.",
      results: ["Listed on Shopify App Store", "87% Merchant Retention (30-day)", "4.8★ Average Rating"],
      metrics: { rating: "4.8", retention: "87%", installs: "200+" },
      role: "Full Stack Developer",
      responsibilities: [
        "App architecture & database design",
        "Shopify OAuth flow implementation",
        "GraphQL webhook integration",
        "Polaris admin UI development",
        "App Store submission & review",
      ],
      colorPalette: ["#008060", "#ffffff", "#f6f6f7"],
      typography: { heading: "ShopifySans", body: "ShopifySans" },
      featured: true,
      isVisible: true,
      sortOrder: 2,
    },
  });

  await db.project.upsert({
    where: { slug: "luxecart-premium-theme" },
    update: {},
    create: {
      id: "proj-3",
      title: "LuxeCart — Premium Fashion Theme",
      slug: "luxecart-premium-theme",
      category: "shopify",
      shortDesc: "A luxury Shopify theme for high-end fashion brands — rich scroll animations, smart upsell flows, a lookbook feature, and an impeccable mobile UX.",
      content: `<h2>Overview</h2>
<p>LuxeCart is a premium theme template built and sold to multiple luxury fashion brand clients. It focuses on visual storytelling — large editorial imagery, smooth transitions, and a buying experience that feels as premium as the products themselves.</p>`,
      thumbnailUrl: null,
      images: [],
      liveUrl: "https://luxecart-demo.myshopify.com",
      tags: ["Shopify", "Luxury", "Fashion", "Animation", "UX"],
      techStack: ["Shopify Liquid", "JavaScript ES6+", "SCSS", "Metafields API"],
      toolsUsed: ["Shopify CLI", "Figma", "GitHub"],
      clientName: "Multiple clients (3 licenses)",
      projectType: "Personal / Freelance",
      completionDate: new Date("2024-06-01"),
      duration: "8 weeks",
      challenge: "High-end fashion brands needed a Shopify theme that felt as premium as their brand.",
      solution: "Designed and developed a custom Shopify theme tailored for luxury retail with a strict performance budget.",
      results: ["3 Paying Clients", "+22% Average Order Value", "Sub-1.8s First Contentful Paint"],
      metrics: { aov: "+22%", fcp: "1.8s", clients: "3" },
      role: "Full Stack Shopify Developer",
      responsibilities: [
        "Theme design from scratch",
        "Custom Liquid section architecture",
        "JavaScript animation system",
        "Client customisation & support",
      ],
      colorPalette: ["#0d0d0d", "#f5f0e8", "#c9a227", "#3a3a3a"],
      typography: { heading: "Playfair Display", body: "Lato" },
      featured: true,
      isVisible: true,
      sortOrder: 3,
    },
  });

  await db.project.upsert({
    where: { slug: "articmaze-portfolio-cms" },
    update: {},
    create: {
      id: "proj-4",
      title: "ArticMaze Portfolio CMS",
      slug: "articmaze-portfolio-cms",
      category: "fullstack",
      shortDesc: "A full-stack personal portfolio application built with React Router v7, Prisma ORM, and MySQL — featuring a rich admin dashboard for managing all content without touching code.",
      content: `<h2>Overview</h2><p>This portfolio website itself! Built to showcase projects, blog posts, and professional history, with a full CMS admin panel so all content can be updated without a single code deployment.</p>`,
      thumbnailUrl: null,
      images: [],
      liveUrl: "https://yoursite.com",
      repoUrl: "https://github.com/yourusername/portfolio",
      tags: ["React", "Prisma", "MySQL", "Full-Stack", "CMS"],
      techStack: ["React Router v7", "TypeScript", "Prisma ORM", "MySQL", "TipTap"],
      toolsUsed: ["GitHub Actions", "Cloudflare R2", "Railway", "Figma"],
      clientName: "Personal Project",
      projectType: "Personal",
      completionDate: new Date("2025-01-01"),
      duration: "12 weeks",
      challenge: "Existing portfolio builders didn't offer the customization or CMS depth needed to showcase complex case studies.",
      solution: "Built a completely custom full-stack portfolio with a headless CMS pattern.",
      results: ["Full CMS — no code needed", "100% Custom Design", "SEO-Optimised Pages"],
      metrics: { lighthouse: "98", pages: "12+", blogPosts: "10+" },
      role: "Full Stack Developer",
      responsibilities: [
        "System architecture & DB schema design",
        "React Router v7 loader/action pattern",
        "Admin dashboard UI",
        "Rich text editor integration",
        "CI/CD pipeline setup",
      ],
      colorPalette: ["#080810", "#c9a227", "#ededf5", "#0d0d18"],
      typography: { heading: "Syne", body: "DM Sans" },
      featured: false,
      isVisible: true,
      sortOrder: 4,
    },
  });

  // ════════════════════════════════════════════════════════════
  // BLOG CATEGORIES
  // ════════════════════════════════════════════════════════════

  const blogCategories = [
    { id: "cat-1", name: "Shopify",         slug: "shopify",          color: "#96BF48", iconName: "brand-shopify", sortOrder: 1 },
    { id: "cat-2", name: "Web Development", slug: "web-development",  color: "#61DAFB", iconName: "code",          sortOrder: 2 },
    { id: "cat-3", name: "Performance",     slug: "performance",      color: "#F97316", iconName: "rocket",        sortOrder: 3 },
    { id: "cat-4", name: "Career",          slug: "career",           color: "#A78BFA", iconName: "briefcase",     sortOrder: 4 },
    { id: "cat-5", name: "Tools",           slug: "tools",            color: "#34D399", iconName: "tool",          sortOrder: 5 },
  ];

  for (const cat of blogCategories) {
    await db.blogCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  // ════════════════════════════════════════════════════════════
  // BLOG TAGS
  // ════════════════════════════════════════════════════════════

  const blogTags = [
    { id: "tag-1",  name: "Shopify",              slug: "shopify"              },
    { id: "tag-2",  name: "Liquid",               slug: "liquid"               },
    { id: "tag-3",  name: "JavaScript",           slug: "javascript"           },
    { id: "tag-4",  name: "Performance",          slug: "performance"          },
    { id: "tag-5",  name: "Section Rendering API",slug: "section-rendering-api"},
    { id: "tag-6",  name: "Lighthouse",           slug: "lighthouse"           },
    { id: "tag-7",  name: "Core Web Vitals",      slug: "core-web-vitals"      },
    { id: "tag-8",  name: "React Router v7",      slug: "react-router-v7"      },
    { id: "tag-9",  name: "Prisma",               slug: "prisma"               },
    { id: "tag-10", name: "Full-Stack",           slug: "full-stack"           },
    { id: "tag-11", name: "TypeScript",           slug: "typescript"           },
    { id: "tag-12", name: "CI/CD",                slug: "ci-cd"                },
    { id: "tag-13", name: "GitHub",               slug: "github"               },
    { id: "tag-14", name: "MySQL",                slug: "mysql"                },
  ];

  for (const tag of blogTags) {
    await db.blogTag.upsert({
      where: { slug: tag.slug },
      update: {},
      create: tag,
    });
  }

  // ════════════════════════════════════════════════════════════
  // BLOG SERIES
  // ════════════════════════════════════════════════════════════

  await db.blogSeries.upsert({
    where: { slug: "shopify-performance-masterclass" },
    update: {},
    create: {
      id: "series-1",
      title: "Shopify Performance Masterclass",
      slug: "shopify-performance-masterclass",
      description: "A multi-part series covering everything you need to know to achieve 90+ Lighthouse scores on Shopify — from images and JavaScript to Liquid rendering and third-party scripts.",
      isComplete: false,
      isVisible: true,
      sortOrder: 1,
    },
  });

  // ════════════════════════════════════════════════════════════
  // BLOG POSTS
  // ════════════════════════════════════════════════════════════

  await db.blogPost.upsert({
    where: { slug: "shopify-section-rendering-api-ajax-filters" },
    update: {},
    create: {
      id: "blog-1",
      title: "Building AJAX Collection Filters with Shopify's Section Rendering API",
      slug: "shopify-section-rendering-api-ajax-filters",
      excerpt: "A deep dive into how I built a fully AJAX-driven filter system for a 500+ product Shopify store — no page reloads, no jQuery, and a 99 Lighthouse score.",
      content: `<h2>The Problem with Traditional Shopify Filters</h2>
<p>Out of the box, Shopify's collection filtering reloads the entire page on every filter change. For a store with 500+ products and 8 filter categories, that's a terrible user experience — especially on mobile.</p>
<h2>Enter: Section Rendering API</h2>
<p>Shopify's Section Rendering API lets you request a re-rendered version of any section on the current page via a simple fetch request. The key is appending <code>?sections=section-id</code> to your collection URL.</p>
<pre><code>const url = new URL(window.location.href);
url.searchParams.set('sections', 'collection-products');
const res = await fetch(url.toString());
const data = await res.json();
document.querySelector('#collection-products').innerHTML = data['collection-products'];</code></pre>
<h2>Handling the URL & Browser History</h2>
<p>Use <code>history.pushState()</code> to update the URL without a reload, so users can share filtered URLs and the back button works correctly.</p>
<h2>Price Range Sliders: The Gotcha</h2>
<p>Shopify's <code>filter.range_max</code> reflects only the filtered subset, not the collection's absolute maximum price. Cache the initial min/max on first render — never re-read them from the re-rendered section.</p>`,
      status: "published",
      publishedAt: new Date("2024-03-15"),
      categoryId: "cat-1",
      seriesId: null,
      isFeatured: true,
      readTime: 8,
      viewCount: 1240,
      difficulty: "intermediate",
      authorName: "MD. Ariful Islam",
    },
  });

  // Blog post tags for blog-1
  for (const tagId of ["tag-1", "tag-2", "tag-3", "tag-5"]) {
    await db.blogPostTag.upsert({
      where: { postId_tagId: { postId: "blog-1", tagId } },
      update: {},
      create: { postId: "blog-1", tagId },
    });
  }

  await db.blogPost.upsert({
    where: { slug: "shopify-theme-99-lighthouse-score" },
    update: {},
    create: {
      id: "blog-2",
      title: "How I Hit 99 on Lighthouse Mobile for a Shopify Store",
      slug: "shopify-theme-99-lighthouse-score",
      excerpt: "Practical techniques I used to push a production Shopify theme from a 32 Lighthouse score to 99 — covering images, JavaScript, CSS, and Liquid optimisations.",
      content: `<h2>Starting Point: Score of 32</h2>
<p>The client's original theme had a Lighthouse mobile score of 32. Largest Contentful Paint was 8.4 seconds. The culprit? 11 third-party app scripts, unoptimised images, render-blocking CSS, and zero lazy loading.</p>
<h2>Image Optimisation (Biggest Win)</h2>
<p>Shopify's CDN supports on-the-fly image resizing and format negotiation. Use the <code>image_url</code> filter with a width parameter and serve WebP to supporting browsers.</p>
<h2>Defer Non-Critical JavaScript</h2>
<p>Move all non-essential scripts to <code>defer</code> and load app scripts only after the first user interaction.</p>
<h2>Critical CSS</h2>
<p>Inline the CSS required to render above-the-fold content in a <code>&lt;style&gt;</code> tag. Load the rest asynchronously using the <code>media="print"</code> trick.</p>`,
      status: "published",
      publishedAt: new Date("2024-05-20"),
      categoryId: "cat-3",
      seriesId: "series-1",
      seriesPart: 1,
      isFeatured: true,
      readTime: 10,
      viewCount: 890,
      difficulty: "intermediate",
      authorName: "MD. Ariful Islam",
    },
  });

  for (const tagId of ["tag-1", "tag-4", "tag-6", "tag-7"]) {
    await db.blogPostTag.upsert({
      where: { postId_tagId: { postId: "blog-2", tagId } },
      update: {},
      create: { postId: "blog-2", tagId },
    });
  }

  await db.blogPost.upsert({
    where: { slug: "react-router-v7-prisma-portfolio" },
    update: {},
    create: {
      id: "blog-3",
      title: "Building a Full-Stack Portfolio with React Router v7 and Prisma",
      slug: "react-router-v7-prisma-portfolio",
      excerpt: "How I replaced a static portfolio with a full-stack React Router v7 app backed by Prisma and MySQL — complete with a CMS admin panel and zero client-side data fetching.",
      content: `<h2>Why React Router v7?</h2>
<p>React Router v7 introduced a first-class full-stack mode (previously Remix) where loaders run on the server and pass data directly to components — no useEffect, no loading states, no API routes to maintain separately.</p>
<h2>The Loader Pattern</h2>
<p>Every route exports a <code>loader</code> function. Data is fetched server-side and injected via <code>useLoaderData()</code>.</p>
<pre><code>export async function loader() {
  const projects = await prisma.project.findMany({
    where: { featured: true },
    orderBy: { sortOrder: 'asc' },
  });
  return { projects };
}</code></pre>
<h2>Prisma + MariaDB Setup</h2>
<p>I used the official <code>@prisma/adapter-mariadb</code> for MariaDB compatibility. The schema is defined once and Prisma generates a fully type-safe client.</p>`,
      status: "published",
      publishedAt: new Date("2025-01-10"),
      categoryId: "cat-2",
      isFeatured: false,
      readTime: 12,
      viewCount: 560,
      difficulty: "advanced",
      authorName: "MD. Ariful Islam",
    },
  });

  for (const tagId of ["tag-8", "tag-9", "tag-10", "tag-11", "tag-14"]) {
    await db.blogPostTag.upsert({
      where: { postId_tagId: { postId: "blog-3", tagId } },
      update: {},
      create: { postId: "blog-3", tagId },
    });
  }

  await db.blogPost.upsert({
    where: { slug: "shopify-github-cicd-workflow" },
    update: {},
    create: {
      id: "blog-4",
      title: "Setting Up a Professional GitHub CI/CD Workflow for Shopify Themes",
      slug: "shopify-github-cicd-workflow",
      excerpt: "How to connect a Shopify theme to GitHub with branch-based deployments, PR previews, and automated theme checks — the workflow I use for every client project.",
      content: `<h2>Why You Need This</h2>
<p>Editing themes directly in the Shopify admin is asking for trouble on any serious project. A Git-based workflow gives you history, rollback, code review, and environment separation.</p>
<h2>Connect the GitHub Repository</h2>
<p>In your Shopify admin: Online Store → Themes → Theme library → Add theme → Connect from GitHub.</p>`,
      status: "draft",
      publishedAt: null,
      categoryId: "cat-1",
      isFeatured: false,
      readTime: 9,
      viewCount: 0,
      difficulty: "beginner",
      authorName: "MD. Ariful Islam",
    },
  });

  for (const tagId of ["tag-1", "tag-12", "tag-13"]) {
    await db.blogPostTag.upsert({
      where: { postId_tagId: { postId: "blog-4", tagId } },
      update: {},
      create: { postId: "blog-4", tagId },
    });
  }

  // ════════════════════════════════════════════════════════════
  // BLOG COMMENTS
  // ════════════════════════════════════════════════════════════

  const comment1 = await db.comment.upsert({
    where: { id: "comment-1" },
    update: {},
    create: {
      id: "comment-1",
      postId: "blog-1",
      authorName: "James Okafor",
      authorEmail: "james@example.com",
      content: "This is exactly the guide I needed. I had the price range slider shrinkage bug you mentioned — the fix of caching the initial min/max works perfectly. Thank you!",
      isApproved: true,
    },
  });

  await db.comment.upsert({
    where: { id: "comment-2" },
    update: {},
    create: {
      id: "comment-2",
      postId: "blog-1",
      parentId: comment1.id,
      authorName: "MD. Ariful Islam",
      authorEmail: "hello@yoursite.com",
      content: "Glad it helped! Yes, that slider bug is one of the most common gotchas with the Section Rendering API. The key is treating the absolute bounds as read-only after the initial render.",
      isApproved: true,
    },
  });

  await db.comment.upsert({
    where: { id: "comment-3" },
    update: {},
    create: {
      id: "comment-3",
      postId: "blog-1",
      authorName: "Lena Kowalski",
      authorEmail: "lena@example.com",
      content: "Great article. One thing I'd add: wrapping the fetch in an AbortController is a lifesaver when users change filters quickly. Prevents race conditions.",
      isApproved: true,
    },
  });

  await db.comment.upsert({
    where: { id: "comment-4" },
    update: {},
    create: {
      id: "comment-4",
      postId: "blog-2",
      authorName: "David Chen",
      authorEmail: "david@example.com",
      content: "The media='print' trick for async CSS is something I've been using for ages but I've never seen it explained this clearly. Bookmarked.",
      isApproved: true,
    },
  });

  await db.comment.upsert({
    where: { id: "comment-5" },
    update: {},
    create: {
      id: "comment-5",
      postId: "blog-2",
      authorName: "Unknown User",
      authorEmail: "spam@example.com",
      content: "Check out our SEO services at...",
      isApproved: false,
      isSpam: true,
    },
  });

  // ════════════════════════════════════════════════════════════
  // TESTIMONIALS
  // ════════════════════════════════════════════════════════════

  const testimonials = [
    {
      id: "testi-1",
      authorName: "Marcus Webb",
      authorTitle: "Founder & CEO",
      authorCompany: "UrbanThread Co.",
      content: "Ariful delivered beyond every expectation. Our new Shopify theme loads in under 1.5 seconds and the AJAX filter system is buttery smooth. Conversion rate went up 38% within the first month — this was the best investment we've made in our store.",
      rating: 5,
      platform: "direct",
      projectId: "proj-1",
      isFeatured: true,
      sortOrder: 1,
    },
    {
      id: "testi-2",
      authorName: "Sophie Lancaster",
      authorTitle: "E-commerce Director",
      authorCompany: "LuxeCart London",
      content: "We needed a theme that felt as premium as our products. Ariful nailed the brief completely — the animations, the lookbook feature, the mobile experience. Our average order value increased by 22% after launch. Exceptional work.",
      rating: 5,
      platform: "direct",
      projectId: "proj-3",
      isFeatured: true,
      sortOrder: 2,
    },
    {
      id: "testi-3",
      authorName: "Jake Morrison",
      authorTitle: "CTO",
      authorCompany: "ShopLab Inc.",
      content: "We hired Ariful to build a custom Shopify app for inventory management. He understood the technical requirements immediately, asked the right questions, and delivered a clean, well-documented codebase on time. The Polaris UI is exactly what we needed.",
      rating: 5,
      platform: "upwork",
      projectId: "proj-2",
      isFeatured: false,
      sortOrder: 3,
    },
    {
      id: "testi-4",
      authorName: "Priya Nair",
      authorTitle: "Product Manager",
      authorCompany: "ModeHouse",
      content: "Communication was excellent throughout. Ariful kept us updated at every stage and was proactive about flagging potential issues. The final theme is fast, beautiful, and exactly what we envisioned. Would hire again without hesitation.",
      rating: 5,
      platform: "upwork",
      isFeatured: false,
      sortOrder: 4,
    },
    {
      id: "testi-5",
      authorName: "David Chen",
      authorTitle: "Owner",
      authorCompany: "Pacific Goods Co.",
      content: "I've worked with several Shopify developers and Ariful stands out for one thing: he actually cares about the outcome, not just delivering a ticket. He suggested optimisations I hadn't even thought of. 99 Lighthouse score, clean code, great experience.",
      rating: 5,
      platform: "fiverr",
      isFeatured: false,
      sortOrder: 5,
    },
  ];

  for (const t of testimonials) {
    await db.testimonial.upsert({
      where: { id: t.id },
      update: {},
      create: t,
    });
  }

  // ════════════════════════════════════════════════════════════
  // FEEDBACK  (sample entries — real data comes from visitors)
  // ════════════════════════════════════════════════════════════

  const feedbacks = [
    {
      id: "fb-1",
      entityType: "site",
      entityId: null,
      visitorName: "Anonymous",
      rating: 5,
      ratingType: "star",
      aspect: "overall",
      comment: "Really clean portfolio — fast and easy to navigate.",
      isVisible: true,
      isReviewed: true,
      country: "US",
      deviceType: "desktop",
    },
    {
      id: "fb-2",
      entityType: "project",
      entityId: "proj-1",
      visitorName: "Anonymous",
      reaction: "fire",
      ratingType: "emoji",
      aspect: "design",
      isVisible: true,
      isReviewed: true,
      country: "GB",
      deviceType: "mobile",
    },
    {
      id: "fb-3",
      entityType: "design",
      entityId: null,
      visitorName: "Anonymous",
      rating: 4,
      ratingType: "star",
      aspect: "design",
      comment: "Love the dark theme with gold accents. Very professional.",
      isVisible: true,
      isReviewed: false,
      country: "BD",
      deviceType: "desktop",
    },
    {
      id: "fb-4",
      entityType: "blog",
      entityId: "blog-1",
      visitorName: "Anonymous",
      reaction: "love",
      ratingType: "emoji",
      isVisible: true,
      isReviewed: true,
      country: "AU",
      deviceType: "mobile",
    },
    {
      id: "fb-5",
      entityType: "pricing",
      entityId: null,
      visitorName: "Anonymous",
      rating: 8,
      ratingType: "nps",
      comment: "Pricing is fair. Would appreciate a monthly retainer option.",
      isVisible: true,
      isReviewed: false,
      country: "US",
      deviceType: "desktop",
    },
  ];

  for (const fb of feedbacks) {
    await db.feedback.upsert({
      where: { id: fb.id },
      update: {},
      create: fb,
    });
  }

  // ════════════════════════════════════════════════════════════
  // SOCIAL PROOF
  // ════════════════════════════════════════════════════════════

  const socialProofs = [
    { id: "sp-1", name: "Shopify",      logoUrl: "/logos/shopify.svg",    siteUrl: "https://shopify.com",    type: "partner", sortOrder: 1 },
    { id: "sp-2", name: "ArticMaze",    logoUrl: "/logos/articmaze.svg",  siteUrl: "https://articmaze.com",  type: "client",  sortOrder: 2 },
    { id: "sp-3", name: "UrbanThread",  logoUrl: "/logos/urbanthread.svg",siteUrl: null,                     type: "client",  sortOrder: 3 },
    { id: "sp-4", name: "LuxeCart",     logoUrl: "/logos/luxecart.svg",   siteUrl: null,                     type: "client",  sortOrder: 4 },
    { id: "sp-5", name: "Upwork",       logoUrl: "/logos/upwork.svg",     siteUrl: "https://upwork.com",     type: "partner", sortOrder: 5 },
  ];

  for (const sp of socialProofs) {
    await db.socialProof.upsert({
      where: { id: sp.id },
      update: {},
      create: sp,
    });
  }

  // ════════════════════════════════════════════════════════════
  // PRICING PLANS
  // ════════════════════════════════════════════════════════════

  await db.pricingPlan.upsert({
    where: { id: "plan-1" },
    update: {},
    create: {
      id: "plan-1",
      name: "Starter",
      tagline: "Quick fixes & customizations",
      description: "Perfect for stores that need targeted improvements without a full rebuild.",
      price: 150,
      currency: "USD",
      billingCycle: "project",
      deliveryTime: "1–2 weeks",
      revisions: 2,
      features: [
        { text: "Theme customization (up to 10 changes)", included: true  },
        { text: "Bug fixes & troubleshooting",             included: true  },
        { text: "Speed / Lighthouse audit",                included: true  },
        { text: "Section / block development",             included: false },
        { text: "Custom app development",                  included: false },
        { text: "30-day post-launch support",              included: false },
      ],
      isPopular: false,
      ctaLabel: "Get Started",
      ctaLink: "/contact",
      sortOrder: 1,
    },
  });

  await db.pricingPlan.upsert({
    where: { id: "plan-2" },
    update: {},
    create: {
      id: "plan-2",
      name: "Professional",
      tagline: "Most popular choice",
      description: "A fully custom Shopify theme built from scratch — fast, beautiful, and yours.",
      price: 800,
      currency: "USD",
      billingCycle: "project",
      deliveryTime: "4–6 weeks",
      revisions: 3,
      badge: "Most Popular",
      features: [
        { text: "Custom Shopify 2.0 theme from scratch", included: true  },
        { text: "Section Rendering API (AJAX filters)",  included: true  },
        { text: "Mobile-first responsive design",        included: true  },
        { text: "99 Lighthouse performance target",      included: true  },
        { text: "30-day post-launch support",            included: true  },
        { text: "Custom Shopify app development",        included: false },
      ],
      isPopular: true,
      ctaLabel: "Hire Me",
      ctaLink: "/contact",
      sortOrder: 2,
    },
  });

  await db.pricingPlan.upsert({
    where: { id: "plan-3" },
    update: {},
    create: {
      id: "plan-3",
      name: "Enterprise",
      tagline: "Full solution — theme + app",
      description: "For brands that need a complete custom e-commerce solution, including a private Shopify app.",
      price: 2000,
      currency: "USD",
      billingCycle: "project",
      deliveryTime: "8–10 weeks",
      revisions: 5,
      badge: "Best Value",
      features: [
        { text: "Custom Shopify theme + private app",   included: true },
        { text: "Shopify GraphQL API integration",      included: true },
        { text: "Custom admin Polaris dashboard",       included: true },
        { text: "Performance & Core Web Vitals tuning", included: true },
        { text: "90-day priority support",              included: true },
        { text: "NDA & dedicated Slack channel",        included: true },
      ],
      isPopular: false,
      ctaLabel: "Let's Talk",
      ctaLink: "/contact",
      sortOrder: 3,
    },
  });

  // ════════════════════════════════════════════════════════════
  // FAQ
  // ════════════════════════════════════════════════════════════

  const faqs = [
    { id: "faq-1", question: "What services do you offer?",                    answer: "I specialise in Shopify theme development (Shopify 2.0, Liquid, Section Rendering API), custom Shopify app development (Polaris, GraphQL Admin API), performance optimisation (Lighthouse / Core Web Vitals), and full-stack web development (React Router v7, Prisma, Laravel).",                                                                                                                          category: "services", sortOrder: 1 },
    { id: "faq-2", question: "What is your typical project timeline?",         answer: "A simple theme customisation takes 1–2 weeks. A full custom Shopify theme typically takes 4–6 weeks. A custom Shopify app takes 6–10 weeks depending on scope. I provide a detailed timeline estimate after reviewing your project brief.",                                                                                                                                                             category: "services", sortOrder: 2 },
    { id: "faq-3", question: "Do you work with international clients?",        answer: "Absolutely. I currently work remotely with ArticMaze × MCLBX (a US company) and have delivered projects for clients across the US, UK, and Australia. I accept payment via PayPal, Wise, and bank transfer.",                                                                                                                                                                                         category: "general",  sortOrder: 3 },
    { id: "faq-4", question: "What technologies do you use for Shopify apps?", answer: "For Shopify apps I use Node.js with the official Polaris UI library, Shopify CLI 3, OAuth 2.0, and the GraphQL Admin API. For data persistence I use Prisma with MySQL or SQLite depending on the app's scale.",                                                                                                                                                                                      category: "technical",sortOrder: 4 },
    { id: "faq-5", question: "How do you handle project revisions?",           answer: "Every project includes two rounds of revisions within the agreed scope. I track all feedback in a shared Notion doc or GitHub Issues. Major scope changes are discussed openly and priced fairly.",                                                                                                                                                                                                    category: "pricing",  sortOrder: 5 },
    { id: "faq-6", question: "Can you optimise my existing Shopify theme?",    answer: "Yes — this is one of my most common projects. I start with a Lighthouse audit and an LCP / CLS / FID analysis, then produce a prioritised list of fixes. Most stores I've worked on move from a score of 30–50 to 90+ within 2–3 weeks.",                                                                                                                                                             category: "services", sortOrder: 6 },
    { id: "faq-7", question: "Do you sign NDAs?",                              answer: "Yes, I'm happy to sign a mutual NDA before discussing sensitive project details. I treat all client information and source code as strictly confidential regardless of whether a formal NDA is in place.",                                                                                                                                                                                              category: "general",  sortOrder: 7 },
  ];

  for (const faq of faqs) {
    await db.faqItem.upsert({
      where: { id: faq.id },
      update: {},
      create: faq,
    });
  }

  // ════════════════════════════════════════════════════════════
  // SUBSCRIBERS  (sample — real data comes from opt-in forms)
  // ════════════════════════════════════════════════════════════

  const subscribers = [
    { id: "sub-1", email: "james@example.com",  name: "James Okafor",   isConfirmed: true,  source: "blog",   confirmedAt: new Date("2024-03-20") },
    { id: "sub-2", email: "lena@example.com",   name: "Lena Kowalski",  isConfirmed: true,  source: "footer", confirmedAt: new Date("2024-04-05") },
    { id: "sub-3", email: "david@example.com",  name: "David Chen",     isConfirmed: true,  source: "blog",   confirmedAt: new Date("2024-05-28") },
    { id: "sub-4", email: "pending@example.com",name: null,             isConfirmed: false, source: "popup",  confirmedAt: null, confirmToken: "token-pending-abc123" },
  ];

  for (const sub of subscribers) {
    await db.subscriber.upsert({
      where: { email: sub.email },
      update: {},
      create: sub,
    });
  }

  // ════════════════════════════════════════════════════════════
  // WORK INQUIRIES  (sample structured project requests)
  // ════════════════════════════════════════════════════════════

  const workInquiryCount = await db.workInquiry.count();
  if (workInquiryCount === 0) {
    await db.workInquiry.createMany({
      data: [
        {
          name: "Sarah Mitchell",
          email: "sarah@urbanthread.com",
          company: "UrbanThread Co.",
          projectType: "shopify",
          budget: "$1500-$2000",
          timeline: "6 weeks",
          description: "Looking to rebuild our Shopify store from scratch. Need a dark editorial aesthetic, AJAX filters, and a 90+ Lighthouse score. We have a Figma design ready.",
          status: "converted",
          isRead: true,
          repliedAt: new Date("2024-02-10T09:00:00Z"),
          notes: "Converted to proj-1 (UrbanThread theme). Great client.",
        },
        {
          name: "Alex Turner",
          email: "alex@luxecart.co.uk",
          company: "LuxeCart London",
          projectType: "shopify",
          budget: "$1000-$1500",
          timeline: "8 weeks",
          description: "Need a luxury fashion Shopify theme with lookbook feature, wishlist, and premium animations. We sell high-end clothing and the current theme doesn't match our brand.",
          status: "replied",
          isRead: true,
          repliedAt: new Date("2024-03-22T14:30:00Z"),
        },
        {
          name: "Tanvir Ahmed",
          email: "tanvir@techfirm.com",
          company: "TechFirm BD",
          projectType: "fullstack",
          budget: "$3000+",
          timeline: "3 months",
          description: "Planning a headless Shopify build using Hydrogen and React Router v7. Looking for a contract role for 3 months. Remote, USD payment.",
          status: "new",
          isRead: false,
        },
      ],
    });
  }

  // ════════════════════════════════════════════════════════════
  // CONTACT MESSAGES
  // ════════════════════════════════════════════════════════════

  await db.contactMessage.upsert({
    where: { id: "msg-1" },
    update: {},
    create: {
      id: "msg-1",
      name: "Sarah Mitchell",
      email: "sarah@urbanthread.com",
      subject: "Custom Shopify Theme Project",
      message: "Hi Ariful, I came across your portfolio and I'm really impressed with the UrbanThread case study. Would you be available for a call this week to discuss the project? Budget is around $1,500–$2,000.",
      isRead: true,
      status: "replied",
      repliedAt: new Date("2024-02-10T09:00:00Z"),
    },
  });

  await db.contactMessage.upsert({
    where: { id: "msg-2" },
    update: {},
    create: {
      id: "msg-2",
      name: "Priya Nair",
      email: "priya@modehouse.in",
      subject: "Speed Optimization — Existing Shopify Store",
      message: "Our store currently scores 41 on Lighthouse mobile and we're losing customers. Can you do an audit and optimization for our store? Preferably on a fixed-price basis.",
      isRead: false,
      status: "new",
    },
  });

  // ════════════════════════════════════════════════════════════
  // CONVERSATIONS & MESSAGES  (messaging system)
  // ════════════════════════════════════════════════════════════

  const conv1 = await db.conversation.upsert({
    where: { id: "conv-1" },
    update: {},
    create: {
      id: "conv-1",
      visitorName: "Marcus Webb",
      visitorEmail: "marcus@urbanthread.com",
      subject: "Theme project follow-up",
      status: "resolved",
      isRead: true,
      priority: "normal",
      tags: ["client", "shopify"],
      lastMessageAt: new Date("2024-02-15T10:00:00Z"),
      resolvedAt: new Date("2024-02-20T00:00:00Z"),
    },
  });

  // Visitor's first message
  const msg1 = await db.message.upsert({
    where: { id: "cmsg-1" },
    update: {},
    create: {
      id: "cmsg-1",
      conversationId: conv1.id,
      senderType: "visitor",
      senderName: "Marcus Webb",
      senderEmail: "marcus@urbanthread.com",
      body: "Hi! Just wanted to check on the timeline for phase 2 of the theme. Are we still on track for the filter section next week?",
      isReadByAdmin: true,
      readAt: new Date("2024-02-12T09:05:00Z"),
      createdAt: new Date("2024-02-12T09:00:00Z"),
    },
  });

  // Admin reply
  await db.message.upsert({
    where: { id: "cmsg-2" },
    update: {},
    create: {
      id: "cmsg-2",
      conversationId: conv1.id,
      parentId: msg1.id,
      senderType: "admin",
      senderName: "Ariful Islam",
      senderEmail: "hello@yoursite.com",
      body: "Hi Marcus! Yes, we're on track. The AJAX filter section is about 80% done — I'll have a preview link for you by Thursday. The AbortController logic for rapid filter clicks is the last piece.",
      isEmailSent: true,
      emailSentAt: new Date("2024-02-12T09:45:00Z"),
      emailStatus: "delivered",
      isReadByAdmin: true,
      createdAt: new Date("2024-02-12T09:45:00Z"),
    },
  });

  // Visitor follow-up
  await db.message.upsert({
    where: { id: "cmsg-3" },
    update: {},
    create: {
      id: "cmsg-3",
      conversationId: conv1.id,
      senderType: "visitor",
      senderName: "Marcus Webb",
      senderEmail: "marcus@urbanthread.com",
      body: "That's great! Thursday works perfectly. Looking forward to seeing it.",
      isReadByAdmin: true,
      readAt: new Date("2024-02-12T11:00:00Z"),
      createdAt: new Date("2024-02-12T10:30:00Z"),
    },
  });

  // Second conversation — unread, open
  const conv2 = await db.conversation.upsert({
    where: { id: "conv-2" },
    update: {},
    create: {
      id: "conv-2",
      visitorName: "Tanvir Ahmed",
      visitorEmail: "tanvir@techfirm.com",
      subject: "Hydrogen + React Router v7 Contract",
      status: "open",
      isRead: false,
      priority: "high",
      tags: ["inquiry", "contract"],
      lastMessageAt: new Date("2025-01-15T08:00:00Z"),
    },
  });

  await db.message.upsert({
    where: { id: "cmsg-4" },
    update: {},
    create: {
      id: "cmsg-4",
      conversationId: conv2.id,
      senderType: "visitor",
      senderName: "Tanvir Ahmed",
      senderEmail: "tanvir@techfirm.com",
      body: "Hello, I read your blog post on React Router v7 + Prisma and it was very insightful. We're planning a headless Shopify build using Hydrogen. Would you be interested in a 3-month contract role? Remote, USD payment. Please let me know your rate.",
      isReadByAdmin: false,
      createdAt: new Date("2025-01-15T08:00:00Z"),
    },
  });

  // ════════════════════════════════════════════════════════════
  // EMAIL LOGS  (outgoing email records)
  // ════════════════════════════════════════════════════════════

  const emailLogCount = await db.emailLog.count();
  if (emailLogCount === 0) {
    await db.emailLog.createMany({
      data: [
        {
          conversationId: conv1.id,
          to: "marcus@urbanthread.com",
          toName: "Marcus Webb",
          from: "hello@yoursite.com",
          fromName: "Ariful Islam",
          replyTo: "hello@yoursite.com",
          subject: "Re: Theme project follow-up",
          bodyText: "Hi Marcus! Yes, we're on track. The AJAX filter section is about 80% done — I'll have a preview link for you by Thursday.",
          status: "delivered",
          provider: "resend",
          providerMessageId: "msg_01HN2XABCDEF",
          queuedAt: new Date("2024-02-12T09:44:00Z"),
          sentAt: new Date("2024-02-12T09:45:00Z"),
          deliveredAt: new Date("2024-02-12T09:45:30Z"),
        },
        {
          conversationId: null,
          to: "james@example.com",
          toName: "James Okafor",
          from: "hello@yoursite.com",
          fromName: "Ariful Islam",
          subject: "Thanks for subscribing!",
          bodyText: "Hi James, thank you for subscribing to my newsletter. You'll get updates on new blog posts and Shopify tips.",
          status: "delivered",
          provider: "resend",
          providerMessageId: "msg_01HN3XGHIJKL",
          queuedAt: new Date("2024-03-20T10:00:00Z"),
          sentAt: new Date("2024-03-20T10:00:05Z"),
          deliveredAt: new Date("2024-03-20T10:00:20Z"),
        },
      ],
    });
  }

  // ════════════════════════════════════════════════════════════
  // NOTIFICATIONS  (admin in-app bell notifications)
  // ════════════════════════════════════════════════════════════

  const notificationCount = await db.notification.count();
  if (notificationCount === 0) {
    await db.notification.createMany({
      data: [
        {
          type: "new_message",
          title: "New message from Tanvir Ahmed",
          body: "Hello, I read your blog post on React Router v7 + Prisma and it was very insightful...",
          iconName: "message",
          actionUrl: "/admin/conversations/conv-2",
          entityType: "conversation",
          entityId: "conv-2",
          isRead: false,
        },
        {
          type: "new_subscriber",
          title: "New newsletter subscriber",
          body: "james@example.com subscribed via the blog footer.",
          iconName: "mail",
          actionUrl: "/admin/subscribers",
          entityType: "subscriber",
          isRead: true,
          readAt: new Date("2024-03-20T11:00:00Z"),
        },
        {
          type: "new_comment",
          title: "New comment on your blog post",
          body: "Lena Kowalski commented on Building AJAX Collection Filters...",
          iconName: "message-circle",
          actionUrl: "/admin/comments",
          entityType: "comment",
          entityId: "comment-3",
          isRead: true,
          readAt: new Date("2024-04-01T09:00:00Z"),
        },
        {
          type: "project_view_milestone",
          title: "StockPilot reached 500 views",
          body: "Your project StockPilot — Shopify Inventory App has been viewed 500 times.",
          iconName: "eye",
          actionUrl: "/admin/projects/proj-2",
          entityType: "project",
          entityId: "proj-2",
          isRead: false,
        },
      ],
    });
  }

  // ════════════════════════════════════════════════════════════
  // POPUP NOTIFICATIONS
  // ════════════════════════════════════════════════════════════

  const popupCount = await db.popupNotification.count();
  if (popupCount === 0) {
    await db.popupNotification.createMany({
      data: [
        {
          title: "Available for new projects",
          message: "I'm currently accepting new Shopify projects for Q2 2025. Let's build something great together.",
          iconName: "calendar-check",
          ctaLabel: "Get in Touch",
          ctaUrl: "/contact",
          type: "announcement",
          position: "bottom-right",
          trigger: "after_delay",
          triggerValue: "8",
          showOnce: true,
          showDelay: 8,
          targetPages: [],
          isActive: true,
          sortOrder: 1,
        },
        {
          title: "New blog post",
          message: "Just published: Building AJAX Filters with Shopify's Section Rendering API — check it out!",
          iconName: "file-text",
          ctaLabel: "Read Now",
          ctaUrl: "/blog/shopify-section-rendering-api-ajax-filters",
          type: "info",
          position: "bottom-right",
          trigger: "on_page",
          triggerValue: "/",
          showOnce: true,
          showDelay: 5,
          targetPages: ["/"],
          isActive: false,
          sortOrder: 2,
        },
      ],
    });
  }

  // ════════════════════════════════════════════════════════════
  // VISITOR ANALYTICS  (sample sessions for dashboard preview)
  // ════════════════════════════════════════════════════════════

  const sessionCount = await db.visitorSession.count();
  if (sessionCount === 0) {
    const sessions = [
      { id: "sess-1", ipHash: "hash_bd_001", country: "BD", countryName: "Bangladesh", city: "Dhaka",      region: "Dhaka Division",  timezone: "Asia/Dhaka",    deviceType: "desktop", os: "Windows", browser: "Chrome", referrer: null,                         entryPath: "/",          pageViewCount: 4, duration: 245, isBounce: false },
      { id: "sess-2", ipHash: "hash_us_001", country: "US", countryName: "United States",city: "New York", region: "New York",        timezone: "America/New_York",deviceType: "desktop",os: "macOS",   browser: "Chrome", referrer: "https://google.com",          entryPath: "/projects",  pageViewCount: 6, duration: 380, isBounce: false },
      { id: "sess-3", ipHash: "hash_gb_001", country: "GB", countryName: "United Kingdom",city: "London",  region: "England",         timezone: "Europe/London",  deviceType: "mobile",  os: "iOS",    browser: "Safari", referrer: "https://linkedin.com",         entryPath: "/",          pageViewCount: 3, duration: 120, isBounce: false },
      { id: "sess-4", ipHash: "hash_au_001", country: "AU", countryName: "Australia",    city: "Sydney",   region: "New South Wales", timezone: "Australia/Sydney",deviceType: "mobile",  os: "Android",browser: "Chrome", referrer: "https://twitter.com",          entryPath: "/blog",      pageViewCount: 2, duration: 98,  isBounce: false },
      { id: "sess-5", ipHash: "hash_us_002", country: "US", countryName: "United States",city: "Chicago",  region: "Illinois",        timezone: "America/Chicago",  deviceType: "desktop",os: "Windows",browser: "Firefox",referrer: null,                         entryPath: "/",          pageViewCount: 1, duration: 15,  isBounce: true  },
      { id: "sess-6", ipHash: "hash_de_001", country: "DE", countryName: "Germany",      city: "Berlin",   region: "Berlin",          timezone: "Europe/Berlin",   deviceType: "desktop", os: "Linux",  browser: "Firefox",referrer: "https://dev.to",               entryPath: "/blog",      pageViewCount: 5, duration: 420, isBounce: false },
    ];

    for (const sess of sessions) {
      await db.visitorSession.create({ data: sess });
    }

    // Page views for sess-2
    await db.pageView.createMany({
      data: [
        { sessionId: "sess-2", path: "/projects",                                   title: "Projects",                 timeOnPage: 45,  scrollDepth: 80, isExit: false },
        { sessionId: "sess-2", path: "/projects/urbanthread-shopify-theme",         title: "UrbanThread Case Study",   timeOnPage: 120, scrollDepth: 95, isExit: false },
        { sessionId: "sess-2", path: "/projects/stockpilot-shopify-app",            title: "StockPilot Case Study",    timeOnPage: 90,  scrollDepth: 88, isExit: false },
        { sessionId: "sess-2", path: "/contact",                                    title: "Contact",                  timeOnPage: 60,  scrollDepth: 100,isExit: true  },
      ],
    });

    // Project views
    await db.projectView.createMany({
      data: [
        { projectId: "proj-1", sessionId: "sess-2", timeOnPage: 120, scrollDepth: 95 },
        { projectId: "proj-2", sessionId: "sess-2", timeOnPage: 90,  scrollDepth: 88 },
        { projectId: "proj-1", sessionId: "sess-3", timeOnPage: 75,  scrollDepth: 70 },
        { projectId: "proj-3", sessionId: "sess-6", timeOnPage: 200, scrollDepth: 100},
      ],
    });
  }

  // ════════════════════════════════════════════════════════════
  // PAGE SECTIONS
  // ════════════════════════════════════════════════════════════

  const sections = [
    { page: "home",      sectionKey: "home_hero",          label: "Hero Section",          animationType: "fadeUp",    cursorType: "glow",      sortOrder: 1 },
    { page: "home",      sectionKey: "home_stats",         label: "Stats Bar",             animationType: "fadeIn",    cursorType: "default",   sortOrder: 2 },
    { page: "home",      sectionKey: "home_services",      label: "Services Section",      animationType: "stagger",   cursorType: "default",   sortOrder: 3 },
    { page: "home",      sectionKey: "home_skills",        label: "Skills Section",        animationType: "stagger",   cursorType: "default",   sortOrder: 4 },
    { page: "home",      sectionKey: "home_projects",      label: "Featured Projects",     animationType: "scaleIn",   cursorType: "spotlight", sortOrder: 5 },
    { page: "home",      sectionKey: "home_experience",    label: "Experience Timeline",   animationType: "slideLeft", cursorType: "default",   sortOrder: 6 },
    { page: "home",      sectionKey: "home_education",     label: "Education Section",     animationType: "fadeUp",    cursorType: "default",   sortOrder: 7 },
    { page: "home",      sectionKey: "home_testimonials",  label: "Testimonials Marquee",  animationType: "fadeIn",    cursorType: "default",   sortOrder: 8 },
    { page: "home",      sectionKey: "home_cta",           label: "CTA Section",           animationType: "fadeUp",    cursorType: "glow",      sortOrder: 9 },
    { page: "projects",  sectionKey: "projects_hero",      label: "Projects Hero",         animationType: "fadeUp",    cursorType: "spotlight", sortOrder: 1 },
    { page: "projects",  sectionKey: "projects_grid",      label: "Projects Grid",         animationType: "stagger",   cursorType: "magnetic",  sortOrder: 2 },
    { page: "about",     sectionKey: "about_hero",         label: "About Hero",            animationType: "fadeUp",    cursorType: "glow",      sortOrder: 1 },
    { page: "about",     sectionKey: "about_skills",       label: "About Skills",          animationType: "stagger",   cursorType: "default",   sortOrder: 2 },
    { page: "education", sectionKey: "education_timeline", label: "Education Timeline",    animationType: "slideLeft", cursorType: "default",   sortOrder: 1 },
    { page: "pricing",   sectionKey: "pricing_plans",      label: "Pricing Plans",         animationType: "scaleIn",   cursorType: "default",   sortOrder: 1 },
    { page: "faq",       sectionKey: "faq_list",           label: "FAQ Accordion",         animationType: "fadeUp",    cursorType: "default",   sortOrder: 1 },
    { page: "contact",   sectionKey: "contact_form",       label: "Contact Form",          animationType: "fadeIn",    cursorType: "default",   sortOrder: 1 },
    { page: "blog",      sectionKey: "blog_hero",          label: "Blog Hero",             animationType: "fadeUp",    cursorType: "glow",      sortOrder: 1 },
    { page: "blog",      sectionKey: "blog_grid",          label: "Blog Post Grid",        animationType: "stagger",   cursorType: "default",   sortOrder: 2 },
  ];

  for (const s of sections) {
    await db.pageSection.upsert({
      where: { sectionKey: s.sectionKey },
      update: {},
      create: s,
    });
  }

  // ════════════════════════════════════════════════════════════
  // AUDIT LOGS
  // ════════════════════════════════════════════════════════════

  const auditCount = await db.auditLog.count();
  if (auditCount === 0) {
    await db.auditLog.createMany({
      data: [
        { event: "admin.login",          adminId: null, ip: "192.168.1.1", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
        { event: "project.created",      adminId: null, ip: "192.168.1.1", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
        { event: "blog_post.published",  adminId: null, ip: "192.168.1.1", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"       },
        { event: "settings.updated",     adminId: null, ip: "192.168.1.1", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"       },
        { event: "comment.approved",     adminId: null, ip: "192.168.1.1", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
        { event: "message.replied",      adminId: null, ip: "192.168.1.1", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
      ],
    });
  }

  console.log("✅ Seeding complete! All models populated.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());