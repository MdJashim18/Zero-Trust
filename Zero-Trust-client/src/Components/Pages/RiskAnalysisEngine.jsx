/**
 * ============================================================
 *  AI-Generated Misinformation Risk Analysis Engine
 *  DS/ER + BRB Combined Algorithm — RESPONSIVE VERSION
 * ============================================================
 */

import { useState, useEffect } from "react";
import {
  BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import {
  ShieldAlert, Brain, Layers, BarChart2, BookOpen,
  ChevronDown, ChevronUp, AlertTriangle, TrendingUp, Zap,
  CheckCircle, XCircle, Info, Menu, X,
} from "lucide-react";
import { MdOutlineInput } from "react-icons/md";
import { Link } from "react-router";

// ─────────────────────────────────────────────────────────────
//  RESPONSIVE HOOK
// ─────────────────────────────────────────────────────────────
function useWindowWidth() {
  const [width, setWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1200
  );
  useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return width;
}

// ─────────────────────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────────────────────
const CATS = ["VHR", "HR", "MR", "LR", "VLR"];
const CAT_LABELS = { VHR: "Very High Risk", HR: "High Risk", MR: "Medium Risk", LR: "Low Risk", VLR: "Very Low Risk" };
const COLORS = { VHR: "#E63946", HR: "#F4A261", MR: "#2A9D8F", LR: "#457B9D", VLR: "#8338EC", Theta: "#ADB5BD" };
const ALT_COLORS = ["#E63946", "#2A9D8F", "#F4A261", "#457B9D"];
const RISK_WEIGHT = { VHR: 4, HR: 3, MR: 2, LR: 1, VLR: 0 };
const BADGE_STYLE = {
  VHR: { bg: "#FEE2E2", text: "#991B1B", border: "#FECACA" },
  HR:  { bg: "#FEF3C7", text: "#92400E", border: "#FDE68A" },
  MR:  { bg: "#D1FAE5", text: "#065F46", border: "#A7F3D0" },
  LR:  { bg: "#DBEAFE", text: "#1E40AF", border: "#BFDBFE" },
  VLR: { bg: "#EDE9FE", text: "#4C1D95", border: "#DDD6FE" },
};

// ─────────────────────────────────────────────────────────────
//  ALGORITHMS
// ─────────────────────────────────────────────────────────────
function dsAggregate(evidences) {
  let m = { ...evidences[0] };
  const sumFirst = CATS.reduce((s, c) => s + (m[c] || 0), 0);
  m.Theta = Math.max(0, 1 - sumFirst);
  for (let e = 1; e < evidences.length; e++) {
    const m2 = { ...evidences[e] };
    m2.Theta = Math.max(0, 1 - CATS.reduce((s, c) => s + (m2[c] || 0), 0));
    let K = 0;
    for (const ci of CATS) for (const cj of CATS) if (ci !== cj) K += (m[ci] || 0) * (m2[cj] || 0);
    const omK = Math.max(1e-9, 1 - K);
    const nM = {};
    for (const cat of CATS) nM[cat] = ((m[cat]||0)*(m2[cat]||0) + (m[cat]||0)*m2.Theta + m.Theta*(m2[cat]||0));
    nM.Theta = m.Theta * m2.Theta;
    const total = CATS.reduce((s, c) => s + nM[c], 0) + nM.Theta;
    for (const k of [...CATS, "Theta"]) nM[k] = (nM[k] / omK) / (total / omK);
    const rs = CATS.reduce((s, c) => s + nM[c], 0) + nM.Theta;
    for (const k of [...CATS, "Theta"]) nM[k] = nM[k] / rs;
    m = nM;
  }
  return m;
}

function brbAggregate(evidences, weights = null) {
  const n = evidences.length;
  const alphas = weights
    ? weights.map(w => w / weights.reduce((a, b) => a + b, 0))
    : evidences.map(() => 1 / n);
  const wB = evidences.map((ev, idx) => {
    const sum = CATS.reduce((s, c) => s + (ev[c] || 0), 0);
    const a = alphas[idx];
    const wb = {};
    for (const c of CATS) wb[c] = a * (ev[c] || 0);
    wb.Theta = a * Math.max(0, 1 - sum);
    return wb;
  });
  let res = wB[0];
  for (let i = 1; i < wB.length; i++) {
    const w1 = res, w2 = wB[i];
    const ig = w1.Theta * w2.Theta;
    const sc = {};
    for (const cat of CATS) sc[cat] = (w1[cat] + w1.Theta) * (w2[cat] + w2.Theta) - ig;
    const mu = CATS.reduce((s, c) => s + sc[c], 0) + ig;
    const nM = {};
    for (const cat of CATS) nM[cat] = sc[cat] / mu;
    nM.Theta = ig / mu;
    res = nM;
  }
  return res;
}

function topCat(m) { return CATS.reduce((b, c) => (m[c] > m[b] ? c : b), CATS[0]); }
function compositeScore(ds, brb) { return CATS.reduce((s, c) => s + RISK_WEIGHT[c] * ((ds[c] + brb[c]) / 2), 0); }
function pct(v) { return (v * 100).toFixed(2) + "%"; }
function pctNum(v) { return parseFloat((v * 100).toFixed(2)); }

function computeAll(data) {
  const alts = data.metadata.alternatives;
  const results = {};
  for (const alt of alts) {
    const critResults = {};
    for (const crit of data.metadata.criteria) {
      const evs = crit.subCriteria.map(s => s.beliefs[alt]);
      const sW = crit.subCriteria.map(s => s.weight);
      critResults[crit.name] = {
        ds: dsAggregate(evs), brb: brbAggregate(evs, sW),
        subCriteria: crit.subCriteria.map(sub => ({
          name: sub.name,
          ds: dsAggregate([sub.beliefs[alt]]),
          brb: brbAggregate([sub.beliefs[alt]]),
          raw: sub.beliefs[alt],
        })),
      };
    }
    const cW = data.metadata.criteria.map(c => c.weight);
    results[alt] = {
      ds: dsAggregate(data.metadata.criteria.map(c => critResults[c.name].ds)),
      brb: brbAggregate(data.metadata.criteria.map(c => critResults[c.name].brb), cW),
      critResults,
    };
  }
  return results;
}

// ─────────────────────────────────────────────────────────────
//  SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────
function Badge({ cat }) {
  const s = BADGE_STYLE[cat] || BADGE_STYLE.MR;
  return (
    <span style={{ background: s.bg, color: s.text, border: `1px solid ${s.border}`, padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, letterSpacing: 0.3, whiteSpace: "nowrap" }}>
      {cat}
    </span>
  );
}

function BeliefBar({ label, value, color, rank }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: "1px solid #f1f5f9" }}>
      <span style={{ fontSize: 11, color: "#94a3b8", width: 14, flexShrink: 0 }}>{rank}</span>
      <span style={{ fontSize: 12, color: "#475569", width: 36, flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, background: "#f1f5f9", borderRadius: 4, height: 8, overflow: "hidden", minWidth: 0 }}>
        <div style={{ width: `${(value * 100).toFixed(1)}%`, height: 8, background: color, borderRadius: 4, transition: "width 0.7s cubic-bezier(.4,0,.2,1)" }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", minWidth: 48, textAlign: "right", flexShrink: 0 }}>{pct(value)}</span>
    </div>
  );
}

