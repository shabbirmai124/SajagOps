"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  FileCheck2,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  Users,
  Wrench,
} from "lucide-react";
import type {
  ActionStatus,
  ContractorRecord,
  CorrectiveAction,
  EscalationSettings,
  EvidencePack,
  ObligationItem,
  OrganisationWorkspace,
  PropertyRecord,
} from "@/types/workspace";
import type { SessionUser } from "@/lib/local-auth";
import { Avatar, StatusPill } from "./ui-primitives";

export function PropertiesView({
  workspace,
  onSelectProperty,
  onOpenAddProperty,
}: {
  workspace: OrganisationWorkspace;
  onSelectProperty: (p: PropertyRecord) => void;
  onOpenAddProperty: () => void;
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const types = useMemo(() => {
    const present = Array.from(new Set(workspace.properties.map((p) => p.type)));
    return ["All", ...present];
  }, [workspace.properties]);

  const filtered = useMemo(() => {
    return workspace.properties.filter((p) => {
      const matchesType = typeFilter === "All" || p.type === typeFilter;
      const matchesSearch = `${p.name} ${p.address} ${p.region} ${p.type}`.toLowerCase().includes(search.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [workspace.properties, typeFilter, search]);

  return (
    <section className="panel work-panel">
      <div className="panel-heading work-heading">
        <div>
          <div className="panel-kicker">Property register</div>
          <h2>
            Properties &amp; sites <span className="heading-count">{workspace.properties.length}</span>
          </h2>
          <p>Portfolio sites, registered equipment counts, and current evidence position.</p>
        </div>
        <div className="evidence-actions">
          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search properties" />
          </label>
          <button type="button" className="button button-primary button-small" onClick={onOpenAddProperty}>
            <Plus size={15} /> Add property
          </button>
        </div>
      </div>

      <div className="filter-bar">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            className={`seg-btn ${typeFilter === t ? "seg-active" : ""}`}
            onClick={() => setTypeFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>Type</th>
              <th>Location</th>
              <th>Systems / Assets</th>
              <th>Evidence reviewed</th>
              <th>Open actions</th>
              <th>
                <span className="sr-only">Inspect</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const propEvidence = workspace.evidence.filter((e) => e.propertyId === p.id);
              const accepted = propEvidence.filter((e) => e.status === "Accepted as evidence").length;
              const pct = propEvidence.length ? Math.round((accepted / propEvidence.length) * 100) : 100;
              const openActions = workspace.actions.filter((a) => a.propertyId === p.id && a.status !== "Closed").length;
              const assetCount = workspace.assets.filter((a) => a.propertyId === p.id).length;

              return (
                <tr key={p.id} className="clickable-row" onClick={() => onSelectProperty(p)}>
                  <td>
                    <div className="property-cell">
                      <span className="property-icon">
                        <Building2 size={15} />
                      </span>
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {p.id} · {p.jurisdiction}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="service-cell">{p.type}</span>
                  </td>
                  <td>
                    <span className="service-cell">{p.address}</span>
                  </td>
                  <td className="num-cell">
                    {p.systemsCount} systems · {assetCount} assets
                  </td>
                  <td className="num-cell">{pct}%</td>
                  <td>
                    <StatusPill status={openActions === 0 ? "Accepted as evidence" : `${openActions} open`} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="text-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProperty(p);
                      }}
                    >
                      Inspect <ArrowRight size={13} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-state">
                  No properties match your filter.{" "}
                  <button type="button" className="inline-link" onClick={onOpenAddProperty}>
                    Add a property
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ContractorsView({
  workspace,
  onSelectContractor,
  onOpenAddContractor,
}: {
  workspace: OrganisationWorkspace;
  onSelectContractor: (c: ContractorRecord) => void;
  onOpenAddContractor: () => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Reviewed" | "Review due">("All");

  const filtered = useMemo(() => {
    return workspace.contractors.filter((c) => {
      const matchesStatus = statusFilter === "All" || c.credentialsStatus === statusFilter;
      const matchesSearch = `${c.name} ${c.email} ${c.categories.join(" ")}`.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [workspace.contractors, statusFilter, search]);

  return (
    <section className="panel work-panel">
      <div className="panel-heading work-heading">
        <div>
          <div className="panel-kicker">External service providers</div>
          <h2>
            Contractors <span className="heading-count">{workspace.contractors.length}</span>
          </h2>
          <p>External maintenance providers, contract expiries, and credential review records.</p>
        </div>
        <div className="evidence-actions">
          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contractors" />
          </label>
          <button type="button" className="button button-primary button-small" onClick={onOpenAddContractor}>
            <Plus size={15} /> Add contractor
          </button>
        </div>
      </div>

      <div className="filter-bar">
        {(["All", "Reviewed", "Review due"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className={`seg-btn ${statusFilter === s ? "seg-active" : ""}`}
            onClick={() => setStatusFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Contractor</th>
              <th>Service categories</th>
              <th>Coverage</th>
              <th>Contract expiry</th>
              <th>Credentials</th>
              <th>
                <span className="sr-only">Profile</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="clickable-row" onClick={() => onSelectContractor(c)}>
                <td>
                  <div className="contractor-cell">
                    <Avatar initials={c.initials} color={c.color} />
                    <span>
                      <strong>{c.name}</strong>
                      <small className="cell-sub">{c.email}</small>
                    </span>
                  </div>
                </td>
                <td>{c.categories.join(" · ")}</td>
                <td className="num-cell">{c.coverageCount} properties</td>
                <td className="num-cell">{c.contractExpiry}</td>
                <td>
                  <StatusPill status={c.credentialsStatus} />
                </td>
                <td>
                  <button
                    type="button"
                    className="text-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectContractor(c);
                    }}
                  >
                    View profile <ArrowRight size={13} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  No contractors match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function CalendarView({
  workspace,
  onOpenAddObligation,
  onMarkObligationCompleted,
  onUploadForObligation,
  onExportCalendar,
}: {
  workspace: OrganisationWorkspace;
  onOpenAddObligation: () => void;
  onMarkObligationCompleted: (id: string) => void;
  onUploadForObligation: (item: ObligationItem) => void;
  onExportCalendar: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return workspace.obligations.filter((o) => {
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      const matchesSearch = `${o.property} ${o.type} ${o.contractor} ${o.id}`.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [workspace.obligations, statusFilter, search]);

  const overdueCount = workspace.obligations.filter((o) => o.status === "Overdue").length;
  const dueSoonCount = workspace.obligations.filter((o) => o.status === "Due soon").length;
  const upcomingCount = workspace.obligations.filter((o) => o.status === "Upcoming").length;

  return (
    <section className="panel work-panel">
      <div className="panel-heading work-heading">
        <div>
          <div className="panel-kicker">Configured schedules</div>
          <h2>
            Maintenance calendar <span className="heading-count">{workspace.obligations.length}</span>
          </h2>
          <p>Schedules are configured per property, jurisdiction, and contract; no universal frequency is assumed.</p>
        </div>
        <div className="evidence-actions">
          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search schedule" />
          </label>
          <button type="button" className="button button-secondary button-small" onClick={onExportCalendar}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="button button-primary button-small" onClick={onOpenAddObligation}>
            <Plus size={15} /> Add obligation
          </button>
        </div>
      </div>

      <div className="calendar-note">
        <CalendarDays size={18} />
        <span>
          <strong>December 2026 schedule</strong>
          <small>
            {overdueCount} overdue · {dueSoonCount} due soon · {upcomingCount} upcoming
          </small>
        </span>
        <div className="filter-bar inline-filter">
          {["All", "Overdue", "Due soon", "Upcoming", "Completed"].map((s) => (
            <button
              key={s}
              type="button"
              className={`seg-btn ${statusFilter === s ? "seg-active" : ""}`}
              onClick={() => setStatusFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Due date</th>
              <th>Property</th>
              <th>Configured obligation</th>
              <th>Contractor</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td>
                  <span className={item.status === "Overdue" ? "due-overdue num-cell" : "due-normal num-cell"}>
                    {item.dueDate}
                  </span>
                  <small className="cell-sub">{item.dueLabel}</small>
                </td>
                <td>
                  <strong>{item.property}</strong>
                  <small className="cell-sub">{item.id}</small>
                </td>
                <td>
                  <span>{item.type}</span>
                  <small className="cell-sub">{item.intervalLabel}</small>
                </td>
                <td>
                  <div className="contractor-cell">
                    <Avatar initials={item.initials} color={item.color} />
                    <span>{item.contractor}</span>
                  </div>
                </td>
                <td>
                  <StatusPill status={item.status} />
                </td>
                <td>
                  <div className="row-actions-group">
                    {item.status !== "Completed" && (
                      <>
                        <button type="button" className="text-link" onClick={() => onUploadForObligation(item)}>
                          Attach record
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          title="Mark scheduled work logged"
                          aria-label={`Mark ${item.id} completed`}
                          onClick={() => onMarkObligationCompleted(item.id)}
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  No scheduled obligations match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ActionsView({
  workspace,
  onSelectAction,
  onOpenNewAction,
}: {
  workspace: OrganisationWorkspace;
  onSelectAction: (a: CorrectiveAction) => void;
  onOpenNewAction: () => void;
}) {
  const [stageFilter, setStageFilter] = useState<"All" | ActionStatus>("All");
  const [search, setSearch] = useState("");

  const stages: ("All" | ActionStatus)[] = [
    "All",
    "Open",
    "Assigned",
    "Work scheduled",
    "Awaiting verification",
    "Closed",
  ];

  const filtered = useMemo(() => {
    return workspace.actions.filter((a) => {
      const matchesStage = stageFilter === "All" || a.status === stageFilter;
      const matchesSearch = `${a.id} ${a.title} ${a.property} ${a.contractor}`.toLowerCase().includes(search.toLowerCase());
      return matchesStage && matchesSearch;
    });
  }, [workspace.actions, stageFilter, search]);

  return (
    <section className="panel work-panel">
      <div className="panel-heading work-heading">
        <div>
          <div className="panel-kicker">Remediation tracking</div>
          <h2>
            Findings &amp; corrective actions{" "}
            <span className="heading-count">{workspace.actions.filter((a) => a.status !== "Closed").length}</span>
          </h2>
          <p>Keep the original contractor finding visible through assignment, remediation, and verification.</p>
        </div>
        <div className="evidence-actions">
          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actions" />
          </label>
          <button type="button" className="button button-primary button-small" onClick={onOpenNewAction}>
            <Plus size={15} /> New action
          </button>
        </div>
      </div>

      <div className="action-lifecycle">
        {stages.map((stage) => {
          const count =
            stage === "All"
              ? workspace.actions.length
              : workspace.actions.filter((a) => a.status === stage).length;
          return (
            <button
              key={stage}
              type="button"
              className={`seg-btn ${stageFilter === stage ? "seg-active" : ""}`}
              onClick={() => setStageFilter(stage)}
            >
              {stage} <span className="seg-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Reference / Finding</th>
              <th>Property</th>
              <th>Responsible provider</th>
              <th>Target date</th>
              <th>Priority</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id} className="clickable-row" onClick={() => onSelectAction(row)}>
                <td>
                  <div className="property-cell">
                    <span className="property-icon">
                      <Wrench size={14} />
                    </span>
                    <span>
                      <strong>{row.title}</strong>
                      <small>
                        {row.id}
                        {row.sourceEvidenceId ? ` · From ${row.sourceEvidenceId}` : ""}
                      </small>
                    </span>
                  </div>
                </td>
                <td>{row.property}</td>
                <td>{row.contractor}</td>
                <td className="num-cell">{row.targetDate}</td>
                <td>
                  <StatusPill status={row.priority} />
                </td>
                <td>
                  <StatusPill status={row.status} />
                </td>
                <td>
                  <button
                    type="button"
                    className="text-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAction(row);
                    }}
                  >
                    Manage <ArrowRight size={13} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-state">
                  No corrective actions in this stage.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function EvidencePacksView({
  workspace,
  onOpenCreatePack,
  onExportPackJson,
  onExportPackCsv,
}: {
  workspace: OrganisationWorkspace;
  onOpenCreatePack: () => void;
  onExportPackJson: (pack: EvidencePack) => void;
  onExportPackCsv: (pack: EvidencePack) => void;
}) {
  return (
    <section className="panel work-panel">
      <div className="panel-heading work-heading">
        <div>
          <div className="panel-kicker">Frozen, traceable exports</div>
          <h2>
            Evidence packs <span className="heading-count">{workspace.packs.length}</span>
          </h2>
          <p>Assemble a property and reporting period into a versioned, manifest-hashed record bundle.</p>
        </div>
        <button type="button" className="button button-primary button-small" onClick={onOpenCreatePack}>
          <Plus size={15} /> Create pack
        </button>
      </div>

      <div className="pack-grid">
        {workspace.packs.map((pack) => (
          <article className="pack-card" key={pack.id}>
            <div className="pack-file">
              <FileCheck2 size={18} />
            </div>
            <div className="pack-copy">
              <strong>{pack.title}</strong>
              <p>
                {pack.recordCount} source records · {pack.openFindingsCount} open findings · {pack.version}
              </p>
              <small className="mono-meta">
                {pack.manifestHash} · Created {pack.createdAt}
              </small>
            </div>
            <div className="pack-actions">
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => onExportPackCsv(pack)}
              >
                <Download size={13} /> CSV
              </button>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => onExportPackJson(pack)}
              >
                <Download size={13} /> Manifest
              </button>
            </div>
          </article>
        ))}
      </div>

      <p className="pack-disclaimer">
        Evidence packs support audits, insurer queries, and internal review. They are not a regulatory certificate or a
        declaration of legal compliance.
      </p>
    </section>
  );
}

export function AnalyticsView({
  workspace,
  onExportPortfolioCsv,
}: {
  workspace: OrganisationWorkspace;
  onExportPortfolioCsv: (siteId?: string) => void;
}) {
  const [siteFilter, setSiteFilter] = useState("All");
  const [rangeLabel, setRangeLabel] = useState("Q4 2026 (Current)");

  const scopedAssets = workspace.assets.filter((a) => siteFilter === "All" || a.propertyId === siteFilter);
  const scopedInspections = workspace.inspections.filter((i) => siteFilter === "All" || i.propertyId === siteFilter);
  const scopedObligations = workspace.obligations.filter((o) => siteFilter === "All" || o.propertyId === siteFilter);
  const scopedActions = workspace.actions.filter((a) => siteFilter === "All" || a.propertyId === siteFilter);

  const completedInspections = scopedInspections.filter(
    (i) => i.status === "Completed" || i.status === "Issue Found"
  ).length;
  const openActions = scopedActions.filter((a) => a.status !== "Closed").length;
  const highPriority = scopedActions.filter((a) => a.priority === "High" && a.status !== "Closed").length;
  const overdueObligations = scopedObligations.filter((o) => o.status === "Overdue").length;

  const assetsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of scopedAssets) {
      map.set(a.category, (map.get(a.category) || 0) + 1);
    }
    return Array.from(map.entries());
  }, [scopedAssets]);

  const tasksByOwner = useMemo(() => {
    const map = new Map<string, { open: number; closed: number }>();
    for (const act of scopedActions) {
      const cur = map.get(act.contractor) || { open: 0, closed: 0 };
      if (act.status === "Closed") cur.closed += 1;
      else cur.open += 1;
      map.set(act.contractor, cur);
    }
    return Array.from(map.entries());
  }, [scopedActions]);

  return (
    <div className="analytics-stack">
      <div className="boundary-callout" role="note">
        <strong>Operational recordkeeping only:</strong> Metrics and exports reflect recorded inspections, maintenance
        schedules, and corrective actions. SajagOps does not certify a building as safe or guarantee legal compliance.
      </div>

      <section className="panel work-panel">
        <div className="panel-heading work-heading">
          <div>
            <div className="panel-kicker">Management reporting · {rangeLabel}</div>
            <h2>Assurance &amp; operational reports</h2>
            <p>Filter by site and period, inspect asset timelines, or export CSV and printable PDF summaries.</p>
          </div>
          <div className="evidence-actions">
            <select
              aria-label="Filter report by site"
              className="compact-select"
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
            >
              <option value="All">All sites</option>
              {workspace.properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Select reporting period"
              className="compact-select"
              value={rangeLabel}
              onChange={(e) => setRangeLabel(e.target.value)}
            >
              <option>Q4 2026 (Current)</option>
              <option>Last 30 days</option>
              <option>Full Year 2026</option>
            </select>
            <button type="button" className="button button-secondary button-small" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            <button type="button" className="button button-primary button-small" onClick={() => onExportPortfolioCsv(siteFilter)}>
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>

        <div className="analytics-summary-grid">
          <div className="analytics-stat">
            <span>Registered assets</span>
            <strong className="num-cell">{scopedAssets.length}</strong>
            <small>{assetsByCategory.length} equipment categories tracked</small>
          </div>
          <div className="analytics-stat">
            <span>Inspections completed</span>
            <strong className="num-cell">
              {completedInspections} / {scopedInspections.length}
            </strong>
            <small>{scopedInspections.filter((i) => i.status === "Scheduled").length} scheduled due</small>
          </div>
          <div className="analytics-stat">
            <span>Overdue maintenance</span>
            <strong className="num-cell">{overdueObligations}</strong>
            <small>Across {siteFilter === "All" ? workspace.properties.length : 1} site(s)</small>
          </div>
          <div className="analytics-stat">
            <span>Open corrective actions</span>
            <strong className="num-cell">{openActions}</strong>
            <small>{highPriority} high-priority findings open</small>
          </div>
        </div>
      </section>

      <div className="report-two-col">
        <section className="panel work-panel">
          <div className="panel-heading work-heading">
            <div>
              <div className="panel-kicker">Equipment distribution</div>
              <h2>Assets by category</h2>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {assetsByCategory.map(([cat, count]) => (
                  <tr key={cat}>
                    <td>{cat}</td>
                    <td className="num-cell">{count}</td>
                  </tr>
                ))}
                {assetsByCategory.length === 0 && (
                  <tr>
                    <td colSpan={2} className="empty-state">
                      No assets registered in this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel work-panel">
          <div className="panel-heading work-heading">
            <div>
              <div className="panel-kicker">Accountability</div>
              <h2>Tasks by owner &amp; status</h2>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Assigned Owner / Contractor</th>
                  <th>Open</th>
                  <th>Closed</th>
                </tr>
              </thead>
              <tbody>
                {tasksByOwner.map(([owner, counts]) => (
                  <tr key={owner}>
                    <td>{owner}</td>
                    <td className="num-cell">{counts.open}</td>
                    <td className="num-cell">{counts.closed}</td>
                  </tr>
                ))}
                {tasksByOwner.length === 0 && (
                  <tr>
                    <td colSpan={3} className="empty-state">
                      No corrective actions recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="panel work-panel">
        <div className="panel-heading work-heading">
          <div>
            <div className="panel-kicker">Traceable history</div>
            <h2>Asset inspection timeline</h2>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Inspection</th>
                <th>Asset</th>
                <th>Site</th>
                <th>Inspector</th>
                <th>Date</th>
                <th>Result</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {scopedInspections.map((insp) => (
                <tr key={insp.id}>
                  <td className="mono-meta">{insp.id}</td>
                  <td>
                    <strong>{insp.assetCode}</strong> · {insp.assetName}
                  </td>
                  <td>{insp.propertyName}</td>
                  <td>{insp.inspectorName}</td>
                  <td className="num-cell">{insp.completedAt || insp.scheduledDate}</td>
                  <td>
                    <StatusPill status={insp.overallResult} />
                  </td>
                  <td>
                    <StatusPill status={insp.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function SettingsView({
  workspace,
  activeUser,
  isAuthenticated,
  onUpdateSettings,
  onResetDemo,
  onSignOut,
  onDeleteAccount,
}: {
  workspace: OrganisationWorkspace;
  activeUser: SessionUser;
  isAuthenticated: boolean;
  onUpdateSettings: (next: EscalationSettings) => void;
  onResetDemo: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  function toggle(key: "remind30Days" | "remind7Days" | "escalateOverdue" | "requireHumanReview" | "requireManagerClosureReview") {
    onUpdateSettings({ ...workspace.settings, [key]: !workspace.settings[key] });
  }

  return (
    <div className="settings-grid">
      <section className="panel detail-panel">
        <div className="panel-kicker">Authentication &amp; access</div>
        <div className="session-summary-card">
          <span className="user-avatar">{activeUser.initials}</span>
          <div className="session-summary-copy">
            <strong>
              {activeUser.name}{" "}
              <span className={`role-chip role-${activeUser.role}`}>{activeUser.role}</span>
            </strong>
            <small>
              {activeUser.email} · {isAuthenticated ? "Authenticated session active" : "Preview mode (not signed in)"}
            </small>
          </div>
        </div>
        <div className="settings-actions">
          <Link href="/login" className="button button-secondary button-small">
            <LogIn size={15} /> {isAuthenticated ? "Switch test user" : "Sign in"}
          </Link>
          <Link href="/register" className="button button-secondary button-small">
            <Users size={15} /> Create account
          </Link>
          {isAuthenticated && (
            <button type="button" className="button button-secondary button-small" onClick={onSignOut}>
              <LogOut size={15} /> Sign out
            </button>
          )}
          {isAuthenticated && !activeUser.isTestAccount && !confirmDeleteAccount && (
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => setConfirmDeleteAccount(true)}
            >
              Delete my account
            </button>
          )}
          {isAuthenticated && !activeUser.isTestAccount && confirmDeleteAccount && (
            <>
              <button
                type="button"
                className="button button-primary button-small"
                onClick={() => {
                  setConfirmDeleteAccount(false);
                  onDeleteAccount();
                }}
              >
                <Check size={15} /> Confirm account deletion
              </button>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => setConfirmDeleteAccount(false)}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </section>

      <section className="panel detail-panel">
        <div className="panel-kicker">Organisation &amp; jurisdiction</div>
        <h2>{workspace.name}</h2>
        <p className="panel-subcopy">
          Default jurisdiction: <strong>{workspace.jurisdiction}</strong>. Maintenance obligations and checklists are
          configured per site, reviewed by qualified local professionals, rather than using hardcoded universal rules.
        </p>

        <div className="settings-list">
          <label className="toggle-row">
            <span>
              <strong>30-day advance obligation reminder</strong>
              <small>Notify responsible facility managers 30 days before due date.</small>
            </span>
            <input
              type="checkbox"
              checked={workspace.settings.remind30Days}
              onChange={() => toggle("remind30Days")}
            />
          </label>
          <label className="toggle-row">
            <span>
              <strong>7-day contractor follow-up</strong>
              <small>Alert assigned service providers when maintenance is due within 7 days.</small>
            </span>
            <input
              type="checkbox"
              checked={workspace.settings.remind7Days}
              onChange={() => toggle("remind7Days")}
            />
          </label>
          <label className="toggle-row">
            <span>
              <strong>Overdue escalation to manager (after {workspace.settings.escalationDelayDays} days)</strong>
              <small>Automatically escalate missed scheduled tasks past the configured grace delay.</small>
            </span>
            <input
              type="checkbox"
              checked={workspace.settings.escalateOverdue}
              onChange={() => toggle("escalateOverdue")}
            />
          </label>
          <label className="toggle-row">
            <span>
              <strong>Mandatory human review for extracted evidence</strong>
              <small>Keep uploaded contractor documents separate from reviewed evidence until approved.</small>
            </span>
            <input
              type="checkbox"
              checked={workspace.settings.requireHumanReview}
              onChange={() => toggle("requireHumanReview")}
            />
          </label>
          <label className="toggle-row">
            <span>
              <strong>Require authorized manager review before closing actions</strong>
              <small>Technicians submit repairs to Awaiting verification; only Owner, Admin, or Manager can close.</small>
            </span>
            <input
              type="checkbox"
              checked={workspace.settings.requireManagerClosureReview}
              onChange={() => toggle("requireManagerClosureReview")}
            />
          </label>
        </div>

        <div className="settings-actions">
          {!confirmReset ? (
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={15} /> Reset sample workspace
            </button>
          ) : (
            <>
              <button
                type="button"
                className="button button-primary button-small"
                onClick={() => {
                  onResetDemo();
                  setConfirmReset(false);
                }}
              >
                <Check size={15} /> Confirm reset
              </button>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </section>

      <section className="panel detail-panel">
        <div className="panel-kicker">Audit trail</div>
        <h2>Recent workspace activity</h2>
        <p className="panel-subcopy">Every inspection, upload, evidence decision, and action closure is recorded here.</p>
        <div className="audit-list">
          {workspace.auditLog.map((entry) => (
            <div className="audit-row" key={entry.id}>
              <div>
                <strong>{entry.action}</strong>
                <small>{entry.target}</small>
              </div>
              <span className="audit-meta">
                {entry.actor} · <span className="num-cell">{entry.timestamp}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
