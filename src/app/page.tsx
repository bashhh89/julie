"use client";

import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  BarChart3,
  BookOpenCheck,
  Bot,
  BriefcaseBusiness,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  FileInput,
  Files,
  FolderKanban,
  Gauge,
  LayoutDashboard,
  MessageSquareText,
  MoreHorizontal,
  PenLine,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SquareCheckBig,
  TableProperties,
  UsersRound,
  X,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import { ComplianceSummaryPanel } from "./ComplianceSummaryPanel";
import {
  agencyReportingStyles,
  complianceFindings,
  complianceMetrics,
  complianceSourceCitations,
  currentComplianceReport,
  needsConfirmationItems,
  projectPortfolioReferences,
  reportExports,
  reviewerApprovals,
} from "./complianceMockData";
import { canApproveRequirements, canEditWorkflow, canReadFullStrategy, canViewSensitiveRates, disabledReason } from "./permissions";
import { calculateReadiness } from "./readiness";
import { initialActivityEvents, initialCurrentUser, initialFinalPackageItems, initialRequirements, mockRfp, mockUsers, userById } from "./mockData";
import type { ActivityEvent, EvidenceStatus, FilterKey, FinalPackageItem, GoNoGoFactor, LifecycleStage, ReadinessScore, Requirement, ReviewStatus, RiskLevel, ScoutTab, User } from "./types";

const navItems = [
  { label: "Pipeline", icon: LayoutDashboard, count: 12, active: true },
  { label: "RFP Inbox", icon: FileInput, count: 7 },
  { label: "Proposals", icon: Files, count: 18 },
  { label: "Staff", icon: UsersRound, count: 44 },
  { label: "Projects", icon: BriefcaseBusiness, count: 128 },
  { label: "Rates", icon: CircleDollarSign, count: "Locked" },
  { label: "Agency Intel", icon: Building2, count: 31 },
  { label: "Marketing", icon: BarChart3, count: 9 },
];

const scoutTabs: ScoutTab[] = ["Evidence", "Risk", "Recommendation", "Draft Insert", "Task"];
const filters: FilterKey[] = ["All", "Strong", "Partial", "Missing", "High Risk", "Unassigned"];

const evidenceStyles: Record<EvidenceStatus, string> = {
  Strong: "border-[#b8dbc6] bg-[#edf7f1] text-[#2E7D4F]",
  Partial: "border-[#e9c980] bg-[#fff7e8] text-[#8a5b08]",
  Missing: "border-[#efb4ad] bg-[#fff1ef] text-[#B42318]",
  "Not Applicable": "border-[#D8DEE8] bg-[#EEF2F7] text-[#334155]",
};

const riskStyles: Record<RiskLevel, string> = {
  Low: "bg-[#edf7f1] text-[#2E7D4F]",
  Medium: "bg-[#fff7e8] text-[#8a5b08]",
  High: "bg-[#fff1ef] text-[#B42318]",
};

