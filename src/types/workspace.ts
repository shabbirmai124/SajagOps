export type ObligationStatus = "Overdue" | "Due soon" | "Upcoming" | "Completed";
export type EvidenceStatus = "Needs review" | "Accepted as evidence" | "Rejected";
export type ActionStatus = "Open" | "Assigned" | "Work scheduled" | "Awaiting verification" | "Closed";
export type ActionPriority = "High" | "Medium" | "Low";

export type WorkspaceSection =
  | "Overview"
  | "Properties & sites"
  | "Evidence inbox"
  | "Maintenance calendar"
  | "Findings & actions"
  | "Contractors"
  | "Evidence packs"
  | "Analytics & reports"
  | "Settings";

export interface PropertyRecord {
  id: string;
  name: string;
  type: "Commercial office" | "Mixed-use" | "Warehouse" | "Residential block" | "Hospitality";
  address: string;
  region: string;
  jurisdiction: string;
  systemsCount: number;
}

export interface AssetRecord {
  id: string;
  propertyId: string;
  name: string;
  category: string;
  identifier: string;
  manufacturer: string;
  model: string;
  lastServiced: string;
  status: "Active" | "Attention required" | "Retired";
}

export interface ContractorRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  categories: string[];
  coverageCount: number;
  contractExpiry: string;
  credentialsStatus: "Reviewed" | "Review due";
  initials: string;
  color: "violet" | "blue" | "orange";
}

export interface ObligationItem {
  id: string;
  propertyId: string;
  property: string;
  type: string;
  intervalLabel: string;
  contractor: string;
  dueDate: string;
  dueLabel: string;
  status: ObligationStatus;
  initials: string;
  color: "violet" | "blue" | "orange";
}

export interface ExtractedField {
  label: string;
  value: string;
  sourcePage: number;
  confidence: number;
}

export interface EvidenceItem {
  id: string;
  name: string;
  propertyId: string;
  property: string;
  contractor: string;
  date: string;
  status: EvidenceStatus;
  kind: string;
  byteSize: number;
  sha256: string;
  obligationRef?: string;
  reviewerNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  extractedFields: ExtractedField[];
}

export interface CorrectiveAction {
  id: string;
  title: string;
  sourceFinding: string;
  sourceEvidenceId?: string;
  propertyId: string;
  property: string;
  contractor: string;
  priority: ActionPriority;
  status: ActionStatus;
  targetDate: string;
  verificationNote?: string;
}

export interface EvidencePack {
  id: string;
  title: string;
  property: string;
  period: string;
  recordCount: number;
  openFindingsCount: number;
  createdAt: string;
  version: string;
  manifestHash: string;
  includedSections: string[];
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
}

export interface EscalationSettings {
  remind30Days: boolean;
  remind7Days: boolean;
  escalateOverdue: boolean;
  requireHumanReview: boolean;
}

export interface OrganisationWorkspace {
  id: string;
  name: string;
  shortCode: string;
  planLabel: string;
  jurisdiction: string;
  properties: PropertyRecord[];
  assets: AssetRecord[];
  contractors: ContractorRecord[];
  obligations: ObligationItem[];
  evidence: EvidenceItem[];
  actions: CorrectiveAction[];
  packs: EvidencePack[];
  auditLog: AuditEvent[];
  settings: EscalationSettings;
}
