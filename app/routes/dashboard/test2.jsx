// /**
//  * @file CardExample.jsx
//  * @description Every single Card + CardGroup prop demonstrated in one file.
//  *
//  * Run this page to see all variants live.
//  * Import: import CardExample from './CardExample';
//  */

// import { useState } from 'react';
// import { Card, CardGroup } from '../../appComponents/components/Card';

// /* ─── tiny helper components (replace with your own design system) ─── */

// const DragHandle = () => (
//     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, padding: 2, cursor: 'grab', opacity: .5 }}>
//         {Array.from({ length: 6 }).map((_, i) => (
//             <span key={i} style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--text-secondary)', display: 'block' }} />
//         ))}
//     </div>
// );

// const Avatar = ({ initials, color = 'var(--gold-glow)', textColor = 'var(--gold-light)', border = 'var(--gold-border)' }) => (
//     <div style={{
//         width: 34, height: 34, borderRadius: '50%',
//         background: color, color: textColor,
//         border: `1.5px solid ${border}`,
//         display: 'flex', alignItems: 'center', justifyContent: 'center',
//         fontSize: 11, fontWeight: 700, flexShrink: 0,
//     }}>
//         {initials}
//     </div>
// );

// const IconBtn = ({ children, active }) => (
//     <button style={{
//         width: 28, height: 28, borderRadius: 8,
//         background: active ? 'var(--gold-glow)' : 'rgba(255,255,255,0.06)',
//         border: `1px solid ${active ? 'var(--gold-border)' : 'rgba(255,255,255,0.06)'}`,
//         color: active ? 'var(--gold-light)' : 'var(--text-muted)',
//         display: 'flex', alignItems: 'center', justifyContent: 'center',
//         cursor: 'pointer', fontSize: 14, flexShrink: 0,
//     }}>
//         {children}
//     </button>
// );

// const ProgressBar = ({ value }) => (
//     <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//         <div style={{ width: 100, height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 999, overflow: 'hidden' }}>
//             <div style={{ width: `${value}%`, height: '100%', background: 'linear-gradient(90deg,var(--gold),var(--gold-light))', borderRadius: 999 }} />
//         </div>
//         <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gold-light)' }}>{value}%</span>
//     </div>
// );

// const Tag = ({ children, variant = 'gold' }) => {
//     const styles = {
//         gold: { bg: 'var(--gold-glow)', color: 'var(--gold-light)', border: 'var(--gold-border)' },
//         success: { bg: 'rgba(74,222,128,0.12)', color: 'var(--success)', border: 'rgba(74,222,128,0.25)' },
//         info: { bg: 'rgba(96,165,250,0.12)', color: 'var(--info)', border: 'rgba(96,165,250,0.25)' },
//         purple: { bg: 'rgba(167,139,250,0.12)', color: 'var(--purple)', border: 'rgba(167,139,250,0.25)' },
//     };
//     const s = styles[variant] ?? styles.gold;
//     return (
//         <span style={{
//             display: 'inline-flex', alignItems: 'center',
//             fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase',
//             padding: '3px 8px', borderRadius: 999,
//             background: s.bg, color: s.color, border: `1px solid ${s.border}`,
//         }}>
//             {children}
//         </span>
//     );
// };

// const PillBtn = ({ children }) => (
//     <button style={{
//         display: 'inline-flex', alignItems: 'center', gap: 5,
//         fontSize: 12, fontWeight: 600, padding: '6px 14px',
//         borderRadius: 999, background: 'rgba(23,23,29,0.85)',
//         border: '1px solid rgba(255,255,255,0.18)',
//         color: 'var(--text-primary)', cursor: 'pointer',
//     }}>
//         {children}
//     </button>
// );

// const OnlineDot = ({ color = 'var(--success)' }) => (
//     <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: '0 0 0 2px #09090b', flexShrink: 0 }} />
// );

// const SectionLabel = ({ children }) => (
//     <p style={{
//         fontSize: 10, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase',
//         color: 'var(--text-disabled)', margin: '32px 0 12px',
//         display: 'flex', alignItems: 'center', gap: 10,
//     }}>
//         {children}
//         <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.05)' }} />
//     </p>
// );

// /* ════════════════════════════════════════════════════════════
//    MAIN EXAMPLE PAGE
// ════════════════════════════════════════════════════════════ */
// export default function CardExample() {
//     const [openCard, setOpenCard] = useState(true);
//     const [controlledOpen, setControlledOpen] = useState(false);
//     const [singleSel, setSingleSel] = useState(null);
//     const [multiSel, setMultiSel] = useState([]);

