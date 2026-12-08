"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  ClipboardCheck,
  Mail,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  UserPlus,
  Wrench,
} from "lucide-react";
import type {
  AssetRecord,
  ChecklistTemplate,
  InspectionRecord,
  OrganisationWorkspace,
  TeamMember,
} from "@/types/workspace";
import { StatusPill } from "./ui-primitives";

export function AssetsView({
  workspace,
  onSelectAsset,
  onOpenAddAsset,
  onOpenQrScanner,
  onStartInspectionForAsset,
}: {
  workspace: OrganisationWorkspace;
  onSelectAsset: (asset: AssetRecord) => void;
  onOpenAddAsset: () => void;
  onOpenQrScanner: () => void;
  onStartInspectionForAsset: (asset: AssetRecord) => void;
}) {
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const categories = useMemo(() => {
    const set = new Set(workspace.assets.map((a) => a.category));
    return ["All", ...Array.from(set)];
  }, [workspace.assets]);

  const filtered = useMemo(() => {
    return workspace.assets.filter((a) => {
      const prop = workspace.properties.find((p) => p.id === a.propertyId);
      const matchesSite = siteFilter === "All" || a.propertyId === siteFilter;
      const matchesCat = categoryFilter === "All" || a.category === categoryFilter;
      const matchesStatus = statusFilter === "All" || a.status === statusFilter;
      const matchesSearch = `${a.name} ${a.identifier} ${a.category} ${a.building} ${a.floor} ${a.locationDetail} ${prop?.name || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesSite && matchesCat && matchesStatus && matchesSearch;
    });
  }, [workspace.assets, workspace.properties, siteFilter, categoryFilter, statusFilter, search]);

  return (
    <section className="panel work-panel">
      <div className="panel-heading work-heading">
        <div>
          <div className="panel-kicker">QR-tagged equipment register</div>
          <h2>
            Assets <span className="heading-count">{workspace.assets.length}</span>
          </h2>
          <p>Configurable life-safety equipment inventory mapped by site, building, floor, and unique QR tag.</p>
        </div>
        <div className="evidence-actions">
          <label className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, asset, floor..."
            />
          </label>
          <button type="button" className="button button-secondary button-small" onClick={onOpenQrScanner}>
            <QrCode size={15} /> Scan / Lookup QR
          </button>
          <button type="button" className="button button-primary button-small" onClick={onOpenAddAsset}>
            <Plus size={15} /> Register asset
          </button>
        </div>
      </div>

      <div className="filter-bar asset-filter-row">
        <select
          aria-label="Filter assets by site"
          className="compact-select"
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
        >
          <option value="All">All sites ({workspace.properties.length})</option>
          {workspace.properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter assets by category"
          className="compact-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All categories" : c}
            </option>
          ))}
        </select>

        {(["All", "Active", "Under Maintenance", "Attention required", "Retired"] as const).map((s) => (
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
              <th>Asset &amp; code</th>
              <th>Category</th>
              <th>Site / Building / Floor</th>
              <th>Last serviced</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((asset) => {
              const site = workspace.properties.find((p) => p.id === asset.propertyId);
              return (
                <tr key={asset.id} className="clickable-row" onClick={() => onSelectAsset(asset)}>
                  <td>
                    <div className="property-cell">
                      <span className="property-icon">
                        <QrCode size={15} />
                      </span>
                      <span>
                        <strong>{asset.name}</strong>
                        <small className="mono-meta">
                          {asset.identifier} · {asset.manufacturer} {asset.model}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="service-cell">{asset.category}</span>
                  </td>
                  <td>
                    <div>
                      <strong>{site?.name || "Unassigned site"}</strong>
                      <small className="cell-sub">
                        {asset.building} · {asset.floor}
                      </small>
                    </div>
                  </td>
                  <td className="num-cell">{asset.lastServiced}</td>
                  <td>
                    <StatusPill status={asset.status} />
                  </td>
                  <td>
                    <div className="row-actions-group">
                      <button
                        type="button"
                        className="review-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartInspectionForAsset(asset);
                        }}
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        className="text-link"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAsset(asset);
                        }}
                      >
                        QR &amp; History <ArrowRight size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  No assets match your filter criteria.{" "}
                  <button type="button" className="inline-link" onClick={onOpenAddAsset}>
                    Register an asset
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

export function InspectionsView({
  workspace,
  onStartNewInspection,
  onContinueInspection,
  onOpenAddTemplate,
  onToggleTemplateApproval,
}: {
  workspace: OrganisationWorkspace;
  onStartNewInspection: (assetId?: string) => void;
  onContinueInspection: (inspection: InspectionRecord) => void;
  onOpenAddTemplate: () => void;
  onToggleTemplateApproval: (templateId: string) => void;
}) {
  const [tab, setTab] = useState<"inspections" | "templates">("inspections");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  const filteredInspections = useMemo(() => {
    return workspace.inspections.filter((i) => {
      const matchesStatus = statusFilter === "All" || i.status === statusFilter;
      const matchesSearch = `${i.id} ${i.assetCode} ${i.assetName} ${i.propertyName} ${i.inspectorName}`
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [workspace.inspections, statusFilter, search]);

  return (
    <div className="analytics-stack">
      <div className="boundary-callout" role="note">
        <ShieldAlert size={16} />
        <div>
          <strong>Recordkeeping boundary:</strong> Checklists and inspection templates must be reviewed by qualified
          local fire-safety professionals against applicable Bangladesh codes and Fire Service and Civil Defence
          requirements before operational reliance.
        </div>
      </div>

      <section className="panel work-panel">
        <div className="panel-heading work-heading">
          <div>
            <div className="panel-kicker">Mobile-first inspection workflow</div>
            <h2>
              {tab === "inspections" ? (
                <>
                  Inspections <span className="heading-count">{workspace.inspections.length}</span>
                </>
              ) : (
                <>
                  Checklist templates <span className="heading-count">{workspace.checklistTemplates.length}</span>
                </>
              )}
            </h2>
            <p>
              {tab === "inspections"
                ? "Run QR-linked asset checklists, save offline-tolerant drafts, and escalate failed checks directly into corrective actions."
                : "Configurable inspection checklists per equipment category; mark templates as reviewed before field deployment."}
            </p>
          </div>
          <div className="evidence-actions">
            {tab === "inspections" && (
              <label className="search-box">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search inspections"
                />
              </label>
            )}
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => setTab(tab === "inspections" ? "templates" : "inspections")}
            >
              {tab === "inspections" ? "Manage checklists" : "View inspections"}
            </button>
            {tab === "inspections" ? (
              <button type="button" className="button button-primary button-small" onClick={() => onStartNewInspection()}>
                <ClipboardCheck size={15} /> Start inspection
              </button>
            ) : (
              <button type="button" className="button button-primary button-small" onClick={onOpenAddTemplate}>
                <Plus size={15} /> New template
              </button>
            )}
          </div>
        </div>

        {tab === "inspections" ? (
          <>
            <div className="filter-bar">
              {(["All", "Scheduled", "Draft (Offline)", "Completed", "Issue Found"] as const).map((s) => (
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
                    <th>Inspection / Asset</th>
                    <th>Site</th>
                    <th>Checklist</th>
                    <th>Inspector</th>
                    <th>Date</th>
                    <th>Result</th>
                    <th>Status</th>
                    <th>
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInspections.map((insp) => (
                    <tr key={insp.id} className="clickable-row" onClick={() => onContinueInspection(insp)}>
                      <td>
                        <div className="property-cell">
                          <span className="property-icon">
                            <ClipboardCheck size={15} />
                          </span>
                          <span>
                            <strong>{insp.assetName}</strong>
                            <small className="mono-meta">
                              {insp.id} · {insp.assetCode}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td>{insp.propertyName}</td>
                      <td>{insp.templateName}</td>
                      <td>{insp.inspectorName}</td>
                      <td className="num-cell">{insp.completedAt || insp.scheduledDate}</td>
                      <td>
                        <StatusPill status={insp.overallResult} />
                      </td>
                      <td>
                        <StatusPill status={insp.status} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="review-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onContinueInspection(insp);
                          }}
                        >
                          {insp.status === "Scheduled" || insp.status === "Draft (Offline)" ? "Conduct" : "View"}{" "}
                          <ArrowRight size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredInspections.length === 0 && (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        No inspections match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="pack-grid template-grid">
            {workspace.checklistTemplates.map((tpl: ChecklistTemplate) => (
              <article className="pack-card" key={tpl.id}>
                <div className="pack-file">
                  <Wrench size={18} />
                </div>
                <div className="pack-copy">
                  <div className="template-card-top">
                    <strong>{tpl.name}</strong>
                    <StatusPill status={tpl.reviewStatus} />
                  </div>
                  <p>
                    Category: {tpl.category} · {tpl.items.length} checklist items
                  </p>
                  <ul className="template-items-preview">
                    {tpl.items.slice(0, 3).map((item) => (
                      <li key={item.id}>{item.prompt}</li>
                    ))}
                  </ul>
                  <small className="mono-meta">
                    {tpl.id}
                    {tpl.approvedBy ? ` · Reviewed by ${tpl.approvedBy}` : " · Awaiting professional sign-off"}
                  </small>
                </div>
                <div className="pack-actions">
                  <button
                    type="button"
                    className="button button-secondary button-small"
                    onClick={() => onToggleTemplateApproval(tpl.id)}
                  >
                    {tpl.reviewStatus === "Approved (Internal)" ? "Mark for review" : "Approve internally"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function TeamView({
  workspace,
  onOpenInvite,
  onRunReminderCheck,
  onMarkAllRead,
}: {
  workspace: OrganisationWorkspace;
  onOpenInvite: () => void;
  onRunReminderCheck: () => void;
  onMarkAllRead: () => void;
}) {
  return (
    <div className="analytics-stack">
      <section className="panel work-panel">
        <div className="panel-heading work-heading">
          <div>
            <div className="panel-kicker">Organization access &amp; invitations</div>
            <h2>
              Team &amp; roles <span className="heading-count">{workspace.team.length}</span>
            </h2>
            <p>Organization-isolated memberships across Owner, Manager, Inspector (Admin), Technician (Member), and Viewer roles.</p>
          </div>
          <button type="button" className="button button-primary button-small" onClick={onOpenInvite}>
            <UserPlus size={15} /> Invite member
          </button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Job title</th>
                <th>Site scope</th>
                <th>Status</th>
                <th>Added / Invited</th>
              </tr>
            </thead>
            <tbody>
              {workspace.team.map((member: TeamMember) => (
                <tr key={member.id}>
                  <td>
                    <div>
                      <strong>{member.name}</strong>
                      <small className="cell-sub">{member.email}</small>
                    </div>
                  </td>
                  <td>
                    <span className={`role-chip role-${member.role}`}>{member.role}</span>
                  </td>
                  <td>{member.jobTitle}</td>
                  <td>{member.siteScope}</td>
                  <td>
                    <StatusPill status={member.status} />
                  </td>
                  <td className="num-cell">{member.invitedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel work-panel">
        <div className="panel-heading work-heading">
          <div>
            <div className="panel-kicker">Reminders &amp; escalation log</div>
            <h2>
              Notification history <span className="heading-count">{workspace.notifications.length}</span>
            </h2>
            <p>Traceable record of due reminders, overdue manager escalations, and defect assignments.</p>
          </div>
          <div className="evidence-actions">
            <button type="button" className="button button-secondary button-small" onClick={onMarkAllRead}>
              Mark all read
            </button>
            <button type="button" className="button button-primary button-small" onClick={onRunReminderCheck}>
              <BellRing size={15} /> Run reminder sweep
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Alert</th>
                <th>Channel</th>
                <th>Severity</th>
                <th>Timestamp</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              {workspace.notifications.map((n) => (
                <tr key={n.id}>
                  <td>
                    <div>
                      <strong>{n.title}</strong>
                      <small className="cell-sub">{n.message}</small>
                    </div>
                  </td>
                  <td>
                    <span className="service-cell">
                      <Mail size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
                      {n.channel}
                    </span>
                  </td>
                  <td>
                    <StatusPill status={n.severity} />
                  </td>
                  <td className="num-cell">{n.timestamp}</td>
                  <td>
                    <StatusPill status={n.read ? "Completed" : "Needs review"} />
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
