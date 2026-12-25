import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import UseAxiosSecure from "../../../Hooks/UseAxiosSecure";

const G = ["VLR", "LR", "MR", "HR", "VHR"];
const U = [0, 0.25, 0.5, 0.75, 1];
const GC = ["#2e8b57", "#8ab84a", "#e3b341", "#e8772e", "#c43d3d"];
const MC = { BRB: "#2563eb", ER: "#d97706", Combined: "#7c3aed", Expert: "#64748b" };
const METHODS = ["BRB", "ER", "Combined"];
const sum = (a) => a.reduce((s, x) => s + x, 0);
const norm = (a) => a.map((x) => x / (sum(a) || 1));
const SELECT = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/40";

/* Analytical ER (Yang & Xu). items: [{b:[5 beliefs], w}] */
function er(items) {
  const W = sum(items.map((i) => i.w));
  const p = [1, 1, 1, 1, 1];
  let pH = 1, pBar = 1;
  for (const { b, w: raw } of items) {
    const w = raw / W;
    const rest = 1 - w * sum(b);
    b.forEach((x, n) => (p[n] *= w * x + rest));
    pH *= rest;
    pBar *= 1 - w;
  }
  const k = 1 / (sum(p) - 4 * pH);
  const d = 1 - k * pBar;
  return { b: p.map((x) => (k * (x - pH)) / d), H: Math.max(0, (k * (pH - pBar)) / d) };
}
const utility = ({ b, H }) => sum(b.map((x, n) => x * U[n])) + H * 0.5;

/* Conjunctive BRB */
function brb(inputs, weights) {
  const max = Math.max(...weights), wn = norm(weights);
  const active = [];
  const walk = (i, match, u) => {
    if (i === inputs.length) {
      const x = Math.min(u * 4, 4), lo = Math.floor(x), f = x - lo;
      const beta = [0, 0, 0, 0, 0];
      beta[lo] += 1 - f;
      if (f > 0) beta[lo + 1] += f;
      active.push({ b: beta, w: match });
      return;
    }
    inputs[i].forEach((a, j) => {
      if (a > 0) walk(i + 1, match * a ** (weights[i] / max), u + wn[i] * U[j]);
    });
  };
  walk(0, 1, 0);
  return er(active);
}

export function analyze(data, weightSet, alpha) {
  const W = data.Level_3_Attribute_Weights.normalized_weights[weightSet];
  const crit = Object.keys(data.Level_2_Criteria);
  const parents = [...new Set(crit.map((c) => data.Level_2_Criteria[c].parent))];
  const rows = Object.entries(data.Level_2_Threat_Ratings).map(([key, r]) => {
    const id = key.slice(0, 3);
    const groups = parents.map((p) => {
      const cs = crit.filter((c) => data.Level_2_Criteria[c].parent === p);
      const out = brb(cs.map((c) => norm(r[c].model_input)), cs.map((c) => W[c]));
      return { p, out, w: sum(cs.map((c) => W[c])) };
    });
    const res = {
      BRB: brb(groups.map((g) => norm(g.out.b)), groups.map((g) => g.w)),
      ER: er(crit.map((c) => ({ b: norm(r[c].model_input), w: W[c] }))),
    };
    res.Combined = er([{ b: res.BRB.b, w: alpha }, { b: res.ER.b, w: 1 - alpha }]);
    const e = data.Level_4_Preliminary_Risk[id];
    res.Expert = { b: norm(G.map((g) => e[g])), H: 0 };
    return {
      id, name: key.slice(4).replace(/_/g, " "), res,
      score: Object.fromEntries(Object.entries(res).map(([m, v]) => [m, utility(v)])),
      groups: groups.map((g) => ({ p: g.p, u: utility(g.out) })),
      rank: {},
    };
  });
  Object.keys(MC).forEach((m) =>
    [...rows].sort((a, b) => b.score[m] - a.score[m]).forEach((t, i) => (t.rank[m] = i + 1))
  );
  return { rows, W, crit, parents };
}

