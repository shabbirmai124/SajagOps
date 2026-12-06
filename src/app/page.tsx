"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  Download,
  FileCheck2,
  FileText,
  Flame,
  FolderOpen,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type {
  ActionPriority,
  ActionStatus,
  AssetRecord,
  ContractorRecord,
  EscalationSettings,
  EvidenceItem,
  EvidencePack,
  ObligationItem,
  OrganisationWorkspace,
  PropertyRecord,
  WorkspaceSection,
} from "@/types/workspace";
import type { SessionUser } from "@/lib/local-auth";
import { chartSeriesByPeriod, initialWorkspaces } from "@/lib/workspace-data";
import { sanitizeCsvCell, sanitizeFilename } from "@/lib/safe-input";
import { Avatar, IconButton, StatusPill, downloadFile } from "@/components/workspace/ui-primitives";
import {
  ActionsView,
  AnalyticsView,
  CalendarView,
  ContractorsView,
  EvidencePacksView,
  PropertiesView,
  SettingsView,
} from "@/components/workspace/workspace-views";
import {
  ActionDetailDrawer,
  AddActionModal,
  AddContractorModal,
  AddObligationModal,
  AddPropertyModal,
  ContractorDetailDrawer,
  CreatePackModal,
  EvidenceReviewDrawer,
  HelpGuideModal,
  PropertyDetailDrawer,
  UploadEvidenceModal,
} from "@/components/workspace/workspace-drawers";

const STORAGE_KEY = "sajagops.workspaces.v2";

