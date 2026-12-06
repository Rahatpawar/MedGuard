import { useEffect, useState } from "react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from "recharts";
import { api } from "./api";
import { Card, Empty, Spinner, ErrorBox, Btn, Risk, Stat, Dropzone, Pipeline, ResultView } from "./ui";
import { Play, Trash2, Eye, X } from "lucide-react";

const COLORS = ["#2f7cf6", "#f59e0b", "#dc2626", "#18325a"];
const METHODS = [["median", "Median filtering"], ["gaussian", "Gaussian denoising"], ["bilateral", "Bilateral filtering"], ["resize_norm", "Resize + normalisation"]];
const useLoad = (fn: () => Promise<any>, dep: any = 0) => { const [d, setD] = useState<any>(null); const [e, setE] = useState("");
  useEffect(() => { fn().then(setD).catch((x) => setE(x.message)); }, [dep]); return [d, e] as const; };

export function Overview({ go }: { go: (p: string) => void }) {
  const [s, e] = useLoad(api.stats); const [m] = useLoad(api.model);
  if (e) return <ErrorBox msg={`Cannot reach the backend: ${e}. Start it with: uvicorn main:app --port 8000`} />;
  if (!s) return <Spinner text="Loading dashboard…" />;
  return (<div className="space-y-4">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Images analyzed" value={s.total} /><Stat label="Suspicious flagged" value={s.flagged} sub="Medium or High anomaly score" /><Stat label="Avg screening score" value={s.avg_score} sub="of 100" /><Stat label="Purification operations" value={s.purifications} /></div>
    <Card title="Defense pipeline status" right={<Btn onClick={() => go("pipeline")}>Run full pipeline</Btn>}>{s.last_layers ? <><Pipeline layers={s.last_layers} /><p className="mt-2 text-xs text-slate-500">Status of the most recent analysis.</p></> : <Empty text="No analyses yet. Run the full pipeline to see layer status here." />}</Card>
    <div className="grid gap-4 lg:grid-cols-3"><div className="lg:col-span-2"><Card title="Recent activity">{s.recent.length ? <ul className="divide-y text-sm">{s.recent.map((r: any) => <li key={r.id} className="flex items-center justify-between gap-2 py-2"><span className="truncate">{r.filename} <span className="text-xs text-slate-400">· {r.mode}</span></span><span className="flex items-center gap-2"><Risk level={r.risk_level} /><span className="text-xs text-slate-400">{new Date(r.created_at).toLocaleString()}</span></span></li>)}</ul> : <Empty text="Nothing yet. Upload an image on the Screening page." />}</Card></div>
      <Card title="Model status">{m ? <><p className="text-sm font-medium">{m.name}</p><p className={`text-sm ${m.available ? "text-emerald-700" : "text-red-700"}`}>{m.available ? "Weights loaded" : "Weights unavailable"}</p>{m.error && <p className="mt-1 text-xs text-red-600">{m.error}</p>}<p className="mt-2 text-xs text-slate-500">{m.limits}</p></> : <Spinner text="Checking model…" />}</Card></div>
    <p className="text-xs text-slate-500">Academic research prototype — not a clinical diagnostic system.</p></div>);
}

