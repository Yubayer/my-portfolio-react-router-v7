import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Link,
    useLoaderData,
} from "react-router";

// import prisma from "@/db.server";

import "@/css/frontend/homePage/homePage2.css";

/* ═══════════════════════════════════════════════════════════
   LOADER
═══════════════════════════════════════════════════════════ */

// export async function loader() {
//     const [
//         profile,
//         skills,
//         projects,
//         experiences,
//         testimonials,
//         educations,
//         blogPosts,
//         faqs,
//         pricingPlans,
//         pageSections,
//     ] = await Promise.all([

//         prisma.profile.findFirst(),

//         prisma.skill.findMany({
//             where: {
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//         }),

//         prisma.project.findMany({
//             where: {
//                 featured: true,
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//             take: 6,
//         }),

//         prisma.experience.findMany({
//             where: {
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//         }),

//         prisma.testimonial.findMany({
//             where: {
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//         }),

//         prisma.education.findMany({
//             where: {
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//         }),

//         prisma.blogPost.findMany({
//             where: {
//                 status: "published",
//             },
//             orderBy: [
//                 {
//                     publishedAt: "desc",
//                 },
//             ],
//             take: 3,
//         }),

//         prisma.faqItem.findMany({
//             where: {
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//             take: 4,
//         }),

//         prisma.pricingPlan.findMany({
//             where: {
//                 isVisible: true,
//             },
//             orderBy: [
//                 {
//                     sortOrder: "asc",
//                 },
//             ],
//         }),

//         prisma.pageSection.findMany({
//             where: {
//                 page: "home",
//                 isVisible: true,
//             },
//         }),

//     ]);

//     return {
//         profile,
//         skills,
//         projects,
//         experiences,
//         testimonials,
//         educations,
//         blogPosts,
//         faqs,
//         pricingPlans,
//         pageSections,
//     };
// }

/* ═══════════════════════════════════════════════════════════
   HOOKS
═══════════════════════════════════════════════════════════ */

function useReveal(threshold = 0.12) {
    const ref = useRef(null);

    useEffect(() => {
        const el = ref.current;

        if (!el) return;

        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.classList.add("on");
                    io.disconnect();
                }
            },
            {
                threshold,
            }
        );

        io.observe(el);

        return () => io.disconnect();
    }, [threshold]);

    return ref;
}

function useSectionGlow() {
    const ref = useRef(null);

    const [glow, setGlow] = useState({
        x: 0,
        y: 0,
        on: false,
    });

    useEffect(() => {
        const el = ref.current;

        if (!el) return;

        const move = (e) => {
            const rect = el.getBoundingClientRect();

            setGlow({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                on: true,
            });
        };

        const leave = () => {
            setGlow((p) => ({
                ...p,
                on: false,
            }));
        };

        el.addEventListener("mousemove", move);
        el.addEventListener("mouseleave", leave);

        return () => {
            el.removeEventListener("mousemove", move);
            el.removeEventListener("mouseleave", leave);
        };
    }, []);

    return {
        ref,
        style: {
            "--mx": `${glow.x}px`,
            "--my": `${glow.y}px`,
            "--mg": glow.on ? 1 : 0,
        },
    };
}

function useMouseParallax() {
    const [p, setP] = useState({
        x: 0,
        y: 0,
    });

    useEffect(() => {
        const handler = (e) => {
            setP({
                x: (e.clientX / window.innerWidth - 0.5) * 2,
                y: (e.clientY / window.innerHeight - 0.5) * 2,
            });
        };

        window.addEventListener(
            "mousemove",
            handler
        );

        return () => {
            window.removeEventListener(
                "mousemove",
                handler
            );
        };
    }, []);

    return p;
}

function useCountUp(target, dur = 1800) {
    const [val, setVal] = useState(0);

    const [run, setRun] = useState(false);

    const ref = useRef(null);

    useEffect(() => {
        const io = new IntersectionObserver(
            ([e]) => {
                if (e.isIntersecting) {
                    setRun(true);
                    io.disconnect();
                }
            },
            {
                threshold: 0.5,
            }
        );

        if (ref.current) {
            io.observe(ref.current);
        }

        return () => io.disconnect();
    }, []);

    useEffect(() => {
        if (!run) return;

        let raf;

        const start = performance.now();

        const tick = (now) => {
            const progress = Math.min(
                (now - start) / dur,
                1
            );

            setVal(
                Math.floor(
                    (1 - Math.pow(1 - progress, 3)) *
                    target
                )
            );

            if (progress < 1) {
                raf = requestAnimationFrame(tick);
            } else {
                setVal(target);
            }
        };

        raf = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(raf);
    }, [run, target, dur]);

    return {
        val,
        ref,
    };
}

