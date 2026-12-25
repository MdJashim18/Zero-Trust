import React, { useEffect, useState } from "react";
import { Link } from "react-router";

const THREATS = ["API Abuse and Unauthorized API Access", "Credential Theft and Identity Spoofing", "Lateral Movement Across Microservices", "Container Escape and Workload Compromise", "Insecure Service-to-Service Communication", "Privilege Escalation", "Insider Threat and Misconfigured Access", "Edge Device Compromise", "Insecure Edge-to-Cloud Communication", "Data Exfiltration and Data Breach", "DDoS and Resource Exhaustion Attack", "Supply Chain and Dependency Attack", "Malware and Ransomware Infection", "Man-in-the-Middle Attack", "Policy Bypass and Authorization Failure"];

const CRITERIA = [
  ["C1 Threat Likelihood", ["C1.1 Historical Attack Frequency", "C1.2 Threat Intelligence Indicators", "C1.3 Attack Occurrence Probability"]],
  ["C2 Exploitability", ["C2.1 Attack Complexity (reversed)", "C2.2 Privilege Requirements (reversed)", "C2.3 Authentication and Authorization Weakness"]],
  ["C3 Security Impact", ["Single criterion"]],
  ["C4 Exposure and Attack Surface", ["C4.1 API and Service Exposure", "C4.2 Edge Device Connectivity Exposure", "C4.3 Container and Microservice Exposure", "C4.4 External Interface Accessibility"]],
  ["C5 Detection and Recovery Difficulty", ["C5.1 Threat Detection Difficulty", "C5.2 Monitoring and Visibility Limitations", "C5.3 Incident Response Complexity", "C5.4 System Recovery Complexity"]],
];

const LEVELS = [
  ["Level 0: Goal", "Rank security threats in a Zero-Trust cloud-edge environment"],
  ["Level 1: Alternatives", "15 threats, T01 to T15"],
  ["Level 2: Criteria", "5 main criteria and their sub-criteria (15 rated items)"],
  ["Level 3: Inference", "Attribute weights, BRB inference, evidential reasoning"],
  ["Level 4: Output", "Belief over VLR, LR, MR, HR, VHR, then utility and rank"],
];

const FLOW = [
  ["Survey", "Respondents answer the questionnaire."],
  ["Aggregate", "Answers become percentage distributions, stored as JSON."],
  ["Prepare", "C2.1 and C2.2 are reversed, because a harder attack means lower risk."],
  ["Weight", "Importance ratings become attribute weights."],
  ["BRB", "Sub-criteria are combined into C1 to C5, then C1 to C5 into overall risk."],
  ["ER", "All 15 sub-criteria are also combined directly."],
  ["Fuse", "BRB and ER outputs are combined with ER (50:50 by default)."],
  ["Rank", "Expected utility gives the score and rank of each threat."],
  ["Save and view", "Input, results and date are saved in MongoDB, then shown in tables and charts."],
];

const EQUATIONS = [
  ["Input belief", "α(i,j) = p(i,j) / Σj p(i,j)", "p(i,j) is the share of respondents choosing grade j for criterion i."],
  ["Attribute weight", "s(i) = Σj α(i,j)·u(j)\nw(i) = s(i) / Σ s\nw_combined = (w_A + w_B) / 2", "α comes from the importance ratings; u = 0, 0.25, 0.5, 0.75, 1. A and B are two importance question sets."],
  ["Rule activation", "δ̄(i) = δ(i) / max δ\nω(k) = θ(k)·Π α(i,k)^δ̄(i) / Σ over all rules", "δ is the attribute weight and θ(k) = 1 is the rule weight."],
  ["Rule consequent", "u(k) = Σ w'(i)·u(A(i,k))\nl = floor(4u),  f = 4u − l\nβ(l) = 1 − f,  β(l+1) = f", "w' is the normalised weight and A(i,k) the grade of criterion i in rule k. The result is split between two neighbouring output grades."],
  ["Evidential reasoning", "m(n,i) = w(i)·β(n,i)\nh(i) = 1 − w(i)·Σn β(n,i)\nP(n) = Π [m(n,i) + h(i)]\nQ = Π h(i),  R = Π [1 − w(i)]\nK = 1 / [Σn P(n) − 4Q]\nβ(n) = K[P(n) − Q] / (1 − K·R)\nβ(H) = K[Q − R] / (1 − K·R)", "Weights sum to 1. n runs over the 5 grades and β(H) is unassigned (unknown) belief."],
  ["Fusion", "Combined = ER{ (BRB, α), (ER, 1 − α) }", "α is the BRB share, 0.5 by default."],
  ["Utility and rank", "U = Σn β(n)·u(n) + 0.5·β(H)", "A higher U means higher risk."],
  ["Rank agreement", "ρ = 1 − 6·Σd² / [N(N² − 1)]", "Spearman correlation, where d is the rank difference and N = 15."],
];