export function Analyze({ mode, title, blurb }: { mode: "screen" | "purify" | "full"; title: string; blurb: string }) {
  const [file, setFile] = useState<File | null>(null); const [method, setMethod] = useState("median"); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [res, setRes] = useState<any>(null);
  const run = async () => { if (!file) return; setBusy(true); setErr(""); setRes(null); try { setRes(await api.analyze(file, mode, method)); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  return (<div className="space-y-4">
    <Card title={title}><p className="mb-3 text-sm text-slate-600">{blurb}</p>
      <div className="grid gap-4 md:grid-cols-2"><Dropzone file={file} onFile={(f) => { setFile(f); setRes(null); }} />
        <div className="space-y-3">{mode !== "screen" && <label className="block text-sm font-medium">Purification method
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">{METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
          <Btn disabled={!file || busy} onClick={run}><Play size={16} />{busy ? "Running…" : mode === "full" ? "Run complete defense pipeline" : mode === "screen" ? "Run screening" : "Run purification"}</Btn>
          {busy && <Spinner text="Analyzing image…" />}<ErrorBox msg={err} />
          <p className="text-xs text-slate-500">Results are saved to History. The first full run may take longer while model weights load.</p></div></div></Card>
    {busy && <Pipeline running />}{res && <ResultView r={res} />}
    {!res && !busy && !err && <Empty text="Upload an image and run the analysis to see results." />}</div>);
}

export function Comparison() {
  const [s] = useLoad(api.stats); const [r] = useLoad(() => api.lastRobust()); const [d, setD] = useState<any>(null);
  useEffect(() => { if (s?.last_full_id) api.get(s.last_full_id).then(setD); }, [s]);
  if (!s) return <Spinner text="Loading…" />;
  return (<div className="space-y-4">
    {d ? <ResultView r={d} /> : <Empty text="Run the complete defense pipeline once to compare original and processed results." />}
    <Card title="Clean vs perturbed performance (latest robustness run)">{r ? <RobustChart r={r} /> : <Empty text="No robustness run yet. Open Robustness testing and run an evaluation." />}</Card></div>);
}

function RobustChart({ r }: { r: any }) {
  const data = r.transforms.map((t: any) => ({ name: t.name, "Perturbed agreement": t.agreement, "After purification": t.defended_agreement }));
  return <div className="h-72"><ResponsiveContainer><BarChart data={[{ name: "Clean", "Perturbed agreement": 100, "After purification": 100 }, ...data]}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} height={70} textAnchor="end" /><YAxis unit="%" domain={[0, 100]} /><Tooltip /><Legend /><Bar dataKey="Perturbed agreement" fill="#18325a" /><Bar dataKey="After purification" fill="#2f7cf6" /></BarChart></ResponsiveContainer></div>;
}

export function Robustness() {
  const [last] = useLoad(api.lastRobust); const [r, setR] = useState<any>(null); const [eps, setEps] = useState(0.01); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { if (last) setR(last); }, [last]);
  const run = async () => { setBusy(true); setErr(""); try { setR(await api.robust(eps)); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } };
  return (<div className="space-y-4">
    <Card title="Robustness & attack evaluation" tip="Runs on images in backend/data/test_images (local, authorised datasets only).">
      <p className="mb-3 text-sm text-slate-600">Applies controlled transformations (noise, brightness, contrast, blur) and an FGSM experiment to every image in your local test folder, then measures how often the model's top-1 prediction survives, with and without median-filter purification.</p>
      <div className="flex flex-wrap items-end gap-3"><label className="text-sm font-medium">FGSM ε (0–0.1)<input type="number" step="0.005" min="0" max="0.1" value={eps} onChange={(e) => setEps(+e.target.value)} className="mt-1 block w-32 rounded-lg border border-slate-300 p-2" /></label>
        <Btn disabled={busy} onClick={run}><Play size={16} />{busy ? "Evaluating…" : "Run robustness evaluation"}</Btn>{busy && <Spinner text="Running transforms and FGSM on all test images…" />}</div><div className="mt-3"><ErrorBox msg={err} /></div></Card>
    {r ? <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Images evaluated" value={r.n_images} /><Stat label="Robustness score" value={`${r.robustness_score}%`} sub="mean top-1 agreement" /><Stat label="Clean accuracy" value={r.clean_accuracy != null ? `${r.clean_accuracy}%` : "n/a"} sub={r.clean_accuracy != null ? `${r.n_labelled} labelled` : "no labels.csv provided"} /><Stat label="Run time" value={new Date(r.created_at).toLocaleTimeString()} /></div>
      <Card title="Clean vs perturbed"><RobustChart r={r} /></Card>
      <Card title="Per-transform results"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500"><th className="p-2">Transform</th><th>Agreement</th><th>After purification</th><th>Mean confidence drop</th><th>Accuracy (labels)</th><th>Accuracy Δ</th></tr></thead><tbody>
        {r.transforms.map((t: any) => <tr key={t.name} className="border-t"><td className="p-2">{t.name}</td><td>{t.agreement}%</td><td>{t.defended_agreement}%</td><td>{(t.conf_drop * 100).toFixed(1)} pts</td><td>{t.accuracy ?? "n/a"}</td><td>{t.accuracy_diff ?? "n/a"}</td></tr>)}</tbody></table></div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-500">{r.notes.map((n: string) => <li key={n}>{n}</li>)}</ul></Card>
      <Card title="Before / after prediction comparison (first 12 images)"><div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left text-slate-500"><th className="p-2">Image</th><th>Clean</th>{r.names.map((n: string) => <th key={n}>{n}</th>)}</tr></thead><tbody>
        {r.samples.map((s: any) => <tr key={s.file} className="border-t align-top"><td className="p-2">{s.file}</td><td>{s.clean} ({(s.clean_conf * 100).toFixed(0)}%)</td>{r.names.map((n: string) => { const v = s.variants[n]; return <td key={n} className={v.label === s.clean ? "" : "text-red-700"}>{v.label}<div className="text-slate-400">purified: {v.defended_label}</div></td>; })}</tr>)}</tbody></table></div></Card></>
      : !busy && <Empty text="No evaluation yet. Add images to backend/data/test_images (see README), then run the evaluation." />}</div>);
}

export function Analytics() {
  const [s, e] = useLoad(api.stats); const [r] = useLoad(api.lastRobust);
  if (e) return <ErrorBox msg={e} />; if (!s) return <Spinner text="Loading analytics…" />;
  if (!s.total && !r) return <Empty text="No data yet. Charts are built only from analyses you run." />;
  const C = ({ title, children, empty }: any) => <Card title={title}>{empty ? <Empty text="Not enough data yet." /> : <div className="h-64"><ResponsiveContainer>{children}</ResponsiveContainer></div>}</Card>;
  return (<div className="space-y-4"><p className="text-sm text-slate-500">All charts are computed from your saved analyses and robustness runs. No statistics are pre-filled.</p>
    <div className="grid gap-4 lg:grid-cols-2">
      <C title="Risk score distribution" empty={!s.total}><BarChart data={s.risk_hist}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="range" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#2f7cf6" /></BarChart></C>
      <C title="Screening results" empty={!s.total}><PieChart><Pie data={s.risk_cats} dataKey="value" nameKey="name" label>{s.risk_cats.map((c: any, i: number) => <Cell key={i} fill={c.name.startsWith("Low") ? "#10b981" : c.name.startsWith("Medium") ? "#f59e0b" : "#dc2626"} />)}</Pie><Tooltip /><Legend /></PieChart></C>
      <C title="Clean vs perturbed performance" empty={!r}>{r ? <BarChart data={r.transforms.map((t: any) => ({ name: t.name.split(" ")[0], Perturbed: t.agreement, Purified: t.defended_agreement }))}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" domain={[0, 100]} /><Tooltip /><Legend /><Bar dataKey="Perturbed" fill="#18325a" /><Bar dataKey="Purified" fill="#2f7cf6" /></BarChart> : <div />}</C>
      <C title="Defense method comparison (avg PSNR dB)" empty={!s.methods.length}><BarChart data={s.methods}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="method" /><YAxis /><Tooltip /><Legend /><Bar dataKey="psnr" name="PSNR (dB)" fill="#2f7cf6" /><Bar dataKey="n" name="Runs" fill="#18325a" /></BarChart></C>
      <C title="Processing time per analysis (ms)" empty={!s.timeline.length}><LineChart data={s.timeline}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="id" /><YAxis /><Tooltip /><Line dataKey="ms" stroke="#2f7cf6" /></LineChart></C>
      <C title="Images analyzed per day" empty={!s.per_day.length}><BarChart data={s.per_day}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#18325a" /></BarChart></C></div>
    {s.methods.length > 0 && <Card title="Defense method detail"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500"><th>Method</th><th>Runs</th><th>Avg PSNR</th><th>Avg SSIM</th><th>Avg time (ms)</th><th>Top-1 changed</th></tr></thead><tbody>{s.methods.map((m: any) => <tr key={m.method} className="border-t"><td>{m.method}</td><td>{m.n}</td><td>{m.psnr}</td><td>{m.ssim}</td><td>{m.ms}</td><td>{m.changed_rate != null ? `${m.changed_rate}%` : "n/a"}</td></tr>)}</tbody></table></Card>}</div>);
}

export function History() {
  const [tick, setTick] = useState(0); const [rows, e] = useLoad(api.history, tick); const [view, setView] = useState<any>(null); const [err, setErr] = useState("");
  const open = async (id: number) => { try { setView(await api.get(id)); } catch (x: any) { setErr(x.message); } };
  const del = async (id: number) => { await api.del(id); setTick((t) => t + 1); };
  const clear = async () => { if (window.confirm("Delete ALL analysis history and stored images? This cannot be undone.")) { await api.clear(); setTick((t) => t + 1); } };
  if (e) return <ErrorBox msg={e} />; if (!rows) return <Spinner text="Loading history…" />;
  return (<div className="space-y-4"><ErrorBox msg={err} />
    <Card title="Analysis history" right={<Btn variant="danger" disabled={!rows.length} onClick={clear}><Trash2 size={14} />Clear history</Btn>}>
      {rows.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500"><th className="p-2">ID</th><th>File</th><th>Date / time</th><th>Score</th><th>Risk</th><th>Purification</th><th>Time</th><th>Status</th><th></th></tr></thead><tbody>
        {rows.map((r: any) => <tr key={r.id} className="border-t"><td className="p-2">{r.id}</td><td className="max-w-40 truncate">{r.filename}</td><td>{new Date(r.created_at).toLocaleString()}</td><td>{r.screening_score}</td><td><Risk level={r.risk_level} /></td><td>{r.method ?? "–"}</td><td>{r.processing_ms} ms</td><td className="text-xs">{r.status.replace(/_/g, " ")}</td>
          <td className="whitespace-nowrap"><button title="View result" aria-label="View" className="p-1 text-accent" onClick={() => open(r.id)}><Eye size={16} /></button><button title="Delete record" aria-label="Delete" className="p-1 text-red-600" onClick={() => del(r.id)}><Trash2 size={16} /></button></td></tr>)}</tbody></table></div>
        : <Empty text="No saved analyses yet." />}</Card>
    {view && <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/70 p-4" onClick={() => setView(null)}><div className="mx-auto max-w-5xl rounded-xl bg-slate-100 p-4" onClick={(x) => x.stopPropagation()}>
      <div className="mb-3 flex justify-between"><h2 className="font-semibold">{view.filename}</h2><button aria-label="Close" onClick={() => setView(null)}><X /></button></div><ResultView r={view} /></div></div>}</div>);
}

export function About() {
  const rows: [string, string, string][] = [["Image screening (noise, outlier, FFT, channel statistics)", "Real", "Deterministic OpenCV/NumPy analysis"], ["Purification (Gaussian, median, bilateral, resize+norm)", "Real", "OpenCV filters; PSNR/SSIM from scikit-image"],
    ["Prediction", "Real model, demo task", "ImageNet ResNet-18, NOT a medical model; labels are not diagnoses"], ["Robustness transforms + FGSM", "Real", "Run on your local test images; FGSM is white-box against the demo model"],
    ["Guardrails & logging", "Real", "Rule-based warnings; SQLite history"], ["Clean/perturbed 'accuracy'", "Conditional", "Only computed if you supply labels.csv; otherwise prediction agreement is reported"],
    ["Medical diagnosis, clinical validity, benchmark accuracy", "Not implemented", "Intentionally absent — no numbers are fabricated"]];
  return (<div className="space-y-4"><Card title="Adversarial Attacks in the Medical Domain: Detection, Purification, and AI Robustness Framework"><p className="text-sm text-slate-600">MCA capstone research prototype. A layered defense pipeline (screening → purification → robust model → guardrails → monitoring) for studying how perturbed images can affect AI predictions. It is not a clinical system and must not be used for diagnosis. An anomaly score is a heuristic and never proves an image is malicious.</p></Card>
    <Card title="Real vs simulated components"><table className="w-full text-sm"><tbody>{rows.map(([a, b, c]) => <tr key={a} className="border-t"><td className="py-2 pr-2">{a}</td><td className="pr-2 font-medium">{b}</td><td className="text-slate-500">{c}</td></tr>)}</tbody></table></Card>
    <Card title="Limitations"><ul className="list-disc space-y-1 pl-5 text-sm text-slate-600"><li>Screening thresholds are heuristic and uncalibrated; false positives and false negatives are expected.</li><li>Purification may blur clinically relevant detail and does not defeat every attack, especially adaptive ones.</li><li>Adversarial experiments must stay on authorised datasets in a local research environment.</li></ul></Card></div>);
}