export default function Home() {
  const [workspaces, setWorkspaces] = useState<OrganisationWorkspace[]>(initialWorkspaces);
  const [activeOrgId, setActiveOrgId] = useState<string>(initialWorkspaces[0].id);
  const [section, setSection] = useState<WorkspaceSection>("Overview");
  const [query, setQuery] = useState("");
  const [evidenceFilter, setEvidenceFilter] = useState<"All" | "Needs review" | "Accepted as evidence" | "Rejected">(
    "All"
  );
  const [portfolioPropertyFilter, setPortfolioPropertyFilter] = useState<string>("All");
  const [showFiltersBar, setShowFiltersBar] = useState(false);
  const [showOrgMenu, setShowOrgMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [period, setPeriod] = useState<"Last 7 months" | "Last 30 days">("Last 7 months");
  const [toast, setToast] = useState("");

  // Active modals & drawers
  const [showUpload, setShowUpload] = useState(false);
  const [uploadObligation, setUploadObligation] = useState<ObligationItem | null>(null);
  const [reviewingEvidenceId, setReviewingEvidenceId] = useState<string | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [selectedContractorId, setSelectedContractorId] = useState<string | null>(null);
  const [showAddProperty, setShowAddProperty] = useState(false);
  const [showAddContractor, setShowAddContractor] = useState(false);
  const [showAddObligation, setShowAddObligation] = useState(false);
  const [showAddAction, setShowAddAction] = useState(false);
  const [showCreatePack, setShowCreatePack] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [authSession, setAuthSession] = useState<{
    authenticated: boolean;
    mode: "supabase" | "local";
    user: SessionUser | null;
    testPersonas: SessionUser[];
  } | null>(null);
  const [switchingPersonaId, setSwitchingPersonaId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let baseList = initialWorkspaces;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as OrganisationWorkspace[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          baseList = parsed.map((ws) => {
            const seedWs = initialWorkspaces.find((s) => s.id === ws.id);
            return {
              ...ws,
              contractors: ws.contractors.map((c) => {
                const seedContractor = seedWs?.contractors.find((sc) => sc.id === c.id);
                return {
                  ...c,
                  email: seedContractor?.email || "redacted@portal.local",
                  phone: seedContractor?.phone || "On file in backend",
                };
              }),
            };
          });
          setWorkspaces(baseList);
          setActiveOrgId(baseList[0].id);
        }
      }
    } catch {
      /* Ignore invalid local data and retain seed fixtures. */
    }

    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated: boolean;
            mode: "supabase" | "local";
            user: SessionUser | null;
            testPersonas: SessionUser[];
          } | null
        ) => {
          if (!data) return;
          setAuthSession(data);
          if (data.authenticated && data.user) {
            const signedUser = data.user;
            const matched = baseList.find((w) => w.id === signedUser.organisationId);
            if (matched) {
              setActiveOrgId(matched.id);
            } else if (signedUser.organisationId && signedUser.organisationName) {
              const newWorkspace: OrganisationWorkspace = {
                id: signedUser.organisationId,
                name: signedUser.organisationName,
                shortCode: signedUser.organisationName.trim()[0]?.toUpperCase() || "O",
                planLabel: "Enterprise workspace",
                jurisdiction: signedUser.jurisdiction || "England",
                properties: [
                  {
                    id: `PROP-${Date.now().toString().slice(-3)}`,
                    name: `${signedUser.organisationName} Primary Site`,
                    type: "Commercial office",
                    address: "Site address configured in Settings",
                    region: "United Kingdom",
                    jurisdiction: signedUser.jurisdiction || "England",
                    systemsCount: 0,
                  },
                ],
                assets: [],
                contractors: [],
                obligations: [],
                evidence: [],
                actions: [],
                packs: [],
                auditLog: [
                  {
                    id: `AUD-${Date.now().toString().slice(-5)}`,
                    timestamp: "Just now",
                    actor: signedUser.name,
                    action: "Created organisation workspace",
                    target: signedUser.organisationName,
                  },
                ],
                settings: {
                  remind30Days: true,
                  remind7Days: true,
                  escalateOverdue: true,
                  requireHumanReview: true,
                },
              };
              setWorkspaces((prev) =>
                prev.some((w) => w.id === newWorkspace.id) ? prev : [newWorkspace, ...prev]
              );
              setActiveOrgId(newWorkspace.id);
            }
          }
        }
      )
      .catch(() => {
        /* Keep guest preview mode when session check cannot complete. */
      });
  }, []);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeOrgId) || workspaces[0],
    [workspaces, activeOrgId]
  );

  const isAuthenticated = Boolean(authSession?.authenticated && authSession.user);
  const activeUser: SessionUser = useMemo(
    () =>
      authSession?.user || {
        id: "preview-owner",
        name: "Md Shabbir Mia",
        email: "shabbirmia520@gmail.com",
        initials: "MS",
        role: "owner",
        title: "Portfolio Owner",
        organisationId: activeWorkspace.id,
        organisationName: activeWorkspace.name,
        jurisdiction: activeWorkspace.jurisdiction,
        isTestAccount: false,
      },
    [authSession, activeWorkspace.id, activeWorkspace.name, activeWorkspace.jurisdiction]
  );

  const canManageRecords = ["owner", "admin", "manager"].includes(activeUser.role);
  const canContributeEvidence = ["owner", "admin", "manager", "member"].includes(activeUser.role);

  function commitWorkspaces(updater: (prev: OrganisationWorkspace[]) => OrganisationWorkspace[]) {
    setWorkspaces((prev) => {
      const next = updater(prev);
      try {
        const sanitized = next.map((ws) => ({
          ...ws,
          contractors: ws.contractors.map((c) => ({
            ...c,
            email: "",
            phone: "",
          })),
        }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      } catch {
        /* Ignore storage quota errors in restricted browsers. */
      }
      return next;
    });
  }

  function updateActiveWorkspace(updater: (ws: OrganisationWorkspace) => OrganisationWorkspace) {
    commitWorkspaces((prev) => prev.map((w) => (w.id === activeWorkspace.id ? updater(w) : w)));
  }

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function requireManagementRole(actionLabel: string): boolean {
    if (!canManageRecords) {
      notify(
        `Role "${activeUser.role}" cannot ${actionLabel}. Switch to Owner, Admin, or Manager to continue.`
      );
      return false;
    }
    return true;
  }

  function requireContributorRole(actionLabel: string): boolean {
    if (!canContributeEvidence) {
      notify(
        `Read-only "viewer" role cannot ${actionLabel}. Switch to Member, Manager, Admin, or Owner to continue.`
      );
      return false;
    }
    return true;
  }

  async function handleSignOut() {
    setShowUserMenu(false);
    try {
      await fetch("/api/account", { method: "POST" });
    } catch {
      /* Continue redirect even if network fails */
    }
    updateActiveWorkspace((ws) => appendAudit(ws, "Signed out", activeUser.email));
    setAuthSession((prev) => (prev ? { ...prev, authenticated: false, user: null } : null));
    router.push("/login?signedOut=1");
    router.refresh();
  }

  async function handleDeleteRegisteredAccount() {
    setShowUserMenu(false);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error || "Unable to remove account.");
        return;
      }
      setAuthSession((prev) => (prev ? { ...prev, authenticated: false, user: null } : null));
      router.push("/login?deleted=1");
      router.refresh();
    } catch {
      notify("Unable to remove account right now.");
    }
  }

  async function handleQuickSwitchPersona(persona: SessionUser) {
    setSwitchingPersonaId(persona.id);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaId: persona.id }),
      });
      const payload = (await res.json()) as { error?: string; user?: SessionUser };
      if (!res.ok || !payload.user) {
        notify(payload.error || "Unable to switch user.");
        return;
      }
      const nextUser = payload.user;
      setAuthSession((prev) =>
        prev
          ? { ...prev, authenticated: true, user: nextUser }
          : { authenticated: true, mode: "local", user: nextUser, testPersonas: [] }
      );
      if (workspaces.some((w) => w.id === nextUser.organisationId)) {
        setActiveOrgId(nextUser.organisationId);
      }
      setPortfolioPropertyFilter("All");
      setShowUserMenu(false);
      notify(`Signed in as ${nextUser.name} (${nextUser.role}).`);
    } catch {
      notify("Unable to switch test user right now.");
    } finally {
      setSwitchingPersonaId(null);
    }
  }

  function appendAudit(ws: OrganisationWorkspace, action: string, target: string): OrganisationWorkspace {
    const entry = {
      id: `AUD-${Date.now().toString().slice(-5)}`,
      timestamp: "Just now",
      actor: activeUser.name,
      action,
      target,
    };
    return { ...ws, auditLog: [entry, ...ws.auditLog].slice(0, 30) };
  }

  // Derived metrics
  const needsReviewCount = activeWorkspace.evidence.filter((e) => e.status === "Needs review").length;
  const acceptedCount = activeWorkspace.evidence.filter((e) => e.status === "Accepted as evidence").length;
  const totalEvidenceCount = activeWorkspace.evidence.length;
  const overdueCount = activeWorkspace.obligations.filter((o) => o.status === "Overdue").length;
  const openActionsList = activeWorkspace.actions.filter((a) => a.status !== "Closed");
  const awaitingVerificationCount = openActionsList.filter((a) => a.status === "Awaiting verification").length;
  const closedActionsCount = activeWorkspace.actions.filter((a) => a.status === "Closed").length;
  const coveragePct = totalEvidenceCount ? Math.round((acceptedCount / totalEvidenceCount) * 100) : 100;

  const filteredObligations = useMemo(() => {
    return activeWorkspace.obligations.filter(
      (o) => portfolioPropertyFilter === "All" || o.propertyId === portfolioPropertyFilter
    );
  }, [activeWorkspace.obligations, portfolioPropertyFilter]);

  const filteredEvidence = useMemo(() => {
    return activeWorkspace.evidence.filter((item) => {
      const matchesProperty = portfolioPropertyFilter === "All" || item.propertyId === portfolioPropertyFilter;
      const matchesStatus = evidenceFilter === "All" || item.status === evidenceFilter;
      const matchesQuery = `${item.name} ${item.property} ${item.contractor} ${item.status} ${item.id}`
        .toLowerCase()
        .includes(query.toLowerCase());
      return matchesProperty && matchesStatus && matchesQuery;
    });
  }, [activeWorkspace.evidence, portfolioPropertyFilter, evidenceFilter, query]);

  const chartData = chartSeriesByPeriod[period] || chartSeriesByPeriod["Last 7 months"];

  const navSections: {
    label: string;
    items: { label: WorkspaceSection; icon: typeof LayoutDashboard; count?: string }[];
  }[] = [
    {
      label: "Workspace",
      items: [
        { label: "Overview", icon: LayoutDashboard },
        { label: "Properties & sites", icon: Building2, count: String(activeWorkspace.properties.length) },
        { label: "Evidence inbox", icon: FolderOpen, count: String(needsReviewCount) },
        { label: "Maintenance calendar", icon: CalendarDays },
        { label: "Findings & actions", icon: ClipboardCheck, count: String(openActionsList.length) },
      ],
    },
    {
      label: "Manage",
      items: [
        { label: "Contractors", icon: Users, count: String(activeWorkspace.contractors.length) },
        { label: "Evidence packs", icon: FileCheck2, count: String(activeWorkspace.packs.length) },
        { label: "Analytics & reports", icon: Activity },
      ],
    },
  ];

  // Handlers
  function handleUploadEvidence(payload: {
    file: File;
    sha256: string;
    propertyId: string;
    contractor: string;
    obligationRef?: string;
  }) {
    if (!requireContributorRole("upload evidence")) return;
    const property = activeWorkspace.properties.find((p) => p.id === payload.propertyId);
    const safeName = sanitizeFilename(payload.file.name);
    const ext = safeName.split(".").pop()?.toUpperCase() || "FILE";
    const newId = `EV-${2905 + activeWorkspace.evidence.length}`;

    const newItem: EvidenceItem = {
      id: newId,
      name: safeName,
      propertyId: payload.propertyId,
      property: property?.name || "Unassigned property",
      contractor: payload.contractor,
      date: "Just now",
      status: "Needs review",
      kind: ext,
      byteSize: payload.file.size,
      sha256: payload.sha256,
      obligationRef: payload.obligationRef,
      extractedFields: [
        { label: "Document filename", value: safeName, sourcePage: 1, confidence: 1 },
        { label: "Submitted contractor", value: payload.contractor, sourcePage: 1, confidence: 0.94 },
        { label: "Matched property", value: property?.name || "Requires confirmation", sourcePage: 1, confidence: 0.91 },
      ],
    };

    updateActiveWorkspace((ws) =>
      appendAudit(
        {
          ...ws,
          evidence: [newItem, ...ws.evidence],
        },
        "Uploaded service document",
        `${newId} · ${safeName}`
      )
    );
    setShowUpload(false);
    setUploadObligation(null);
    notify(`Added ${safeName} to the evidence inbox for human review.`);
  }

  function handleAcceptEvidence(id: string, note: string) {
    if (!requireManagementRole("approve evidence")) return;
    updateActiveWorkspace((ws) => {
      const target = ws.evidence.find((e) => e.id === id);
      const nextEvidence = ws.evidence.map((e) =>
        e.id === id
          ? {
              ...e,
              status: "Accepted as evidence" as const,
              reviewerNote: note,
              reviewedBy: activeUser.name,
              reviewedAt: "Just now",
            }
          : e
      );
      const nextObligations = target?.obligationRef
        ? ws.obligations.map((o) =>
            o.id === target.obligationRef ? { ...o, status: "Completed" as const, dueLabel: "Evidence accepted" } : o
          )
        : ws.obligations;

      return appendAudit(
        { ...ws, evidence: nextEvidence, obligations: nextObligations },
        "Accepted evidence",
        `${id} · ${target?.name || ""}`
      );
    });
    setReviewingEvidenceId(null);
    notify("Document accepted as evidence and recorded in audit trail.");
  }

  function handleRejectEvidence(id: string, note: string) {
    if (!requireManagementRole("reject evidence")) return;
    updateActiveWorkspace((ws) => {
      const target = ws.evidence.find((e) => e.id === id);
      return appendAudit(
        {
          ...ws,
          evidence: ws.evidence.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status: "Rejected" as const,
                  reviewerNote: note,
                  reviewedBy: activeUser.name,
                  reviewedAt: "Just now",
                }
              : e
          ),
        },
        "Rejected / flagged evidence",
        `${id} · ${target?.name || ""}`
      );
    });
    setReviewingEvidenceId(null);
    notify("Evidence flagged for contractor resubmission.");
  }

  function handleCreateActionFromEvidence(item: EvidenceItem, findingText: string) {
    if (!requireContributorRole("raise corrective actions")) return;
    const newId = `ACT-${100 + activeWorkspace.actions.length}`;
    updateActiveWorkspace((ws) =>
      appendAudit(
        {
          ...ws,
          actions: [
            {
              id: newId,
              title: findingText.slice(0, 90),
              sourceFinding: findingText,
              sourceEvidenceId: item.id,
              propertyId: item.propertyId,
              property: item.property,
              contractor: item.contractor,
              priority: "High",
              status: "Open",
              targetDate: "2026-12-18",
            },
            ...ws.actions,
          ],
        },
        "Raised corrective action",
        `${newId} from ${item.id}`
      )
    );
    setReviewingEvidenceId(null);
    setSection("Findings & actions");
    notify(`Created corrective action ${newId} linked to ${item.id}.`);
  }

  function handleAddProperty(p: Omit<PropertyRecord, "id">) {
    if (!requireManagementRole("add properties")) return;
    const newId = `PROP-${100 + activeWorkspace.properties.length}`;
    updateActiveWorkspace((ws) =>
      appendAudit({ ...ws, properties: [{ id: newId, ...p }, ...ws.properties] }, "Added property", `${newId} · ${p.name}`)
    );
    setShowAddProperty(false);
    notify(`Property "${p.name}" added to ${activeWorkspace.name}.`);
  }

  function handleAddAsset(asset: Omit<AssetRecord, "id">) {
    if (!requireManagementRole("register assets")) return;
    const newId = `AST-${200 + activeWorkspace.assets.length}`;
    updateActiveWorkspace((ws) =>
      appendAudit({ ...ws, assets: [{ id: newId, ...asset }, ...ws.assets] }, "Registered asset", `${asset.identifier} · ${asset.name}`)
    );
    notify(`Asset ${asset.identifier} registered.`);
  }

  function handleAddContractor(c: Omit<ContractorRecord, "id" | "initials" | "color">) {
    if (!requireManagementRole("add contractors")) return;
    const words = c.name.trim().split(/\s+/);
    const initials = words.slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "CT";
    const colors: ("violet" | "blue" | "orange")[] = ["violet", "blue", "orange"];
    const color = colors[activeWorkspace.contractors.length % colors.length];
    const newId = `CON-${10 + activeWorkspace.contractors.length}`;

    updateActiveWorkspace((ws) =>
      appendAudit(
        { ...ws, contractors: [{ id: newId, ...c, initials, color }, ...ws.contractors] },
        "Added contractor",
        `${c.name}`
      )
    );
    setShowAddContractor(false);
    notify(`Contractor "${c.name}" added.`);
  }

  function handleToggleContractorCredentials(id: string) {
    if (!requireManagementRole("update contractor credentials")) return;
    updateActiveWorkspace((ws) => {
      const target = ws.contractors.find((c) => c.id === id);
      const nextStatus = target?.credentialsStatus === "Reviewed" ? "Review due" : "Reviewed";
      return appendAudit(
        {
          ...ws,
          contractors: ws.contractors.map((c) => (c.id === id ? { ...c, credentialsStatus: nextStatus } : c)),
        },
        `Updated contractor credentials (${nextStatus})`,
        target?.name || id
      );
    });
    notify("Contractor credential review status updated.");
  }

  function handleAddObligation(o: {
    propertyId: string;
    type: string;
    intervalLabel: string;
    contractor: string;
    dueDate: string;
  }) {
    if (!requireManagementRole("configure maintenance obligations")) return;
    const prop = activeWorkspace.properties.find((p) => p.id === o.propertyId);
    const contractor = activeWorkspace.contractors.find((c) => c.name === o.contractor);
    const newId = `WO-${1850 + activeWorkspace.obligations.length}`;
    const today = "2026-12-06";
    const status = o.dueDate < today ? "Overdue" : o.dueDate <= "2026-12-13" ? "Due soon" : "Upcoming";

    updateActiveWorkspace((ws) =>
      appendAudit(
        {
          ...ws,
          obligations: [
            {
              id: newId,
              propertyId: o.propertyId,
              property: prop?.name || "Unassigned",
              type: o.type,
              intervalLabel: o.intervalLabel,
              contractor: o.contractor,
              dueDate: o.dueDate,
              dueLabel: `Due ${o.dueDate}`,
              status,
              initials: contractor?.initials || "CT",
              color: contractor?.color || "blue",
            },
            ...ws.obligations,
          ],
        },
        "Configured obligation",
        `${newId} · ${o.type}`
      )
    );
    setShowAddObligation(false);
    notify(`Scheduled obligation ${newId} added.`);
  }

  function handleMarkObligationCompleted(id: string) {
    if (!requireManagementRole("mark obligations completed")) return;
    updateActiveWorkspace((ws) =>
      appendAudit(
        {
          ...ws,
          obligations: ws.obligations.map((o) =>
            o.id === id ? { ...o, status: "Completed", dueLabel: "Logged today" } : o
          ),
        },
        "Logged scheduled service",
        id
      )
    );
    notify(`Obligation ${id} marked completed. Attach contractor report when received.`);
  }

  function handleAddAction(a: {
    title: string;
    sourceFinding: string;
    propertyId: string;
    contractor: string;
    priority: ActionPriority;
    targetDate: string;
  }) {
    if (!requireContributorRole("create corrective actions")) return;
    const prop = activeWorkspace.properties.find((p) => p.id === a.propertyId);
    const newId = `ACT-${100 + activeWorkspace.actions.length}`;
    updateActiveWorkspace((ws) =>
      appendAudit(
        {
          ...ws,
          actions: [
            {
              id: newId,
              title: a.title,
              sourceFinding: a.sourceFinding,
              propertyId: a.propertyId,
              property: prop?.name || "Unassigned",
              contractor: a.contractor,
              priority: a.priority,
              status: "Open",
              targetDate: a.targetDate,
            },
            ...ws.actions,
          ],
        },
        "Created corrective action",
        `${newId} · ${a.title}`
      )
    );
    setShowAddAction(false);
    notify(`Corrective action ${newId} created.`);
  }

  function handleUpdateAction(id: string, status: ActionStatus, verificationNote: string) {
    if (!requireContributorRole("update corrective actions")) return;
    updateActiveWorkspace((ws) =>
      appendAudit(
        {
          ...ws,
          actions: ws.actions.map((a) => (a.id === id ? { ...a, status, verificationNote } : a)),
        },
        `Updated action (${status})`,
        id
      )
    );
    setSelectedActionId(null);
    notify(`Action ${id} updated to "${status}".`);
  }

  function handleCreatePack(packData: Omit<EvidencePack, "id" | "createdAt" | "manifestHash">) {
    if (!requireManagementRole("generate evidence packs")) return;
    const newId = `PCK-${Date.now().toString().slice(-6)}`;
    const newPack: EvidencePack = {
      ...packData,
      id: newId,
      createdAt: "Just now",
      manifestHash: `sha256:${crypto.randomUUID().replace(/-/g, "").slice(0, 32)}`,
    };
    updateActiveWorkspace((ws) =>
      appendAudit({ ...ws, packs: [newPack, ...ws.packs] }, "Generated evidence pack", `${newPack.title}`)
    );
    setShowCreatePack(false);
    notify(`Evidence pack "${newPack.title}" generated.`);
  }

  function handleExportPortfolioCsv() {
    const header = ["Record Type", "ID", "Property", "Title / File", "Contractor", "Date / Due", "Status"];
    const rows = [
      ...activeWorkspace.obligations.map((o) => ["Obligation", o.id, o.property, o.type, o.contractor, o.dueDate, o.status]),
      ...activeWorkspace.evidence.map((e) => ["Evidence", e.id, e.property, e.name, e.contractor, e.date, e.status]),
      ...activeWorkspace.actions.map((a) => ["Action", a.id, a.property, a.title, a.contractor, a.targetDate, a.status]),
    ];
    const csv = [header, ...rows].map((r) => r.map((cell) => sanitizeCsvCell(cell)).join(",")).join("\n");
    downloadFile(`${activeWorkspace.name.toLowerCase().replace(/\s+/g, "-")}-assurance-report.csv`, csv, "text/csv;charset=utf-8");
    notify("Downloaded portfolio assurance CSV report.");
  }

  function handleExportPackJson(pack: EvidencePack) {
    const prop = activeWorkspace.properties.find((p) => p.name === pack.property);
    const bundle = {
      pack,
      organisation: activeWorkspace.name,
      disclaimer: "Supporting evidence bundle only. Not an official statutory certification or compliance verdict.",
      property: prop || null,
      assets: prop ? activeWorkspace.assets.filter((a) => a.propertyId === prop.id) : [],
      obligations: prop ? activeWorkspace.obligations.filter((o) => o.propertyId === prop.id) : [],
      evidence: prop
        ? activeWorkspace.evidence
            .filter((e) => e.propertyId === prop.id)
            .map((e) => ({ id: e.id, name: e.name, sha256: e.sha256, status: e.status, reviewedBy: e.reviewedBy }))
        : [],
      actions: prop ? activeWorkspace.actions.filter((a) => a.propertyId === prop.id) : [],
    };
    downloadFile(`${pack.id.toLowerCase()}-manifest.json`, JSON.stringify(bundle, null, 2), "application/json");
    notify(`Downloaded manifest bundle for ${pack.title}.`);
  }

  function handleExportPackCsv(pack: EvidencePack) {
    const prop = activeWorkspace.properties.find((p) => p.name === pack.property);
    const items = prop ? activeWorkspace.evidence.filter((e) => e.propertyId === prop.id) : activeWorkspace.evidence;
    const csv = [
      ["Pack ID", "Property", "Document ID", "Filename", "SHA-256", "Status", "Reviewed By"],
      ...items.map((e) => [pack.id, e.property, e.id, e.name, e.sha256, e.status, e.reviewedBy || "Pending"]),
    ]
      .map((r) => r.map((c) => sanitizeCsvCell(c)).join(","))
      .join("\n");
    downloadFile(`${pack.id.toLowerCase()}-summary.csv`, csv, "text/csv;charset=utf-8");
    notify(`Downloaded CSV summary for ${pack.title}.`);
  }

  function handleUpdateSettings(nextSettings: EscalationSettings) {
    if (!requireManagementRole("update workspace settings")) return;
    updateActiveWorkspace((ws) => appendAudit({ ...ws, settings: nextSettings }, "Updated workspace rules", "Escalation & review controls"));
    notify("Workspace assurance rules saved.");
  }

  function handleResetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    setWorkspaces(initialWorkspaces);
    setActiveOrgId(initialWorkspaces[0].id);
    notify("Sample portfolio data restored.");
  }

  const reviewingEvidence = activeWorkspace.evidence.find((e) => e.id === reviewingEvidenceId) || null;
  const selectedProperty = activeWorkspace.properties.find((p) => p.id === selectedPropertyId) || null;
  const selectedAction = activeWorkspace.actions.find((a) => a.id === selectedActionId) || null;
  const selectedContractor = activeWorkspace.contractors.find((c) => c.id === selectedContractorId) || null;

  const pageTitle = section === "Overview" ? "Portfolio overview" : section;

  function renderMainContent() {
    if (section === "Properties & sites") {
      return (
        <PropertiesView
          workspace={activeWorkspace}
          onSelectProperty={(p) => setSelectedPropertyId(p.id)}
          onOpenAddProperty={() => setShowAddProperty(true)}
        />
      );
    }
    if (section === "Contractors") {
      return (
        <ContractorsView
          workspace={activeWorkspace}
          onSelectContractor={(c) => setSelectedContractorId(c.id)}
          onOpenAddContractor={() => setShowAddContractor(true)}
        />
      );
    }
    if (section === "Maintenance calendar") {
      return (
        <CalendarView
          workspace={activeWorkspace}
          onOpenAddObligation={() => setShowAddObligation(true)}
          onMarkObligationCompleted={handleMarkObligationCompleted}
          onUploadForObligation={(item) => {
            setUploadObligation(item);
            setShowUpload(true);
          }}
          onExportCalendar={handleExportPortfolioCsv}
        />
      );
    }
    if (section === "Findings & actions") {
      return (
        <ActionsView
          workspace={activeWorkspace}
          onSelectAction={(a) => setSelectedActionId(a.id)}
          onOpenNewAction={() => setShowAddAction(true)}
        />
      );
    }
    if (section === "Evidence packs") {
      return (
        <EvidencePacksView
          workspace={activeWorkspace}
          onOpenCreatePack={() => setShowCreatePack(true)}
          onExportPackJson={handleExportPackJson}
          onExportPackCsv={handleExportPackCsv}
        />
      );
    }
    if (section === "Analytics & reports") {
      return <AnalyticsView workspace={activeWorkspace} onExportPortfolioCsv={handleExportPortfolioCsv} />;
    }
    if (section === "Settings") {
      return (
        <SettingsView
          workspace={activeWorkspace}
          activeUser={activeUser}
          isAuthenticated={isAuthenticated}
          onUpdateSettings={handleUpdateSettings}
          onResetDemo={handleResetDemo}
          onSignOut={handleSignOut}
          onDeleteAccount={handleDeleteRegisteredAccount}
        />
      );
    }

    const showOverviewUpper = section === "Overview";

    return (
      <>
        {showOverviewUpper && (
          <>
            <div className="scope-banner">
              <div className="scope-icon">
                <ShieldCheck size={17} />
              </div>
              <div>
                <strong>Evidence position across your portfolio</strong>
                <span>
                  {activeWorkspace.properties.length} properties <b>·</b> {activeWorkspace.jurisdiction} <b>·</b>{" "}
                  Records reviewed separately from compliance decisions
                </span>
              </div>
              <button
                type="button"
                className={`scope-filter ${showFiltersBar ? "scope-filter-active" : ""}`}
                onClick={() => setShowFiltersBar(!showFiltersBar)}
              >
                <SlidersHorizontal size={14} /> Filters{" "}
                {portfolioPropertyFilter !== "All" && <span className="filter-badge">1</span>}
              </button>
            </div>

            {showFiltersBar && (
              <div className="portfolio-filter-strip">
                <label className="field-label inline-select">
                  Filter by property
                  <select
                    value={portfolioPropertyFilter}
                    onChange={(e) => setPortfolioPropertyFilter(e.target.value)}
                  >
                    <option value="All">All properties ({activeWorkspace.properties.length})</option>
                    {activeWorkspace.properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                {portfolioPropertyFilter !== "All" && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setPortfolioPropertyFilter("All")}
                  >
                    Clear filter
                  </button>
                )}
              </div>
            )}

            <section className="metrics-grid" aria-label="Portfolio metrics">
              <article className="metric-card">
                <div className="metric-top">
                  <span className="metric-label">Evidence reviewed</span>
                  <span className="metric-icon mint">
                    <FileCheck2 size={18} />
                  </span>
                </div>
                <div className="metric-value num-cell">
                  {acceptedCount}
                  <span className="metric-total"> / {totalEvidenceCount}</span>
                </div>
                <div className="metric-footer">
                  <div className="metric-bottom">
                    <div className="metric-track">
                      <i style={{ width: `${coveragePct}%` }} />
                    </div>
                    <span className="num-cell">{coveragePct}% accepted</span>
                  </div>
                  <div className="metric-trend trend-up">
                    <ArrowUpRight size={14} /> Human verified
                  </div>
                </div>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span className="metric-label">Overdue obligations</span>
                  <span className="metric-icon coral">
                    <Clock3 size={18} />
                  </span>
                </div>
                <div className="metric-value num-cell">{overdueCount}</div>
                <div className="metric-footer">
                  <div className="metric-bottom">
                    <span className="metric-indicator">Configured site schedules</span>
                  </div>
                  <div className="metric-trend trend-down">
                    <ArrowDownRight size={14} /> Tracked daily
                  </div>
                </div>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span className="metric-label">Evidence to review</span>
                  <span className="metric-icon amber">
                    <FolderOpen size={18} />
                  </span>
                </div>
                <div className="metric-value num-cell">{needsReviewCount}</div>
                <div className="metric-footer">
                  <div className="metric-bottom">
                    <span className="metric-indicator">Awaiting sign-off</span>
                  </div>
                  <div className="metric-trend trend-neutral">Original files preserved</div>
                </div>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span className="metric-label">Open corrective actions</span>
                  <span className="metric-icon blue">
                    <Wrench size={18} />
                  </span>
                </div>
                <div className="metric-value num-cell">{openActionsList.length}</div>
                <div className="metric-footer">
                  <div className="metric-bottom">
                    <span className="metric-indicator num-cell">
                      {awaitingVerificationCount} awaiting verification
                    </span>
                  </div>
                  <div className="metric-trend trend-up num-cell">
                    <ArrowDown size={14} /> {closedActionsCount} closed
                  </div>
                </div>
              </article>
            </section>

            <section className="main-grid">
              <article className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-kicker">Portfolio activity</div>
                    <h2>Evidence over time</h2>
                  </div>
                  <button
                    type="button"
                    className="select-button"
                    onClick={() =>
                      setPeriod(period === "Last 7 months" ? "Last 30 days" : "Last 7 months")
                    }
                  >
                    {period}
                    <ChevronDown size={14} />
                  </button>
                </div>
                <div className="chart-summary">
                  <strong className="num-cell">{period === "Last 7 months" ? 486 : 118}</strong>
                  <span>records received</span>
                  <span className="summary-sep">·</span>
                  <span>
                    of which <b className="num-cell">{period === "Last 7 months" ? 391 : 96} reviewed</b>
                  </span>
                  <span className="chart-change num-cell">
                    <ArrowUpRight size={13} /> {period === "Last 7 months" ? "12.6%" : "8.2%"}
                  </span>
                </div>
                <div className="chart">
                  <div className="chart-y num-cell">
                    <span>100</span>
                    <span>75</span>
                    <span>50</span>
                    <span>25</span>
                    <span>0</span>
                  </div>
                  <div className="chart-plot">
                    <div className="chart-gridlines">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="bar-groups">
                      {chartData.map((item) => (
                        <div className="bar-group" key={item.month} title={`${item.month}: ${item.received} received, ${item.reviewed} reviewed`}>
                          <div className="bar-pair">
                            <i className="bar received" style={{ height: `${item.received}%` }} />
                            <i className="bar reviewed" style={{ height: `${item.reviewed}%` }} />
                          </div>
                          <span>{item.month}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="chart-legend">
                  <span>
                    <i className="legend-dot received-dot" /> Received
                  </span>
                  <span>
                    <i className="legend-dot reviewed-dot" /> Reviewed
                  </span>
                  <span className="chart-note">Historical trend series</span>
                </div>
              </article>

              <article className="panel attention-panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-kicker">Needs attention</div>
                    <h2>Priority overview</h2>
                  </div>
                  <IconButton label="Open analytics" onClick={() => setSection("Analytics & reports")}>
                    <MoreHorizontal size={18} />
                  </IconButton>
                </div>
                <div className="attention-list">
                  <button type="button" onClick={() => setSection("Maintenance calendar")}>
                    <span className="attention-icon red">
                      <Clock3 size={16} />
                    </span>
                    <span className="attention-copy">
                      <strong>Overdue maintenance</strong>
                      <small>Needs a follow-up</small>
                    </span>
                    <b className="attention-number red-text num-cell">{overdueCount}</b>
                    <ChevronRight size={15} />
                  </button>
                  <button type="button" onClick={() => setSection("Evidence inbox")}>
                    <span className="attention-icon gold">
                      <FileText size={16} />
                    </span>
                    <span className="attention-copy">
                      <strong>Evidence awaiting review</strong>
                      <small>In the inbox</small>
                    </span>
                    <b className="attention-number gold-text num-cell">{needsReviewCount}</b>
                    <ChevronRight size={15} />
                  </button>
                  <button type="button" onClick={() => setSection("Findings & actions")}>
                    <span className="attention-icon blue-soft">
                      <Wrench size={16} />
                    </span>
                    <span className="attention-copy">
                      <strong>Open corrective actions</strong>
                      <small>Track through closure</small>
                    </span>
                    <b className="attention-number blue-text num-cell">{openActionsList.length}</b>
                    <ChevronRight size={15} />
                  </button>
                </div>
                <div className="attention-footer">
                  <div className="priority-avatars">
                    {activeWorkspace.contractors.slice(0, 3).map((c) => (
                      <Avatar key={c.id} initials={c.initials} color={c.color} />
                    ))}
                  </div>
                  <span>{activeWorkspace.contractors.length} external service providers</span>
                </div>
              </article>
            </section>

            <section className="panel work-panel">
              <div className="panel-heading work-heading">
                <div>
                  <div className="panel-kicker">Upcoming obligations</div>
                  <h2>
                    Maintenance schedule <span className="heading-count">{filteredObligations.length}</span>
                  </h2>
                  <p>Configured service events and their current evidence status.</p>
                </div>
                <button type="button" className="text-link" onClick={() => setSection("Maintenance calendar")}>
                  View calendar <ArrowRight size={15} />
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Property / Reference</th>
                      <th>Service</th>
                      <th>Responsible contractor</th>
                      <th>Due date</th>
                      <th>Status</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredObligations.slice(0, 5).map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="property-cell">
                            <span className="property-icon">
                              <Building2 size={15} />
                            </span>
                            <span>
                              <strong>{item.property}</strong>
                              <small>{item.id}</small>
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className="service-cell">{item.type}</span>
                        </td>
                        <td>
                          <div className="contractor-cell">
                            <Avatar initials={item.initials} color={item.color} />
                            <span>{item.contractor}</span>
                          </div>
                        </td>
                        <td>
                          <span className={item.status === "Overdue" ? "due-overdue" : "due-normal"}>
                            {item.dueLabel}
                          </span>
                        </td>
                        <td>
                          <StatusPill status={item.status} />
                        </td>
                        <td>
                          {item.status !== "Completed" ? (
                            <button
                              type="button"
                              className="review-button"
                              onClick={() => {
                                setUploadObligation(item);
                                setShowUpload(true);
                              }}
                            >
                              Add record <ArrowRight size={13} />
                            </button>
                          ) : (
                            <span className="accepted-check">
                              <Check size={15} />
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        <section className="panel evidence-panel">
          <div className="panel-heading work-heading">
            <div>
              <div className="panel-kicker">Universal evidence inbox</div>
              <h2>
                {section === "Evidence inbox" ? "All submitted records" : "Recently received"}{" "}
                <span className="heading-count">{needsReviewCount}</span>
              </h2>
              <p>Documents from external contractors remain separate from accepted evidence until verified.</p>
            </div>
            <div className="evidence-actions">
              <label className="search-box">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search evidence"
                />
              </label>
              <button
                type="button"
                className="button button-secondary button-small"
                onClick={() => {
                  setUploadObligation(null);
                  setShowUpload(true);
                }}
              >
                <Upload size={15} /> Upload
              </button>
            </div>
          </div>

          <div className="filter-bar">
            {(["All", "Needs review", "Accepted as evidence", "Rejected"] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`seg-btn ${evidenceFilter === st ? "seg-active" : ""}`}
                onClick={() => setEvidenceFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Property</th>
                  <th>Submitted by</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredEvidence.map((item) => (
                  <tr key={item.id} className="clickable-row" onClick={() => setReviewingEvidenceId(item.id)}>
                    <td>
                      <div className="document-cell">
                        <span className={`file-type file-${item.kind.toLowerCase()}`}>{item.kind}</span>
                        <span>
                          <strong>{item.name}</strong>
                          <small>{item.id}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="service-cell">{item.property}</span>
                    </td>
                    <td>
                      <div className="contractor-cell">
                        <span className="submitter-icon">
                          <Users size={13} />
                        </span>
                        <span>{item.contractor}</span>
                      </div>
                    </td>
                    <td>
                      <span className="received-date num-cell">{item.date}</span>
                    </td>
                    <td>
                      <StatusPill status={item.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="review-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReviewingEvidenceId(item.id);
                        }}
                      >
                        {item.status === "Needs review" ? "Review" : "Inspect"} <ArrowRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredEvidence.length === 0 && (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      No evidence matches your current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="panel-bottom">
            <span>
              Showing <strong className="num-cell">{filteredEvidence.length}</strong> documents{" "}
              <span className="demo-note">· Original files remain unchanged</span>
            </span>
            {section !== "Evidence inbox" && (
              <button type="button" className="text-link" onClick={() => setSection("Evidence inbox")}>
                Open full inbox <ArrowRight size={14} />
              </button>
            )}
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">
            <Flame size={20} strokeWidth={2.3} />
          </span>
          <span className="brand-name">
            sajag<span>ops</span>
          </span>
          <button
            type="button"
            className="mobile-close icon-button"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          >
            <X size={17} />
          </button>
        </div>

        <div className="org-switch-wrap">
          <button
            type="button"
            className="org-switch"
            onClick={() => setShowOrgMenu(!showOrgMenu)}
            aria-expanded={showOrgMenu}
          >
            <span className="org-avatar">{activeWorkspace.shortCode}</span>
            <span className="org-copy">
              <strong>{activeWorkspace.name}</strong>
              <small>{activeWorkspace.planLabel}</small>
            </span>
            <ChevronDown size={15} className="muted-icon" />
          </button>
          {showOrgMenu && (
            <div className="org-menu">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  className={ws.id === activeWorkspace.id ? "org-menu-active" : ""}
                  onClick={() => {
                    setActiveOrgId(ws.id);
                    setPortfolioPropertyFilter("All");
                    setShowOrgMenu(false);
                    notify(`Switched workspace to ${ws.name}.`);
                  }}
                >
                  <span className="org-avatar small-avatar">{ws.shortCode}</span>
                  <span>
                    <strong>{ws.name}</strong>
                    <small>{ws.properties.length} sites · {ws.jurisdiction}</small>
                  </span>
                  {ws.id === activeWorkspace.id && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-scroll">
          {navSections.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map(({ label, icon: Icon, count }) => (
                <button
                  key={label}
                  type="button"
                  className={`nav-item ${section === label ? "nav-active" : ""}`}
                  onClick={() => {
                    setSection(label);
                    setMobileNav(false);
                  }}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                  {count !== undefined && <span className="nav-count num-cell">{count}</span>}
                </button>
              ))}
            </div>
          ))}
          <div className="nav-group">
            <div className="nav-label">Preferences</div>
            <button
              type="button"
              className={`nav-item ${section === "Settings" ? "nav-active" : ""}`}
              onClick={() => {
                setSection("Settings");
                setMobileNav(false);
              }}
            >
              <Settings2 size={17} strokeWidth={1.8} />
              <span>Settings</span>
            </button>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-card-head">
              <div className="plan-icon">
                <UserPlus size={15} />
              </div>
              <strong>Contractor onboarding</strong>
            </div>
            <p>Invite providers so inspection reports flow directly into your inbox.</p>
            <button type="button" onClick={() => setShowAddContractor(true)}>
              Invite a contractor <ArrowRight size={14} />
            </button>
          </div>
          <button type="button" className="help-link" onClick={() => setShowHelp(true)}>
            <LifeBuoy size={16} /> Assurance guide <ArrowUpRight size={14} />
          </button>
          <div className="profile-row">
            <span className="user-avatar">{activeUser.initials}</span>
            <span className="profile-copy">
              <strong>{activeUser.name}</strong>
              <small title={`${activeUser.email} (${activeUser.role})`}>
                {isAuthenticated ? `${activeUser.role} · ${activeUser.email}` : activeUser.email}
              </small>
            </span>
            <IconButton label="Account & session menu" onClick={() => setShowUserMenu(!showUserMenu)}>
              <MoreHorizontal size={18} className="muted-icon" />
            </IconButton>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              type="button"
              className="mobile-menu icon-button"
              aria-label="Open menu"
              onClick={() => setMobileNav(true)}
            >
              <Menu size={19} />
            </button>
            <span>{activeWorkspace.name}</span>
            <ChevronRight size={14} />
            <strong>{pageTitle}</strong>
          </div>
          <div className="topbar-right">
            <IconButton label="Assurance guide" onClick={() => setShowHelp(true)}>
              <CircleHelp size={18} />
            </IconButton>
            <div className="notification-wrap">
              <IconButton label="Notifications" onClick={() => setShowNotifications(!showNotifications)}>
                <Bell size={18} />
                {(needsReviewCount > 0 || overdueCount > 0) && <i className="notification-dot" />}
              </IconButton>
              {showNotifications && (
                <div className="notification-popover">
                  <strong>Notifications</strong>
                  <button
                    type="button"
                    className="notif-item"
                    onClick={() => {
                      setSection("Evidence inbox");
                      setShowNotifications(false);
                    }}
                  >
                    <b>{needsReviewCount} items need review</b>
                    <span>Submitted contractor records awaiting human verification.</span>
                  </button>
                  <button
                    type="button"
                    className="notif-item"
                    onClick={() => {
                      setSection("Maintenance calendar");
                      setShowNotifications(false);
                    }}
                  >
                    <b>{overdueCount} overdue obligation{overdueCount === 1 ? "" : "s"}</b>
                    <span>Review configured property schedules and follow up.</span>
                  </button>
                </div>
              )}
            </div>
            <div className="user-menu-wrap">
              <button
                type="button"
                className="user-menu-trigger"
                aria-expanded={showUserMenu}
                aria-label="Open account menu"
                onClick={() => {
                  setShowUserMenu(!showUserMenu);
                  setShowNotifications(false);
                }}
              >
                <span className="user-avatar top-user">{activeUser.initials}</span>
                <span className="user-trigger-meta">
                  <strong>{activeUser.name}</strong>
                  <small>{isAuthenticated ? activeUser.role : "Preview"}</small>
                </span>
                <ChevronDown size={14} className="muted-icon" />
              </button>

              {showUserMenu && (
                <div className="user-popover">
                  <div className="user-popover-head">
                    <span className="user-avatar">{activeUser.initials}</span>
                    <div>
                      <strong>
                        {activeUser.name}{" "}
                        <span className={`role-chip role-${activeUser.role}`}>{activeUser.role}</span>
                      </strong>
                      <small>{activeUser.email}</small>
                      <small className="user-status-line">
                        <UserCheck size={12} />{" "}
                        {isAuthenticated ? `Signed in · ${activeUser.organisationName}` : "Preview mode (not signed in)"}
                      </small>
                    </div>
                  </div>

                  {authSession?.mode === "local" && authSession.testPersonas.length > 0 && (
                    <div className="user-popover-section">
                      <span className="user-popover-label">Switch test user (RBAC)</span>
                      <div className="user-switch-list">
                        {authSession.testPersonas.map((persona) => {
                          const isCurrent = isAuthenticated && activeUser.id === persona.id;
                          return (
                            <button
                              key={persona.id}
                              type="button"
                              className={`user-switch-item ${isCurrent ? "user-switch-active" : ""}`}
                              disabled={Boolean(switchingPersonaId)}
                              onClick={() => handleQuickSwitchPersona(persona)}
                            >
                              <span className="user-avatar small-user-avatar">{persona.initials}</span>
                              <span>
                                <b>{persona.name}</b>
                                <small>
                                  {persona.role} · {persona.organisationName}
                                </small>
                              </span>
                              {isCurrent && <Check size={14} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="user-popover-actions">
                    <Link href="/login" className="user-menu-action" onClick={() => setShowUserMenu(false)}>
                      <LogIn size={14} /> Sign in / User directory
                    </Link>
                    <Link href="/register" className="user-menu-action" onClick={() => setShowUserMenu(false)}>
                      <UserPlus size={14} /> Create account
                    </Link>
                    <button
                      type="button"
                      className="user-menu-action"
                      onClick={() => {
                        setSection("Settings");
                        setShowUserMenu(false);
                      }}
                    >
                      <Settings2 size={14} /> Account &amp; settings
                    </button>
                    {isAuthenticated && (
                      <button type="button" className="user-menu-action user-menu-signout" onClick={handleSignOut}>
                        <LogOut size={14} /> Sign out
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-mark">
                  <Activity size={13} />
                </span>{" "}
                Fire &amp; life-safety assurance <span className="eyebrow-line" />
              </div>
              <h1>{pageTitle}</h1>
              <p className="page-subtitle">
                Know what was due. Prove what was done. Close what wasn&apos;t.
              </p>
            </div>
            <div className="heading-actions">
              <button type="button" className="button button-secondary" onClick={handleExportPortfolioCsv}>
                <Download size={16} /> Export report
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  setUploadObligation(null);
                  setShowUpload(true);
                }}
              >
                <Plus size={16} /> Add evidence
              </button>
            </div>
          </div>

          {renderMainContent()}

          <footer className="app-footer">
            <span>
              SajagOps <i>·</i> Evidence and accountability for every site.
            </span>
            <span>
              <MapPin size={14} /> {activeWorkspace.jurisdiction} workspace <i>·</i> Audit-ready records
            </span>
          </footer>
        </div>
      </main>

      {showUpload && (
        <UploadEvidenceModal
          workspace={activeWorkspace}
          defaultObligation={uploadObligation}
          onClose={() => {
            setShowUpload(false);
            setUploadObligation(null);
          }}
          onSubmit={handleUploadEvidence}
        />
      )}

      {reviewingEvidence && (
        <EvidenceReviewDrawer
          item={reviewingEvidence}
          onClose={() => setReviewingEvidenceId(null)}
          onAccept={handleAcceptEvidence}
          onReject={handleRejectEvidence}
          onCreateAction={handleCreateActionFromEvidence}
        />
      )}

      {selectedProperty && (
        <PropertyDetailDrawer
          property={selectedProperty}
          assets={activeWorkspace.assets.filter((a) => a.propertyId === selectedProperty.id)}
          obligations={activeWorkspace.obligations.filter((o) => o.propertyId === selectedProperty.id)}
          onClose={() => setSelectedPropertyId(null)}
          onAddAsset={handleAddAsset}
        />
      )}

      {selectedAction && (
        <ActionDetailDrawer
          action={selectedAction}
          onClose={() => setSelectedActionId(null)}
          onUpdateAction={handleUpdateAction}
        />
      )}

      {selectedContractor && (
        <ContractorDetailDrawer
          contractor={selectedContractor}
          obligations={activeWorkspace.obligations}
          onClose={() => setSelectedContractorId(null)}
          onToggleCredentials={handleToggleContractorCredentials}
        />
      )}

      {showAddProperty && (
        <AddPropertyModal onClose={() => setShowAddProperty(false)} onSubmit={handleAddProperty} />
      )}
      {showAddContractor && (
        <AddContractorModal onClose={() => setShowAddContractor(false)} onSubmit={handleAddContractor} />
      )}
      {showAddObligation && (
        <AddObligationModal
          workspace={activeWorkspace}
          onClose={() => setShowAddObligation(false)}
          onSubmit={handleAddObligation}
        />
      )}
      {showAddAction && (
        <AddActionModal
          workspace={activeWorkspace}
          onClose={() => setShowAddAction(false)}
          onSubmit={handleAddAction}
        />
      )}
      {showCreatePack && (
        <CreatePackModal
          workspace={activeWorkspace}
          onClose={() => setShowCreatePack(false)}
          onSubmit={handleCreatePack}
        />
      )}
      {showHelp && <HelpGuideModal onClose={() => setShowHelp(false)} />}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={16} /> {toast}
        </div>
      )}
    </div>
  );
}
