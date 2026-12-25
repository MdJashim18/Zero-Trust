import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import UseAxiosSecure from "../../../Hooks/UseAxiosSecure";

const G = ["VLR", "LR", "MR", "HR", "VHR"];
const METHODS = ["BRB", "ER", "Combined", "Expert"];
const nice = (s) => String(s).replace(/_/g, " ");
const pct = (x) => `${(x * 100).toFixed(1)}%`;

const COLORS = ["#2e8b57", "#8ab84a", "#e3b341", "#e8772e", "#c43d3d"];
const MC = { BRB: "#2563eb", ER: "#d97706", Combined: "#7c3aed", Expert: "#64748b" };
const U = [0, 0.25, 0.5, 0.75, 1];

/* ---------- primitives ---------- */
const Card = ({ title, note, children, accent = "#14b8a6", className = "" }) => (
  <section
    className={`relative rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] ${className}`}
  >
    <span className="absolute left-0 top-6 bottom-6 w-1 rounded-r-full" style={{ background: accent }} />
    <div className="p-5 sm:p-6 pl-6 sm:pl-7">
      <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-800 mb-1">{title}</h2>
      {note && <p className="text-xs sm:text-sm text-slate-500 mb-4 max-w-prose">{note}</p>}
      <div className="overflow-x-auto">{children}</div>
    </div>
  </section>
);

const Legend = ({ items }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-slate-600 mb-3">
    {items.map(([l, c]) => (
      <span key={l} className="inline-flex items-center gap-1.5">
        <i className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: c }} />
        {l}
      </span>
    ))}
  </div>
);