const TECH = [
  ["Frontend", "React (JavaScript), React Router, Tailwind CSS, DaisyUI, Axios"],
  ["Calculation engine", "BRB and ER written in JavaScript, running in the browser"],
  ["Backend", "Node.js with Express REST API"],
  ["Database", "MongoDB: input data, results and date of every calculation"],
];

const STACK = [
  ["Frontend", ["React JS", "JavaScript", "CSS", "Tailwind CSS", "Daisy UI"]],
  ["Backend", ["Node JS", "Express JS"]],
  ["Database", ["MongoDB"]],
];

const NAV = [
  ["overview", "Overview"],
  ["collection", "Data collection"],
  ["data", "Data"],
  ["tree", "Level tree"],
  ["method", "Method"],
  ["equations", "Equations"],
  ["stack", "Technology"],
  ["architecture", "Architecture"],
  ["flow", "Project flow"],
  ["limits", "Limitations"],
];

/* ---------- primitives ---------- */
const Section = ({ id, title, kicker, children }) => (
  <section
    id={id}
    className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] p-5 sm:p-7 space-y-4 relative"
  >
    <span className="absolute left-0 top-7 bottom-7 w-1 rounded-r-full bg-gradient-to-b from-teal-500 to-emerald-500" />
    <div className="pl-1">
      {kicker && (
        <p className="text-[10px] uppercase tracking-[0.22em] text-teal-600 font-semibold mb-1">
          {kicker}
        </p>
      )}
      <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-800">{title}</h2>
    </div>
    <div className="space-y-4">{children}</div>
  </section>
);

const Pairs = ({ rows }) => (
  <dl className="divide-y divide-slate-100 text-sm rounded-2xl border border-slate-100 overflow-hidden">
    {rows.map(([a, b], i) => (
      <div
        key={a}
        className={`grid sm:grid-cols-4 gap-1 px-4 py-3 ${i % 2 ? "bg-slate-50/40" : "bg-white"}`}
      >
        <dt className="font-semibold text-teal-700">{a}</dt>
        <dd className="sm:col-span-3 text-slate-600">{b}</dd>
      </div>
    ))}
  </dl>
);

const List = ({ items }) => (
  <ul className="space-y-2 text-sm text-slate-600">
    {items.map((x) => (
      <li key={x} className="flex gap-2.5">
        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
        <span>{x}</span>
      </li>
    ))}
  </ul>
);

const Stat = ({ label, value }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
    <p className="text-2xl font-bold text-teal-700 tabular-nums">{value}</p>
    <p className="text-[11px] uppercase tracking-wider text-slate-400 mt-1">{label}</p>
  </div>
);

/* ---------- visual diagrams ---------- */

