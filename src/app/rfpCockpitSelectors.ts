import { calculateReadiness } from "./readiness";
import type {
  ActivityEvent,
  FinalPackageItem,
  Requirement,
  RiskLevel,
  Task,
  User,
} from "./types";
import type { ComplianceReport } from "./complianceTypes";
import type { GoNoGoStatus, RfpCockpitContext } from "./rfpCockpitTypes";

export interface CockpitReadinessSummary {
  score: number;
  reviewed: number;
  total: number;
  unresolvedHighRisk: number;
  highRiskTotal: number;
  finalPackageReady: number;
  finalPackageTotal: number;
  daysUntilDue: number | null;
  goNoGoStatus: GoNoGoStatus;
}

export interface CockpitBlocker {
  id: string;
  label: string;
  detail: string;
  risk: RiskLevel;
  requirementId: string | null;
}

export interface CockpitReviewItem {
  requirement: Requirement;
  owner: User;
  risk: RiskLevel;
  evidence: string;
}

export interface CockpitNextAction {
  task: Task;
  owner: User | null;
  requirementTitle: string;
}

export interface CockpitFinalPackageSummary {
  total: number;
  ready: number;
  inProgress: number;
  blocked: number;
  blockedItems: FinalPackageItem[];
  restrictedCount: number;
}

export interface CockpitComplianceSummary {
  reportStatus: string;
  exportReadiness: string;
  blockedReason: string | null;
  openConfirmations: number;
  reviewerApproval: string;
}

export interface CockpitScoutRecommendation {
  headline: string;
  reason: string;
  nextAction: string;
  confidence: number;
  targetRequirementId: string | null;
}

export function selectReadinessSummary(context: RfpCockpitContext): CockpitReadinessSummary {
  const baseline = calculateReadiness(context.linkedRequirements, context.linkedFinalPackageItems);
  const daysUntilDue = parseDaysUntil(context.rfp.dueDate);
  const goNoGoStatus: GoNoGoStatus = context.proposal?.goNoGoStatus ?? deriveGoNoGo(baseline.unresolvedHighRisk, baseline.score);

  return {
    score: context.proposal?.readinessScore ?? baseline.score,
    reviewed: baseline.reviewed,
    total: baseline.total,
    unresolvedHighRisk: baseline.unresolvedHighRisk,
    highRiskTotal: baseline.highRiskTotal,
    finalPackageReady: baseline.finalPackageReady,
    finalPackageTotal: baseline.finalPackageTotal,
    daysUntilDue,
    goNoGoStatus,
  };
}

export function selectBlockers(context: RfpCockpitContext): CockpitBlocker[] {
  const fromRequirements: CockpitBlocker[] = context.linkedRequirements
    .filter((requirement) => requirement.riskAssessment.blocksGoNoGo)
    .map((requirement) => ({
      id: requirement.id,
      label: requirement.title,
      detail: requirement.riskAssessment.explanation,
      risk: requirement.riskAssessment.level,
      requirementId: requirement.id,
    }));

  const fromFinalPackage: CockpitBlocker[] = context.linkedFinalPackageItems
    .filter((item) => item.required && item.status === "Missing")
    .map((item) => ({
      id: item.id,
      label: `${item.label} missing`,
      detail: "Required final package item is missing and blocks submission readiness.",
      risk: "High",
      requirementId: item.sourceRequirementIds[0] ?? null,
    }));

  const fromCompliance: CockpitBlocker[] = context.linkedComplianceReports
    .filter((report) => report.status === "Blocked" && report.blockedReason)
    .map((report) => ({
      id: report.id,
      label: "Compliance report blocked",
      detail: report.blockedReason ?? "Compliance export readiness is blocked.",
      risk: "High",
      requirementId: null,
    }));

  return [...fromRequirements, ...fromFinalPackage, ...fromCompliance].slice(0, 5);
}

export function selectReviewQueue(context: RfpCockpitContext, users: User[]): CockpitReviewItem[] {
  const queue = context.linkedRequirements
    .filter((requirement) => requirement.reviewDecision.status === "Needs Review")
    .sort((a, b) => riskWeight(b.riskAssessment.level) - riskWeight(a.riskAssessment.level));

  return queue.slice(0, 5).map((requirement) => ({
    requirement,
    owner: lookupUser(users, requirement.ownerUserId),
    risk: requirement.riskAssessment.level,
    evidence: requirement.evidence.status,
  }));
}