//     return (
//         <div style={{ background: '#09090b', minHeight: '100vh', padding: '32px 24px', fontFamily: 'Inter,system-ui,sans-serif', color: 'var(--text-primary)' }}>

//             {/* ── 1. EVERY CARD PROP ─────────────────────────────── */}
//             <SectionLabel>1 — every Card prop at once</SectionLabel>

//             <Card
//                 /* ── polymorphic ── */
//                 as="article"                          // root element type

//                 /* ── header ── */
//                 leftAction={                          // far-left slot
//                     <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                         <DragHandle />
//                         <OnlineDot />
//                         <Avatar initials="AM" />
//                     </div>
//                 }
//                 title="ArticMaze Portfolio CMS"       // header title
//                 subtitle="Full-stack · React Router v7 · Prisma"  // header subtitle
//                 headerMeta={                          // middle slot: progress, timestamp, etc.
//                     <ProgressBar value={87} />
//                 }
//                 badge="Live"                          // shorthand badge text
//                 badgeVariant="success"                // badge color variant
//                 actions={                             // far-right icon buttons
//                     <>
//                         <IconBtn>★</IconBtn>
//                         <IconBtn>✎</IconBtn>
//                         <IconBtn>⋯</IconBtn>
//                     </>
//                 }

//                 /* ── image ── */
//                 image="/projects/articmaze.jpg"       // cover image src
//                 imageAspect="16-9"                    // 16-9 | 4-3 | 1-1 | 3-2 | 21-9
//                 imageAlt="ArticMaze CMS screenshot"   // accessible alt text
//                 mediaOverlay                          // gradient + title/subtitle on image
//                 overlayEyebrow={                      // row above title inside overlay
//                     <>
//                         <Tag variant="gold">FULLSTACK</Tag>
//                         <span style={{ fontSize: 11, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
//                             <OnlineDot /> Public
//                         </span>
//                     </>
//                 }
//                 imageActions={                        // centered on image, revealed on hover
//                     <>
//                         <PillBtn>✎ Edit</PillBtn>
//                         <PillBtn>↗ Live</PillBtn>
//                     </>
//                 }

//                 /* ── reveal overlay ── */
//                 hoverActions={                        // top-right, revealed on card hover
//                     <>
//                         <IconBtn>↗</IconBtn>
//                         <IconBtn>✎</IconBtn>
//                         <IconBtn>🗑</IconBtn>
//                     </>
//                 }

//                 /* ── float badge ── */
//                 floatBadge={                          // centered above card top edge
//                     <Tag variant="gold">★ Featured</Tag>
//                 }

//                 /* ── body ── */
//                 bodyPadding="default"                 // default | compact | flush

//                 /* ── footer (structured) ── */
//                 footerMeta={                          // footer left slot
//                     <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>May 18, 2026</span>
//                 }
//                 footerActions={                       // footer right slot
//                     <>
//                         <IconBtn>↗</IconBtn>
//                         <IconBtn>✎</IconBtn>
//                         <IconBtn>🗑</IconBtn>
//                     </>
//                 }

//                 /* ── visual states ── */
//                 interactive                           // gold hover + translate
//                 // hoverable                          // subtle hover (use one or the other)
//                 // selected                           // gold ring
//                 glow                                  // ambient gold shadow
//                 // disabled                           // opacity 0.38, non-interactive

//                 /* ── status accent bar ── */
//                 status="success"                      // success | danger | warning | info | purple | gold

//                 /* ── collapsible ── */
//                 collapsible                           // header click toggles body
//                 open={openCard}                       // controlled open state
//                 onOpenChange={setOpenCard}            // called with next boolean
//                 // defaultOpen={true}                 // uncontrolled initial state

//                 /* ── selection ── */
//                 id="card-all-props"                   // required for CardGroup selection

//                 /* ── events ── */
//                 onClick={() => console.log('card clicked')}

//                 className="my-custom-class"           // extra class
//                 style={{ marginTop: 24 }}             // inline styles pass through
//             >
//                 {/* body content */}
//                 <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
//                     A full-stack personal portfolio CMS built with React Router v7, Prisma ORM,
//                     and MySQL — featuring project management, skill tracking, and inquiry inbox.
//                 </p>
//                 <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
//                     {['React Router v7', 'TypeScript', 'Prisma ORM', 'MySQL'].map(t => (
//                         <Tag key={t} variant="gold">{t}</Tag>
//                     ))}
//                     {['React', 'Tailwind'].map(t => (
//                         <Tag key={t} variant="purple">{t}</Tag>
//                     ))}
//                 </div>
//             </Card>

