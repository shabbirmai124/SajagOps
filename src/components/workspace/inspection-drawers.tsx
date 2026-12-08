"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  MinusCircle,
  QrCode,
  Save,
  ShieldAlert,
  Upload,
  XCircle,
} from "lucide-react";
import type {
  ActionPriority,
  AssetRecord,
  ChecklistTemplate,
  CorrectiveAction,
  InspectionRecord,
  InspectionResponse,
  InspectionResultChoice,
  OrganisationWorkspace,
  TeamMember,
} from "@/types/workspace";
import { sanitizeFilename, validateEvidenceFileContent } from "@/lib/safe-input";
import { Drawer, Modal, StatusPill } from "./ui-primitives";
import { QrCodeCard } from "./qr-badge";

export function AssetDetailDrawer({
  asset,
  siteName,
  inspections,
  actions,
  onClose,
  onStartInspection,
  onUpdateStatus,
}: {
  asset: AssetRecord;
  siteName: string;
  inspections: InspectionRecord[];
  actions: CorrectiveAction[];
  onClose: () => void;
  onStartInspection: (asset: AssetRecord) => void;
  onUpdateStatus: (assetId: string, status: AssetRecord["status"]) => void;
}) {
  return (
    <Drawer
      kicker={`Asset register · ${asset.identifier}`}
      title={asset.name}
      subtitle={`${siteName} · ${asset.building} · ${asset.floor}`}
      onClose={onClose}
    >
      <div className="drawer-section">
        <QrCodeCard
          value={asset.qrCodeValue}
          assetCode={asset.identifier}
          assetName={asset.name}
          siteName={siteName}
        />
      </div>

      <div className="drawer-section">
        <div className="drawer-meta-row">
          <StatusPill status={asset.status} />
          <span className="mono-meta num-cell">Installed {asset.installedOn}</span>
        </div>

        <div className="extracted-list">
          <div className="extracted-row">
            <div>
              <span className="extracted-label">Exact location</span>
              <strong>{asset.locationDetail}</strong>
            </div>
          </div>
          <div className="extracted-row">
            <div>
              <span className="extracted-label">Equipment details</span>
              <strong>
                {asset.category} · {asset.manufacturer} {asset.model}
              </strong>
            </div>
            <span className="extracted-prov num-cell">Last serviced {asset.lastServiced}</span>
          </div>
        </div>

        <div className="form-grid-2">
          <label className="field-label">
            Operational status
            <select
              value={asset.status}
              onChange={(e) => onUpdateStatus(asset.id, e.target.value as AssetRecord["status"])}
            >
              <option value="Active">Active</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="Attention required">Attention required</option>
              <option value="Retired">Retired</option>
            </select>
          </label>
          <div className="drawer-action-align">
            <button
              type="button"
              className="button button-primary"
              onClick={() => onStartInspection(asset)}
            >
              <ClipboardCheck size={15} /> Conduct inspection
            </button>
          </div>
        </div>
      </div>

      <div className="drawer-section">
        <h3>Inspection history ({inspections.length})</h3>
        <div className="extracted-list">
          {inspections.map((insp) => (
            <div className="extracted-row" key={insp.id}>
              <div>
                <strong>
                  {insp.id} · {insp.templateName}
                </strong>
                <small className="cell-sub">
                  Inspector: {insp.inspectorName} · {insp.completedAt || insp.scheduledDate}
                </small>
                {insp.notes && <small className="cell-sub">{insp.notes}</small>}
              </div>
              <StatusPill status={insp.overallResult === "Pending" ? insp.status : insp.overallResult} />
            </div>
          ))}
          {inspections.length === 0 && (
            <p className="drawer-helper">No inspections logged for this asset yet.</p>
          )}
        </div>
      </div>

      <div className="drawer-section">
        <h3>Linked corrective actions ({actions.length})</h3>
        <div className="extracted-list">
          {actions.map((act) => (
            <div className="extracted-row" key={act.id}>
              <div>
                <strong>
                  {act.id} · {act.title}
                </strong>
                <small className="cell-sub">
                  Assigned: {act.contractor} · Target {act.targetDate}
                </small>
              </div>
              <StatusPill status={act.status} />
            </div>
          ))}
          {actions.length === 0 && <p className="drawer-helper">No defects recorded against this asset.</p>}
        </div>
      </div>
    </Drawer>
  );
}

