import prisma from "@/db.server";
import { useFetcher, useLoaderData } from "react-router";
import { requireAdmin } from "@/auth.server";
import {
    FieldCard,
    TextField,
    NumberField,
    ImagePickerField,
    FilePickerField,
    EmailField,
    SwitchField,
    PhoneField,
    SelectField,
} from "@/appComponents/formFields/formFields";
import { Breadcrumbs, Button, PageHeader } from "@/appComponents/components/Index";
import { useEffect, useCallback } from "react";
import { useToast } from "@/appComponents/toaster/useToast";
import { uploadFile } from "@/fileUpload.server";
import SaveBar from "@/appComponents/savebar/SaveBar";
import Badge from "@/appComponents/components/Badge";
import RichTextEditor from "@/richtextEditor/RichTextEditor";
import {
    Globe, GlobeOff, Mail,
    Clock, ChartNoAxesColumn,
    Image, Trash2, Plus, Save,
    UserCog, Share2, FileUp
} from "lucide-react";
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";
import { TbBrandFiverr, TbBrandUpwork } from "react-icons/tb";
import { CgWebsite } from "react-icons/cg";
import { useFormState, str, bool, num, arr } from "@/hooks/useFormStateV2";
import { useFetcherResponse } from "@/hooks/useFetcherResponse";

const PREFERRED_CONTACT_OPTIONS = [
    { label: "Email", value: "email" },
    { label: "Phone", value: "phone" },
    { label: "WhatsApp", value: "whatsapp" },
    { label: "LinkedIn", value: "linkedin" },
];

const UPLOAD_CONFIGS = {
    avatar: { folder: "avatars", maxSize: 2 * 1024 * 1024, field: "avatarUrl" },
    banner: { folder: "banners", maxSize: 5 * 1024 * 1024, field: "bannerUrl" },
    ogImage: { folder: "og-images", maxSize: 2 * 1024 * 1024, field: "ogImageUrl" },
    resume: {
        folder: "resumes",
        maxSize: 5 * 1024 * 1024,
        field: "resumeUrl",
        allowedTypes: ["application/pdf"]
    },
};

const EMPTY_STAT = { value: "", label: "", suffix: "" };

const DEFAULT_STATS = [
    { value: "3+", label: "Years Experience", suffix: "" }
];

const SOCIAL_FIELDS = [
    { key: "github", label: "GitHub", icon: <FaGithub />, placeholder: "https://github.com/username" },
    { key: "linkedin", label: "LinkedIn", icon: <FaLinkedin />, placeholder: "https://linkedin.com/in/username" },
    { key: "twitter", label: "Twitter / X", icon: <FaTwitter />, placeholder: "https://twitter.com/username" },
    { key: "fiverr", label: "Fiverr", icon: <TbBrandFiverr />, placeholder: "https://fiverr.com/username" },
    { key: "upwork", label: "Upwork", icon: <TbBrandUpwork />, placeholder: "https://upwork.com/freelancers/username" },
    { key: "website", label: "Website", icon: <CgWebsite />, placeholder: "https://yoursite.com" },
];

function buildProfileState(profile) {
    return {
        id: profile?.id,

        name: str(profile?.name),
        email: str(profile?.email),
        phone: str(profile?.phone),
        location: str(profile?.location),
        tagline: str(profile?.tagline),
        bio: str(profile?.bio),

        availableForWork: bool(profile?.availableForWork),
        openToRemote: bool(profile?.openToRemote),
        preferredContact: str(profile?.preferredContact || "email"),
        calendarUrl: str(profile?.calendarUrl),
        timezone: str(profile?.timezone),

        socialLinks: {
            github: str(profile?.socialLinks?.github),
            linkedin: str(profile?.socialLinks?.linkedin),
            twitter: str(profile?.socialLinks?.twitter),
            fiverr: str(profile?.socialLinks?.fiverr),
            upwork: str(profile?.socialLinks?.upwork),
            website: str(profile?.socialLinks?.website),
        },

        heroStats: arr(profile?.heroStats, DEFAULT_STATS),

        avatarUrl: str(profile?.avatarUrl),
        bannerUrl: str(profile?.bannerUrl),
        ogImageUrl: str(profile?.ogImageUrl),
        resumeUrl: str(profile?.resumeUrl),

        yearsOfExperience: num(profile?.yearsOfExperience),
        projectsCompleted: num(profile?.projectsCompleted),
        clientsServed: num(profile?.clientsServed),
    };
}

