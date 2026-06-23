import { useState } from "react";
import {
    Settings, Save, CheckCircle2, Globe, Palette, Share2, Layout,
    Type, Image, Code, ChevronRight, Sun, Moon, Monitor
} from "lucide-react";

const TAB_GROUPS = [
    { key: "general", label: "General", icon: Globe },
    { key: "seo", label: "SEO", icon: Code },
    { key: "theme", label: "Theme", icon: Palette },
    { key: "social", label: "Social", icon: Share2 },
    { key: "header", label: "Header", icon: Layout },
    { key: "footer", label: "Footer", icon: Layout },
];

const InputField = ({ label, value, onChange, placeholder, type = "text", helpText, className = "" }) => (
    <div className={`space-y-1.5 ${className}`}>
        <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</label>
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
            className="w-full bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/20 py-2.5 px-3 transition-all"
        />
        {helpText && <p className="text-xs text-slate-600">{helpText}</p>}
    </div>
);

const TextareaField = ({ label, value, onChange, placeholder, rows = 3, helpText, className = "" }) => (
    <div className={`space-y-1.5 ${className}`}>
        <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</label>
        <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
            className="w-full bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60 py-2.5 px-3 resize-none transition-all"
        />
        {helpText && <p className="text-xs text-slate-600">{helpText}</p>}
    </div>
);

const ToggleSwitch = ({ label, desc, checked, onChange }) => (
    <div className="flex items-center justify-between py-3.5 border-b border-slate-700/40 last:border-0">
        <div>
            <p className="text-sm font-medium text-slate-200">{label}</p>
            {desc && <p className="text-xs text-slate-500 mt-0.5">{desc}</p>}
        </div>
        <button onClick={() => onChange(!checked)}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none shrink-0 ${checked ? "bg-amber-500" : "bg-slate-700"}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
        </button>
    </div>
);

const ColorField = ({ label, value, onChange, className = "" }) => (
    <div className={`space-y-1.5 ${className}`}>
        <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</label>
        <div className="flex gap-2">
            <div className="w-10 h-10 rounded-lg border border-slate-700/60 overflow-hidden cursor-pointer shrink-0">
                <input type="color" value={value} onChange={e => onChange(e.target.value)}
                    className="w-full h-full cursor-pointer border-0 p-0 bg-transparent" style={{ transform: "scale(1.4)" }} />
            </div>
            <input value={value} onChange={e => onChange(e.target.value)}
                className="flex-1 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60 py-2.5 px-3 font-mono"
            />
        </div>
    </div>
);

const SectionCard = ({ title, children }) => (
    <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-slate-300">{title}</h3>
        {children}
    </div>
);

