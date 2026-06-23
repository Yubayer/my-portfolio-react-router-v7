import { Link, useNavigate } from "react-router";
import { useEffect, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// React Router v7 — this file goes in app/routes/$.jsx
// The $ catch-all route handles all unmatched URLs.
// ─────────────────────────────────────────────────────────────────────────────

export function meta() {
  return [
    { title: "404 — Page Not Found" },
    { name: "description", content: "The page you are looking for does not exist." },
  ];
}

// Floating particle component
function Particle({ style }) {
  return <div className="nf-particle" style={style} aria-hidden="true" />;
}

// Glitch text component
function GlitchText({ text }) {
  return (
    <div className="nf-glitch" data-text={text} aria-label={text}>
      {text}
    </div>
  );
}

export default function NotFoundPage() {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [count, setCount] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 40);
    return () => clearTimeout(t);
  }, []);

  // Countdown to auto-redirect home
  useEffect(() => {
    if (count <= 0) { navigate("/dashboard"); return; }
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [count, navigate]);

  // Generate particles
  const particles = Array.from({ length: 30 }, (_, i) => ({
    key: i,
    style: {
      "--x": `${Math.random() * 100}%`,
      "--y": `${Math.random() * 100}%`,
      "--size": `${1 + Math.random() * 3}px`,
      "--delay": `${Math.random() * 6}s`,
      "--dur": `${4 + Math.random() * 6}s`,
      "--op": `${0.2 + Math.random() * 0.5}`,
    },
  }));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oxanium:wght@300;400;700;800&family=DM+Sans:wght@300;400&display=swap');

        /* ── Tokens ── */
        .nf-root {
          --gold:       #c9a84c;
          --gold-mid:   #c9a84c55;
          --gold-dim:   #c9a84c18;
          --gold-glow:  #c9a84c12;
          --bg:         #080810;
          --bg-card:    #0f0f18;
          --border:     rgba(255,255,255,0.06);
          --border-gold: rgba(201,168,76,0.25);
          --text:       #e4e4e8;
          --text-muted: #555566;
          --text-dim:   #2a2a38;
          --red:        #ff4455;
          --font-display: 'Oxanium', monospace;
          --font-body:    'DM Sans', system-ui, sans-serif;
          --ease-spring:  cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* ── Shell ── */
        .nf-root {
          min-height: 100vh;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-body);
          color: var(--text);
          position: relative;
          overflow: hidden;
          padding: 2rem;
        }

        /* ── Particles ── */
        .nf-particles {
          position: absolute;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .nf-particle {
          position: absolute;
          left: var(--x);
          top: var(--y);
          width: var(--size);
          height: var(--size);
          border-radius: 50%;
          background: var(--gold);
          opacity: 0;
          animation: particleDrift var(--dur) var(--delay) ease-in-out infinite;
        }

        @keyframes particleDrift {
          0%   { opacity: 0;        transform: translateY(0) scale(0.5); }
          20%  { opacity: var(--op); }
          80%  { opacity: var(--op); }
          100% { opacity: 0;        transform: translateY(-40px) scale(1.2); }
        }

        /* ── Glow orbs ── */
        .nf-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(100px);
          pointer-events: none;
          animation: orbPulse 8s ease-in-out infinite alternate;
        }

        .nf-orb--1 {
          width: 500px; height: 500px;
          top: -150px; left: -100px;
          background: radial-gradient(circle, #c9a84c0d, transparent 70%);
        }

        .nf-orb--2 {
          width: 400px; height: 400px;
          bottom: -100px; right: -80px;
          background: radial-gradient(circle, #ff445508, transparent 70%);
          animation-direction: alternate-reverse;
          animation-duration: 10s;
        }

        @keyframes orbPulse {
          from { transform: scale(1)    rotate(0deg); }
          to   { transform: scale(1.15) rotate(8deg); }
        }

        /* ── Grid ── */
        .nf-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
          background-size: 60px 60px;
          pointer-events: none;
          mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
        }

        /* ── Scan line ── */
        .nf-scanline {
          position: absolute;
          left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--gold-mid), transparent);
          animation: scan 6s linear infinite;
          pointer-events: none;
          opacity: 0.4;
        }

        @keyframes scan {
          from { top: -2px; }
          to   { top: 100%; }
        }

        /* ── Card ── */
        .nf-card {
          position: relative;
          z-index: 10;
          text-align: center;
          max-width: 560px;
          width: 100%;

          opacity: 0;
          transform: translateY(28px) scale(0.96);
          transition:
            opacity  0.7s var(--ease-spring),
            transform 0.7s var(--ease-spring);
        }

        .nf-card.is-visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        /* ── 404 glitch number ── */
        .nf-glitch {
          font-family: var(--font-display);
          font-size: clamp(7rem, 20vw, 11rem);
          font-weight: 800;
          line-height: 0.9;
          color: transparent;
          -webkit-text-stroke: 1px rgba(201,168,76,0.35);
          letter-spacing: -0.04em;
          position: relative;
          user-select: none;
          margin-bottom: 0.5rem;
          animation: glitchBase 5s infinite;
        }

        .nf-glitch::before,
        .nf-glitch::after {
          content: attr(data-text);
          position: absolute;
          inset: 0;
          font-family: var(--font-display);
          font-weight: 800;
          letter-spacing: -0.04em;
        }

        .nf-glitch::before {
          color: var(--gold);
          -webkit-text-stroke: 0;
          clip-path: polygon(0 30%, 100% 30%, 100% 50%, 0 50%);
          animation: glitch1 5s infinite;
          opacity: 0.7;
        }

        .nf-glitch::after {
          color: var(--red);
          -webkit-text-stroke: 0;
          clip-path: polygon(0 55%, 100% 55%, 100% 70%, 0 70%);
          animation: glitch2 5s infinite;
          opacity: 0.5;
        }

        @keyframes glitchBase {
          0%, 90%, 100% { transform: none; }
          91%  { transform: skewX(-1deg); }
          92%  { transform: skewX(1deg); }
          93%  { transform: none; }
          95%  { transform: skewX(-0.5deg); }
          96%  { transform: none; }
        }

        @keyframes glitch1 {
          0%, 90%, 100% { transform: translateX(0); }
          91%  { transform: translateX(-4px); }
          92%  { transform: translateX(4px); }
          93%  { transform: translateX(0); }
          95%  { transform: translateX(-2px); }
          96%  { transform: translateX(0); }
        }

        @keyframes glitch2 {
          0%, 90%, 100% { transform: translateX(0); }
          91%  { transform: translateX(4px); }
          92%  { transform: translateX(-4px); }
          93%  { transform: translateX(0); }
          95%  { transform: translateX(2px); }
          96%  { transform: translateX(0); }
        }

        /* ── Error code badge ── */
        .nf-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: rgba(255,68,85,0.08);
          border: 1px solid rgba(255,68,85,0.2);
          border-radius: 999px;
          padding: 0.3rem 0.875rem;
          font-family: var(--font-display);
          font-size: 0.68rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #ff8899;
          margin-bottom: 1.5rem;

          opacity: 0;
          animation: fadeUp 0.5s var(--ease-spring) 0.3s forwards;
        }

        .nf-badge::before {
          content: '';
          width: 5px; height: 5px;
          border-radius: 50%;
          background: var(--red);
          box-shadow: 0 0 6px var(--red);
          animation: blink 1.2s ease-in-out infinite;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.2; }
        }

        /* ── Headline ── */
        .nf-headline {
          font-family: var(--font-display);
          font-size: clamp(1.25rem, 4vw, 1.75rem);
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.02em;
          margin-bottom: 0.875rem;

          opacity: 0;
          animation: fadeUp 0.5s var(--ease-spring) 0.4s forwards;
        }

        /* ── Description ── */
        .nf-desc {
          font-size: 0.9rem;
          color: var(--text-muted);
          line-height: 1.7;
          max-width: 380px;
          margin: 0 auto 2rem;

          opacity: 0;
          animation: fadeUp 0.5s var(--ease-spring) 0.5s forwards;
        }

        /* ── Divider ── */
        .nf-divider {
          width: 60px;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--gold), transparent);
          margin: 0 auto 2rem;

          opacity: 0;
          animation: fadeUp 0.5s var(--ease-spring) 0.55s forwards;
        }

        /* ── Buttons ── */
        .nf-actions {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.875rem;
          flex-wrap: wrap;
          margin-bottom: 2.5rem;

          opacity: 0;
          animation: fadeUp 0.5s var(--ease-spring) 0.6s forwards;
        }

        .nf-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.65rem 1.375rem;
          border-radius: 9px;
          font-family: var(--font-display);
          font-size: 0.8rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-decoration: none;
          cursor: pointer;
          border: none;
          transition:
            transform 0.18s var(--ease-spring),
            box-shadow 0.18s ease,
            opacity 0.18s ease;
        }

        .nf-btn:hover { transform: translateY(-2px); }
        .nf-btn:active { transform: none; }

        .nf-btn--primary {
          background: linear-gradient(135deg, #c9a84c, #9e7828);
          color: #080810;
          box-shadow: 0 4px 18px var(--gold-mid);
        }

        .nf-btn--primary:hover {
          box-shadow: 0 8px 28px var(--gold-mid);
        }

        .nf-btn--ghost {
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--border);
          color: var(--text-muted);
        }

        .nf-btn--ghost:hover {
          border-color: var(--border-gold);
          color: var(--text);
          background: rgba(255,255,255,0.07);
        }

        /* ── Countdown ── */
        .nf-countdown {
          font-family: var(--font-display);
          font-size: 0.72rem;
          color: var(--text-dim);
          letter-spacing: 0.08em;

          opacity: 0;
          animation: fadeUp 0.5s var(--ease-spring) 0.7s forwards;
        }

        .nf-countdown span {
          color: var(--gold);
          font-weight: 600;
        }

        /* ── Shared animation ── */
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="nf-root">
        {/* Background layers */}
        <div className="nf-grid" aria-hidden="true" />
        <div className="nf-orb nf-orb--1" aria-hidden="true" />
        <div className="nf-orb nf-orb--2" aria-hidden="true" />
        <div className="nf-scanline" aria-hidden="true" />

        {/* Particles */}
        <div className="nf-particles" aria-hidden="true">
          {particles.map((p) => (
            <Particle key={p.key} style={p.style} />
          ))}
        </div>

        {/* Card */}
        <div className={`nf-card${mounted ? " is-visible" : ""}`}>

          {/* 404 glitch */}
          <GlitchText text="404" />

          {/* Badge */}
          <div className="nf-badge">Page not found</div>

          {/* Headline */}
          <h1 className="nf-headline">You've drifted off the map.</h1>

          {/* Description */}
          <p className="nf-desc">
            The page you're looking for doesn't exist, was moved, or
            has been permanently removed from this server.
          </p>

          {/* Divider */}
          <div className="nf-divider" aria-hidden="true" />

          {/* Actions */}
          <div className="nf-actions">
            <Link to="/" className="nf-btn nf-btn--primary">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              Go Home
            </Link>
            <button
              type="button"
              className="nf-btn nf-btn--ghost"
              onClick={() => window.history.back()}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Go Back
            </button>
          </div>

          {/* Countdown */}
          <p className="nf-countdown">
            Redirecting to dashboard home in <span>{count}</span>s
          </p>
        </div>
      </div>
    </>
  );
}