function AlgorithmResultPanel({ title, result, icon: Icon, color }) {
  const seq = CATS.map(c => ({ cat: c, val: result[c] })).sort((a, b) => b.val - a.val);
  return (
    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <Icon size={16} color={color} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "#1e293b" }}>{title}</span>
        <Badge cat={seq[0].cat} />
      </div>
      {seq.map((item, i) => (
        <BeliefBar key={item.cat} rank={i + 1} label={item.cat} value={item.val} color={COLORS[item.cat]} />
      ))}
      <div style={{ marginTop: 10, fontSize: 11, color: "#94a3b8" }}>Ignorance Θ = {pct(result.Theta || 0)}</div>
    </div>
  );
}

function CriterionAccordion({ critName, critData, isMobile }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, marginBottom: 8, overflow: "hidden" }}>
      <div onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", cursor: "pointer", background: open ? "#f8fafc" : "#fff", userSelect: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: "#1e293b" }}>{critName}</span>
          <Badge cat={topCat(critData.ds)} />
        </div>
        {open ? <ChevronUp size={14} color="#94a3b8" /> : <ChevronDown size={14} color="#94a3b8" />}
      </div>
      {open && (
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12, marginBottom: 14 }}>
            <AlgorithmResultPanel title="DS/ER" result={critData.ds} icon={Layers} color="#E63946" />
            <AlgorithmResultPanel title="BRB" result={critData.brb} icon={Brain} color="#457B9D" />
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6 }}>Sub-criteria Breakdown</div>
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, minWidth: 480 }}>
              <thead>
                <tr style={{ background: "#f8fafc" }}>
                  <th style={TH}>Sub-criterion</th>
                  {CATS.map(c => <th key={c} style={{ ...TH, color: COLORS[c] }}>{c}</th>)}
                  <th style={TH}>DS</th><th style={TH}>BRB</th>
                </tr>
              </thead>
              <tbody>
                {critData.subCriteria.map((sub, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ ...TD, fontSize: 11 }}>{sub.name}</td>
                    {CATS.map(c => (
                      <td key={c} style={{ ...TD, fontSize: 11, fontWeight: sub.raw[c] > 0.3 ? 600 : 400, color: sub.raw[c] > 0.3 ? COLORS[c] : "#475569" }}>{pct(sub.raw[c])}</td>
                    ))}
                    <td style={TD}><Badge cat={topCat(sub.ds)} /></td>
                    <td style={TD}><Badge cat={topCat(sub.brb)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const TH = { padding: "7px 10px", textAlign: "left", fontWeight: 600, color: "#64748b", borderBottom: "1px solid #e2e8f0", fontSize: 11, whiteSpace: "nowrap" };
const TD = { padding: "6px 10px", color: "#1e293b" };

// ─────────────────────────────────────────────────────────────
//  CHART COMPONENTS
// ─────────────────────────────────────────────────────────────
function StackedBeliefsChart({ results, algo }) {
  const alts = Object.keys(results);
  const data = alts.map(alt => ({ name: alt, ...Object.fromEntries(CATS.map(c => [c, pctNum(results[alt][algo][c])])) }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 10, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis tickFormatter={v => v + "%"} tick={{ fontSize: 10, fill: "#94a3b8" }} width={38} />
        <Tooltip formatter={(v, n) => [v.toFixed(2) + "%", CAT_LABELS[n] || n]} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {CATS.map(c => <Bar key={c} dataKey={c} stackId="a" fill={COLORS[c]} name={c} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

function RadarComparisonChart({ results, criteriaNames }) {
  const alts = Object.keys(results);
  const shortName = n => ({ "Technical Feasibility of Creation": "Tech. Feasibility", "Detection Difficulty": "Detection Diff.", "Dissemination & Spread Potential": "Dissemination", "Severity of Potential Impact": "Severity", "Victim Susceptibility": "Victim Susc." }[n] || n);
  const data = criteriaNames.map(crit => {
    const row = { criterion: shortName(crit) };
    alts.forEach(alt => {
      const ds = results[alt].critResults[crit]?.ds;
      const brb = results[alt].critResults[crit]?.brb;
      if (ds && brb) row[alt] = parseFloat((CATS.reduce((s, c) => s + RISK_WEIGHT[c] * ((ds[c] + brb[c]) / 2), 0)).toFixed(3));
    });
    return row;
  });
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="#e2e8f0" />
        <PolarAngleAxis dataKey="criterion" tick={{ fontSize: 10, fill: "#64748b" }} />
        <PolarRadiusAxis angle={90} domain={[0, 3.5]} tick={{ fontSize: 9, fill: "#94a3b8" }} tickCount={4} />
        {alts.map((alt, i) => <Radar key={alt} name={alt} dataKey={alt} stroke={ALT_COLORS[i]} fill={ALT_COLORS[i]} fillOpacity={0.15} strokeWidth={2} dot={{ r: 3 }} />)}
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Tooltip formatter={v => v.toFixed(3)} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

function CompositeBarChart({ results }) {
  const data = Object.keys(results).map(alt => ({
    name: alt,
    DS_Score: parseFloat(CATS.reduce((s, c) => s + RISK_WEIGHT[c] * results[alt].ds[c], 0).toFixed(3)),
    BRB_Score: parseFloat(CATS.reduce((s, c) => s + RISK_WEIGHT[c] * results[alt].brb[c], 0).toFixed(3)),
    Combined: parseFloat(compositeScore(results[alt].ds, results[alt].brb).toFixed(3)),
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 10, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis domain={[0, 4]} tick={{ fontSize: 10, fill: "#94a3b8" }} width={28} />
        <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="DS_Score" name="DS/ER Score" fill="#E63946" radius={[3,3,0,0]} />
        <Bar dataKey="BRB_Score" name="BRB Score" fill="#457B9D" radius={[3,3,0,0]} />
        <Bar dataKey="Combined" name="Combined Score" fill="#2A9D8F" radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function VHRDominanceChart({ results }) {
  const data = Object.keys(results).map(alt => ({
    name: alt,
    "DS/ER VHR": pctNum(results[alt].ds.VHR),
    "BRB VHR": pctNum(results[alt].brb.VHR),
    "Avg VHR": parseFloat(((results[alt].ds.VHR + results[alt].brb.VHR) / 2 * 100).toFixed(2)),
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 10, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis tickFormatter={v => v + "%"} tick={{ fontSize: 10, fill: "#94a3b8" }} width={38} />
        <Tooltip formatter={v => v.toFixed(2) + "%"} /><Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="DS/ER VHR" fill="#E63946" radius={[3,3,0,0]} />
        <Bar dataKey="BRB VHR" fill="#F4A261" radius={[3,3,0,0]} />
        <Bar dataKey="Avg VHR" fill="#8338EC" radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─────────────────────────────────────────────────────────────
//  TABS
// ─────────────────────────────────────────────────────────────
const TABS = [
  { id: "overview", label: "Overview", icon: BarChart2 },
  { id: "ds", label: "DS/ER", icon: Layers },
  { id: "brb", label: "BRB Model", icon: Brain },
  { id: "combined", label: "Combined", icon: Zap },
  { id: "methodology", label: "Methodology", icon: BookOpen },
];

// ─────────────────────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
export default function RiskAnalysisEngine() {
  const [data, setData] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [activeAlt, setActiveAlt] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const width = useWindowWidth();
  const isMobile = width < 640;

  useEffect(() => {
    fetch("/riskData.json")
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(json => { setData(json); setResults(computeAll(json)); setLoading(false); })
      .catch(err => { setError(err.message); setLoading(false); });
  }, []);

  const handleTabChange = (id) => { setActiveTab(id); setMenuOpen(false); };

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, gap: 12, color: "#64748b" }}>
      <div style={{ width: 20, height: 20, border: "2px solid #e2e8f0", borderTop: "2px solid #E63946", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      Loading risk data…
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, padding: "1rem", color: "#991B1B", margin: "1rem" }}>
      <XCircle size={18} />
      <div>
        <div style={{ fontWeight: 600 }}>Failed to load riskData.json</div>
        <div style={{ fontSize: 12, marginTop: 2 }}>{error}</div>
      </div>
    </div>
  );

  const alts = data.metadata.alternatives;
  const criteriaNames = data.metadata.criteria.map(c => c.name);
  const alt = alts[activeAlt];
  const altResult = results[alt];
  const ranked = alts.map(a => ({ name: a, ds: results[a].ds, brb: results[a].brb, score: compositeScore(results[a].ds, results[a].brb) })).sort((a, b) => b.score - a.score);

  const pad = isMobile ? "1rem" : "1.25rem 2rem 1rem";
  const contentPad = isMobile ? "1rem" : "1.5rem 2rem";
  const card = (extra = {}) => ({ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: isMobile ? "1rem" : "1.25rem", ...extra });

  return (
    <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", background: "#f8fafc", minHeight: "100vh", paddingBottom: "3rem" }}>

      {/* ── HEADER ── */}
      <div style={{ background: "#fff", borderBottom: "1px solid #e2e8f0", padding: pad, position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <div style={{ background: "#FEE2E2", borderRadius: 10, padding: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <ShieldAlert size={isMobile ? 18 : 22} color="#E63946" />
            </div>
            <div>
              <h1 style={{ fontSize: isMobile ? 14 : 18, fontWeight: 700, color: "#0f172a", margin: 0, lineHeight: 1.3 }}>
                AI-Generated Misinformation Risk Analysis
              </h1>
              {!isMobile && (
                <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0" }}>
                  DS/ER + BRB Combined Engine · {alts.length} Alternatives · 5 Criteria · 20 Sub-criteria
                </p>
              )}
            </div>
          </div>
          {/* Hamburger */}
          {isMobile && (
            <button onClick={() => setMenuOpen(o => !o)} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 8px", cursor: "pointer", display: "flex", alignItems: "center", flexShrink: 0 }}>
              {menuOpen ? <X size={18} color="#64748b" /> : <Menu size={18} color="#64748b" />}
            </button>
          )}
        </div>

        {/* Mobile dropdown */}
        {isMobile && menuOpen && (
          <div style={{ marginTop: 10, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
            {TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button key={tab.id} onClick={() => handleTabChange(tab.id)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 16px", fontSize: 14, fontWeight: isActive ? 600 : 400, color: isActive ? "#E63946" : "#64748b", background: isActive ? "#FFF1F2" : "transparent", border: "none", borderBottom: "1px solid #e2e8f0", cursor: "pointer" }}>
                  <Icon size={16} />{tab.label}
                </button>
              );
            })}
            <Link to="/InputData" onClick={() => setMenuOpen(false)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", fontSize: 14, color: "#64748b", textDecoration: "none" }}>
              <MdOutlineInput size={16} /> Input Data
            </Link>
          </div>
        )}

        {/* Desktop tab bar */}
        {!isMobile && (
          <div style={{ display: "flex", gap: 2, marginTop: 14, overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            {TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", fontSize: 13, fontWeight: isActive ? 600 : 400, color: isActive ? "#E63946" : "#64748b", background: isActive ? "#FFF1F2" : "transparent", border: "none", borderRadius: 8, cursor: "pointer", transition: "all 0.15s", whiteSpace: "nowrap", flexShrink: 0 }}>
                  <Icon size={14} />{tab.label}
                </button>
              );
            })}
            <Link to="/InputData" style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 12px", fontSize: 13, color: "#64748b", textDecoration: "none", borderRadius: 8, whiteSpace: "nowrap", flexShrink: 0 }}>
              <MdOutlineInput size={14} /> Input Data
            </Link>
          </div>
        )}
      </div>

      {/* ── CONTENT ── */}
      <div style={{ padding: contentPad, maxWidth: 1200, margin: "0 auto" }}>

        {/* ══ OVERVIEW ══ */}
        {activeTab === "overview" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4,1fr)", gap: isMobile ? 8 : 12, marginBottom: 20 }}>
              {[
                { label: "Alternatives", value: alts.length, sub: "Deepfake, Fake News..." },
                { label: "Main Criteria", value: 5, sub: "Hierarchical structure" },
                { label: "Sub-criteria", value: 20, sub: "4 per main criterion" },
                { label: "Risk Grades", value: CATS.length, sub: "VHR · HR · MR · LR · VLR" },
              ].map(kpi => (
                <div key={kpi.label} style={card()}>
                  <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>{kpi.label}</div>
                  <div style={{ fontSize: isMobile ? 22 : 26, fontWeight: 700, color: "#0f172a" }}>{kpi.value}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>{kpi.sub}</div>
                </div>
              ))}
            </div>

            <div style={{ ...card(), marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <TrendingUp size={16} color="#E63946" />
                <span style={{ fontSize: isMobile ? 13 : 14, fontWeight: 600, color: "#0f172a" }}>Final Risk Ranking (DS/ER + BRB Combined)</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {ranked.map((item, i) => {
                  const medals = ["🥇","🥈","🥉","4️⃣"];
                  const tc = topCat(item.ds);
                  const avgVHR = ((item.ds.VHR + item.brb.VHR) / 2 * 100).toFixed(2);
                  return (
                    <div key={item.name} style={{ display: "flex", alignItems: "center", gap: isMobile ? 8 : 12, background: i === 0 ? "#FFF1F2" : "#f8fafc", border: `1px solid ${i === 0 ? "#FECACA" : "#e2e8f0"}`, borderRadius: 10, padding: isMobile ? "8px 10px" : "10px 14px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: isMobile ? 16 : 20 }}>{medals[i]}</span>
                      <span style={{ fontSize: isMobile ? 13 : 14, fontWeight: 600, color: "#0f172a", flex: 1, minWidth: 70 }}>{item.name}</span>
                      <Badge cat={tc} />
                      <div style={{ fontSize: 12, color: "#64748b", width: isMobile ? "100%" : "auto", marginLeft: isMobile ? 0 : 8 }}>
                        VHR: <b style={{ color: "#E63946" }}>{avgVHR}%</b> · Score: <b>{item.score.toFixed(4)}</b>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ ...card(), marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>Composite Risk Score — DS/ER vs BRB vs Combined</div>
              <CompositeBarChart results={results} />
            </div>

            <div style={card()}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>Multi-criteria Risk Profile — Radar Chart</div>
              <RadarComparisonChart results={results} criteriaNames={criteriaNames} />
            </div>
          </div>
        )}

        {/* ══ DS/ER ══ */}
        {activeTab === "ds" && (
          <div>
            <div style={{ background: "#FFF1F2", border: "1px solid #FECACA", borderRadius: 10, padding: "10px 14px", marginBottom: 16, display: "flex", gap: 8, alignItems: "flex-start" }}>
              <Info size={14} color="#E63946" style={{ marginTop: 1, flexShrink: 0 }} />
              <div style={{ fontSize: 12, color: "#7f1d1d" }}><b>DS/ER:</b> Evidence from all 20 sub-criteria is recursively combined using Dempster's rule. Conflict coefficient K is computed at each step. Final normalized belief degrees determine risk classification.</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 4 }}>
              {alts.map((a, i) => (
                <button key={a} onClick={() => setActiveAlt(i)} style={{ padding: "6px 14px", fontSize: 12, fontWeight: 500, border: `1px solid ${activeAlt === i ? "#E63946" : "#e2e8f0"}`, borderRadius: 20, cursor: "pointer", flexShrink: 0, background: activeAlt === i ? "#E63946" : "#fff", color: activeAlt === i ? "#fff" : "#64748b" }}>{a}</button>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <AlgorithmResultPanel title={`DS/ER — ${alt} (Overall)`} result={altResult.ds} icon={Layers} color="#E63946" />
              <div style={card()}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>DS/ER Belief Distribution (%)</div>
                <StackedBeliefsChart results={results} algo="ds" />
              </div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 10 }}>Per-Criterion DS/ER Results — {alt}</div>
            {criteriaNames.map(cn => <CriterionAccordion key={cn} critName={cn} critData={altResult.critResults[cn]} isMobile={isMobile} />)}
            <div style={{ ...card(), marginTop: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>VHR Dominance — DS/ER across All Alternatives</div>
              <VHRDominanceChart results={results} />
            </div>
          </div>
        )}

        {/* ══ BRB ══ */}
        {activeTab === "brb" && (
          <div>
            <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 10, padding: "10px 14px", marginBottom: 16, display: "flex", gap: 8, alignItems: "flex-start" }}>
              <Info size={14} color="#1E40AF" style={{ marginTop: 1, flexShrink: 0 }} />
              <div style={{ fontSize: 12, color: "#1e3a8a" }}><b>BRB Model:</b> Expert-assigned rule weights (α) determine contribution of each criterion. Ignorance θ = 1 − Σβᵢ. Normalization factor μ ensures valid probability distribution.</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", WebkitOverflowScrolling: "touch", paddingBottom: 4 }}>
              {alts.map((a, i) => (
                <button key={a} onClick={() => setActiveAlt(i)} style={{ padding: "6px 14px", fontSize: 12, fontWeight: 500, border: `1px solid ${activeAlt === i ? "#457B9D" : "#e2e8f0"}`, borderRadius: 20, cursor: "pointer", flexShrink: 0, background: activeAlt === i ? "#457B9D" : "#fff", color: activeAlt === i ? "#fff" : "#64748b" }}>{a}</button>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <AlgorithmResultPanel title={`BRB Model — ${alt} (Overall)`} result={altResult.brb} icon={Brain} color="#457B9D" />
              <div style={card()}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>BRB Belief Distribution (%)</div>
                <StackedBeliefsChart results={results} algo="brb" />
              </div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 10 }}>Per-Criterion BRB Results — {alt}</div>
            {criteriaNames.map(cn => <CriterionAccordion key={cn} critName={cn} critData={altResult.critResults[cn]} isMobile={isMobile} />)}
          </div>
        )}

        {/* ══ COMBINED ══ */}
        {activeTab === "combined" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2,1fr)", gap: 12, marginBottom: 20 }}>
              {alts.map(a => {
                const dsDec = topCat(results[a].ds), brbDec = topCat(results[a].brb);
                const score = compositeScore(results[a].ds, results[a].brb);
                const agree = dsDec === brbDec;
                return (
                  <div key={a} style={card()}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#0f172a", marginBottom: 10 }}>{a}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {[["DS/ER Decision", <Badge cat={dsDec} />], ["BRB Decision", <Badge cat={brbDec} />]].map(([label, el]) => (
                        <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 12, color: "#64748b" }}>{label}</span>{el}
                        </div>
                      ))}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 12, color: "#64748b" }}>Agreement</span>
                        <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}>
                          {agree ? <><CheckCircle size={13} color="#16a34a" /><span style={{ color: "#16a34a" }}>Yes</span></> : <><AlertTriangle size={13} color="#d97706" /><span style={{ color: "#d97706" }}>Divergent</span></>}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 6, borderTop: "1px solid #f1f5f9" }}>
                        <span style={{ fontSize: 12, color: "#64748b" }}>Combined Score</span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: COLORS.VHR }}>{score.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ ...card(), marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>Final Risk Ranking Table</div>
              <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: isMobile ? 11 : 12, minWidth: 580 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc" }}>
                      {["Rank","Alternative","DS/ER VHR","BRB VHR","Avg VHR","DS/ER Score","BRB Score","Combined","DS Dec.","BRB Dec."].map(h => <th key={h} style={TH}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((item, i) => {
                      const dsScore = CATS.reduce((s, c) => s + RISK_WEIGHT[c] * item.ds[c], 0);
                      const brbScore = CATS.reduce((s, c) => s + RISK_WEIGHT[c] * item.brb[c], 0);
                      const avgVHR = (item.ds.VHR + item.brb.VHR) / 2;
                      return (
                        <tr key={item.name} style={{ background: i === 0 ? "#FFF1F2" : "transparent", borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ ...TD, fontWeight: 700 }}>{i+1}</td>
                          <td style={{ ...TD, fontWeight: 600, whiteSpace: "nowrap" }}>{item.name}</td>
                          <td style={{ ...TD, color: COLORS.VHR }}>{pct(item.ds.VHR)}</td>
                          <td style={{ ...TD, color: COLORS.VHR }}>{pct(item.brb.VHR)}</td>
                          <td style={{ ...TD, fontWeight: 700, color: COLORS.VHR }}>{pct(avgVHR)}</td>
                          <td style={TD}>{dsScore.toFixed(4)}</td>
                          <td style={TD}>{brbScore.toFixed(4)}</td>
                          <td style={{ ...TD, fontWeight: 700 }}>{item.score.toFixed(4)}</td>
                          <td style={TD}><Badge cat={topCat(item.ds)} /></td>
                          <td style={TD}><Badge cat={topCat(item.brb)} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
              <div style={card()}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>Radar — Multi-criteria Risk Profile</div>
                <RadarComparisonChart results={results} criteriaNames={criteriaNames} />
              </div>
              <div style={card()}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>VHR Dominance Score</div>
                <VHRDominanceChart results={results} />
              </div>
            </div>
          </div>
        )}

        {/* ══ METHODOLOGY ══ */}
        {activeTab === "methodology" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16, marginBottom: 20 }}>
              {[
                { title: "DS/ER Algorithm", Icon: Layers, color: "#E63946", bg: "#FFF1F2", border: "#FECACA", steps: [["Step 1","Collect belief degrees across 5 risk grades. Ignorance Θ = 1 − Σβᵢ."],["Step 2","Compute conflict K = Σ m₁(A)·m₂(B) for all A≠B pairs."],["Step 3","Unnormalized mass: m(A) = m₁(A)·m₂(A) + m₁(A)·m₂(Θ) + m₁(Θ)·m₂(A)"],["Step 4","Normalize: m(A) = m(A) / (1−K)."],["Step 5","Recurse across all 20 sub-criteria iteratively."]] },
                { title: "BRB Model", Icon: Brain, color: "#457B9D", bg: "#EFF6FF", border: "#BFDBFE", steps: [["Step 1","Normalize rule weights: αₖ = wₖ / Σwₖ."],["Step 2","Weighted belief: w·β(A)ₖ = αₖ × β(A)ₖ, ignorance w·Θₖ = αₖ × Θₖ"],["Step 3","BRB score: S(A) = Π(w·β(A)ₖ + w·Θₖ) − Π(w·Θₖ)"],["Step 4","Normalization factor μ = ΣS(A) + Π(w·Θₖ)"],["Step 5","Final belief β(A) = S(A)/μ. Ignorance = Π(w·Θₖ)/μ."]] },
              ].map(({ title, Icon, color, bg, border, steps }) => (
                <div key={title} style={card()}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <Icon size={16} color={color} />
                    <span style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>{title}</span>
                  </div>
                  {steps.map(([t, d]) => (
                    <div key={t} style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                      <div style={{ minWidth: 48, height: 22, background: bg, border: `1px solid ${border}`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color, flexShrink: 0 }}>{t}</div>
                      <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.6 }}>{d}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div style={{ ...card(), marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 14 }}>Hierarchical Decision Structure</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  { level: "Level 1 (Goal)", items: ["Ranking AI-Generated Misinformation Risk (Highest → Lowest)"] },
                  { level: "Level 2 (Criteria)", items: criteriaNames },
                  { level: "Level 3 (Sub-criteria)", items: ["4 sub-criteria per criterion × 5 = 20 total"] },
                  { level: "Alternatives", items: alts },
                ].map(row => (
                  <div key={row.level} style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
                    <div style={{ minWidth: isMobile ? 90 : 130, fontSize: 11, fontWeight: 600, color: "#64748b", paddingTop: 3, flexShrink: 0 }}>{row.level}</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {row.items.map(item => (
                        <span key={item} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, padding: "3px 10px", fontSize: 11, color: "#1e293b" }}>{item}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={card()}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>Risk Grade Definitions & Utility Values</div>
              <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 380 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc" }}>
                      {["Grade","Full Name","Utility","Interpretation"].map(h => <th key={h} style={TH}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {[["VHR","Very High Risk",4,"Requires immediate intervention"],["HR","High Risk",3,"Demands close monitoring"],["MR","Medium Risk",2,"Standard precautions apply"],["LR","Low Risk",1,"Awareness sufficient"],["VLR","Very Low Risk",0,"Routine operations continue"]].map(([g,n,u,interp]) => (
                      <tr key={g} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={TD}><Badge cat={g} /></td>
                        <td style={{ ...TD, whiteSpace: "nowrap" }}>{n}</td>
                        <td style={{ ...TD, fontWeight: 700, color: COLORS[g] }}>{u}</td>
                        <td style={TD}>{interp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}