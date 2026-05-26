import type { LucideIcon } from "lucide-react";

export type EvidenceStatus = "Strong" | "Partial" | "Missing" | "Not Applicable";
export type RiskLevel = "Low" | "Medium" | "High";
export type ReviewStatus = "Needs Review" | "Approved" | "Edited" | "Rejected" | "Not Applicable";
export type FilterKey = "All" | EvidenceStatus | "High Risk" | "Unassigned";
export type ScoutTab = "Evidence" | "Risk" | "Recommendation" | "Draft Insert" | "Task";
export type UserRole = "Admin" | "Editor" | "Contributor" | "Viewer" | "Subconsultant";
export type PermissionLevel = "admin" | "edit" | "contribute" | "view" | "external";

export interface User {
  id: string;
  name: string;
  initials: string;
  role: UserRole;
  permissionLevel: PermissionLevel;
  department: string;
}

export interface RFP {
  id: string;
  title: string;
  agency: string;
  rfpNumber: string;
  receivedDate: string;
  dueDate: string;
  status: "Intake" | "AI Analysis" | "Compliance Review" | "Go / No-Go" | "Proposal Plan" | "Writing" | "Final Package" | "Submission";
}

export interface RequirementEvidence {
  id: string;
  requirementId: string;
  status: EvidenceStatus;
  sourcePage: number;
  sourceQuote: string;
  sourceCitation: string;
  confidence: number;
}

export interface ReviewDecision {
  id: string;
  requirementId: string;
  status: ReviewStatus;
  reviewerUserId: string | null;
  decidedAt: string | null;
  reason: string | null;
  note: string | null;
}

export interface RiskAssessment {
  id: string;
  requirementId: string;
  level: RiskLevel;
  explanation: string;
  recommendation: string;
  blocksGoNoGo: boolean;
}

export interface OpenQuestion {
  id: string;
  requirementId: string;
  question: string;
  ownerUserId: string | null;
  dueDate: string;
  status: "Open" | "Resolved";
  impact: RiskLevel;
}

export interface Task {
  id: string;
  requirementId: string;
  proposalSectionId: string | null;
  title: string;
  ownerUserId: string | null;
  createdByUserId: string | null;
  dueDate: string;
  priority: RiskLevel;
  status: "Suggested" | "Open" | "In Progress" | "Done";
}

export interface ProposalSection {
  id: string;
  rfpId: string;
  title: string;
  parentTitle: string | null;
  status: "Missing" | "Planned" | "Drafting" | "Inserted" | "Approved";
  satisfiesRequirementIds: string[];
  draftInsert: string;
}

export interface FinalPackageItem {
  id: string;
  rfpId: string;
  label: string;
  status: "Found" | "Partial" | "Missing" | "Needs Review" | "Restricted";
  required: boolean;
  sensitive: boolean;
  sourceRequirementIds: string[];
}

export interface ReadinessScore {
  score: number;
  reviewed: number;
  total: number;
  unresolvedHighRisk: number;
  highRiskTotal: number;
  formsFound: number;
  formsTotal: number;
  mapped: number;
  taskCount: number;
  openQuestions: number;
  finalPackageReady: number;
  finalPackageTotal: number;
}

export interface GoNoGoFactor {
  id: string;
  label: string;
  value: string;
  status: "Positive" | "Watch" | "Blocking";
  blocking: boolean;
  sensitive: boolean;
  requirementIds: string[];
}

export interface ActivityEvent {
  id: string;
  rfpId: string;
  entityType:
    | "RFP"
    | "Requirement"
    | "Evidence"
    | "RiskAssessment"
    | "OpenQuestion"
    | "Task"
    | "ProposalSection"
    | "FinalPackageItem"
    | "ReviewDecision"
    | "ComplianceReport"
    | "ComplianceMetric"
    | "ComplianceFinding"
    | "NeedsConfirmationItem"
    | "SourceCitation"
    | "ReportExport"
    | "ReviewerApproval";
  entityId: string;
  requirementId: string | null;
  actorUserId: string | null;
  actorName: string;
  actorRole: UserRole | "System";
  action: string;
  occurredAt: string;
  note: string;
  metadata: Record<string, string | number | boolean | null>;
}

export interface RequirementSeed {
  id: string;
  title: string;
  category: string;
  page: number;
  evidence: EvidenceStatus;
  risk: RiskLevel;
  owner: string;
  dueDate: string;
  responseStatus: ReviewStatus;
  proposalSection: string;
  sourceQuote: string;
  openQuestions: string[];
  aiConfidence: number;
  recommendation: string;
  draftInsert: string;
  task: string;
  usedInFinal: boolean;
  taskAdded: boolean;
  draftInserted: boolean;
}

export interface Requirement {
  id: string;
  rfpId: string;
  title: string;
  category: string;
  ownerUserId: string | null;
  dueDate: string;
  evidence: RequirementEvidence;
  riskAssessment: RiskAssessment;
  reviewDecision: ReviewDecision;
  proposalSection: ProposalSection;
  openQuestions: OpenQuestion[];
  tasks: Task[];
  usedInFinal: boolean;
  draftInserted: boolean;
}

export interface LifecycleStage {
  name: string;
  detail: string;
  icon: LucideIcon;
  tone: "done" | "active" | "blocked" | "waiting";
}
