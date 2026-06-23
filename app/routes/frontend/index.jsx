import HomePage1 from "@/frontendComponents/homePage/HomePage1";
import HomePage2 from "@/frontendComponents/homePage/HomePage2";
import HomePage3 from "@/frontendComponents/homePage/HomePage3";
import prisma from "@/db.server";

export async function loader() {
    const [
        profile,
        skills,
        projects,
        experiences,
        testimonials,
        educations,
        blogPosts,
        faqs,
    ] = await Promise.all([
        // ─────────────────────────────────────────────────────
        // Profile
        // ─────────────────────────────────────────────────────
        prisma.profile.findFirst(),

        // ─────────────────────────────────────────────────────
        // Skills
        // ─────────────────────────────────────────────────────
        prisma.skill.findMany({
            where: {
                isVisible: true,
            },
            orderBy: {
                sortOrder: "asc",
            },
        }),

        // ─────────────────────────────────────────────────────
        // Featured Projects
        // ─────────────────────────────────────────────────────
        prisma.project.findMany({
            where: {
                featured: true,
                isVisible: true,
            },
            take: 3,
            orderBy: {
                sortOrder: "asc",
            },
        }),

        // ─────────────────────────────────────────────────────
        // Experiences
        // ─────────────────────────────────────────────────────
        prisma.experience.findMany({
            where: {
                isVisible: true,
            },
            orderBy: {
                sortOrder: "asc",
            },
        }),

        // ─────────────────────────────────────────────────────
        // Testimonials
        // ─────────────────────────────────────────────────────
        prisma.testimonial.findMany({
            where: {
                isVisible: true,
            },
            orderBy: {
                sortOrder: "asc",
            },
        }),

        // ─────────────────────────────────────────────────────
        // Educations
        // ─────────────────────────────────────────────────────
        prisma.education.findMany({
            where: {
                isVisible: true,
            },
            take: 2,
            orderBy: {
                sortOrder: "asc",
            },
        }),

        // ─────────────────────────────────────────────────────
        // Blog Posts
        // ─────────────────────────────────────────────────────
        prisma.blogPost.findMany({
            where: {
                status: "published",
            },
            take: 3,
            orderBy: {
                publishedAt: "desc",
            },
        }),

        // ─────────────────────────────────────────────────────
        // FAQs
        // ─────────────────────────────────────────────────────
        prisma.faqItem.findMany({
            where: {
                isVisible: true,
            },
            take: 4,
            orderBy: {
                sortOrder: "asc",
            },
        }),
    ]);

    return {
        profile,
        skills,
        projects,
        experiences,
        testimonials,
        educations,
        blogPosts,
        faqs,
    };
}

export default function HomePage() {
    return <HomePage2 />
}