export function selectNextActions(context: RfpCockpitContext, users: User[]): CockpitNextAction[] {
  const allTasks: CockpitNextAction[] = context.linkedRequirements.flatMap((requirement) =>
    requirement.tasks
      .filter((task) => task.status !== "Done")
      .map((task) => ({
        task,
        owner: task.ownerUserId ? lookupUser(users, task.ownerUserId) : null,
        requirementTitle: requirement.title,
      })),
  );

  return allTasks
    .sort((a, b) => {
      const priorityDelta = riskWeight(b.task.priority) - riskWeight(a.task.priority);
      if (priorityDelta !== 0) return priorityDelta;
      return statusWeight(a.task.status) - statusWeight(b.task.status);
    })
    .slice(0, 3);
}

export function selectFinalPackageSummary(items: FinalPackageItem[]): CockpitFinalPackageSummary {
  const ready = items.filter((item) => item.status === "Found").length;
  const blocked = items.filter((item) => item.required && (item.status === "Missing" || item.status === "Partial"));
  const inProgress = items.filter((item) => item.status === "Needs Review" || item.status === "Partial").length;
  const restrictedCount = items.filter((item) => item.status === "Restricted").length;

  return {
    total: items.length,
    ready,
    inProgress,
    blocked: blocked.length,
    blockedItems: blocked.slice(0, 3),
    restrictedCount,
  };
}

export function selectComplianceSummary(reports: ComplianceReport[]): CockpitComplianceSummary | null {
  const report = reports[0];
  if (!report) return null;

  const reviewerApproval = report.reviewerApprovalIds.length ? "Pending" : "Not Required";

  return {
    reportStatus: report.status,
    exportReadiness: report.exportReadiness,
    blockedReason: report.blockedReason,
    openConfirmations: report.needsConfirmationItemIds.length,
    reviewerApproval,
  };
}

export function selectRecentActivity(events: ActivityEvent[]): ActivityEvent[] {
  return [...events]
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, 5);
}

export function selectScoutRecommendation(context: RfpCockpitContext): CockpitScoutRecommendation {
  const blockedHighRisk = context.linkedRequirements
    .filter((requirement) => requirement.riskAssessment.blocksGoNoGo)
    .sort((a, b) => a.evidence.confidence - b.evidence.confidence)[0];

  if (blockedHighRisk) {
    return {
      headline: "Resolve high-risk blocker before advancing Go/No-Go",
      reason: blockedHighRisk.riskAssessment.explanation,
      nextAction: blockedHighRisk.riskAssessment.recommendation,
      confidence: blockedHighRisk.evidence.confidence,
      targetRequirementId: blockedHighRisk.id,
    };
  }

  const partialReview = context.linkedRequirements.find((requirement) => requirement.reviewDecision.status === "Needs Review");
  if (partialReview) {
    return {
      headline: "Clear the human review queue to unlock proposal mapping",
      reason: `${partialReview.title} is awaiting reviewer decision.`,
      nextAction: partialReview.riskAssessment.recommendation,
      confidence: partialReview.evidence.confidence,
      targetRequirementId: partialReview.id,
    };
  }

  return {
    headline: "Cockpit is calm. Continue compliance review.",
    reason: "No high-risk blockers detected. Proceed with proposal plan mapping.",
    nextAction: "Open Compliance Matrix to finalize remaining decisions.",
    confidence: 92,
    targetRequirementId: null,
  };
}

function deriveGoNoGo(unresolvedHighRisk: number, score: number): GoNoGoStatus {
  if (unresolvedHighRisk > 0) return "Blocked";
  if (score < 70) return "Conditional Go";
  return "Ready";
}

function parseDaysUntil(dueDate: string): number | null {
  const parsed = Date.parse(dueDate);
  if (Number.isNaN(parsed)) return null;
  const now = Date.parse("2026-05-26");
  const ms = parsed - now;
  if (Number.isNaN(ms)) return null;
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

function riskWeight(level: RiskLevel) {
  if (level === "High") return 3;
  if (level === "Medium") return 2;
  return 1;
}

function statusWeight(status: Task["status"]) {
  if (status === "In Progress") return 0;
  if (status === "Open") return 1;
  if (status === "Suggested") return 2;
  return 3;
}

function lookupUser(users: User[], userId: string | null): User {
  const fallback: User = {
    id: "user-unassigned",
    name: "Unassigned",
    initials: "UA",
    role: "Contributor",
    permissionLevel: "contribute",
    department: "Unassigned",
  };
  if (!userId) return fallback;
  return users.find((user) => user.id === userId) ?? fallback;
}
