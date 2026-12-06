"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Building2,
  CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck,
  Clock3, Download, FileCheck2, FileText, Flame, FolderOpen, LayoutDashboard, LifeBuoy,
  MapPin, Menu, MoreHorizontal, Plus, Search, Settings2, ShieldCheck,
  SlidersHorizontal, Sparkles, Upload, Users, Wrench, X,
} from "lucide-react";

type WorkItem = { id: string; property: string; type: string; contractor: string; due: string; status: "Overdue" | "Due soon" | "Upcoming"; initials: string; color: string };
type EvidenceItem = { id: string; name: string; property: string; contractor: string; date: string; status: "Needs review" | "Accepted as evidence"; kind: string };

const initialWork: WorkItem[] = [
  { id: "WO-1842", property: "The Meridian House", type: "Fire alarm service", contractor: "Apex Fire Systems", due: "Overdue by 3 days", status: "Overdue", initials: "AF", color: "violet" },
  { id: "WO-1837", property: "Riverside Exchange", type: "Emergency lighting test", contractor: "Northstar Compliance", due: "Due in 2 days", status: "Due soon", initials: "NC", color: "blue" },
  { id: "WO-1829", property: "Westbridge Logistics", type: "Extinguisher inspection", contractor: "SafeGuard Services", due: "Due in 5 days", status: "Due soon", initials: "SG", color: "orange" },
  { id: "WO-1821", property: "The Meridian House", type: "Sprinkler system check", contractor: "Apex Fire Systems", due: "Due in 12 days", status: "Upcoming", initials: "AF", color: "violet" },
];

const initialEvidence: EvidenceItem[] = [
  { id: "EV-2904", name: "Fire alarm service report.pdf", property: "The Meridian House", contractor: "Apex Fire Systems", date: "Today, 09:42", status: "Needs review", kind: "PDF" },
  { id: "EV-2903", name: "Emergency lighting test — Q4.pdf", property: "Riverside Exchange", contractor: "Northstar Compliance", date: "Today, 08:16", status: "Needs review", kind: "PDF" },
  { id: "EV-2901", name: "Extinguisher register.xlsx", property: "Westbridge Logistics", contractor: "SafeGuard Services", date: "Yesterday", status: "Accepted as evidence", kind: "XLS" },
];

const navSections = [
  { label: "WORKSPACE", items: [
    { label: "Overview", icon: LayoutDashboard }, { label: "Properties & sites", icon: Building2, count: "24" },
    { label: "Evidence inbox", icon: FolderOpen, count: "6", active: true }, { label: "Maintenance calendar", icon: CalendarDays },
    { label: "Findings & actions", icon: ClipboardCheck, count: "12" },
  ] },
  { label: "MANAGE", items: [
    { label: "Contractors", icon: Users }, { label: "Evidence packs", icon: FileCheck2 }, { label: "Analytics & reports", icon: Activity },
  ] },
];

const chartData = [
  { month: "Jun", received: 58, reviewed: 43 }, { month: "Jul", received: 70, reviewed: 54 },
  { month: "Aug", received: 62, reviewed: 49 }, { month: "Sep", received: 78, reviewed: 58 },
  { month: "Oct", received: 70, reviewed: 55 }, { month: "Nov", received: 89, reviewed: 68 },
  { month: "Dec", received: 81, reviewed: 62 },
];

const propertyRows = [
  ["The Meridian House", "Commercial office", "London · EC2A 4BX", "18", "92%", "3 items"],
  ["Riverside Exchange", "Mixed-use", "Manchester · M3 4EN", "12", "78%", "4 items"],
  ["Westbridge Logistics", "Warehouse", "Birmingham · B24 9QG", "8", "88%", "2 items"],
  ["Cedar Court", "Residential block", "Leeds · LS1 5JL", "6", "100%", "All reviewed"],
];
const contractorRows = [
  ["Apex Fire Systems", "Fire alarm · Sprinklers", "8 properties", "Current", "AF", "violet"],
  ["Northstar Compliance", "Emergency lighting · Fire doors", "6 properties", "Current", "NC", "blue"],
  ["SafeGuard Services", "Extinguishers · Fire blankets", "9 properties", "Review due", "SG", "orange"],
];
const actionRows = [
  ["ACT-048", "Fire alarm panel fault reported", "The Meridian House", "Apex Fire Systems", "High", "Awaiting work"],
  ["ACT-046", "Emergency light failed duration test", "Riverside Exchange", "Northstar Compliance", "Medium", "Awaiting verification"],
  ["ACT-041", "Extinguisher access obstructed", "Westbridge Logistics", "SafeGuard Services", "Low", "Work scheduled"],
];

