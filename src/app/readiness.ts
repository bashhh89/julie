import type { FinalPackageItem, ReadinessScore, Requirement } from "./types";

export function calculateReadiness(requirements: Requirement[], finalPackageItems: FinalPackageItem[]): ReadinessScore {
  const reviewed = requirements.filter((requirement) => requirement.reviewDecision.status !== "Needs Review").length;
  const highRisk = requirements.filter((requirement) => requirement.riskAssessment.level === "High");
  const unresolvedHighRisk = highRisk.filter((requirement) => requirement.reviewDecision.status === "Needs Review").length;
  const formsFound = requirements.filter((requirement) => requirement.category === "Forms" && requirement.evidence.status !== "Missing").length;
  const formsTotal = requirements.filter((requirement) => requirement.category === "Forms").length;
  const mapped = requirements.filter((requirement) => requirement.draftInserted || requirement.usedInFinal).length;
  const taskCount = requirements.filter((requirement) => requirement.tasks.some((task) => task.status !== "Suggested")).length;
  const openQuestions = requirements.flatMap((requirement) => requirement.openQuestions).filter((question) => question.status === "Open").length;
  const finalPackageReady = finalPackageItems.filter((item) => item.status === "Found").length;
  const reviewedScore = (reviewed / requirements.length) * 25;
  const riskScore = highRisk.length ? ((highRisk.length - unresolvedHighRisk) / highRisk.length) * 22 : 22;
  const mappingScore = (mapped / requirements.length) * 20;
  const taskScore = Math.min(taskCount / 10, 1) * 10;
  const questionScore = Math.max(0, 1 - openQuestions / 10) * 10;
  const packageScore = (finalPackageReady / finalPackageItems.length) * 13;
  const score = Math.round(reviewedScore + riskScore + mappingScore + taskScore + questionScore + packageScore);

  return {
    score,
    reviewed,
    total: requirements.length,
    unresolvedHighRisk,
    highRiskTotal: highRisk.length,
    formsFound,
    formsTotal,
    mapped,
    taskCount,
    openQuestions,
    finalPackageReady,
    finalPackageTotal: finalPackageItems.length,
  };
}