export async function loadRiskData(axiosSecure) {
  if (axiosSecure) {
    try {
      const res = await axiosSecure.get("/risk-assessments/latest");
      if (res.data?.data) return res.data.data;
    } catch (e) {
      console.warn("Database theke data ashe ni, riskData.json use hocche", e);
    }
  }
  const r = await fetch("/riskData.json");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const spearman = (rows, a, b) =>
  1 - (6 * sum(rows.map((t) => (t.rank[a] - t.rank[b]) ** 2))) / (rows.length * (rows.length ** 2 - 1));

/* ---------- design primitives ---------- */
const Card = ({ title, note, children, accent = "teal", className = "" }) => (
  <section className={`relative rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] hover:shadow-[0_1px_2px_rgba(15,23,42,0.05),0_16px_36px_-14px_rgba(15,23,42,0.14)] transition-shadow duration-300 ${className}`}>
    <span className="absolute left-0 top-6 bottom-6 w-1 rounded-r-full" style={{ background: accent }} />
    <div className="p-5 sm:p-6 pl-6 sm:pl-7">
      <div className="flex items-baseline justify-between gap-3 mb-1">
        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-800">{title}</h2>
      </div>
      {note && <p className="text-xs sm:text-sm text-slate-500 max-w-prose mb-4">{note}</p>}
      <div className="overflow-x-auto">{children}</div>
    </div>
  </section>
);

const Legend = ({ items }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-slate-600 mb-4">
    {items.map(([l, c]) => (
      <span key={l} className="inline-flex items-center gap-1.5">
        <i className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: c }} />{l}
      </span>
    ))}
  </div>
);