export function QrScannerModal({
  workspace,
  onClose,
  onSelectAssetForInspection,
}: {
  workspace: OrganisationWorkspace;
  onClose: () => void;
  onSelectAssetForInspection: (asset: AssetRecord) => void;
}) {
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState("");

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = codeInput.trim().toLowerCase();
    if (!cleaned) {
      setError("Enter or scan an asset code (e.g., FA-GZP-001).");
      return;
    }
    const found = workspace.assets.find(
      (a) =>
        a.identifier.toLowerCase() === cleaned ||
        a.id.toLowerCase() === cleaned ||
        a.qrCodeValue.toLowerCase() === cleaned
    );
    if (!found) {
      setError(`No asset matching "${codeInput.trim()}" found in ${workspace.name}.`);
      return;
    }
    onSelectAssetForInspection(found);
  }

  return (
    <Modal
      title="Scan or lookup asset QR code"
      subtitle="Field inspectors scan the equipment QR tag to open its approved checklist immediately."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={handleLookup}>
        <label className="field-label">
          QR payload or Asset Code
          <input
            autoFocus
            value={codeInput}
            onChange={(e) => {
              setCodeInput(e.target.value);
              setError("");
            }}
            placeholder="e.g. FA-GZP-001 or SAJAGOPS:AST-101:FA-GZP-001"
          />
        </label>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            <QrCode size={15} /> Open asset checklist
          </button>
        </div>
      </form>

      <div className="qr-quick-list">
        <span className="panel-kicker">Quick-test QR tags in {workspace.name}</span>
        {workspace.assets.map((asset) => {
          const site = workspace.properties.find((p) => p.id === asset.propertyId);
          return (
            <button
              key={asset.id}
              type="button"
              className="qr-quick-item"
              onClick={() => onSelectAssetForInspection(asset)}
            >
              <span className="property-icon">
                <QrCode size={15} />
              </span>
              <span>
                <strong>
                  {asset.identifier} · {asset.name}
                </strong>
                <small>
                  {site?.name} · {asset.floor}
                </small>
              </span>
              <StatusPill status={asset.status} />
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

export function InspectionRunnerModal({
  workspace,
  initialAsset,
  existingInspection,
  inspectorName,
  inspectorRole,
  onClose,
  onSaveDraft,
  onSubmitInspection,
}: {
  workspace: OrganisationWorkspace;
  initialAsset?: AssetRecord | null;
  existingInspection?: InspectionRecord | null;
  inspectorName: string;
  inspectorRole: string;
  onClose: () => void;
  onSaveDraft: (draft: Omit<InspectionRecord, "id"> & { id?: string }) => void;
  onSubmitInspection: (payload: {
    id?: string;
    asset: AssetRecord;
    template: ChecklistTemplate;
    responses: InspectionResponse[];
    notes: string;
    attachmentName?: string;
    attachmentSha256?: string;
    createFinding: boolean;
    findingTitle: string;
    findingPriority: ActionPriority;
    findingDueDate: string;
    findingContractor: string;
  }) => void;
}) {
  const defaultAsset =
    initialAsset ||
    (existingInspection ? workspace.assets.find((a) => a.id === existingInspection.assetId) : undefined) ||
    workspace.assets[0];

  const [assetId, setAssetId] = useState(defaultAsset?.id || "");
  const selectedAsset = workspace.assets.find((a) => a.id === assetId) || defaultAsset;

  const matchingTemplate =
    (existingInspection
      ? workspace.checklistTemplates.find((t) => t.id === existingInspection.templateId)
      : undefined) ||
    workspace.checklistTemplates.find(
      (t) => selectedAsset && t.category.toLowerCase() === selectedAsset.category.toLowerCase()
    ) ||
    workspace.checklistTemplates[0];

  const [templateId, setTemplateId] = useState(matchingTemplate?.id || "");
  const selectedTemplate =
    workspace.checklistTemplates.find((t) => t.id === templateId) || workspace.checklistTemplates[0];

  const [answers, setAnswers] = useState<Record<string, InspectionResultChoice>>(() => {
    const map: Record<string, InspectionResultChoice> = {};
    if (existingInspection?.responses.length) {
      for (const r of existingInspection.responses) map[r.itemId] = r.result;
    }
    return map;
  });

  const [itemNotes, setItemNotes] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (existingInspection?.responses.length) {
      for (const r of existingInspection.responses) {
        if (r.note) map[r.itemId] = r.note;
      }
    }
    return map;
  });

  const [notes, setNotes] = useState(existingInspection?.notes || "");
  const [attachmentName, setAttachmentName] = useState(existingInspection?.attachmentName || "");
  const [attachmentSha256, setAttachmentSha256] = useState(existingInspection?.attachmentSha256 || "");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const failedItems = selectedTemplate
    ? selectedTemplate.items.filter((item) => answers[item.id] === "Fail")
    : [];
  const hasFailures = failedItems.length > 0;

  const [createFinding, setCreateFinding] = useState(true);
  const [findingTitle, setFindingTitle] = useState("");
  const [findingPriority, setFindingPriority] = useState<ActionPriority>("High");
  const [findingDueDate, setFindingDueDate] = useState("2026-12-14");
  const [findingContractor, setFindingContractor] = useState(workspace.contractors[0]?.name || "");

  async function handleFileSelect(file: File | null) {
    if (!file) return;
    setError("");
    if (file.size === 0 || file.size > 20 * 1024 * 1024) {
      setError("Evidence file must be non-empty and under 20 MB.");
      return;
    }
    const safeName = sanitizeFilename(file.name);
    const buffer = await file.arrayBuffer();
    const check = validateEvidenceFileContent(file.type, safeName, new Uint8Array(buffer));
    if (!check.valid) {
      setError(check.reason || "Unsupported or invalid evidence file.");
      return;
    }
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    const sha256 = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    setAttachmentName(safeName);
    setAttachmentSha256(sha256);
  }

  function buildResponses(): InspectionResponse[] {
    if (!selectedTemplate) return [];
    return selectedTemplate.items.map((item) => ({
      itemId: item.id,
      prompt: item.prompt,
      result: answers[item.id] || "Pass",
      note: itemNotes[item.id] || undefined,
    }));
  }

  function handleSaveOfflineDraft() {
    if (!selectedAsset || !selectedTemplate) return;
    const site = workspace.properties.find((p) => p.id === selectedAsset.propertyId);
    onSaveDraft({
      id: existingInspection?.id,
      assetId: selectedAsset.id,
      assetCode: selectedAsset.identifier,
      assetName: selectedAsset.name,
      propertyId: selectedAsset.propertyId,
      propertyName: site?.name || "Unassigned",
      templateId: selectedTemplate.id,
      templateName: selectedTemplate.name,
      inspectorName,
      inspectorRole,
      scheduledDate: existingInspection?.scheduledDate || new Date().toISOString().slice(0, 10),
      status: "Draft (Offline)",
      overallResult: "Pending",
      notes,
      responses: selectedTemplate.items
        .filter((i) => answers[i.id])
        .map((i) => ({
          itemId: i.id,
          prompt: i.prompt,
          result: answers[i.id],
          note: itemNotes[i.id] || undefined,
        })),
      attachmentName: attachmentName || undefined,
      attachmentSha256: attachmentSha256 || undefined,
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAsset || !selectedTemplate) {
      setError("Please select an asset and checklist template.");
      return;
    }
    const missing = selectedTemplate.items.some((item) => !answers[item.id]);
    if (missing) {
      setError("Select Pass, Fail, or N/A for every checklist item before submitting.");
      return;
    }

    const defaultDefect =
      findingTitle.trim() ||
      `${selectedAsset.identifier}: ${failedItems[0]?.prompt || "Inspection defect flagged"}`;

    onSubmitInspection({
      id: existingInspection?.id,
      asset: selectedAsset,
      template: selectedTemplate,
      responses: buildResponses(),
      notes,
      attachmentName: attachmentName || undefined,
      attachmentSha256: attachmentSha256 || undefined,
      createFinding: hasFailures && createFinding,
      findingTitle: defaultDefect,
      findingPriority,
      findingDueDate,
      findingContractor,
    });
  }

  return (
    <Modal
      title={existingInspection ? `Inspection · ${existingInspection.id}` : "Conduct mobile inspection"}
      subtitle="Large touch controls, offline draft persistence, and automatic defect escalation."
      onClose={onClose}
      width={620}
    >
      <form className="modal-form" onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <label className="field-label">
            Asset (QR Code)
            <select
              value={assetId}
              onChange={(e) => {
                const nextId = e.target.value;
                setAssetId(nextId);
                const nextAsset = workspace.assets.find((a) => a.id === nextId);
                const nextTpl = workspace.checklistTemplates.find(
                  (t) => nextAsset && t.category.toLowerCase() === nextAsset.category.toLowerCase()
                );
                if (nextTpl) setTemplateId(nextTpl.id);
              }}
            >
              {workspace.assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.identifier} · {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Checklist template
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              {workspace.checklistTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.reviewStatus})
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedTemplate?.reviewStatus === "Needs Professional Review" && (
          <div className="boundary-callout">
            <ShieldAlert size={15} />
            <span>
              This checklist template is marked <strong>Needs Professional Review</strong>. Confirm items with a
              qualified local fire-safety professional before operational reliance.
            </span>
          </div>
        )}

        <div className="checklist-runner">
          {selectedTemplate?.items.map((item, idx) => {
            const val = answers[item.id];
            return (
              <div className="checklist-item-card" key={item.id}>
                <div className="checklist-item-head">
                  <span>
                    <strong>
                      {idx + 1}. {item.prompt}
                    </strong>
                    {item.critical && <small className="critical-tag">Critical check</small>}
                  </span>
                </div>
                <div className="touch-choice-group" role="group" aria-label={item.prompt}>
                  {(["Pass", "Fail", "N/A"] as const).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={`touch-choice ${val === choice ? `choice-${choice.toLowerCase().replace("/", "")}` : ""}`}
                      onClick={() => {
                        setAnswers((prev) => ({ ...prev, [item.id]: choice }));
                        setError("");
                      }}
                    >
                      {choice === "Pass" && <Check size={15} />}
                      {choice === "Fail" && <XCircle size={15} />}
                      {choice === "N/A" && <MinusCircle size={15} />}
                      <span>{choice}</span>
                    </button>
                  ))}
                </div>
                {(val === "Fail" || itemNotes[item.id]) && (
                  <input
                    className="checklist-note-input"
                    placeholder="Describe observed issue or location detail..."
                    value={itemNotes[item.id] || ""}
                    onChange={(e) => setItemNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  />
                )}
              </div>
            );
          })}
        </div>

        <label className="field-label">
          Inspector notes &amp; observations
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record environmental conditions, floor observations, or follow-up instructions..."
          />
        </label>

        <div className="attachment-strip">
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={14} /> {attachmentName ? "Replace photo / report" : "Attach photo / evidence"}
          </button>
          <span className="mono-meta">
            {attachmentName ? `${attachmentName} (SHA-256 ${attachmentSha256.slice(0, 12)}…)` : "Optional JPG, PNG, PDF"}
          </span>
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
          />
        </div>

        {hasFailures && (
          <div className="defect-escalation-box">
            <label className="toggle-row">
              <span>
                <strong>
                  <AlertTriangle size={14} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                  Create corrective action for failed check ({failedItems.length})
                </strong>
                <small>Automatically creates a tracked remediation task linked to this asset and inspection.</small>
              </span>
              <input
                type="checkbox"
                checked={createFinding}
                onChange={(e) => setCreateFinding(e.target.checked)}
              />
            </label>
            {createFinding && (
              <div className="modal-form">
                <label className="field-label">
                  Defect / corrective action summary
                  <input
                    value={findingTitle}
                    onChange={(e) => setFindingTitle(e.target.value)}
                    placeholder={`${selectedAsset?.identifier || "Asset"}: ${failedItems[0]?.prompt || "Observed defect"}`}
                  />
                </label>
                <div className="form-grid-3">
                  <label className="field-label">
                    Severity / Priority
                    <select
                      value={findingPriority}
                      onChange={(e) => setFindingPriority(e.target.value as ActionPriority)}
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </label>
                  <label className="field-label">
                    Assigned owner
                    <select value={findingContractor} onChange={(e) => setFindingContractor(e.target.value)}>
                      {workspace.contractors.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      {workspace.team.map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name} ({t.role})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Target due date
                    <input
                      type="date"
                      value={findingDueDate}
                      onChange={(e) => setFindingDueDate(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={handleSaveOfflineDraft}>
            <Save size={14} /> Save draft locally
          </button>
          <button type="submit" className="button button-primary">
            <Check size={14} /> Submit inspection
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AddAssetModal({
  workspace,
  onClose,
  onSubmit,
}: {
  workspace: OrganisationWorkspace;
  onClose: () => void;
  onSubmit: (asset: Omit<AssetRecord, "id" | "qrCodeValue">) => void;
}) {
  const [propertyId, setPropertyId] = useState(workspace.properties[0]?.id || "");
  const siteBuildings = workspace.buildings.filter((b) => b.propertyId === propertyId);
  const [building, setBuilding] = useState(siteBuildings[0]?.name || "Main Building");
  const [floor, setFloor] = useState(siteBuildings[0]?.floors[0] || "Ground Floor");
  const [locationDetail, setLocationDetail] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Fire extinguisher");
  const [identifier, setIdentifier] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [installedOn, setInstalledOn] = useState("2026-01-15");

  return (
    <Modal
      title="Register safety asset"
      subtitle="Assign a unique code and scannable QR tag mapped to site, building, and floor."
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!propertyId || !name.trim() || !identifier.trim()) return;
          onSubmit({
            propertyId,
            building: building.trim() || "Main Building",
            floor: floor.trim() || "Ground Floor",
            locationDetail: locationDetail.trim() || "Location recorded on site register",
            name: name.trim(),
            category,
            identifier: identifier.trim().toUpperCase(),
            manufacturer: manufacturer.trim() || "Unspecified",
            model: model.trim() || "Standard",
            installedOn,
            lastServiced: "Pending first inspection",
            status: "Active",
          });
        }}
      >
        <div className="form-grid-2">
          <label className="field-label">
            Site / Property
            <select
              value={propertyId}
              onChange={(e) => {
                const nextProp = e.target.value;
                setPropertyId(nextProp);
                const nextBld = workspace.buildings.find((b) => b.propertyId === nextProp);
                if (nextBld) {
                  setBuilding(nextBld.name);
                  setFloor(nextBld.floors[0] || "Ground Floor");
                }
              }}
            >
              {workspace.properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Equipment category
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
            Asset name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sewing Floor CO2 Extinguisher"
            />
          </label>
          <label className="field-label">
            Unique asset code
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. EXT-GZP-021"
            />
          </label>
        </div>

        <div className="form-grid-2">
          <label className="field-label">
            Building
            <input
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              placeholder="Main Production Building A"
            />
          </label>
          <label className="field-label">
            Floor
            <input value={floor} onChange={(e) => setFloor(e.target.value)} placeholder="2nd Floor - Sewing" />
          </label>
        </div>

        <label className="field-label">
          Exact location description
          <input
            value={locationDetail}
            onChange={(e) => setLocationDetail(e.target.value)}
            placeholder="e.g. Pillar B2 beside east emergency stairwell"
          />
        </label>

        <div className="form-grid-3">
          <label className="field-label">
            Manufacturer
            <input value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="Minimax" />
          </label>
          <label className="field-label">
            Model
            <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="5kg CO2" />
          </label>
          <label className="field-label">
            Installed date
            <input type="date" value={installedOn} onChange={(e) => setInstalledOn(e.target.value)} />
          </label>
        </div>

        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Register &amp; generate QR
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AddChecklistTemplateModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (tpl: Omit<ChecklistTemplate, "id">) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Fire extinguisher");
  const [itemsText, setItemsText] = useState(
    "Equipment unobstructed and visible\nGauge or indicator within normal range\nSeals, connections, and signage intact"
  );

  return (
    <Modal
      title="Create checklist template"
      subtitle="New templates default to Needs Professional Review until confirmed by a qualified safety lead."
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          const lines = itemsText
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
          if (!name.trim() || lines.length === 0) return;
          onSubmit({
            name: name.trim(),
            category,
            reviewStatus: "Needs Professional Review",
            items: lines.map((prompt, idx) => ({
              id: `chk-${Date.now()}-${idx}`,
              prompt,
              critical: idx === 0,
            })),
          });
        }}
      >
        <label className="field-label">
          Template name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Monthly Fire Pump & Riser Check"
          />
        </label>
        <label className="field-label">
          Equipment category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>Fire extinguisher</option>
            <option>Fire alarm</option>
            <option>Exit &amp; emergency lighting</option>
            <option>Fire pump</option>
            <option>Hydrant &amp; hose reel</option>
            <option>Sprinkler system</option>
          </select>
        </label>
        <label className="field-label">
          Checklist items (one per line)
          <textarea rows={4} value={itemsText} onChange={(e) => setItemsText(e.target.value)} />
        </label>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Save template
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function InviteTeamModal({
  workspace,
  onClose,
  onSubmit,
}: {
  workspace: OrganisationWorkspace;
  onClose: () => void;
  onSubmit: (member: Omit<TeamMember, "id" | "status" | "invitedAt">) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("member");
  const [jobTitle, setJobTitle] = useState("Safety Inspector");
  const [siteScope, setSiteScope] = useState("All sites");

  return (
    <Modal
      title="Invite team member"
      subtitle={`Grant scoped access to ${workspace.name}.`}
      onClose={onClose}
    >
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !email.trim()) return;
          onSubmit({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            role,
            jobTitle: jobTitle.trim() || "Team Member",
            siteScope,
          });
        }}
      >
        <label className="field-label">
          Full name
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Farhana Yasmin" />
        </label>
        <label className="field-label">
          Work email
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="farhana@company.bd"
          />
        </label>
        <div className="form-grid-2">
          <label className="field-label">
            Role
            <select value={role} onChange={(e) => setRole(e.target.value as TeamMember["role"])}>
              <option value="manager">Manager — Review &amp; close actions</option>
              <option value="admin">Inspector / Admin — Conduct inspections &amp; manage sites</option>
              <option value="member">Technician / Member — Log repairs &amp; evidence</option>
              <option value="viewer">Viewer — Read-only audit inspection</option>
            </select>
          </label>
          <label className="field-label">
            Site scope
            <select value={siteScope} onChange={(e) => setSiteScope(e.target.value)}>
              <option value="All sites">All sites</option>
              {workspace.properties.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field-label">
          Job title
          <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
        </label>
        <div className="modal-footer-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary">
            Send invitation
          </button>
        </div>
      </form>
    </Modal>
  );
}