const Bar = ({ label, value, max, color, text }) => (
  <div className="flex items-center gap-2.5 text-[11px]">
    <span className="w-32 shrink-0 truncate text-slate-600" title={label}>{label}</span>
    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${Math.min(100, (value / max) * 100)}%`,
          background: `linear-gradient(90deg, ${color}, ${color}cc)`,
        }}
      />
    </div>
    <span className="w-14 text-right tabular-nums font-medium text-slate-700">{text}</span>
  </div>
);

const Bars = ({ values, color }) =>
  Object.entries(values || {}).map(([k, v]) => (
    <Bar key={k} label={nice(k)} value={v} max={1} color={color} text={pct(v)} />
  ));

const Stack = ({ label, out }) => (
  <div className="flex items-center gap-2.5 text-[11px]">
    <span className="w-20 shrink-0 font-medium text-slate-600">{label}</span>
    <div className="flex flex-1 h-5 rounded-md overflow-hidden ring-1 ring-slate-200">
      {out.b.map((x, n) => (
        <div
          key={n}
          title={`${G[n]} ${pct(x)}`}
          className="text-center text-white text-[10px] leading-5 overflow-hidden"
          style={{ width: pct(x), background: COLORS[n] }}
        >
          {x > 0.08 && Math.round(x * 100)}
        </div>
      ))}
    </div>
  </div>
);

const Table = ({ title, head, rows }) => (
  <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] p-5 sm:p-6">
    <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-800 mb-4">{title}</h2>
    <div className="overflow-x-auto rounded-xl border border-slate-100">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-200 bg-slate-50/60">
            {head.map((h) => <th key={h} className="py-2.5 px-3">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-slate-100 hover:bg-teal-50/40 transition-colors">
              {r.map((v, j) => (
                <td key={j} className="py-2 px-3 tabular-nums text-slate-600">{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

/* ---------- recursive tree (input data) ---------- */
const Tree = ({ value }) => {
  if (Array.isArray(value))
    return value.map((v) => (typeof v === "number" ? +v.toFixed(4) : v)).join(", ");
  if (value === null || typeof value !== "object")
    return typeof value === "number" ? +value.toFixed(4) : String(value);
  return (
    <div className="space-y-1.5">
      {Object.entries(value).map(([k, v]) =>
        v && typeof v === "object" && !Array.isArray(v) ? (
          <details key={k} className="group rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2">
            <summary className="cursor-pointer select-none text-sm font-semibold text-slate-700 marker:text-teal-600">
              {nice(k)}
            </summary>
            <div className="mt-2 pl-3 border-l-2 border-teal-200">
              <Tree value={v} />
            </div>
          </details>
        ) : (
          <p key={k} className="text-sm break-words text-slate-600">
            <b className="text-slate-700">{nice(k)}:</b> <Tree value={v} />
          </p>
        )
      )}
    </div>
  );
};

/* ---------- charts ---------- */
const RankChart = ({ rows }) => {
  const x = (i) => 60 + i * 150, y = (r) => 25 + r * 24;
  return (
    <svg viewBox={`0 0 580 ${y(rows.length) + 20}`} className="w-full min-w-[520px] fill-current text-slate-700 text-xs">
      {METHODS.map((m, i) => (
        <text key={m} x={x(i)} y="15" textAnchor="middle" fontWeight="700" className="fill-slate-500">
          {m}
        </text>
      ))}
      {METHODS.map((m, i) => (
        <line key={m} x1={x(i)} y1="20" x2={x(i)} y2={y(rows.length)} stroke="currentColor" opacity=".07" />
      ))}
      {rows.map((t, k) => {
        const color = `hsl(${k * 24},65%,45%)`;
        return (
          <g key={t.id}>
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinejoin="round"
              opacity=".85"
              points={METHODS.map((m, i) => `${x(i)},${y(t.rank[m])}`).join(" ")}
            />
            {METHODS.map((m, i) => (
              <g key={m}>
                <circle cx={x(i)} cy={y(t.rank[m])} r="10" fill={color} />
                <text x={x(i)} y={y(t.rank[m]) + 3} textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700">
                  {t.id}
                </text>
              </g>
            ))}
          </g>
        );
      })}
      {rows.map((_, i) => (
        <text key={i} x="10" y={y(i + 1) + 4} className="fill-slate-400">{i + 1}</text>
      ))}
    </svg>
  );
};

const Radar = ({ groups }) => {
  const pt = (i, v) => {
    const a = (i / groups.length) * 2 * Math.PI - Math.PI / 2;
    return [150 + Math.cos(a) * v * 110, 140 + Math.sin(a) * v * 110];
  };
  const poly = (f) => groups.map((g, i) => pt(i, f(g)).join(",")).join(" ");
  return (
    <svg viewBox="0 0 300 270" className="w-full max-w-sm mx-auto fill-current text-slate-700">
      {U.slice(1).map((v) => (
        <polygon key={v} points={poly(() => v)} fill="none" stroke="currentColor" strokeDasharray="3 4" opacity=".14" />
      ))}
      {groups.map((g, i) => {
        const [x1, y1] = pt(i, 1);
        return <line key={g.p} x1="150" y1="140" x2={x1} y2={y1} stroke="currentColor" opacity=".10" />;
      })}
      <polygon
        points={poly((g) => g.u)}
        fill={MC.BRB}
        fillOpacity=".18"
        stroke={MC.BRB}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {groups.map((g, i) => {
        const [x, y] = pt(i, 1.17);
        return (
          <text key={g.p} x={x} y={y} fontSize="10.5" fontWeight="600" textAnchor="middle" className="fill-slate-500">
            {g.p} {g.u.toFixed(2)}
          </text>
        );
      })}
    </svg>
  );
};

/* ---------- charts block ---------- */
const Charts = ({ rows, data }) => {
  const [method, setMethod] = useState("Combined");
  const [sel, setSel] = useState(rows[0].id);
  const t = rows.find((r) => r.id === sel) || rows[0];
  const max = Math.max(...rows.flatMap((r) => METHODS.map((m) => r.score[m])));
  const ratings = Object.entries(data?.Level_2_Threat_Ratings || {});
  const crit = Object.keys(data?.Level_2_Criteria || {});
  const weights = data?.Level_3_Attribute_Weights?.normalized_weights || {};
  const rho = (a, b) =>
    1 - (6 * rows.reduce((s, r) => s + (r.rank[a] - r.rank[b]) ** 2, 0)) / (rows.length * (rows.length ** 2 - 1));
  const profile = Object.entries(data?.Survey_Profile || {}).flatMap(([k, v]) =>
    k === "Consent" ? Object.entries(v) : [[k, v]]
  );

  const selectCls =
    "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition";

  return (
    <div className="space-y-6">
      <Card title="Utility comparison" accent={MC.BRB}>
        <Legend items={METHODS.map((m) => [m, MC[m]])} />
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="space-y-1">
              {METHODS.map((m) => (
                <Bar key={m} label={`${r.id} ${m}`} value={r.score[m]} max={max} color={MC[m]} text={r.score[m].toFixed(4)} />
              ))}
            </div>
          ))}
        </div>
      </Card>

      <Card title="Belief distribution" accent="#14b8a6">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <select className={selectCls} value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <Legend items={G.map((g, i) => [g, COLORS[i]])} />
        </div>
        <div className="space-y-1.5">
          {[...rows].sort((a, b) => a.rank[method] - b.rank[method]).map((r) => (
            <Stack key={r.id} label={r.id} out={r.res[method]} />
          ))}
        </div>
      </Card>

      <Card title="Rank comparison" accent={MC.ER}>
        <RankChart rows={rows} />
        <div className="mt-4 flex flex-wrap gap-3 text-xs">
          <span className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-slate-600">
            Spearman ρ · BRB–ER: <b className="text-slate-800 tabular-nums">{rho("BRB", "ER").toFixed(3)}</b>
          </span>
          <span className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-slate-600">
            Combined–Expert: <b className="text-slate-800 tabular-nums">{rho("Combined", "Expert").toFixed(3)}</b>
          </span>
        </div>
      </Card>

      <Card title="Threat wise detail" accent="#6366f1">
        <select className={`${selectCls} mb-4`} value={sel} onChange={(e) => setSel(e.target.value)}>
          {rows.map((r) => <option key={r.id} value={r.id}>{r.id} {r.name}</option>)}
        </select>
        <div className="grid md:grid-cols-2 gap-6 items-center">
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
            <Radar groups={t.groups} />
          </div>
          <div className="space-y-3">
            {METHODS.map((m) => <Stack key={m} label={m} out={t.res[m]} />)}
          </div>
        </div>
      </Card>

      {ratings.length > 0 && (
        <Card
          title="Criterion risk heatmap"
          note="Expected utility of each input rating. C2.1 and C2.2 are already reversed."
          accent="#c43d3d"
        >
          <table className="w-full text-[11px] border-separate border-spacing-0.5">
            <thead>
              <tr>
                <th />
                {crit.map((c) => (
                  <th key={c} title={data.Level_2_Criteria[c].name} className="font-semibold text-slate-500 px-1 pb-1">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ratings.map(([key, r]) => (
                <tr key={key}>
                  <th className="text-teal-700 font-semibold pr-2 text-left">{key.slice(0, 3)}</th>
                  {crit.map((c) => {
                    const p = r[c].model_input;
                    const v = p.reduce((s, x, i) => s + x * U[i], 0) / (p.reduce((s, x) => s + x, 0) || 1);
                    return (
                      <td
                        key={c}
                        className="text-center rounded-md py-1.5 tabular-nums text-white font-medium"
                        style={{ background: `rgba(196,61,61,${Math.max(0, Math.min(1, (v - 0.3) * 3))})` }}
                      >
                        {v.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {Object.entries(weights).map(([set, w]) => (
          <Card key={set} title={`Attribute weights: ${nice(set)}`} accent={MC.BRB}>
            <div className="space-y-2">
              {Object.entries(w).map(([c, v]) => (
                <Bar key={c} label={c} value={v} max={Math.max(...Object.values(w))} color={MC.BRB} text={v.toFixed(4)} />
              ))}
            </div>
          </Card>
        ))}
        <Card title="Threat list relevance" accent={MC.Combined}>
          <div className="space-y-2">
            <Bars values={data?.Level_1_Threat_Validation?.Relevance} color={MC.Combined} />
          </div>
        </Card>
        <Card title="Remove or modify" accent={MC.ER}>
          <div className="space-y-2">
            <Bars values={data?.Level_1_Threat_Validation?.Remove_or_modify} color={MC.ER} />
          </div>
        </Card>
        {profile.map(([k, v]) => (
          <Card key={k} title={nice(k)} accent={MC.Expert}>
            <div className="space-y-2">
              <Bars values={v} color={MC.Expert} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ---------- page ---------- */
const DataDetails = () => {
  const axiosSecure = UseAxiosSecure();
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axiosSecure
      .get(`/survey-data-corrected/${id}`)
      .then((res) => setItem(res.data))
      .catch((e) => setError(e.response?.data?.message || e.message));
  }, [id]);

  if (!item)
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
          ) : (
            <>
              <span className="inline-block w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">Loading...</p>
            </>
          )}
        </div>
      </div>
    );

  const rows = [...item.results].sort((a, b) => a.rank.Combined - b.rank.Combined);
  const threat = (r) => `${r.id} ${r.name}`;

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Header */}
        <header className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-teal-600 via-teal-600 to-emerald-600 text-white shadow-[0_10px_30px_-12px_rgba(13,148,136,0.5)] relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle at 15% 20%, #ffffff 0, transparent 40%), radial-gradient(circle at 85% 0%, #a7f3d0 0, transparent 45%)",
            }}
          />
          <div className="relative">
            <Link
              to="/CalculatedData"
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-100 hover:text-white transition"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back
            </Link>
            <p className="text-[11px] uppercase tracking-[0.2em] text-teal-100 font-semibold mb-2">
              Saved calculation details
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Data details</h1>
            <p className="mt-2 text-sm text-teal-50/90">
              Saved: {item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}
            </p>
          </div>
        </header>

        <Charts key={id} rows={rows} data={item.data} />

        <Table
          title="Utility & rank"
          head={["Threat", ...METHODS.flatMap((m) => [m, `${m} rank`])]}
          rows={rows.map((r) => [threat(r), ...METHODS.flatMap((m) => [r.score[m].toFixed(4), r.rank[m]])])}
        />

        {METHODS.map((m) => (
          <Table
            key={m}
            title={`${m} belief degree`}
            head={["Threat", ...G, "Unknown"]}
            rows={rows.map((r) => [threat(r), ...r.res[m].b.map(pct), pct(r.res[m].H)])}
          />
        ))}

        <Table
          title="C1 theke C5 er BRB utility"
          head={["Threat", ...rows[0].groups.map((g) => g.p)]}
          rows={rows.map((r) => [threat(r), ...r.groups.map((g) => g.u.toFixed(4))])}
        />

        <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] p-5 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-800 mb-1">Input data</h2>
          <p className="text-xs sm:text-sm text-slate-500 mb-4">Value gulo fraction e (0.25 = 25%).</p>
          <div className="space-y-2">
            <Tree value={item.data} />
          </div>
        </section>
      </div>
    </div>
  );
};

export default DataDetails;