//             {/* ── 2. FOOTER FULL OVERRIDE ────────────────────────── */}
//             <SectionLabel>2 — footer (full override replaces footerMeta + footerActions)</SectionLabel>

//             <Card
//                 title="Professional Plan"
//                 subtitle="Most popular choice"
//                 floatBadge={<Tag variant="gold">★ Popular</Tag>}
//                 glow
//                 footer={
//                     /* footer prop = full override — renders whatever you pass */
//                     <button style={{
//                         width: '100%', padding: '13px', fontSize: 13, fontWeight: 600,
//                         background: 'rgba(212,168,67,0.18)', color: 'var(--gold-light)',
//                         border: 'none', borderRadius: '0 0 16px 16px', cursor: 'pointer',
//                     }}>
//                         Get Started →
//                     </button>
//                 }
//             >
//                 <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-.02em', marginBottom: 4 }}>
//                     $799 <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>/ project</span>
//                 </div>
//             </Card>

//             {/* ── 3. LOADING SKELETONS ───────────────────────────── */}
//             <SectionLabel>3 — loading skeleton variants</SectionLabel>

//             <CardGroup cols={3} gap="md">
//                 {/* hint: pass image + headerMeta as booleans to show those skeleton blocks */}
//                 <Card loading />
//                 <Card loading image headerMeta />
//                 <Card loading image footerMeta footerActions />
//             </CardGroup>

//             {/* ── 4. STATUS VARIANTS ─────────────────────────────── */}
//             <SectionLabel>4 — status accent bar</SectionLabel>

//             <CardGroup cols={3} gap="sm">
//                 <Card status="success" title="Deployed" subtitle="All systems nominal" badge="Live" badgeVariant="success" />
//                 <Card status="danger" title="Incident" subtitle="Investigating now" badge="P1" badgeVariant="danger" />
//                 <Card status="warning" title="Degraded" subtitle="Partial outage" badge="Warn" badgeVariant="warning" />
//                 <Card status="info" title="Maintenance" subtitle="Tonight 2 AM UTC" badge="Sched" badgeVariant="info" />
//                 <Card status="purple" title="Beta" subtitle="Early access" badge="Beta" badgeVariant="purple" />
//                 <Card status="gold" title="Featured" subtitle="Editor's pick" badge="Top" badgeVariant="gold" />
//             </CardGroup>

//             {/* ── 5. COLLAPSIBLE CONTROLLED vs UNCONTROLLED ─────── */}
//             <SectionLabel>5 — collapsible: controlled + uncontrolled</SectionLabel>

//             <CardGroup cols={2} gap="md">
//                 {/* controlled */}
//                 <Card
//                     collapsible
//                     open={controlledOpen}
//                     onOpenChange={setControlledOpen}
//                     title="Controlled collapsible"
//                     subtitle={controlledOpen ? 'Click header to collapse' : 'Click header to expand'}
//                     leftAction={<span style={{ fontSize: 16 }}>⚙</span>}
//                 >
//                     <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
//                         This card's open state is controlled externally via <code>open</code> + <code>onOpenChange</code>.
//                     </p>
//                 </Card>

//                 {/* uncontrolled */}
//                 <Card
//                     collapsible
//                     defaultOpen={false}
//                     title="Uncontrolled collapsible"
//                     subtitle="defaultOpen={false}"
//                     leftAction={<span style={{ fontSize: 16 }}>🗄</span>}
//                 >
//                     <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
//                         This card manages its own open state via <code>defaultOpen</code>.
//                     </p>
//                 </Card>
//             </CardGroup>

//             {/* ── 6. BODY PADDING ────────────────────────────────── */}
//             <SectionLabel>6 — bodyPadding variants</SectionLabel>

//             <CardGroup cols={3} gap="md">
//                 <Card title="Default" subtitle="18px padding" bodyPadding="default">
//                     <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Standard body padding for most content.</p>
//                 </Card>
//                 <Card title="Compact" subtitle="10×14px" bodyPadding="compact">
//                     <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tighter — dashboards, sidebars.</p>
//                 </Card>
//                 <Card title="Flush" subtitle="no padding" bodyPadding="flush">
//                     <div style={{ background: 'var(--steel)', height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'var(--text-disabled)' }}>
//                         Full-bleed content
//                     </div>
//                 </Card>
//             </CardGroup>