export default function Home() {
  const [currentUser, setCurrentUser] = useState(initialCurrentUser);
  const [requirements, setRequirements] = useState(initialRequirements);
  const [finalPackageItems, setFinalPackageItems] = useState(initialFinalPackageItems);
  const [activityEvents, setActivityEvents] = useState(initialActivityEvents);
  const [selectedId, setSelectedId] = useState("req-02");
  const [filter, setFilter] = useState<FilterKey>("All");
  const [query, setQuery] = useState("");
  const [activeScoutTab, setActiveScoutTab] = useState<ScoutTab>("Evidence");

  const visibleRequirements = useMemo(() => {
    if (currentUser.permissionLevel !== "external") return requirements;
    return requirements.filter(
      (requirement) =>
        requirement.ownerUserId === currentUser.id ||
        requirement.tasks.some((task) => task.ownerUserId === currentUser.id),
    );
  }, [currentUser, requirements]);

  const selectedRequirement =
    visibleRequirements.find((requirement) => requirement.id === selectedId) ?? visibleRequirements[0] ?? requirements[0];

  const finalPackageItemsForUser = useMemo(() => {
    if (currentUser.permissionLevel !== "external") return finalPackageItems;
    const visibleRequirementIds = new Set(visibleRequirements.map((requirement) => requirement.id));
    return finalPackageItems.filter((item) => item.sourceRequirementIds.some((requirementId) => visibleRequirementIds.has(requirementId)));
  }, [currentUser.permissionLevel, finalPackageItems, visibleRequirements]);

  const filteredRequirements = useMemo(() => {
    return visibleRequirements.filter((requirement) => {
      const owner = userById(requirement.ownerUserId).name;
      const matchesQuery = `${requirement.title} ${requirement.category} ${owner} ${requirement.proposalSection.title}`
        .toLowerCase()
        .includes(query.toLowerCase());
      const matchesFilter =
        filter === "All" ||
        requirement.evidence.status === filter ||
        (filter === "High Risk" && requirement.riskAssessment.level === "High") ||
        (filter === "Unassigned" && userById(requirement.ownerUserId).name === "Unassigned");
      return matchesQuery && matchesFilter;
    });
  }, [filter, query, visibleRequirements]);

  const readiness = useMemo<ReadinessScore>(() => calculateReadiness(requirements, finalPackageItems), [finalPackageItems, requirements]);

  const analysisStats = [
    ["Requirements", requirements.length.toString()],
    ["Deadlines", "4"],
    ["Forms", `${readiness.formsFound}/${readiness.formsTotal}`],
    ["Criteria", "5"],
    ["Ambiguous", requirements.filter((requirement) => requirement.evidence.confidence < 82).length.toString()],
    ["Human review", requirements.filter((requirement) => requirement.reviewDecision.status === "Needs Review").length.toString()],
  ];

  const stages: LifecycleStage[] = [
    { name: "Intake", detail: "Complete", icon: FileInput, tone: "done" },
    { name: "AI Analysis", detail: `${Math.round(requirements.reduce((sum, req) => sum + req.evidence.confidence, 0) / requirements.length)}% confidence`, icon: Sparkles, tone: "done" },
    { name: "Compliance Review", detail: `${requirements.filter((req) => req.reviewDecision.status === "Needs Review").length} unresolved`, icon: ClipboardCheck, tone: "active" },
    { name: "Go / No-Go", detail: readiness.unresolvedHighRisk ? "Blocked by risk" : "Ready", icon: Gauge, tone: "blocked" },
    { name: "Proposal Plan", detail: `${readiness.mapped} mapped`, icon: FolderKanban, tone: "waiting" },
    { name: "Writing", detail: "Outline pending", icon: PenLine, tone: "waiting" },
    { name: "Final Package", detail: "Missing 2 forms", icon: Archive, tone: "blocked" },
    { name: "Submission", detail: "Due in 36 days", icon: Send, tone: "waiting" },
  ];

  function updateSelected(patch: Partial<Requirement>) {
    setRequirements((current) =>
      current.map((requirement) =>
        requirement.id === selectedRequirement.id ? { ...requirement, ...patch } : requirement,
      ),
    );
  }

  function addActivityEvent(event: Omit<ActivityEvent, "id" | "rfpId" | "occurredAt" | "actorName" | "actorRole">) {
    const actor = userById(event.actorUserId);
    setActivityEvents((current) => [
      {
        ...event,
        id: `event-${String(current.length + 1).padStart(3, "0")}`,
        rfpId: mockRfp.id,
        actorName: event.actorUserId ? actor.name : "DACK Scout",
        actorRole: event.actorUserId ? actor.role : "System",
        occurredAt: new Date().toISOString(),
      },
      ...current,
    ]);
  }

  function recordDecision(status: ReviewStatus, reason: string | null) {
    if (!canApproveRequirements(currentUser)) return;
    updateSelected({
      reviewDecision: {
        ...selectedRequirement.reviewDecision,
        status,
        reviewerUserId: currentUser.id,
        decidedAt: new Date().toISOString(),
        reason,
        note: reason,
      },
      usedInFinal: status === "Approved" ? true : selectedRequirement.usedInFinal,
    });
    addActivityEvent({
      requirementId: selectedRequirement.id,
      entityType: "ReviewDecision",
      entityId: selectedRequirement.reviewDecision.id,
      actorUserId: currentUser.id,
      action: `REVIEW_${status.toUpperCase().replaceAll(" ", "_")}`,
      note: reason ?? `${status} decision recorded.`,
      metadata: { decisionId: selectedRequirement.reviewDecision.id, status },
    });
  }

  function recordEditNote() {
    if (!canEditWorkflow(currentUser)) return;
    updateSelected({
      reviewDecision: {
        ...selectedRequirement.reviewDecision,
        status: "Edited",
        reviewerUserId: currentUser.id,
        decidedAt: new Date().toISOString(),
        reason: "Reviewer note added; admin approval still required.",
        note: "Reviewer note added; admin approval still required.",
      },
    });
    addActivityEvent({
      requirementId: selectedRequirement.id,
      entityType: "ReviewDecision",
      entityId: selectedRequirement.reviewDecision.id,
      actorUserId: currentUser.id,
      action: "REVIEW_NOTE_ADDED",
      note: "Added reviewer note without final approval.",
      metadata: { status: "Edited", approvalRequired: true },
    });
  }

  function assignSelectedToCurrentUser() {
    if (!canEditWorkflow(currentUser)) return;
    updateSelected({
      ownerUserId: currentUser.id,
      tasks: selectedRequirement.tasks.map((task) => ({ ...task, ownerUserId: currentUser.id })),
    });
    addActivityEvent({
      requirementId: selectedRequirement.id,
      entityType: "Requirement",
      entityId: selectedRequirement.id,
      actorUserId: currentUser.id,
      action: "OWNER_ASSIGNED",
      note: `Assigned requirement and linked task to ${currentUser.name}.`,
      metadata: { ownerUserId: currentUser.id },
    });
  }

  function insertIntoProposalPlan() {
    if (!canEditWorkflow(currentUser)) return;
    updateSelected({
      draftInserted: true,
      usedInFinal: true,
      proposalSection: {
        ...selectedRequirement.proposalSection,
        status: "Inserted",
        satisfiesRequirementIds: Array.from(new Set([...selectedRequirement.proposalSection.satisfiesRequirementIds, selectedRequirement.id])),
      },
      riskAssessment: {
        ...selectedRequirement.riskAssessment,
        level: selectedRequirement.riskAssessment.level === "High" ? "Medium" : selectedRequirement.riskAssessment.level,
        blocksGoNoGo: false,
        explanation:
          selectedRequirement.riskAssessment.level === "High"
            ? "Risk reduced after the requirement was mapped into the proposal plan."
            : selectedRequirement.riskAssessment.explanation,
      },
    });
    setFinalPackageItems((items) =>
      items.map((item) =>
        item.sourceRequirementIds.includes(selectedRequirement.id) && item.status !== "Found"
          ? { ...item, status: "Needs Review" }
          : item,
      ),
    );
    addActivityEvent({
      requirementId: selectedRequirement.id,
      entityType: "ProposalSection",
      entityId: selectedRequirement.proposalSection.id,
      actorUserId: currentUser.id,
      action: "REQUIREMENT_MAPPED_TO_PROPOSAL",
      note: `Requirement mapped to ${selectedRequirement.proposalSection.title}.`,
      metadata: { proposalSectionId: selectedRequirement.proposalSection.id, riskReduced: selectedRequirement.riskAssessment.level === "High" },
    });
  }

  function addRequirementTask() {
    if (!canEditWorkflow(currentUser)) return;
    updateSelected({
      tasks: selectedRequirement.tasks.map((task) =>
        task.status === "Suggested" ? { ...task, status: "Open", createdByUserId: currentUser.id } : task,
      ),
    });
    addActivityEvent({
      requirementId: selectedRequirement.id,
      entityType: "Task",
      entityId: selectedRequirement.tasks[0]?.id ?? `task-${selectedRequirement.id}`,
      actorUserId: currentUser.id,
      action: "TASK_CREATED",
      note: `Task created: ${selectedRequirement.tasks[0]?.title ?? "Follow up"}.`,
      metadata: { taskId: selectedRequirement.tasks[0]?.id ?? null, proposalSectionId: selectedRequirement.proposalSection.id },
    });
  }

  function resolveOpenQuestion(questionId: string) {
    if (!canEditWorkflow(currentUser)) return;
    updateSelected({
      openQuestions: selectedRequirement.openQuestions.map((question) =>
        question.id === questionId ? { ...question, status: "Resolved" } : question,
      ),
    });
    addActivityEvent({
      requirementId: selectedRequirement.id,
      entityType: "OpenQuestion",
      entityId: questionId,
      actorUserId: currentUser.id,
      action: "OPEN_QUESTION_RESOLVED",
      note: "Open question resolved during compliance review.",
      metadata: { questionId },
    });
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#F6F8FB] text-[#0B1F3A]">
      <div className="grid min-h-screen lg:grid-cols-[280px_1fr]">
        <Sidebar currentUser={currentUser} />

        <section className="min-w-0 overflow-x-hidden">
          <header className="border-b border-[#D8DEE8] bg-white px-4 py-4 sm:px-6 xl:px-8">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
                  <span>RFP Pipeline</span>
                  <span>/</span>
                  <span className="font-semibold text-[#123E63]">RFP Control Room</span>
                </div>
                <h1 className="max-w-full text-balance break-words text-2xl font-bold tracking-normal text-[#0B1F3A] lg:text-3xl">
                  {mockRfp.title}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[#64748B]">
                  <span>{mockRfp.agency}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  <span>{mockRfp.rfpNumber}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  <span>Received {mockRfp.receivedDate}</span>
                </div>
              </div>

              <div className="flex max-w-full flex-wrap items-center gap-2">
                <CurrentUserSwitcher
                  currentUser={currentUser}
                  onChange={(userId) => {
                    const nextUser = userById(userId);
                    setCurrentUser(nextUser);
                    setSelectedId(nextUser.permissionLevel === "external" ? "req-11" : "req-02");
                  }}
                  users={mockUsers}
                />
                <MetricBadge label="Proposal Readiness" value={`${readiness.score}%`} tone="blue" />
                <MetricBadge label="High Risk Open" value={`${readiness.unresolvedHighRisk}/${readiness.highRiskTotal}`} tone="rose" />
                <span className="flex h-10 items-center gap-2 rounded-md border border-[#D8DEE8] bg-white px-3 text-sm font-semibold text-[#334155]">
                  <Clock3 className="h-4 w-4" />
                  Due {mockRfp.dueDate}
                </span>
                <button className="flex h-10 items-center gap-2 rounded-md border border-[#D8DEE8] bg-white px-3 text-sm font-semibold text-[#334155] shadow-sm" type="button">
                  <MoreHorizontal className="h-4 w-4" />
                  More
                </button>
                <button className="flex h-10 items-center gap-2 rounded-md bg-[#123E63] px-4 text-sm font-semibold text-white shadow-sm" type="button">
                  Actions
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>

          <div className="space-y-5 px-4 py-5 sm:px-6 xl:px-8">
            <LifecycleStepper stages={stages} />

            <section className="grid gap-5 xl:grid-cols-[1.05fr_1.5fr_0.95fr]">
              <ComplianceMatrix
                filter={filter}
                filters={filters}
                query={query}
                requirements={filteredRequirements}
                selectedId={selectedRequirement.id}
                setFilter={setFilter}
                setQuery={setQuery}
                setSelectedId={setSelectedId}
                total={requirements.length}
              />

              <div className="space-y-5">
                <ReviewWorkspace
                  insertIntoProposalPlan={insertIntoProposalPlan}
                  currentUser={currentUser}
                  assignSelectedToCurrentUser={assignSelectedToCurrentUser}
                  recordDecision={recordDecision}
                  recordEditNote={recordEditNote}
                  requirement={selectedRequirement}
                  resolveOpenQuestion={resolveOpenQuestion}
                />
                <div className="grid gap-5 xl:grid-cols-[1fr_0.82fr]">
                  <ReadinessPanel readiness={readiness} />
                  <FinalPackagePanel currentUser={currentUser} finalPackageItems={finalPackageItemsForUser} />
                </div>
                <ComplianceSummaryPanel
                  agencyStyle={agencyReportingStyles[0]}
                  citations={complianceSourceCitations}
                  findings={complianceFindings}
                  metrics={complianceMetrics}
                  needsConfirmationItems={needsConfirmationItems}
                  portfolioReferences={projectPortfolioReferences}
                  report={currentComplianceReport}
                  reportExports={reportExports}
                  reviewerApprovals={reviewerApprovals}
                />
              </div>

              <aside className="space-y-5">
                <AiConfidencePanel stats={analysisStats} />
                <ScoutPanel
                  activeTab={activeScoutTab}
                  addRequirementTask={addRequirementTask}
                  currentUser={currentUser}
                  insertIntoProposalPlan={insertIntoProposalPlan}
                  requirement={selectedRequirement}
                  setActiveTab={setActiveScoutTab}
                />
                <GoNoGoPanel currentUser={currentUser} unresolvedHighRisk={readiness.unresolvedHighRisk} />
              </aside>
            </section>

            <section className="grid gap-5 2xl:grid-cols-[1fr_0.78fr_0.78fr]">
              <OpenQuestionsPanel requirements={visibleRequirements} />
              <ActivityFeed events={activityEvents} requirements={visibleRequirements} users={mockUsers} />
              <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Client Visual Direction</h2>
                  <span className="rounded-md bg-[#edf7f1] px-2 py-1 text-xs font-bold text-[#2E7D4F]">
                    Attached
                  </span>
                </div>
                <div className="mt-4 overflow-hidden rounded-md border border-[#D8DEE8] bg-[#EEF2F7]">
                  <Image
                    alt="DACK proposal command center mockup"
                    className="h-auto w-full"
                    height={941}
                    src="/dack-command-center-reference.png"
                    width={1672}
                  />
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}

function Sidebar({ currentUser }: { currentUser: User }) {
  return (
    <aside className="flex flex-col bg-[#0B1F3A] text-white lg:min-h-full">
      <div className="border-b border-white/10 px-6 py-6">
        <div className="text-3xl font-black tracking-normal">D | A | C | K</div>
        <div className="mt-1 text-sm text-[#EAF2FF]">Consulting Solutions</div>
        <div className="mt-4 text-xs font-semibold uppercase tracking-normal text-white/55">Proposal Command Center</div>
      </div>

      <nav className="flex gap-2 overflow-x-auto px-3 py-3 lg:block lg:flex-1 lg:space-y-1 lg:overflow-visible lg:py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              className={`group flex h-12 w-40 shrink-0 items-center gap-3 rounded-md px-3 text-left text-sm font-semibold transition lg:w-full ${
                item.active
                  ? "bg-[#123E63] text-white shadow-sm"
                  : "text-[#EAF2FF]/85 hover:bg-white/10 hover:text-white"
              }`}
              type="button"
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              <span className={`rounded px-2 py-0.5 text-xs ${item.active ? "bg-white/15" : "bg-white/10"}`}>
                {item.count}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="hidden border-t border-white/10 p-4 lg:block">
        <div className="flex items-center gap-3 rounded-md bg-white/8 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-bold text-[#0B1F3A]">
            {currentUser.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{currentUser.name}</div>
            <div className="text-xs text-[#EAF2FF]">{currentUser.role} · {currentUser.permissionLevel}</div>
          </div>
          <ChevronDown className="h-4 w-4 text-[#EAF2FF]" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="flex h-10 items-center justify-center gap-2 rounded-md bg-white/8 text-xs font-semibold text-[#EAF2FF]" type="button">
            <Settings className="h-4 w-4" />
            Settings
          </button>
          <button className="flex h-10 items-center justify-center gap-2 rounded-md bg-white/8 text-xs font-semibold text-[#EAF2FF]" type="button">
            <ShieldCheck className="h-4 w-4" />
            Access
          </button>
        </div>
      </div>
    </aside>
  );
}

function MetricBadge({ label, value, tone }: { label: string; value: string; tone: "blue" | "rose" }) {
  const classes =
    tone === "blue"
      ? "border-[#D8DEE8] bg-[#EAF2FF] text-[#123E63]"
      : "border-[#efb4ad] bg-[#fff1ef] text-[#B42318]";

  return (
    <span className={`rounded-md border px-3 py-2 text-sm font-semibold ${classes}`}>
      {label}: <b>{value}</b>
    </span>
  );
}

function CurrentUserSwitcher({
  currentUser,
  onChange,
  users,
}: {
  currentUser: User;
  onChange: (userId: string) => void;
  users: User[];
}) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-md border border-[#D8DEE8] bg-white px-3 text-sm font-semibold text-[#334155] shadow-sm">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#123E63] text-xs font-bold text-white">
        {currentUser.initials}
      </span>
      <span className="hidden text-xs text-[#64748B] sm:inline">Permission-aware access</span>
      <select
        className="bg-transparent text-sm font-bold outline-none"
        onChange={(event) => onChange(event.target.value)}
        value={currentUser.id}
      >
        {users
          .filter((user) => user.id !== "user-unassigned")
          .map((user) => (
            <option key={user.id} value={user.id}>
              {user.role}: {user.name}
            </option>
          ))}
      </select>
    </label>
  );
}

function LifecycleStepper({
  stages,
}: {
  stages: { name: string; detail: string; icon: typeof FileInput; tone: string }[];
}) {
  return (
    <section className="overflow-x-auto rounded-md border border-[#D8DEE8] bg-white p-3 shadow-sm">
      <div className="grid min-w-[1160px] grid-cols-8 gap-2">
        {stages.map((stage) => {
          const Icon = stage.icon;
          const active = stage.tone === "active";
          const done = stage.tone === "done";
          const blocked = stage.tone === "blocked";
          return (
            <button
              key={stage.name}
              className={`relative flex min-h-24 items-center gap-3 rounded-md border px-3 text-left transition ${
                active
                  ? "border-[#123E63] bg-[#EAF2FF] text-[#123E63]"
                  : blocked
                    ? "border-[#f4d4d0] bg-[#fff1ef] text-[#8f1c14]"
                    : "border-transparent bg-white text-[#334155] hover:border-[#D8DEE8] hover:bg-[#F6F8FB]"
              }`}
              type="button"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${active ? "bg-white text-[#123E63]" : "bg-[#EEF2F7] text-[#64748B]"}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-5">{stage.name}</span>
                <span className="block text-xs leading-4 text-[#64748B]">{stage.detail}</span>
              </span>
              {done ? (
                <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2E7D4F] text-white">
                  <Check className="h-3 w-3" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ComplianceMatrix({
  filter,
  filters,
  query,
  requirements,
  selectedId,
  setFilter,
  setQuery,
  setSelectedId,
  total,
}: {
  filter: FilterKey;
  filters: FilterKey[];
  query: string;
  requirements: Requirement[];
  selectedId: string;
  setFilter: (filter: FilterKey) => void;
  setQuery: (query: string) => void;
  setSelectedId: (id: string) => void;
  total: number;
}) {
  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white shadow-sm">
      <div className="border-b border-[#D8DEE8] p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <TableProperties className="h-5 w-5 text-[#123E63]" />
            Compliance Matrix
          </h2>
          <span className="rounded-full bg-[#EEF2F7] px-2.5 py-1 text-xs font-bold text-[#334155]">
            {total}
          </span>
        </div>
        <label className="mt-4 flex h-10 items-center gap-2 rounded-md border border-[#D8DEE8] bg-[#F6F8FB] px-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search requirements, owners, sections..."
            value={query}
          />
          <SlidersHorizontal className="h-4 w-4 text-slate-400" />
        </label>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          {filters.map((item) => (
            <button
              key={item}
              className={`rounded-full px-2.5 py-1 ${filter === item ? "bg-[#123E63] text-white" : "bg-[#EEF2F7] text-[#334155]"}`}
              onClick={() => setFilter(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[760px] divide-y divide-slate-100 overflow-y-auto">
        {requirements.map((requirement) => {
          const selected = selectedId === requirement.id;
          const owner = userById(requirement.ownerUserId);
          return (
            <button
              key={requirement.id}
              className={`grid w-full gap-3 p-4 text-left transition ${selected ? "bg-[#EAF2FF]/80 ring-1 ring-inset ring-[#123E63]" : "hover:bg-[#F6F8FB]"}`}
              onClick={() => setSelectedId(requirement.id)}
              type="button"
            >
              <div className="flex items-start gap-3">
                <span className={`mt-1 h-4 w-4 rounded border ${requirement.usedInFinal ? "border-[#123E63] bg-[#123E63]" : "border-slate-300 bg-white"}`}>
                  {requirement.usedInFinal ? <Check className="h-4 w-4 text-white" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold leading-5 text-[#0B1F3A]">{requirement.title}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Pill>{requirement.category}</Pill>
                    <Pill>p. {requirement.evidence.sourcePage}</Pill>
                    <span className={`rounded-md border px-2 py-1 text-xs font-bold ${evidenceStyles[requirement.evidence.status]}`}>
                      {requirement.evidence.status}
                    </span>
                    <span className={`rounded-md px-2 py-1 text-xs font-bold ${riskStyles[requirement.riskAssessment.level]}`}>
                      {requirement.riskAssessment.level} risk
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-[#64748B] sm:grid-cols-2">
                    <span>Owner: <b className="text-[#334155]">{owner.name}</b></span>
                    <span>Due: <b className="text-[#334155]">{requirement.dueDate}</b></span>
                    <span className="sm:col-span-2">Section: <b className="text-[#123E63]">{requirement.proposalSection.title}</b></span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ReviewWorkspace({
  assignSelectedToCurrentUser,
  currentUser,
  insertIntoProposalPlan,
  recordDecision,
  recordEditNote,
  requirement,
  resolveOpenQuestion,
}: {
  assignSelectedToCurrentUser: () => void;
  currentUser: User;
  insertIntoProposalPlan: () => void;
  recordDecision: (status: ReviewStatus, reason: string | null) => void;
  recordEditNote: () => void;
  requirement: Requirement;
  resolveOpenQuestion: (questionId: string) => void;
}) {
  const owner = userById(requirement.ownerUserId);
  const reviewer = userById(requirement.reviewDecision.reviewerUserId);
  const canApprove = canApproveRequirements(currentUser);
  const canEdit = canEditWorkflow(currentUser);
  const approveReason = disabledReason("approve", currentUser);
  const editReason = disabledReason("edit", currentUser);
  const mapReason = disabledReason("map", currentUser);
  const resolveReason = disabledReason("resolve", currentUser);

  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[#D8DEE8] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Requirement Review Workspace</h2>
          <p className="mt-1 text-sm text-[#64748B]">Evidence, decisions, questions, and proposal mapping stay tied to the requirement.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={!canApprove} disabledText={approveReason} icon={Check} label="Approve" onClick={() => recordDecision("Approved", "Requirement approved for final response tracking.")} tone="green" />
          <ActionButton disabled={!canEdit} disabledText={editReason} icon={PenLine} label="Add Note" onClick={recordEditNote} tone="slate" />
          <ActionButton disabled={!canApprove} disabledText={approveReason} icon={X} label="Reject" onClick={() => recordDecision("Rejected", "Rejected for review because source interpretation needs correction.")} tone="rose" />
          <ActionButton disabled={!canApprove} disabledText={approveReason} icon={Archive} label="N/A" onClick={() => recordDecision("Not Applicable", "Marked not applicable for this proposal response.")} tone="slate" />
        </div>
      </div>
      {approveReason || editReason ? (
        <div className="border-b border-[#D8DEE8] bg-[#F6F8FB] px-4 py-2 text-xs font-semibold text-[#64748B]">
          {currentUser.role === "Editor" ? "Editor access: notes, tasks, assignments, questions, and proposal mapping are enabled; final approval/rejection requires Admin." : approveReason ?? editReason}
        </div>
      ) : null}

      <div className="p-4">
        <div className="rounded-md border border-[#123E63] bg-[#EAF2FF]/60 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0B1F3A]">{requirement.title}</h3>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#334155]">
                <span>Category: <b className="text-[#123E63]">{requirement.category}</b></span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span>Evidence: <b>{requirement.evidence.status}</b></span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span>Risk: <b>{requirement.riskAssessment.level}</b></span>
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span>Page: <b>{requirement.evidence.sourcePage}</b></span>
              </div>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#123E63]">
              {requirement.reviewDecision.status}
            </span>
            {requirement.reviewDecision.status === "Needs Review" ? (
              <span className="rounded-full bg-[#fff7e8] px-3 py-1 text-xs font-bold text-[#8a5b08]">
                Admin Review Required
              </span>
            ) : null}
          </div>

          <div className="mt-4 rounded-md border border-[#D8DEE8] bg-white">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#D8DEE8] px-3 py-2 text-sm">
              <span className="font-semibold text-[#334155]">Reviewer notes</span>
              <span className="ml-auto text-xs text-slate-400">Autosaved 10:15 AM</span>
            </div>
            <div className="min-h-36 p-4 text-sm leading-6 text-[#334155]">
              <p>{requirement.riskAssessment.recommendation}</p>
              <p className="mt-4">Current control: owner, due date, mapped proposal section, and final package usage must be confirmed before export.</p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <FieldButton label="Assigned To" value={`${owner.name} (${owner.role})`} />
          <FieldButton label="Review Status" value={requirement.reviewDecision.status} />
          <FieldButton label="Due Date" value={requirement.dueDate} />
        </div>
        <button
          className="mt-3 h-9 rounded-md border border-[#D8DEE8] bg-white px-3 text-sm font-bold text-[#334155] disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!canEdit}
          onClick={assignSelectedToCurrentUser}
          title={editReason ?? "Assign this requirement and linked task to current user."}
          type="button"
        >
          Assign to {currentUser.name}
        </button>

        <div className="mt-3 rounded-md bg-[#F6F8FB] px-3 py-2 text-sm font-semibold text-[#334155]">
          {requirement.reviewDecision.reviewerUserId ? `Reviewed by ${reviewer.name}` : "Not yet reviewed by an admin"}
        </div>

        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <div className="rounded-md border border-[#D8DEE8] bg-white p-4">
            <h3 className="text-sm font-bold uppercase tracking-normal text-[#64748B]">Open Questions</h3>
            <div className="mt-3 space-y-2">
              {requirement.openQuestions.length ? (
                requirement.openQuestions.map((question) => (
                  <div key={question.id} className="flex items-start gap-3 rounded-md bg-[#fff7e8] p-3 text-sm font-semibold leading-5 text-[#6f4704]">
                    <span className="min-w-0 flex-1">{question.question}</span>
                    <button
                      className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-bold text-[#6f4704]"
                      disabled={!canEdit}
                      onClick={() => resolveOpenQuestion(question.id)}
                      title={resolveReason ?? "Resolve open question"}
                      type="button"
                    >
                      {question.status === "Resolved" ? "Resolved" : "Resolve"}
                    </button>
                  </div>
                ))
              ) : (
                <div className="rounded-md bg-[#edf7f1] p-3 text-sm font-semibold text-[#2E7D4F]">No open questions tied to this requirement.</div>
              )}
            </div>
          </div>

          <div className="rounded-md border border-[#D8DEE8] bg-white p-4">
            <h3 className="text-sm font-bold uppercase tracking-normal text-[#64748B]">Proposal Mapping</h3>
            <div className="mt-3 rounded-md bg-[#F6F8FB] p-3">
              <div className="text-sm font-bold text-[#0B1F3A]">{requirement.proposalSection.title}</div>
              <div className="mt-1 text-xs text-[#64748B]">
                {requirement.draftInserted ? "Inserted into proposal plan" : "Draft insert is available for review"}
              </div>
            </div>
            <button
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#123E63] text-sm font-bold text-white"
              disabled={!canEdit}
              onClick={insertIntoProposalPlan}
              title={mapReason ?? "Map requirement to proposal section"}
              type="button"
            >
              <SquareCheckBig className="h-4 w-4" />
              Insert into Proposal Plan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoutPanel({
  activeTab,
  addRequirementTask,
  currentUser,
  insertIntoProposalPlan,
  requirement,
  setActiveTab,
}: {
  activeTab: ScoutTab;
  addRequirementTask: () => void;
  currentUser: User;
  insertIntoProposalPlan: () => void;
  requirement: Requirement;
  setActiveTab: (tab: ScoutTab) => void;
}) {
  const primaryTask = requirement.tasks[0];
  const taskCreated = requirement.tasks.some((task) => task.status !== "Suggested");
  const taskOwner = userById(primaryTask?.ownerUserId ?? requirement.ownerUserId);
  const canEdit = canEditWorkflow(currentUser);
  const canReadStrategy = canReadFullStrategy(currentUser);
  const taskReason = disabledReason("task", currentUser);
  const mapReason = disabledReason("map", currentUser);

  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white shadow-sm">
      <div className="border-b border-[#D8DEE8] p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Bot className="h-5 w-5 text-[#123E63]" />
            DACK Scout
          </h2>
          <span className="rounded-md bg-[#EAF2FF] px-2 py-1 text-xs font-bold text-[#123E63]">
            {requirement.evidence.confidence}% confidence
          </span>
        </div>
        <div className="mt-3 flex gap-1 overflow-x-auto">
          {scoutTabs.map((tab) => (
            <button
              key={tab}
              className={`h-8 shrink-0 rounded-md px-2.5 text-xs font-bold ${activeTab === tab ? "bg-[#123E63] text-white" : "bg-[#EEF2F7] text-[#334155]"}`}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4 p-4">
        {activeTab === "Evidence" ? (
          <InfoBox title="Source Quote" tone="slate">
            <p>{requirement.evidence.sourceQuote}</p>
            <div className="mt-3 text-xs font-semibold text-[#64748B]">{requirement.evidence.sourceCitation}</div>
          </InfoBox>
        ) : null}

        {activeTab === "Risk" ? (
          canReadStrategy ? (
            <InfoBox title={`${requirement.riskAssessment.level} Risk`} tone={requirement.riskAssessment.level === "High" ? "rose" : "amber"}>
              <p>{requirement.riskAssessment.explanation}</p>
            </InfoBox>
          ) : (
            <LockedCard title="Internal Risk Notes Restricted" message="External users can see assigned tasks and document requests, but not internal risk strategy." />
          )
        ) : null}

        {activeTab === "Recommendation" ? (
          canReadStrategy ? (
            <InfoBox title="Suggested Action" tone="green">
              <p>{requirement.riskAssessment.recommendation}</p>
            </InfoBox>
          ) : (
            <LockedCard title="Proposal Strategy Restricted" message="Recommendation details are internal to DACK reviewers." />
          )
        ) : null}

        {activeTab === "Draft Insert" ? (
          <InfoBox title="Suggested Proposal Language" tone="blue">
            <p>{requirement.proposalSection.draftInsert}</p>
          </InfoBox>
        ) : null}

        {activeTab === "Task" ? (
          <InfoBox title="Next Action Task" tone="slate">
            <p>{primaryTask?.title ?? "Create follow-up task."}</p>
            <div className="mt-3 text-xs font-semibold text-[#64748B]">
              Owner: {taskOwner.name} · Priority: {primaryTask?.priority ?? requirement.riskAssessment.level}
            </div>
          </InfoBox>
        ) : null}

        <div className="grid gap-2">
          <button
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#D8DEE8] bg-white text-sm font-bold text-[#334155]"
            onClick={addRequirementTask}
            disabled={!canEdit}
            title={taskReason ?? "Create task connected to this requirement"}
            type="button"
          >
            <MessageSquareText className="h-4 w-4" />
            {taskCreated ? "Task added" : "Add to Task List"}
          </button>
          <button
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#123E63] text-sm font-bold text-white"
            onClick={insertIntoProposalPlan}
            disabled={!canEdit}
            title={mapReason ?? "Insert draft into proposal plan"}
            type="button"
          >
            <BookOpenCheck className="h-4 w-4" />
            {requirement.draftInserted ? "Inserted" : "Insert into Proposal Plan"}
          </button>
        </div>
      </div>
    </div>
  );
}

function AiConfidencePanel({ stats }: { stats: string[][] }) {
  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">AI Extraction Confidence</h2>
        <span className="rounded-md bg-[#edf7f1] px-2 py-1 text-xs font-bold text-[#2E7D4F]">87%</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md bg-[#F6F8FB] p-3">
            <div className="text-xl font-black text-[#0B1F3A]">{value}</div>
            <div className="mt-1 text-xs font-semibold text-[#64748B]">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReadinessPanel({
  readiness,
}: {
  readiness: {
    score: number;
    reviewed: number;
    total: number;
    unresolvedHighRisk: number;
    formsFound: number;
    formsTotal: number;
    mapped: number;
    taskCount: number;
  };
}) {
  const rows = [
    ["Requirements reviewed", `${readiness.reviewed}/${readiness.total}`],
    ["High-risk unresolved", readiness.unresolvedHighRisk.toString()],
    ["Forms identified", `${readiness.formsFound}/${readiness.formsTotal}`],
    ["Staff selected", "3/5"],
    ["Project sheets selected", "2/3"],
    ["Rates confirmed", "Pending"],
    ["Draft inserts mapped", readiness.mapped.toString()],
    ["Tasks created", readiness.taskCount.toString()],
  ];

  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Proposal Readiness</h2>
        <div className="text-3xl font-black text-[#123E63]">{readiness.score}%</div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEF2F7]">
        <div className="h-full rounded-full bg-[#123E63]" style={{ width: `${readiness.score}%` }} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between rounded-md bg-[#F6F8FB] px-3 py-2 text-sm">
            <span className="text-[#334155]">{label}</span>
            <b className="text-[#0B1F3A]">{value}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function FinalPackagePanel({ currentUser, finalPackageItems }: { currentUser: User; finalPackageItems: FinalPackageItem[] }) {
  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">Final Package Requirements</h2>
      <div className="mt-4 space-y-2">
        {finalPackageItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 rounded-md bg-[#F6F8FB] px-3 py-2 text-sm">
            <span className="font-semibold text-[#334155]">{item.label}</span>
            {item.sensitive && !canViewSensitiveRates(currentUser) ? (
              <span className="rounded-md border border-[#D8DEE8] bg-white px-2 py-1 text-xs font-bold text-[#64748B]" title={disabledReason("sensitive", currentUser) ?? undefined}>
                Locked
              </span>
            ) : (
              <span className="rounded-md bg-white px-2 py-1 text-xs font-bold text-[#334155]">{item.status}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function OpenQuestionsPanel({ requirements }: { requirements: Requirement[] }) {
  const questions = requirements.flatMap((requirement) =>
    requirement.openQuestions.map((question) => ({
      question: question.question,
      owner: userById(question.ownerUserId).name,
      dueDate: requirement.dueDate,
      impact: question.impact,
      status: question.status,
    })),
  ).filter((question) => question.status === "Open");

  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Open Questions</h2>
        <span className="rounded-md bg-[#fff7e8] px-2 py-1 text-xs font-bold text-[#8a5b08]">{questions.length} open</span>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {questions.slice(0, 9).map((item) => (
          <div key={item.question} className="rounded-md border border-[#f0ddb0] bg-[#fff7e8] p-3">
            <div className="text-sm font-bold leading-5 text-[#3f2900]">{item.question}</div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-[#6f4704]">
              <span>{item.owner}</span>
              <span>{item.dueDate}</span>
              <span>{item.impact} impact</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityFeed({ events, requirements, users }: { events: ActivityEvent[]; requirements: Requirement[]; users: User[] }) {
  const visibleRequirementIds = new Set(requirements.map((requirement) => requirement.id));
  const visibleEvents = events.filter((event) => !event.requirementId || visibleRequirementIds.has(event.requirementId));

  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Activity & Audit Trail</h2>
        <span className="rounded-md bg-[#EEF2F7] px-2 py-1 text-xs font-bold text-[#334155]">{visibleEvents.length} events</span>
      </div>
      <div className="mt-4 max-h-80 space-y-3 overflow-y-auto">
        {visibleEvents.map((event) => {
          const requirement = requirements.find((item) => item.id === event.requirementId);
          const actor = event.actorUserId ? users.find((user) => user.id === event.actorUserId) : null;
          const actorName = actor?.name ?? event.actorName;
          const actorRole = actor?.role ?? event.actorRole;
          return (
            <div key={event.id} className="rounded-md border border-slate-100 bg-[#F6F8FB] p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#64748B]">
                <span>{actorName}</span>
                <span>{actorRole}</span>
                <span>{event.action}</span>
                <span>{new Date(event.occurredAt).toLocaleString()}</span>
              </div>
              <div className="mt-2 text-sm font-bold leading-5 text-[#0B1F3A]">{event.note}</div>
              {requirement ? (
                <div className="mt-2 text-xs font-semibold text-[#123E63]">
                  {event.entityType}:{event.entityId} · {requirement.id} · {requirement.proposalSection.title}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GoNoGoPanel({ currentUser, unresolvedHighRisk }: { currentUser: User; unresolvedHighRisk: number }) {
  const factors: GoNoGoFactor[] = [
    { id: "factor-deadline", label: "Deadline", value: "Manageable", status: "Positive", blocking: false, sensitive: false, requirementIds: [] },
    { id: "factor-experience", label: "Required experience", value: "Partial match", status: "Watch", blocking: false, sensitive: false, requirementIds: ["req-04", "req-16"] },
    { id: "factor-staff", label: "Staff availability", value: "Needs confirmation", status: "Watch", blocking: false, sensitive: false, requirementIds: ["req-01", "req-08"] },
    {
      id: "factor-rates",
      label: "Rate sensitivity",
      value: canViewSensitiveRates(currentUser) ? "Restricted review" : "Restricted Rate Data",
      status: "Watch",
      blocking: false,
      sensitive: true,
      requirementIds: ["req-07", "req-14"],
    },
    { id: "factor-risk", label: "Compliance risk", value: canReadFullStrategy(currentUser) ? (unresolvedHighRisk ? "High" : "Controlled") : "Internal Risk Notes Locked", status: unresolvedHighRisk ? "Blocking" : "Positive", blocking: unresolvedHighRisk > 0, sensitive: true, requirementIds: ["req-02", "req-05", "req-06"] },
    { id: "factor-effort", label: "Estimated effort", value: "42 proposal hours", status: "Watch", blocking: false, sensitive: false, requirementIds: [] },
  ];

  return (
    <div className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">Go / No-Go Factors</h2>
      <div className="mt-4 space-y-2 text-sm">
        {factors.map((factor) => (
          <div key={factor.id} className="flex items-center justify-between rounded-md bg-[#F6F8FB] px-3 py-2">
            <span className="text-[#334155]">{factor.label}</span>
            <b title={factor.sensitive ? disabledReason("sensitive", currentUser) ?? undefined : undefined}>
              {factor.sensitive && !canReadFullStrategy(currentUser) ? "Locked" : factor.value}
            </b>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-md border border-[#e9c980] bg-[#fff7e8] p-3 text-sm leading-6 text-[#5b3900]">
        <b>Conditional Go.</b> Proceed only if schedule approach, staffing availability, and required forms are confirmed by May 28.
      </div>
    </div>
  );
}

function FieldButton({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-normal text-[#64748B]">{label}</span>
      <button className="flex h-11 w-full items-center justify-between rounded-md border border-[#D8DEE8] bg-white px-3 text-sm font-semibold text-[#334155]" type="button">
        {value}
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>
    </label>
  );
}

function ActionButton({
  disabled = false,
  disabledText,
  icon: Icon,
  label,
  onClick,
  tone,
}: {
  disabled?: boolean;
  disabledText?: string | null;
  icon: typeof Check;
  label: string;
  onClick: () => void;
  tone: "green" | "rose" | "slate";
}) {
  const classes = {
    green: "border-[#b8dbc6] bg-[#edf7f1] text-[#2E7D4F]",
    rose: "border-[#efb4ad] bg-[#fff1ef] text-[#B42318]",
    slate: "border-[#D8DEE8] bg-white text-[#334155]",
  };

  return (
    <button
      className={`flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-bold ${classes[tone]} disabled:cursor-not-allowed disabled:opacity-45`}
      disabled={disabled}
      onClick={onClick}
      title={disabled ? disabledText ?? "Not permitted for current user." : label}
      type="button"
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function InfoBox({ children, title, tone }: { children: React.ReactNode; title: string; tone: "slate" | "rose" | "amber" | "green" | "blue" }) {
  const classes = {
    slate: "border-[#D8DEE8] bg-[#F6F8FB] text-[#334155]",
    rose: "border-[#efb4ad] bg-[#fff1ef] text-[#8f1c14]",
    amber: "border-[#e9c980] bg-[#fff7e8] text-[#5b3900]",
    green: "border-[#b8dbc6] bg-[#edf7f1] text-[#2E7D4F]",
    blue: "border-[#D8DEE8] bg-[#EAF2FF] text-[#123E63]",
  };

  return (
    <div className={`rounded-md border p-3 text-sm leading-6 ${classes[tone]}`}>
      <div className="mb-2 flex items-center gap-2 text-sm font-bold">
        {tone === "rose" ? <AlertTriangle className="h-4 w-4" /> : tone === "green" ? <BadgeCheck className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        {title}
      </div>
      {children}
    </div>
  );
}

function LockedCard({ message, title }: { message: string; title: string }) {
  return (
    <div className="rounded-md border border-[#D8DEE8] bg-[#F6F8FB] p-3 text-sm leading-6 text-[#334155]">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#334155]">
        <ShieldCheck className="h-4 w-4" />
        {title}
      </div>
      {message}
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-[#EEF2F7] px-2 py-1 text-xs font-bold text-[#334155]">{children}</span>;
}
