(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;

  /* Always start cleanly at the Hero on reload (even if #work was left in the URL) or when no #hash is present */
  var navEntry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  var isReload = !!(navEntry && navEntry.type === "reload");
  if (isReload && location.hash) {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  }
  if ("scrollRestoration" in history && (isReload || !location.hash)) {
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }

  /* ---------- Anti-framing guard (active on GitHub Pages) ---------- */
  (function () {
    try {
      if (window.top !== window.self && location.hostname === "salman2610.github.io") {
        document.documentElement.style.display = "none";
        window.top.location = window.self.location;
      }
    } catch (e) {
      document.documentElement.style.display = "none";
    }
  })();

  /* ---------- Accessible dialog manager ---------- */
  var dlg = (function () {
    var stack = [];
    function focusables(root) {
      return Array.prototype.slice
        .call(root.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])'))
        .filter(function (el) {
          return el.offsetParent !== null || el === document.activeElement;
        });
    }
    function setBgInert(on) {
      ["main-content", "siteNav", "chapterRail"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.inert = on;
      });
    }
    function onKey(e) {
      var top = stack[stack.length - 1];
      if (!top) return;
      if (e.key === "Escape") {
        e.preventDefault();
        top.close();
        return;
      }
      if (e.key !== "Tab") return;
      var f = focusables(top.box);
      if (!f.length) {
        e.preventDefault();
        return;
      }
      var first = f[0],
        last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !top.box.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !top.box.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
    return {
      open: function (box, close, initial) {
        stack.push({ box: box, close: close, opener: document.activeElement });
        if (stack.length === 1) {
          setBgInert(true);
          document.addEventListener("keydown", onKey, true);
        }
        setTimeout(function () {
          var t = initial || focusables(box)[0] || box;
          if (t && t.focus) t.focus();
        }, 30);
      },
      close: function (box) {
        var i = stack.map(function (x) { return x.box; }).indexOf(box);
        if (i < 0) return;
        var it = stack.splice(i, 1)[0];
        if (!stack.length) {
          setBgInert(false);
          document.removeEventListener("keydown", onKey, true);
        }
        if (it.opener && it.opener.focus && document.contains(it.opener)) it.opener.focus();
      }
    };
  })();

  /* ---------- Procedural Web Audio SFX (opt-in) ---------- */
  var SFX = (function () {
    var ctx = null, master = null, enabled = false, drone = null;
    function ensure() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.14;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return true;
    }
    function tone(freq, dur, type, gain) {
      if (!enabled || !ctx) return;
      var o = ctx.createOscillator(), gn = ctx.createGain(), t0 = ctx.currentTime;
      o.type = type || "sine";
      o.frequency.value = freq;
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.linearRampToValueAtTime(gain || 0.35, t0 + 0.008);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(gn);
      gn.connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }
    return {
      toggle: function () {
        enabled = !enabled;
        if (enabled) ensure();
        else this.droneExit();
        return enabled;
      },
      hover: function () { tone(640 + Math.random() * 50, 0.04, "sine", 0.18); },
      click: function () { tone(290, 0.07, "triangle", 0.28); },
      key: function () { tone(1300 + Math.random() * 240, 0.015, "square", 0.08); },
      chime: function () {
        if (!enabled) return;
        [523.25, 659.25, 783.99].forEach(function (f, i) {
          setTimeout(function () { tone(f, 0.38, "sine", 0.3); }, i * 110);
        });
      },
      unlock: function () {
        if (!enabled) return;
        tone(180, 0.045, "triangle", 0.38);
        setTimeout(function () { tone(320, 0.05, "triangle", 0.32); }, 55);
        setTimeout(function () { tone(660, 0.28, "sine", 0.28); }, 125);
      },
      droneEnter: function () {
        if (!enabled || !ctx || drone) return;
        var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), gn = ctx.createGain();
        o1.type = "sine"; o2.type = "sine";
        o1.frequency.value = 104; o2.frequency.value = 112;
        gn.gain.value = 0.0001;
        o1.connect(gn); o2.connect(gn); gn.connect(master);
        o1.start(); o2.start();
        gn.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.6);
        drone = { o1: o1, o2: o2, gn: gn };
      },
      droneUpdate: function (t) {
        if (!drone || !ctx) return;
        drone.o2.frequency.setTargetAtTime(112 + t * 24, ctx.currentTime, 0.25);
      },
      droneExit: function () {
        if (!drone || !ctx) return;
        var d = drone; drone = null;
        d.gn.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.28);
        setTimeout(function () { try { d.o1.stop(); d.o2.stop(); } catch (e) {} }, 800);
      }
    };
  })();

  (function () {
    var btn = document.getElementById("soundToggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var on = SFX.toggle();
      btn.classList.toggle("on", on);
      btn.textContent = on ? "SFX ON" : "SFX OFF";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) SFX.click();
    });
    var lastHover = null;
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest("a,button");
      if (!t || t === lastHover) return;
      lastHover = t;
      SFX.hover();
    });
    document.addEventListener("mouseout", function (e) {
      var t = e.target.closest("a,button");
      if (t === lastHover) lastHover = null;
    });
    document.addEventListener("click", function (e) {
      if (e.target.closest("a,button")) SFX.click();
    });
  })();

  /* ---------- Core Data (Preserved & Structured) ---------- */
  var ART = [
    "assets/img/art-01.webp",
    "assets/img/art-02.webp",
    "assets/img/art-03.webp",
    "assets/img/art-04.webp",
    "assets/img/cs/id-inventory.webp",
    "assets/img/art-05.webp",
    "assets/img/art-06.webp",
    "assets/img/art-07.webp"
  ];
  var LOGO = {
    rs: "assets/img/rs-01.webp",
    pa: "assets/img/pa-01.webp",
    pl: "assets/img/pl-01.webp",
    id: "assets/img/id-01.webp"
  };
  var PROJECTS = [
    {
      t: "RedScribe",
      tagline: "AI-powered pentest reporting, built by a pentester for pentesters.",
      cs: "work/redscribe/index.html",
      logo: LOGO.rs,
      ui: "assets/img/cs/red-project.webp",
      uiLabel: "Project UI",
      ui2: "assets/img/cs/red-team.webp",
      ui2Label: "Workspace",
      acc: "#ff5a26",
      y: "In dev",
      tag: "FastAPI · Next.js · AI reporting",
      metrics: ["3 scanner parsers", "20+ templates", "4 AI rewrite modes"],
      arch: ["Capture", "AI Enrich", "Live Preview", "PDF/DOCX"],
      stack: ["FastAPI", "Next.js", "PostgreSQL", "Gemini", "Ollama", "WeasyPrint"],
      url: "https://redscribe-2291.vercel.app/",
      github: "https://github.com/salman2610/redscribe",
      desc: "A self-hosted, AI-powered pentest report generation platform — FastAPI backend, Next.js frontend, PDF/DOCX export, and Gemini and Ollama providers. The frontend is live; the backend isn't deployed publicly yet."
    },
    {
      t: "SiteReliant",
      tagline: "Detect. Diagnose. Verify.",
      cs: "work/sitereliant/index.html",
      ui: "assets/img/cs/sr-overview.webp",
      uiLabel: "Overview UI",
      ui2: "assets/img/cs/sr-monitors.webp",
      ui2Label: "Monitors",
      acc: "#5b8cff",
      y: "Active",
      tag: "Next.js · Fastify · BullMQ · Chromium",
      metrics: ["36 automated tests", "6 check protocols", "3 edge regions"],
      arch: ["Probe", "Diagnose", "Verify Fix", "SLA Portal"],
      stack: ["Next.js", "Fastify", "BullMQ", "Chromium", "Prisma", "Redis"],
      url: "https://site-reliant.vercel.app/",
      github: "https://github.com/salman2610/SiteReliant",
      desc: "Website operations platform for agencies: HTTP, TLS, DNS and TCP monitoring, synthetic browser journeys with an evidence vault, root-cause hints, and fix verification before an incident can close. Includes white-label client portals, monthly SLA reports, and SSRF and DNS-rebinding defences."
    },
    {
      t: "Purple Agent",
      tagline: "An AI SRE agent that tells you what's wrong, and why.",
      cs: "work/purple-agent/index.html",
      logo: LOGO.pa,
      ui: "assets/img/cs/pa-overview.webp",
      uiLabel: "Overview UI",
      ui2: "assets/img/cs/pa-ai.webp",
      ui2Label: "AI Insights",
      acc: "#8b6cff",
      y: "Active",
      tag: "Python · systemd · JWT auth · PyTorch",
      metrics: ["4 severity levels", "PyTorch LSTM", "Real-time WebSocket"],
      arch: ["Deploy Agent", "Stream JWT", "LSTM Predict", "SRE Alert"],
      stack: ["React 18", "FastAPI", "PyTorch LSTM", "WebSockets", "systemd", "JWT"],
      url: "https://purple-agent-omega.vercel.app/",
      github: "https://github.com/salman2610/purple-agent",
      desc: "A modular server monitoring agent with centralized telemetry — CPU, memory, disk, processes and auth logs, plus file-integrity monitoring — deployed as a Linux systemd service with JWT-authenticated communication."
    },
    {
      t: "ProofLayer",
      tagline: "A fix is a claim until it's proven.",
      cs: "work/proof-layer/index.html",
      logo: LOGO.pl,
      ui: "assets/img/cs/proof-cockpit.webp",
      uiLabel: "Cockpit UI",
      ui2: "assets/img/cs/proof-studio.webp",
      ui2Label: "Proof Studio",
      acc: "#38d9a9",
      y: "Active",
      tag: "Node.js · SARIF · RFC 8785 Proof records",
      metrics: ["5 verdicts", "4 bypass checks", "Offline RFC 8785 CLI"],
      arch: ["Import SARIF", "Redact PII", "Replay Bypass", "Seal Proof"],
      stack: ["Node.js", "SARIF 2.1.0", "RFC 8785", "Burp Suite", "CLI Verifier"],
      url: "https://proof-layer-zeta.vercel.app",
      github: "https://github.com/salman2610/ProofLayer",
      desc: "Proves that a security fix actually worked. It replays the original attack and alternate routes to the same data, returns one of five verdicts, and issues a sealed proof record anyone can verify offline with a CLI. Imports SARIF and Burp findings, redacts secrets and PII, and limits retests to approved targets."
    },
    {
      t: "InvoDesk",
      tagline: "Offline-first GST billing, POS, and business operations.",
      cs: "work/invodesk/index.html",
      logo: LOGO.id,
      ui: "assets/img/cs/id-pos.webp",
      uiLabel: "POS Counter",
      ui2: "assets/img/cs/id-dashboard.webp",
      ui2Label: "Dashboard",
      artLabel: "Inventory",
      acc: "#10b981",
      y: "Active",
      tag: "Next.js 14 · Fastify · Offline-First Monorepo · GST",
      metrics: ["5 shared packages", "CGST/SGST/IGST + GSTR-1", "Idempotent offline sync"],
      arch: ["Counter POS", "GST Engine", "Stock Ledger", "Offline Sync"],
      stack: ["Next.js 14", "Fastify", "TypeScript", "Monorepo", "NPCI UPI QR", "GSTR-1 JSON"],
      url: "https://invodesk-v3-nu.vercel.app/",
      github: "https://github.com/salman2610/InvoDesk",
      desc: "Cross-platform billing, counter POS, inventory, and Indian GST operations platform built on an offline-first monorepo — isolating CGST/SGST/IGST rules, dynamic NPCI UPI QR checkout, A4/80mm invoices, Form GSTR-1 JSON exports, and idempotent outbox sync into shared TypeScript packages."
    },
    {
      t: "AI Vulnerability Scanner",
      y: "Active",
      tag: "Python · ML · CVSS v3.1",
      url: "https://github.com/salman2610/ai-vuln-scanner",
      github: "https://github.com/salman2610/ai-vuln-scanner",
      desc: "An ML-assisted scanner that maps findings to CVSS v3.1 and prioritizes what actually needs fixing first, instead of dumping a flat list of alerts."
    },
    {
      t: "OWASP Security Framework",
      y: "Active",
      tag: "Python · Burp Suite · CI/CD",
      url: "https://github.com/salman2610/OWASP-Framework",
      github: "https://github.com/salman2610/OWASP-Framework",
      desc: "A modular Python framework wiring Nmap, Nikto, Nuclei and API fuzzing into one pipeline, with OWASP Top 10 mapping, severity classification, and automated HTML reporting."
    },
    {
      t: "Purple Team Framework",
      y: "Active",
      tag: "Python · MITRE ATT&CK · React",
      url: "https://github.com/salman2610/PurpleTeam-Project",
      github: "https://github.com/salman2610/PurpleTeam-Project",
      desc: "A real-time threat-hunting dashboard mapped to MITRE ATT&CK — live system telemetry on a FastAPI backend, surfaced through a React front end built to be read at a glance during an incident."
    }
  ];

  var CAPS = [
    {
      n: "Creative Engineering & Design",
      d: "Visual storytelling, editorial typography, motion choreography, and interactive WebGL interfaces. This portfolio itself is the working proof — built with custom GLSL shaders, zero third-party requests, and strict security hygiene."
    },
    {
      n: "Cybersecurity Engineering",
      d: "VAPT, application security, infrastructure security, penetration testing and vulnerability research. Certified Penetration Tester (CPT): Web, API and Android assessments aligned with OWASP Top 10, using Burp Suite, Nmap and Metasploit."
    },
    {
      n: "Software & Product Development",
      d: "Full-stack product architecture from database schema to shipped UI. SiteReliant, ProofLayer and RedScribe are built end to end with FastAPI, React, Next.js, Fastify and Node — security designed in from the first commit."
    },
    {
      n: "AI Research & Development",
      d: "Applied ML and LLM engineering for security and reliability: PyTorch LSTM anomaly prediction in Purple Agent, multi-provider Gemini/Ollama enrichment pipelines in RedScribe, and ML-assisted CVSS prioritization."
    },
    {
      n: "Teaching & Curriculum Design",
      d: "Structured internship tracks in data science, Linux cloud administration and offensive security: scaffolded, hands-on engineering labs with nothing pre-solved for the intern."
    }
  ];

  var TOOLS = [
    { n: "Burp Suite Pro", c: "web", d: ["Web app proxy", "Collaborator & out-of-band testing", "Custom extensions"] },
    { n: "Metasploit", c: "offensive", d: ["Exploit development", "Post-exploitation", "Impact validation"] },
    { n: "Sliver", c: "offensive", d: ["Adversary emulation", "C2 & implant tradecraft", "Red-team operations"] },
    { n: "BloodHound", c: "offensive", d: ["Active Directory attack paths", "Privilege-escalation graphs", "Tiering & delegation gaps"] },
    { n: "Impacket", c: "offensive", d: ["Kerberos & SMB attacks", "Credential relay", "Windows protocol tooling"] },
    { n: "NetExec", c: "offensive", d: ["Credential spraying", "Lateral movement", "AD checks at scale"] },
    { n: "Nuclei", c: "web", d: ["Templated scanning", "Custom detection templates", "CI-friendly"] },
    { n: "Frida", c: "mobile", d: ["Dynamic instrumentation", "Mobile runtime hooking", "Certificate-pinning analysis"] },
    { n: "Ghidra", c: "mobile", d: ["Reverse engineering", "Binary analysis", "Decompilation"] },
    { n: "MobSF", c: "mobile", d: ["Mobile static & dynamic analysis", "APK & IPA review", "Manifest & permission audit"] },
    { n: "Semgrep", c: "defense", d: ["Static analysis", "Custom rules", "Secure code review"] },
    { n: "CodeQL", c: "defense", d: ["Semantic code queries", "Variant analysis", "CI scanning"] },
    { n: "Hashcat", c: "offensive", d: ["GPU password recovery", "Rule-based attacks", "Hash analysis"] },
    { n: "Responder", c: "offensive", d: ["LLMNR / NBT-NS poisoning", "Internal network testing", "Hash capture"] },
    { n: "Amass", c: "web", d: ["Attack-surface mapping", "Subdomain enumeration", "OSINT graphs"] },
    { n: "Trivy", c: "defense", d: ["Container & IaC scanning", "SBOM & CVE detection", "Pipeline gates"] },
    { n: "Wazuh", c: "defense", d: ["SIEM & EDR", "Detection engineering", "Log correlation"] },
    { n: "ffuf", c: "web", d: ["Web fuzzing", "Directories & params", "Virtual hosts"] },
    { n: "sqlmap", c: "web", d: ["SQL injection detection", "Automated exploitation", "Database enumeration"] },
    { n: "Nmap", c: "web", d: ["Network discovery", "Port scanning", "Service enumeration"] },
    { n: "Wireshark", c: "defense", d: ["Packet capture", "Protocol analysis", "Traffic inspection"] },
    { n: "OWASP ZAP", c: "web", d: ["Open-source scanner", "Active & passive scans", "API testing"] },
    { n: "Nessus", c: "defense", d: ["Infra vulnerability scans", "Compliance checks", "Asset coverage"] },
    { n: "Linux", c: "defense", d: ["Kali & Ubuntu", "Where all of this runs", "Scripting & automation"] }
  ];

  var SURFACES = [
    { n: "Web", pct: 92, color: [1.0, 0.35, 0.15], items: ["Cross-site scripting (XSS)", "SQL injection", "Authentication flaws", "Broken access control", "Business logic abuse", "API security gaps"] },
    { n: "API", pct: 84, color: [0.55, 0.42, 1.0], items: ["Broken object-level auth", "Excessive data exposure", "Mass assignment", "Rate limiting & abuse", "Injection via parameters"] },
    { n: "Network", pct: 74, color: [0.22, 0.85, 0.66], items: ["Exposed services & ports", "Misconfigurations", "Weak segmentation", "Lateral movement paths"] },
    { n: "Mobile", pct: 60, color: [0.96, 0.76, 0.32], items: ["Insecure local storage", "WebView & deep-link handling", "Root/jailbreak detection bypass", "IPC & content-provider leaks"] },
    { n: "Cloud", pct: 52, color: [0.88, 0.86, 0.82], items: ["IAM misconfiguration", "Public storage buckets", "Excessive permissions", "Secrets exposure"] }
  ];

  var CERT_DATA = [
    { t: "Certified Penetration Tester (CPT v3)", i: "RedTeam Hacker Academy", d: "6 Jan 2025", x: "ID RTXSTU1669011849", bg: "#bd1e23", img: "assets/img/img-01.webp" },
    { t: "Ethical Hacker", i: "Cisco Networking Academy", d: "16 Jul 2025", x: "", bg: "#ffffff", img: "assets/img/img-02.webp" },
    { t: "Fortinet Certified Associate in Cybersecurity", i: "Fortinet Training Institute", d: "12 Sep 2025", x: "Valid until 12 Sep 2027 · 3084833472SF", bg: "#ea3112", img: "assets/img/img-03.webp" },
    { t: "Cyber Threat Management", i: "Cisco Networking Academy", d: "5 Aug 2025", x: "", bg: "#ffffff", img: "assets/img/img-04.webp" },
    { t: "FortiGate 7.6 Operator (NSE 3)", i: "Fortinet", d: "12 Sep 2025", x: "Digital badge", bg: "#ffffff", img: "assets/img/img-05.webp" },
    { t: "Advent of Cyber 2024", i: "TryHackMe", d: "22 Sep 2025", x: "24 security challenges · THM-RCPN2JJH1W", bg: "#141b2b", img: "assets/img/img-06.webp" },
    { t: "Advanced Program in Full Stack Software Engineering", i: "NIIT", d: "12 Dec 2021", x: "216 hours", bg: "#ffffff", img: "assets/img/img-07.webp" }
  ];

  /* ---------- Preloader ---------- */
  (function () {
    var count = document.getElementById("count"),
      bar = document.getElementById("bar"),
      pre = document.getElementById("pre"),
      preLog = document.getElementById("preLog");
    if (!pre) {
      document.body.classList.remove("locked");
      document.body.classList.add("ready");
      return;
    }
    var pct = 0, preT0 = performance.now(), preDone = false;
    var BOOT = [
      "[ok] mounting filesystem",
      "[ok] compiling GLSL shaders",
      "[ok] loading threat telemetry",
      "[ok] verifying strict CSP",
      "[ok] rendering interface"
    ];
    var bIdx = 0;
    var bootTimer = reduced || !preLog ? null : setInterval(function () {
      if (bIdx >= BOOT.length) { clearInterval(bootTimer); return; }
      var line = document.createElement("div");
      line.className = "pre-log-line";
      line.textContent = BOOT[bIdx++];
      preLog.appendChild(line);
      requestAnimationFrame(function () { line.classList.add("on"); });
      while (preLog.children.length > 4) preLog.removeChild(preLog.firstChild);
    }, 160);

    function finish() {
      if (preDone) return;
      preDone = true;
      if (bootTimer) clearInterval(bootTimer);
      pre.classList.add("done");
      document.body.classList.remove("locked");
      document.body.classList.add("ready");
      if (window._playHeroIntro) window._playHeroIntro();
      window.dispatchEvent(new Event("hero:ready"));
      if (lenis) {
        if (!location.hash) lenis.scrollTo(0, { immediate: true });
        lenis.start();
        lenis.resize();
      } else if (!location.hash) {
        window.scrollTo(0, 0);
      }
      setTimeout(function () {
        pre.style.display = "none";
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        if (lenis) lenis.resize();
        if (location.hash) {
          var hashEl = document.querySelector(location.hash);
          if (hashEl) {
            if (lenis) lenis.scrollTo(hashEl, { immediate: true });
            else hashEl.scrollIntoView({ behavior: "auto" });
          }
        }
      }, 1150);
    }

    var lt = setInterval(function () {
      pct = Math.max(pct + Math.random() * 20 + 12, Math.min(100, (performance.now() - preT0) / 8));
      if (pct >= 100) {
        pct = 100;
        clearInterval(lt);
        setTimeout(finish, 140);
      }
      if (count) count.textContent = String(Math.floor(pct)).padStart(3, "0");
      if (bar) bar.style.width = pct + "%";
    }, reduced ? 12 : 55);

    setTimeout(function () {
      if (!preDone) { clearInterval(lt); finish(); }
    }, 1800);
  })();

  /* ---------- Lenis Smooth Scroll + GSAP ScrollTrigger ---------- */
  var lenis = null;
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }
  if (!reduced && !coarse && innerWidth > 900 && window.Lenis) {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 1.5
    });
    if (window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.ScrollTrigger.addEventListener("refresh", function () { lenis.resize(); });
    }
    if (window.gsap) {
      window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
  }

  /* ---------- WebGL Page Transition Veil ---------- */
  var runTransition = (function () {
    var cv = document.getElementById("trans");
    if (!cv || reduced) return null;
    var gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: false });
    if (!gl) return null;

    var fs = [
      "precision highp float;",
      "uniform vec2 uRes; uniform float uP; uniform float uDir;",
      "float hash(vec2 p){return fract(sin(dot(p,vec2(27.16,38.91)))*43758.5453);}",
      "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
      " return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
      "void main(){",
      " vec2 uv=gl_FragCoord.xy/uRes;",
      " float y=mix(uv.y,1.0-uv.y,uDir);",
      " float n=noise(uv*vec2(5.0,3.0))*0.28+noise(uv*14.0)*0.08+y*0.64;",
      " float th=uP*1.45-0.22;",
      " float m=smoothstep(th,th+0.10,n);",
      " float rim=smoothstep(th,th+0.10,n)*smoothstep(th+0.18,th+0.03,n);",
      " vec3 ember=mix(vec3(1.0,0.35,0.15),vec3(0.55,0.42,1.0),uv.x);",
      " vec3 col=mix(vec3(0.03,0.03,0.045),ember,rim*0.95);",
      " gl_FragColor=vec4(col,1.0-m);",
      "}"
    ].join("\n");

    function mk(t, s) {
      var x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null;
    }
    var pr = gl.createProgram(),
      v = mk(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"),
      f = mk(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(pr, "uRes"),
      uP = gl.getUniformLocation(pr, "uP"),
      uDir = gl.getUniformLocation(pr, "uDir");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    var dpr = Math.min(window.devicePixelRatio || 1, 1.5), busy = false;
    function size() {
      cv.width = Math.floor(innerWidth * dpr);
      cv.height = Math.floor(innerHeight * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
    }
    addEventListener("resize", size);

    function draw(p, dir) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uP, p);
      gl.uniform1f(uDir, dir);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function phase(dir, from, to, ms) {
      return new Promise(function (res) {
        var t0 = performance.now();
        (function step(now) {
          var k = Math.min(1, (now - t0) / ms);
          var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          draw(from + (to - from) * e, dir);
          if (k < 1) requestAnimationFrame(step);
          else res();
        })(t0);
      });
    }
    return function (mid) {
      if (busy) return;
      busy = true;
      size();
      cv.classList.add("on");
      phase(0, 0, 1, 480)
        .then(function () {
          mid();
          return new Promise(function (r) { setTimeout(r, 90); });
        })
        .then(function () { return phase(1, 1, 0, 540); })
        .then(function () { cv.classList.remove("on"); busy = false; });
    };
  })();

  function navigateTo(hash) {
    var el = document.querySelector(hash);
    if (!el) return;
    if (runTransition) {
      runTransition(function () {
        if (lenis) lenis.scrollTo(el, { immediate: true });
        else el.scrollIntoView({ behavior: "auto" });
      });
    } else {
      if (lenis) lenis.scrollTo(el);
      else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var href = a.getAttribute("href");
      if (!href || href === "#") return;
      var target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      navigateTo(href);
    });
  });

  /* Seamless WebGL dissolve curtain on internal case-study page navigation */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="work/"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
    var dest = a.getAttribute("href");
    if (!dest) return;
    if (runTransition) {
      e.preventDefault();
      runTransition(function () { window.location.href = dest; });
    }
  });

  /* ---------- Mobile Drawer ---------- */
  (function () {
    var btn = document.getElementById("menuToggle"),
      drawer = document.getElementById("mobileDrawer");
    if (!btn || !drawer) return;
    function setOpen(open) {
      drawer.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", open ? "false" : "true");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "CLOSE" : "MENU";
      document.body.classList.toggle("locked", open);
      if (lenis) open ? lenis.stop() : lenis.start();
    }
    btn.addEventListener("click", function () {
      setOpen(!drawer.classList.contains("open"));
    });
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) setOpen(false);
    });
  })();

  /* ---------- Custom Contextual Cursor ---------- */
  var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  (function () {
    var cur = document.getElementById("cursor"),
      ring = document.getElementById("cursor-ring"),
      lbl = document.getElementById("curLabel");
    if (!cur || !ring || coarse || reduced) return;

    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      document.body.classList.add("has-mouse");
      mx = e.clientX;
      my = e.clientY;
      cur.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
    }, { passive: true });

    document.addEventListener("mouseover", function (e) {
      var custom = e.target.closest("[data-cursor]");
      if (custom) {
        lbl.textContent = custom.getAttribute("data-cursor");
        ring.classList.add("has-label");
        ring.classList.remove("grow");
        return;
      }
      var interactive = e.target.closest("a,button");
      ring.classList.remove("has-label");
      ring.classList.toggle("grow", !!interactive);
    });

    (function loop() {
      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- Spring-Physics Magnetic Buttons (GSAP quickTo) & Text Scramble ---------- */
  function bindMagnets() {
    if (reduced || coarse) return;
    document.querySelectorAll(".magnet").forEach(function (el) {
      if (el._magBound) return;
      el._magBound = true;
      var qx = window.gsap ? window.gsap.quickTo(el, "x", { duration: 0.42, ease: "power3.out" }) : null;
      var qy = window.gsap ? window.gsap.quickTo(el, "y", { duration: 0.42, ease: "power3.out" }) : null;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.26;
        if (qx && qy) { qx(dx); qy(dy); }
        else el.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
      });
      el.addEventListener("mouseleave", function () {
        if (window.gsap) {
          window.gsap.to(el, { x: 0, y: 0, duration: 0.72, ease: "elastic.out(1, 0.42)", overwrite: "auto" });
        } else {
          el.style.transform = "";
        }
      });
    });
  }
  bindMagnets();

  (function () {
    if (reduced) return;
    var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&+=-";
    function scramble(el) {
      var final = el.getAttribute("data-text") || el.textContent;
      if (!el.getAttribute("data-text")) el.setAttribute("data-text", final);
      if (el._scrIv) clearInterval(el._scrIv);
      var len = final.length, total = Math.min(34, Math.max(12, Math.round(len * 0.8))), frame = 0;
      el._scrIv = setInterval(function () {
        frame++;
        var out = "";
        for (var i = 0; i < len; i++) {
          var ch = final[i];
          if (ch === " ") { out += " "; continue; }
          var rev = (i / len) * total * 0.7 + total * 0.3;
          out += frame >= rev ? ch : CH[(Math.random() * CH.length) | 0];
        }
        el.textContent = out;
        if (frame >= total) { clearInterval(el._scrIv); el._scrIv = null; el.textContent = final; }
      }, 28);
    }
    document.querySelectorAll(".scr").forEach(function (el) {
      var host = el.closest("a,button") || el;
      host.addEventListener("mouseenter", function () { scramble(el); });
    });
  })();

  /* ========================================================================
     HERO VAPOUR / PARTICLE-DISINTEGRATION ROLE CYCLE (#vapourCanvas)
     ======================================================================== */
  (function () {
    var cv = document.getElementById("vapourCanvas");
    if (!cv || reduced) { document.body.classList.add("vapour-off"); return; }
    var g = cv.getContext("2d");
    if (!g) { document.body.classList.add("vapour-off"); return; }

    var ROLES = [
      "KOZHIKODE, INDIA · IST",
      "AVAILABLE FOR SELECT WORK",
      "OFFENSIVE SECURITY · VAPT",
      "FULL-STACK & AI SYSTEMS"
    ];
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 460, H = 40;
    cv.width = W * dpr;
    cv.height = H * dpr;

    function sampleRole(text) {
      var off = document.createElement("canvas");
      off.width = W * dpr;
      off.height = H * dpr;
      var og = off.getContext("2d", { willReadFrequently: true });
      og.clearRect(0, 0, off.width, off.height);
      og.font = "500 " + Math.round(14.5 * dpr) + 'px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      og.fillStyle = "#ff7a45";
      og.textBaseline = "middle";
      og.fillText(text, 0, off.height * 0.52);
      var data = og.getImageData(0, 0, off.width, off.height).data;
      var pts = [], step = Math.max(1, Math.round(dpr));
      for (var y = 0; y < off.height; y += step) {
        for (var x = 0; x < off.width; x += step) {
          var a = data[(y * off.width + x) * 4 + 3];
          if (a > 60) {
            pts.push({ ox: x, oy: y, x: x, y: y, vx: 0, vy: 0, a: a / 255, oa: a / 255, gone: false });
          }
        }
      }
      return { pts: pts, maxX: off.width, step: step };
    }

    var sets = ROLES.map(sampleRole);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        sets = ROLES.map(sampleRole);
      });
    }
    var idx = 0, state = "in", timer = 0, sweepX = 0, last = performance.now();

    function resetSet(S) {
      for (var i = 0; i < S.pts.length; i++) {
        var p = S.pts[i];
        p.x = p.ox; p.y = p.oy; p.vx = 0; p.vy = 0; p.a = p.oa; p.gone = false;
      }
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      var r = cv.getBoundingClientRect();
      if (r.bottom < -20 || r.top > innerHeight + 20) { last = now; return; }

      var dt = Math.min(0.05, (now - last) * 0.001);
      last = now;
      var S = sets[idx];
      timer += dt;

      g.clearRect(0, 0, cv.width, cv.height);
      g.fillStyle = "#ff703d";

      if (state === "in") {
        var mul = Math.min(1, timer / 0.55);
        for (var i = 0; i < S.pts.length; i++) {
          var p = S.pts[i];
          g.globalAlpha = p.oa * mul;
          g.fillRect(p.ox, p.oy, S.step, S.step);
        }
        if (timer >= 0.55) { state = "hold"; timer = 0; }
      } else if (state === "hold") {
        for (var j = 0; j < S.pts.length; j++) {
          var p2 = S.pts[j];
          g.globalAlpha = p2.oa;
          g.fillRect(p2.ox, p2.oy, S.step, S.step);
        }
        if (timer >= 2.2) { state = "vapour"; timer = 0; sweepX = 0; resetSet(S); }
      } else {
        sweepX += dt * (cv.width * 0.65);
        var alive = 0;
        for (var k = 0; k < S.pts.length; k++) {
          var p3 = S.pts[k];
          if (p3.ox <= sweepX) {
            if (!p3.gone) {
              p3.gone = true;
              p3.vx = (Math.random() * 0.7 + 0.25) * 42 * dpr;
              p3.vy = (Math.random() - 0.65) * 34 * dpr;
            }
            p3.x += p3.vx * dt;
            p3.y += p3.vy * dt;
            p3.a = Math.max(0, p3.a - dt * 1.45);
          }
          if (p3.a > 0.02) {
            alive++;
            g.globalAlpha = p3.a;
            g.fillRect(p3.x, p3.y, S.step, S.step);
          }
        }
        if (alive === 0) {
          idx = (idx + 1) % sets.length;
          resetSet(sets[idx]);
          state = "in";
          timer = 0;
        }
      }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  })();

  /* ---------- Hero Interactive Terminal ---------- */
  (function () {
    var root = document.getElementById("heroTerminal"),
      el = document.getElementById("ttype"),
      out = document.getElementById("termOutput"),
      input = document.getElementById("termInput");
    if (!root || !el || !input) return;

    function line(text, cls) {
      var d = document.createElement("div");
      if (cls) d.className = cls;
      d.textContent = text;
      out.appendChild(d);
      while (out.children.length > 14) out.removeChild(out.firstChild);
      out.scrollTop = out.scrollHeight;
    }

    var CMDS = {
      help: function () { return "commands: help, whoami, projects, skills, contact, ls, sudo, clear"; },
      whoami: function () { return "p_salmanul_faris — cybersecurity engineer, pentester & full-stack dev, kozhikode"; },
      ls: function () { return PROJECTS.map(function (p) { return p.t.toLowerCase().replace(/\s+/g, "-"); }).join("  "); },
      projects: function () { return PROJECTS.map(function (p, i) { return (i + 1) + ". " + p.t + " — " + p.tag; }).join("\n"); },
      skills: function () { return CAPS.map(function (c) { return c.n; }).join(", "); },
      contact: function () { return "salmanulfariss642@gmail.com · +91 99627 26106"; },
      date: function () { return new Date().toString(); },
      clear: function () { out.innerHTML = ""; return null; },
      sudo: function () { if (triggerSudoEgg) triggerSudoEgg(); return "permission granted."; }
    };

    function run(raw) {
      var cmd = raw.trim();
      if (!cmd) return;
      line(cmd, "echo");
      var key = cmd.toLowerCase().split(/\s+/)[0];
      var fn = Object.prototype.hasOwnProperty.call(CMDS, key) ? CMDS[key] : null;
      if (typeof fn !== "function") {
        line("command not found: " + key.slice(0, 36) + " — try 'help'");
        return;
      }
      var res = fn();
      if (res) res.split("\n").forEach(function (l) { line(l); });
    }

    root.addEventListener("click", function () { input.focus(); });
    input.addEventListener("focus", function () { root.classList.add("focused"); });
    input.addEventListener("blur", function () { root.classList.remove("focused"); });
    input.addEventListener("input", function () { el.textContent = input.value; });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { run(input.value); input.value = ""; el.textContent = ""; }
      else if (e.key.length === 1 || e.key === "Backspace") SFX.key();
    });

    var INTRO = "whoami";
    if (reduced) { run(INTRO); return; }
    var ci = 0;
    setTimeout(function () {
      var iv = setInterval(function () {
        el.textContent = INTRO.slice(0, ci + 1);
        ci++;
        SFX.key();
        if (ci >= INTRO.length) {
          clearInterval(iv);
          setTimeout(function () {
            run(INTRO);
            el.textContent = "";
            line("type 'help' to explore");
          }, 420);
        }
      }, 65);
    }, 900);
  })();

  /* ---------- Chapter 01: Manifesto Word Reveal + Ultrasonic Interferometry Canvas ---------- */
  (function () {
    var mcopy = document.getElementById("manifesto-copy");
    if (mcopy) {
      mcopy.innerHTML = mcopy.textContent.trim().split(/\s+/).map(function (w) {
        return '<span class="w">' + w + "</span>";
      }).join(" ");
      var words = mcopy.querySelectorAll(".w");
      if (reduced) {
        words.forEach(function (w) { w.classList.add("on"); });
      } else if (window.ScrollTrigger) {
        window.ScrollTrigger.create({
          trigger: mcopy,
          start: "top 82%",
          end: "bottom 42%",
          scrub: true,
          onUpdate: function (self) {
            var count = Math.floor(self.progress * (words.length + 2));
            for (var i = 0; i < words.length; i++) {
              words[i].classList.toggle("on", i < count);
            }
          }
        });
      } else {
        words.forEach(function (w) { w.classList.add("on"); });
      }
    }

    var cv = document.getElementById("physicsCanvas");
    if (!cv) return;
    var g = cv.getContext("2d");
    if (!g) return;
    var W = cv.width, H = cv.height;
    var phaseX = 0.68, phaseY = 0.48;
    cv.addEventListener("pointermove", function (e) {
      var r = cv.getBoundingClientRect();
      phaseX = Math.max(0.15, Math.min(0.85, (e.clientX - r.left) / r.width));
      phaseY = Math.max(0.15, Math.min(0.85, (e.clientY - r.top) / r.height));
    });

    var t0 = performance.now();
    function inView() {
      var r = cv.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    }
    function draw(now) {
      if (!reduced) requestAnimationFrame(draw);
      if (!inView()) return;
      var t = (now - t0) * 0.0014;
      g.fillStyle = "#060609";
      g.fillRect(0, 0, W, H);

      var s1x = W * 0.32, s1y = H * 0.52;
      var s2x = W * phaseX, s2y = H * phaseY;
      var step = 12;

      for (var y = step / 2; y < H; y += step) {
        for (var x = step / 2; x < W; x += step) {
          var d1 = Math.hypot(x - s1x, y - s1y);
          var d2 = Math.hypot(x - s2x, y - s2y);
          var w1 = Math.sin(d1 * 0.075 - t * 3.0);
          var w2 = Math.sin(d2 * 0.075 - t * 3.0);
          var amp = (w1 + w2) * 0.5;
          var intensity = Math.max(0, amp);
          if (intensity > 0.08) {
            var rad = 0.8 + intensity * 2.8;
            g.beginPath();
            g.arc(x, y, rad, 0, Math.PI * 2);
            g.fillStyle = intensity > 0.68
              ? "rgba(255,90,38," + (0.35 + intensity * 0.6).toFixed(2) + ")"
              : "rgba(243,239,230," + (intensity * 0.48).toFixed(2) + ")";
            g.fill();
          }
        }
      }
      /* Transducer markers + interactive spectral prism dispersion ray */
      [[s1x, s1y], [s2x, s2y]].forEach(function (pt) {
        g.strokeStyle = "rgba(255,90,38,0.85)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(pt[0], pt[1], 7, 0, Math.PI * 2);
        g.stroke();
      });
      /* Subtle optical dispersion fan from secondary focal point */
      var spect = ["rgba(255,90,38,0.22)", "rgba(244,193,82,0.18)", "rgba(56,217,169,0.16)", "rgba(139,108,255,0.20)"];
      spect.forEach(function (col, si) {
        g.strokeStyle = col;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(s2x, s2y);
        g.lineTo(W, s2y + (si - 1.5) * 34 + Math.sin(t + si) * 6);
        g.stroke();
      });
    }
    if (reduced) draw(t0);
    else requestAnimationFrame(draw);
  })();

  /* ---------- Chapter 02: Dual Velocity-Reactive Kinetic Marquee ---------- */
  (function () {
    var strip = document.getElementById("strip");
    var stripRev = document.getElementById("stripRev");
    if (!strip) return;
    var words1 = ["Penetrate", "Audit", "Defend", "Research", "Develop", "Architect", "Exploit", "Patch", "Design", "Ship"];
    var words2 = ["Typography", "WebGL Shaders", "Zero Trust", "FastAPI", "Threat Modeling", "Motion Craft", "OWASP", "Product Systems"];
    var html1 = "", html2 = "";
    for (var r = 0; r < 4; r++) {
      for (var i = 0; i < words1.length; i++) html1 += "<span>" + words1[i] + " <em>/</em></span>";
      for (var j = 0; j < words2.length; j++) html2 += "<span>" + words2[j] + " <em>·</em></span>";
    }
    strip.innerHTML = html1;
    if (stripRev) stripRev.innerHTML = html2;
    if (reduced) return;

    var x1 = 0, x2 = 0, lastY = window.scrollY, scrollVel = 0;
    (function tick() {
      var curY = window.scrollY;
      var dy = curY - lastY;
      lastY = curY;
      scrollVel += (dy - scrollVel) * 0.12;
      var dir = scrollVel < -0.5 ? -1 : 1;
      var boost = Math.min(8, Math.abs(scrollVel) * 0.16);
      var w1 = strip.scrollWidth / 4 || 1;
      x1 = ((x1 - (0.65 + boost) * dir) % w1 + w1) % w1 - w1;
      strip.style.transform = "translate3d(" + x1.toFixed(1) + "px,0,0)";
      if (stripRev) {
        var w2 = stripRev.scrollWidth / 4 || 1;
        x2 = ((x2 + (0.5 + boost * 0.85) * dir) % w2 + w2) % w2 - w2;
        stripRev.style.transform = "translate3d(" + x2.toFixed(1) + "px,0,0)";
      }
      requestAnimationFrame(tick);
    })();
  })();

  /* ---------- Chapter 03: Attack Story (ScrollTrigger Pinned on Desktop + Clickable Pills) ---------- */
  (function () {
    var sec = document.getElementById("attack-story"),
      pin = document.getElementById("storyPin"),
      sc = document.getElementById("scene"),
      logEl = document.getElementById("scLog"),
      titleEl = document.getElementById("scTitle"),
      statEl = document.getElementById("scStat"),
      urlEl = document.getElementById("scUrl"),
      inEl = document.getElementById("scInput"),
      numEl = document.getElementById("storyNum"),
      barEl = document.getElementById("storyBar"),
      topoEl = document.getElementById("netTopo"),
      navEl = document.getElementById("storyStepsNav");
    if (!sec || !sc) return;

    var lines = Array.prototype.slice.call(sec.querySelectorAll(".story-line"));
    var stepBtns = navEl ? Array.prototype.slice.call(navEl.querySelectorAll(".story-step-btn")) : [];
    var topoNodes = topoEl ? Array.prototype.slice.call(topoEl.querySelectorAll(".net-node")) : [];

    var NUMS = ["BASELINE", "01 — RECON", "02 — MAP", "03 — TEST & ENUM", "04 — EXPLOIT", "05 — REPORT", "06 — REMEDIATE", "VERIFIED"];
    var URLS = [
      "https://app.target.example/orders",
      "https://app.target.example/orders",
      "nmap -sV target.example",
      "https://app.target.example/api/orders/export",
      "https://app.target.example/api/orders?id=1'",
      "https://app.target.example/api/orders?id=1 UNION SELECT user()",
      "https://app.target.example/api/orders?id=1'",
      "https://app.target.example/orders"
    ];
    var INPUTS = ["id=1", "id=1", "id=1", "id=1", "id=1'", "id=1 UNION SELECT user()", "id=1'  → 400 blocked", "id=1 (parameterized)"];
    var TOPO_STATES = [
      ["active", "", "", ""],
      ["active", "active", "", ""],
      ["active", "active", "active", ""],
      ["active", "active", "active", ""],
      ["active", "active", "alert", ""],
      ["active", "active", "alert", "alert"],
      ["safe", "safe", "safe", "safe"],
      ["safe", "safe", "safe", "safe"]
    ];

    var STAGES = [
      { t: "traffic", s: "● nominal", L: [["GET  /login              200", "ok"], ["POST /api/session        200", "ok"], ["GET  /dashboard          200", "ok"], ["GET  /api/orders         200", "ok"]] },
      { t: "surface map", s: "● 38 routes · 9 forms", L: [["form    /login            POST", "dim"], ["form    /orders/search    GET", "hl"], ["upload  /api/upload       multipart", "hl"], ["api     /api/orders       REST", "hl"], ["38 routes · 9 forms mapped", "warn"]] },
      { t: "recon", s: "● scanning", L: [["$ nmap -sV -p- target.example", "cmd"], ["443/tcp open  https  nginx 1.24", "dim"], ["22/tcp  open  ssh    OpenSSH 9.2", "dim"], ["app · api · admin.target.example", "ok"], ["14 subdomains discovered", "ok"]] },
      { t: "enumeration", s: "● probing", L: [["GET /api/users           401", "dim"], ["GET /api/orders          200  v2", "ok"], ["GET /api/orders/export   200  hidden", "warn"], ["GET /admin/login         200", "ok"]] },
      { t: "discovery", s: "● anomaly", L: [["GET /api/orders?id=1'", "cmd"], ['← 500  SQL syntax error near "\'"', "bad"], ["⚑ injection candidate · OWASP A03", "bad"]] },
      { t: "exploitation", s: "● in scope · read-only", L: [["GET /api/orders?id=1 UNION SELECT user()", "cmd"], ["← 200  app_rw@db-internal", "bad"], ["✔ impact proven · read-only · in scope", "ok"], ["evidence saved · FINDING-07", "dim"]] },
      { t: "remediation", s: "● patched", L: [['- query("… id = " + id)', "bad"], ['+ query("… id = ?", [id])', "ok"], ["GET /api/orders?id=1'", "cmd"], ["← 400  rejected · finding closed", "ok"]] },
      { t: "report", s: "● secure", L: [["FINDING-07  SQL injection", "dim"], ["CVSS 8.1 High · A03:2021", "warn"], ["status: closed · retest passed", "ok"]] }
    ];

    var activeIdx = -1;
    function setStep(idx) {
      idx = Math.max(0, Math.min(STAGES.length - 1, idx));
      if (idx === activeIdx) return;
      activeIdx = idx;
      var d = STAGES[idx];
      sc.setAttribute("data-step", idx);
      if (titleEl) titleEl.textContent = d.t;
      if (statEl) statEl.textContent = d.s;
      if (urlEl) urlEl.textContent = URLS[idx];
      if (inEl) inEl.textContent = INPUTS[idx];
      if (numEl) numEl.textContent = NUMS[idx];
      if (barEl) barEl.style.width = ((idx / (STAGES.length - 1)) * 100).toFixed(1) + "%";

      lines.forEach(function (el, i) { el.classList.toggle("on", i === idx); });
      stepBtns.forEach(function (b, i) { b.classList.toggle("on", i === idx); });
      var ts = TOPO_STATES[idx] || [];
      topoNodes.forEach(function (n, i) {
        n.classList.remove("active", "alert", "safe");
        if (ts[i]) n.classList.add(ts[i]);
      });
      if (topoEl) {
        var stateName = idx <= 1 ? "nominal" : idx <= 3 ? "scan" : idx <= 5 ? "exploit" : "patched";
        topoEl.setAttribute("data-state", stateName);
      }

      if (logEl) {
        logEl.textContent = "";
        d.L.forEach(function (row, ri) {
          var div = document.createElement("div");
          div.className = "c-" + row[1];
          div.textContent = row[0];
          logEl.appendChild(div);
          setTimeout(function () { div.classList.add("on"); }, reduced ? 0 : ri * 70);
        });
      }
    }

    var storyST = null;
    stepBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-step"), 10) || 0;
        if (storyST && !reduced) {
          var targetY = storyST.start + (idx / (STAGES.length - 1)) * (storyST.end - storyST.start);
          if (lenis) lenis.scrollTo(targetY, { duration: 0.65 });
          else window.scrollTo({ top: targetY, behavior: "smooth" });
        } else {
          setStep(idx);
        }
      });
    });

    setStep(0);

    if (window.ScrollTrigger && !reduced) {
      storyST = window.ScrollTrigger.create({
        trigger: sec,
        pin: pin,
        start: "top top",
        end: function () { return innerWidth <= 960 ? "+=200%" : "+=260%"; },
        scrub: 0.35,
        invalidateOnRefresh: true,
        onEnter: function () { SFX.droneEnter(); },
        onLeave: function () { SFX.droneExit(); },
        onEnterBack: function () { SFX.droneEnter(); },
        onLeaveBack: function () { SFX.droneExit(); },
        onUpdate: function (self) {
          var idx = Math.min(STAGES.length - 1, Math.floor(self.progress * STAGES.length));
          setStep(idx);
          if (barEl) barEl.style.width = (self.progress * 100).toFixed(1) + "%";
          var tension = idx >= 6 ? 0 : Math.min(1, self.progress * 1.4);
          SFX.droneUpdate(tension);
        }
      });
    }
  })();

  /* ---------- Chapter 03B: Six-Stage Process (Pinned 3D Showcase on Desktop + Clickable Tabs) ---------- */
  (function () {
    var sec = document.getElementById("process");
    var tabs = Array.prototype.slice.call(document.querySelectorAll("#procRail .proc-tab"));
    var cards = Array.prototype.slice.call(document.querySelectorAll("#procDeck .proc-card"));
    if (!sec || !tabs.length || !cards.length) return;

    var curIdx = 0, procST = null;
    function activate(i) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      curIdx = i;
      tabs.forEach(function (t, ti) { t.classList.toggle("on", ti === i); });
      cards.forEach(function (c, ci) { c.classList.toggle("on", ci === i); });
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        if (procST && innerWidth > 960 && !reduced) {
          var targetY = procST.start + (i / (cards.length - 1)) * (procST.end - procST.start);
          if (lenis) lenis.scrollTo(targetY, { duration: 0.65 });
          else window.scrollTo({ top: targetY, behavior: "smooth" });
        } else {
          activate(i);
          if (lenis) lenis.scrollTo(cards[i], { offset: -110 });
          else cards[i].scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
        }
      });
    });

    if (window.gsap && window.ScrollTrigger && !reduced) {
      var mm = window.gsap.matchMedia();
      mm.add("(min-width: 961px)", function () {
        sec.classList.add("is-pinned");
        activate(curIdx);
        procST = window.ScrollTrigger.create({
          trigger: sec,
          pin: true,
          start: "top top",
          end: "+=280%",
          scrub: 0.3,
          onUpdate: function (self) {
            var idx = Math.min(cards.length - 1, Math.floor(self.progress * cards.length));
            if (idx !== curIdx) activate(idx);
          }
        });
        return function () {
          procST = null;
          sec.classList.remove("is-pinned");
        };
      });
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (procST) return;
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var idx = parseInt(en.target.getAttribute("data-i"), 10);
            if (!isNaN(idx)) activate(idx);
          }
        });
      }, { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 });
      cards.forEach(function (c) { io.observe(c); });
    }
  })();

  /* ---------- Chapter 04: Art-Directed Case Studies + Archive ---------- */
  (function () {
    var spreadsHost = document.getElementById("caseSpreads");
    var archiveHost = document.getElementById("archiveList");

    if (spreadsHost) {
      var LAYOUTS = ["layout-cinema", "flip", "", "layout-monolith flip", ""];
      var VERDICTS = [
        { k: "VERIFIED_REMEDIATED", c: "#38d9a9" },
        { k: "BYPASS_DETECTED", c: "#ff9f43" },
        { k: "VULNERABILITY_PERSISTS", c: "#ff4d4f" },
        { k: "FUNCTIONAL_REGRESSION", c: "#8b6cff" },
        { k: "INCONCLUSIVE", c: "#a6a29a" }
      ];

      PROJECTS.slice(0, 5).forEach(function (p, i) {
        var art = document.createElement("article");
        var layoutCls = LAYOUTS[i] || "";
        art.className = "case-spread" + (layoutCls ? " " + layoutCls : "");
        art.style.setProperty("--cs-acc", p.acc || "#ff5a26");

        var stackHtml = (p.stack || []).map(function (s) { return "<li>" + s + "</li>"; }).join("");
        var metricsHtml = (p.metrics && p.metrics.length)
          ? '<div class="cs-metrics">' + p.metrics.map(function (m) { return "<span>" + m + "</span>"; }).join("") + "</div>"
          : "";
        var archHtml = (p.arch && p.arch.length)
          ? metricsHtml + '<div class="cs-arch-flow" aria-label="Architecture workflow">' +
            p.arch.map(function (step) { return "<span>" + step + "</span>"; }).join("<i>→</i>") +
            "</div>"
          : metricsHtml;
        var logoHtml = p.logo ? '<img class="cs-logo" src="' + p.logo + '" alt="" loading="lazy" />' : "";
        var verdictHtml = i === 3
          ? '<div class="cs-verdict-strip" aria-label="Five ProofLayer verdicts">' +
            VERDICTS.map(function (v) { return '<code style="--vc:' + v.c + '">' + v.k + "</code>"; }).join("") +
            "</div>"
          : "";
        var floatUiHtml = "";
        var uiToggleHtml = p.ui
          ? '<div class="cs-view-bar"><span>LIVE PRODUCT INTERFACE</span><div class="cs-toggle-group">' +
            '<button type="button" class="cs-toggle-btn on" data-mode="ui">' + (p.uiLabel || "Product UI") + '</button>' +
            (p.ui2 ? '<button type="button" class="cs-toggle-btn" data-mode="ui2">' + (p.ui2Label || "View 2") + '</button>' : "") +
            '<button type="button" class="cs-toggle-btn" data-mode="art">' + (p.artLabel || "Concept Art") + '</button>' +
            '</div></div>'
          : "";

        var copyContent = i === 0
          ? '<div class="cs-copy">' +
              '<div>' +
                '<div class="cs-index-row"><span class="cs-num">0' + (i + 1) + '</span><span>/ 05 FLAGSHIP SPREAD</span><span class="cs-status">' + p.y + '</span></div>' +
                '<div class="cs-title-wrap">' + logoHtml + '<h3 class="cs-title">' + p.t + '</h3></div>' +
                '<p class="cs-tagline">' + (p.tagline || "") + '</p>' +
                archHtml +
              '</div>' +
              '<div class="cs-copy-meta">' +
                '<p class="cs-desc">' + p.desc + '</p>' +
                '<ul class="cs-stack">' + stackHtml + '</ul>' +
                '<div class="cs-actions">' +
                  (p.cs ? '<a class="btn-ed primary magnet" href="' + p.cs + '" data-cursor="STUDY">Read Case Study →</a>' : "") +
                  (p.url ? '<a class="btn-ed magnet" href="' + p.url + '" target="_blank" rel="noopener noreferrer" data-cursor="LIVE">View Live ↗</a>' : "") +
                  (p.github ? '<a class="btn-ed magnet" href="' + p.github + '" target="_blank" rel="noopener noreferrer" data-cursor="REPO">GitHub</a>' : "") +
                '</div>' +
              '</div>' +
            '</div>'
          : '<div class="cs-copy">' +
              '<div class="cs-index-row"><span class="cs-num">0' + (i + 1) + '</span><span>/ 05 CASE STUDY</span><span class="cs-status">' + p.y + '</span></div>' +
              '<div class="cs-title-wrap">' + logoHtml + '<h3 class="cs-title">' + p.t + '</h3></div>' +
              '<p class="cs-tagline">' + (p.tagline || "") + '</p>' +
              '<p class="cs-desc">' + p.desc + '</p>' +
              archHtml +
              verdictHtml +
              '<ul class="cs-stack">' + stackHtml + '</ul>' +
              '<div class="cs-actions">' +
                (p.cs ? '<a class="btn-ed primary magnet" href="' + p.cs + '" data-cursor="STUDY">Read Case Study →</a>' : "") +
                (p.url ? '<a class="btn-ed magnet" href="' + p.url + '" target="_blank" rel="noopener noreferrer" data-cursor="LIVE">View Live ↗</a>' : "") +
                (p.github ? '<a class="btn-ed magnet" href="' + p.github + '" target="_blank" rel="noopener noreferrer" data-cursor="REPO">GitHub</a>' : "") +
              '</div>' +
            '</div>';

        art.innerHTML =
          copyContent +
          '<div class="cs-visual">' +
            '<div class="cs-frame" data-cursor="INSPECT">' +
              (p.ui ? '<img class="cs-img-ui" src="' + p.ui + '" alt="' + p.t + ' product interface screenshot" loading="lazy" decoding="async" />' : "") +
              (p.ui2 ? '<img class="cs-img-ui2" src="' + p.ui2 + '" alt="' + p.t + ' secondary product interface screenshot" loading="lazy" decoding="async" />' : "") +
              '<img class="cs-img-art" src="' + ART[i] + '" alt="' + p.t + ' concept artwork" loading="lazy" decoding="async" />' +
              floatUiHtml +
              '<span class="cs-lens" aria-hidden="true"></span>' +
            '</div>' +
            uiToggleHtml +
          '</div>';

        spreadsHost.appendChild(art);

        /* Product UI (default) / Secondary UI / Concept Art toggle + SVG Liquid Distortion Pulse */
        var vis = art.querySelector(".cs-visual");
        var frame = art.querySelector(".cs-frame");
        var lens = art.querySelector(".cs-lens");
        var imgArt = art.querySelector(".cs-img-art");
        var imgUi = art.querySelector(".cs-img-ui");
        var imgUi2 = art.querySelector(".cs-img-ui2");
        var floatUi = art.querySelector(".cs-float-ui");
        var activeSrc = p.ui || ART[i];
        var activeImg = imgUi || imgArt;
        lens.style.backgroundImage = 'url("' + activeSrc + '")';

        function pulseLiquid() {
          if (reduced || !window.gsap) return;
          var disp = document.getElementById("liqDisp");
          if (!disp) return;
          frame.classList.add("distorting");
          window.gsap.killTweensOf(disp);
          window.gsap.fromTo(disp, { attr: { scale: 22 } }, {
            attr: { scale: 0 },
            duration: 0.55,
            ease: "power3.out",
            onComplete: function () { frame.classList.remove("distorting"); }
          });
        }

        art.querySelectorAll(".cs-toggle-btn").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var mode = btn.getAttribute("data-mode");
            art.querySelectorAll(".cs-toggle-btn").forEach(function (b) { b.classList.toggle("on", b === btn); });
            var showArt = mode === "art";
            var showUi2 = mode === "ui2" && !!p.ui2;
            vis.classList.toggle("show-art", showArt);
            vis.classList.toggle("show-ui2", showUi2);
            activeSrc = showArt ? ART[i] : showUi2 ? p.ui2 : (p.ui || ART[i]);
            activeImg = showArt ? imgArt : showUi2 ? imgUi2 : (imgUi || imgArt);
            lens.style.backgroundImage = 'url("' + activeSrc + '")';
            pulseLiquid();
          });
        });

        /* Hover 3D depth parallax + specular sheen + liquid hover enter + magnifying lens */
        if (!reduced && !coarse) {
          frame.addEventListener("mouseenter", pulseLiquid);
          frame.addEventListener("mousemove", function (e) {
            var r = frame.getBoundingClientRect();
            var px = (e.clientX - r.left) / r.width - 0.5;
            var py = (e.clientY - r.top) / r.height - 0.5;
            frame.style.transform = "perspective(1100px) rotateX(" + (py * -6.5).toFixed(2) + "deg) rotateY(" + (px * 7.5).toFixed(2) + "deg)";
            frame.style.setProperty("--mx", ((px + 0.5) * 100).toFixed(1) + "%");
            frame.style.setProperty("--my", ((py + 0.5) * 100).toFixed(1) + "%");
            if (floatUi) {
              floatUi.style.setProperty("--fx", (px * -22).toFixed(1) + "px");
              floatUi.style.setProperty("--fy", (py * -16).toFixed(1) + "px");
            }
            var fw = frame.offsetWidth, fh = frame.offsetHeight;
            var iw = (activeImg && activeImg.naturalWidth) || fw;
            var ih = (activeImg && activeImg.naturalHeight) || fh;
            var sc = Math.max(fw / iw, fh / ih), dw = iw * sc, dh = ih * sc;
            var ox = (fw - dw) / 2, oy = (fh - dh) / 2, Z = 1.75;
            var ld = Math.max(100, Math.min(150, fw * 0.28));
            var lx = (px + 0.5) * fw, ly = (py + 0.5) * fh;
            lens.style.setProperty("--ld", ld + "px");
            lens.style.setProperty("--lx", lx.toFixed(1) + "px");
            lens.style.setProperty("--ly", ly.toFixed(1) + "px");
            lens.style.backgroundSize = (dw * Z).toFixed(1) + "px " + (dh * Z).toFixed(1) + "px";
            lens.style.backgroundPosition = (-((lx - ox) * Z - ld / 2)).toFixed(1) + "px " + (-((ly - oy) * Z - ld / 2)).toFixed(1) + "px";
          });
          frame.addEventListener("mouseleave", function () {
            frame.style.transform = "";
            if (floatUi) {
              floatUi.style.setProperty("--fx", "0px");
              floatUi.style.setProperty("--fy", "0px");
            }
          });
        }
      });
    }

    if (archiveHost) {
      [5, 6].forEach(function (pi) {
        var p = PROJECTS[pi];
        var row = document.createElement("div");
        row.className = "archive-row";
        row.innerHTML =
          '<span class="archive-num">0' + (pi + 1) + '</span>' +
          '<div><h4 class="archive-title">' + p.t + '</h4><span class="archive-tag">' + p.tag + '</span></div>' +
          '<p class="archive-desc">' + p.desc + '</p>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            '<button type="button" class="btn-ed" data-open-proj="' + pi + '">Inspect</button>' +
            '<a class="btn-ed" href="' + p.url + '" target="_blank" rel="noopener noreferrer" data-cursor="REPO">GitHub ↗</a>' +
          '</div>';
        archiveHost.appendChild(row);
      });
      archiveHost.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-open-proj]");
        if (btn && openProject) openProject(parseInt(btn.getAttribute("data-open-proj"), 10));
      });
    }

    bindMagnets();

    /* Pinned Full-Viewport Horizontal Project Reel on Desktop + Velocity Skew */
    var reelWrap = document.getElementById("workReelWrap");
    var wrCount = document.getElementById("wrCount");
    var wrFill = document.getElementById("wrFill");
    if (reelWrap && spreadsHost && window.gsap && window.ScrollTrigger && !reduced) {
      var rmm = window.gsap.matchMedia();
      rmm.add("(min-width: 961px)", function () {
        reelWrap.classList.add("is-horizontal");
        var panels = Array.prototype.slice.call(spreadsHost.querySelectorAll(".case-spread"));
        var totalShift = Math.max(0, (panels.length - 1) * innerWidth);
        var tween = window.gsap.to(spreadsHost, {
          x: function () { return -((panels.length - 1) * window.innerWidth); },
          ease: "none",
          scrollTrigger: {
            trigger: reelWrap,
            pin: true,
            start: "top top",
            end: function () { return "+=" + Math.max(1100, (panels.length - 1) * window.innerWidth * 0.72); },
            scrub: 0.55,
            invalidateOnRefresh: true,
            onUpdate: function (self) {
              if (wrFill) wrFill.style.transform = "scaleX(" + self.progress.toFixed(4) + ")";
              var idx = Math.min(panels.length - 1, Math.round(self.progress * (panels.length - 1)));
              if (wrCount) wrCount.textContent = "0" + (idx + 1) + " / 0" + panels.length;
              var skew = Math.max(-4.5, Math.min(4.5, self.getVelocity() * -0.0014));
              for (var k = 0; k < panels.length; k++) {
                panels[k].style.transform = Math.abs(skew) > 0.08 ? "skewX(" + skew.toFixed(2) + "deg)" : "";
              }
            }
          }
        });
        return function () {
          tween.kill();
          reelWrap.classList.remove("is-horizontal");
          spreadsHost.style.transform = "";
          panels.forEach(function (p) { p.style.transform = ""; });
        };
      });
    }

    /* Spotlight Parallax */
    var spotBg = document.getElementById("spotBg");
    if (spotBg && window.gsap && window.ScrollTrigger && !reduced) {
      window.gsap.to(spotBg, {
        yPercent: 10,
        rotation: -8,
        ease: "none",
        scrollTrigger: { trigger: "#spotlight", start: "top bottom", end: "bottom top", scrub: true }
      });
    }
  })();

  /* ---------- Chapter 05A: Capabilities + Fibonacci Orb ---------- */
  var capTarget = [1.0, 0.35, 0.15], capCur = [1.0, 0.35, 0.15];
  var CAP_COLORS = [
    [1.0, 0.35, 0.15],
    [0.55, 0.42, 1.0],
    [0.22, 0.85, 0.66],
    [0.96, 0.76, 0.32],
    [0.95, 0.93, 0.90]
  ];
  (function () {
    var list = document.getElementById("caplist");
    if (!list) return;
    CAPS.forEach(function (c, i) {
      var b = document.createElement("button");
      b.className = "cap-row";
      b.type = "button";
      b.setAttribute("aria-expanded", i === 0 ? "true" : "false");
      b.innerHTML =
        '<span class="top"><span class="name scr" data-text="' + c.n + '">' + c.n + '</span><span class="n">0' + (i + 1) + '</span></span>' +
        '<span class="body"><div><p>' + c.d + "</p></div></span>";
      b.addEventListener("click", function () {
        b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true");
      });
      b.addEventListener("mouseenter", function () { capTarget = CAP_COLORS[i % CAP_COLORS.length]; });
      b.addEventListener("focus", function () { capTarget = CAP_COLORS[i % CAP_COLORS.length]; });
      list.appendChild(b);
    });

    var cv = document.getElementById("capCanvas");
    if (!cv) return;
    var g = cv.getContext("2d");
    if (!g) return;
    var W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.38;
    var N = 120, pts = [], GA = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var yv = 1 - (i / (N - 1)) * 2;
      var rad = Math.sqrt(Math.max(0, 1 - yv * yv));
      var th = GA * i;
      pts.push({ x: Math.cos(th) * rad, y: yv, z: Math.sin(th) * rad });
    }
    var t0 = performance.now();
    function inView() { var r = cv.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
    function frame(now) {
      if (!reduced) requestAnimationFrame(frame);
      if (!inView()) return;
      var t = (now - t0) * 0.001;
      for (var k = 0; k < 3; k++) capCur[k] += (capTarget[k] - capCur[k]) * 0.05;
      var ay = t * 0.38, ax = Math.sin(t * 0.24) * 0.48;
      var cosY = Math.cos(ay), sinY = Math.sin(ay), cosX = Math.cos(ax), sinX = Math.sin(ax);
      var rot = pts.map(function (p) {
        var x1 = p.x * cosY - p.z * sinY, z1 = p.x * sinY + p.z * cosY;
        return { x: x1, y: p.y * cosX - z1 * sinX, z: p.y * sinX + z1 * cosX };
      }).sort(function (a, b) { return a.z - b.z; });
      g.clearRect(0, 0, W, H);
      var rC = Math.round(capCur[0] * 255), gC = Math.round(capCur[1] * 255), bC = Math.round(capCur[2] * 255);
      rot.forEach(function (p) {
        var depth = (p.z + 1) / 2;
        g.beginPath();
        g.arc(cx + p.x * R, cy + p.y * R, 1.2 + depth * 2.6, 0, Math.PI * 2);
        g.fillStyle = "rgba(" + rC + "," + gC + "," + bC + "," + (0.18 + depth * 0.82).toFixed(2) + ")";
        g.fill();
      });
    }
    if (reduced) frame(t0);
    else requestAnimationFrame(frame);
  })();

  /* ---------- Chapter 05B: Attack Surface + Node Canvas ---------- */
  (function () {
    var barsEl = document.getElementById("asBars"), detailEl = document.getElementById("asDetail");
    var targetCol = SURFACES[0].color, curCol = SURFACES[0].color.slice();
    if (barsEl) {
      SURFACES.forEach(function (s, idx) {
        var b = document.createElement("button");
        b.className = "as-bar";
        b.type = "button";
        b.style.setProperty("--w", s.pct + "%");
        b.innerHTML = '<span class="as-label">' + s.n + '</span><span class="as-track"><span class="as-fill"></span></span><span class="as-pct">' + s.pct + "%</span>";
        function select() {
          Array.prototype.forEach.call(barsEl.children, function (x) { x.classList.remove("active"); });
          b.classList.add("active");
          targetCol = s.color;
          detailEl.innerHTML = '<div class="as-detail-inner">' + s.items.map(function (it) { return '<span class="as-chip">' + it + "</span>"; }).join("") + "</div>";
          detailEl.querySelectorAll(".as-chip").forEach(function (c, ci) {
            setTimeout(function () { c.classList.add("in"); }, reduced ? 0 : ci * 45);
          });
        }
        b.addEventListener("click", select);
        barsEl.appendChild(b);
        if (idx === 0) setTimeout(select, 120);
      });
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) en.target.classList.add("in"); });
        }, { threshold: 0.25 });
        Array.prototype.forEach.call(barsEl.children, function (x) { io.observe(x); });
      } else {
        Array.prototype.forEach.call(barsEl.children, function (x) { x.classList.add("in"); });
      }
    }

    var cv = document.getElementById("asCanvas");
    if (!cv) return;
    var g = cv.getContext("2d");
    if (!g) return;
    var W = cv.width, H = cv.height, N = 14, nodes = [];
    for (var i = 0; i < N; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.24, vy: (Math.random() - 0.5) * 0.24 });
    function inView() { var r = cv.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
    function tick() {
      if (!reduced) requestAnimationFrame(tick);
      if (!inView()) return;
      for (var k = 0; k < 3; k++) curCol[k] += (targetCol[k] - curCol[k]) * 0.05;
      g.clearRect(0, 0, W, H);
      for (var i = 0; i < N; i++) {
        var n = nodes[i]; n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > W) n.vx *= -1;
        if (n.y < 0 || n.y > H) n.vy *= -1;
      }
      var colStr = "rgb(" + Math.round(curCol[0] * 255) + "," + Math.round(curCol[1] * 255) + "," + Math.round(curCol[2] * 255) + ")";
      g.lineWidth = 1;
      for (var a = 0; a < N; a++) {
        for (var b = a + 1; b < N; b++) {
          var d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
          if (d < W * 0.42) {
            g.globalAlpha = Math.max(0, 1 - d / (W * 0.42)) * 0.45;
            g.strokeStyle = colStr;
            g.beginPath(); g.moveTo(nodes[a].x, nodes[a].y); g.lineTo(nodes[b].x, nodes[b].y); g.stroke();
          }
        }
      }
      g.globalAlpha = 0.9;
      g.fillStyle = colStr;
      nodes.forEach(function (n) { g.beginPath(); g.arc(n.x, n.y, 2.8, 0, Math.PI * 2); g.fill(); });
      g.globalAlpha = 1;
    }
    if (reduced) tick();
    else requestAnimationFrame(tick);
  })();

  /* ---------- Chapter 05C: Toolkit Filterable Editorial Index ---------- */
  (function () {
    var grid = document.getElementById("tkGrid"),
      detail = document.getElementById("tkDetail"),
      filters = document.getElementById("tkFilters");
    if (!grid) return;

    var CAT_LABELS = { offensive: "Offensive", web: "Web & Recon", mobile: "Mobile & Binary", defense: "AppSec & Ops" };
    TOOLS.forEach(function (t, i) {
      var b = document.createElement("button");
      b.className = "tk-item";
      b.type = "button";
      b.setAttribute("data-cat", t.c);
      b.innerHTML = '<span class="tk-cat">' + (CAT_LABELS[t.c] || t.c) + '</span><span class="tk-name">' + t.n + "</span>";
      function show() {
        Array.prototype.forEach.call(grid.children, function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        detail.innerHTML = '<div class="tk-detail-inner"><h4>' + t.n + "</h4><ul>" + t.d.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div>";
      }
      b.addEventListener("mouseenter", show);
      b.addEventListener("focus", show);
      b.addEventListener("click", show);
      grid.appendChild(b);
      if (i === 0) show();
    });

    if (filters) {
      filters.addEventListener("click", function (e) {
        var btn = e.target.closest(".tk-filter");
        if (!btn) return;
        var cat = btn.getAttribute("data-cat");
        filters.querySelectorAll(".tk-filter").forEach(function (f) { f.classList.toggle("on", f === btn); });
        Array.prototype.forEach.call(grid.children, function (item) {
          item.hidden = cat !== "all" && item.getAttribute("data-cat") !== cat;
        });
      });
    }
  })();

  /* ---------- Chapter 05D: Background Timeline Rail ---------- */
  (function () {
    var list = document.getElementById("bgList"), fill = document.getElementById("bgFill");
    if (!list || !fill) return;
    var rows = Array.prototype.slice.call(list.querySelectorAll(".bgrow"));
    if (window.ScrollTrigger && !reduced) {
      window.ScrollTrigger.create({
        trigger: list,
        start: "top 75%",
        end: "bottom 55%",
        scrub: true,
        onUpdate: function (self) {
          fill.style.height = (self.progress * 100).toFixed(1) + "%";
          var active = Math.round(self.progress * rows.length);
          rows.forEach(function (r, i) { r.classList.toggle("on", i < active); });
        }
      });
    } else {
      fill.style.height = "100%";
      rows.forEach(function (r) { r.classList.add("on"); });
    }
  })();

  /* ---------- Chapter 05E: Certifications Pinned 3D Scroll Showcase & Lightbox ---------- */
  (function () {
    var sec = document.getElementById("certifications"),
      pin = document.getElementById("cxPin"),
      stage = document.getElementById("cxStage"),
      track = document.getElementById("cxTrack"),
      word = document.getElementById("cxWord"),
      progFill = document.getElementById("cxProgressFill"),
      tEl = document.getElementById("cxTitle"),
      mEl = document.getElementById("cxMeta"),
      cEl = document.getElementById("cxCount"),
      lb = document.getElementById("cxLb"),
      lbImg = document.getElementById("cxLbImg");
    if (!sec || !pin || !stage || !track) return;

    var n = CERT_DATA.length, targetPos = 0, pos = 0, shown = -1, certST = null;
    var cards = CERT_DATA.map(function (c, i) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "cx-card";
      el.style.background = c.bg;
      el.setAttribute("aria-label", c.t + ", " + c.i + ", " + c.d);
      el.innerHTML = '<img src="' + c.img + '" alt="' + c.t + ' certificate" draggable="false" loading="lazy" />';
      el.addEventListener("click", function () {
        if (Math.round(pos) === i) openLb(i);
        else go(i);
      });
      track.appendChild(el);
      return el;
    });

    function info(idx) {
      var c = CERT_DATA[idx];
      if (tEl) tEl.textContent = c.t;
      if (mEl) mEl.textContent = c.i + " · " + c.d + (c.x ? " · " + c.x : "");
      if (cEl) cEl.textContent = (idx + 1) + " / " + n;
    }
    function go(k) {
      k = Math.max(0, Math.min(n - 1, k));
      if (certST && !reduced) {
        var targetY = certST.start + (k / (n - 1)) * (certST.end - certST.start);
        if (lenis) lenis.scrollTo(targetY, { duration: 0.6 });
        else window.scrollTo({ top: targetY, behavior: "smooth" });
      } else {
        targetPos = k;
        if (reduced) { pos = k; layoutCards(); }
      }
    }
    function closeLb() { if (lb.hidden) return; lb.hidden = true; dlg.close(lb); }
    function openLb(i) {
      lbImg.src = CERT_DATA[i].img;
      lbImg.alt = CERT_DATA[i].t;
      lb.hidden = false;
      dlg.open(lb, closeLb, lb);
    }
    if (lb) lb.addEventListener("click", closeLb);
    var prev = document.getElementById("cxPrev"), next = document.getElementById("cxNext");
    if (prev) prev.addEventListener("click", function () { go(Math.round(targetPos) - 1); });
    if (next) next.addEventListener("click", function () { go(Math.round(targetPos) + 1); });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(Math.round(targetPos) + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(Math.round(targetPos) - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(Math.round(pos)); }
    });

    /* Drag support (especially handy on mobile/tablet) */
    var drag = false, sx = 0, sp = 0;
    stage.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".cx-card")) return;
      drag = true; sx = e.clientX; sp = targetPos;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var delta = (sx - e.clientX) / 210;
      var nextK = Math.max(0, Math.min(n - 1, Math.round(sp + delta)));
      go(nextK);
    });
    stage.addEventListener("pointerup", function () { drag = false; });

    /* Pinned GSAP ScrollTrigger — scrolls smoothly through all 7 certificates on desktop & mobile */
    if (window.gsap && window.ScrollTrigger && !reduced) {
      certST = window.ScrollTrigger.create({
        trigger: sec,
        pin: pin,
        start: "top top",
        end: function () { return innerWidth <= 768 ? "+=220%" : "+=290%"; },
        scrub: 0.35,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          targetPos = self.progress * (n - 1);
          if (progFill) progFill.style.transform = "scaleX(" + self.progress.toFixed(4) + ")";
          if (word) word.style.transform = "translate3d(" + ((0.5 - self.progress) * 140).toFixed(1) + "px,0,0)";
        }
      });
    }

    function layoutCards() {
      var idx = Math.max(0, Math.min(n - 1, Math.round(pos)));
      if (idx !== shown) { shown = idx; info(idx); }
      if (!certST && progFill) progFill.style.transform = "scaleX(" + (pos / Math.max(1, n - 1)).toFixed(4) + ")";
      var w = stage.clientWidth || innerWidth;
      var spread = Math.min(350, w * 0.34);
      cards.forEach(function (card, i) {
        var d = i - pos, ad = Math.abs(d);
        var tx = d * spread;
        var tz = -ad * 220;
        var ry = Math.max(-44, Math.min(44, d * -24));
        var op = Math.max(0, 1 - ad * 0.42);
        var sc = Math.max(0.76, 1 - ad * 0.08);
        card.style.transform = "translate(-50%,-50%) translate3d(" + tx.toFixed(1) + "px,0," + tz.toFixed(1) + "px) rotateY(" + ry.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
        card.style.opacity = op.toFixed(3);
        card.style.zIndex = String(20 - Math.round(ad * 5));
        card.style.filter = ad > 0.25 ? "blur(" + Math.min(3.5, ad * 1.4).toFixed(1) + "px)" : "none";
      });
    }

    function render() {
      if (!reduced) requestAnimationFrame(render);
      var r = sec.getBoundingClientRect();
      if (r.bottom < -120 || r.top > innerHeight + 120) return;
      pos += (targetPos - pos) * (reduced ? 1 : 0.14);
      layoutCards();
    }
    info(0);
    layoutCards();
    if (!reduced) requestAnimationFrame(render);
  })();

  /* ---------- Chapter 05F: Notes Hover Preview ---------- */
  (function () {
    var journalEl = document.querySelector(".journal"),
      rows = document.querySelectorAll(".jrow"),
      prev = document.getElementById("jPreview"),
      img = document.getElementById("jPreviewImg");
    if (!journalEl || !prev || reduced || coarse) return;
    var NOTE_ART = [ART[2], ART[4]];
    journalEl.addEventListener("mousemove", function (e) {
      var r = journalEl.getBoundingClientRect();
      prev.style.left = (e.clientX - r.left) + "px";
      prev.style.top = (e.clientY - r.top) + "px";
    });
    rows.forEach(function (row, i) {
      row.addEventListener("mouseenter", function () { img.src = NOTE_ART[i] || ART[0]; prev.classList.add("on"); });
      row.addEventListener("mouseleave", function () { prev.classList.remove("on"); });
    });
  })();

  /* ---------- Chapter 06: Proof Dot Matrix + Contact Glow + Kozhikode Globe ---------- */
  (function () {
    var wrap = document.querySelector(".proof"), cv = document.getElementById("proofGrid");
    if (wrap && cv) {
      var g = cv.getContext("2d");
      if (g) {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5), pmx = -9999, pmy = -9999;
        function size() { cv.width = Math.max(1, Math.floor(cv.clientWidth * dpr)); cv.height = Math.max(1, Math.floor(cv.clientHeight * dpr)); }
        size();
        addEventListener("resize", size);
        if (!coarse) {
          wrap.addEventListener("mousemove", function (e) {
            var r = wrap.getBoundingClientRect();
            pmx = (e.clientX - r.left) * dpr;
            pmy = (e.clientY - r.top) * dpr;
          });
          wrap.addEventListener("mouseleave", function () { pmx = -9999; pmy = -9999; });
        }
        var t0 = performance.now();
        function inView() { var r = wrap.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
        function draw(now) {
          if (!reduced) requestAnimationFrame(draw);
          if (!inView()) return;
          g.clearRect(0, 0, cv.width, cv.height);
          var t = (now - t0) * 0.001, gap = 36 * dpr, R = 175 * dpr;
          for (var y = gap * 0.5; y < cv.height; y += gap) {
            for (var x = gap * 0.5; x < cv.width; x += gap) {
              var dx = x - pmx, dy = y - pmy, dist = Math.hypot(dx, dy);
              var push = Math.max(0, 1 - dist / R);
              var ang = Math.atan2(dy, dx), off = push * 22 * dpr;
              var px = x + Math.cos(ang) * off;
              var py = y + Math.sin(ang) * off + Math.sin(t * 0.6 + x * 0.01 + y * 0.013) * 1.4 * dpr;
              g.beginPath();
              g.arc(px, py, 1.1 * dpr + push * 2.2 * dpr, 0, Math.PI * 2);
              g.fillStyle = push > 0.05
                ? "rgba(255,90,38," + (0.2 + push * 0.65).toFixed(2) + ")"
                : "rgba(243,239,230,0.08)";
              g.fill();
            }
          }
        }
        if (reduced) draw(t0);
        else requestAnimationFrame(draw);
      }
    }

    /* Contact atmospheric glow */
    var cbg = document.getElementById("contactBg");
    if (cbg) {
      var cg = cbg.getContext("2d");
      if (cg) {
        var cdpr = Math.min(window.devicePixelRatio || 1, 1.25);
        function csize() { cbg.width = Math.max(1, Math.floor(cbg.clientWidth * cdpr)); cbg.height = Math.max(1, Math.floor(cbg.clientHeight * cdpr)); }
        csize();
        addEventListener("resize", csize);
        var blobs = [
          { x: 0.22, y: 0.3, r: 0.48, c: "255,90,38" },
          { x: 0.78, y: 0.52, r: 0.44, c: "139,108,255" },
          { x: 0.48, y: 0.86, r: 0.4, c: "56,217,169" }
        ];
        var ct0 = performance.now(), cwrap = document.querySelector(".contact");
        function cInView() { var r = cwrap.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
        function cdraw(now) {
          if (!reduced) requestAnimationFrame(cdraw);
          if (!cInView()) return;
          cg.clearRect(0, 0, cbg.width, cbg.height);
          var t = (now - ct0) * 0.001;
          blobs.forEach(function (b, i) {
            var x = (b.x + Math.sin(t * 0.14 + i * 2.1) * 0.06) * cbg.width;
            var y = (b.y + Math.cos(t * 0.11 + i * 1.6) * 0.06) * cbg.height;
            var r = b.r * Math.max(cbg.width, cbg.height);
            var gr = cg.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, "rgba(" + b.c + ",.45)");
            gr.addColorStop(1, "rgba(" + b.c + ",0)");
            cg.fillStyle = gr;
            cg.fillRect(0, 0, cbg.width, cbg.height);
          });
        }
        if (reduced) cdraw(ct0);
        else requestAnimationFrame(cdraw);
      }
    }

    /* Interactive Kozhikode Dotted Globe */
    var glb = document.getElementById("globe");
    if (glb) {
      var g2 = glb.getContext("2d"), gdpr = Math.min(window.devicePixelRatio || 1, 2);
      var S = 0, on = false, drag = false, lx = 0, off = 0, offV = 0;
      var HEX = "000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000ff9ffffe0000000000000000000000000133fcfffff000700000000c000000000000129900fffff00000000e001f8000000000003c034003fff00000006007ff80080008040017c6fe01ffe000000061dfffff7f80007ffffd43b381ff80001fe05ebfffffffffff3fffffffc3e1fc04007fd3fffffffffffff00fffffff51c1f00800f7ffffffffffffffe03ffffffc0600e00003e7ffffffffffffef801e07fffe07a0000003e7fffffffffff808000801ffff87e00000214fffffffffffe038000000ffffeff80000d1fffffffffffff0300000007ffffffc00003ffffffffffffff0000000003fffff4e00003ffffffffffffff0000000003fffffc000001fff5f7fffffffe0000000003fffff0000001ebe0effffffffc4000000003ffffe000000f86f6f3fffffff08000000001ffffc000000f029ff3fffffe208000000001ffffc0000000f007ffffffff1300000000007fff80000007f003ffffffff0400000000005ffe0000000ffeebffffffff8000000000003fc10000000fffffefffffff8000000000000f810000003ffffdf3ffffff00000000000007800000003ffffdfe1ffffe80000000000003880000007ffffeff0fe7e000000000000003d81800003ffffefe07c3d000000000000000780000007fffff780781e0800000000000000e0000007fffffe00301f0c0000000000000002800003fffff9003016000000000000000017f00001ffffff000010020000000000000007f80000fbffff000808000000000000000007ff000000fffe00001860000000000000000fff000000fffc00000ce0000000000000000fffc00000fff800000ce8c00000000000000ffff80000fff0000004083c0000000000000ffffc00007ff0000002001e0000000000000ffffc00007ff00000001a0800000000000007fff800007ff0000000000000000000000007fff000007ff100000000c000000000000001fff000007ff300000007e400000000000000fff000007fc300000007fe00000000000000fff000007fc60000003fff00000000000000ffc000003fc60000007fff00000000000000ff8000003f800000007fff80000000000001ff0000001f800000003fff80000000000001ff0000001f000000003fff80000000000001fe0000001c000000003c3f80000000000001f80000000000000000000f00000000000001f00000000000000000000200200000000003c00000000000000000000200400000000001c0000000000000000000000080000000000380000000000000000000000100000000000380000000000000000000000000000000000308000000000000000000000000000000000180000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";
      var C = 144, R = 72, dots = [];
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var idx = r * C + c;
        if ((parseInt(HEX[idx >> 2], 16) >> (3 - (idx & 3))) & 1) {
          var la = ((90 - (r + 0.5) * 180 / R) * Math.PI) / 180;
          var lo = ((-180 + (c + 0.5) * 360 / C) * Math.PI) / 180;
          dots.push([Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]);
        }
      }
      function vec(la, lo) { la *= Math.PI / 180; lo *= Math.PI / 180; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; }
      var HOME = vec(11.25, 75.78), CITY = [vec(51.5, -0.1), vec(25.2, 55.3), vec(1.35, 103.8), vec(40.7, -74), vec(-33.9, 151.2)], TILT = 0.38;
      function gsize() { var b = glb.getBoundingClientRect(); S = Math.round(b.width) || 190; glb.width = S * gdpr; glb.height = S * gdpr; g2.setTransform(gdpr, 0, 0, gdpr, 0, 0); }
      gsize(); addEventListener("resize", gsize);
      function rot(v, a) { var x = v[0] * Math.cos(a) - v[2] * Math.sin(a), z = v[0] * Math.sin(a) + v[2] * Math.cos(a), y = v[1]; return [x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)]; }
      function slerp(a, b, s) { var d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), om = Math.acos(d), so = Math.sin(om) || 1, k1 = Math.sin((1 - s) * om) / so, k2 = Math.sin(s * om) / so; return [k1 * a[0] + k2 * b[0], k1 * a[1] + k2 * b[1], k1 * a[2] + k2 * b[2]]; }
      function gframe(now) {
        if (on) requestAnimationFrame(gframe);
        var t = now * 0.001;
        if (!drag) { off += offV; offV *= 0.94; off *= 0.985; }
        var a = ((75.78 + 75 * Math.sin(t * 0.2)) * Math.PI) / 180 + off, cx = S / 2, cy = S / 2, Rr = S * 0.44;
        g2.clearRect(0, 0, S, S);
        g2.strokeStyle = "rgba(243,239,230,0.14)"; g2.lineWidth = 1;
        g2.beginPath(); g2.arc(cx, cy, Rr, 0, Math.PI * 2); g2.stroke();
        for (var i = 0; i < dots.length; i++) {
          var p = rot(dots[i], a); if (p[2] <= 0) continue;
          g2.fillStyle = "rgba(243,239,230," + (0.16 + 0.56 * p[2]).toFixed(2) + ")";
          g2.fillRect(cx + p[0] * Rr - 0.6, cy - p[1] * Rr - 0.6, 1.3, 1.3);
        }
        var hp = rot(HOME, a);
        CITY.forEach(function (ct2, k) {
          var prog = (t * 0.18 + k * 0.37) % 1;
          g2.lineWidth = 1.1; g2.beginPath(); var started = false;
          for (var s = 0; s <= 1.001; s += 0.04) {
            var v = slerp(HOME, ct2, s), lift = 1 + 0.22 * Math.sin(Math.PI * s), q = rot([v[0] * lift, v[1] * lift, v[2] * lift], a);
            if (q[2] < -0.05) { started = false; continue; }
            var X = cx + q[0] * Rr, Y = cy - q[1] * Rr;
            if (!started) { g2.moveTo(X, Y); started = true; } else g2.lineTo(X, Y);
          }
          g2.strokeStyle = "rgba(255,90,38,0.42)"; g2.stroke();
          var v2 = slerp(HOME, ct2, prog), l2 = 1 + 0.22 * Math.sin(Math.PI * prog), q2 = rot([v2[0] * l2, v2[1] * l2, v2[2] * l2], a);
          if (q2[2] > 0) { g2.fillStyle = "#f3efe6"; g2.beginPath(); g2.arc(cx + q2[0] * Rr, cy - q2[1] * Rr, 1.8, 0, Math.PI * 2); g2.fill(); }
        });
        if (hp[2] > 0) {
          var X = cx + hp[0] * Rr, Y = cy - hp[1] * Rr, pr = (t * 0.9) % 1;
          g2.strokeStyle = "rgba(255,90,38," + (0.75 * (1 - pr)).toFixed(2) + ")";
          g2.lineWidth = 1.4; g2.beginPath(); g2.arc(X, Y, 3 + pr * 14, 0, Math.PI * 2); g2.stroke();
          g2.fillStyle = "#ff5a26"; g2.beginPath(); g2.arc(X, Y, 3.2, 0, Math.PI * 2); g2.fill();
          g2.font = "500 10px ui-monospace,Menlo,monospace";
          var lft = X > cx; g2.textAlign = lft ? "right" : "left";
          g2.fillStyle = "rgba(243,239,230,0.88)";
          g2.fillText("KOZHIKODE · IN", lft ? X - 9 : X + 9, Y - 8);
        }
      }
      new IntersectionObserver(function (en) {
        var v = en[0].isIntersecting;
        if (v && !on) { on = true; requestAnimationFrame(gframe); }
        else if (!v) on = false;
      }, { threshold: 0.05 }).observe(glb);
      if (reduced) gframe(0);
      glb.addEventListener("pointerdown", function (e) { drag = true; lx = e.clientX; offV = 0; glb.setPointerCapture(e.pointerId); });
      glb.addEventListener("pointermove", function (e) { if (!drag) return; var d = (e.clientX - lx) * 0.012; off += d; offV = d; lx = e.clientX; });
      glb.addEventListener("pointerup", function () { drag = false; });
    }
  })();

  /* ========================================================================
     UNIFIED SINGLE-RENDERER THREE.JS S-MONOGRAM IDENTITY & CHAPTER MORPH
     Hero S-Monogram → Ch 01 Wave Rings → Ch 02 Grid → Ch 03 3D Network → Finale S
     ======================================================================== */
  (function () {
    if (reduced) return;
    var cv = document.getElementById("morphWebgl");
    if (!cv || !window.THREE) return;

    var T = window.THREE;
    var small = innerWidth < 760;
    var weak = (navigator.hardwareConcurrency || 8) <= 4 || !!(navigator.deviceMemory && navigator.deviceMemory <= 4);

    var ren;
    try {
      ren = new T.WebGLRenderer({ canvas: cv, antialias: !(small || weak), alpha: true, powerPreference: "high-performance" });
    } catch (e) {
      return;
    }
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, small || weak ? 1.25 : 2));
    if (T.ACESFilmicToneMapping) { ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15; }
    document.body.classList.add("webgl-morph");

    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
    cam.position.z = small ? 8.6 : 6.5;

    /* Procedural Studio Environment Map — smooth softbox gradients for machined-metal reflections */
    var envCanvas = document.createElement("canvas");
    envCanvas.width = 512; envCanvas.height = 256;
    var ex = envCanvas.getContext("2d");
    var eg = ex.createLinearGradient(0, 0, 0, 256);
    eg.addColorStop(0, "#14141a"); eg.addColorStop(0.5, "#050507"); eg.addColorStop(1, "#180d08");
    ex.fillStyle = eg; ex.fillRect(0, 0, 512, 256);
    function softbox(cx, cy, rx, ry, col) {
      var g = ex.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ex.save();
      ex.translate(cx, cy);
      ex.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
      ex.fillStyle = g;
      ex.beginPath();
      ex.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
      ex.fill();
      ex.restore();
    }
    softbox(110, 44, 130, 32, "rgba(255,248,238,0.95)");
    softbox(340, 34, 150, 24, "rgba(255,112,56,0.72)");
    softbox(445, 118, 48, 88, "rgba(225,232,255,0.68)");
    softbox(210, 198, 170, 26, "rgba(255,90,38,0.45)");
    var envTex = new T.CanvasTexture(envCanvas);
    envTex.mapping = T.EquirectangularReflectionMapping;
    scene.environment = new T.PMREMGenerator(ren).fromEquirectangular(envTex).texture;

    /* Restrained 3-point cinematic lighting */
    scene.add(new T.AmbientLight(0xffffff, 0.24));
    var keyLight = new T.DirectionalLight(0xffe4d4, 2.2);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);
    var emberLight = new T.DirectionalLight(0xff5a26, 1.75);
    emberLight.position.set(-5, -3, 4);
    scene.add(emberLight);
    var rimLight = new T.DirectionalLight(0xaab6d8, 1.15);
    rimLight.position.set(0, 6, -5);
    scene.add(rimLight);

    /* 3D Machined Dark-Titanium & Obsidian Cryptographic Vault (Clean Precision Instrument) */
    var sGroup = new T.Group();
    scene.add(sGroup);

    var titaniumMat = new T.MeshPhysicalMaterial({
      color: 0x0c0c12,
      metalness: 0.98,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.8
    });
    var brushedMat = new T.MeshPhysicalMaterial({
      color: 0x22212c,
      metalness: 0.95,
      roughness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      envMapIntensity: 2.3
    });
    var chromeEdgeMat = new T.MeshPhysicalMaterial({
      color: 0xb8b4c4,
      metalness: 1.0,
      roughness: 0.08,
      clearcoat: 1.0,
      envMapIntensity: 2.8
    });
    var emberMat = new T.MeshBasicMaterial({ color: 0xff5a26 });
    var boneLineMat = new T.MeshBasicMaterial({ color: 0xf3efe6, transparent: true, opacity: 0.24 });

    var sMesh = new T.Group();
    sGroup.add(sMesh);

    /* 1. Central Beveled Extruded Hexagonal Anodized Titanium Chassis */
    function makeHexShape(r) {
      var sh = new T.Shape();
      for (var k = 0; k < 6; k++) {
        var a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        var x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (k === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
      }
      sh.closePath();
      return sh;
    }
    var hexGeo = new T.ExtrudeGeometry(makeHexShape(0.86), {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.068,
      bevelSegments: 6
    });
    hexGeo.translate(0, 0, -0.12);
    var hexCore = new T.Mesh(hexGeo, titaniumMat);
    sMesh.add(hexCore);

    var hexEdges = new T.LineSegments(
      new T.EdgesGeometry(hexGeo, 18),
      new T.LineBasicMaterial({ color: 0xd6d0c4, transparent: true, opacity: 0.26 })
    );
    sMesh.add(hexEdges);

    /* Interlocking 6-Plate Armor Perimeter + Radial Struts */
    var armorPlates = [];
    var plateShape = new T.Shape();
    plateShape.moveTo(-0.42, 0.94);
    plateShape.lineTo(0.42, 0.94);
    plateShape.lineTo(0.56, 1.24);
    plateShape.lineTo(-0.56, 1.24);
    plateShape.closePath();
    var plateGeo = new T.ExtrudeGeometry(plateShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.032,
      bevelSegments: 4
    });
    plateGeo.translate(0, 0, -0.07);
    var plateEdgeGeo = new T.EdgesGeometry(plateGeo, 22);
    var plateEdgeMat = new T.LineBasicMaterial({ color: 0xd6d0c4, transparent: true, opacity: 0.22 });
    var strutGeo = new T.BoxGeometry(0.045, 0.36, 0.09);
    for (var api = 0; api < 6; api++) {
      var pWrap = new T.Group();
      var pAng = (api / 6) * Math.PI * 2 + Math.PI / 6;
      pWrap.rotation.z = pAng - Math.PI / 2;
      var pMesh = new T.Mesh(plateGeo, brushedMat);
      var pEdge = new T.LineSegments(plateEdgeGeo, plateEdgeMat);
      var pStrut = new T.Mesh(strutGeo, chromeEdgeMat);
      pStrut.position.set(0, 0.92, -0.04);
      pWrap.add(pMesh, pEdge, pStrut);
      sMesh.add(pWrap);
      armorPlates.push({ grp: pWrap, ang: pAng });
    }

    /* Chamfered mirror-chrome inner hex bezel */
    var innerBezel = new T.Mesh(new T.TorusGeometry(0.58, 0.036, 20, 6), chromeEdgeMat);
    innerBezel.rotation.z = Math.PI / 6;
    innerBezel.position.z = 0.19;
    sMesh.add(innerBezel);

    /* Recessed Dark Optical Chamber + Breathing Aperture GLSL Cryptographic Iris */
    var irisMat = new T.ShaderMaterial({
      transparent: true,
      uniforms: { uTime: { value: 0 }, uUnlock: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: [
        "precision highp float; varying vec2 vUv; uniform float uTime; uniform float uUnlock;",
        "void main(){",
        "  vec2 p = (vUv - 0.5) * 2.0;",
        "  float d = length(p);",
        "  float ang = atan(p.y, p.x);",
        "  float breathe = 0.035 * sin(uTime * 1.45) + uUnlock * 0.09;",
        "  float ring1 = exp(-pow((d - (0.71 + breathe)) * 20.0, 2.0));",
        "  float ring2 = exp(-pow((d - (0.43 + breathe * 0.6)) * 24.0, 2.0)) * (0.58 + 0.42 * sin(ang * 6.0 - uTime * 2.0));",
        "  float scan = exp(-pow((d - fract(uTime * 0.28) * 0.88) * 16.0, 2.0)) * 0.32;",
        "  float coreGlow = exp(-d * d * 5.2) * (0.42 + 0.14 * sin(uTime * 2.2));",
        "  vec3 ember = vec3(1.0, 0.36, 0.14);",
        "  vec3 mint = vec3(0.22, 0.85, 0.66);",
        "  vec3 accent = mix(ember, mint, uUnlock);",
        "  vec3 warm = vec3(1.0, 0.90, 0.78);",
        "  vec3 col = vec3(0.025, 0.022, 0.035) + mix(accent, warm, ring1 * 0.55) * (ring1 * 1.1 + ring2 * 0.85 + scan + coreGlow);",
        "  float mask = smoothstep(0.98, 0.88, d);",
        "  gl_FragColor = vec4(col, mask);",
        "}"
      ].join("\n")
    });
    var irisDisc = new T.Mesh(new T.CircleGeometry(0.46, 48), irisMat);
    irisDisc.position.z = 0.205;
    sMesh.add(irisDisc);

    /* Minimalist Dark-Obsidian Recessed Keyhole Silhouette */
    var darkCoreMat = new T.MeshStandardMaterial({ color: 0x050508, roughness: 0.35, metalness: 0.7 });
    var khTop = new T.Mesh(new T.CylinderGeometry(0.082, 0.082, 0.04, 24), darkCoreMat);
    khTop.rotation.x = Math.PI / 2;
    khTop.position.set(0, 0.065, 0.215);
    var khSlot = new T.Mesh(new T.BoxGeometry(0.058, 0.19, 0.04), darkCoreMat);
    khSlot.position.set(0, -0.065, 0.215);
    sMesh.add(khTop, khSlot);

    /* 2. Circular Machined Titanium Arcs & Measurement Bezel */
    var dialOuter = new T.Group();
    var vaultArcs = [];
    var arcSpeeds = [0.14, -0.09, 0.21];
    for (var seg = 0; seg < 3; seg++) {
      var aWrap = new T.Group();
      var baseRot = seg * ((Math.PI * 2) / 3);
      aWrap.rotation.z = baseRot;
      var arc = new T.Mesh(new T.TorusGeometry(1.34, 0.048, 22, 64, Math.PI * 0.48), brushedMat);
      var arcTrim = new T.Mesh(new T.TorusGeometry(1.39, 0.008, 10, 64, Math.PI * 0.48), chromeEdgeMat);
      aWrap.add(arc, arcTrim);
      dialOuter.add(aWrap);
      vaultArcs.push({ grp: aWrap, baseRot: baseRot, speed: arcSpeeds[seg], ang: baseRot + Math.PI * 0.24 });
    }
    var tickRing = new T.Group();
    var tickGeo = new T.BoxGeometry(0.012, 0.095, 0.018);
    var majorTickGeo = new T.BoxGeometry(0.018, 0.15, 0.022);
    for (var tk = 0; tk < 48; tk++) {
      var ta = (tk / 48) * Math.PI * 2;
      var isMajor = tk % 8 === 0;
      var tick = new T.Mesh(isMajor ? majorTickGeo : tickGeo, boneLineMat);
      tick.position.set(Math.cos(ta) * 1.58, Math.sin(ta) * 1.58, 0);
      tick.rotation.z = ta - Math.PI / 2;
      tickRing.add(tick);
    }
    dialOuter.add(tickRing);
    sMesh.add(dialOuter);

    /* 3. Counter-Rotating Hairline Orbital Rings */
    var sWire = new T.Group();
    var fineOrbit1 = new T.Mesh(new T.TorusGeometry(1.84, 0.006, 8, 128), boneLineMat);
    var fineOrbit2 = new T.Mesh(new T.TorusGeometry(1.12, 0.011, 8, 96, Math.PI * 1.25), boneLineMat);
    sWire.add(fineOrbit1, fineOrbit2);
    sGroup.add(sWire);

    /* 4. Stationary Interactive Particle Field (ambient float + spring-displacement around cursor) */
    var streamN = small ? 80 : 190;
    var streamPos = new Float32Array(streamN * 3);
    var streamCol = new Float32Array(streamN * 3);
    var streamMeta = [];
    for (var sti = 0; sti < streamN; sti++) {
      var sx = -5.4 + Math.random() * 6.8;
      var sy = (Math.random() - 0.5) * 3.4;
      var sz = (Math.random() - 0.5) * 1.2;
      var isHot = Math.random() < 0.36;
      streamMeta.push({ x0: sx, y0: sy, x: sx, y: sy, z: sz, ph: Math.random() * 6.28, amp: 0.04 + Math.random() * 0.08 });
      streamPos[sti * 3] = sx;
      streamPos[sti * 3 + 1] = sy;
      streamPos[sti * 3 + 2] = sz;
      streamCol[sti * 3] = isHot ? 1.0 : 0.95;
      streamCol[sti * 3 + 1] = isHot ? 0.36 : 0.92;
      streamCol[sti * 3 + 2] = isHot ? 0.15 : 0.86;
    }
    var streamGeo = new T.BufferGeometry();
    streamGeo.setAttribute("position", new T.BufferAttribute(streamPos, 3));
    streamGeo.setAttribute("color", new T.BufferAttribute(streamCol, 3));
    var streamMat = new T.PointsMaterial({ size: 0.048, vertexColors: true, transparent: true, opacity: 0.72, blending: T.AdditiveBlending, depthWrite: false });
    var streamPoints = new T.Points(streamGeo, streamMat);
    scene.add(streamPoints);

    /* Far Background Spatial Depth Plane: Restrained Atmospheric Star Field */
    var bgN = small ? 80 : 180;
    var bgPos = new Float32Array(bgN * 3);
    for (var bi = 0; bi < bgN; bi++) {
      bgPos[bi * 3] = (Math.random() - 0.5) * 22;
      bgPos[bi * 3 + 1] = (Math.random() - 0.5) * 14;
      bgPos[bi * 3 + 2] = -3.4 - Math.random() * 4.2;
    }
    var bgGeo = new T.BufferGeometry();
    bgGeo.setAttribute("position", new T.BufferAttribute(bgPos, 3));
    var bgMat = new T.PointsMaterial({ color: 0xf3efe6, size: 0.04, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false });
    var bgStars = new T.Points(bgGeo, bgMat);
    scene.add(bgStars);

    /* 4. Volumetric Atmospheric Studio Backlight */
    var sHaloMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { uOpacity: { value: 0.85 }, uUnlock: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: [
        "precision highp float; varying vec2 vUv; uniform float uOpacity; uniform float uUnlock;",
        "void main(){",
        "  vec2 p = vUv - 0.5; float d = length(p);",
        "  float bloom = exp(-d * d * 8.0) * 0.44;",
        "  float core = exp(-d * d * 24.0) * 0.24;",
        "  float hBeam = exp(-abs(p.y) * 48.0) * exp(-abs(p.x) * 4.2) * 0.28;",
        "  vec3 ember = vec3(1.0, 0.34, 0.12);",
        "  vec3 mint = vec3(0.22, 0.85, 0.66);",
        "  vec3 col = mix(mix(ember, mint, uUnlock * 0.65), vec3(1.0, 0.86, 0.72), clamp(core * 2.0 + hBeam, 0.0, 1.0));",
        "  gl_FragColor = vec4(col, (bloom + core + hBeam) * smoothstep(0.5, 0.18, d) * uOpacity);",
        "}"
      ].join("\n")
    });
    var sHalo = new T.Mesh(new T.PlaneGeometry(6.2, 6.2), sHaloMat);
    sHalo.position.z = -1.25;
    sGroup.add(sHalo);

    var N = small ? 480 : weak ? 820 : 1400;

    /* Sculpted Double-Ribbon Architectural S-Monogram */
    var sPts = (function () {
      var C = 260, off = document.createElement("canvas");
      off.width = C; off.height = C;
      var og = off.getContext("2d");
      /* Outer sculptural S ribbon */
      og.strokeStyle = "#fff";
      og.lineWidth = 28;
      og.lineCap = "butt";
      og.lineJoin = "miter";
      og.beginPath();
      og.moveTo(188, 52);
      og.bezierCurveTo(156, 12, 66, 16, 64, 72);
      og.bezierCurveTo(62, 122, 194, 114, 194, 174);
      og.bezierCurveTo(194, 232, 88, 236, 56, 192);
      og.stroke();
      /* Inner carved negative-space channel for distinctive monogram feel */
      og.globalCompositeOperation = "destination-out";
      og.lineWidth = 7;
      og.beginPath();
      og.moveTo(184, 54);
      og.bezierCurveTo(154, 18, 72, 22, 70, 72);
      og.bezierCurveTo(68, 116, 188, 110, 188, 174);
      og.bezierCurveTo(188, 224, 92, 228, 62, 188);
      og.stroke();

      var data = og.getImageData(0, 0, C, C).data, spots = [];
      for (var y = 0; y < C; y += 2) {
        for (var x = 0; x < C; x += 2) {
          if (data[(y * C + x) * 4 + 3] > 110) {
            spots.push([(x / C - 0.5) * 3.85, -(y / C - 0.5) * 3.85]);
          }
        }
      }
      var out = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        var sp = spots.length ? spots[(i * 23) % spots.length] : [0, 0];
        out[i * 3] = sp[0] + (Math.random() - 0.5) * 0.03;
        out[i * 3 + 1] = sp[1] + (Math.random() - 0.5) * 0.03;
        out[i * 3 + 2] = (Math.random() - 0.5) * 0.28;
      }
      return out;
    })();

    /* 5 Distinct Chapter Morph Formations:
       0 = Sculpted S-Monogram (Hero & Finale)
       1 = Concentric Ultrasonic Wave Rings (Ch 01 Origin / Physics)
       2 = Architectural Grid (Ch 02 Craft)
       3 = 3D Cybersecurity Network Graph (Ch 03 Break)
       4 = Quiet Constellation Horizon (Ch 04 Build & Ch 05 Experiment) */
    var tOrbital = new Float32Array(N * 3);
    var tWave = new Float32Array(N * 3);
    var tGrid = new Float32Array(N * 3);
    var tNet = new Float32Array(N * 3);
    var tField = new Float32Array(N * 3);
    var curPos = new Float32Array(N * 3);
    var colors = new Float32Array(N * 3);
    var sizes = new Float32Array(N);
    var seeds = new Float32Array(N);

    var HUB_N = 18, hubs = [];
    for (var h = 0; h < HUB_N; h++) {
      var ha = (h / HUB_N) * Math.PI * 2;
      hubs.push([
        Math.cos(ha) * (1.8 + (h % 3) * 0.9),
        Math.sin(ha * 1.5) * 1.85,
        ((h % 5) - 2) * 0.65
      ]);
    }

    var cols = Math.ceil(Math.sqrt(N * 1.6)), rows = Math.ceil(N / cols);
    var cEmber = new T.Color(0xff5a26), cBone = new T.Color(0xf3efe6), cViolet = new T.Color(0x8b6cff);

    for (var i = 0; i < N; i++) {
      seeds[i] = Math.random() * 6.283;
      sizes[i] = 1.8 + Math.random() * 2.4;

      /* Hero: Precision Circular Radar / Orbital Dust Ring around the Vault */
      var oAng = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      var oRad = 1.68 + Math.random() * 0.95;
      tOrbital[i * 3] = Math.cos(oAng) * oRad;
      tOrbital[i * 3 + 1] = Math.sin(oAng) * oRad + (innerWidth > 900 ? 0.0 : 0.22);
      tOrbital[i * 3 + 2] = (Math.random() - 0.5) * 0.9;

      curPos[i * 3] = tOrbital[i * 3] + (innerWidth > 900 ? 1.78 : 0);
      curPos[i * 3 + 1] = tOrbital[i * 3 + 1];
      curPos[i * 3 + 2] = tOrbital[i * 3 + 2];

      /* Ch 01: Concentric Ultrasonic Wave Interference Rings */
      var ringIdx = i % 7;
      var radW = 0.55 + ringIdx * 0.42;
      var angW = (i / N) * Math.PI * 2 * 7 + ringIdx * 0.5;
      tWave[i * 3] = Math.cos(angW) * radW + (i % 2 === 0 ? -0.8 : 0.8);
      tWave[i * 3 + 1] = Math.sin(angW) * radW;
      tWave[i * 3 + 2] = Math.sin(radW * 2.4) * 0.35;

      /* Ch 02: Architectural Grid */
      var gx = ((i % cols) / Math.max(1, cols - 1) - 0.5) * 9.5;
      var gy = (Math.floor(i / cols) / Math.max(1, rows - 1) - 0.5) * 5.6;
      tGrid[i * 3] = gx;
      tGrid[i * 3 + 1] = gy;
      tGrid[i * 3 + 2] = Math.sin(gx * 0.9) * Math.cos(gy * 0.9) * 0.55;

      /* Ch 03: 3D Network Graph clusters */
      var hb = hubs[i % HUB_N];
      var spread = i < HUB_N * 5 ? 0.14 : 0.62;
      tNet[i * 3] = hb[0] + (Math.random() - 0.5) * spread;
      tNet[i * 3 + 1] = hb[1] + (Math.random() - 0.5) * spread;
      tNet[i * 3 + 2] = hb[2] + (Math.random() - 0.5) * spread;

      /* Ch 04-05: Quiet Constellation Horizon */
      tField[i * 3] = (Math.random() - 0.5) * 12.5;
      tField[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      tField[i * 3 + 2] = (Math.random() - 0.5) * 4.0 - 1.8;

      var pick = i % 4 === 0 ? cEmber : i % 13 === 0 ? cViolet : cBone;
      colors[i * 3] = pick.r; colors[i * 3 + 1] = pick.g; colors[i * 3 + 2] = pick.b;
    }

    var pGeo = new T.BufferGeometry();
    pGeo.setAttribute("position", new T.BufferAttribute(curPos, 3));
    pGeo.setAttribute("color", new T.BufferAttribute(colors, 3));
    pGeo.setAttribute("aSize", new T.BufferAttribute(sizes, 1));

    var morphUniforms = { uOpacity: { value: 0.84 } };
    var pMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexColors: true,
      uniforms: morphUniforms,
      vertexShader: [
        "attribute float aSize; varying vec3 vColor;",
        "void main(){",
        "  vColor = color;",
        "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
        "  gl_PointSize = clamp(aSize * (7.2 / max(1.0, -mv.z)), 2.2, 6.8);",
        "  gl_Position = projectionMatrix * mv;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "precision highp float; uniform float uOpacity; varying vec3 vColor;",
        "void main(){",
        "  float d = length(gl_PointCoord - 0.5);",
        "  if (d > 0.5) discard;",
        "  gl_FragColor = vec4(vColor, smoothstep(0.5, 0.06, d) * uOpacity);",
        "}"
      ].join("\n")
    });
    var points = new T.Points(pGeo, pMat);
    scene.add(points);

    /* Dynamic 3D Network Connection Edges (active during Ch 03 Break) */
    var edgePairs = [];
    for (var a = 0; a < HUB_N; a++) {
      for (var b = a + 1; b < HUB_N; b++) {
        var dist = Math.hypot(hubs[a][0] - hubs[b][0], hubs[a][1] - hubs[b][1], hubs[a][2] - hubs[b][2]);
        if (dist < 2.6) edgePairs.push([a, b]);
      }
    }
    var linePos = new Float32Array(edgePairs.length * 6);
    edgePairs.forEach(function (ep, idx) {
      var h1 = hubs[ep[0]], h2 = hubs[ep[1]];
      linePos[idx * 6] = h1[0]; linePos[idx * 6 + 1] = h1[1]; linePos[idx * 6 + 2] = h1[2];
      linePos[idx * 6 + 3] = h2[0]; linePos[idx * 6 + 4] = h2[1]; linePos[idx * 6 + 5] = h2[2];
    });
    var lGeo = new T.BufferGeometry();
    lGeo.setAttribute("position", new T.BufferAttribute(linePos, 3));
    var lMat = new T.LineBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0, blending: T.AdditiveBlending });
    var netLines = new T.LineSegments(lGeo, lMat);
    scene.add(netLines);

    function size() {
      ren.setSize(innerWidth, innerHeight, false);
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
    }
    size();
    addEventListener("resize", size);

    var pmx = 0, pmy = 0, smx = 0, smy = 0, clickPulse = 0;
    var vaultUnlocked = false, unlockBlend = 0;
    if (!coarse) {
      addEventListener("pointermove", function (e) {
        pmx = (e.clientX / innerWidth) * 2 - 1;
        pmy = -((e.clientY / innerHeight) * 2 - 1);
      }, { passive: true });
    }
    var vaultStatus = document.getElementById("vaultStatus");
    var vaultStatusText = vaultStatus ? vaultStatus.querySelector("span") : null;
    var scrollCue = document.getElementById("heroScrollCue");
    var heroEl = document.getElementById("top");

    var CIPHER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&+=-";
    function decipherText(el, durMs) {
      if (!el || reduced) return;
      var orig = el.getAttribute("data-orig");
      if (!orig) { orig = el.textContent; el.setAttribute("data-orig", orig); }
      if (el._dcIv) clearInterval(el._dcIv);
      var len = orig.length, steps = Math.max(10, Math.round((durMs || 420) / 28)), f = 0;
      el._dcIv = setInterval(function () {
        f++;
        var out = "";
        for (var c = 0; c < len; c++) {
          var ch = orig[c];
          if (ch === " " || ch === "·" || ch === ".") { out += ch; continue; }
          out += f >= (c / len) * steps * 0.72 + steps * 0.28 ? ch : CIPHER_CHARS[(Math.random() * CIPHER_CHARS.length) | 0];
        }
        el.textContent = out;
        if (f >= steps) { clearInterval(el._dcIv); el._dcIv = null; el.textContent = orig; }
      }, 28);
    }
    function decipherHero() {
      var chars = document.querySelectorAll("#heroTitle .hero-ch");
      if (chars.length) {
        chars.forEach(function (ch, idx) {
          var orig = ch.getAttribute("data-orig") || ch.textContent;
          if (!ch.getAttribute("data-orig")) ch.setAttribute("data-orig", orig);
          if (orig === " " || orig === ".") return;
          setTimeout(function () {
            var f = 0;
            if (ch._dcIv) clearInterval(ch._dcIv);
            ch._dcIv = setInterval(function () {
              f++;
              ch.textContent = f >= 6 ? orig : CIPHER_CHARS[(Math.random() * CIPHER_CHARS.length) | 0];
              if (f >= 6) { clearInterval(ch._dcIv); ch._dcIv = null; }
            }, 34);
          }, idx * 14);
        });
        return;
      }
      document.querySelectorAll("#heroTitle .ln > span").forEach(function (sp, idx) {
        var leaf = sp.querySelector(".serif-accent") || sp;
        setTimeout(function () { decipherText(leaf, 420); }, idx * 55);
      });
    }

    function toggleVaultCipher() {
      vaultUnlocked = !vaultUnlocked;
      clickPulse = 1.0;
      SFX.unlock();
      decipherHero();
      if (vaultStatus) {
        vaultStatus.classList.toggle("unlocked", vaultUnlocked);
        vaultStatus.setAttribute("aria-pressed", vaultUnlocked ? "true" : "false");
        if (vaultStatusText) {
          vaultStatusText.textContent = vaultUnlocked ? "Private Research · Lock" : "Private Research";
        }
      }
    }

    if (vaultStatus) {
      vaultStatus.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleVaultCipher();
      });
    }
    if (heroEl) {
      heroEl.addEventListener("click", function (e) {
        if (e.target.closest("a,button,input")) return;
        toggleVaultCipher();
      });
    }
    if (scrollCue) {
      addEventListener("scroll", function () {
        scrollCue.style.opacity = window.scrollY > 50 ? "0" : "1";
      }, { passive: true });
    }

    /* Chapter-Synchronized Morph State (Hero Vault Orbital → Ch 01 Wave → Ch 02 Grid → Ch 03 Network → Ch 06 S Finale) */
    var FORMATIONS = [tOrbital, tWave, tGrid, tNet, tField, sPts];
    var morphState = {
      targetIdx: 0,
      xShift: innerWidth > 900 ? 1.78 : 0,
      netAlpha: 0,
      opacity: innerWidth > 900 ? 0.42 : 0.22,
      sScale: innerWidth > 900 ? 0.94 : 0.56
    };

    function setChapterMode(idx) {
      morphState.targetIdx = idx;
      var wide = innerWidth > 900;
      morphState.xShift = (idx === 0 || idx === 5) && wide ? 1.78 : 0;
      morphState.netAlpha = idx === 3 ? 0.3 : 0;
      morphState.opacity = !wide ? (idx === 0 ? 0.22 : idx === 5 ? 0.45 : 0.14)
        : (idx === 0 ? 0.42 : idx === 5 ? 0.8 : idx === 3 ? 0.56 : idx === 1 ? 0.44 : 0.16);
      morphState.sScale = idx === 0 ? (wide ? 0.94 : 0.56) : 0.001;
    }

    if (window.ScrollTrigger) {
      var CHAPTER_MAP = [
        { sel: "#top", idx: 0, prev: 0 },
        { sel: "#ch-beginning", idx: 1, prev: 0 },
        { sel: "#ch-craft", idx: 2, prev: 1 },
        { sel: "#ch-security", idx: 3, prev: 2 },
        { sel: "#work", idx: 4, prev: 3 },
        { sel: "#lab", idx: 4, prev: 4 },
        { sel: ".proof", idx: 4, prev: 4 },
        { sel: "#contact", idx: 5, prev: 4 }
      ];
      CHAPTER_MAP.forEach(function (ch) {
        var el = document.querySelector(ch.sel);
        if (!el) return;
        window.ScrollTrigger.create({
          trigger: el,
          start: "top 65%",
          end: "bottom 35%",
          onEnter: function () { setChapterMode(ch.idx); },
          onEnterBack: function () { setChapterMode(ch.idx); },
          onLeaveBack: function () { setChapterMode(ch.prev); }
        });
      });
    }

    var t0 = performance.now(), lastNow = t0;
    var curShift = morphState.xShift;
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { lastNow = now; return; }
      var dt = Math.min(0.08, Math.max(0.008, (now - lastNow) * 0.001));
      lastNow = now;
      var ease = 1 - Math.exp(-3.4 * dt);
      var time = (now - t0) * 0.001;
      smx += (pmx - smx) * ease;
      smy += (pmy - smy) * ease;
      clickPulse *= Math.exp(-3.6 * dt);
      var targetX = innerWidth > 900 ? 0.36 : 0.0;
      var proxDist = Math.hypot(smx - targetX, smy);
      var hoverProx = morphState.targetIdx === 0 ? Math.max(0, 1 - proxDist / 0.55) : 0;
      var targetUnlock = vaultUnlocked ? 1 : hoverProx * 0.78;
      unlockBlend += (targetUnlock - unlockBlend) * Math.min(1, ease * 1.55);

      var targetArr = FORMATIONS[morphState.targetIdx] || sPts;
      curShift += (morphState.xShift - curShift) * ease;
      morphUniforms.uOpacity.value += (morphState.opacity - morphUniforms.uOpacity.value) * ease;
      lMat.opacity += (morphState.netAlpha - lMat.opacity) * ease;
      netLines.visible = lMat.opacity > 0.01;

      var ptrX = smx * 4.4, ptrY = smy * 2.9;
      var posAttr = pGeo.attributes.position.array;
      var heroScrollP = Math.max(0, Math.min(1, window.scrollY / Math.max(1, innerHeight * 0.92)));
      var converge = morphState.targetIdx === 0 ? (1 - heroScrollP * 0.42) : 1;
      for (var i = 0; i < N; i++) {
        var i3 = i * 3;
        var tx = targetArr[i3] * converge + curShift;
        var ty = targetArr[i3 + 1] * converge;
        var tz = targetArr[i3 + 2];

        var sd = seeds[i];
        tx += Math.sin(time * 0.85 + sd) * 0.032;
        ty += Math.cos(time * 0.75 + sd) * 0.032;

        if (clickPulse > 0.02) {
          tx += Math.cos(sd) * clickPulse * 0.45;
          ty += Math.sin(sd) * clickPulse * 0.45;
        }

        var dx = tx - ptrX, dy = ty - ptrY, d2 = dx * dx + dy * dy;
        if (d2 < 2.2 && d2 > 0.001) {
          /* Subtle orbital attraction in Hero, gentle ripple in later chapters */
          var force = morphState.targetIdx === 0 ? -0.24 : 0.45;
          var push = (1 - d2 / 2.2) * force;
          tx += (dx / Math.sqrt(d2)) * push;
          ty += (dy / Math.sqrt(d2)) * push;
        }

        posAttr[i3] += (tx - posAttr[i3]) * ease;
        posAttr[i3 + 1] += (ty - posAttr[i3 + 1]) * ease;
        posAttr[i3 + 2] += (tz - posAttr[i3 + 2]) * ease;
      }
      pGeo.attributes.position.needsUpdate = true;

      points.rotation.y = smx * 0.24 + Math.sin(time * 0.28) * 0.07;
      points.rotation.x = -smy * 0.16;
      netLines.rotation.copy(points.rotation);

      /* Pointer-Responsive Studio Lighting (gliding metallic reflections across titanium bevels) */
      keyLight.position.x = 4 + smx * 4.2;
      keyLight.position.y = 5 + smy * 3.2;
      emberLight.position.x = -5 - smx * 3.0;
      emberLight.position.y = -3 + smy * 3.6;

      /* Far Background Depth Plane slow parallax */
      bgStars.position.x = -smx * 0.45;
      bgStars.position.y = -smy * 0.3 + (window.scrollY * 0.00035);
      bgStars.rotation.z = time * 0.012;

      var sep = Math.min(1.0, unlockBlend * 0.75 + heroScrollP * 0.85);

      /* Animate Hexagonal Titanium Vault + Interlocking Armor + Left-Side Traveling Particles */
      var curS = sGroup.scale.x + (morphState.sScale - sGroup.scale.x) * ease;
      sGroup.scale.setScalar(curS);
      sGroup.visible = curS > 0.02;
      if (sGroup.visible) {
        var isWide = innerWidth > 900;
        sGroup.position.x = curShift;
        sGroup.position.y = (isWide ? 0.0 : 1.52) + Math.sin(time * 0.8) * 0.04;
        sGroup.position.z = (isWide ? 0 : -0.6) + heroScrollP * 0.32;
        sMesh.rotation.y = smx * 0.46 + Math.sin(time * 0.32) * 0.18 + heroScrollP * 0.4;
        sMesh.rotation.x = -smy * 0.3 + Math.cos(time * 0.28) * 0.08 - heroScrollP * 0.14;

        dialOuter.position.z = -sep * 0.22;
        dialOuter.rotation.y = -heroScrollP * 0.22;
        tickRing.rotation.z = -time * 0.06 - sep * 0.42;
        for (var vi = 0; vi < vaultArcs.length; vi++) {
          var va = vaultArcs[vi];
          var breatheR = Math.sin(time * 0.9 + vi * 2.1) * 0.018;
          var pushOut = breatheR + unlockBlend * 0.28 + heroScrollP * 0.18 + clickPulse * 0.14;
          va.grp.rotation.z = va.baseRot + time * va.speed + unlockBlend * (0.45 + vi * 0.18);
          va.grp.position.set(Math.cos(va.ang) * pushOut, Math.sin(va.ang) * pushOut, sep * 0.12 + clickPulse * 0.06);
        }

        for (var apj = 0; apj < armorPlates.length; apj++) {
          var ap = armorPlates[apj];
          var apOut = unlockBlend * 0.18 + clickPulse * 0.1 + Math.sin(time * 1.1 + apj) * 0.008;
          ap.grp.position.set(Math.cos(ap.ang) * apOut, Math.sin(ap.ang) * apOut, -sep * 0.08);
        }

        innerBezel.position.z = 0.19 + sep * 0.16;
        irisDisc.position.z = 0.205 + sep * 0.2;
        khTop.position.z = 0.22 + sep * 0.26;
        khSlot.position.z = 0.22 + sep * 0.26;

        var unlockVal = Math.min(1, unlockBlend + clickPulse * 0.4);
        irisMat.uniforms.uTime.value = time;
        irisMat.uniforms.uUnlock.value = unlockVal;
        sHaloMat.uniforms.uUnlock.value = unlockVal;
        sHaloMat.uniforms.uOpacity.value = Math.min(isWide ? 0.22 : 0.14, curS * 0.24);
        sWire.rotation.set(sMesh.rotation.x * 0.5 + heroScrollP * 0.38, sMesh.rotation.y * 0.5 - heroScrollP * 0.22, -time * 0.16 - unlockBlend * 1.1 - clickPulse * 0.9);
      }

      /* Stationary interactive particle field: ambient breathe + elastic cursor displacement */
      var showStream = morphState.targetIdx === 0 && heroScrollP < 0.9;
      streamPoints.visible = showStream;
      if (showStream) {
        streamMat.opacity = 0.72 * (1 - heroScrollP);
        var stArr = streamGeo.attributes.position.array;
        for (var stj = 0; stj < streamN; stj++) {
          var sm = streamMeta[stj];
          var tx = sm.x0 + Math.cos(time * 0.65 + sm.ph) * sm.amp;
          var ty = sm.y0 + Math.sin(time * 0.85 + sm.ph) * sm.amp;
          var dxs = tx - ptrX, dys = ty - ptrY, ds2 = dxs * dxs + dys * dys;
          if (ds2 < 2.1 && ds2 > 0.001) {
            var dist = Math.sqrt(ds2);
            var push = (1 - dist / 1.45) * (0.62 + clickPulse * 0.45);
            tx += (dxs / dist) * push;
            ty += (dys / dist) * push;
          }
          sm.x += (tx - sm.x) * Math.min(1, dt * 7.5);
          sm.y += (ty - sm.y) * Math.min(1, dt * 7.5);
          stArr[stj * 3] = sm.x;
          stArr[stj * 3 + 1] = sm.y;
          stArr[stj * 3 + 2] = sm.z;
        }
        streamGeo.attributes.position.needsUpdate = true;
      }

      ren.render(scene, cam);
    }
    requestAnimationFrame(frame);
  })();

  /* ========================================================================
     GSAP 3.13 SPLITTEXT KINETIC TYPOGRAPHY + MATCHMEDIA CHOREOGRAPHY
     ======================================================================== */
  (function () {
    if (reduced || !window.gsap || !window.ScrollTrigger) return;
    if (window.SplitText) {
      window.gsap.registerPlugin(window.ScrollTrigger, window.SplitText);
    }
    if (window.CustomEase) {
      window.gsap.registerPlugin(window.CustomEase);
      window.CustomEase.create("editorial", "0.16, 1, 0.3, 1");
    }
    if (window.Flip) {
      window.gsap.registerPlugin(window.Flip);
    }

    /* Cursor-origin radial liquid fill tracking on kinetic CTA buttons */
    document.querySelectorAll(".btn-ed.btn-kinetic").forEach(function (btn) {
      btn.addEventListener("pointerenter", function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.setProperty("--bx", (e.clientX - r.left).toFixed(1) + "px");
        btn.style.setProperty("--by", (e.clientY - r.top).toFixed(1) + "px");
      });
    });

    var mm = window.gsap.matchMedia();

    mm.add("(min-width: 901px)", function () {
      var splits = [];

      /* Masked SplitText reveal on chapter headings (Bricolage Grotesque + Newsreader) */
      ["#ch01-heading", "#ch02-heading", "#ch03-heading", "#ch04-heading", "#ch05-heading"].forEach(function (sel) {
        var el = document.querySelector(sel);
        if (!el) return;
        if (window.SplitText) {
          var st = window.SplitText.create(el, { type: "lines,words,chars", mask: "lines" });
          splits.push(st);
          window.gsap.from(st.chars, {
            yPercent: 112,
            opacity: 0,
            duration: 0.72,
            stagger: 0.015,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 86%", once: true }
          });
        }
      });

      /* Hero Character-by-Character GSAP SplitText Entrance + Pointer Displacement */
      var heroTitleEl = document.getElementById("heroTitle");
      if (heroTitleEl && !heroTitleEl._heroSplit) {
        heroTitleEl._heroSplit = true;
        heroTitleEl.classList.add("gsap-hero");
        var hChars = [];
        if (window.SplitText) {
          var heroSt = window.SplitText.create(heroTitleEl, { type: "chars", charsClass: "hero-ch" });
          splits.push(heroSt);
          hChars = heroSt.chars || [];
        }

        if (hChars.length) {
          window.gsap.set(hChars, { yPercent: 115, opacity: 0, transformOrigin: "50% 100%" });
        }
        var heroPlayed = false;
        function playHeroTimeline() {
          if (heroPlayed) return;
          heroPlayed = true;
          var tl = window.gsap.timeline();
          if (hChars.length) {
            tl.to(hChars, {
              yPercent: 0,
              opacity: 1,
              duration: 0.95,
              stagger: 0.024,
              ease: "expo.out",
              clearProps: "transform"
            }, 0);
          }
          var heroFootEls = document.querySelectorAll(".hero-sub, .hero-proof, .hero-cta-row");
          if (heroFootEls.length) {
            tl.fromTo(heroFootEls,
              { y: 22, opacity: 0, letterSpacing: "0.04em" },
              { y: 0, opacity: 1, letterSpacing: "", duration: 0.85, stagger: 0.09, ease: "power3.out", clearProps: "transform,letterSpacing" },
              0.28
            );
          }
        }
        if (document.body.classList.contains("ready")) playHeroTimeline();
        else addEventListener("hero:ready", playHeroTimeline, { once: true });

        if (!coarse && hChars.length) {
          var heroSec = document.getElementById("top");
          if (heroSec) {
            heroSec.addEventListener("mousemove", function (e) {
              if (!heroPlayed) return;
              for (var i = 0; i < hChars.length; i++) {
                var c = hChars[i], r = c.getBoundingClientRect();
                var dx = (r.left + r.width / 2) - e.clientX;
                var dy = (r.top + r.height / 2) - e.clientY;
                var dist = Math.hypot(dx, dy);
                if (dist < 95 && dist > 1) {
                  var push = (1 - dist / 95) * 7;
                  c.classList.add("disp");
                  c.style.transform = "translate3d(" + ((dx / dist) * push).toFixed(1) + "px," + ((dy / dist) * push).toFixed(1) + "px,0)";
                } else if (c.classList.contains("disp")) {
                  c.style.transform = "";
                  c.classList.remove("disp");
                }
              }
            }, { passive: true });
            heroSec.addEventListener("mouseleave", function () {
              hChars.forEach(function (c) { c.style.transform = ""; c.classList.remove("disp"); });
            });
          }
        }
      }

      /* Clean scroll-linked Hero parallax (sans vs italic serif differential drift) */
      var heroLines = document.querySelectorAll(".hero-title .ln");
      if (heroLines.length) {
        heroLines.forEach(function (ln, idx) {
          var isSerifLine = !!ln.querySelector(".serif-accent");
          window.gsap.to(ln, {
            xPercent: isSerifLine ? 7 : (idx === 0 ? -4 : -2),
            yPercent: isSerifLine ? -4 : 0,
            opacity: isSerifLine ? 0.12 : 0.34,
            ease: "none",
            scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
          });
        });
      }

      return function () {
        splits.forEach(function (st) { if (st && st.revert) st.revert(); });
      };
    });

    if (innerWidth <= 900) return;

    /* Seamless Chapter 01 Emergence out of Hero transition */
    var ch01Head = document.querySelector("#ch-beginning .ch-head-row");
    if (ch01Head) {
      window.gsap.fromTo(ch01Head, { y: 44, opacity: 0.2 }, {
        y: 0,
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: "#ch-beginning", start: "top 95%", end: "top 45%", scrub: true }
      });
    }

    /* Scroll-linked Chapter 02 editorial headline kinetic skew & drift */
    var craftH = document.getElementById("ch02-heading");
    if (craftH) {
      window.gsap.fromTo(craftH, { skewX: 4, x: -16 }, {
        skewX: -3,
        x: 16,
        ease: "none",
        scrollTrigger: { trigger: "#ch-craft", start: "top bottom", end: "bottom top", scrub: true }
      });
    }

    /* Scroll-triggered cryptographic scramble/decode on chapter tags */
    var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:-";
    document.querySelectorAll(".chapter-tag").forEach(function (tag) {
      var orig = tag.textContent;
      window.ScrollTrigger.create({
        trigger: tag,
        start: "top 90%",
        once: true,
        onEnter: function () {
          var f = 0, total = 22;
          var iv = setInterval(function () {
            f++;
            var out = "";
            for (var i = 0; i < orig.length; i++) {
              if (orig[i] === " ") { out += " "; continue; }
              out += f >= (i / orig.length) * total ? orig[i] : CH[(Math.random() * CH.length) | 0];
            }
            tag.textContent = out;
            if (f >= total) { clearInterval(iv); tag.textContent = orig; }
          }, 26);
        }
      });
    });

    /* Interactive pointer word displacement on Manifesto */
    var mcopy = document.getElementById("manifesto-copy");
    if (mcopy && !coarse) {
      mcopy.addEventListener("mousemove", function (e) {
        var words = mcopy.querySelectorAll(".w");
        for (var i = 0; i < words.length; i++) {
          var w = words[i], r = w.getBoundingClientRect();
          var dx = (r.left + r.width / 2) - e.clientX;
          var dy = (r.top + r.height / 2) - e.clientY;
          var dist = Math.hypot(dx, dy);
          if (dist < 110 && dist > 1) {
            var push = (1 - dist / 110) * 14;
            w.style.transform = "translate3d(" + ((dx / dist) * push).toFixed(1) + "px," + ((dy / dist) * push).toFixed(1) + "px,0)";
            w.classList.add("displaced");
          } else if (w.classList.contains("displaced")) {
            w.style.transform = "";
            w.classList.remove("displaced");
          }
        }
      });
      mcopy.addEventListener("mouseleave", function () {
        mcopy.querySelectorAll(".w.displaced").forEach(function (w) {
          w.style.transform = "";
          w.classList.remove("displaced");
        });
      });
    }
  })();

  /* ---------- Header Auto-Hide on Scroll Down + Morphing Nav Pill + Light Adaptation + Chapter Rail ---------- */
  (function () {
    var nav = document.getElementById("siteNav");
    var navList = document.getElementById("navLinks");
    var navMorphPill = document.getElementById("navMorphPill");
    var navLinks = Array.prototype.slice.call(document.querySelectorAll("#navLinks a[data-nav]"));
    var drawer = document.getElementById("mobileDrawer");
    var lightSecs = Array.prototype.slice.call(document.querySelectorAll(".light-section"));
    var railLinks = Array.prototype.slice.call(document.querySelectorAll("#chapterRail a"));
    var targets = railLinks.map(function (a) { return document.getElementById(a.getAttribute("data-chapter")); });
    var lastScrollY = window.scrollY;
    var NAV_MAP = { top: "top", "ch-beginning": "ch-beginning", "ch-craft": "ch-beginning", "ch-security": "process", work: "work", lab: "lab", contact: "top" };

    function moveMorphPill(el) {
      if (!navMorphPill || !navList || !el) return;
      var lr = navList.getBoundingClientRect();
      var er = el.getBoundingClientRect();
      if (!er.width) return;
      navMorphPill.style.width = (er.width + 18) + "px";
      navMorphPill.style.transform = "translate3d(" + (er.left - lr.left - 9).toFixed(1) + "px, -50%, 0)";
      navMorphPill.style.opacity = "1";
    }

    navLinks.forEach(function (nl) {
      nl.addEventListener("mouseenter", function () { moveMorphPill(nl); });
    });
    if (navList) {
      navList.addEventListener("mouseleave", function () {
        var cur = navList.querySelector("a.active") || navLinks[0];
        if (cur) moveMorphPill(cur);
      });
    }

    function updateChrome() {
      var y = window.scrollY;
      if (nav) {
        nav.classList.toggle("scrolled", y > 40);
        nav.classList.remove("nav-hidden");
        lastScrollY = y;

        if (lightSecs.length) {
          var onLight = false;
          for (var i = 0; i < lightSecs.length; i++) {
            var r = lightSecs[i].getBoundingClientRect();
            if (r.top <= 48 && r.bottom > 70) { onLight = true; break; }
          }
          nav.classList.toggle("on-light", onLight);
        }
      }
      if (railLinks.length) {
        var mid = innerHeight * 0.45, active = 0;
        for (var j = 0; j < targets.length; j++) {
          if (targets[j] && targets[j].getBoundingClientRect().top <= mid) active = j;
        }
        var activeChap = railLinks[active] ? railLinks[active].getAttribute("data-chapter") : "top";
        var activeNav = NAV_MAP[activeChap] || "top";
        navLinks.forEach(function (nl) {
          var isAct = nl.getAttribute("data-nav") === activeNav;
          nl.classList.toggle("active", isAct);
          if (isAct && !(navList && navList.matches(":hover"))) moveMorphPill(nl);
        });
        var docH = document.documentElement.scrollHeight - innerHeight;
        var ratio = docH > 0 ? Math.max(0, Math.min(1, y / docH)) : 0;
        var pct = Math.round(ratio * 100);
        var railEl = document.getElementById("chapterRail");
        if (railEl) railEl.style.setProperty("--rail-p", ratio.toFixed(4));
        railLinks.forEach(function (a, k) {
          a.classList.toggle("on", k === active);
          var lbl = a.querySelector(".cr-lbl");
          if (lbl) {
            if (!lbl.getAttribute("data-orig")) lbl.setAttribute("data-orig", lbl.textContent);
            lbl.textContent = k === active ? lbl.getAttribute("data-orig") + " · " + pct + "%" : lbl.getAttribute("data-orig");
          }
          if (k === active) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      }
    }
    addEventListener("scroll", updateChrome, { passive: true });
    addEventListener("resize", updateChrome, { passive: true });
    updateChrome();
  })();

  /* ---------- Project Detail Modal ---------- */
  var openProject = null;
  (function () {
    var modal = document.getElementById("projModal"),
      backdrop = document.getElementById("projBackdrop"),
      closeBtn = document.getElementById("projClose"),
      img = document.getElementById("projImg"),
      tag = document.getElementById("projTag"),
      title = document.getElementById("projTitle"),
      desc = document.getElementById("projDesc"),
      links = document.getElementById("projLinks"),
      plogo = document.getElementById("projLogo");
    if (!modal) return;
    var pbox = modal.querySelector(".proj-box");
    function close() {
      if (!modal.classList.contains("open")) return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("locked");
      if (lenis) lenis.start();
      dlg.close(pbox);
    }
    function open(i) {
      var p = PROJECTS[i];
      if (!p) return;
      img.src = ART[i] || ART[0];
      if (p.logo) { plogo.src = p.logo; plogo.hidden = false; } else { plogo.hidden = true; }
      tag.textContent = p.y + " · " + p.tag;
      title.textContent = p.t;
      desc.textContent = p.desc || "";
      var ls = "";
      if (p.cs) ls += '<a class="cs" href="' + p.cs + '">Read case study</a>';
      if (p.github) ls += '<a href="' + p.github + '" target="_blank" rel="noopener noreferrer">View on GitHub</a>';
      if (p.url && p.url !== p.github) ls += '<a href="' + p.url + '" target="_blank" rel="noopener noreferrer">View live</a>';
      links.innerHTML = ls;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("locked");
      if (lenis) lenis.stop();
      dlg.open(pbox, close, closeBtn);
    }
    backdrop.addEventListener("click", close);
    closeBtn.addEventListener("click", close);
    openProject = open;
  })();

  /* ---------- Command Palette (⌘K / Ctrl+K) ---------- */
  (function () {
    var badge = document.getElementById("cmdkTrigger"),
      root = document.getElementById("cmdk"),
      backdrop = document.getElementById("cmdkBackdrop"),
      input = document.getElementById("cmdkInput"),
      list = document.getElementById("cmdkList");
    if (!root) return;

    function openLink(url) { window.open(url, "_blank", "noopener,noreferrer"); }
    var CMDS = [
      { label: "00 · Intro / Hero", k: "Chapter", run: function () { navigateTo("#top"); } },
      { label: "01 · The Beginning (Physics)", k: "Chapter", run: function () { navigateTo("#ch-beginning"); } },
      { label: "02 · The Craft", k: "Chapter", run: function () { navigateTo("#ch-craft"); } },
      { label: "03 · Security Mindset & Attack Story", k: "Chapter", run: function () { navigateTo("#ch-security"); } },
      { label: "03B · Six-Stage Pentest Process", k: "Section", run: function () { navigateTo("#process"); } },
      { label: "04 · The Builder (Case Studies)", k: "Chapter", run: function () { navigateTo("#work"); } },
      { label: "05 · The Lab (Capabilities & Toolkit)", k: "Chapter", run: function () { navigateTo("#lab"); } },
      { label: "Attack Surface Telemetry", k: "Section", run: function () { navigateTo("#attack-surface"); } },
      { label: "Background Timeline", k: "Section", run: function () { navigateTo("#background"); } },
      { label: "Certifications", k: "Section", run: function () { navigateTo("#certifications"); } },
      { label: "Field Notes (Medium)", k: "Section", run: function () { navigateTo("#notes"); } },
      { label: "06 · What's Next / Contact", k: "Chapter", run: function () { navigateTo("#contact"); } },
      { label: "View GitHub", k: "Link", run: function () { openLink("https://github.com/salman2610"); } },
      { label: "View LinkedIn", k: "Link", run: function () { openLink("https://www.linkedin.com/in/p-salmanul-faris-68b733249/"); } },
      { label: "Download Résumé (PDF)", k: "Link", run: function () { openLink("https://salman2610.github.io/Salmanul_Faris_Cybersecurity_Resume%20.pdf"); } },
      { label: "View Redacted VAPT Report (PDF)", k: "Link", run: function () { openLink("https://salman2610.github.io/Redacted%20Report.pdf"); } },
      { label: "Send Email", k: "Action", run: function () { window.location.href = "mailto:salmanulfariss642@gmail.com"; } }
    ];
    PROJECTS.forEach(function (p, pi) {
      CMDS.push({ label: "Project: " + p.t, k: "Project", run: function () { if (openProject) openProject(pi); } });
      if (p.cs) CMDS.push({ label: "Case study: " + p.t, k: "Page", run: function () { window.location.href = p.cs; } });
    });

    var filtered = CMDS.slice(), activeIdx = 0;
    function render() {
      if (!filtered.length) { list.innerHTML = '<div class="cmdk-empty">No matches</div>'; return; }
      list.innerHTML = filtered.map(function (c, i) {
        return '<div class="cmdk-item' + (i === activeIdx ? " active" : "") + '" data-i="' + i + '"><span>' + c.label + '</span><span class="k">' + c.k + "</span></div>";
      }).join("");
      var act = list.querySelector(".cmdk-item.active");
      if (act) act.scrollIntoView({ block: "nearest" });
    }
    function filter() {
      var q = input.value.trim().toLowerCase();
      filtered = !q ? CMDS.slice() : CMDS.filter(function (c) { return c.label.toLowerCase().indexOf(q) > -1; });
      activeIdx = 0;
      render();
    }
    var box = root.querySelector(".cmdk-box");
    function open() {
      root.classList.add("open");
      root.setAttribute("aria-hidden", "false");
      input.value = "";
      filter();
      document.body.classList.add("locked");
      if (lenis) lenis.stop();
      dlg.open(box, close, input);
    }
    function close() {
      if (!root.classList.contains("open")) return;
      root.classList.remove("open");
      root.setAttribute("aria-hidden", "true");
      document.body.classList.remove("locked");
      if (lenis) lenis.start();
      dlg.close(box);
    }
    function choose(i) { var c = filtered[i]; if (!c) return; close(); c.run(); }

    if (badge) badge.addEventListener("click", open);
    backdrop.addEventListener("click", close);
    input.addEventListener("input", filter);
    list.addEventListener("click", function (e) {
      var it = e.target.closest(".cmdk-item");
      if (it) choose(parseInt(it.getAttribute("data-i"), 10));
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = Math.min(filtered.length - 1, activeIdx + 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); render(); }
      else if (e.key === "Enter") { e.preventDefault(); choose(activeIdx); }
      else if (e.key === "Escape") { close(); }
    });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        root.classList.contains("open") ? close() : open();
      }
    });
  })();

  /* ---------- Idle Hint ---------- */
  (function () {
    if (reduced || coarse) return;
    var hint = document.createElement("div");
    hint.className = "idle-hint";
    hint.textContent = "press ⌘K / Ctrl+K for quick jump";
    document.body.appendChild(hint);
    var timer = null;
    function reset() {
      hint.classList.remove("on");
      clearTimeout(timer);
      timer = setTimeout(function () { hint.classList.add("on"); }, 18000);
    }
    ["mousemove", "scroll", "keydown", "click"].forEach(function (ev) {
      addEventListener(ev, reset, { passive: true });
    });
    reset();
  })();

  /* ---------- Easter Egg: type "sudo" → Matrix Rain ---------- */
  var triggerSudoEgg = null;
  (function () {
    var buf = "", running = false;
    function runMatrixRain(canvas, durationMs) {
      var ctx = canvas.getContext("2d");
      var dpr = Math.min(window.devicePixelRatio || 1, 1.4);
      var fontSize = 15 * dpr, cols, drops;
      function size() {
        canvas.width = Math.floor(innerWidth * dpr);
        canvas.height = Math.floor(innerHeight * dpr);
        cols = Math.max(1, Math.floor(canvas.width / fontSize));
        drops = new Array(cols).fill(0).map(function () { return Math.random() * -40; });
      }
      size();
      var CHARS = "アイウエオカキクケコサシスセソタチツテトナニヌネノ01デ";
      var start = performance.now(), raf = null, stopped = false;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      function draw(now) {
        if (stopped) return;
        ctx.fillStyle = "rgba(0,0,0,0.09)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = fontSize + "px ui-monospace,monospace";
        ctx.textBaseline = "top";
        for (var i = 0; i < cols; i++) {
          var ch = CHARS[(Math.random() * CHARS.length) | 0];
          var y = drops[i] * fontSize;
          ctx.fillStyle = Math.random() > 0.94 ? "#d6fff0" : "#38d9a9";
          ctx.fillText(ch, i * fontSize, y);
          drops[i] += Math.random() * 0.5 + 0.55;
          if (y > canvas.height && Math.random() > 0.975) drops[i] = Math.random() * -20;
        }
        if (now - start < durationMs) raf = requestAnimationFrame(draw);
      }
      raf = requestAnimationFrame(draw);
      return function () { stopped = true; if (raf) cancelAnimationFrame(raf); };
    }

    function trigger() {
      if (running) return;
      running = true;
      var el = document.createElement("div");
      el.className = "egg-flash";
      el.innerHTML = '<canvas class="matrix-canvas"></canvas><div class="egg-content"><span class="egg-title">ACCESS GRANTED</span><span class="egg-sub">welcome, root. you didn\'t need sudo — it was already your site.</span></div>';
      document.body.appendChild(el);
      var cv = el.querySelector(".matrix-canvas");
      requestAnimationFrame(function () { el.classList.add("on"); });
      function finish() {
        el.classList.remove("on", "text-on");
        setTimeout(function () { el.remove(); running = false; }, 480);
      }
      if (reduced) {
        setTimeout(function () { el.classList.add("text-on"); SFX.chime(); }, 80);
        setTimeout(finish, 1800);
        return;
      }
      var stop = runMatrixRain(cv, 2400);
      setTimeout(function () { el.classList.add("text-on"); SFX.chime(); }, 850);
      setTimeout(function () { stop(); finish(); }, 2400);
    }

    triggerSudoEgg = trigger;
    document.addEventListener("keydown", function (e) {
      var ae = document.activeElement;
      if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length > 1) return;
      buf = (buf + e.key).slice(-4).toLowerCase();
      if (buf === "sudo") { buf = ""; trigger(); }
    });
  })();

  /* ========================================================================
     AWWWARDS SECTION-BY-SECTION GSAP SCROLL CHOREOGRAPHY (DESKTOP ENHANCED)
     On mobile (<=900px), content renders immediately visible — zero blank panels.
     ======================================================================== */
  if (window.gsap && window.ScrollTrigger && !reduced && innerWidth > 900) {
    var gsap = window.gsap;

    /* 1. Oversized background chapter numerals: deep scrubbed parallax */
    gsap.utils.toArray(".chapter-num-bg").forEach(function (num) {
      gsap.fromTo(num, { yPercent: -24, opacity: 0.35 }, {
        yPercent: 24,
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: num.closest("section") || num, start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    /* 2. Chapter 01 — Physics Interferometry Card Curtain Reveal + Essay Cascade */
    var physCard = document.querySelector(".physics-card");
    if (physCard) {
      gsap.fromTo(physCard,
        { clipPath: "inset(18% 0% 18% 0%)", y: 50, opacity: 0.2 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          y: 0,
          opacity: 1,
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: { trigger: physCard, start: "top 86%", once: true }
        }
      );
      gsap.to(physCard, {
        y: -28,
        ease: "none",
        scrollTrigger: { trigger: "#ch-beginning", start: "top bottom", end: "bottom top", scrub: true }
      });
    }
    gsap.from(".begin-essay p, .begin-meta span", {
      y: 26,
      opacity: 0,
      duration: 0.8,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: { trigger: ".begin-essay", start: "top 86%", once: true }
    });

    /* 3. Chapter 02 — Warm Paper Editorial Curtain Expansion + 3D Pillar Fold-In */
    var craftSec = document.getElementById("ch-craft");
    if (craftSec) {
      gsap.fromTo(craftSec,
        { clipPath: "inset(0% 3.5% 0% 3.5% round 28px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: craftSec, start: "top 92%", end: "top 22%", scrub: true }
        }
      );
    }
    gsap.from(".craft-pillar", {
      y: 44,
      rotateX: -16,
      opacity: 0,
      duration: 0.9,
      stagger: 0.14,
      transformPerspective: 1000,
      ease: "power3.out",
      scrollTrigger: { trigger: ".craft-pillars", start: "top 85%", once: true }
    });

    /* 4. Chapter 04 — Mobile Stacked Case Study Shutter Reveals (Desktop uses Pinned Horizontal Reel) */
    if (innerWidth <= 960) {
      gsap.utils.toArray(".case-spread").forEach(function (spread) {
        var frame = spread.querySelector(".cs-frame");
        if (frame) {
          gsap.fromTo(frame,
            { clipPath: "inset(12% 0% 12% 0%)", y: 28, opacity: 0.2 },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              y: 0,
              opacity: 1,
              duration: 0.95,
              ease: "power3.out",
              scrollTrigger: { trigger: spread, start: "top 86%", once: true }
            }
          );
        }
      });
    }

    /* Spotlight monumental title parallax */
    var spotInner = document.querySelector(".spotlight-inner");
    if (spotInner) {
      gsap.fromTo(spotInner, { y: 50, opacity: 0.2 }, {
        y: -24,
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: "#spotlight", start: "top 90%", end: "bottom 20%", scrub: true }
      });
    }

    /* Archive rows staggered horizontal glide */
    gsap.from(".archive-row", {
      x: -28,
      opacity: 0,
      duration: 0.8,
      stagger: 0.14,
      ease: "power3.out",
      scrollTrigger: { trigger: ".work-archive", start: "top 84%", once: true }
    });

    /* 5. Chapter 05 — Capabilities, Attack Surface Curtain, Toolkit Wave Matrix, Timeline 3D Tilt */
    gsap.from(".cap-row", {
      y: 28,
      opacity: 0,
      duration: 0.72,
      stagger: 0.09,
      ease: "power3.out",
      scrollTrigger: { trigger: "#caplist", start: "top 86%", once: true }
    });

    var asSec = document.getElementById("attack-surface");
    if (asSec) {
      gsap.fromTo(asSec,
        { clipPath: "inset(0% 3% 0% 3% round 26px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: asSec, start: "top 92%", end: "top 28%", scrub: true }
        }
      );
    }

    gsap.from(".tk-item", {
      y: 20,
      scale: 0.94,
      opacity: 0,
      duration: 0.55,
      stagger: { amount: 0.55, from: "start" },
      ease: "power2.out",
      scrollTrigger: { trigger: "#tkGrid", start: "top 86%", once: true }
    });

    gsap.from(".bgrow", {
      x: -22,
      rotateX: -12,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      transformPerspective: 900,
      ease: "power3.out",
      scrollTrigger: { trigger: "#bgList", start: "top 84%", once: true }
    });

    gsap.from(".jrow", {
      y: 24,
      opacity: 0,
      duration: 0.75,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: { trigger: "#notes", start: "top 85%", once: true }
    });

    /* 6. Chapter 06 — Philosophy Quote + Contact Finale Choreography */
    var pQuote = document.querySelector(".proof-quote");
    if (pQuote) {
      gsap.from(pQuote, {
        y: 38,
        opacity: 0,
        duration: 1.0,
        ease: "power3.out",
        scrollTrigger: { trigger: pQuote, start: "top 86%", once: true }
      });
    }
    gsap.from(".contact .sysstatus, .contact-headline, .email-actions, .doc-row, .contact-grid > div", {
      y: 30,
      opacity: 0,
      duration: 0.82,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: "#contact", start: "top 82%", once: true }
    });
  } else if (!reduced && "IntersectionObserver" in window) {
    /* Mobile & Tablet: crisp, GPU-accelerated IntersectionObserver scroll reveals (never stuck blank) */
    var mobTargets = document.querySelectorAll(
      ".h2, .craft-headline, .physics-card, .craft-pillar, .case-spread, .cap-row, .bgrow, .jrow, .proof-quote, .contact-headline"
    );
    var mobIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          mobIo.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0.04 });

    mobTargets.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      el.classList.add("mob-rv");
      if (rect.top < innerHeight * 0.96) {
        el.classList.add("in");
      } else {
        mobIo.observe(el);
      }
    });
  }

  /* Ensure ScrollTrigger recalculates exact pin spacers after fonts & layout settle */
  if (window.ScrollTrigger) {
    addEventListener("load", function () { window.ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { window.ScrollTrigger.refresh(); });
    }
  }

  /* Top hairline scroll progress */
  (function () {
    var prog = document.getElementById("scrollProgress");
    if (!prog) return;
    function update() {
      var h = document.documentElement.scrollHeight - innerHeight;
      var f = h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0;
      prog.style.transform = "scaleX(" + f.toFixed(4) + ")";
    }
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  })();

  /* ---------- Copy Email (verified clipboard handling) + Contact Spotlight + Live IST Clock ---------- */
  (function () {
    var ct = document.getElementById("contact"), hl = document.getElementById("contact-heading");
    if (ct && hl && !reduced && !coarse) {
      ct.addEventListener("mousemove", function (e) {
        var r = hl.getBoundingClientRect();
        hl.style.setProperty("--hx", (e.clientX - r.left).toFixed(1) + "px");
        hl.style.setProperty("--hy", (e.clientY - r.top).toFixed(1) + "px");
      }, { passive: true });
    }

    var copyBtn = document.getElementById("copyEmailBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var email = "salmanulfariss642@gmail.com";
        function ok() {
          copyBtn.classList.add("copied");
          copyBtn.textContent = "Copied ✓";
          SFX.chime();
          setTimeout(function () {
            copyBtn.classList.remove("copied");
            copyBtn.textContent = "Copy email";
          }, 2200);
        }
        function fail() {
          copyBtn.textContent = "Copy failed";
          setTimeout(function () { copyBtn.textContent = "Copy email"; }, 2200);
        }
        function legacyCopy() {
          try {
            var ta = document.createElement("textarea");
            ta.value = email;
            ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
            document.body.appendChild(ta);
            ta.select();
            var copied = document.execCommand("copy");
            ta.remove();
            if (copied) ok(); else fail();
          } catch (e) {
            fail();
          }
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(ok, legacyCopy);
        } else {
          legacyCopy();
        }
      });
    }

    var clockEl = document.getElementById("localClock");
    if (clockEl) {
      function tickClock() {
        try {
          var str = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
          }).format(new Date());
          clockEl.textContent = "IST · " + str;
        } catch (e) {
          clockEl.textContent = "UTC +05:30";
        }
      }
      tickClock();
      setInterval(tickClock, 1000);
    }
  })();
})();
