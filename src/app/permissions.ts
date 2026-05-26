import type { User } from "./types";

export function canApproveRequirements(user: User) {
  return user.permissionLevel === "admin";
}

export function canEditWorkflow(user: User) {
  return user.permissionLevel === "admin" || user.permissionLevel === "edit";
}

export function canReadFullStrategy(user: User) {
  return user.permissionLevel !== "external";
}

export function canViewSensitiveRates(user: User) {
  return user.permissionLevel === "admin" || user.department.includes("Finance");
}

export function disabledReason(action: "approve" | "edit" | "map" | "task" | "resolve" | "sensitive", user: User) {
  if (action === "approve") return canApproveRequirements(user) ? null : "Admin approval required.";
  if (action === "sensitive") return canViewSensitiveRates(user) ? null : "Restricted rate/internal data.";
  if (user.permissionLevel === "view") return "View-only access.";
  if (user.permissionLevel === "external") return "External access is limited to assigned tasks and documents.";
  return canEditWorkflow(user) ? null : "Editor access required.";
}
