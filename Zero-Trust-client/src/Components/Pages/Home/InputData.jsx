import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import UseAxiosSecure from "../../../Hooks/UseAxiosSecure";
import { analyze, loadRiskData } from "./RiskAnalysisEngine";

const U = [0, 0.25, 0.5, 0.75, 1];
const GRADES = ["VL", "L", "M", "H", "VH"];
const SECTIONS = ["Threat ratings", "Importance (weights)", "Preliminary risk", "Threat validation", "Survey profile"];
const nice = (s) => String(s).replace(/_/g, " ");
const get = (obj, path) => path.reduce((o, k) => o[k], obj);
const total = (o) => Object.values(o).reduce((s, x) => s + x, 0);
const SELECT = "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition";
const GHOST = "px-4 py-2 text-sm font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition";
const PRIMARY = "px-5 py-2 text-sm font-semibold rounded-xl bg-teal-600 text-white hover:bg-teal-700 shadow-sm transition disabled:opacity-60";

// local time, datetime-local input er format e
const nowLocal = () => {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

// raw input theke model_input ar attribute weight abar ber kora
function prepare(draft) {
  const d = structuredClone(draft);
  Object.values(d.Level_2_Threat_Ratings).forEach((threat) =>
    Object.entries(threat).forEach(([c, v]) => {
      const reverse = d.Level_2_Criteria[c].direction.startsWith("reverse");
      v.model_input = reverse ? [...v.as_collected].reverse() : [...v.as_collected];
    })
  );
  const W = d.Level_3_Attribute_Weights;
  const weigh = (set) => {
    const score = Object.entries(set).map(([c, p]) => [c, p.reduce((s, x, i) => s + x * U[i], 0) / total(p)]);
    const sum = score.reduce((s, [, x]) => s + x, 0);
    return Object.fromEntries(score.map(([c, x]) => [c, x / sum]));
  };
  const A = weigh(W.raw_distributions.Set_A_Section_20);
  const B = weigh(W.raw_distributions.Set_B_Section_21);
  const mean = Object.fromEntries(Object.keys(A).map((c) => [c, (A[c] + B[c]) / 2]));
  W.normalized_weights = { Set_A: A, Set_B: B, Combined_mean_A_B: mean };
  return d;
}

// sob editable row: { label, path, isDist (jog 100% hote hobe) }
function rowsFor(d, section, threat, set) {
  const row = (label, path, isDist = true) => ({ label, path, isDist });
  const crit = Object.entries(d.Level_2_Criteria);
  if (section === 0)
    return crit.map(([c, m]) => row(`${c} ${m.name}`, ["Level_2_Threat_Ratings", threat, c, "as_collected"]));
  if (section === 1)
    return crit.map(([c, m]) => row(`${c} ${m.name}`, ["Level_3_Attribute_Weights", "raw_distributions", set, c]));
  if (section === 2)
    return Object.keys(d.Level_4_Preliminary_Risk).map((id) => row(id, ["Level_4_Preliminary_Risk", id]));
  if (section === 3)
    return [
      row("Relevance", ["Level_1_Threat_Validation", "Relevance"]),
      row("Remove or modify", ["Level_1_Threat_Validation", "Remove_or_modify"], false),
    ];
  return Object.entries(d.Survey_Profile).flatMap(([k, v]) =>
    k === "Consent"
      ? Object.keys(v).map((q) => row(nice(q), ["Survey_Profile", k, q]))
      : [row(nice(k), ["Survey_Profile", k])]
  );
}

function allRows(d) {
  const sets = Object.keys(d.Level_3_Attribute_Weights.raw_distributions);
  return [
    ...Object.keys(d.Level_2_Threat_Ratings).flatMap((t) => rowsFor(d, 0, t)),
    ...sets.flatMap((s) => rowsFor(d, 1, null, s)),
    ...[2, 3, 4].flatMap((s) => rowsFor(d, s)),
  ];
}

const InputData = () => {
  const axiosSecure = UseAxiosSecure();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(null);
  const [version, setVersion] = useState(0);
  const [section, setSection] = useState(0);
  const [threat, setThreat] = useState("");
  const [set, setSet] = useState("Set_A_Section_20");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [inputAt, setInputAt] = useState(nowLocal);

  const load = (original) =>
    loadRiskData(original ? null : axiosSecure)
      .then((d) => {
        setDraft(d);
        setThreat(Object.keys(d.Level_2_Threat_Ratings)[0]);
        setVersion((v) => v + 1);
        setMessage("");
      })
      .catch((e) => setMessage(`Data load hoyni: ${e.message}`));

  useEffect(() => { load(); }, []);

  if (!draft)
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <span className="inline-block w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">{message || "Loading..."}</p>
        </div>
      </div>
    );

  const change = (path, key, text) =>
    setDraft((old) => {
      const next = structuredClone(old);
      get(next, path)[key] = text === "" ? 0 : Number(text) / 100;
      return next;
    });

  const submit = (e) => {
    e.preventDefault();
    const bad = allRows(draft).find((r) => r.isDist && Math.abs(total(get(draft, r.path)) - 1) > 0.02);
    if (bad) return setMessage(`Jog 100% hocche na: ${bad.path.slice(1).filter((p) => p !== "as_collected").join(" > ")}`);
    setMessage("");
    setOpen(true);
  };

  const calculateAndSave = async () => {
    setSaving(true);
    try {
      const data = prepare(draft);
      const { rows } = analyze(data, "Combined_mean_A_B", 0.5);
      const results = rows.map(({ id, name, score, rank, res, groups }) => ({ id, name, score, rank, res, groups }));
      await axiosSecure.post("/survey-data-corrected", { data, results, inputAt: new Date(inputAt).toISOString() });
      navigate(-1);
    } catch (err) {
      setMessage(`Save hoyni: ${err.response?.data?.message || err.message}`);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const rows = rowsFor(draft, section, threat, set);

  return (
    <form onSubmit={submit} className="min-h-screen bg-white text-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <header className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-teal-600 via-teal-600 to-emerald-600 text-white shadow-[0_10px_30px_-12px_rgba(13,148,136,0.5)] relative overflow-hidden">
          <div className="absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(circle at 15% 20%, #ffffff 0, transparent 40%), radial-gradient(circle at 85% 0%, #a7f3d0 0, transparent 45%)" }} />
          <div className="relative">
            <p className="text-[11px] uppercase tracking-[0.2em] text-teal-100 font-semibold mb-2">Survey data entry · editable draft</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Input data</h1>
            <p className="mt-2 text-sm sm:text-base text-teal-50/90 max-w-2xl">
              Sob value percent (0–100) e. Ager data default hisebe deya ache — edit kore submit korle BRB, ER ar Combined hisab database e save hobe.
            </p>
          </div>
        </header>

        <label className="block text-xs font-medium text-slate-500">
          Data input er date ar time
          <input type="datetime-local" required value={inputAt} onChange={(e) => setInputAt(e.target.value)} className={`block mt-1 ${SELECT}`} />
        </label>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] p-2">
          <div className="flex flex-wrap gap-1">
            {SECTIONS.map((s, i) => (
              <button type="button" key={s} onClick={() => setSection(i)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all ${section === i ? "bg-teal-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {(section === 0 || section === 1) && (
          <div className="flex flex-wrap items-end gap-4">
            {section === 0 && (
              <label className="text-xs font-medium text-slate-500">
                Threat
                <select className={`block mt-1 ${SELECT}`} value={threat} onChange={(e) => setThreat(e.target.value)}>
                  {Object.keys(draft.Level_2_Threat_Ratings).map((k) => <option key={k} value={k}>{nice(k)}</option>)}
                </select>
              </label>
            )}
            {section === 1 && (
              <label className="text-xs font-medium text-slate-500">
                Weight set
                <select className={`block mt-1 ${SELECT}`} value={set} onChange={(e) => setSet(e.target.value)}>
                  {Object.keys(draft.Level_3_Attribute_Weights.raw_distributions).map((k) => <option key={k} value={k}>{nice(k)}</option>)}
                </select>
              </label>
            )}
          </div>
        )}

        <div className="space-y-3">
          {rows.map((r) => {
            const values = get(draft, r.path);
            const sum = total(values) * 100;
            const ok = Math.abs(sum - 100) <= 2;
            return (
              <fieldset key={`${version}-${r.path.join("/")}`} className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
                <legend className="text-sm font-semibold px-2 text-slate-700">{r.label}</legend>
                <div className="flex flex-wrap gap-3 items-end mt-1">
                  {Object.entries(values).map(([k, v]) => (
                    <label key={k} className="text-[11px] font-medium text-slate-500">
                      {Array.isArray(values) ? GRADES[k] : nice(k)}
                      <input type="number" min="0" max="100" step="any" defaultValue={+(v * 100).toFixed(4)}
                        onChange={(e) => change(r.path, k, e.target.value)}
                        className="block w-24 mt-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition" />
                    </label>
                  ))}
                  {r.isDist && (
                    <span className={`text-xs font-semibold pb-2 px-2 py-1 rounded-md ${ok ? "text-teal-700 bg-teal-50" : "text-red-600 bg-red-50"}`}>
                      Total {sum.toFixed(1)}%
                    </span>
                  )}
                </div>
              </fieldset>
            );
          })}
        </div>

        {message && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">{message}</div>}

        <div className="sticky bottom-3 z-10 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-[0_6px_20px_-12px_rgba(15,23,42,0.18)] p-3 flex flex-wrap gap-2 justify-end">
          <button type="button" className={GHOST} onClick={() => navigate(-1)}>Back</button>
          <button type="button" className={GHOST} onClick={() => load(true)}>Original data fire ano</button>
          <button type="submit" className={PRIMARY}>Submit</button>
        </div>

        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4" role="dialog">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 p-6">
              <h3 className="font-bold text-lg text-slate-800">Are you sure?</h3>
              <div className="flex justify-end gap-2 mt-2">
                <button type="button" className={GHOST} disabled={saving} onClick={() => setOpen(false)}>No</button>
                <button type="button" className={PRIMARY} disabled={saving} onClick={calculateAndSave}>{saving ? "Saving..." : "Yes"}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </form>
  );
};

export default InputData;