//             {/* ── 7. IMAGE ASPECTS ───────────────────────────────── */}
//             <SectionLabel>7 — imageAspect variants</SectionLabel>

//             <CardGroup cols={5} gap="sm" autoHeight>
//                 {['16-9', '4-3', '3-2', '1-1', '21-9'].map(aspect => (
//                     <Card key={aspect} imageAspect={aspect} hoverable
//                         image="/placeholder.jpg"
//                         imageAlt={`${aspect} aspect ratio`}
//                     >
//                         <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>{aspect}</p>
//                     </Card>
//                 ))}
//             </CardGroup>

//             {/* ── 8. POLYMORPHIC ROOT ────────────────────────────── */}
//             <SectionLabel>8 — polymorphic root (as + href)</SectionLabel>

//             <CardGroup cols={3} gap="md">
//                 <Card as="article" title="as=article" subtitle="Semantic HTML" hoverable />
//                 <Card as="section" title="as=section" subtitle="Section element" hoverable />
//                 <Card as="a" href="https://example.com" title="as=a with href" subtitle="Opens link" interactive />
//             </CardGroup>

//             {/* ── 9. VISUAL STATES ───────────────────────────────── */}
//             <SectionLabel>9 — visual states</SectionLabel>

//             <CardGroup cols={4} gap="md">
//                 <Card title="Default" subtitle="No state" />
//                 <Card title="Hoverable" subtitle="Subtle lift" hoverable />
//                 <Card title="Interactive" subtitle="Gold hover" interactive onClick={() => { }} />
//                 <Card title="Selected" subtitle="Gold ring" selected interactive />
//                 <Card title="Glow" subtitle="Ambient shadow" glow />
//                 <Card title="Disabled" subtitle="Non-interactive" disabled />
//                 <Card title="Loading" loading />
//                 <Card title="Glow + Sel" subtitle="Combined" glow selected />
//             </CardGroup>

//             {/* ── 10. CARDGROUP: LAYOUT MODES ───────────────────── */}
//             <SectionLabel>10 — CardGroup layout modes</SectionLabel>

//             {/* fixed cols + gap number */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', marginBottom: 8 }}>cols=3, gap=12</p>
//             <CardGroup cols={3} gap={12}>
//                 <Card title="One" hoverable />
//                 <Card title="Two" hoverable />
//                 <Card title="Three" hoverable />
//             </CardGroup>

//             {/* responsive cols object */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>cols={`{sm:1, md:2, lg:3}`}, gap="lg"</p>
//             <CardGroup cols={{ sm: 1, md: 2, lg: 3 }} gap="lg">
//                 <Card title="Responsive A" hoverable />
//                 <Card title="Responsive B" hoverable />
//                 <Card title="Responsive C" hoverable />
//             </CardGroup>

//             {/* autoHeight */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>cols=3, autoHeight — each card sizes to content</p>
//             <CardGroup cols={3} gap="md" autoHeight>
//                 <Card title="Short" hoverable><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>One line.</p></Card>
//                 <Card title="Medium" hoverable><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Two lines of content here to show the difference in height between cards.</p></Card>
//                 <Card title="Tall" hoverable><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Three lines of content that make this card taller than the others — autoHeight lets each card size independently.</p></Card>
//             </CardGroup>

//             {/* equalHeight (default) */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>cols=3, equalHeight (default) — all cards stretch to tallest</p>
//             <CardGroup cols={3} gap="md">
//                 <Card title="Short" hoverable><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>One line.</p></Card>
//                 <Card title="Medium" hoverable><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Two lines of content here.</p></Card>
//                 <Card title="Tall" hoverable><p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Three lines — all cards match this height.</p></Card>
//             </CardGroup>

//             {/* masonry */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>masonry, cols=3, gap="md"</p>
//             <CardGroup masonry cols={3} gap="md">
//                 {[80, 120, 60, 100, 140, 70].map((h, i) => (
//                     <Card key={i} title={`Card ${i + 1}`} hoverable>
//                         <div style={{ height: h, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }} />
//                     </Card>
//                 ))}
//             </CardGroup>

