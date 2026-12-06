import { useRef, useState, useEffect } from "react";
import { Upload, Loader2, CheckCircle2, AlertTriangle, MinusCircle, XCircle, Info, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from "recharts";
import { imgUrl } from "./api";

export const Card = ({ title, right, children, tip }: any) => (
  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    {title && <div className="mb-3 flex items-center justify-between gap-2"><h3 className="flex items-center gap-1.5 font-semibold text-navy-800">{title}
      {tip && <span title={tip} className="cursor-help text-slate-400"><Info size={14} /></span>}</h3>{right}</div>}
    {children}
  </section>
);
export const Empty = ({ text }: { text: string }) => <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{text}</div>;
export const Spinner = ({ text }: { text: string }) => <div className="flex items-center gap-2 text-sm text-accent"><Loader2 className="animate-spin" size={16} />{text}</div>;
export const ErrorBox = ({ msg }: { msg: string }) => msg ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{msg}</div> : null;
export const Btn = ({ children, ...p }: any) => <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${p.variant === "ghost" ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50" : p.variant === "danger" ? "bg-red-600 text-white hover:bg-red-700" : "bg-accent text-white hover:bg-accent-dark"}`}>{children}</button>;
export const Risk = ({ level }: { level: string }) => {
  const c = level?.startsWith("Low") ? "bg-emerald-100 text-emerald-800" : level?.startsWith("Medium") ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c}`}>{level}</span>;
};
export const Stat = ({ label, value, sub }: any) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-sm text-slate-500">{label}</div><div className="mt-1 text-3xl font-semibold text-navy-800">{value}</div>{sub && <div className="text-xs text-slate-400">{sub}</div>}</div>
);

export function Dropzone({ file, onFile }: { file: File | null; onFile: (f: File | null) => void }) {
  const [drag, setDrag] = useState(false); const [err, setErr] = useState(""); const ref = useRef<HTMLInputElement>(null); const [url, setUrl] = useState("");
  useEffect(() => { if (!file) return setUrl(""); const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  const take = (f?: File) => { if (!f) return; setErr("");
    if (!["image/png", "image/jpeg"].includes(f.type)) return setErr("Only PNG, JPG and JPEG images are supported.");
    if (f.size > 10 * 1024 * 1024) return setErr("File exceeds the 10 MB limit."); onFile(f); };
  return (<div>
    <div role="button" tabIndex={0} onClick={() => ref.current?.click()} onKeyDown={(e) => e.key === "Enter" && ref.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
      className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition ${drag ? "border-accent bg-blue-50" : "border-slate-300 bg-slate-50 hover:border-accent"}`}>
      {url ? <img src={url} alt="Selected upload" className="max-h-56 rounded-lg object-contain" /> : <><Upload className="mb-2 text-accent" /><p className="text-sm font-medium">Drag and drop an image, or click to browse</p><p className="text-xs text-slate-500">PNG, JPG or JPEG · up to 10 MB</p></>}
      <input ref={ref} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" className="hidden" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
    {file && <div className="mt-2 flex items-center justify-between text-xs text-slate-500"><span>{file.name} · {(file.size / 1024).toFixed(0)} KB</span><button className="text-accent underline" onClick={() => onFile(null)}>Remove</button></div>}
    <ErrorBox msg={err} />
  </div>);
}

const ST: any = { pass: [CheckCircle2, "text-emerald-600", "Passed"], warn: [AlertTriangle, "text-amber-600", "Warning"], skipped: [MinusCircle, "text-slate-400", "Skipped"], fail: [XCircle, "text-red-600", "Failed"] };
const NAMES = ["Screening", "Purification", "Robust Model", "Guardrails", "Monitoring & Governance"];
const DESC = ["Flags suspicious image characteristics", "Denoises / purifies the input", "Checks the model on clean and transformed inputs", "Validates input, warns on uncertainty", "Logs result, time and risk flags"];
export function Pipeline({ layers, running }: { layers?: any[]; running?: boolean }) {
  return (<ol className="grid gap-3 md:grid-cols-5">{NAMES.map((n, i) => {
    const l = layers?.[i]; const [Icon, col, lab] = l ? ST[l.status] : [MinusCircle, "text-slate-400", "Idle"];
    return (<li key={n} className={`rounded-xl border p-3 transition ${running ? "animate-pulse border-accent/50 bg-blue-50" : "border-slate-200 bg-white"}`}>
      <div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">Layer {i + 1}</span>{running ? <Loader2 size={16} className="animate-spin text-accent" /> : <Icon size={18} className={col} />}</div>
      <div className="mt-1 font-semibold text-navy-800">{n}</div><div className="text-xs text-slate-500">{running ? "Running…" : l ? lab : DESC[i]}</div>
      {l && !running && <div className="mt-2 text-xs leading-snug text-slate-600">{l.detail}</div>}</li>); })}</ol>);
}

export function Compare({ id, hasPurified }: { id: number; hasPurified: boolean }) {
  const [v, setV] = useState("side");
  return (<div>
    <div className="mb-3 flex gap-2">{(hasPurified ? [["side", "Side by side"], ["original", "Original"], ["purified", "Purified"]] : [["original", "Original"]]).map(([k, l]) =>
      <Btn key={k} variant={v === k || (!hasPurified && k === "original") ? undefined : "ghost"} onClick={() => setV(k)}>{l}</Btn>)}</div>
    <div className={`grid gap-3 ${v === "side" && hasPurified ? "sm:grid-cols-2" : ""}`}>
      {(["original", "purified"] as const).filter((k) => hasPurified ? (v === "side" || v === k) : k === "original").map((k) =>
        <figure key={k} className="rounded-lg bg-navy-900 p-2"><img src={imgUrl(id, k)} alt={`${k} image`} className="mx-auto max-h-80 object-contain" /><figcaption className="mt-1 text-center text-xs capitalize text-slate-300">{k}</figcaption></figure>)}
    </div></div>);
}