export default function SettingsPage() {
    const [activeGroup, setActiveGroup] = useState("general");
    const [saved, setSaved] = useState(false);

    const [settings, setSettings] = useState({
        // General
        site_title: "My Portfolio",
        site_description: "Full Stack Developer & Shopify Expert based in Bangladesh",
        site_url: "https://myportfolio.com",
        site_logo_url: "",
        site_favicon_url: "",
        maintenance_mode: false,
        show_hire_me_button: true,

        // SEO
        meta_title: "My Portfolio | Full Stack Developer",
        meta_description: "I build fast, scalable web applications with modern technologies.",
        og_image_url: "",
        google_analytics_id: "",
        google_tag_manager_id: "",
        robots_txt: "User-agent: *\nAllow: /",

        // Theme
        theme_accent_color: "#f59e0b",
        theme_accent_secondary: "#3b82f6",
        theme_bg_color: "#0f172a",
        theme_surface_color: "#1e293b",
        dark_mode_default: true,
        theme_font_heading: "Cal Sans",
        theme_font_body: "DM Sans",
        enable_cursor_effects: true,
        enable_scroll_animations: true,
        particles_enabled: false,

        // Social
        og_twitter_handle: "@username",
        og_type: "website",

        // Header
        header_logo_text: "Portfolio",
        header_show_logo: true,
        header_sticky: true,
        header_show_hire_btn: true,
        header_hire_btn_label: "Hire Me",
        header_hire_btn_link: "#contact",
        nav_links: "Home, About, Projects, Blog, Contact",

        // Footer
        footer_tagline: "Building digital experiences that matter.",
        footer_show_social: true,
        footer_show_newsletter: false,
        footer_copyright: "© 2026 My Portfolio. All rights reserved.",
        footer_show_back_to_top: true,
    });

    const set = (key, val) => setSettings(s => ({ ...s, [key]: val }));

    const handleSave = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
    };

    const renderGroup = () => {
        switch (activeGroup) {
            case "general":
                return (
                    <div className="space-y-5">
                        <SectionCard title="Site Identity">
                            <InputField label="Site Title" value={settings.site_title} onChange={v => set("site_title", v)} placeholder="My Portfolio" />
                            <TextareaField label="Site Description" value={settings.site_description} onChange={v => set("site_description", v)} placeholder="Brief site description..." rows={2} />
                            <InputField label="Site URL" value={settings.site_url} onChange={v => set("site_url", v)} placeholder="https://myportfolio.com" type="url" />
                        </SectionCard>
                        <SectionCard title="Media">
                            <InputField label="Logo URL" value={settings.site_logo_url} onChange={v => set("site_logo_url", v)} placeholder="https://... or /images/logo.svg" />
                            <InputField label="Favicon URL" value={settings.site_favicon_url} onChange={v => set("site_favicon_url", v)} placeholder="https://... or /favicon.ico" />
                        </SectionCard>
                        <SectionCard title="Options">
                            <ToggleSwitch label="Maintenance Mode" desc="Temporarily hide the site from visitors" checked={settings.maintenance_mode} onChange={v => set("maintenance_mode", v)} />
                            <ToggleSwitch label="Show Hire Me Button" desc="Display hire button in navigation" checked={settings.show_hire_me_button} onChange={v => set("show_hire_me_button", v)} />
                        </SectionCard>
                    </div>
                );

            case "seo":
                return (
                    <div className="space-y-5">
                        <SectionCard title="Meta Tags">
                            <InputField label="Meta Title" value={settings.meta_title} onChange={v => set("meta_title", v)} placeholder="My Portfolio | Developer" helpText="Recommended: 50–60 characters" />
                            <TextareaField label="Meta Description" value={settings.meta_description} onChange={v => set("meta_description", v)} placeholder="Brief description for search engines..." rows={3} helpText="Recommended: 150–160 characters" />
                            <InputField label="OG Image URL" value={settings.og_image_url} onChange={v => set("og_image_url", v)} placeholder="https://... (1200×630px recommended)" />
                        </SectionCard>
                        <SectionCard title="Analytics">
                            <InputField label="Google Analytics ID" value={settings.google_analytics_id} onChange={v => set("google_analytics_id", v)} placeholder="G-XXXXXXXXXX" />
                            <InputField label="Google Tag Manager ID" value={settings.google_tag_manager_id} onChange={v => set("google_tag_manager_id", v)} placeholder="GTM-XXXXXXX" />
                        </SectionCard>
                        <SectionCard title="Robots.txt">
                            <TextareaField label="Robots.txt Content" value={settings.robots_txt} onChange={v => set("robots_txt", v)} rows={5} />
                        </SectionCard>
                    </div>
                );

            case "theme":
                return (
                    <div className="space-y-5">
                        <SectionCard title="Colors">
                            <div className="grid grid-cols-2 gap-4">
                                <ColorField label="Accent Color" value={settings.theme_accent_color} onChange={v => set("theme_accent_color", v)} />
                                <ColorField label="Secondary Accent" value={settings.theme_accent_secondary} onChange={v => set("theme_accent_secondary", v)} />
                                <ColorField label="Background Color" value={settings.theme_bg_color} onChange={v => set("theme_bg_color", v)} />
                                <ColorField label="Surface Color" value={settings.theme_surface_color} onChange={v => set("theme_surface_color", v)} />
                            </div>
                        </SectionCard>
                        <SectionCard title="Typography">
                            <div className="grid grid-cols-2 gap-4">
                                <InputField label="Heading Font" value={settings.theme_font_heading} onChange={v => set("theme_font_heading", v)} placeholder="Cal Sans, Playfair Display..." />
                                <InputField label="Body Font" value={settings.theme_font_body} onChange={v => set("theme_font_body", v)} placeholder="DM Sans, Inter..." />
                            </div>
                        </SectionCard>
                        <SectionCard title="Effects & Animations">
                            <ToggleSwitch label="Dark Mode by Default" desc="Use dark theme as the default mode" checked={settings.dark_mode_default} onChange={v => set("dark_mode_default", v)} />
                            <ToggleSwitch label="Custom Cursor Effects" desc="Enable special cursor animations" checked={settings.enable_cursor_effects} onChange={v => set("enable_cursor_effects", v)} />
                            <ToggleSwitch label="Scroll Animations" desc="Animate elements on scroll" checked={settings.enable_scroll_animations} onChange={v => set("enable_scroll_animations", v)} />
                            <ToggleSwitch label="Particle Background" desc="Show particle animation in hero section" checked={settings.particles_enabled} onChange={v => set("particles_enabled", v)} />
                        </SectionCard>
                    </div>
                );

            case "social":
                return (
                    <div className="space-y-5">
                        <SectionCard title="Open Graph">
                            <InputField label="Twitter Handle" value={settings.og_twitter_handle} onChange={v => set("og_twitter_handle", v)} placeholder="@username" />
                            <div className="space-y-1.5">
                                <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">OG Type</label>
                                <select value={settings.og_type} onChange={e => set("og_type", e.target.value)}
                                    className="w-full bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-amber-500/60 py-2.5 px-3 appearance-none">
                                    <option value="website">website</option>
                                    <option value="profile">profile</option>
                                </select>
                            </div>
                        </SectionCard>
                    </div>
                );

            case "header":
                return (
                    <div className="space-y-5">
                        <SectionCard title="Logo & Branding">
                            <InputField label="Logo Text" value={settings.header_logo_text} onChange={v => set("header_logo_text", v)} placeholder="Portfolio" />
                            <ToggleSwitch label="Show Logo" desc="Display logo in the header" checked={settings.header_show_logo} onChange={v => set("header_show_logo", v)} />
                            <ToggleSwitch label="Sticky Header" desc="Keep header fixed while scrolling" checked={settings.header_sticky} onChange={v => set("header_sticky", v)} />
                        </SectionCard>
                        <SectionCard title="CTA Button">
                            <ToggleSwitch label="Show Hire Me Button" checked={settings.header_show_hire_btn} onChange={v => set("header_show_hire_btn", v)} />
                            <div className="grid grid-cols-2 gap-4">
                                <InputField label="Button Label" value={settings.header_hire_btn_label} onChange={v => set("header_hire_btn_label", v)} placeholder="Hire Me" />
                                <InputField label="Button Link" value={settings.header_hire_btn_link} onChange={v => set("header_hire_btn_link", v)} placeholder="#contact" />
                            </div>
                        </SectionCard>
                        <SectionCard title="Navigation">
                            <TextareaField label="Nav Links (comma separated)" value={settings.nav_links} onChange={v => set("nav_links", v)} placeholder="Home, About, Projects..." rows={2} helpText="e.g. Home, About, Projects, Blog, Contact" />
                        </SectionCard>
                    </div>
                );

            case "footer":
                return (
                    <div className="space-y-5">
                        <SectionCard title="Footer Content">
                            <TextareaField label="Tagline" value={settings.footer_tagline} onChange={v => set("footer_tagline", v)} placeholder="Brief footer tagline..." rows={2} />
                            <InputField label="Copyright Text" value={settings.footer_copyright} onChange={v => set("footer_copyright", v)} placeholder="© 2026 Portfolio..." />
                        </SectionCard>
                        <SectionCard title="Footer Options">
                            <ToggleSwitch label="Show Social Links" checked={settings.footer_show_social} onChange={v => set("footer_show_social", v)} />
                            <ToggleSwitch label="Show Newsletter Signup" checked={settings.footer_show_newsletter} onChange={v => set("footer_show_newsletter", v)} />
                            <ToggleSwitch label="Show Back to Top Button" checked={settings.footer_show_back_to_top} onChange={v => set("footer_show_back_to_top", v)} />
                        </SectionCard>
                    </div>
                );
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            {/* Header */}
            <div className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur border-b border-slate-800/60 px-6 py-4 flex items-center justify-between">
                <div>
                    <h1 className="text-lg font-semibold text-white">Settings</h1>
                    <p className="text-xs text-slate-500 mt-0.5">Site-wide configuration</p>
                </div>
                <button onClick={handleSave}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${saved ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-amber-500 hover:bg-amber-400 text-slate-950"}`}>
                    {saved ? <><CheckCircle2 size={15} /> Saved!</> : <><Save size={15} /> Save Changes</>}
                </button>
            </div>

            <div className="max-w-5xl mx-auto px-6 py-8 flex gap-6">
                {/* Sidebar Tabs */}
                <aside className="w-48 shrink-0">
                    <nav className="space-y-1 sticky top-24">
                        {TAB_GROUPS.map(({ key, label, icon: Icon }) => (
                            <button key={key} onClick={() => setActiveGroup(key)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all text-left ${activeGroup === key ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"}`}>
                                <Icon size={15} />
                                {label}
                                {activeGroup === key && <ChevronRight size={13} className="ml-auto" />}
                            </button>
                        ))}
                    </nav>
                </aside>

                {/* Content */}
                <main className="flex-1 min-w-0">
                    {renderGroup()}
                </main>
            </div>
        </div>
    );
}