export const loader = async ({ request }) => {
    const admin = await requireAdmin(request);

    const profile = await prisma.profile.findFirst({
        where: { userId: admin.id }
    });

    return { profile, admin };
};

export const action = async ({ request }) => {
    try {
        const admin = await requireAdmin(request);

        if (process.env.NODE_ENV === "development") {
            await new Promise(r => setTimeout(r, 800));
        }

        const formData = await request.formData();
        const profileId = formData.get("profileId");

        if (!profileId) {
            throw new Error("Profile ID missing.");
        }

        const update = {};

        for (const field of [
            "name",
            "email",
            "phone",
            "location",
            "tagline",
            "bio",
            "calendarUrl",
            "timezone",
            "preferredContact",
        ]) {
            const val = formData.get(field);

            if (typeof val === "string") {
                update[field] = val.trim();
            }
        }

        for (const field of ["availableForWork", "openToRemote"]) {
            const val = formData.get(field);

            if (typeof val === "string") {
                update[field] = val === "true";
            }
        }

        for (const field of [
            "yearsOfExperience",
            "projectsCompleted",
            "clientsServed"
        ]) {
            const val = formData.get(field);

            if (val !== null && val !== "") {
                const n = Number(val);
                update[field] = isNaN(n) ? null : n;
            }
        }

        update.socialLinks = Object.fromEntries(
            ["github", "linkedin", "twitter", "fiverr", "upwork", "website"]
                .map(k => [k, formData.get(`social_${k}`) || ""])
        );

        const statsRaw = formData.get("heroStats");

        if (statsRaw) {
            const parsed = JSON.parse(statsRaw);
            update.heroStats = Array.isArray(parsed) ? parsed : [];
        }

        for (const [slotKey, config] of Object.entries(UPLOAD_CONFIGS)) {
            const incoming = formData.get(slotKey);

            if (incoming instanceof File && incoming.size > 0) {
                const { file: uploadedFile, error: uploadedFileError } = await uploadFile(incoming, {
                    folder: config.folder,
                    allowedTypes: config.allowedTypes ?? ["image/webp", "image/png", "image/jpg", "image/jpeg"],
                    maxSize: config.maxSize,
                });

                if (uploadedFileError) {
                    throw new Error(uploadedFileError?.message || `Failed to upload ${slotKey}`);
                }

                if (uploadedFile?.url) {
                    update[config.field] = uploadedFile.url;
                }
            }
        }

        const removedRaw = formData.get("removedMedia");

        if (removedRaw) {
            const removedMap = JSON.parse(removedRaw);

            for (const [field, wasRemoved] of Object.entries(removedMap)) {
                if (wasRemoved && !update[field]) {
                    update[field] = null;
                }
            }
        }

        if (Object.keys(update).length === 0) {
            return { error: "No changes to save." };
        }

        const updatedProfile = await prisma.profile.update({
            where: { id: profileId },
            data: update
        });

        return {
            profile: updatedProfile,
            message: "প্রোফাইল সফলভাবে আপডেট হয়েছে!",
        };

    } catch (error) {
        console.error("[profile.action]", error);
        return {
            error: error?.message || "Something went wrong!"
        };
    }
};