/* Architecture diagram: User → React app (BRB+ER) ⇄ Express ⇄ MongoDB */
const ArchitectureDiagram = () => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-6">
    <svg viewBox="0 0 760 220" className="w-full text-slate-700" fill="currentColor">
      <defs>
        <linearGradient id="boxGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0fdfa" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill="#14b8a6" />
        </marker>
      </defs>

      {/* Boxes */}
      {[
        { x: 20, y: 70, w: 130, h: 80, title: "User", sub: "Browser" },
        { x: 220, y: 60, w: 220, h: 100, title: "React App", sub: "BRB + ER engine", highlight: true },
        { x: 500, y: 70, w: 120, h: 80, title: "Express API", sub: "REST endpoints" },
        { x: 660, y: 70, w: 90, h: 80, title: "MongoDB", sub: "Saved data" },
      ].map((b) => (
        <g key={b.title}>
          <rect
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx="14"
            fill={b.highlight ? "#ccfbf1" : "url(#boxGrad)"}
            stroke={b.highlight ? "#0d9488" : "#cbd5e1"}
            strokeWidth={b.highlight ? 2 : 1.2}
          />
          <text
            x={b.x + b.w / 2}
            y={b.y + b.h / 2 - 4}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="#0f172a"
          >
            {b.title}
          </text>
          <text
            x={b.x + b.w / 2}
            y={b.y + b.h / 2 + 14}
            textAnchor="middle"
            fontSize="10.5"
            fill="#64748b"
          >
            {b.sub}
          </text>
        </g>
      ))}

      {/* Arrows */}
      <line x1="150" y1="110" x2="212" y2="110" stroke="#14b8a6" strokeWidth="2" markerEnd="url(#arrow)" />
      <line x1="448" y1="100" x2="492" y2="100" stroke="#14b8a6" strokeWidth="2" markerEnd="url(#arrow)" />
      <line x1="492" y1="120" x2="448" y2="120" stroke="#14b8a6" strokeWidth="2" markerEnd="url(#arrow)" />
      <line x1="628" y1="100" x2="652" y2="100" stroke="#14b8a6" strokeWidth="2" markerEnd="url(#arrow)" />
      <line x1="652" y1="120" x2="628" y2="120" stroke="#14b8a6" strokeWidth="2" markerEnd="url(#arrow)" />
    </svg>
  </div>
);

/* Level tree as vertical cascading cards */
const LevelTree = () => (
  <div className="relative">
    <ol className="relative space-y-3">
      {LEVELS.map(([a, b], i) => (
        <li key={a} className="relative pl-10">
          <div className="absolute left-3 top-0 bottom-0 w-px bg-teal-200" />
          <div className="absolute left-0 top-4 w-6 h-6 rounded-full bg-teal-600 text-white text-[11px] font-bold flex items-center justify-center shadow">
            {i + 1}
          </div>
          <div className="rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50/70 to-white p-4">
            <p className="font-semibold text-sm text-slate-800">{a}</p>
            <p className="text-xs text-slate-600 mt-0.5">{b}</p>
          </div>
        </li>
      ))}
    </ol>
  </div>
);

/* Pipeline stepper for flow */
const FlowStepper = () => (
  <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
    {FLOW.map(([a, b], i) => (
      <li
        key={a}
        className="relative rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-300 hover:shadow-sm transition"
      >
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-[11px] font-bold flex items-center justify-center">
            {i + 1}
          </span>
          <span className="text-sm font-semibold text-slate-800">{a}</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{b}</p>
      </li>
    ))}
  </ol>
);

/* Equation card */
const EquationCard = ({ idx, title, eq, note }) => (
  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-sm transition">
    <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50/70 border-b border-slate-100">
      <span className="w-5 h-5 rounded-md bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center">
        {idx + 1}
      </span>
      <p className="font-semibold text-sm text-slate-800">{title}</p>
    </div>
    <div className="px-4 py-3">
      <pre className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-[11px] leading-relaxed overflow-x-auto text-slate-700 font-mono">
{eq}
      </pre>
      <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">{note}</p>
    </div>
  </div>
);

