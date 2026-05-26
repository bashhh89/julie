import { complianceReports } from "./complianceMockData";
import { calculateReadiness } from "./readiness";
import {
  initialActivityEvents,
  initialFinalPackageItems,
  initialRequirements,
  mockRfp,
} from "./mockData";
import type {
  ActivityEvent,
  FinalPackageItem,
  PermissionLevel,
  Requirement,
  User,
} from "./types";
import type {
  CockpitDocument,
  CockpitProposal,
  RfpCockpitContext,
  RfpLifecycleStage,
} from "./rfpCockpitTypes";

interface AdapterInput {
  currentUser: User;
  permissions?: PermissionLevel;
  requirements?: Requirement[];
  finalPackageItems?: FinalPackageItem[];
  activityEvents?: ActivityEvent[];
}

const linkedDocuments: CockpitDocument[] = [
  {
    id: "doc-rfp-source",
    rfpId: mockRfp.id,
    fileName: "NYC DOT Brooklyn Bridge CM RFP.pdf",
    documentType: "RFP Source",
    status: "Indexed",
    sourceDocumentId: "srcdoc-ddc-brooklyn-bridge-rfp-compliance",
    uploadedAt: "2026-05-22T10:00:00-04:00",
    extractionStatus: "Complete",
  },
  {
    id: "doc-attachment-c",
    rfpId: mockRfp.id,
    fileName: "Attachment C - Insurance Limits.pdf",
    documentType: "Attachment",
    status: "Indexed",
    sourceDocumentId: "srcdoc-ddc-brooklyn-bridge-rfp-compliance",
    uploadedAt: "2026-05-22T10:05:00-04:00",
    extractionStatus: "Complete",
  },
];

export function buildRfpCockpitContext(input: AdapterInput): RfpCockpitContext {
  const requirements = input.requirements ?? initialRequirements;
  const finalPackageItems = input.finalPackageItems ?? initialFinalPackageItems;
  const activityEvents = input.activityEvents ?? initialActivityEvents;
  const baseline = calculateReadiness(requirements, finalPackageItems);

  const proposal: CockpitProposal = {
    id: "proposal-brooklyn-bridge",
    rfpId: mockRfp.id,
    status: "Draft",
    readinessScore: baseline.score,
    goNoGoStatus: baseline.unresolvedHighRisk > 0 ? "Blocked" : baseline.score < 70 ? "Conditional Go" : "Ready",
    proposalLeadUserId: "user-julie",
  };

  const linkedTasks = requirements.flatMap((requirement) => requirement.tasks);

  const linkedAgency = {
    id: "agency-nyc-dot",
    name: mockRfp.agency,
    styleType: "NYC DDC RFP",
  };

  const lifecycleStage: RfpLifecycleStage = mockRfp.status;

  return {
    recordId: mockRfp.id,
    objectType: "rfp",
    currentUser: input.currentUser,
    permissions: input.permissions ?? input.currentUser.permissionLevel,
    rfp: {
      ...mockRfp,
      lifecycleStage,
      ownerUserId: "user-julie",
    },
    proposal,
    linkedAgency,
    linkedRequirements: requirements,
    linkedDocuments,
    linkedTasks,
    linkedComplianceReports: complianceReports,
    linkedFinalPackageItems: finalPackageItems,
    linkedActivityEvents: activityEvents,
  };
}