export function ResultView({ r }: { r: any }) {
  const s = r.screening, p = r.purification, pr = r.prediction, g = r.guardrails;
  const chart = pr?.original?.available ? [...new Set([...pr.original.top, ...pr.defended.top].map((t: any) => t.label))].slice(0, 6).map((l) => ({
    label: l, Original: +(100 * (pr.original.top.find((t: any) => t.label === l)?.confidence ?? 0)).toFixed(1), Defended: +(100 * (pr.defended.top.find((t: any) => t.label === l)?.confidence ?? 0)).toFixed(1) })) : [];
  return (<div className="space-y-4">
    <Card title="Defense pipeline status" right={<span className="text-xs text-slate-500">#{r.id} · {r.processing_ms} ms · {new Date(r.created_at).toLocaleString()}</span>}><Pipeline layers={r.layers} /></Card>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Screening result" tip="Experimental anomaly score computed from noise, outlier, spectral and channel statistics.">
        <div className="flex items-end gap-3"><div className="text-5xl font-semibold text-navy-800">{s.score}</div><div className="pb-1 text-slate-500">/ 100</div><div className="pb-2"><Risk level={s.risk} /></div></div>
        <div className="mt-3 h-2 overflow-hidden rounded bg-slate-200"><div className="h-full bg-accent" style={{ width: `${s.score}%` }} /></div>
        <p className="mt-3 text-sm">{s.summary}</p>
        <ul className="mt-3 space-y-2">{s.signals.map((x: any) => <li key={x.name} className="rounded-lg bg-slate-50 p-2 text-sm"><div className="flex justify-between"><span className="font-medium">{x.flagged && "⚑ "}{x.name}</span><span className="text-slate-500">{x.display}</span></div>
          <div className="mt-1 h-1.5 rounded bg-slate-200"><div className={`h-full rounded ${x.flagged ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${x.strength * 100}%` }} /></div><p className="mt-1 text-xs text-slate-500">{x.explanation}</p></li>)}</ul>
        <p className="mt-3 rounded bg-amber-50 p-2 text-xs text-amber-800">{s.disclaimer}</p>
      </Card>
      <div className="space-y-4">
        <Card title="Image quality"><dl className="grid grid-cols-3 gap-2 text-sm">{Object.entries(s.quality).map(([k, v]: any) => <div key={k} className="rounded bg-slate-50 p-2"><dt className="text-xs capitalize text-slate-500">{k.replace("_", " ")}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></Card>
        {p && <Card title="Purification" right={<a href={imgUrl(r.id, "purified")} download><span className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-sm text-white"><Download size={14} />Download purified</span></a>}>
          <p className="text-sm font-medium">{p.label} · {p.ms} ms</p>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">{[["PSNR", `${p.metrics.psnr_db} dB`], ["SSIM", p.metrics.ssim], ["Noise σ", `${p.metrics.noise_before} → ${p.metrics.noise_after}`], ["Sharpness", `${p.metrics.sharpness_before} → ${p.metrics.sharpness_after}`]].map(([k, v]) => <div key={k as string} className="rounded bg-slate-50 p-2"><dt className="text-xs text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          <p className="mt-2 text-xs text-slate-500">{p.note}</p></Card>}
      </div></div>
    <Card title="Original vs processed image"><Compare id={r.id} hasPurified={r.has_purified} /></Card>
    {pr && <Card title="AI prediction (demo model)" tip="Original input vs purified input through the same model.">
      {pr.original.available ? (<><p className="mb-3 text-sm text-slate-600">Model: {pr.original.model} · {pr.original.ms} ms (original), {pr.defended.ms} ms (purified){pr.top1_changed ? " · top-1 label changed after purification" : " · top-1 label unchanged"}</p>
        <div className="grid gap-4 md:grid-cols-2"><div className="h-64"><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-20} height={60} textAnchor="end" /><YAxis unit="%" /><Tooltip /><Legend /><Bar dataKey="Original" fill="#18325a" /><Bar dataKey="Defended" fill="#2f7cf6" /></BarChart></ResponsiveContainer></div>
          <table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500"><th>#</th><th>Original</th><th>Purified (defended)</th></tr></thead><tbody>{pr.original.top.map((t: any, i: number) => <tr key={i} className="border-t"><td>{i + 1}</td><td>{t.label} ({(t.confidence * 100).toFixed(1)}%)</td><td>{pr.defended.top[i].label} ({(pr.defended.top[i].confidence * 100).toFixed(1)}%)</td></tr>)}</tbody></table></div>
        {r.stability && <p className="mt-3 text-sm">Quick stability check: top-1 unchanged for {Math.round(r.stability.agreement * 3)}/3 transforms ({r.stability.variants.map((v: any) => `${v.name}: ${v.same_as_clean ? "same" : v.label}`).join("; ")}).</p>}</>)
        : <ErrorBox msg={pr.original.error} />}</Card>}
    <Card title="Guardrails"><p className="text-sm text-slate-600">{g.validated}.</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{g.warnings.map((w: string) => <li key={w} className="text-amber-700">{w}</li>)}{g.static.map((w: string) => <li key={w} className="text-slate-600">{w}</li>)}</ul></Card>
  </div>);
}