/* ---------- main page ---------- */
const AboutProject = () => {
  const [active, setActive] = useState("overview");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    NAV.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const jump = (id) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">

        {/* Header */}
        <header className="rounded-3xl p-6 sm:p-9 bg-gradient-to-br from-teal-600 via-teal-600 to-emerald-600 text-white shadow-[0_10px_30px_-12px_rgba(13,148,136,0.55)] relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle at 15% 20%, #ffffff 0, transparent 40%), radial-gradient(circle at 85% 0%, #a7f3d0 0, transparent 45%)",
            }}
          />
          <div className="relative">
            <p className="text-[11px] uppercase tracking-[0.22em] text-teal-100 font-semibold mb-2">
              About the project
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
              Security Threat Ranking in Zero-Trust Cloud-Edge Environments
            </h1>
            <p className="mt-3 text-sm sm:text-base text-teal-50/90 max-w-2xl">
              using Belief Rule Base (BRB) and Evidential Reasoning (ER)
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {["BRB inference", "Evidential reasoning", "MCDM", "MongoDB"].map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-white/15 backdrop-blur-sm border border-white/25 px-3 py-1 text-[11px] font-semibold text-white"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* Sticky section nav */}
        <nav className="sticky top-3 z-20 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-[0_6px_20px_-12px_rgba(15,23,42,0.18)] p-2">
          <div className="flex flex-wrap gap-1">
            {NAV.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => jump(id)}
                className={`rounded-xl px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-all ${
                  active === id
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </nav>

        {/* Overview */}
        <Section id="overview" title="Overview" kicker="What & why">
          <div className="grid sm:grid-cols-3 gap-3">
            <Stat label="Threats" value="15" />
            <Stat label="Criteria" value="5" />
            <Stat label="Sub-criteria" value="15" />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Zero Trust means no user, device or service is trusted by default; every request is verified.
            In a cloud-edge system, APIs, containers, microservices and edge devices create many points of attack.
            This project answers one question: <b className="text-slate-800">which threats should be handled first?</b>
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            It is a multi-criteria decision making (MCDM) problem. Opinions are uncertain, so each answer is
            kept as a belief distribution instead of a single number.
          </p>
        </Section>

        {/* Collection */}
        <Section id="collection" title="Data collection process" kicker="How we gathered data">
          <List
            items={[
              "An online questionnaire was built from the level tree.",
              "It covers consent, background, validation of the threat list, rating of 15 threats on 15 sub-criteria, confidence, a preliminary risk level, comments and criterion importance.",
              "Ratings use five levels: Very Low, Low, Medium, High and Very High.",
              "Answers were aggregated into percentages. About 101 responses is an estimate, and the number differs by question.",
              "Confidence answers are not used in the calculation.",
            ]}
          />
        </Section>

        {/* Data */}
        <Section id="data" title="Data" kicker="What the dataset contains">
          <Pairs
            rows={[
              ["Consent", "85.1% agreed to participate"],
              ["Experience", "68.7% have less than 3 years in cybersecurity; 12.2% have 6 years or more"],
              ["Main roles", "Other 29.7%, Academic Researcher 19.8%, Cloud Security Architect 14.9%"],
              ["Threat list", "All relevant 56.6%, need modification 28.3%, many not relevant 15.2%"],
              ["Threat ratings", "15 threats × 15 sub-criteria, each a five-grade distribution"],
              ["Importance", "Two sets (A and B) of five-grade distributions for the weights"],
              ["Preliminary risk", "Respondents’ direct risk judgment, used only for comparison"],
            ]}
          />
        </Section>

        {/* Level tree */}
        <Section id="tree" title="Level tree" kicker="Hierarchy">
          <LevelTree />
          <h3 className="font-semibold text-sm text-slate-700 pt-2">Criteria</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {CRITERIA.map(([p, subs]) => (
              <div key={p} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-300 transition">
                <p className="text-sm font-semibold mb-2 text-slate-800">{p}</p>
                <List items={subs} />
              </div>
            ))}
          </div>
          <h3 className="font-semibold text-sm text-slate-700 pt-2">Threats</h3>
          <ol className="grid sm:grid-cols-2 gap-2 text-sm">
            {THREATS.map((t, i) => (
              <li
                key={t}
                className="rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2 text-slate-600 flex gap-2"
              >
                <b className="text-teal-700 font-mono">T{String(i + 1).padStart(2, "0")}</b>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </Section>

        {/* Method */}
        <Section id="method" title="Method and algorithm" kicker="How the calculation works">
          <Pairs
            rows={[
              ["BRB", "Belief Rule Base: IF the criteria have certain grades THEN risk has a belief distribution. Rules are built automatically from the weighted mean of the grades."],
              ["Hierarchy", "Rules per group: C1 125, C2 125, C3 5, C4 625, C5 625, and 3125 at the top level."],
              ["ER", "Evidential Reasoning (based on Dempster–Shafer theory) combines weighted beliefs and keeps track of what is unknown."],
              ["Combined", "ER fuses the BRB and ER results. Both use the same data, so this is not independent evidence."],
            ]}
          />
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Pseudo-code</p>
            <pre className="text-[12px] leading-relaxed overflow-x-auto text-slate-700 font-mono">{`FOR each threat
  FOR each group C1..C5: activate rules → combine by ER
  BRB      = rules over C1..C5 → combine by ER
  ER       = combine 15 weighted sub-criteria
  Combined = fuse BRB and ER
  score    = expected utility
SORT threats by score (high to low)`}</pre>
          </div>
        </Section>

        {/* Equations */}
        <Section id="equations" title="Equations" kicker="Mathematical formulation">
          <div className="grid md:grid-cols-2 gap-3">
            {EQUATIONS.map(([t, eq, note], i) => (
              <EquationCard key={t} idx={i} title={t} eq={eq} note={note} />
            ))}
          </div>
        </Section>

        {/* Stack */}
        <Section id="stack" title="Technology stack" kicker="Tools used">
          <div className="grid sm:grid-cols-3 gap-3">
            {STACK.map(([group, items]) => (
              <div key={group} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-300 transition">
                <p className="text-sm font-semibold text-teal-700 mb-2.5">{group}</p>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((x) => (
                    <span
                      key={x}
                      className="rounded-full bg-teal-50 border border-teal-100 px-2.5 py-1 text-[11px] font-medium text-teal-800"
                    >
                      {x}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Architecture */}
        <Section id="architecture" title="System architecture" kicker="How the pieces connect">
          <ArchitectureDiagram />
          <Pairs rows={TECH} />
        </Section>

        {/* Flow */}
        <Section id="flow" title="Full project flow" kicker="End-to-end pipeline">
          <FlowStepper />
          <Pairs
            rows={[
              ["Input Data page", "Edit the data, set date and time, confirm, calculate and save"],
              ["Calculated Data page", "List of saved calculations with details and delete"],
              ["Details page", "Tables and charts of one calculation"],
            ]}
          />
          <Link
            to="/InputData"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 shadow-sm transition"
          >
            Start with input data
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
        </Section>

        {/* Limitations */}
        <Section id="limits" title="Limitations" kicker="Caveats">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                !
              </span>
              <List
                items={[
                  "Most respondents are early in their cybersecurity careers.",
                  "Only aggregated percentages are available, not individual answers.",
                  "Rating distributions are flat, so threat scores are very close and small rank differences mean little.",
                  "BRB rules are generated by formula, not written or verified by experts.",
                  "On the original data the model ranking does not agree with the preliminary risk judgment (Spearman ρ about −0.15), so it is not yet validated.",
                ]}
              />
            </div>
          </div>
        </Section>

        {/* Footer */}
        <footer className="text-center text-xs text-slate-400 pt-4 pb-2">
          Zero-Trust Cloud-Edge Threat Ranking · BRB + ER · {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
};

export default AboutProject;