//             {/* divided vertical */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>divided — shared borders, no gap</p>
//             <CardGroup divided>
//                 <Card title="Step 1" subtitle="Install dependencies"
//                     leftAction={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-disabled)', minWidth: 20 }}>01</span>}
//                     badge="Done" badgeVariant="success"
//                 />
//                 <Card title="Step 2" subtitle="Configure environment"
//                     leftAction={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-disabled)', minWidth: 20 }}>02</span>}
//                     badge="Active" badgeVariant="warning"
//                 />
//                 <Card title="Step 3" subtitle="Run dev server"
//                     leftAction={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-disabled)', minWidth: 20 }}>03</span>}
//                     badge="Next" badgeVariant="info"
//                 />
//             </CardGroup>

//             {/* divided horizontal row */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>divided + row — horizontal join</p>
//             <CardGroup divided row>
//                 {[['98', 'Perf', 'var(--success)'], ['100', 'SEO', 'var(--gold-light)'], ['94', 'A11y', 'var(--info)'], ['92', 'BP', 'var(--purple)']].map(([val, label, color]) => (
//                     <Card key={label}>
//                         <div style={{ textAlign: 'center' }}>
//                             <div style={{ fontSize: 24, fontWeight: 800, color, letterSpacing: '-.02em' }}>{val}</div>
//                             <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginTop: 2 }}>{label}</div>
//                         </div>
//                     </Card>
//                 ))}
//             </CardGroup>

//             {/* ── 11. CARDGROUP SELECTION ────────────────────────── */}
//             <SectionLabel>11 — CardGroup selection modes</SectionLabel>

//             {/* single selection */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', marginBottom: 8 }}>selectionMode="single" — selectedId: {singleSel ?? 'none'}</p>
//             <CardGroup
//                 cols={3}
//                 gap="md"
//                 selectionMode="single"
//                 selectedIds={singleSel}
//                 onSelectionChange={setSingleSel}
//             >
//                 <Card id="starter" title="Starter" subtitle="$9 / mo" interactive leftAction={<span style={{ fontSize: 18 }}>📱</span>} />
//                 <Card id="pro" title="Pro" subtitle="$29 / mo" interactive leftAction={<span style={{ fontSize: 18 }}>💻</span>} badge="Popular" badgeVariant="gold" />
//                 <Card id="enterprise" title="Enterprise" subtitle="Custom" interactive leftAction={<span style={{ fontSize: 18 }}>🏢</span>} />
//             </CardGroup>

//             {/* multi selection */}
//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '16px 0 8px' }}>
//                 selectionMode="multi" — selected: [{multiSel.join(', ') || 'none'}]
//             </p>
//             <CardGroup
//                 cols={4}
//                 gap="sm"
//                 selectionMode="multi"
//                 selectedIds={multiSel}
//                 onSelectionChange={setMultiSel}
//             >
//                 {['React', 'TypeScript', 'Shopify', 'Node.js'].map(skill => (
//                     <Card key={skill} id={skill} title={skill} interactive hoverable />
//                 ))}
//             </CardGroup>

//             {/* ── 12. GAP PRESETS ────────────────────────────────── */}
//             <SectionLabel>12 — CardGroup gap presets + array syntax</SectionLabel>

//             {['xs', 'sm', 'md', 'lg'].map(g => (
//                 <div key={g} style={{ marginBottom: 12 }}>
//                     <p style={{ fontSize: 11, color: 'var(--text-disabled)', marginBottom: 6 }}>gap="{g}"</p>
//                     <CardGroup cols={4} gap={g}>
//                         {['A', 'B', 'C', 'D'].map(l => <Card key={l} title={l} />)}
//                     </CardGroup>
//                 </div>
//             ))}

//             <p style={{ fontSize: 11, color: 'var(--text-disabled)', marginBottom: 6 }}>gap={`{[24, 8]}`} — rowGap=24, colGap=8</p>
//             <CardGroup cols={3} gap={[24, 8]}>
//                 <Card title="Row gap 24" subtitle="Col gap 8" />
//                 <Card title="Row gap 24" subtitle="Col gap 8" />
//                 <Card title="Row gap 24" subtitle="Col gap 8" />
//                 <Card title="Row gap 24" subtitle="Col gap 8" />
//                 <Card title="Row gap 24" subtitle="Col gap 8" />
//                 <Card title="Row gap 24" subtitle="Col gap 8" />
//             </CardGroup>

//         </div>
//     );
// }


import { useState } from 'react';
import { Card, CardGroup } from '../../appComponents/components/Card';

