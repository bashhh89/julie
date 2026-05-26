export type ComplianceReportStatus =
  | "Source Intake"
  | "Extraction Review"
  | "Needs Confirmation"
  | "Reviewer Approval"
  | "Approved"
  | "Blocked";

export type ComplianceMetricCategory =
  | "Participation"
  | "Workforce"
  | "Payments"
  | "Outreach"
  | "Labor"
  | "Submission";

export type ComplianceMetricStatus = "Extracted" | "Verified" | "Needs Confirmation" | "Rejected";
export type ComplianceFindingStatus = "Draft" | "Mapped" | "Needs Review" | "Approved";
export type ConfirmationImpact = "Low" | "Medium" | "High";
export type ReportExportFormat = "Word" | "PDF" | "Excel";
export type ReportExportStatus = "Not Started" | "Blocked" | "Ready For Generation" | "Generated" | "Approved";
export type ReviewerApprovalStatus = "Pending" | "Approved" | "Rejected" | "Changes Requested";
export type AgencyReportingStyleType = "NYPA Quarterly" | "NYC DDC RFP" | "HUD Section 3" | "Generic Agency";

export interface SourceCitation {
  id: string;
  rfpId: string;
  projectId: string;
  sourceDocumentId: string;
  reportId: string;
  requirementId: string | null;
  pageNumber: number;
  snippet: string;
  extractedField: string;
  confidence: number;
  createdAt: string;
}

export interface ComplianceMetric {
  id: string;
  rfpId: string;
  projectId: string;
  reportId: string;
  sourceDocumentId: string;
  label: string;
  category: ComplianceMetricCategory;
  value: string;
  unit: "percent" | "currency" | "count" | "date" | "text";
  status: ComplianceMetricStatus;
  citationIds: string[];
  createdByUserId: string;
  reviewerUserId: string | null;
  activityEventId: string | null;
  updatedAt: string;
}

export interface ComplianceFinding {
  id: string;
  rfpId: string;
  projectId: string;
  reportId: string;
  requirementId: string | null;
  finalPackageItemId: string | null;
  title: string;
  summary: string;
  status: ComplianceFindingStatus;
  severity: ConfirmationImpact;
  checklistRelevance: "Requirement" | "Final Package" | "Agency Review" | "DACK Scout";
  citationIds: string[];
  createdByUserId: string;
  reviewerUserId: string | null;
  activityEventId: string | null;
}

export interface NeedsConfirmationItem {
  id: string;
  rfpId: string;
  projectId: string;
  reportId: string;
  sourceDocumentId: string;
  requirementId: string | null;
  openQuestionId: string | null;
  prompt: string;
  ownerUserId: string | null;
  dueDate: string;
  impact: ConfirmationImpact;
  status: "Open" | "Resolved";
  blocksExport: boolean;
  citationIds: string[];
  createdByUserId: string;
  activityEventId: string | null;
}

export interface ReportExport {
  id: string;
  rfpId: string;
  projectId: string;
  reportId: string;
  format: ReportExportFormat;
  status: ReportExportStatus;
  readinessNote: string;
  fileName: string | null;
  generatedByUserId: string | null;
  generatedAt: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  activityEventId: string | null;
}

export interface ReviewerApproval {
  id: string;
  rfpId: string;
  projectId: string;
  reportId: string;
  reviewerUserId: string;
  status: ReviewerApprovalStatus;
  reviewedAt: string | null;
  note: string;
  requiredBeforeExport: boolean;
  activityEventId: string | null;
}

export interface AgencyReportingStyle {
  id: string;
  rfpId: string;
  agencyName: string;
  styleType: AgencyReportingStyleType;
  titlePattern: string;
  requiredSections: string[];
  languageRules: string[];
  citationIds: string[];
  createdByUserId: string;
  activityEventId: string | null;
}

export interface ProjectPortfolioReference {
  id: string;
  rfpId: string;
  projectId: string;
  reportId: string;
  name: string;
  clientOrAgency: string;
  relevance: "Compliance History" | "Agency Intelligence" | "Project Sheet" | "RFP Response";
  summary: string;
  citationIds: string[];
  createdByUserId: string;
  activityEventId: string | null;
}

export interface ComplianceReport {
  id: string;
  rfpId: string;
  projectId: string;
  sourceDocumentId: string;
  title: string;
  reportingPeriod: string;
  agencyReportingStyleId: string;
  status: ComplianceReportStatus;
  exportReadiness: ReportExportStatus;
  blockedReason: string | null;
  metricIds: string[];
  findingIds: string[];
  needsConfirmationItemIds: string[];
  citationIds: string[];
  reportExportIds: string[];
  reviewerApprovalIds: string[];
  projectPortfolioReferenceIds: string[];
  createdByUserId: string;
  reviewerUserId: string | null;
  activityEventId: string | null;
  createdAt: string;
  updatedAt: string;
}