const Bar = ({ label, value, max = 1, color, text }) => (
  <div className="flex items-center gap-2.5 text-[11px]">
    <span className="w-36 shrink-0 truncate text-slate-600" title={label}>{label}</span>
    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
      <div className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)` }} />
    </div>
    <span className="w-12 text-right tabular-nums font-medium text-slate-700">{text ?? value.toFixed(3)}</span>
  </div>
);

const Stack = ({ label, out }) => (
  <div className="flex items-center gap-2.5 text-[11px]">
    <span className="w-20 shrink-0 font-medium text-slate-600">{label}</span>
    <div className="flex flex-1 h-5 rounded-md overflow-hidden ring-1 ring-slate-200">
      {out.b.map((x, n) => (
        <div key={n} title={`${G[n]} ${(x * 100).toFixed(1)}%`} className="text-center text-white text-[10px] leading-5 overflow-hidden transition-all"
          style={{ width: `${x * 100}%`, background: GC[n] }}>
          {x > 0.08 && `${(x * 100).toFixed(0)}`}
        </div>
      ))}
    </div>
  </div>
);

function Radar({ t }) {
  const pt = (i, v) => {
    const a = (i / t.groups.length) * 2 * Math.PI - Math.PI / 2;
    return [150 + Math.cos(a) * v * 110, 140 + Math.sin(a) * v * 110];
  };
  const poly = (f) => t.groups.map((g, i) => pt(i, f(g)).join(",")).join(" ");
  return (
    <svg viewBox="0 0 300 270" className="w-full max-w-sm mx-auto fill-current text-slate-700">
      {U.slice(1).map((v) => <polygon key={v} points={poly(() => v)} fill="none" stroke="currentColor" strokeDasharray="3 4" opacity=".14" />)}
      {t.groups.map((g, i) => {
        const [x1, y1] = pt(i, 1);
        return <line key={g.p} x1="150" y1="140" x2={x1} y2={y1} stroke="currentColor" opacity=".10" />;
      })}
      <polygon points={poly((g) => g.u)} fill={MC.BRB} fillOpacity=".18" stroke={MC.BRB} strokeWidth="2" strokeLinejoin="round" />
      {t.groups.map((g, i) => {
        const [x, y] = pt(i, 1.17);
        return <text key={g.p} x={x} y={y} fontSize="10.5" fontWeight="600" textAnchor="middle" className="fill-slate-500">{g.p} {g.u.toFixed(2)}</text>;
      })}
    </svg>
  );
}

function RankLines({ rows }) {
  const cols = ["BRB", "ER", "Combined", "Expert"];
  const x = (i) => 60 + i * 150, y = (r) => 25 + r * 24;
  return (
    <svg viewBox="0 0 580 395" className="w-full min-w-[520px] fill-current text-slate-700 text-xs">
      {cols.map((c, i) => <text key={c} x={x(i)} y="15" textAnchor="middle" fontWeight="700" className="fill-slate-500">{c}</text>)}
      {cols.map((c, i) => <line key={c} x1={x(i)} y1="20" x2={x(i)} y2="390" stroke="currentColor" opacity=".07" />)}
      {rows.map((t, k) => {
        const color = `hsl(${k * 24},65%,50%)`;
        return (
          <g key={t.id}>
            <polyline fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" opacity=".85"
              points={cols.map((c, i) => `${x(i)},${y(t.rank[c])}`).join(" ")} />
            {cols.map((c, i) => (
              <g key={c}>
                <circle cx={x(i)} cy={y(t.rank[c])} r="10" fill={color} />
                <text x={x(i)} y={y(t.rank[c]) + 3} textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700">{t.id}</text>
              </g>
            ))}
          </g>
        );
      })}
      {rows.map((_, i) => <text key={i} x="10" y={y(i + 1) + 4} className="fill-slate-400">{i + 1}</text>)}
    </svg>
  );
}

export function Report({ data }) {
  const [ws, setWs] = useState("Combined_mean_A_B");
  const [alpha, setAlpha] = useState(0.5);
  const [sel, setSel] = useState("T01");
  const [tab, setTab] = useState("Combined");
  const { rows, W, crit } = useMemo(() => analyze(data, ws, alpha), [data, ws, alpha]);
  const sorted = [...rows].sort((a, b) => a.rank[tab] - b.rank[tab]);
  const t = rows.find((r) => r.id === sel);
  const hi = Math.max(...rows.flatMap((r) => METHODS.map((m) => r.score[m])));
  const W3 = data.Level_3_Attribute_Weights.normalized_weights;
  const P = data.Survey_Profile;
  const pct = (obj, color) =>
    Object.entries(obj).map(([k, v]) => <Bar key={k} label={k.replace(/_/g, " ")} value={v} color={color} text={`${(v * 100).toFixed(1)}%`} />);

  return (
    <main className="min-h-screen bg-white text-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <header className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-teal-600 via-teal-600 to-emerald-600 text-white shadow-[0_10px_30px_-12px_rgba(13,148,136,0.5)] relative overflow-hidden">
          <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(circle at 15% 20%, #ffffff 0, transparent 40%), radial-gradient(circle at 85% 0%, #a7f3d0 0, transparent 45%)" }} />
          <div className="relative">
            <p className="text-[11px] uppercase tracking-[0.2em] text-teal-100 font-semibold mb-2">Evidential reasoning · BRB + ER fusion</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Zero-Trust cloud-edge threat ranking</h1>
            <p className="mt-2 text-sm sm:text-base text-teal-50/90 max-w-2xl">{data.Level_0_Overall_Goal}</p>
            <Link to="/InputData" className="inline-block mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-teal-700 shadow hover:bg-teal-50">
              Input data
            </Link>
          </div>
        </header>

        <div className="sticky top-3 z-20 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-[0_6px_20px_-12px_rgba(15,23,42,0.18)]">
          <div className="flex flex-wrap gap-x-6 gap-y-3 items-end p-4">
            <label className="text-xs font-medium text-slate-500">
              Attribute weights
              <select className={`mt-1 block w-56 ${SELECT}`} value={ws} onChange={(e) => setWs(e.target.value)}>
                {Object.keys(W3).map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-500">
              BRB share in combined: <span className="text-teal-600 font-semibold tabular-nums">{Math.round(alpha * 100)}%</span>
              <input type="range" min="0" max="1" step="0.05" value={alpha} onChange={(e) => setAlpha(+e.target.value)} className="mt-2 block w-56 accent-teal-600" />
            </label>
          </div>
        </div>

        <Card title="Final ranking" accent={MC.Combined}>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 mb-4">
            {METHODS.map((m) => (
              <button key={m} onClick={() => setTab(m)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${tab === m ? "bg-white text-slate-900 shadow" : "text-slate-500 hover:text-slate-800"}`}>
                {m}
              </button>
            ))}
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-200">
                {["#", "Threat", ...G, "Unknown", "Utility", "Top grade"].map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const o = r.res[tab], top = o.b.indexOf(Math.max(...o.b));
                return (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-teal-50/60 cursor-pointer transition-colors" onClick={() => setSel(r.id)}>
                    <td className="py-2 pr-3 text-slate-400 tabular-nums">{r.rank[tab]}</td>
                    <td className="py-2 pr-3 font-medium"><span className="text-teal-700">{r.id}</span> {r.name}</td>
                    {o.b.map((x, n) => <td key={n} className="py-2 pr-3 tabular-nums text-slate-600">{(x * 100).toFixed(1)}%</td>)}
                    <td className="py-2 pr-3 tabular-nums text-slate-600">{(o.H * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3 font-bold tabular-nums text-slate-800">{r.score[tab].toFixed(4)}</td>
                    <td className="py-2">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold text-white" style={{ background: GC[top] }}>{G[top]}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <Card title={`Belief distribution by threat (${tab})`} accent="#14b8a6">
          <Legend items={G.map((g, i) => [g, GC[i]])} />
          <div className="space-y-1.5">{sorted.map((r) => <Stack key={r.id} label={r.id} out={r.res[tab]} />)}</div>
        </Card>

        <Card title="BRB, ER and combined utility" note="Bars start at zero." accent={MC.BRB}>
          <Legend items={METHODS.map((m) => [m, MC[m]])} />
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={r.id} className="space-y-1">
                {METHODS.map((m) => <Bar key={m} label={`${r.id} ${m}`} value={r.score[m]} max={hi} color={MC[m]} />)}
              </div>
            ))}
          </div>
        </Card>

        <Card title="Rank comparison" note="Expert is the Level 4 preliminary judgment, used only as a check." accent={MC.ER}>
          <RankLines rows={rows} />
          <div className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-1">
            {[["BRB", "ER"], ["BRB", "Combined"], ["ER", "Combined"], ["BRB", "Expert"], ["ER", "Expert"], ["Combined", "Expert"]].map(([a, b]) => (
              <div key={a + b} className="flex items-center justify-between py-1.5 border-b border-slate-100 text-sm">
                <span className="text-slate-500">{a} <span className="opacity-50">and</span> {b}</span>
                <span className="font-semibold tabular-nums text-slate-800">ρ = {spearman(rows, a, b).toFixed(3)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Threat detail" accent="#6366f1">
          <select className={`mb-4 ${SELECT}`} value={sel} onChange={(e) => setSel(e.target.value)}>
            {rows.map((r) => <option key={r.id} value={r.id}>{r.id} {r.name}</option>)}
          </select>
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100"><Radar t={t} /></div>
            <div className="space-y-3">{Object.entries(t.res).map(([m, o]) => <Stack key={m} label={m} out={o} />)}</div>
          </div>
        </Card>

        <Card title="Criterion risk heatmap" note="Expected utility of each input rating. C2.1 and C2.2 are already reversed." accent="#c43d3d">
          <table className="w-full text-[11px] border-separate border-spacing-0.5">
            <thead>
              <tr>
                <th />
                {crit.map((c) => <th key={c} title={data.Level_2_Criteria[c].name} className="font-semibold text-slate-500 px-1 pb-1">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {Object.values(data.Level_2_Threat_Ratings).map((r, i) => (
                <tr key={i}>
                  <th className="text-teal-700 font-semibold pr-2 text-left">{rows[i].id}</th>
                  {crit.map((c) => {
                    const v = sum(norm(r[c].model_input).map((x, n) => x * U[n]));
                    return (
                      <td key={c} className="text-center rounded-md py-1.5 tabular-nums text-white font-medium"
                        style={{ background: `rgba(196,61,61,${Math.max(0, Math.min(1, (v - 0.3) * 3))})` }}>
                        {v.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="grid md:grid-cols-2 gap-5">
          <Card title="Attribute weights in use" accent={MC.BRB} className="md:col-span-2">
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
              {crit.map((c) => <Bar key={c} label={`${c} ${data.Level_2_Criteria[c].name}`} value={W[c]} max={0.08} color={MC.BRB} text={W[c].toFixed(4)} />)}
            </div>
          </Card>
          <Card title="Threats experts want removed or changed" accent={MC.ER}>
            <div className="space-y-2">{pct(data.Level_1_Threat_Validation.Remove_or_modify, MC.ER)}</div>
          </Card>
          <Card title="Threat list relevance" accent={MC.Combined}>
            <div className="space-y-2">{pct(data.Level_1_Threat_Validation.Relevance, MC.Combined)}</div>
          </Card>
          <Card title="Respondent role" accent={MC.Expert}>
            <div className="space-y-2">{pct(P.Professional_role, MC.Expert)}</div>
          </Card>
          <Card title="Cybersecurity experience" accent={MC.Expert}>
            <div className="space-y-2">{pct(P.Cybersecurity_experience, MC.Expert)}</div>
          </Card>
          <Card title="Zero-Trust familiarity" accent={MC.Expert} className="md:col-span-2">
            <div className="space-y-2">{pct(P.Zero_Trust_familiarity, MC.Expert)}</div>
          </Card>
        </div>
      </div>
    </main>
  );
}

const RiskAnalysisEngine = () => {
  const axiosSecure = UseAxiosSecure();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    loadRiskData(axiosSecure).then(setData).catch((e) => setError(e.message));
  }, []);
  if (error)
    return (
      <div className="m-6 rounded-xl border border-red-300 bg-red-50 text-red-700 px-4 py-3 text-sm">
        riskData.json load hoyni ({error}). File ta public folder e ache kina check korun.
      </div>
    );
  if (!data)
    return (
      <div className="flex items-center justify-center py-20">
        <span className="inline-block w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  return <Report data={data} />;
};

export default RiskAnalysisEngine;