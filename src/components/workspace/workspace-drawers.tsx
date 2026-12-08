"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Check, FileText, ShieldCheck, Upload, XCircle } from "lucide-react";
import type {
  ActionPriority,
  ActionStatus,
  AssetRecord,
  BuildingRecord,
  ContractorRecord,
  CorrectiveAction,
  EvidenceItem,
  EvidencePack,
  ObligationItem,
  OrganisationWorkspace,
  PropertyRecord,
} from "@/types/workspace";
import { Drawer, Modal, StatusPill } from "./ui-primitives";
import { sanitizeFilename, validateEvidenceFileContent } from "@/lib/safe-input";

export function UploadEvidenceModal({
  workspace,
  defaultObligation,
  onClose,
  onSubmit,
}: {
  workspace: OrganisationWorkspace;
  defaultObligation?: ObligationItem | null;
  onClose: () => void;
  onSubmit: (payload: {
    file: File;
    sha256: string;
    propertyId: string;
    contractor: string;
    obligationRef?: string;
  }) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [propertyId, setPropertyId] = useState(
    defaultObligation?.propertyId || workspace.properties[0]?.id || ""
  );
  const [contractor, setContractor] = useState(
    defaultObligation?.contractor || workspace.contractors[0]?.name || "Manual upload"
  );
  const [obligationRef, setObligationRef] = useState(defaultObligation?.id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a file to upload.");
      return;
    }
    if (selectedFile.size === 0 || selectedFile.size > 20 * 1024 * 1024) {
      setError("File must be non-empty and under 20 MB.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const buffer = await selectedFile.arrayBuffer();
      const safeName = sanitizeFilename(selectedFile.name);
      const inferredMime =
        selectedFile.type ||
        (safeName.toLowerCase().endsWith(".csv") ? "text/csv" : "");
      const check = validateEvidenceFileContent(inferredMime, safeName, new Uint8Array(buffer));
      if (!check.valid) {
        setError(check.reason || "Unsupported or invalid file contents.");
        return;
      }
      const digest = await crypto.subtle.digest("SHA-256", buffer);
      const sha256 = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      onSubmit({
        file: selectedFile,
        sha256,
        propertyId,
        contractor,
        obligationRef: obligationRef || undefined,
      });
    } catch {
      setError("Unable to process file checksum.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Add service evidence"
      subtitle="Original submitted files are preserved unchanged with a SHA-256 checksum for human review."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={handleConfirm}>
        <button
          type="button"
          className="drop-zone"
          onClick={() => fileRef.current?.click()}
        >
          <span className="drop-icon">
            <FileText size={19} />
          </span>
          <strong>{selectedFile ? selectedFile.name : "Choose a file to upload"}</strong>
          <small>
            {selectedFile
              ? `${(selectedFile.size / 1024).toFixed(1)} KB · Ready for ingestion`
              : "PDF, JPG, PNG, DOCX, XLSX or CSV · 20 MB max"}
          </small>
          <span className="button button-primary button-small">
            <Upload size={13} /> {selectedFile ? "Change file" : "Browse files"}
          </span>
        </button>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx,.csv"
          onChange={(e) => {
            const f = e.target.files?.[0] || null;
            setSelectedFile(f);
            setError("");
          }}
        />

        <div className="form-grid-2">
          <label className="field-label">
            Property
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
              {workspace.properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Submitted by contractor
            <select value={contractor} onChange={(e) => setContractor(e.target.value)}>
              {workspace.contractors.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
              <option value="Manual upload">Internal facilities upload</option>
            </select>
          </label>
        </div>

        <label className="field-label">
          Match to scheduled obligation (optional)
          <select value={obligationRef} onChange={(e) => setObligationRef(e.target.value)}>
            <option value="">Unmatched — triage in inbox</option>
            {workspace.obligations
              .filter((o) => !propertyId || o.propertyId === propertyId)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} · {o.type} ({o.dueDate})
                </option>
              ))}
          </select>
        </label>

        {error && <div className="form-error">{error}</div>}

        <div className="upload-note">
          <ShieldCheck size={14} /> Original document remains immutable; human review is required before acceptance.
        </div>

        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Ingesting…" : "Add to evidence inbox"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function EvidenceReviewDrawer({
  item,
  onClose,
  onAccept,
  onReject,
  onCreateAction,
}: {
  item: EvidenceItem;
  onClose: () => void;
  onAccept: (id: string, note: string) => void;
  onReject: (id: string, note: string) => void;
  onCreateAction: (item: EvidenceItem, findingText: string) => void;
}) {
  const [note, setNote] = useState(item.reviewerNote || "");
  const [findingText, setFindingText] = useState(
    item.extractedFields.find((f) => f.label.toLowerCase().includes("finding"))?.value ||
      `Follow-up required from ${item.name}`
  );

  return (
    <Drawer
      kicker={`Evidence review · ${item.id}`}
      title={item.name}
      subtitle={`${item.property} · Submitted by ${item.contractor} · ${item.date}`}
      onClose={onClose}
    >
      <div className="drawer-section">
        <div className="drawer-meta-row">
          <StatusPill status={item.status} />
          <span className="mono-meta num-cell">
            {(item.byteSize / 1024).toFixed(1)} KB · SHA-256 {item.sha256.slice(0, 16)}…
          </span>
        </div>
        {item.obligationRef && (
          <p className="drawer-note-line">
            Matched obligation: <strong>{item.obligationRef}</strong>
          </p>
        )}
      </div>

      <div className="drawer-section">
        <div className="section-label-row">
          <h3>Extracted fields (requires human verification)</h3>
        </div>
        <p className="drawer-helper">
          Extracted values include source page references. Review against the original document before accepting.
        </p>
        <div className="extracted-list">
          {item.extractedFields.map((field) => (
            <div className="extracted-row" key={field.label}>
              <div>
                <span className="extracted-label">{field.label}</span>
                <strong>{field.value}</strong>
              </div>
              <span className="extracted-prov num-cell">
                p.{field.sourcePage} · {Math.round(field.confidence * 100)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="drawer-section">
        <label className="field-label">
          Reviewer decision notes
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Record verification notes, asset checks, or reason for rejection..."
          />
        </label>

        <div className="drawer-actions-row">
          <button
            type="button"
            className="button button-primary"
            onClick={() => onAccept(item.id, note || "Verified against property schedule and asset register.")}
          >
            <Check size={14} /> Accept as evidence
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => onReject(item.id, note || "Returned for clarification or missing signature.")}
          >
            <XCircle size={14} /> Reject / Request resubmission
          </button>
        </div>
      </div>

      <div className="drawer-section">
        <h3>Escalate a finding into a corrective action</h3>
        <label className="field-label">
          Finding summary (linked to {item.id})
          <input value={findingText} onChange={(e) => setFindingText(e.target.value)} />
        </label>
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={() => onCreateAction(item, findingText)}
        >
          <AlertTriangle size={14} /> Create corrective action
        </button>
      </div>
    </Drawer>
  );
}

export function PropertyDetailDrawer({
  property,
  buildings,
  assets,
  obligations,
  onClose,
  onAddAsset,
  onAddBuilding,
}: {
  property: PropertyRecord;
  buildings: BuildingRecord[];
  assets: AssetRecord[];
  obligations: ObligationItem[];
  onClose: () => void;
  onAddAsset: (asset: Omit<AssetRecord, "id" | "qrCodeValue">) => void;
  onAddBuilding: (propertyId: string, name: string, floors: string[]) => void;
}) {
  const [showAddAsset, setShowAddAsset] = useState(false);
  const [showAddBuilding, setShowAddBuilding] = useState(false);
  const [buildingName, setBuildingName] = useState("");
  const [floorsText, setFloorsText] = useState("Ground Floor, 1st Floor, 2nd Floor");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Fire extinguisher");
  const [identifier, setIdentifier] = useState("");
  const [building, setBuilding] = useState(buildings[0]?.name || "Main Building");
  const [floor, setFloor] = useState(buildings[0]?.floors[0] || "Ground Floor");
  const [locationDetail, setLocationDetail] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");

  function submitBuilding(e: React.FormEvent) {
    e.preventDefault();
    if (!buildingName.trim()) return;
    const floors = floorsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onAddBuilding(property.id, buildingName.trim(), floors.length ? floors : ["Ground Floor"]);
    setBuildingName("");
    setShowAddBuilding(false);
  }

  function submitAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !identifier.trim()) return;
    onAddAsset({
      propertyId: property.id,
      building: building.trim() || "Main Building",
      floor: floor.trim() || "Ground Floor",
      locationDetail: locationDetail.trim() || "Site register location",
      name: name.trim(),
      category,
      identifier: identifier.trim().toUpperCase(),
      manufacturer: manufacturer.trim() || "Unspecified",
      model: model.trim() || "Standard",
      installedOn: new Date().toISOString().slice(0, 10),
      lastServiced: "Pending first inspection",
      status: "Active",
    });
    setName("");
    setIdentifier("");
    setLocationDetail("");
    setManufacturer("");
    setModel("");
    setShowAddAsset(false);
  }

  return (
    <Drawer
      kicker={`Site profile · ${property.id}`}
      title={property.name}
      subtitle={`${property.type} · ${property.address} · ${property.jurisdiction}`}
      onClose={onClose}
    >
      <div className="drawer-section">
        <div className="section-label-row">
          <h3>Buildings &amp; floors ({buildings.length})</h3>
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => setShowAddBuilding(!showAddBuilding)}
          >
            {showAddBuilding ? "Close" : "+ Add building"}
          </button>
        </div>

        {showAddBuilding && (
          <form className="inline-card-form" onSubmit={submitBuilding}>
            <label className="field-label">
              Building name
              <input
                required
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                placeholder="e.g. Dyeing Annex B"
              />
            </label>
            <label className="field-label">
              Floors (comma separated)
              <input value={floorsText} onChange={(e) => setFloorsText(e.target.value)} />
            </label>
            <button type="submit" className="button button-primary button-small">
              Save building
            </button>
          </form>
        )}

        <div className="extracted-list">
          {buildings.map((b) => (
            <div className="extracted-row" key={b.id}>
              <div>
                <strong>{b.name}</strong>
                <small className="cell-sub">{b.floors.join(" · ")}</small>
              </div>
              <span className="extracted-prov num-cell">{b.floors.length} floors</span>
            </div>
          ))}
          {buildings.length === 0 && <p className="drawer-helper">No buildings mapped yet.</p>}
        </div>
      </div>

      <div className="drawer-section">
        <div className="section-label-row">
          <h3>Registered assets ({assets.length})</h3>
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => setShowAddAsset(!showAddAsset)}
          >
            {showAddAsset ? "Close form" : "+ Register asset"}
          </button>
        </div>

        {showAddAsset && (
          <form className="inline-card-form" onSubmit={submitAsset}>
            <div className="form-grid-2">
              <label className="field-label">
                Asset name
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Main Alarm Panel" />
              </label>
              <label className="field-label">
                Category
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option>Fire extinguisher</option>
                  <option>Fire alarm</option>
                  <option>Exit &amp; emergency lighting</option>
                  <option>Fire pump</option>
                  <option>Hydrant &amp; hose reel</option>
                  <option>Sprinkler system</option>
                  <option>Smoke control</option>
                </select>
              </label>
            </div>
            <div className="form-grid-2">
              <label className="field-label">
                Building
                <input value={building} onChange={(e) => setBuilding(e.target.value)} />
              </label>
              <label className="field-label">
                Floor
                <input value={floor} onChange={(e) => setFloor(e.target.value)} />
              </label>
            </div>
            <label className="field-label">
              Exact location
              <input value={locationDetail} onChange={(e) => setLocationDetail(e.target.value)} placeholder="Stairwell 1 wall" />
            </label>
            <div className="form-grid-3">
              <label className="field-label">
                Asset ID
                <input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="FA-GZP-002" />
              </label>
              <label className="field-label">
                Manufacturer
                <input value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="Honeywell" />
              </label>
              <label className="field-label">
                Model
                <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="ZX5Se" />
              </label>
            </div>
            <button type="submit" className="button button-primary button-small">
              Save asset
            </button>
          </form>
        )}

        <div className="extracted-list">
          {assets.map((a) => (
            <div className="extracted-row" key={a.id}>
              <div>
                <strong>{a.name}</strong>
                <small className="cell-sub">
                  {a.identifier} · {a.building} · {a.floor}
                </small>
              </div>
              <StatusPill status={a.status} />
            </div>
          ))}
          {assets.length === 0 && <p className="drawer-helper">No equipment registered for this site yet.</p>}
        </div>
      </div>

      <div className="drawer-section">
        <h3>Configured obligations ({obligations.length})</h3>
        <div className="extracted-list">
          {obligations.map((o) => (
            <div className="extracted-row" key={o.id}>
              <div>
                <strong>{o.type}</strong>
                <small className="cell-sub">
                  {o.contractor} · {o.intervalLabel} · Due {o.dueDate}
                </small>
              </div>
              <StatusPill status={o.status} />
            </div>
          ))}
          {obligations.length === 0 && <p className="drawer-helper">No maintenance obligations configured yet.</p>}
        </div>
      </div>
    </Drawer>
  );
}

export function ActionDetailDrawer({
  action,
  canManageClosure,
  requireManagerReview,
  onClose,
  onUpdateAction,
}: {
  action: CorrectiveAction;
  canManageClosure: boolean;
  requireManagerReview: boolean;
  onClose: () => void;
  onUpdateAction: (
    id: string,
    status: ActionStatus,
    verificationNote: string,
    actionTaken: string,
    closureEvidenceName: string
  ) => void;
}) {
  const [status, setStatus] = useState<ActionStatus>(action.status);
  const [actionTaken, setActionTaken] = useState(action.actionTaken || "");
  const [closureEvidenceName, setClosureEvidenceName] = useState(action.closureEvidenceName || "");
  const [note, setNote] = useState(action.verificationNote || "");
  const fileRef = useRef<HTMLInputElement>(null);

  const stages: ActionStatus[] = ["Open", "Assigned", "Work scheduled", "Awaiting verification", "Closed"];
  const closureBlocked = requireManagerReview && status === "Closed" && !canManageClosure;

  return (
    <Drawer
      kicker={`Corrective action · ${action.id}`}
      title={action.title}
      subtitle={`${action.property} · Assigned to ${action.contractor} · Target ${action.targetDate}`}
      onClose={onClose}
    >
      <div className="drawer-section">
        <div className="drawer-meta-row">
          <StatusPill status={action.priority} />
          <StatusPill status={action.status} />
          {action.assetCode && <span className="mono-meta">Asset: {action.assetCode}</span>}
          {action.sourceInspectionId && <span className="mono-meta">From: {action.sourceInspectionId}</span>}
        </div>
        <div className="finding-quote">
          <span className="extracted-label">Original reported finding (preserved)</span>
          <p>{action.sourceFinding}</p>
        </div>
      </div>

      <div className="drawer-section">
        <label className="field-label">
          Remediation stage
          <select value={status} onChange={(e) => setStatus(e.target.value as ActionStatus)}>
            {stages.map((s) => (
              <option key={s} value={s} disabled={requireManagerReview && s === "Closed" && !canManageClosure}>
                {s}
                {requireManagerReview && s === "Closed" && !canManageClosure ? " (Manager review required)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="field-label">
          Repair / action taken
          <textarea
            rows={2}
            value={actionTaken}
            onChange={(e) => setActionTaken(e.target.value)}
            placeholder="Describe the repair, component replacement, or corrective step performed..."
          />
        </label>

        <div className="attachment-strip">
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={14} /> {closureEvidenceName ? "Replace closure evidence" : "Attach closure photo / invoice"}
          </button>
          <span className="mono-meta">{closureEvidenceName || "No closure file attached"}</span>
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setClosureEvidenceName(sanitizeFilename(f.name));
            }}
          />
        </div>

        <label className="field-label">
          Verification &amp; closure review notes
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Manager sign-off note or verification observation..."
          />
        </label>

        {closureBlocked && (
          <div className="form-error">
            Authorized Manager, Admin, or Owner review is required before closing this action. Move status to Awaiting
            verification instead.
          </div>
        )}

        <div className="drawer-actions-row">
          <button
            type="button"
            className="button button-primary"
            disabled={closureBlocked}
            onClick={() => onUpdateAction(action.id, status, note, actionTaken, closureEvidenceName)}
          >
            Save action update
          </button>
        </div>
      </div>
    </Drawer>
  );
}

export function ContractorDetailDrawer({
  contractor,
  obligations,
  onClose,
  onToggleCredentials,
}: {
  contractor: ContractorRecord;
  obligations: ObligationItem[];
  onClose: () => void;
  onToggleCredentials: (id: string) => void;
}) {
  const assigned = obligations.filter((o) => o.contractor === contractor.name);

  return (
    <Drawer
      kicker={`Contractor profile · ${contractor.id}`}
      title={contractor.name}
      subtitle={`${contractor.categories.join(" · ")} · Contract expires ${contractor.contractExpiry}`}
      onClose={onClose}
    >
      <div className="drawer-section">
        <div className="drawer-meta-row">
          <StatusPill status={contractor.credentialsStatus} />
          <span className="mono-meta">{contractor.coverageCount} covered properties</span>
        </div>
        <div className="extracted-list">
          <div className="extracted-row">
            <div>
              <span className="extracted-label">Primary contact email</span>
              <strong>{contractor.email}</strong>
            </div>
          </div>
          <div className="extracted-row">
            <div>
              <span className="extracted-label">Phone</span>
              <strong className="num-cell">{contractor.phone}</strong>
            </div>
          </div>
        </div>
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={() => onToggleCredentials(contractor.id)}
        >
          {contractor.credentialsStatus === "Reviewed"
            ? "Mark credentials for re-review"
            : "Confirm credentials reviewed"}
        </button>
      </div>

      <div className="drawer-section">
        <h3>Assigned obligations ({assigned.length})</h3>
        <div className="extracted-list">
          {assigned.map((o) => (
            <div className="extracted-row" key={o.id}>
              <div>
                <strong>{o.type}</strong>
                <small className="cell-sub">
                  {o.property} · Due {o.dueDate}
                </small>
              </div>
              <StatusPill status={o.status} />
            </div>
          ))}
          {assigned.length === 0 && <p className="drawer-helper">No active scheduled obligations assigned.</p>}
        </div>
      </div>
    </Drawer>
  );
}

export function AddPropertyModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (p: Omit<PropertyRecord, "id">) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<PropertyRecord["type"]>("Factory / Industrial");
  const [address, setAddress] = useState("");
  const [region, setRegion] = useState("Dhaka");
  const [jurisdiction, setJurisdiction] = useState("Bangladesh");
  const [systemsCount, setSystemsCount] = useState("8");

  return (
    <Modal title="Register site" subtitle="Add a facility or property to your organisation workspace." onClose={onClose}>
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !address.trim()) return;
          onSubmit({
            name: name.trim(),
            type,
            address: address.trim(),
            region: region.trim() || "Dhaka",
            jurisdiction,
            systemsCount: Math.max(1, Number(systemsCount) || 1),
          });
        }}
      >
        <label className="field-label">
          Site name
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Savar Garments Unit 2" />
        </label>
        <div className="form-grid-2">
          <label className="field-label">
            Facility type
            <select value={type} onChange={(e) => setType(e.target.value as PropertyRecord["type"])}>
              <option>Factory / Industrial</option>
              <option>Warehouse</option>
              <option>Commercial office</option>
              <option>Hospital / Clinic</option>
              <option>Shopping mall</option>
              <option>School / University</option>
              <option>Mixed-use</option>
              <option>Residential block</option>
            </select>
          </label>
          <label className="field-label">
            Jurisdiction
            <select value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)}>
              <option>Bangladesh</option>
              <option>England</option>
              <option>United States</option>
              <option>Australia</option>
            </select>
          </label>
        </div>
        <label className="field-label">
          Site address
          <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Plot 18, Dhaka-Aricha Highway, Savar" />
        </label>
        <div className="form-grid-2">
          <label className="field-label">
            City / Division
            <input value={region} onChange={(e) => setRegion(e.target.value)} />
          </label>
          <label className="field-label">
            Tracked safety systems
            <input type="number" min={1} max={200} value={systemsCount} onChange={(e) => setSystemsCount(e.target.value)} />
          </label>
        </div>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Register site
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AddContractorModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (c: Omit<ContractorRecord, "id" | "initials" | "color">) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [categories, setCategories] = useState("Fire alarm, Emergency lighting");
  const [expiry, setExpiry] = useState("2027-12-31");

  return (
    <Modal
      title="Add or invite contractor"
      subtitle="External providers can submit reports without adopting new field software."
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !email.trim()) return;
          onSubmit({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || "+880 1711-000000",
            categories: categories
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            coverageCount: 1,
            contractExpiry: expiry,
            credentialsStatus: "Review due",
          });
        }}
      >
        <label className="field-label">
          Company name
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Surma Fire & Safety Engineers" />
        </label>
        <div className="form-grid-2">
          <label className="field-label">
            Submission email
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="service@surmafire.bd" />
          </label>
          <label className="field-label">
            Contact phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880 1711-000000" />
          </label>
        </div>
        <label className="field-label">
          Service categories (comma separated)
          <input value={categories} onChange={(e) => setCategories(e.target.value)} />
        </label>
        <label className="field-label">
          Contract expiry date
          <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </label>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Save contractor
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AddObligationModal({
  workspace,
  onClose,
  onSubmit,
}: {
  workspace: OrganisationWorkspace;
  onClose: () => void;
  onSubmit: (o: { propertyId: string; type: string; intervalLabel: string; contractor: string; dueDate: string }) => void;
}) {
  const [propertyId, setPropertyId] = useState(workspace.properties[0]?.id || "");
  const [type, setType] = useState("Fire alarm periodic inspection");
  const [intervalLabel, setIntervalLabel] = useState("6-monthly (contract configured)");
  const [contractor, setContractor] = useState(workspace.contractors[0]?.name || "");
  const [dueDate, setDueDate] = useState("2026-12-20");

  return (
    <Modal
      title="Configure maintenance obligation"
      subtitle="Specify the scheduled interval approved for this site and service contract."
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!propertyId || !type.trim() || !dueDate) return;
          onSubmit({
            propertyId,
            type: type.trim(),
            intervalLabel: intervalLabel.trim() || "Configured schedule",
            contractor,
            dueDate,
          });
        }}
      >
        <label className="field-label">
          Property
          <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
            {workspace.properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Obligation / service description
          <input required value={type} onChange={(e) => setType(e.target.value)} />
        </label>
        <div className="form-grid-2">
          <label className="field-label">
            Configured interval
            <input value={intervalLabel} onChange={(e) => setIntervalLabel(e.target.value)} />
          </label>
          <label className="field-label">
            Due date
            <input required type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <label className="field-label">
          Assigned contractor
          <select value={contractor} onChange={(e) => setContractor(e.target.value)}>
            {workspace.contractors.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Add obligation
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AddActionModal({
  workspace,
  onClose,
  onSubmit,
}: {
  workspace: OrganisationWorkspace;
  onClose: () => void;
  onSubmit: (a: {
    title: string;
    sourceFinding: string;
    propertyId: string;
    contractor: string;
    priority: ActionPriority;
    targetDate: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [sourceFinding, setSourceFinding] = useState("");
  const [propertyId, setPropertyId] = useState(workspace.properties[0]?.id || "");
  const [contractor, setContractor] = useState(workspace.contractors[0]?.name || "");
  const [priority, setPriority] = useState<ActionPriority>("Medium");
  const [targetDate, setTargetDate] = useState("2026-12-18");

  return (
    <Modal
      title="New corrective action"
      subtitle="Log a reported defect and assign remediation responsibility."
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !propertyId) return;
          onSubmit({
            title: title.trim(),
            sourceFinding: sourceFinding.trim() || title.trim(),
            propertyId,
            contractor,
            priority,
            targetDate,
          });
        }}
      >
        <label className="field-label">
          Action summary
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Replace faulty corridor smoke detector" />
        </label>
        <label className="field-label">
          Original finding details
          <textarea rows={2} value={sourceFinding} onChange={(e) => setSourceFinding(e.target.value)} placeholder="Exact wording from inspection report or site note..." />
        </label>
        <div className="form-grid-2">
          <label className="field-label">
            Property
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
              {workspace.properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Responsible contractor
            <select value={contractor} onChange={(e) => setContractor(e.target.value)}>
              {workspace.contractors.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid-2">
          <label className="field-label">
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value as ActionPriority)}>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <label className="field-label">
            Target completion date
            <input required type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </label>
        </div>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Create action
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CreatePackModal({
  workspace,
  onClose,
  onSubmit,
}: {
  workspace: OrganisationWorkspace;
  onClose: () => void;
  onSubmit: (pack: Omit<EvidencePack, "id" | "createdAt" | "manifestHash">) => void;
}) {
  const [propertyId, setPropertyId] = useState(workspace.properties[0]?.id || "");
  const [period, setPeriod] = useState("Q4 2026");

  const selectedProperty = workspace.properties.find((p) => p.id === propertyId);

  return (
    <Modal
      title="Create frozen evidence pack"
      subtitle="Bundle property assets, obligations, reviewed records, and open findings with a manifest hash."
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!selectedProperty) return;
          const recordCount =
            workspace.assets.filter((a) => a.propertyId === selectedProperty.id).length +
            workspace.obligations.filter((o) => o.propertyId === selectedProperty.id).length +
            workspace.evidence.filter((ev) => ev.propertyId === selectedProperty.id).length;
          const openFindingsCount = workspace.actions.filter(
            (a) => a.propertyId === selectedProperty.id && a.status !== "Closed"
          ).length;

          onSubmit({
            title: `${selectedProperty.name} · ${period}`,
            property: selectedProperty.name,
            period,
            recordCount: Math.max(1, recordCount),
            openFindingsCount,
            version: "v1.0",
            includedSections: ["Asset Register", "Obligations", "Reviewed Evidence", "Corrective Actions", "Audit Log"],
          });
        }}
      >
        <label className="field-label">
          Property
          <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
            {workspace.properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Reporting period
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option>Q4 2026</option>
            <option>Q3 2026</option>
            <option>Full Year 2026</option>
          </select>
        </label>
        <p className="pack-disclaimer">
          Exported packs are supporting evidence bundles only and do not constitute an official statutory certification.
        </p>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Generate pack
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function HelpGuideModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="SajagOps Assurance Guide"
      subtitle="Vendor-independent fire & life-safety evidence workflow"
      onClose={onClose}
      width={540}
    >
      <div className="guide-steps">
        <div>
          <strong>01. Register sites &amp; configured obligations</strong>
          <p>Define properties, equipment assets, external contractors, and approved service intervals.</p>
        </div>
        <div>
          <strong>02. Collect documents without contractor lock-in</strong>
          <p>Receive PDFs, spreadsheets, and inspection photos into the universal evidence inbox with immutable SHA-256 checksums.</p>
        </div>
        <div>
          <strong>03. Human-verified evidence review</strong>
          <p>Inspect extracted fields and source pages before marking any document Accepted as evidence.</p>
        </div>
        <div>
          <strong>04. Close findings with verifiable audit trails</strong>
          <p>Turn reported defects into tracked corrective actions and export frozen evidence packs anytime.</p>
        </div>
      </div>
      <div className="modal-footer-actions">
        <button type="button" className="button button-primary" onClick={onClose}>
          Got it
        </button>
      </div>
    </Modal>
  );
}
