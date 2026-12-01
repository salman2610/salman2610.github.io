<div align="center">

# P. Salmanul Faris

### Security Engineer · Penetration Tester · AI Developer · Full-Stack

[![Portfolio](https://img.shields.io/badge/🌐_Live_Portfolio-salman2610.github.io-3b82f6?style=for-the-badge)](https://salman2610.github.io)
[![Resume](https://img.shields.io/badge/📄_Resume-Download_PDF-10b981?style=for-the-badge)](./Salmanul_Faris_Cybersecurity_Resume%20.pdf)

<br/>

> *"Security is not a product, but a process."* — Bruce Schneier

</div>

---

## 👾 About This Repository

This repo powers my **personal portfolio**: a hand-built, interactive site with no framework and no build step. It is designed to show three complementary capabilities:

1. **Design & Creative Engineering**: visual storytelling, typography, motion design, interactive interfaces, WebGL, CSS and creative frontend engineering.
2. **Cybersecurity Engineering**: VAPT, application security, infrastructure security, penetration testing and security research.
3. **Software & Product Development**: SiteReliant, ProofLayer, RedScribe, AI tooling, full-stack development and product architecture.

The page is one continuous story. A heap of glass padlocks and keys falls into the hero and can be shoved around with the cursor. On scroll the pile unlocks and dissolves into particles, and one padlock and key stay with you, acting out each section until they become the particle **S** in the footer.

---

## 🔐 Who Am I?

```
Name      : P. Salmanul Faris
Role      : Security Engineer · Penetration Tester · AI Developer · Full-Stack
Focus     : Creative engineering · Web / API / Android VAPT (OWASP Top 10) · Secure product development
Based in  : Kozhikode, Kerala, India
Status    : [ OPEN TO OPPORTUNITIES ]
```

---

## ✨ Site Features

- **Unified Three.js S-Monogram Identity**: A single GPU-accelerated WebGL particle system (`#morphWebgl`) that assembles into a sculpted double-ribbon **S** monogram in the hero, responds to pointer repulsion and click pulses, and morphs via chapter-synchronized GSAP ScrollTriggers into ultrasonic wave rings, an architectural grid, a 3D cybersecurity network graph, and back into the **S** finale at the closing section.
- **Vapour Role Disintegration**: Canvas 2D particle-disintegration cycle (`Security Engineer`, `Penetration Tester`, `AI & Full-Stack Developer`, `Creative Technologist`) paired with editorial Instrument Serif + Syne typography.
- **Interactive Ultrasonic Interferometry**: Pointer-reactive wave interference and optical dispersion simulation honoring my M.Sc. Physics background.
- **Unified Attack Story & 6-Stage OWASP Methodology**: Pinned interactive simulation (`00 App → 01 Recon → 02 Map → 03 Test → 04 Exploit → 05 Report → 06 Remediate → Closed`) with animated network topology packet pulses, live browser state, and telemetry log.
- **Product-First Art-Directed Case Studies**: Real product screenshots first (RedScribe, SiteReliant, Purple Agent, ProofLayer) with architecture workflow strips, 3D hover parallax, magnifying glass lens, SVG liquid distortion, and dedicated case-study pages.
- **Pinned 3D Certifications Coverflow**: Full-scroll 3D carousel across all seven verified certificates with accessible fullscreen lightbox.
- **Interactive Terminal (`whoami`, `help`, `sudo`)**, `⌘K` Command Palette, opt-in procedural Web Audio SFX, draggable Kozhikode globe, adaptive performance budgets, and `prefers-reduced-motion` + static SVG fallbacks.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Structure** | Semantic HTML5 (`index.html`), modular CSS (`assets/styles.css`, `assets/case.css`), vanilla JS (`src/app.src.js` → `assets/app.js`) |
| **3D & Shaders** | Three.js r149 UMD, **self-hosted** in `vendor/` with SHA-384 Subresource Integrity |
| **Motion & Scroll** | GSAP 3 + ScrollTrigger + Lenis, **self-hosted** in `vendor/` with SHA-384 SRI |
| **Fonts** | Instrument Serif · Syne · Inter, **self-hosted** (`fonts/`), zero third-party requests |
| **Hosting** | GitHub Pages |

If the 3D library fails to load, the page still works and simply skips the padlocks.

---

## 🚀 Selected Work

| Project | What it is | Links |
|---------|-----------|-------|
| **RedScribe** | Self-hosted, AI-powered pentest report generation platform (FastAPI, Next.js). In development. | [Live](https://redscribe-2291.vercel.app/) · [Repo](https://github.com/salman2610/redscribe) |
| **SiteReliant** | Website operations platform for agencies: HTTP, TLS, DNS and TCP monitoring, synthetic browser journeys with an evidence vault, root-cause hints, and fix verification before an incident can close. White-label client portals and SLA reports. | [Live](https://site-reliant.vercel.app/) · [Repo](https://github.com/salman2610/SiteReliant) |
| **Purple Agent** | Server monitoring agent with centralised telemetry and JWT-authenticated communication. | [Live](https://purple-agent-omega.vercel.app/) · [Repo](https://github.com/salman2610/purple-agent) |
| **ProofLayer** | Verifies that a security fix really worked: replays the attack and alternate routes, returns one of five verdicts, and issues a sealed proof record anyone can check offline. | [Live](https://proof-layer-zeta.vercel.app) · [Repo](https://github.com/salman2610/ProofLayer) |
| **AI Vulnerability Scanner** | ML-assisted scanner that maps findings to CVSS v3.1 and prioritises the fixes. | [Repo](https://github.com/salman2610/ai-vuln-scanner) |
| **OWASP Security Framework** | Modular Python pipeline (Nmap, Nikto, Nuclei, API fuzzing) with OWASP Top 10 mapping and HTML reports. | [Repo](https://github.com/salman2610/OWASP-Framework) |
| **Purple Team Framework** | Real-time threat-hunting dashboard mapped to MITRE ATT&CK (FastAPI + React). | [Repo](https://github.com/salman2610/PurpleTeam-Project) |

---

## 🗂️ Repository Structure

```
salman2610.github.io/
│
├── 📄  index.html                    # Page markup, metadata and Content-Security-Policy
├── 🎨  assets/
│   ├── styles.css                    # All styles (incl. self-hosted @font-face)
│   └── app.js                        # All behaviour (no inline scripts)
├── 🔤  fonts/                        # Syne and Inter, woff2
├── 🧊  vendor/three.min.js           # Three.js r158, SRI-pinned
├── 🖼️  og.png                        # Social preview image
├── 🔐  .well-known/security.txt      # How to report a vulnerability
├── 🤖  robots.txt · sitemap.xml
├── ⚙️  _headers                      # Real security headers (Netlify / Cloudflare Pages only)
├── 🖼️  Assets/                       # Images & media files (existing)
├── 📋  Salmanul_Faris_Cybersecurity_Resume.pdf
└── 🔍  Redacted Report.pdf
```

---

## ▶️ Run Locally

The page loads its script and styles as separate files, so serve the folder instead of opening `index.html` directly:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

---

## 🔒 Security

A security engineer's site should be hard to attack. What is in place, and what isn't:

- **Strict Content-Security-Policy** (meta tag): `script-src 'self'`, no inline scripts, no `eval`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, `frame-src 'none'`, `upgrade-insecure-requests`. Tested: injected inline scripts and inline event handlers are blocked.
- **Zero third-party requests**: fonts and Three.js are self-hosted, so there is nothing to tamper with and no visitor data goes to a CDN. Three.js is loaded with a **Subresource Integrity** hash.
- **No XSS sinks fed by users**: the hero terminal prints with `textContent`, and its command lookup only accepts its own commands (no prototype lookups).
- **Clickjacking guard**: the page refuses to render inside someone else's frame.
- **Link hygiene**: every external link uses `rel="noopener noreferrer"`; a `Referrer-Policy` is set.
- **No cookies, no storage, no tracking, no network calls from the page.**
- **Accessibility as security hygiene**: dialogs trap focus, restore it on close, and make the page behind inert; the global arrow-key shortcut never fires while typing.
- **`security.txt`** at `/.well-known/security.txt` for responsible disclosure.

Limits: GitHub Pages cannot send HTTP response headers, so `frame-ancestors`, HSTS and `X-Frame-Options` can't be set there. The `_headers` file contains the full set for Netlify or Cloudflare Pages. `style-src` still allows inline styles because the page sets some styles per element.

---

## 🏅 Certifications

| | Certification | Issuer | Year |
|--|--------------|--------|------|
| 🛡️ | Certified Penetration Tester (CPT v3) | RedTeam Hacker Academy | 2025 |
| 🎯 | Ethical Hacker | Cisco Networking Academy | 2025 |
| 🌐 | Fortinet Certified Associate in Cybersecurity | Fortinet | 2025 |
| 🔗 | Cyber Threat Management | Cisco Networking Academy | 2025 |
| 🔧 | FortiGate 7.6 Operator (NSE 3) | Fortinet | 2025 |
| 🕵️ | Advent of Cyber 2024 | TryHackMe | 2025 |
| 💻 | Advanced Program in Full Stack Software Engineering | NIIT | 2021 |

---

## 🙏 Credits

The vapour text effect is adapted from the *VaporizeTextCycle* component on [21st.dev](https://21st.dev). The glass-material and DOM-plus-WebGL approach was inspired by the write-ups of other portfolios, rebuilt here from scratch.

---

## 📊 GitHub Stats

<div align="center">

![GitHub Stats](https://github-readme-stats.vercel.app/api?username=salman2610&show_icons=true&theme=tokyonight&hide_border=true&bg_color=0a0a0f&title_color=3b82f6&icon_color=f59e0b&text_color=a0a0b0)

</div>

---

<div align="center">

*Built with 🖤 · © 2026 P. Salmanul Faris*

</div>
