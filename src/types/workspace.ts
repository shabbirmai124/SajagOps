export type ObligationStatus = "Overdue" | "Due soon" | "Upcoming" | "Completed";
export type EvidenceStatus = "Needs review" | "Accepted as evidence" | "Rejected";
export type ActionStatus = "Open" | "Assigned" | "Work scheduled" | "Awaiting verification" | "Closed";
export type ActionPriority = "High" | "Medium" | "Low";
export type InspectionResultChoice = "Pass" | "Fail" | "N/A";
export type InspectionStatus = "Scheduled" | "Draft (Offline)" | "Completed" | "Issue Found";

export type WorkspaceSection =
  | "Overview"
  | "Properties & sites"
  | "Assets"
  | "Inspections"
  | "Evidence inbox"
  | "Maintenance calendar"
  | "Findings & actions"
  | "Contractors"
  | "Evidence packs"
  | "Analytics & reports"
  | "Team"
  | "Settings";

export interface BuildingRecord {
  id: string;
  propertyId: string;
  name: string;
  floors: string[];
}

export interface PropertyRecord {
  id: string;
  name: string;
  type:
    | "Factory / Industrial"
    | "Hospital / Clinic"
    | "Commercial office"
    | "Mixed-use"
    | "Warehouse"
    | "Residential block"
    | "Shopping mall"
    | "School / University";
  address: string;
  region: string;
  jurisdiction: string;
  systemsCount: number;
}

export interface AssetRecord {
  id: string;
  propertyId: string;
  building: string;
  floor: string;
  locationDetail: string;
  name: string;
  category: string;
  identifier: string;
  qrCodeValue: string;
  manufacturer: string;
  model: string;
  installedOn: string;
  lastServiced: string;
  status: "Active" | "Under Maintenance" | "Attention required" | "Retired";
}

export interface ChecklistItemTemplate {
  id: string;
  prompt: string;
  guidance?: string;
  critical?: boolean;
}

export interface ChecklistTemplate {
  id: string;
  name: string;
  category: string;
  reviewStatus: "Approved (Internal)" | "Needs Professional Review";
  approvedBy?: string;
  items: ChecklistItemTemplate[];
}

export interface InspectionResponse {
  itemId: string;
  prompt: string;
  result: InspectionResultChoice;
  note?: string;
}

export interface InspectionRecord {
  id: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  propertyId: string;
  propertyName: string;
  templateId: string;
  templateName: string;
  inspectorName: string;
  inspectorRole: string;
  scheduledDate: string;
  completedAt?: string;
  status: InspectionStatus;
  overallResult: "Pending" | "Pass" | "Fail" | "Partial";
  notes?: string;
  responses: InspectionResponse[];
  attachmentName?: string;
  attachmentSha256?: string;
  linkedActionId?: string;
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
  sourceInspectionId?: string;
  assetId?: string;
  assetCode?: string;
  propertyId: string;
  property: string;
  contractor: string;
  priority: ActionPriority;
  status: ActionStatus;
  targetDate: string;
  actionTaken?: string;
  closureEvidenceName?: string;
  verificationNote?: string;
  reviewedBy?: string;
  closedAt?: string;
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

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "manager" | "member" | "viewer";
  jobTitle: string;
  siteScope: string;
  status: "Active" | "Invited";
  invitedAt: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  channel: "In-app" | "Email digest";
  severity: "Urgent" | "Reminder" | "Info";
  timestamp: string;
  read: boolean;
  targetSection: WorkspaceSection;
  relatedId?: string;
}

export interface EscalationSettings {
  remind30Days: boolean;
  remind7Days: boolean;
  escalateOverdue: boolean;
  escalationDelayDays: number;
  requireHumanReview: boolean;
  requireManagerClosureReview: boolean;
}

export interface OrganisationWorkspace {
  id: string;
  name: string;
  shortCode: string;
  planLabel: string;
  jurisdiction: string;
  properties: PropertyRecord[];
  buildings: BuildingRecord[];
  assets: AssetRecord[];
  checklistTemplates: ChecklistTemplate[];
  inspections: InspectionRecord[];
  contractors: ContractorRecord[];
  obligations: ObligationItem[];
  evidence: EvidenceItem[];
  actions: CorrectiveAction[];
  packs: EvidencePack[];
  team: TeamMember[];
  notifications: NotificationRecord[];
  auditLog: AuditEvent[];
  settings: EscalationSettings;
}
