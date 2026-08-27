import { AIChatBox, type Message } from "@/components/AIChatBox";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import {
  Activity, AlertTriangle, ArrowLeft, Bot, Braces, CheckCircle2, ChevronRight, CircleDot, ClipboardCheck,
  Database, FileText, Gauge, Globe2, Grid2X2, HardDrive, KeyRound, Laptop, LineChart, ListFilter,
  LockKeyhole, Network, Radar, Search, Settings2, ShieldAlert, ShieldCheck, TerminalSquare, UserCog,
  UsersRound, Wifi, Wrench, XCircle,
} from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { startLogin } from "@/const";

type DemoRole = "Admin" | "SOC Analyst";
const navItems = [
  { href: "/", label: "Dashboard", icon: Grid2X2 },
  { href: "/alerts", label: "Alerts", icon: ShieldAlert },
  { href: "/incidents", label: "Incidents", icon: ClipboardCheck },
  { href: "/investigations", label: "Investigations", icon: Search },
  { href: "/endpoints", label: "Endpoints", icon: Laptop },
  { href: "/network", label: "Network", icon: Network },
  { href: "/intelligence", label: "Threat Intelligence", icon: Radar },
  { href: "/mitre", label: "MITRE ATT&CK", icon: KeyRound },
  { href: "/mcp-tools", label: "MCP Tools", icon: Braces },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

const severityStyles: Record<string, string> = {
  Critical: "border-red-300/45 bg-red-400/12 text-red-100",
  High: "border-orange-300/40 bg-orange-300/10 text-orange-100",
  Medium: "border-amber-200/35 bg-amber-200/10 text-amber-100",
  Low: "border-cyan-200/30 bg-cyan-300/8 text-cyan-100",
};

const statusStyles: Record<string, string> = {
  Open: "border-red-300/30 bg-red-300/10 text-red-100",
  Investigating: "border-sky-300/30 bg-sky-300/10 text-sky-100",
  Closed: "border-slate-300/30 bg-slate-300/10 text-slate-200",
  New: "border-blue-300/30 bg-blue-300/10 text-blue-100",
  Contained: "border-teal-300/30 bg-teal-300/10 text-teal-100",
  Resolved: "border-emerald-300/30 bg-emerald-300/10 text-emerald-100",
  Online: "border-emerald-300/30 bg-emerald-300/10 text-emerald-100",
  Isolated: "border-orange-300/30 bg-orange-300/10 text-orange-100",
};

function stamp(value?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}

function SeverityBadge({ value }: { value: string }) {
  return <span className={cn("inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.13em]", severityStyles[value] ?? severityStyles.Low)}>{value}</span>;
}

function StatusBadge({ value }: { value: string }) {
  return <span className={cn("inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.13em]", statusStyles[value] ?? statusStyles.Closed)}>{value}</span>;
}

function Frame({ children, className, title, eyebrow, action }: { children: React.ReactNode; className?: string; title?: string; eyebrow?: string; action?: React.ReactNode }) {
  return <section className={cn("blueprint-frame rounded-sm", className)}>
    {(title || eyebrow) && <header className="mb-4 flex items-start justify-between gap-3 border-b border-white/10 pb-3">
      <div>
        {eyebrow && <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.23em] text-sky-300/80">{eyebrow}</p>}
        {title && <h2 className="text-sm font-semibold tracking-[0.04em] text-white">{title}</h2>}
      </div>
      {action}
    </header>}
    {children}
  </section>;
}

function Metric({ label, value, icon: Icon, tone = "blue", detail }: { label: string; value: string | number; icon: React.ElementType; tone?: "blue" | "red" | "orange" | "cyan" | "teal"; detail?: string }) {
  const tones = { blue: "text-sky-200 bg-sky-300/10 border-sky-200/25", red: "text-red-200 bg-red-300/10 border-red-200/25", orange: "text-orange-200 bg-orange-300/10 border-orange-200/25", cyan: "text-cyan-200 bg-cyan-300/10 border-cyan-200/25", teal: "text-teal-200 bg-teal-300/10 border-teal-200/25" };
  return <Frame className="relative overflow-hidden p-4">
    <span className="absolute right-3 top-3 text-[8px] font-bold tracking-[0.2em] text-white/25">METRIC</span>
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-300">{label}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-white">{value}</p>
        {detail && <p className="mt-1 text-[10px] text-slate-400">{detail}</p>}
      </div>
      <div className={cn("grid size-9 place-items-center border", tones[tone])}><Icon className="size-4" /></div>
    </div>
  </Frame>;
}

function LoadingBlock({ label = "Retrieving mock telemetry" }: { label?: string }) {
  return <div className="flex min-h-36 items-center justify-center border border-dashed border-white/20 bg-slate-950/20 text-xs text-slate-400"><Activity className="mr-2 size-4 animate-pulse text-sky-300" />{label}…</div>;
}

function ErrorBlock({ message }: { message: string }) {
  return <div className="rounded-sm border border-red-300/30 bg-red-400/10 p-4 text-sm text-red-100"><AlertTriangle className="mr-2 inline size-4" />{message}</div>;
}

function Login({ onLogin }: { onLogin: (role: DemoRole) => void }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="blueprint-page grid min-h-screen place-items-center"><LoadingBlock label="Checking secure session" /></main>;
  return <main className="blueprint-page grid min-h-screen place-items-center p-4">
    <div className="absolute left-5 top-5 flex items-center gap-3"><NexusMark /><span className="text-sm font-semibold tracking-[0.13em] text-white">SOC NEXUS</span></div>
    <Frame className="w-full max-w-md p-7" eyebrow="Secure analyst workspace" title="Sign in to the command surface">
      <p className="mb-6 text-sm leading-6 text-slate-300">Choose a demonstration role to enter the mock SOC. The workflow uses realistic security evidence, but does not contact or modify external systems.</p>
      {user ? <Button onClick={() => onLogin(user.role === "admin" ? "Admin" : "SOC Analyst")} className="mb-3 h-12 w-full rounded-sm bg-sky-300 text-slate-950 hover:bg-sky-200"><LockKeyhole className="mr-2 size-4" />Continue as signed-in {user.role === "admin" ? "Admin" : "SOC Analyst"}</Button> : <Button onClick={() => startLogin()} className="mb-3 h-12 w-full rounded-sm bg-sky-300 text-slate-950 hover:bg-sky-200"><LockKeyhole className="mr-2 size-4" />Sign in securely</Button>}
      <p className="mb-3 text-center text-[10px] font-bold uppercase tracking-[0.17em] text-slate-500">or launch a local demo role</p>
      <div className="space-y-3">
        <Button onClick={() => onLogin("SOC Analyst")} className="h-12 w-full rounded-sm bg-sky-300 text-slate-950 hover:bg-sky-200"><ShieldCheck className="mr-2 size-4" />Continue as SOC Analyst</Button>
        <Button onClick={() => onLogin("Admin")} variant="outline" className="h-12 w-full rounded-sm border-white/30 bg-white/5 text-white hover:bg-white/10 hover:text-white"><UserCog className="mr-2 size-4" />Continue as Admin</Button>
      </div>
      <div className="mt-6 border-t border-white/10 pt-4 text-[11px] leading-5 text-slate-400"><LockKeyhole className="mr-1 inline size-3" />Actions remain simulation-only. Admin controls configuration; analysts investigate, create incidents, generate reports, and approve simulated responses.</div>
    </Frame>
  </main>;
}

function NexusMark() {
  return <div className="relative grid size-8 place-items-center border border-sky-200/70 bg-sky-300/10 text-sky-100"><span className="absolute inset-1 border border-sky-200/25" /><ShieldAlert className="size-4" /></div>;
}

function Dashboard({ go }: { go: (path: string) => void }) {
  const query = trpc.soc.dashboard.useQuery();
  if (query.isLoading) return <LoadingBlock label="Calculating SOC posture" />;
  if (query.error || !query.data) return <ErrorBlock message={query.error?.message ?? "Dashboard data is unavailable."} />;
  const data = query.data;
  const chartColors = ["#f87171", "#fb923c", "#facc15", "#67e8f9"];
  return <div className="space-y-5">
    <PageHeading eyebrow="Operations overview" title="Security command surface" description="A concise, correlated view of mock SIEM, endpoint, network, intelligence, and ATT&CK evidence." action={<Button onClick={() => go("/alerts/1024")} className="blueprint-button">Open priority alert <ChevronRight className="ml-1 size-4" /></Button>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Metric label="Total alerts" value={data.metrics.totalAlerts} icon={ShieldAlert} detail="Across all sources" />
      <Metric label="Critical queue" value={data.metrics.critical} icon={AlertTriangle} tone="red" detail="Needs analyst attention" />
      <Metric label="High severity" value={data.metrics.high} icon={CircleDot} tone="orange" detail="Evidence being correlated" />
      <Metric label="Active incidents" value={data.metrics.activeIncidents} icon={ClipboardCheck} tone="cyan" detail="New through contained" />
      <Metric label="Investigations" value={data.metrics.investigations} icon={Search} tone="teal" detail="Human-led enrichment" />
      <Metric label="Endpoints at risk" value={data.metrics.endpointsAtRisk} icon={Laptop} tone="orange" detail="High or critical posture" />
    </div>
    <div className="grid gap-5 xl:grid-cols-5">
      <Frame className="p-4 xl:col-span-3" eyebrow="Alert telemetry" title="Alerts observed over time" action={<span className="text-[10px] uppercase tracking-[0.15em] text-slate-400">Last 6h</span>}>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.alertTrend} margin={{ left: -20, right: 4, top: 8 }}><defs><linearGradient id="alertFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#7dd3fc" stopOpacity={0.45} /><stop offset="100%" stopColor="#7dd3fc" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="#ffffff" strokeOpacity={0.08} vertical={false} /><XAxis dataKey="time" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: "#06152e", border: "1px solid rgba(186,230,253,.35)", fontSize: 12 }} /><Area type="monotone" dataKey="alerts" stroke="#7dd3fc" strokeWidth={2} fill="url(#alertFill)" /></AreaChart></ResponsiveContainer></div>
      </Frame>
      <Frame className="p-4 xl:col-span-2" eyebrow="Distribution" title="Alerts by severity">
        <div className="flex h-56 items-center"><ResponsiveContainer width="56%" height="100%"><PieChart><Pie data={data.severityCounts} dataKey="value" nameKey="severity" innerRadius={50} outerRadius={76} paddingAngle={3} stroke="none">{data.severityCounts.map((entry, index) => <Cell key={entry.severity} fill={chartColors[index]} />)}</Pie><Tooltip contentStyle={{ background: "#06152e", border: "1px solid rgba(186,230,253,.35)", fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="space-y-3">{data.severityCounts.map((item, index) => <div key={item.severity} className="flex items-center gap-2 text-xs"><span className="size-2" style={{ background: chartColors[index] }} /><span className="text-slate-300">{item.severity}</span><strong className="ml-auto text-white">{item.value}</strong></div>)}</div></div>
      </Frame>
    </div>
    <div className="grid gap-5 xl:grid-cols-3">
      <Frame className="p-4 xl:col-span-2" eyebrow="Triage queue" title="Recent alerts" action={<button onClick={() => go("/alerts")} className="text-[10px] font-bold uppercase tracking-[0.15em] text-sky-300 hover:text-white">View all</button>}><AlertTable alerts={data.recentAlerts} onOpen={(id) => go(`/alerts/${id}`)} /></Frame>
      <Frame className="p-4" eyebrow="Connector state" title="Evidence fabric">
        <div className="space-y-3">{data.connectorStatus.map((connector) => <div key={connector.name} className="flex items-center gap-3 border-b border-white/8 pb-3 last:border-0 last:pb-0"><span className="grid size-7 place-items-center border border-white/15 bg-white/5"><Database className="size-3 text-sky-200" /></span><div className="min-w-0 flex-1"><p className="text-xs font-medium text-white">{connector.name}</p><p className="truncate text-[10px] text-slate-400">{connector.detail}</p></div><span className={cn("size-1.5 rounded-full", connector.status === "Connected" ? "bg-emerald-300" : "bg-sky-300")} title={connector.status} /></div>)}</div>
      </Frame>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <Frame className="p-4" eyebrow="Pipeline split" title="Alert sources"><div className="h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.sourceCounts} margin={{ left: -20, top: 6 }}><CartesianGrid stroke="#ffffff" strokeOpacity={0.08} vertical={false} /><XAxis dataKey="source" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: "rgba(125,211,252,.08)" }} contentStyle={{ background: "#06152e", border: "1px solid rgba(186,230,253,.35)", fontSize: 12 }} /><Bar dataKey="value" fill="#7dd3fc" radius={[1, 1, 0, 0]} /></BarChart></ResponsiveContainer></div></Frame>
      <Frame className="p-4" eyebrow="Technique mapping" title="Observed ATT&CK techniques"><div className="space-y-3">{data.techniqueCounts.map((item) => <button key={item.label} onClick={() => go("/mitre")} className="flex w-full items-center gap-3 border-b border-white/8 pb-3 text-left last:border-0"><span className="grid size-7 place-items-center border border-sky-200/25 bg-sky-300/10 text-[9px] font-bold text-sky-100">{item.value}</span><div className="min-w-0"><p className="text-xs font-semibold text-white">{item.label}</p><p className="truncate text-[10px] text-slate-400">{item.name}</p></div><ChevronRight className="ml-auto size-3 text-slate-400" /></button>)}</div></Frame>
    </div>
  </div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-5 md:flex-row md:items-end"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-sky-300">{eyebrow}</p><h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{description}</p></div>{action}</div>;
}

function AlertTable({ alerts, onOpen }: { alerts: Array<any>; onOpen: (id: number) => void }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[670px] text-left"><thead><tr className="text-[9px] uppercase tracking-[0.16em] text-slate-400"><th className="pb-3 font-medium">Alert</th><th className="pb-3 font-medium">Severity</th><th className="pb-3 font-medium">Source / host</th><th className="pb-3 font-medium">Observed</th><th className="pb-3 font-medium">Status</th><th className="pb-3" /></tr></thead><tbody>{alerts.map((alert) => <tr key={alert.id} className="border-t border-white/8 text-xs transition-colors hover:bg-white/[0.035]"><td className="py-3"><button className="font-semibold text-sky-100 hover:text-white" onClick={() => onOpen(alert.id)}>#{alert.id}</button><p className="mt-1 max-w-[240px] truncate text-[10px] text-slate-400">{alert.description}</p></td><td className="py-3"><SeverityBadge value={alert.severity} /></td><td className="py-3"><p className="font-medium text-white">{alert.source}</p><p className="mt-1 text-[10px] text-slate-400">{alert.host}</p></td><td className="py-3 text-slate-300">{stamp(alert.timestamp)}</td><td className="py-3"><StatusBadge value={alert.status} /></td><td className="py-3 text-right"><button onClick={() => onOpen(alert.id)} aria-label={`Open alert ${alert.id}`} className="text-sky-300 hover:text-white"><ChevronRight className="size-4" /></button></td></tr>)}</tbody></table></div>;
}

function Alerts({ go }: { go: (path: string) => void }) {
  const [filters, setFilters] = useState({ severity: "All" as const, source: "All" as const, status: "All" as const, search: "" });
  const query = trpc.soc.alerts.useQuery(filters);
  return <div className="space-y-5"><PageHeading eyebrow="Detection management" title="Alert queue" description="Filter mock alerts by severity, source, workflow status, or a host, IP, and alert ID search." /><Frame className="p-4" title="Triage filters" eyebrow="Focused queue"><div className="grid gap-3 md:grid-cols-4"><Input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search host, IP, or ID" className="rounded-sm border-white/20 bg-white/5 text-white placeholder:text-slate-500" />
  <Selector value={filters.severity} setValue={(value) => setFilters({ ...filters, severity: value as any })} label="Severity" values={["All", "Critical", "High", "Medium", "Low"]} />
  <Selector value={filters.source} setValue={(value) => setFilters({ ...filters, source: value as any })} label="Source" values={["All", "Wazuh", "Zeek", "Velociraptor"]} />
  <Selector value={filters.status} setValue={(value) => setFilters({ ...filters, status: value as any })} label="Status" values={["All", "Open", "Investigating", "Closed"]} />
  </div></Frame><Frame className="p-4" title={`${query.data?.length ?? 0} matching alerts`} eyebrow="Alert records">{query.isLoading ? <LoadingBlock /> : query.error ? <ErrorBlock message={query.error.message} /> : <AlertTable alerts={query.data ?? []} onOpen={(id) => go(`/alerts/${id}`)} />}</Frame></div>;
}

function Selector({ value, setValue, label, values }: { value: string; setValue: (value: string) => void; label: string; values: string[] }) {
  return <Select value={value} onValueChange={setValue}><SelectTrigger className="rounded-sm border-white/20 bg-white/5 text-white"><SelectValue placeholder={label} /></SelectTrigger><SelectContent>{values.map((option) => <SelectItem key={option} value={option}>{option === "All" ? `All ${label.toLowerCase()} levels` : option}</SelectItem>)}</SelectContent></Select>;
}

function AlertDetail({ alertId, go, role }: { alertId: number; go: (path: string) => void; role: DemoRole }) {
  const query = trpc.soc.alert.useQuery({ alertId });
  const investigation = trpc.soc.investigate.useMutation();
  const createIncident = trpc.soc.createIncident.useMutation();
  const [result, setResult] = useState<any>();
  const [notice, setNotice] = useState("");
  if (query.isLoading) return <LoadingBlock label="Loading alert evidence" />;
  if (query.error || !query.data) return <ErrorBlock message={query.error?.message ?? "Alert details are unavailable."} />;
  const data = query.data;
  const runInvestigation = async () => { try { const output = await investigation.mutateAsync({ alertId }); setResult(output); setNotice("MCP enrichment sequence completed and recorded."); } catch (error: any) { setNotice(error.message); } };
  const makeIncident = async () => { try { const incident = await createIncident.mutateAsync({ alertId, assignedAnalyst: role === "Admin" ? "Admin user" : "SOC Analyst" }); setNotice(`${incident.id} is available in Incident Management.`); } catch (error: any) { setNotice(error.message); } };
  return <div className="space-y-5"><button onClick={() => go("/alerts")} className="flex items-center gap-2 text-xs font-semibold text-sky-300 hover:text-white"><ArrowLeft className="size-3" />Back to alerts</button><PageHeading eyebrow={`Alert #${data.alert.id} · ${data.alert.source}`} title={data.alert.description} description={`Observed on ${data.alert.host}. The linked evidence shown here is entirely mock-first and safe to explore.`} action={<div className="flex gap-2"><Button onClick={makeIncident} variant="outline" className="rounded-sm border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white">Create incident</Button><Button onClick={runInvestigation} disabled={investigation.isPending} className="blueprint-button"><Search className="mr-2 size-4" />{investigation.isPending ? "Investigating…" : "Investigate"}</Button></div>} />
    {notice && <div className="border border-sky-200/20 bg-sky-300/10 p-3 text-sm text-sky-50"><CheckCircle2 className="mr-2 inline size-4" />{notice}</div>}
    <div className="grid gap-5 xl:grid-cols-3"><Frame className="p-4 xl:col-span-2" title="Alert information" eyebrow="Detection evidence"><dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{[["Severity", <SeverityBadge value={data.alert.severity} />], ["Workflow status", <StatusBadge value={data.alert.status} />], ["Host", data.alert.host], ["Source", data.alert.source], ["Source IP", data.alert.sourceIp], ["Destination IP", data.alert.destinationIp], ["Domain", data.alert.domain ?? "None"], ["File hash", data.alert.hash ?? "None"]].map(([label, value]) => <div key={String(label)}><dt className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">{label}</dt><dd className="mt-1 text-sm text-white">{value as React.ReactNode}</dd></div>)}</dl></Frame><Frame className="p-4" title="MITRE mapping" eyebrow="Technique"><p className="font-semibold text-sky-100">{data.technique?.id ?? "Unmapped"}</p><p className="mt-1 text-lg text-white">{data.technique?.name ?? "No technique"}</p><p className="mt-3 text-xs leading-5 text-slate-300">{data.technique?.description}</p><p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-300">{data.technique?.tactic}</p></Frame></div>
    <div className="grid gap-5 xl:grid-cols-2"><Frame className="p-4" title="Endpoint context" eyebrow="Velociraptor mock"><div className="space-y-3"><div className="flex justify-between text-xs"><span className="text-slate-400">Hostname</span><strong className="text-white">{data.endpoint?.hostname}</strong></div><div className="flex justify-between text-xs"><span className="text-slate-400">Operating system</span><strong className="text-white">{data.endpoint?.operatingSystem}</strong></div><div className="flex justify-between text-xs"><span className="text-slate-400">Risk posture</span><SeverityBadge value={data.endpoint?.risk ?? "Low"} /></div><div className="border-t border-white/10 pt-3"><p className="mb-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Processes</p>{data.endpoint?.processes.map((process: any) => <div key={process.pid} className="mb-2 flex items-center justify-between text-xs"><span className="text-slate-200">{process.name}<small className="ml-2 text-slate-500">PID {process.pid}</small></span><StatusBadge value={process.risk} /></div>)}</div></div></Frame><Frame className="p-4" title="Linked network traffic" eyebrow="Zeek mock"><div className="space-y-3">{data.connections.map((connection: any) => <div key={connection.id} className="border-b border-white/10 pb-3 last:border-0"><div className="flex justify-between gap-2"><p className="font-mono text-xs text-white">{connection.sourceIp} → {connection.destinationIp}</p><SeverityBadge value={connection.risk} /></div><p className="mt-1 text-[10px] text-slate-400">{connection.protocol}/{connection.port} · {connection.domain ?? "No domain"} · {stamp(connection.timestamp)}</p></div>)}</div></Frame></div>
    <Frame className="p-4" title="Investigation timeline" eyebrow="Correlated activity"><div className="grid gap-3 md:grid-cols-3">{data.timeline.map((event: any) => <div key={event.time} className="border-l border-sky-300/50 pl-3"><p className="text-[10px] font-bold text-sky-300">{event.time}</p><p className="mt-1 text-xs font-semibold text-white">{event.title}</p><p className="mt-1 text-[11px] leading-5 text-slate-400">{event.detail}</p></div>)}</div></Frame>
    {result && <InvestigationResult result={result} />}
  </div>;
}

function InvestigationResult({ result }: { result: any }) {
  return <div className="space-y-5"><Frame className="border-sky-200/35 bg-sky-300/[0.07] p-5" eyebrow="MCP investigation complete" title="Correlated assessment"><p className="max-w-4xl text-sm leading-7 text-sky-50">{result.summary}</p><div className="mt-4 border-l-2 border-amber-200 pl-4"><p className="text-[9px] font-bold uppercase tracking-[0.17em] text-amber-200">Recommended response · approval required</p><p className="mt-1 text-sm text-white">{result.recommendation}</p></div></Frame><Frame className="p-4" title="MCP enrichment sequence" eyebrow="Evidence chain"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{result.steps.map((step: any, index: number) => <div key={step.tool} className="border border-white/10 bg-slate-950/25 p-3"><div className="flex items-center gap-2"><span className="grid size-5 place-items-center border border-sky-200/30 text-[9px] font-bold text-sky-100">{index + 1}</span><p className="text-xs font-semibold text-white">{step.tool}</p></div><p className="mt-3 text-[11px] leading-5 text-slate-300">{step.finding}</p></div>)}</div></Frame></div>;
}

function ThreatIntelligence() {
  const [kind, setKind] = useState<"IP" | "Domain" | "Hash">("IP");
  const [value, setValue] = useState("185.220.101.17");
  const lookup = trpc.soc.threatLookup.useMutation();
  const check = () => lookup.mutate({ kind, value });
  return <div className="space-y-5"><PageHeading eyebrow="Threat intelligence" title="Indicator enrichment" description="Check an IP address, domain, or file hash through the VirusTotal mock-first connector. Real credentials are never exposed to the interface." /><Frame className="p-5" title="Reputation lookup" eyebrow="VirusTotal mock fallback"><div className="grid gap-3 md:grid-cols-[170px_1fr_auto]"><Selector value={kind} setValue={(next) => setKind(next as any)} label="Type" values={["IP", "Domain", "Hash"]} /><Input value={value} onChange={(event) => setValue(event.target.value)} className="rounded-sm border-white/20 bg-white/5 text-white placeholder:text-slate-500" placeholder="Enter an indicator" /><Button onClick={check} disabled={lookup.isPending} className="blueprint-button">{lookup.isPending ? "Checking…" : `Check ${kind}`}</Button></div></Frame>
  {lookup.error && <ErrorBlock message={lookup.error.message} />}{lookup.data && <div className="grid gap-5 lg:grid-cols-3"><Frame className="p-5 lg:col-span-1" eyebrow="Assessment" title={lookup.data.indicator}><SeverityBadge value={lookup.data.verdict === "Malicious" ? "Critical" : lookup.data.verdict === "Suspicious" ? "Medium" : "Low"} /><p className="mt-4 text-3xl font-semibold text-white">{lookup.data.verdict}</p><p className="mt-1 text-xs text-slate-400">{lookup.data.source}</p><div className="mt-5 grid grid-cols-2 gap-3"><div className="border border-white/10 p-3"><p className="text-[9px] uppercase tracking-[0.15em] text-slate-400">Detections</p><p className="mt-1 text-xl text-white">{lookup.data.detections}</p></div><div className="border border-white/10 p-3"><p className="text-[9px] uppercase tracking-[0.15em] text-slate-400">Confidence</p><p className="mt-1 text-xl text-white">{lookup.data.confidence}%</p></div></div></Frame><Frame className="p-5 lg:col-span-2" eyebrow="Correlated context" title="Related information"><div className="space-y-3">{lookup.data.related.map((item) => <div key={item} className="flex gap-3 border-b border-white/10 pb-3 text-sm text-slate-200 last:border-0"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-300" />{item}</div>)}</div></Frame></div>}</div>;
}

function Endpoints() {
  const query = trpc.soc.endpoints.useQuery({});
  const [selected, setSelected] = useState<string>();
  const endpoint = useMemo(() => query.data?.find((item) => item.hostname === selected) ?? query.data?.[0], [query.data, selected]);
  return <div className="space-y-5"><PageHeading eyebrow="Endpoint investigation" title="Host telemetry" description="Explore realistic Velociraptor-style endpoint information, including processes, connections, logged-in users, and recent events." />{query.isLoading ? <LoadingBlock /> : query.error ? <ErrorBlock message={query.error.message} /> : <div className="grid gap-5 xl:grid-cols-[1.05fr_1.4fr]"><Frame className="p-3" title="Observed endpoints" eyebrow="Endpoint inventory"><div className="space-y-2">{query.data?.map((item) => <button onClick={() => setSelected(item.hostname)} className={cn("w-full border p-3 text-left transition-colors", endpoint?.hostname === item.hostname ? "border-sky-200/50 bg-sky-300/10" : "border-white/10 hover:bg-white/5")} key={item.hostname}><div className="flex items-center justify-between"><p className="text-sm font-semibold text-white">{item.hostname}</p><SeverityBadge value={item.risk} /></div><p className="mt-1 text-xs text-slate-400">{item.ip} · {item.operatingSystem}</p></button>)}</div></Frame>{endpoint && <Frame className="p-5" title={endpoint.hostname} eyebrow="Host detail"><div className="grid gap-4 border-b border-white/10 pb-4 sm:grid-cols-3"><MiniFact label="IP address" value={endpoint.ip} /><MiniFact label="Status" value={<StatusBadge value={endpoint.status} />} /><MiniFact label="Last seen" value={stamp(endpoint.lastSeen)} /></div><div className="mt-5 grid gap-5 lg:grid-cols-2"><div><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">Running processes</p><div className="space-y-2">{endpoint.processes.map((process) => <div className="border border-white/10 bg-slate-950/25 p-3" key={process.pid}><div className="flex justify-between gap-3"><p className="text-xs font-semibold text-white">{process.name}<span className="ml-2 font-mono text-[10px] text-slate-500">{process.pid}</span></p><StatusBadge value={process.risk} /></div><p className="mt-1 truncate font-mono text-[10px] text-slate-400">{process.path}</p></div>)}</div></div><div><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">Users & events</p><p className="mb-3 text-xs text-slate-200">{endpoint.users.join(", ")}</p>{endpoint.events.map((event) => <div key={event.time} className="mb-3 border-l border-sky-300/50 pl-3"><p className="text-[10px] text-sky-300">{event.time}</p><p className="text-xs text-white">{event.title}</p><p className="mt-1 text-[10px] leading-4 text-slate-400">{event.detail}</p></div>)}</div></div></Frame>}</div>}</div>;
}

function MiniFact({ label, value }: { label: string; value: React.ReactNode }) { return <div><p className="text-[9px] uppercase tracking-[0.15em] text-slate-400">{label}</p><div className="mt-1 text-sm text-white">{value}</div></div>; }

function NetworkPage() {
  const [risk, setRisk] = useState("All");
  const query = trpc.soc.network.useQuery({ risk: risk as any });
  return <div className="space-y-5"><PageHeading eyebrow="Network investigation" title="Connection telemetry" description="Search concise Zeek-style mock network records and prioritize connections by assessed risk." action={<div className="w-44"><Selector value={risk} setValue={setRisk} label="Risk" values={["All", "Critical", "High", "Medium", "Low"]} /></div>} /><Frame className="p-4" title="Observed network events" eyebrow="Zeek mock fallback">{query.isLoading ? <LoadingBlock /> : query.error ? <ErrorBlock message={query.error.message} /> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead><tr className="text-[9px] uppercase tracking-[0.15em] text-slate-400"><th className="pb-3">Time</th><th className="pb-3">Source</th><th className="pb-3">Destination</th><th className="pb-3">Protocol</th><th className="pb-3">Status</th><th className="pb-3">Risk</th></tr></thead><tbody>{query.data?.map((connection) => <tr key={connection.id} className="border-t border-white/8 text-xs"><td className="py-3 text-slate-300">{stamp(connection.timestamp)}</td><td className="py-3 font-mono text-slate-100">{connection.sourceIp}<small className="ml-2 text-slate-500">{connection.host}</small></td><td className="py-3 font-mono text-slate-100">{connection.destinationIp}<small className="ml-2 text-slate-500">{connection.domain}</small></td><td className="py-3 text-slate-300">{connection.protocol}/{connection.port}</td><td className="py-3"><StatusBadge value={connection.status} /></td><td className="py-3"><SeverityBadge value={connection.risk} /></td></tr>)}</tbody></table></div>}</Frame></div>;
}

function MitrePage() {
  const query = trpc.soc.techniques.useQuery();
  return <div className="space-y-5"><PageHeading eyebrow="ATT&CK knowledge base" title="Technique mapping" description="Review the mock techniques connected to investigations. Each relationship is visible, concise, and traceable to a related alert." /><div className="grid gap-4 md:grid-cols-2">{query.isLoading ? <LoadingBlock /> : query.error ? <ErrorBlock message={query.error.message} /> : query.data?.map((technique) => <Frame key={technique.id} className="p-5" eyebrow={technique.tactic} title={`${technique.id} · ${technique.name}`}><div className="mb-4 flex items-center justify-between"><SeverityBadge value={technique.severity} /><span className="text-[10px] text-slate-400">{technique.relatedAlerts.length} related alert{technique.relatedAlerts.length === 1 ? "" : "s"}</span></div><p className="text-sm leading-6 text-slate-300">{technique.description}</p><div className="mt-4 flex flex-wrap gap-2">{technique.relatedAlerts.map((id) => <span key={id} className="border border-sky-200/25 bg-sky-300/10 px-2 py-1 font-mono text-[10px] text-sky-100">#{id}</span>)}</div></Frame>)}</div></div>;
}

function Incidents({ role }: { role: DemoRole }) {
  const query = trpc.soc.incidents.useQuery();
  const utils = trpc.useUtils();
  const statusMutation = trpc.soc.updateIncidentStatus.useMutation({ onSuccess: () => utils.soc.incidents.invalidate() });
  const responseMutation = trpc.soc.approveResponse.useMutation({ onSuccess: () => utils.soc.incidents.invalidate() });
  const [notice, setNotice] = useState("");
  const update = async (id: string, status: any) => { try { await statusMutation.mutateAsync({ incidentId: id, status }); setNotice(`${id} moved to ${status}.`); } catch (error: any) { setNotice(error.message); } };
  const approve = async (id: string, action = "Isolate endpoint") => { try { const result = await responseMutation.mutateAsync({ incidentId: id, action }); setNotice(result.result); } catch (error: any) { setNotice(error.message); } };
  return <div className="space-y-5"><PageHeading eyebrow="Incident management" title="Containment lifecycle" description={`As ${role}, track New, Investigating, Contained, and Resolved cases. Response simulation always needs an explicit analyst approval.`} />{notice && <div className="border border-sky-200/20 bg-sky-300/10 p-3 text-sm text-sky-50">{notice}</div>}<div className="space-y-4">{query.isLoading ? <LoadingBlock /> : query.error ? <ErrorBlock message={query.error.message} /> : query.data?.map((incident) => <Frame key={incident.id} className="p-5"><div className="flex flex-col justify-between gap-4 xl:flex-row"><div><div className="flex flex-wrap items-center gap-2"><p className="font-mono text-xs text-sky-200">{incident.id}</p><SeverityBadge value={incident.severity} /><StatusBadge value={incident.status} /></div><h2 className="mt-2 text-lg font-semibold text-white">{incident.title}</h2><p className="mt-2 text-xs text-slate-400">Hosts: {incident.affectedHosts.join(", ")} · Alerts: {incident.relatedAlertIds.map((id) => `#${id}`).join(", ")} · Assigned: {incident.assignedAnalyst}</p></div><div className="flex flex-wrap items-center gap-2"><Selector value={incident.status} setValue={(status) => update(incident.id, status)} label="Lifecycle" values={["New", "Investigating", "Contained", "Resolved"]} />{incident.responseApproved ? <span className="inline-flex h-9 items-center border border-teal-300/30 bg-teal-300/10 px-3 text-xs text-teal-100"><CheckCircle2 className="mr-2 size-3" />{incident.responseAction} simulated</span> : <Button onClick={() => approve(incident.id, incident.responseAction ?? "Isolate endpoint")} disabled={responseMutation.isPending} className="blueprint-button"><ShieldCheck className="mr-2 size-3" />Approve response</Button>}</div></div></Frame>)}</div></div>;
}

function Investigations() {
  const assistant = trpc.soc.assistant.useMutation();
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: "I am the **SOC Nexus assistant**. I can correlate mock evidence and recommend actions, but I cannot execute any response. Choose a prompt or ask a question." }]);
  const send = async (message: string) => { setMessages((previous) => [...previous, { role: "user", content: message }]); try { const answer = await assistant.mutateAsync({ message }); setMessages((previous) => [...previous, { role: "assistant", content: `### ${answer.title}\n\n${answer.body}\n\n${answer.tools.length ? `*MCP tools used: ${answer.tools.join(" · ")}*` : ""}` }]); } catch (error: any) { setMessages((previous) => [...previous, { role: "assistant", content: `Unable to complete the request: ${error.message}` }]); } };
  return <div className="space-y-5"><PageHeading eyebrow="Guided investigation" title="SOC assistant" description="The assistant uses the same mock MCP evidence layer as the workspace. It can enrich, correlate, and recommend, but never autonomously performs a response action." /><div className="grid gap-5 xl:grid-cols-[1fr_1.8fr]"><Frame className="p-5" title="Safe operating rule" eyebrow="Human approval"><ShieldCheck className="mb-4 size-6 text-sky-300" /><p className="text-sm leading-7 text-slate-200">Assistant output is limited to findings, summaries, and response recommendations. The separate incident workflow requires an analyst to click <strong className="text-white">Approve response</strong> before a mock action can be simulated.</p><div className="mt-6 space-y-3">{["Get alert details", "Inspect endpoint evidence", "Check mock reputation", "Review network telemetry", "Map ATT&CK technique", "Recommend only"].map((item, index) => <div className="flex items-center gap-3 text-xs text-slate-300" key={item}><span className="grid size-5 place-items-center border border-white/20 text-[9px] text-sky-100">{index + 1}</span>{item}</div>)}</div></Frame><AIChatBox messages={messages} onSendMessage={send} isLoading={assistant.isPending} height="580px" placeholder="Ask about an alert, IP, host, technique, or incident…" emptyStateMessage="Ask the SOC assistant" suggestedPrompts={["Investigate alert 1024", "Is this IP malicious?", "What happened on WIN-CLIENT-01?", "What MITRE technique is involved?", "Summarize this incident"]} className="rounded-sm border-white/15 bg-[#061735]/95" /></div></div>;
}

function McpTools() {
  const query = trpc.soc.tools.useQuery();
  const test = trpc.soc.testTool.useMutation();
  const [output, setOutput] = useState<any>();
  const byConnector = useMemo(() => {
    const connectorNames = Array.from(new Set((query.data ?? []).map((tool) => tool.connector)));
    return connectorNames.map((connector) => [connector, (query.data ?? []).filter((tool) => tool.connector === connector)] as [string, any[]]);
  }, [query.data]);
  const invoke = async (toolId: string) => { try { setOutput(await test.mutateAsync({ toolId })); } catch (error: any) { setOutput({ ok: false, result: error.message }); } };
  return <div className="space-y-5"><PageHeading eyebrow="MCP integration layer" title="Available tools" description="Inspect the callable mock-first tools used by SOC Nexus. Each test runs a deterministic, safe mock result and never invokes a real response action." />{query.isLoading ? <LoadingBlock /> : query.error ? <ErrorBlock message={query.error.message} /> : <div className="grid gap-5 xl:grid-cols-[1.8fr_1fr]"><div className="space-y-4">{byConnector.map(([connector, tools]) => <Frame key={connector} className="p-4" title={connector} eyebrow="Connector module"><div className="divide-y divide-white/10">{tools.map((tool: any) => <div className="flex flex-col gap-3 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between" key={tool.id}><div><p className="font-mono text-xs font-semibold text-sky-100">{tool.name}</p><p className="mt-1 text-[11px] text-slate-400">{tool.description}</p></div><div className="flex items-center gap-3"><span className="text-[9px] font-bold uppercase tracking-[0.13em] text-sky-300">{tool.mode}</span><Button variant="outline" onClick={() => invoke(tool.id)} disabled={test.isPending} className="h-8 rounded-sm border-white/25 bg-white/5 px-3 text-xs text-white hover:bg-white/10 hover:text-white">Test</Button></div></div>)}</div></Frame>)}</div><Frame className="sticky top-4 h-fit p-4" title="Test output" eyebrow="Safe execution"><pre className="max-h-[520px] overflow-auto whitespace-pre-wrap break-words bg-slate-950/40 p-3 text-[11px] leading-5 text-sky-100">{output ? JSON.stringify(output, null, 2) : "Choose Test on a tool to view its mock result."}</pre></Frame></div>}</div>;
}

function Reports() {
  const incidents = trpc.soc.incidents.useQuery();
  const generate = trpc.soc.generateReport.useMutation();
  const [report, setReport] = useState<any>();
  const [incidentId, setIncidentId] = useState("INC-2026-014");
  const create = async () => { try { setReport(await generate.mutateAsync({ incidentId })); } catch (error: any) { setReport({ error: error.message }); } };
  const content = report?.content;
  return <div className="space-y-5"><PageHeading eyebrow="Incident reporting" title="SOC report builder" description="Generate a clean incident report from completed mock enrichment evidence and any approved simulated response result." action={<div className="flex gap-2"><div className="w-48"><Selector value={incidentId} setValue={setIncidentId} label="Incident" values={incidents.data?.map((item) => item.id) ?? [incidentId]} /></div><Button onClick={create} disabled={generate.isPending} className="blueprint-button"><FileText className="mr-2 size-4" />{generate.isPending ? "Generating…" : "Generate report"}</Button></div>} />{report?.error && <ErrorBlock message={report.error} />}{content ? <Frame className="p-6" eyebrow={`Report ${report.id} · ${stamp(report.generatedAt)}`} title={report.title}><div className="grid gap-6"><ReportSection label="Incident overview" content={content.overview} /><ReportSection label="Indicators of compromise" content={content.indicators.join(" · ")} mono /><ReportSection label="MITRE ATT&CK" content={content.mitre} /><ReportSection label="Threat intelligence results" content={content.intelligence} /><ReportSection label="Investigation timeline & evidence" content={content.timeline.map((item: any) => `${item.action}: ${item.finding}`).join("\n")} /><ReportSection label="Response actions" content={content.response} /><ReportSection label="Final conclusion" content={content.conclusion} /><ReportSection label="Recommendations" content={content.recommendation} /></div></Frame> : <Frame className="p-8 text-center" title="No report generated" eyebrow="Ready when you are"><FileText className="mx-auto mb-3 size-7 text-sky-300" /><p className="text-sm text-slate-300">Select an incident and generate the report after completing the investigation workflow.</p></Frame>}</div>;
}

function ReportSection({ label, content, mono }: { label: string; content: string; mono?: boolean }) { return <div className="border-l border-sky-300/50 pl-4"><p className="text-[10px] font-bold uppercase tracking-[0.17em] text-sky-300">{label}</p><p className={cn("mt-2 whitespace-pre-line text-sm leading-6 text-slate-200", mono && "font-mono text-xs")}>{content}</p></div>; }

function Settings({ role, canConfigure }: { role: DemoRole; canConfigure: boolean }) {
  const query = trpc.soc.settings.useQuery();
  const update = trpc.soc.setIntegrationMode.useMutation({ onSuccess: () => query.refetch() });
  const [message, setMessage] = useState("");
  const setMode = async (mode: "mock" | "real") => { if (!canConfigure) { setMessage("Integration changes require a securely signed-in Admin account. Demo roles keep the workspace in safe mock fallback mode."); return; } try { await update.mutateAsync({ mode }); setMessage(`Integration mode is now ${mode}. Configured real connectors are detected server-side; unavailable ones remain in mock fallback.`); } catch { setMessage("The integration update was not accepted. Confirm that the signed-in account has the Admin role."); } };
  return <div className="space-y-5"><PageHeading eyebrow="Workspace administration" title="Integration configuration" description="Mock mode is the safe default. In a connected deployment, only server-side credentials are used to detect and invoke real connectors; no keys are ever rendered in the browser." />{message && <div className="border border-sky-200/20 bg-sky-300/10 p-3 text-sm text-sky-50">{message}</div>}<div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]"><Frame className="p-5" title="Integration mode" eyebrow="Authenticated Admin control"><div className="grid gap-3 sm:grid-cols-2"><button disabled={!canConfigure} onClick={() => setMode("mock")} className={cn("border p-4 text-left disabled:cursor-not-allowed disabled:opacity-60", query.data?.mode === "mock" ? "border-sky-200/50 bg-sky-300/10" : "border-white/15 hover:bg-white/5")}><Wrench className="mb-3 size-5 text-sky-200" /><p className="font-semibold text-white">Mock</p><p className="mt-1 text-xs leading-5 text-slate-400">Realistic deterministic data. Runs without API keys and is ideal for student exploration.</p></button><button disabled={!canConfigure} onClick={() => setMode("real")} className={cn("border p-4 text-left disabled:cursor-not-allowed disabled:opacity-60", query.data?.mode === "real" ? "border-sky-200/50 bg-sky-300/10" : "border-white/15 hover:bg-white/5")}><Globe2 className="mb-3 size-5 text-sky-200" /><p className="font-semibold text-white">Real API</p><p className="mt-1 text-xs leading-5 text-slate-400">Only configured server-side connectors may be used; unavailable integrations fall back safely to mock data.</p></button></div>{!canConfigure && <p className="mt-3 text-[11px] leading-5 text-slate-400">Sign in with an Admin account to change this configuration. Demo roles may inspect, but not modify, integrations.</p>}</Frame><Frame className="p-5" title="Role capabilities" eyebrow={canConfigure ? role : `${role} demo`}><div className="space-y-3 text-xs text-slate-300">{["View alerts and evidence", "Investigate with MCP enrichment", "Create incidents and reports", "Approve simulated responses", "Change integration configuration"].map((item, index) => <div className="flex items-center justify-between" key={item}><span>{item}</span>{index === 4 ? canConfigure ? <CheckCircle2 className="size-4 text-emerald-300" /> : <XCircle className="size-4 text-slate-500" /> : <CheckCircle2 className="size-4 text-sky-300" />}</div>)}</div></Frame></div><Frame className="p-5" title="Connector inventory" eyebrow="Connection configuration"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{query.data?.connectors.map((connector) => <div className="border border-white/10 p-4" key={connector.name}><div className="flex items-center justify-between"><p className="text-sm font-semibold text-white">{connector.name}</p><span className={cn("size-2 rounded-full", connector.status === "Connected" ? "bg-emerald-300" : "bg-sky-300")} /></div><p className="mt-2 text-xs text-slate-400">{connector.detail}</p><p className="mt-3 text-[9px] font-bold uppercase tracking-[0.16em] text-sky-200">{connector.status}</p></div>)}</div></Frame></div>;
}

function AppShell({ role, logout, canConfigure }: { role: DemoRole; logout: () => void; canConfigure: boolean }) {
  const [location, setLocation] = useLocation();
  const go = (path: string) => setLocation(path);
  const match = location.match(/^\/alerts\/(\d+)$/);
  let content: React.ReactNode;
  if (match) content = <AlertDetail alertId={Number(match[1])} go={go} role={role} />;
  else if (location === "/alerts") content = <Alerts go={go} />;
  else if (location === "/incidents") content = <Incidents role={role} />;
  else if (location === "/investigations") content = <Investigations />;
  else if (location === "/endpoints") content = <Endpoints />;
  else if (location === "/network") content = <NetworkPage />;
  else if (location === "/intelligence") content = <ThreatIntelligence />;
  else if (location === "/mitre") content = <MitrePage />;
  else if (location === "/mcp-tools") content = <McpTools />;
  else if (location === "/reports") content = <Reports />;
  else if (location === "/settings") content = <Settings role={role} canConfigure={canConfigure} />;
  else content = <Dashboard go={go} />;
  return <div className="blueprint-page min-h-screen"><aside className="blueprint-sidebar fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/15 bg-[#041431]/95 p-4 md:flex"><div className="mb-8 flex items-center gap-3 px-2"><NexusMark /><div><p className="text-sm font-semibold tracking-[0.14em] text-white">SOC NEXUS</p><p className="mt-0.5 text-[9px] uppercase tracking-[0.17em] text-sky-300">Investigation platform</p></div></div><nav className="flex-1 space-y-1">{navItems.map(({ href, label, icon: Icon }) => <button onClick={() => go(href)} key={href} className={cn("group flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left text-xs transition-colors", (href === "/" ? location === "/" : location.startsWith(href)) ? "border-sky-200 bg-sky-300/10 text-white" : "border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100")}><Icon className="size-4" />{label}</button>)}</nav><div className="mt-4 border-t border-white/10 pt-4"><div className="flex items-center gap-3 px-2"><span className="grid size-8 place-items-center border border-sky-200/25 bg-sky-300/10 text-xs font-bold text-sky-100">{role === "Admin" ? "AD" : "SA"}</span><div className="min-w-0"><p className="truncate text-xs font-semibold text-white">Demo {role}</p><p className="text-[9px] uppercase tracking-[0.13em] text-slate-400">Mock workspace</p></div><button onClick={logout} className="ml-auto text-slate-400 hover:text-white" aria-label="Sign out"><ArrowLeft className="size-4" /></button></div></div></aside><div className="md:pl-64"><header className="sticky top-0 z-20 border-b border-white/15 bg-[#041431]/90 px-4 py-3 backdrop-blur md:px-7"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 md:hidden"><NexusMark /><span className="text-xs font-semibold tracking-[0.12em] text-white">SOC NEXUS</span></div><div className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-slate-400 md:flex"><Activity className="size-3 text-sky-300" />Environment / <span className="text-sky-200">Mock-first</span></div><div className="ml-auto flex items-center gap-3"><span className="hidden items-center gap-2 border border-sky-200/20 bg-sky-300/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-sky-100 sm:inline-flex"><span className="size-1.5 animate-pulse rounded-full bg-sky-200" />Telemetry active</span><span className="text-[10px] text-slate-400">{role}</span></div></div><div className="mt-3 flex gap-1 overflow-x-auto pb-1 md:hidden">{navItems.map((item) => <button key={item.href} onClick={() => go(item.href)} className={cn("whitespace-nowrap border px-2 py-1 text-[9px] uppercase tracking-[0.1em]", location === item.href ? "border-sky-200/45 bg-sky-300/10 text-sky-100" : "border-white/10 text-slate-400")}>{item.label}</button>)}</div></header><main className="mx-auto max-w-[1600px] p-4 md:p-7">{content}</main></div></div>;
}

export default function SOCWorkspace() {
  const { user, loading } = useAuth();
  const [role, setRole] = useState<DemoRole | null>(() => {
    const previewRole = new URLSearchParams(window.location.search).get("demo");
    if (previewRole === "admin") return "Admin";
    if (previewRole === "analyst") return "SOC Analyst";
    return sessionStorage.getItem("soc-nexus-role") as DemoRole | null;
  });
  const login = (nextRole: DemoRole) => { sessionStorage.setItem("soc-nexus-role", nextRole); setRole(nextRole); };
  const logout = () => { sessionStorage.removeItem("soc-nexus-role"); setRole(null); };
  const authenticatedRole: DemoRole | null = user ? user.role === "admin" ? "Admin" : "SOC Analyst" : null;
  const activeRole = authenticatedRole ?? role;
  if (loading && !role) return <main className="blueprint-page grid min-h-screen place-items-center"><LoadingBlock label="Checking secure session" /></main>;
  return activeRole ? <AppShell role={activeRole} logout={logout} canConfigure={user?.role === "admin"} /> : <Login onLogin={login} />;
}
