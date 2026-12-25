import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import UseAxiosSecure from "../../../Hooks/UseAxiosSecure";

const Icon = ({ d }) => (
    <svg
        viewBox="0 0 24 24"
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d={d} />
    </svg>
);
const EYE = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 100 6 3 3 0 000-6z";
const TRASH = "M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3";

const CalculatedData = () => {
    const axiosSecure = UseAxiosSecure();
    const [list, setList] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        axiosSecure
            .get("/survey-data-corrected")
            .then((res) => setList(res.data))
            .catch((e) => setError(e.message));
    }, []);

    const remove = async (id) => {
        if (!window.confirm("Ei data delete korben? Ar fire pawa jabe na.")) return;
        try {
            await axiosSecure.delete(`/survey-data-corrected/${id}`);
            setList((old) => old.filter((x) => x._id !== id));
            setError("");
        } catch (e) {
            setError(`Delete hoyni: ${e.message}`);
        }
    };

    if (!list)
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-slate-500">
                    {error ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
                            {error}
                        </div>
                    ) : (
                        <>
                            <span className="inline-block w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                            <p className="text-sm">Loading...</p>
                        </>
                    )}
                </div>
            </div>
        );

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
                        <p className="text-[11px] uppercase tracking-[0.2em] text-teal-100 font-semibold mb-2">
                            Saved analysis results
                        </p>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Calculated data</h1>
                        <p className="mt-2 text-sm sm:text-base text-teal-50/90 max-w-2xl">
                            Backend theke asha shob saved calculation. Details dekhte eye icon, delete korte trash icon.
                        </p>
                    </div>
                </header>

                {error && (
                    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
                        {error}
                    </div>
                )}

                {list.length === 0 ? (
                    <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] p-10 text-center">
                        <div className="mx-auto w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="4" width="18" height="16" rx="2" />
                                <path d="M3 10h18M8 4v16" />
                            </svg>
                        </div>
                        <p className="text-sm text-slate-500">
                            Kono data nei.{" "}
                            <Link to="/InputData" className="font-semibold text-teal-600 hover:text-teal-700 underline underline-offset-2">
                                Input data din
                            </Link>
                        </p>
                    </section>
                ) : (
                    <section className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-200 bg-slate-50/60">
                                        <th className="py-3 px-4">#</th>
                                        <th className="py-3 px-4">Date</th>
                                        <th className="py-3 px-4">Top threat</th>
                                        <th className="py-3 px-4">BRB</th>
                                        <th className="py-3 px-4">ER</th>
                                        <th className="py-3 px-4">Combined</th>
                                        <th className="py-3 px-4">2nd</th>
                                        <th className="py-3 px-4">3rd</th>
                                        <th className="py-3 px-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {list.map((item, i) => {
                                        const [a, b, c] = [...item.results].sort(
                                            (x, y) => x.rank.Combined - y.rank.Combined
                                        );
                                        return (
                                            <tr
                                                key={item._id}
                                                className="border-b border-slate-100 hover:bg-teal-50/40 transition-colors"
                                            >
                                                <td className="py-3 px-4 text-slate-400 tabular-nums">{i + 1}</td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <p className="text-xs font-medium text-slate-700">
                                                        {new Date(item.inputAt || item.createdAt).toLocaleDateString("en-GB", {
                                                            day: "2-digit",
                                                            month: "short",
                                                            year: "numeric",
                                                        })}
                                                    </p>
                                                    <p className="text-[11px] text-slate-400">
                                                        {new Date(item.inputAt || item.createdAt).toLocaleTimeString("en-US", {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </p>
                                                </td>
                                                <td className="py-3 px-4 font-medium text-slate-800">
                                                    <span className="text-teal-700">{a.id}</span> {a.name}
                                                </td>
                                                {["BRB", "ER", "Combined"].map((m) => (
                                                    <td key={m} className="py-3 px-4 tabular-nums text-slate-600">
                                                        {a.score[m].toFixed(4)}
                                                    </td>
                                                ))}
                                                <td className="py-3 px-4 text-slate-600">{b?.id || "—"}</td>
                                                <td className="py-3 px-4 text-slate-600">{c?.id || "—"}</td>
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Link
                                                            to={`/DataDetails/${item._id}`}
                                                            title="Details"
                                                            aria-label="Details"
                                                            className="p-2 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition"
                                                        >
                                                            <Icon d={EYE} />
                                                        </Link>
                                                        <button
                                                            onClick={() => remove(item._id)}
                                                            title="Delete"
                                                            aria-label="Delete"
                                                            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                                                        >
                                                            <Icon d={TRASH} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};

export default CalculatedData;