export default function Profile() {
    const { profile } = useLoaderData();
    const fetcher = useFetcher();
    const toast = useToast();

    const formState = useFormState(profile, buildProfileState);
    const {
        form,
        set,
        isDirty,
        files,
        setFileFor,
        removed,
        removeMedia,
        reset,
        syncSaved,
    } = formState;

    const fetcherResponse = useFetcherResponse(fetcher, {
        onSuccess: ({ data }) => {
            toast.success({
                title: "সফল!",
                message: data.message
            });

            if (data.profile) {
                syncSaved(data.profile);
            }
        },
        onError: ({ data }) => {
            toast.error({
                title: "ব্যর্থ হয়েছে",
                message: data?.error || "Something went wrong"
            });
        },
    });

    useEffect(() => {
        syncSaved(profile);
    }, [profile]);

    const handleSubmit = useCallback(() => {
        const data = new FormData();

        data.append("profileId", form?.id ?? profile?.id ?? "");

        for (const key of [
            "name",
            "email",
            "phone",
            "location",
            "tagline",
            "bio",
            "calendarUrl",
            "timezone",
            "preferredContact",
            "availableForWork",
            "openToRemote",
            "yearsOfExperience",
            "projectsCompleted",
            "clientsServed",
        ]) {
            data.append(key, form[key] ?? "");
        }

        for (const [key, val] of Object.entries(form.socialLinks)) {
            data.append(`social_${key}`, val);
        }

        data.append("heroStats", JSON.stringify(form.heroStats));
        data.append("removedMedia", JSON.stringify(removed));

        if (files.avatar?.[0]) {
            data.append("avatar", files.avatar[0]);
        }

        if (files.banner?.[0]) {
            data.append("banner", files.banner[0]);
        }

        if (files.og?.[0]) {
            data.append("ogImage", files.og[0]);
        }

        if (files.resume?.[0]) {
            data.append("resume", files.resume[0]);
        }

        fetcher.submit(data, {
            method: "POST",
            encType: "multipart/form-data"
        });
    }, [form, files, removed, profile, fetcher]);

    // ── Stat list helpers (V2 doesn't have addListItem/removeListItem) ──
    const addStat = () => {
        set("heroStats", [...form.heroStats, EMPTY_STAT]);
    };

    const removeStat = (index) => {
        set("heroStats", form.heroStats.filter((_, i) => i !== index));
    };

    const updateStat = (index, key, value) => {
        const next = form.heroStats.map((stat, i) =>
            i === index ? { ...stat, [key]: value } : stat
        );
        set("heroStats", next);
    };

    // ── Nested social link setter ──
    const setSocial = (key, value) => {
        set("socialLinks", { ...form.socialLinks, [key]: value });
    };

    return (
        <div className="space-y-8 pb-16">
            <div className="px-7 max-w-3xl mx-auto">
                <PageHeader
                    breadcrumbs={
                        <Breadcrumbs
                            crumbs={[
                                { label: "Dashboard", href: "/dashboard" },
                                { label: "Profile" },
                            ]}
                        />
                    }
                    title="Manage Profile"
                    badges={<Badge>{profile?.email}</Badge>}
                    subtitle="Manage your personal and professional information shown on the site."
                    actions={
                        isDirty && (
                            <>
                                <Button
                                    disabled={fetcherResponse.isSubmitting}
                                    onClick={reset}
                                    variant="ghost"
                                >
                                    Discard
                                </Button>

                                <Button
                                    variant="solid-primary"
                                    loading={fetcherResponse.isSubmitting}
                                    loadingText="Saving"
                                    loadingType="dots"
                                    onClick={handleSubmit}
                                    leftIcon={<Save />}
                                >
                                    Save
                                </Button>
                            </>
                        )
                    }
                />
            </div>

            <div className="max-w-3xl mx-auto space-y-6 px-4">

                {/* 1. Basic Profile Information */}
                <FieldCard
                    title={
                        <div className="flex items-center gap-2">
                            <UserCog />
                            Profile Information
                        </div>
                    }
                    description="Your public-facing personal details"
                >
                    <div className="mt-6 grid grid-cols-12 gap-4">
                        <div className="col-span-12">
                            <ImagePickerField
                                label="Profile Photo"
                                value={files.avatar}
                                setValue={setFileFor("avatar")}
                                multiple={false}
                                variant="avatar"
                                avatarPosition="center"
                                avatarShape="square"
                                showDot={form.availableForWork}
                                previewUrl={form.avatarUrl}
                                onPreviewRemove={() => {
                                    set("avatarUrl", null);
                                    removeMedia("avatar");
                                }}
                            />
                        </div>

                        <div className="col-span-12 space-y-4">
                            <TextField
                                label="Full Name"
                                placeholder="Jobayer Hossain"
                                value={form.name}
                                setValue={v => set("name", v)}
                            />

                            <TextField
                                label="Tagline"
                                placeholder="Full Stack Developer & UI/UX Enthusiast"
                                value={form.tagline}
                                setValue={v => set("tagline", v)}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <EmailField
                                    label="Email Address"
                                    placeholder="you@example.com"
                                    value={form.email}
                                    setValue={v => set("email", v)}
                                    showError
                                    validateFormat
                                />

                                <PhoneField
                                    label="Phone Number"
                                    placeholder="+880 01XXXXXXXXX"
                                    value={form.phone}
                                    setValue={v => set("phone", v)}
                                    showError
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <TextField
                                    label="Location"
                                    placeholder="Dhaka, Bangladesh"
                                    value={form.location}
                                    setValue={v => set("location", v)}
                                />
                                <TextField
                                    label="Timezone"
                                    placeholder="Asia/Dhaka (GMT+6)"
                                    value={form.timezone}
                                    setValue={v => set("timezone", v)}
                                />
                            </div>

                            <div className="flex flex-wrap gap-2 mt-2">
                                <Badge
                                    icon={form.availableForWork ? <Globe /> : <GlobeOff />}
                                    variant={form.availableForWork ? "info" : "warning"}
                                >
                                    {form.availableForWork ? "Available for Work" : "Not Available"}
                                </Badge>
                                <Badge icon={<Mail />} variant="success">
                                    {profile?.email}
                                </Badge>
                                {form.location && (
                                    <Badge variant="primary">{form.location}</Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Bio / About Me</label>
                        <RichTextEditor
                            value={form.bio}
                            onChange={v => set("bio", v)}
                            placeholder="Write something about yourself..."
                        />
                    </div>
                </FieldCard>

                {/* 2. Availability & Work Preferences */}
                <FieldCard
                    title={
                        <div className="flex items-center gap-2">
                            <Clock />
                            Work & Availability Settings
                        </div>
                    }
                    description="Configure how clients can reach and hire you"
                >
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <SwitchField
                            label="Available for Work"
                            description="Show a public badge indicating you are open to offers"
                            value={form.availableForWork}
                            setValue={v => set("availableForWork", v)}
                        />

                        <SwitchField
                            label="Open to Remote"
                            description="Willing to work with global or remote teams"
                            value={form.openToRemote}
                            setValue={v => set("openToRemote", v)}
                        />
                    </div>

                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField
                            label="Preferred Contact Method"
                            options={PREFERRED_CONTACT_OPTIONS}
                            value={form.preferredContact}
                            setValue={v => set("preferredContact", v)}
                        />

                        <TextField
                            label="Calendar / Booking URL"
                            placeholder="https://cal.com/username"
                            value={form.calendarUrl}
                            setValue={v => set("calendarUrl", v)}
                        />
                    </div>
                </FieldCard>

                {/* 3. Metrics & Experience Stats */}
                <FieldCard
                    title={
                        <div className="flex items-center gap-2">
                            <ChartNoAxesColumn />
                            Professional Counter & Stats
                        </div>
                    }
                    description="Quick numerical stats shown on your profile dashboard"
                >
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <NumberField
                            label="Years of Experience"
                            value={form.yearsOfExperience}
                            setValue={v => set("yearsOfExperience", v)}
                            min={0}
                        />
                        <NumberField
                            label="Projects Completed"
                            value={form.projectsCompleted}
                            setValue={v => set("projectsCompleted", v)}
                            min={0}
                        />
                        <NumberField
                            label="Clients Served"
                            value={form.clientsServed}
                            setValue={v => set("clientsServed", v)}
                            min={0}
                        />
                    </div>

                    {/* Dynamic Hero Stats Loop */}
                    <div className="mt-6 space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="block text-sm font-medium text-gray-700">Custom Hero Stats</label>
                            <Button
                                size="sm"
                                variant="outline"
                                leftIcon={<Plus />}
                                onClick={addStat}
                            >
                                Add Custom Stat
                            </Button>
                        </div>

                        {form.heroStats.map((stat, index) => (
                            <div key={index} className="flex gap-3 items-end  p-3 rounded-lg border border-gray-100">
                                <div className="flex-1">
                                    <TextField
                                        label="Value (e.g. 100+)"
                                        value={stat.value}
                                        setValue={v => updateStat(index, "value", v)}
                                    />
                                </div>
                                <div className="flex-1">
                                    <TextField
                                        label="Label (e.g. Happy Clients)"
                                        value={stat.label}
                                        setValue={v => updateStat(index, "label", v)}
                                    />
                                </div>
                                <div className="w-24">
                                    <TextField
                                        label="Suffix"
                                        value={stat.suffix}
                                        setValue={v => updateStat(index, "suffix", v)}
                                    />
                                </div>
                                <Button
                                    variant="ghost"
                                    className="text-red-500 hover:bg-red-50"
                                    onClick={() => removeStat(index)}
                                >
                                    <Trash2 size={18} />
                                </Button>
                            </div>
                        ))}
                    </div>
                </FieldCard>

                {/* 4. Social Links */}
                <FieldCard
                    title={
                        <div className="flex items-center gap-2">
                            <Share2 />
                            Social Profiles
                        </div>
                    }
                    description="Link your professional networks and freelance marketplace URLs"
                >
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {SOCIAL_FIELDS.map((field) => (
                            <div key={field.key} className="relative">
                                <TextField
                                    label={
                                        <div className="flex items-center gap-1.5">
                                            {field.icon}
                                            {field.label}
                                        </div>
                                    }
                                    placeholder={field.placeholder}
                                    value={form.socialLinks[field.key]}
                                    setValue={v => setSocial(field.key, v)}
                                />
                            </div>
                        ))}
                    </div>
                </FieldCard>

                {/* 5. Media Assets & Documents */}
                <FieldCard
                    title={
                        <div className="flex items-center gap-2">
                            <Image />
                            Media & Documents
                        </div>
                    }
                    description="Upload your branding assets and standard resume PDF"
                >
                    <div className="mt-4 space-y-6">
                        <div>
                            <FilePickerField
                                label="Resume / CV (PDF format)"
                                value={files.resume ?? []}
                                setValue={setFileFor("resume")}
                                multiple={false}
                                previewUrl={form.resumeUrl}
                                onPreviewRemove={() => {
                                    set("resumeUrl", null);
                                    removeMedia("resume");
                                }}
                                accept="application/pdf"
                                leftIcon={<FileUp />}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <ImagePickerField
                                    label="SEO / OG Image"
                                    value={files.og ?? []}
                                    setValue={setFileFor("og")}
                                    multiple={false}
                                    previewUrl={form.ogImageUrl}
                                    onPreviewRemove={() => {
                                        set("ogImageUrl", null);
                                        removeMedia("og");
                                    }}
                                />
                            </div>

                            <div>
                                <ImagePickerField
                                    label="Profile Banner Image"
                                    value={files.banner ?? []}
                                    setValue={setFileFor("banner")}
                                    multiple={false}
                                    previewUrl={form.bannerUrl}
                                    onPreviewRemove={() => {
                                        set("bannerUrl", null);
                                        removeMedia("banner");
                                    }}
                                />

                            </div>
                        </div>
                    </div>
                </FieldCard>

            </div>

            <SaveBar
                visible={isDirty}
                actions={<>
                    <Button
                        variant='secondary'
                        onClick={reset}
                    >Discard</Button>
                    <Button
                        variant='primary'
                        leftIcon={<Save />}
                        disabled={fetcherResponse.isSubmitting}
                        loading={fetcherResponse.isSubmitting}
                        onClick={handleSubmit}
                        loadingText="Updating"
                        loadingType="dots"
                    >Update</Button>
                </>}
            />
        </div>
    );
}