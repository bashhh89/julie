import type {
  ActivityEvent,
  FinalPackageItem,
  PermissionLevel,
  Requirement,
  RFP,
  Task,
  User,
} from "./types";
import type { ComplianceReport } from "./complianceTypes";

export type RfpCockpitNavigationTarget =
  | "requirements"
  | "compliance-matrix"
  | "proposal-plan"
  | "documents"
  | "tasks"
  | "final-package"
  | "compliance-reports"
  | "activity";

export type RfpLifecycleStage =
  | "Intake"
  | "AI Analysis"
  | "Compliance Review"
  | "Go / No-Go"
  | "Proposal Plan"
  | "Writing"
  | "Final Package"
  | "Submission";

export type GoNoGoStatus = "Ready" | "Conditional Go" | "Blocked";

export interface CockpitAgency {
  id: string;
  name: string;
  styleType: string;
}

export interface CockpitProposal {
  id: string;
  rfpId: string;
  status: "Draft" | "In Review" | "Approved";
  readinessScore: number;
  goNoGoStatus: GoNoGoStatus;
  proposalLeadUserId: string | null;
}

export interface CockpitDocument {
  id: string;
  rfpId: string;
  fileName: string;
  documentType: "RFP Source" | "Attachment" | "Reference";
  status: "Indexed" | "Extracted" | "Pending";
  sourceDocumentId: string | null;
  uploadedAt: string;
  extractionStatus: "Complete" | "Partial" | "Not Started";
}

export interface RfpCockpitContext {
  recordId: string;
  objectType: "rfp";
  currentUser: User;
  permissions: PermissionLevel;
  rfp: RFP & { lifecycleStage: RfpLifecycleStage; ownerUserId: string };
  proposal: CockpitProposal | null;
  linkedAgency: CockpitAgency | null;
  linkedRequirements: Requirement[];
  linkedDocuments: CockpitDocument[];
  linkedTasks: Task[];
  linkedComplianceReports: ComplianceReport[];
  linkedFinalPackageItems: FinalPackageItem[];
  linkedActivityEvents: ActivityEvent[];
}

export interface RfpCockpitProps {
  context: RfpCockpitContext;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
  onAssignNextAction?: (taskId: string, userId: string) => void;
  onAcknowledgeBlocker?: (blockerId: string) => void;
}