function IconButton({ label, children, onClick, className = "" }: { label: string; children: React.ReactNode; onClick?: () => void; className?: string }) {
  return <button aria-label={label} title={label} className={`icon-button ${className}`} onClick={onClick}>{children}</button>;
}

function StatusPill({ status }: { status: string }) {
  const cls = status === "Overdue" ? "status-red" : status === "Due soon" || status === "Needs review" ? "status-amber" : status === "Upcoming" ? "status-blue" : "status-green";
  return <span className={`status-pill ${cls}`}><span className="status-dot" />{status}</span>;
}

function Avatar({ initials, color }: { initials: string; color: string }) {
  return <span className={`avatar avatar-${color}`}>{initials}</span>;
}

export default function Home() {
  const [section, setSection] = useState("Evidence inbox");
  const [work, setWork] = useState(initialWork);
  const [evidence, setEvidence] = useState(initialEvidence);
  const [query, setQuery] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [period, setPeriod] = useState("Last 7 months");
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const savedEvidence = localStorage.getItem("sajagops.evidence.v1");
      const savedWork = localStorage.getItem("sajagops.work.v1");
      if (savedEvidence) setEvidence(JSON.parse(savedEvidence) as EvidenceItem[]);
      if (savedWork) setWork(JSON.parse(savedWork) as WorkItem[]);
    } catch { /* Ignore invalid local demo data and use fixtures. */ }
  }, []);

  const filteredEvidence = useMemo(() => evidence.filter((item) => `${item.name} ${item.property} ${item.contractor} ${item.status}`.toLowerCase().includes(query.toLowerCase())), [evidence, query]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  function acceptEvidence(id: string) {
    setEvidence((items) => { const next = items.map((item) => item.id === id ? { ...item, status: "Accepted as evidence" as const } : item); localStorage.setItem("sajagops.evidence.v1", JSON.stringify(next)); return next; });
    notify("Evidence marked as accepted. Review recorded in activity.");
  }

  function addFile(file?: File) {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toUpperCase() || "FILE";
    setEvidence((items) => { const next = [{ id: `EV-${2905 + items.length}`, name: file.name, property: "Unassigned property", contractor: "Manual upload", date: "Just now", status: "Needs review" as const, kind: ext }, ...items]; localStorage.setItem("sajagops.evidence.v1", JSON.stringify(next)); return next; });
    setShowUpload(false);
    notify("File added to the local evidence inbox for review.");
  }

  function completeWork(id: string) {
    setWork((items) => { const next = items.filter((item) => item.id !== id); localStorage.setItem("sajagops.work.v1", JSON.stringify(next)); return next; });
    notify("Work item cleared from this illustrative queue.");
  }

  const pageTitle = section === "Evidence inbox" ? "Portfolio overview" : section;

  function renderWorkspace() {
    if (section === "Properties & sites") return <section className="panel work-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">PROPERTY REGISTER</div><h2>Properties & sites <span className="heading-count">24</span></h2><p>Portfolio sites, configured systems and current evidence position.</p></div><button className="button button-primary button-small" onClick={() => notify("Site creation will be available when a workspace is connected.")}><Plus size={14}/> Add property</button></div><div className="table-scroll"><table><thead><tr><th>PROPERTY</th><th>TYPE</th><th>LOCATION</th><th>SYSTEMS</th><th>EVIDENCE REVIEWED</th><th>OPEN ITEMS</th></tr></thead><tbody>{propertyRows.map((row) => <tr key={row[0]}><td><div className="property-cell"><span className="property-icon"><Building2 size={15}/></span><strong>{row[0]}</strong></div></td>{row.slice(1).map((v,i)=><td key={i}>{i===3?<span className="evidence-percent">{v}</span>:i===4?<StatusPill status={v === "All reviewed" ? "Accepted as evidence" : "Needs review"}/>:<span className="service-cell">{v}</span>}</td>)}</tr>)}</tbody></table></div></section>;
    if (section === "Contractors") return <section className="panel work-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">EXTERNAL SERVICE PROVIDERS</div><h2>Contractors <span className="heading-count">12</span></h2><p>Contracted service responsibilities and record review reminders.</p></div><button className="button button-primary button-small" onClick={() => notify("Contractor invitations will be available when a workspace is connected.")}><Plus size={14}/> Add contractor</button></div><div className="table-scroll"><table><thead><tr><th>CONTRACTOR</th><th>SERVICE CATEGORIES</th><th>COVERAGE</th><th>RECORD REVIEW</th><th>CONTACT</th></tr></thead><tbody>{contractorRows.map((row)=><tr key={row[0]}><td><div className="contractor-cell"><Avatar initials={row[4]} color={row[5]}/><strong>{row[0]}</strong></div></td><td>{row[1]}</td><td>{row[2]}</td><td><StatusPill status={row[3] === "Current" ? "Accepted as evidence" : "Needs review"}/></td><td><button className="text-link" onClick={()=>notify("Contact details are available in the contractor profile.")}>View profile <ArrowRight size={13}/></button></td></tr>)}</tbody></table></div></section>;
    if (section === "Findings & actions") return <section className="panel work-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">REMEDIATION TRACKING</div><h2>Findings & corrective actions <span className="heading-count">12</span></h2><p>Keep the original finding visible through assignment, work and verification.</p></div><button className="button button-primary button-small" onClick={()=>notify("New action creation will be available with connected records.")}><Plus size={14}/> New action</button></div><div className="action-lifecycle"><span>Open</span><ArrowRight size={13}/><span>Assigned</span><ArrowRight size={13}/><span>Work scheduled</span><ArrowRight size={13}/><span>Awaiting verification</span><ArrowRight size={13}/><span>Closed</span></div><div className="table-scroll"><table><thead><tr><th>REFERENCE / FINDING</th><th>PROPERTY</th><th>RESPONSIBLE PROVIDER</th><th>PRIORITY</th><th>STATUS</th></tr></thead><tbody>{actionRows.map(row=><tr key={row[0]}><td><div className="property-cell"><span className="property-icon"><Wrench size={14}/></span><span><strong>{row[1]}</strong><small>{row[0]} · From submitted service evidence</small></span></div></td><td>{row[2]}</td><td>{row[3]}</td><td><StatusPill status={row[4] === "High" ? "Overdue" : "Due soon"}/></td><td>{row[5]}</td></tr>)}</tbody></table></div></section>;
    if (section === "Evidence packs") return <section className="panel work-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">FROZEN, TRACEABLE EXPORTS</div><h2>Evidence packs</h2><p>Assemble a property and reporting period into a versioned record bundle.</p></div><button className="button button-primary button-small" onClick={()=>notify("Choose a property and reporting period to create a pack.")}><Plus size={14}/> Create pack</button></div><div className="pack-grid">{["The Meridian House · Q4 2026","Riverside Exchange · Q4 2026","Westbridge Logistics · Q3 2026"].map((name,i)=><article className="pack-card" key={name}><div className="pack-file"><FileCheck2 size={18}/></div><div><strong>{name}</strong><p>{i===0?"18 source records · 2 open findings":"12 source records · 1 open finding"}</p><small>Manifest includes source references and export version</small></div><button className="icon-button" aria-label="Export evidence pack" onClick={()=>notify("Evidence pack export prepared in demo mode.")}><Download size={16}/></button></article>)}</div><p className="pack-disclaimer">Evidence packs support audits and review. They are not a regulatory certificate or declaration of compliance.</p></section>;
    if (section === "Maintenance calendar") return <section className="panel work-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">CONFIGURED SCHEDULES</div><h2>Maintenance calendar</h2><p>Intervals are configured for each property and service agreement; no universal frequency is assumed.</p></div><button className="button button-secondary button-small" onClick={()=>notify("Calendar export prepared in demo mode.")}><Download size={14}/> Export</button></div><div className="calendar-note"><CalendarDays size={18}/><span><strong>December 2026</strong><small>7 overdue · 5 due this week · 18 upcoming this month</small></span><button className="icon-button" onClick={()=>notify("Showing December 2026 schedule.")}><ChevronLeft size={16}/></button><button className="icon-button" onClick={()=>notify("Showing January 2027 schedule.")}><ChevronRight size={16}/></button></div><div className="table-scroll"><table><thead><tr><th>DUE</th><th>PROPERTY</th><th>CONFIGURED OBLIGATION</th><th>CONTRACTOR</th><th>STATUS</th></tr></thead><tbody>{work.map(item=><tr key={item.id}><td>{item.due}</td><td>{item.property}</td><td>{item.type}</td><td>{item.contractor}</td><td><StatusPill status={item.status}/></td></tr>)}</tbody></table></div></section>;
    return null;
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
      <div className="brand"><span className="brand-mark"><Flame size={20} strokeWidth={2.3} /></span><span className="brand-name">sajag<span>ops</span></span><button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={17} /></button></div>
      <button className="org-switch"><span className="org-avatar">N</span><span className="org-copy"><strong>Northstar Properties</strong><small>Enterprise workspace</small></span><ChevronDown size={15} className="muted-icon" /></button>
      <div className="sidebar-scroll">
        {navSections.map((group) => <div className="nav-group" key={group.label}><div className="nav-label">{group.label}</div>{group.items.map(({ label, icon: Icon, count }) => <button key={label} className={`nav-item ${section === label ? "nav-active" : ""}`} onClick={() => { setSection(label); setMobileNav(false); }}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count && <span className="nav-count">{count}</span>}</button>)}</div>)}
        <div className="nav-group"><div className="nav-label">PREFERENCES</div><button className={`nav-item ${section === "Settings" ? "nav-active" : ""}`} onClick={() => setSection("Settings")}><Settings2 size={17} strokeWidth={1.8} /><span>Settings</span></button></div>
      </div>
      <div className="sidebar-bottom"><div className="plan-card"><div className="plan-icon"><Sparkles size={15} /></div><strong>Make evidence work for you</strong><p>Invite a contractor to submit records directly to your inbox.</p><button onClick={() => notify("Contractor invitations will be available when a workspace is connected.")}>Invite a contractor <ArrowRight size={14} /></button></div><button className="help-link" onClick={() => notify("Help centre is coming soon.")}><LifeBuoy size={16} /> Help centre <ArrowUpRight size={13} /></button><div className="profile-row"><span className="user-avatar">JM</span><span className="profile-copy"><strong>Jordan Mitchell</strong><small>Facilities manager</small></span><MoreHorizontal size={18} className="muted-icon" /></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={19} /></button><span>Northstar Properties</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div><div className="topbar-right"><span className="workspace-status"><span /> All systems operational</span><span className="topbar-divider" /><IconButton label="Help" onClick={() => notify("Help centre is coming soon.")}><CircleHelp size={18} /></IconButton><div className="notification-wrap"><IconButton label="Notifications" onClick={() => setShowNotifications(!showNotifications)}><Bell size={18} /><i className="notification-dot" /></IconButton>{showNotifications && <div className="notification-popover"><strong>Notifications</strong><p><b>2 items need review</b><br />New documents are waiting in your evidence inbox.</p><p><b>Maintenance due soon</b><br />3 events are scheduled in the next 7 days.</p></div>}</div><span className="user-avatar top-user">JM</span></div></header>

      <div className="content-wrap">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-mark"><Activity size={12} /></span> FIRE & LIFE-SAFETY ASSURANCE <span className="eyebrow-line" /></div><h1>{pageTitle}</h1><p className="page-subtitle">A clear view of what&apos;s due, what&apos;s documented, and what needs your attention.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={() => notify("Your portfolio report is being prepared.")}><Download size={15} /> Export report</button><button className="button button-primary" onClick={() => setShowUpload(true)}><Plus size={16} /> Add evidence</button></div></div>

        {section !== "Evidence inbox" && section !== "Overview" ? renderWorkspace() : <><div className="scope-banner"><div className="scope-icon"><ShieldCheck size={17} /></div><div><strong>Evidence position across your portfolio</strong><span>24 properties <b>·</b> England <b>·</b> Updated just now</span></div><button className="scope-filter" onClick={() => notify("Portfolio filters are ready to connect to your property register.")}><SlidersHorizontal size={14} /> Filters <span className="filter-badge">2</span></button></div>

        <section className="metrics-grid" aria-label="Portfolio metrics">
          <article className="metric-card"><div className="metric-top"><span className="metric-label">Evidence reviewed</span><span className="metric-icon mint"><FileCheck2 size={17} /></span></div><div className="metric-value">86<span className="metric-total"> / 104</span></div><div className="metric-bottom"><div className="metric-track"><i style={{ width: "83%" }} /></div><span>83% of expected records</span></div><div className="metric-trend trend-up"><ArrowUpRight size={13} /> 8.4% <span>vs last period</span></div></article>
          <article className="metric-card"><div className="metric-top"><span className="metric-label">Overdue obligations</span><span className="metric-icon coral"><Clock3 size={17} /></span></div><div className="metric-value">7</div><div className="metric-bottom"><span className="metric-indicator"><i className="dot-coral" /> Across 5 properties</span></div><div className="metric-trend trend-down"><ArrowDownRight size={13} /> 2 fewer <span>than last period</span></div></article>
          <article className="metric-card"><div className="metric-top"><span className="metric-label">Evidence to review</span><span className="metric-icon amber"><FolderOpen size={17} /></span></div><div className="metric-value">6</div><div className="metric-bottom"><span className="metric-indicator"><i className="dot-amber" /> Oldest waiting 2 days</span></div><div className="metric-trend trend-neutral"><span className="trend-dash" /> 3 received today</div></article>
          <article className="metric-card"><div className="metric-top"><span className="metric-label">Open corrective actions</span><span className="metric-icon blue"><Wrench size={17} /></span></div><div className="metric-value">12</div><div className="metric-bottom"><span className="metric-indicator"><i className="dot-blue" /> 4 awaiting verification</span></div><div className="metric-trend trend-up"><ArrowDown size={13} /> 3 closed <span>this month</span></div></article>
        </section>

        <section className="main-grid">
          <article className="panel activity-panel"><div className="panel-heading"><div><div className="panel-kicker">PORTFOLIO ACTIVITY</div><h2>Evidence over time</h2></div><button className="select-button" onClick={() => setPeriod(period === "Last 7 months" ? "Last 30 days" : "Last 7 months")}>{period}<ChevronDown size={14} /></button></div><div className="chart-summary"><strong>486</strong><span>records received</span><span className="summary-sep">·</span><span>of which <b>391 reviewed</b></span><span className="chart-change"><ArrowUpRight size={13} /> 12.6%</span></div><div className="chart"><div className="chart-y"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="chart-plot"><div className="chart-gridlines"><i /><i /><i /><i /><i /></div><div className="bar-groups">{chartData.map((item) => <div className="bar-group" key={item.month}><div className="bar-pair"><i className="bar received" style={{ height: `${item.received}%` }} /><i className="bar reviewed" style={{ height: `${item.reviewed}%` }} /></div><span>{item.month}</span></div>)}</div></div></div><div className="chart-legend"><span><i className="legend-dot received-dot" /> Received</span><span><i className="legend-dot reviewed-dot" /> Reviewed</span><span className="chart-note">Illustrative workspace data</span></div></article>
          <article className="panel attention-panel"><div className="panel-heading"><div><div className="panel-kicker">NEEDS ATTENTION</div><h2>Priority overview</h2></div><IconButton label="More options" onClick={() => notify("Priority view options.")}><MoreHorizontal size={18} /></IconButton></div><div className="attention-list"><button onClick={() => setSection("Maintenance calendar")}><span className="attention-icon red"><Clock3 size={16} /></span><span className="attention-copy"><strong>Overdue maintenance</strong><small>Needs a follow-up</small></span><b className="attention-number red-text">7</b><ChevronRight size={15} /></button><button onClick={() => setSection("Evidence inbox")}><span className="attention-icon gold"><FileText size={16} /></span><span className="attention-copy"><strong>Evidence awaiting review</strong><small>In the inbox</small></span><b className="attention-number gold-text">6</b><ChevronRight size={15} /></button><button onClick={() => setSection("Findings & actions")}><span className="attention-icon blue-soft"><Wrench size={16} /></span><span className="attention-copy"><strong>Actions past target date</strong><small>Follow up with owner</small></span><b className="attention-number blue-text">3</b><ChevronRight size={15} /></button></div><div className="attention-footer"><div className="priority-avatars"><Avatar initials="AF" color="violet" /><Avatar initials="NC" color="blue" /><Avatar initials="SG" color="orange" /><span>+2</span></div><span>Items across 5 properties</span></div></article>
        </section>

        <section className="panel work-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">UPCOMING OBLIGATIONS</div><h2>Maintenance schedule <span className="heading-count">{work.length}</span></h2><p>Configured service events and their current evidence status.</p></div><button className="text-link" onClick={() => setSection("Maintenance calendar")}>View calendar <ArrowRight size={14} /></button></div><div className="table-scroll"><table><thead><tr><th>PROPERTY / REFERENCE</th><th>SERVICE</th><th>RESPONSIBLE CONTRACTOR</th><th>DUE DATE</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{work.map((item) => <tr key={item.id}><td><div className="property-cell"><span className="property-icon"><Building2 size={15} /></span><span><strong>{item.property}</strong><small>{item.id}</small></span></div></td><td><span className="service-cell">{item.type}</span></td><td><div className="contractor-cell"><Avatar initials={item.initials} color={item.color} /><span>{item.contractor}</span></div></td><td><span className={item.status === "Overdue" ? "due-overdue" : "due-normal"}>{item.due}</span></td><td><StatusPill status={item.status} /></td><td><button className="row-action" title="Mark followed up" aria-label={`Mark ${item.id} followed up`} onClick={() => completeWork(item.id)}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div><div className="panel-bottom"><span>Showing <strong>{work.length}</strong> of 18 scheduled events <span className="demo-note">· Sample data</span></span><button className="pagination-button" onClick={() => notify("Showing the first page of scheduled events.")}><ChevronLeft size={15} /><span>1</span><span>2</span><span>3</span><ChevronRight size={15} /></button></div></section>

        <section className="panel evidence-panel"><div className="panel-heading work-heading"><div><div className="panel-kicker">UNIVERSAL EVIDENCE INBOX</div><h2>Recently received <span className="heading-count">{evidence.filter((item) => item.status === "Needs review").length}</span></h2><p>Documents from your contractors, ready to be matched and reviewed.</p></div><div className="evidence-actions"><label className="search-box"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search evidence" /></label><button className="button button-secondary button-small" onClick={() => setShowUpload(true)}><Upload size={14} /> Upload</button></div></div><div className="table-scroll"><table><thead><tr><th>DOCUMENT</th><th>PROPERTY</th><th>SUBMITTED BY</th><th>RECEIVED</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filteredEvidence.map((item) => <tr key={item.id}><td><div className="document-cell"><span className={`file-type file-${item.kind.toLowerCase()}`}>{item.kind}</span><span><strong>{item.name}</strong><small>{item.id}</small></span></div></td><td><span className="service-cell">{item.property}</span></td><td><div className="contractor-cell"><span className="submitter-icon"><Users size={13} /></span><span>{item.contractor}</span></div></td><td><span className="received-date">{item.date}</span></td><td><StatusPill status={item.status} /></td><td>{item.status === "Needs review" ? <button className="review-button" onClick={() => acceptEvidence(item.id)}>Review <ArrowRight size={13} /></button> : <span className="accepted-check"><Check size={15} /></span>}</td></tr>)}{filteredEvidence.length === 0 && <tr><td colSpan={6} className="empty-state">No evidence matches “{query}”.</td></tr>}</tbody></table></div><div className="panel-bottom"><span>Showing <strong>{filteredEvidence.length}</strong> documents <span className="demo-note">· Original files remain unchanged</span></span><button className="text-link" onClick={() => setSection("Evidence inbox")}>Open inbox <ArrowRight size={14} /></button></div></section>

        </>}
        <footer className="app-footer"><span>SAJAGOPS <i>·</i> Evidence and accountability for every site.</span><span><MapPin size={13} /> England workspace <i>·</i> All times GMT</span></footer>
      </div>
    </main>

    {showUpload && <div className="modal-backdrop" onClick={() => setShowUpload(false)}><section className="upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title" onClick={(event) => event.stopPropagation()}><button className="modal-close icon-button" aria-label="Close upload" onClick={() => setShowUpload(false)}><X size={18} /></button><div className="modal-icon"><Upload size={19} /></div><h2 id="upload-title">Add evidence</h2><p>Upload a contractor report or service record to your evidence inbox.</p><button className="drop-zone" onClick={() => fileRef.current?.click()}><span className="drop-icon"><FileText size={19} /></span><strong>Choose a file to upload</strong><small>PDF, JPG, PNG, DOCX, XLSX or CSV · 20 MB max</small><span className="button button-primary button-small">Browse files</span></button><input ref={fileRef} className="sr-only" type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx,.csv" onChange={(event) => addFile(event.target.files?.[0])} /><div className="upload-note"><ShieldCheck size={14} /> Your original document is preserved for review.</div><button className="cancel-button" onClick={() => setShowUpload(false)}>Cancel</button></section></div>}
    {toast && <div className="toast"><Check size={16} /> {toast}</div>}
  </div>;
}