export default function CardExample() {
    const [isOpen, setIsOpen] = useState(true);
    const [selected, setSelected] = useState(['pro']);

    return (
        <div style={{ padding: '50px' }}>
            <CardGroup
                cols={{ sm: 1, md: 2, lg: 3 }}
                gap="md"
                autoHeight
                selectionMode="multi"
                selectedIds={selected}
                onSelectionChange={setSelected}
            >
                <Card
                    /* ── polymorphic ── */
                    as="article"
                    href={undefined}

                    /* ── header: left → right ── */
                    leftAction={
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5, opacity: .4, cursor: 'grab' }}>
                                {[...Array(6)].map((_, i) => <span key={i} style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--text-secondary)', display: 'block' }} />)}
                            </span>
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--gold-glow)', border: '1.5px solid var(--gold-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--gold-light)', flexShrink: 0 }}>
                                AM
                            </div>
                        </div>
                    }
                    title="ArticMaze Portfolio CMS"
                    subtitle="React Router v7 · Prisma · MySQL"
                    headerMeta={
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 80, height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 999, overflow: 'hidden' }}>
                                <div style={{ width: '87%', height: '100%', background: 'linear-gradient(90deg, var(--gold), var(--gold-light))', borderRadius: 999 }} />
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--gold-light)' }}>87%</span>
                        </div>
                    }
                    badge="Live"
                    badgeVariant="success"
                    actions={
                        <>
                            {['★', '✎', '⋯'].map(icon => (
                                <button key={icon} style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.06)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 13, flexShrink: 0 }}>
                                    {icon}
                                </button>
                            ))}
                        </>
                    }

                    /* ── image ── */
                    image="/projects/articmaze.jpg"
                    imageAspect="16-9"
                    imageAlt="ArticMaze CMS screenshot"
                    mediaOverlay
                    overlayEyebrow={
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', padding: '2px 8px', borderRadius: 999, background: 'var(--gold-glow)', color: 'var(--gold-light)', border: '1px solid var(--gold-border)' }}>FULLSTACK</span>
                            <span style={{ fontSize: 11, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} /> Public
                            </span>
                        </div>
                    }
                    imageActions={
                        <div style={{ display: 'flex', gap: 8 }}>
                            {['✎ Edit', '↗ Live'].map(label => (
                                <button key={label} style={{ fontSize: 12, fontWeight: 600, padding: '6px 14px', borderRadius: 999, background: 'rgba(23,23,29,0.85)', border: '1px solid rgba(255,255,255,0.18)', color: 'var(--text-primary)', cursor: 'pointer' }}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    }

                    /* ── hover overlay ── */
                    hoverActions={
                        <div style={{ display: 'flex', gap: 5 }}>
                            {['↗', '✎', '🗑'].map(icon => (
                                <button key={icon} style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 13 }}>
                                    {icon}
                                </button>
                            ))}
                        </div>
                    }

                    /* ── float badge ── */
                    floatBadge={
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, padding: '5px 14px', borderRadius: 999, background: 'var(--gold)', color: '#000' }}>
                            ★ Featured
                        </span>
                    }

                    /* ── body ── */
                    bodyPadding="default"

                    /* ── footer ── */
                    footerMeta={
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>May 18, 2026</span>
                    }
                    footerActions={
                        <div style={{ display: 'flex', gap: 5 }}>
                            {['↗', '✎', '🗑'].map(icon => (
                                <button key={icon} style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.06)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 12 }}>
                                    {icon}
                                </button>
                            ))}
                        </div>
                    }

                    /* ── visual states ── */
                    interactive
                    selected={selected.includes('articmaze')}
                    glow
                    // hoverable
                    // disabled

                    /* ── status bar ── */
                    status="success"

                    /* ── loading skeleton ── */
                    loading={false}

                    /* ── collapsible ── */
                    collapsible
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    // defaultOpen={true}

                    /* ── selection ── */
                    id="articmaze"

                    /* ── events ── */
                    onClick={() => console.log('card clicked')}

                    className=""
                    style={{ marginTop: 24 }}
                >
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 12 }}>
                        A full-stack personal portfolio CMS — project management, skill tracking, and inquiry inbox.
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {['React Router v7', 'TypeScript', 'Prisma ORM', 'MySQL'].map(t => (
                            <span key={t} style={{ fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 999, background: 'var(--gold-glow)', color: 'var(--gold-light)', border: '1px solid var(--gold-border)' }}>{t}</span>
                        ))}
                    </div>
                </Card>
            </CardGroup>
        </div>
    );
}