/* ═══════════════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════════════ */

const initials = (name = "") =>
    name
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase();

const fmtPublished = (d) =>
    d
        ? new Date(d).toLocaleDateString(
            "en-US",
            {
                month: "short",
                day: "numeric",
                year: "numeric",
            }
        )
        : "";

/* ═══════════════════════════════════════════════════════════
   GLOBAL UI
═══════════════════════════════════════════════════════════ */

function CustomCursor() {
    const dotRef = useRef(null);

    useEffect(() => {
        const move = (e) => {
            if (!dotRef.current) return;

            dotRef.current.style.transform =
                `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
        };

        window.addEventListener(
            "mousemove",
            move
        );

        return () => {
            window.removeEventListener(
                "mousemove",
                move
            );
        };
    }, []);

    return (
        <div
            ref={dotRef}
            className="cur-dot"
        />
    );
}

function ScrollProgress() {
    const ref = useRef(null);

    useEffect(() => {
        const handler = () => {
            if (!ref.current) return;

            const scroll = window.scrollY;

            const total =
                document.body.scrollHeight -
                window.innerHeight;

            ref.current.style.width =
                total > 0
                    ? `${(scroll / total) * 100}%`
                    : "0%";
        };

        window.addEventListener(
            "scroll",
            handler,
            {
                passive: true,
            }
        );

        return () => {
            window.removeEventListener(
                "scroll",
                handler
            );
        };
    }, []);

    return (
        <div
            ref={ref}
            className="sp-bar"
        />
    );
}

function BackToTop() {
    const ref = useRef(null);

    useEffect(() => {
        const handler = () => {
            ref.current?.classList.toggle(
                "on",
                window.scrollY > 400
            );
        };

        window.addEventListener(
            "scroll",
            handler,
            {
                passive: true,
            }
        );

        return () => {
            window.removeEventListener(
                "scroll",
                handler
            );
        };
    }, []);

    return (
        <button
            ref={ref}
            className="btt"
            onClick={() =>
                window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                })
            }
        >
            ↑
        </button>
    );
}

/* ═══════════════════════════════════════════════════════════
   COMPONENTS
═══════════════════════════════════════════════════════════ */

function HeroSection({
    profile,
    mouse,
}) {
    const social =
        profile.socialLinks || {};

    return (
        <section
            id="hp-hero"
            className="hero glow-s"
        >
            <div className="hero__mesh">

                <div
                    className="hero__orb hero__orb--a"
                    style={{
                        transform:
                            `translate(${mouse.x * -28}px, ${mouse.y * -22}px)`,
                    }}
                />

                <div
                    className="hero__orb hero__orb--b"
                    style={{
                        transform:
                            `translate(${mouse.x * 18}px, ${mouse.y * 18}px)`,
                    }}
                />

            </div>

            <div className="wrap">

                <div className="hero__inner">

                    <div className="hero__content">

                        {profile.availableForWork && (
                            <div className="hero__avail">
                                Available for Work
                            </div>
                        )}

                        <h1 className="hero__h1">
                            {profile.name}
                        </h1>

                        <p className="hero__tag">
                            {profile.tagline}
                        </p>

                        <p className="hero__bio">
                            {profile.bio}
                        </p>

                        <div className="hero__ctas">

                            <Link
                                to="/projects"
                                className="btn-g"
                            >
                                View Projects
                            </Link>

                            <Link
                                to="/contact"
                                className="btn-o"
                            >
                                Contact Me
                            </Link>

                        </div>

                        <div className="hero__social">

                            {social.github && (
                                <a
                                    href={social.github}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    GitHub
                                </a>
                            )}

                            {social.linkedin && (
                                <a
                                    href={social.linkedin}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    LinkedIn
                                </a>
                            )}

                        </div>

                    </div>

                    <div className="hero__visual">

                        <div className="pcard">

                            <div className="pcard__av">
                                {initials(
                                    profile.name
                                )}
                            </div>

                        </div>

                    </div>

                </div>

            </div>
        </section>
    );
}

function StatsBar({
    heroStats,
}) {
    if (
        !Array.isArray(heroStats) ||
        !heroStats.length
    ) {
        return null;
    }

    return (
        <section className="stats-bar">

            <div className="wrap">

                <div className="stats-bar__grid">

                    {heroStats.map((s) => (
                        <StatItem
                            key={s.label}
                            stat={s}
                        />
                    ))}

                </div>

            </div>

        </section>
    );
}

function StatItem({
    stat,
}) {
    const target =
        parseInt(stat.value, 10) || 0;

    const {
        val,
        ref,
    } = useCountUp(target);

    return (
        <div
            className="stat-item"
            ref={ref}
        >
            <div className="stat__v">
                {val}+
            </div>

            <div className="stat__l">
                {stat.label}
            </div>
        </div>
    );
}

function SkillsSection({
    skills,
}) {
    const revealRef = useReveal();

    return (
        <section
            className="section"
            id="hp-skills"
        >
            <div className="wrap">

                <div
                    className="rv"
                    ref={revealRef}
                >
                    <h2 className="sheading">
                        Skills
                    </h2>
                </div>

                <div className="skills__grid">

                    {skills.map((skill) => (
                        <div
                            key={skill.id}
                            className="skill-card"
                        >
                            <div className="skill-card__row">

                                <span>
                                    {skill.name}
                                </span>

                                <span>
                                    {skill.proficiency}%
                                </span>

                            </div>

                            <div className="skill-card__track">

                                <div
                                    className="skill-card__fill"
                                    style={{
                                        width: `${skill.proficiency}%`,
                                    }}
                                />

                            </div>
                        </div>
                    ))}

                </div>
            </div>
        </section>
    );
}

function ProjectsSection({
    projects,
}) {
    return (
        <section
            id="hp-projects"
            className="section"
        >
            <div className="wrap">

                <h2 className="sheading">
                    Featured Projects
                </h2>

                <div className="projects__grid">

                    {projects.map((project) => (

                        <article
                            key={project.id}
                            className="proj-card"
                        >

                            <div className="proj-card__body">

                                <h3>
                                    {project.title}
                                </h3>

                                <p>
                                    {project.shortDesc}
                                </p>

                                {Array.isArray(
                                    project.techStack
                                ) && (
                                        <div className="proj-card__stack">

                                            {project.techStack.map(
                                                (t) => (
                                                    <span
                                                        key={t}
                                                        className="stk-tag"
                                                    >
                                                        {t}
                                                    </span>
                                                )
                                            )}

                                        </div>
                                    )}

                                <div className="proj-card__links">

                                    {project.liveUrl && (
                                        <a
                                            href={project.liveUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Live
                                        </a>
                                    )}

                                    <Link
                                        to={`/projects/${project.slug}`}
                                    >
                                        Details
                                    </Link>

                                </div>

                            </div>

                        </article>

                    ))}

                </div>

            </div>
        </section>
    );
}

function BlogPreviewSection({
    blogPosts,
}) {
    if (!blogPosts?.length) {
        return null;
    }

    return (
        <section
            className="section"
            id="hp-blog"
        >
            <div className="wrap">

                <h2 className="sheading">
                    Latest Articles
                </h2>

                <div className="blog__grid">

                    {blogPosts.map((post) => (

                        <article
                            key={post.id}
                            className="blog-card"
                        >

                            <div className="blog-card__meta">

                                <span>
                                    {fmtPublished(
                                        post.publishedAt
                                    )}
                                </span>

                                <span>
                                    {post.readTime}m read
                                </span>

                            </div>

                            <Link
                                to={`/blog/${post.slug}`}
                                className="blog-card__title"
                            >
                                {post.title}
                            </Link>

                            <p>
                                {post.excerpt}
                            </p>

                        </article>

                    ))}

                </div>

            </div>
        </section>
    );
}

/* ═══════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════ */

export default function HomePage2() {

    const {
        profile,
        skills,
        projects,
        blogPosts,
    } = useLoaderData();

    const mouse =
        useMouseParallax();

    if (!profile) {
        return (
            <main className="hp">
                No Profile Found
            </main>
        );
    }

    return (
        <main className="hp">

            <CustomCursor />

            <ScrollProgress />

            <BackToTop />

            <HeroSection
                profile={profile}
                mouse={mouse}
            />

            <StatsBar
                heroStats={profile.heroStats}
            />

            <SkillsSection
                skills={skills}
            />

            <ProjectsSection
                projects={projects}
            />

            <BlogPreviewSection
                blogPosts={blogPosts}
            />

        </main>
    );
}