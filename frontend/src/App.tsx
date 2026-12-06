import { useState } from "react";
import { LayoutDashboard, ScanSearch, Wand2, Workflow, FlaskConical, BarChart3, GitCompare, History as Hist, Info, Menu, ShieldCheck } from "lucide-react";
import { Overview, Analyze, Comparison, Robustness, Analytics, History, About } from "./pages";

const NAV: [string, string, any][] = [["overview", "Overview", LayoutDashboard], ["screening", "Image screening", ScanSearch], ["purification", "Image purification", Wand2], ["pipeline", "Defense pipeline", Workflow],
  ["comparison", "Comparison", GitCompare], ["robustness", "Robustness & attacks", FlaskConical], ["analytics", "Model analytics", BarChart3], ["history", "History & logs", Hist], ["about", "Project info", Info]];

export default function App() {
  const [page, setPage] = useState("overview"); const [open, setOpen] = useState(false);
  const go = (p: string) => { setPage(p); setOpen(false); };
  const view: any = { overview: <Overview go={go} />, comparison: <Comparison />, robustness: <Robustness />, analytics: <Analytics />, history: <History />, about: <About />,
    screening: <Analyze key="s" mode="screen" title="Image screening" blurb="Upload a medical image to compute an experimental anomaly score from measurable image statistics. This is not proof of an adversarial attack." />,
    purification: <Analyze key="p" mode="purify" title="Image purification" blurb="Apply a real filter, compare before and after, review quality changes and download the purified image. Purification does not remove every adversarial attack." />,
    pipeline: <Analyze key="f" mode="full" title="Complete defense pipeline" blurb="Runs all five layers: screening, purification, model evaluation, guardrails and logging. Predictions come from a demo ImageNet model, not a medical model." /> };
  return (<div className="min-h-screen lg:flex">
    <aside className={`${open ? "block" : "hidden"} fixed inset-y-0 left-0 z-40 w-64 bg-navy-900 p-4 text-slate-200 lg:static lg:block`}>
      <div className="mb-6 flex items-center gap-2 text-white"><ShieldCheck className="text-accent" /><div><div className="font-semibold leading-none">MedGuard</div><div className="text-xs text-slate-400">Medical AI defense prototype</div></div></div>
      <nav className="space-y-1">{NAV.map(([k, l, I]) => <button key={k} onClick={() => go(k)} aria-current={page === k} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${page === k ? "bg-accent text-white" : "hover:bg-navy-700"}`}><I size={17} />{l}</button>)}</nav>
      <p className="mt-6 rounded-lg bg-navy-800 p-3 text-xs text-slate-400">Academic prototype. Not for clinical use.</p></aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-navy-900 px-4 py-3 text-white"><button className="lg:hidden" aria-label="Toggle menu" onClick={() => setOpen(!open)}><Menu /></button>
        <h1 className="text-lg font-semibold">{NAV.find((n) => n[0] === page)?.[1]}</h1><span className="ml-auto hidden text-xs text-slate-400 sm:block">Adversarial attack detection · purification · robustness</span></header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6">{view[page]}</main></div></div>);
}
