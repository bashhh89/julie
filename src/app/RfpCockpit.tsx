"use client";

import {
  ArrowUpRight,
  Bot,
  CalendarClock,
  ClipboardList,
  FileWarning,
  Gauge,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useMemo } from "react";
import {
  canApproveRequirements,
  canEditWorkflow,
  canReadFullStrategy,
  canViewSensitiveRates,
} from "./permissions";
import {
  selectBlockers,
  selectComplianceSummary,
  selectFinalPackageSummary,
  selectNextActions,
  selectReadinessSummary,
  selectRecentActivity,
  selectReviewQueue,
  selectScoutRecommendation,
} from "./rfpCockpitSelectors";
import type {
  RfpCockpitNavigationTarget,
  RfpCockpitProps,
} from "./rfpCockpitTypes";
import { mockUsers } from "./mockData";
import type { GoNoGoStatus } from "./rfpCockpitTypes";

type Tone = "neutral" | "ready" | "watch" | "blocked";

const toneDot: Record<Tone, string> = {
  neutral: "bg-[#94A3B8]",
  ready: "bg-[#2E7D4F]",
  watch: "bg-[#C28A1E]",
  blocked: "bg-[#B42318]",
};

const toneText: Record<Tone, string> = {
  neutral: "text-[#475569]",
  ready: "text-[#2E7D4F]",
  watch: "text-[#8a5b08]",
  blocked: "text-[#B42318]",
};

const goNoGoTone: Record<GoNoGoStatus, Tone> = {
  Ready: "ready",
  "Conditional Go": "watch",
  Blocked: "blocked",
};

export function RfpCockpit({ context, onNavigate, onAcknowledgeBlocker }: RfpCockpitProps) {
  const { currentUser, rfp, proposal, linkedAgency } = context;
  const isExternal = currentUser.permissionLevel === "external";

  const visibleRequirements = useMemo(() => {
    if (!isExternal) return context.linkedRequirements;
    return context.linkedRequirements.filter(
      (requirement) =>
        requirement.ownerUserId === currentUser.id ||
        requirement.tasks.some((task) => task.ownerUserId === currentUser.id),
    );
  }, [context.linkedRequirements, currentUser.id, isExternal]);

  const visibleFinalPackage = useMemo(() => {
    if (!isExternal) return context.linkedFinalPackageItems;
    const ids = new Set(visibleRequirements.map((requirement) => requirement.id));
    return context.linkedFinalPackageItems.filter((item) =>
      item.sourceRequirementIds.some((requirementId) => ids.has(requirementId)),
    );
  }, [context.linkedFinalPackageItems, isExternal, visibleRequirements]);

  const filteredContext = useMemo(
    () => ({
      ...context,
      linkedRequirements: visibleRequirements,
      linkedFinalPackageItems: visibleFinalPackage,
    }),
    [context, visibleFinalPackage, visibleRequirements],
  );

  const readiness = selectReadinessSummary(filteredContext);
  const blockers = selectBlockers(filteredContext);
  const reviewQueue = selectReviewQueue(filteredContext, mockUsers);
  const nextActions = selectNextActions(filteredContext, mockUsers);
  const finalPackage = selectFinalPackageSummary(visibleFinalPackage);
  const compliance = selectComplianceSummary(context.linkedComplianceReports);
  const recentActivity = selectRecentActivity(context.linkedActivityEvents);
  const scout = selectScoutRecommendation(filteredContext);

  const canApprove = canApproveRequirements(currentUser);
  const canEdit = canEditWorkflow(currentUser);
  const canReadStrategy = canReadFullStrategy(currentUser);
  const canSeeRates = canViewSensitiveRates(currentUser);

  const ownerName = useMemo(() => {
    return mockUsers.find((user) => user.id === rfp.ownerUserId)?.name ?? "Unassigned";
  }, [rfp.ownerUserId]);

  const goNoGoStatus = readiness.goNoGoStatus;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E2E7EF] bg-white shadow-[0_1px_0_rgba(15,23,42,0.04),0_24px_60px_-30px_rgba(15,23,42,0.18)]">
      <IdentityStrip
        agency={rfp.agency}
        agencyStyle={linkedAgency?.styleType ?? null}
        dueDate={rfp.dueDate}
        lifecycleStage={rfp.lifecycleStage}
        ownerName={ownerName}
        proposalStatus={proposal?.status ?? null}
        receivedDate={rfp.receivedDate}
        rfpNumber={rfp.rfpNumber}
        title={rfp.title}
      />

      <Divider />

      <ReadinessRow
        daysUntilDue={readiness.daysUntilDue}
        finalPackageReady={readiness.finalPackageReady}
        finalPackageTotal={readiness.finalPackageTotal}
        goNoGoStatus={goNoGoStatus}
        readinessScore={readiness.score}
        reviewed={readiness.reviewed}
        total={readiness.total}
        unresolvedHighRisk={readiness.unresolvedHighRisk}
        highRiskTotal={readiness.highRiskTotal}
      />

      <Divider />

      <ScoutCard
        confidence={scout.confidence}
        headline={scout.headline}
        nextAction={scout.nextAction}
        onNavigate={onNavigate}
        reason={scout.reason}
        canReadStrategy={canReadStrategy}
        targetRequirementId={scout.targetRequirementId}
      />

      <Divider />

      <div className="grid gap-px bg-[#EDF1F6] lg:grid-cols-2">
        <ReviewQueueSection
          canApprove={canApprove}
          canEdit={canEdit}
          items={reviewQueue}
          onNavigate={onNavigate}
        />
        <ReadinessSidecar
          blockers={blockers}
          canEdit={canEdit}
          isExternal={isExternal}
          onAcknowledgeBlocker={onAcknowledgeBlocker}
          onNavigate={onNavigate}
        />
      </div>

      <Divider />

      <div className="grid gap-px bg-[#EDF1F6] lg:grid-cols-2">
        <FinalPackageSection
          canSeeRates={canSeeRates}
          onNavigate={onNavigate}
          ready={finalPackage.ready}
          total={finalPackage.total}
          blocked={finalPackage.blocked}
          blockedItems={finalPackage.blockedItems}
          restrictedCount={finalPackage.restrictedCount}
        />
        <ComplianceSection
          canReadStrategy={canReadStrategy}
          compliance={compliance}
          onNavigate={onNavigate}
        />
      </div>

      <Divider />

      <NextActionsSection
        actions={nextActions}
        canEdit={canEdit}
        onNavigate={onNavigate}
      />

      <Divider />

      <ActivitySection events={recentActivity} onNavigate={onNavigate} />
    </section>
  );
}

function Divider() {
  return <div className="h-px bg-[#EDF1F6]" />;
}

function IdentityStrip({
  agency,
  agencyStyle,
  dueDate,
  lifecycleStage,
  ownerName,
  proposalStatus,
  receivedDate,
  rfpNumber,
  title,
}: {
  agency: string;
  agencyStyle: string | null;
  dueDate: string;
  lifecycleStage: string;
  ownerName: string;
  proposalStatus: string | null;
  receivedDate: string;
  rfpNumber: string;
  title: string;
}) {
  return (
    <header className="px-7 py-6 lg:px-9 lg:py-7">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7889A0]">
        <span>RFP Cockpit</span>
        <span className="text-[#C5CFDD]">·</span>
        <span className="text-[#475569]">{rfpNumber}</span>
        <span className="text-[#C5CFDD]">·</span>
        <span className="text-[#475569]">{lifecycleStage}</span>
        {proposalStatus ? (
          <>
            <span className="text-[#C5CFDD]">·</span>
            <span className="text-[#475569]">Proposal {proposalStatus}</span>
          </>
        ) : null}
      </div>
      <h1 className="mt-3 max-w-4xl text-balance text-2xl font-semibold leading-[1.2] tracking-tight text-[#0B1F3A] lg:text-[28px]">
        {title}
      </h1>
      <div className="mt-4 grid gap-x-10 gap-y-3 text-sm text-[#475569] sm:grid-cols-2 lg:grid-cols-4">
        <IdentityField label="Agency" value={agency} sub={agencyStyle} />
        <IdentityField label="Received" value={receivedDate} />
        <IdentityField label="Due" value={dueDate} emphasis />
        <IdentityField label="Owner" value={ownerName} />
      </div>
    </header>
  );
}

function IdentityField({
  label,
  value,
  sub,
  emphasis,
}: {
  label: string;
  value: string;
  sub?: string | null;
  emphasis?: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
        {label}
      </div>
      <div
        className={`mt-1 truncate text-[15px] ${
          emphasis ? "font-semibold text-[#0B1F3A]" : "font-medium text-[#1F2A40]"
        }`}
      >
        {value}
      </div>
      {sub ? <div className="mt-0.5 truncate text-xs text-[#7889A0]">{sub}</div> : null}
    </div>
  );
}

function ReadinessRow({
  daysUntilDue,
  finalPackageReady,
  finalPackageTotal,
  goNoGoStatus,
  readinessScore,
  reviewed,
  total,
  unresolvedHighRisk,
  highRiskTotal,
}: {
  daysUntilDue: number | null;
  finalPackageReady: number;
  finalPackageTotal: number;
  goNoGoStatus: GoNoGoStatus;
  readinessScore: number;
  reviewed: number;
  total: number;
  unresolvedHighRisk: number;
  highRiskTotal: number;
}) {
  const tone = goNoGoTone[goNoGoStatus];

  return (
    <div className="px-7 py-6 lg:px-9">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_repeat(4,1fr)] lg:items-end">
        <ReadinessHero score={readinessScore} status={goNoGoStatus} tone={tone} />
        <SummaryStat
          icon={ClipboardList}
          label="Requirements reviewed"
          value={`${reviewed}`}
          sub={`of ${total}`}
        />
        <SummaryStat
          icon={ShieldAlert}
          label="High-risk open"
          value={`${unresolvedHighRisk}`}
          sub={highRiskTotal ? `of ${highRiskTotal}` : "none"}
          tone={unresolvedHighRisk ? "blocked" : "ready"}
        />
        <SummaryStat
          icon={ShieldCheck}
          label="Final package ready"
          value={`${finalPackageReady}`}
          sub={`of ${finalPackageTotal}`}
        />
        <SummaryStat
          icon={CalendarClock}
          label="Days until due"
          value={daysUntilDue === null ? "—" : `${daysUntilDue}`}
          sub={daysUntilDue !== null && daysUntilDue <= 14 ? "tight window" : "on schedule"}
          tone={daysUntilDue !== null && daysUntilDue <= 14 ? "watch" : "neutral"}
        />
      </div>
    </div>
  );
}

function ReadinessHero({
  score,
  status,
  tone,
}: {
  score: number;
  status: GoNoGoStatus;
  tone: Tone;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
        Proposal readiness
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-[44px] font-semibold leading-none tracking-tight text-[#0B1F3A]">
          {score}
        </span>
        <span className="text-lg font-medium text-[#7889A0]">%</span>
      </div>
      <div className="mt-3 h-[3px] w-full max-w-[220px] overflow-hidden rounded-full bg-[#EDF1F6]">
        <div className="h-full rounded-full bg-[#0B1F3A]" style={{ width: `${score}%` }} />
      </div>
      <div className={`mt-3 inline-flex items-center gap-2 text-sm font-medium ${toneText[tone]}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${toneDot[tone]}`} />
        {status}
      </div>
    </div>
  );
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  sub,
  tone = "neutral",
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
  sub: string;
  tone?: Tone;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">{value}</span>
        <span className="text-xs font-medium text-[#7889A0]">{sub}</span>
      </div>
      {tone !== "neutral" ? (
        <div className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium ${toneText[tone]}`}>
          <span className={`h-1 w-1 rounded-full ${toneDot[tone]}`} />
          {tone === "blocked" ? "blocking" : tone === "watch" ? "watch" : "ready"}
        </div>
      ) : null}
    </div>
  );
}

function ScoutCard({
  canReadStrategy,
  confidence,
  headline,
  nextAction,
  onNavigate,
  reason,
  targetRequirementId,
}: {
  canReadStrategy: boolean;
  confidence: number;
  headline: string;
  nextAction: string;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
  reason: string;
  targetRequirementId: string | null;
}) {
  return (
    <div className="px-7 py-6 lg:px-9">
      <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-start">
        <div className="min-w-0">
          <SectionLabel icon={Bot}>DACK Scout recommendation</SectionLabel>
          <h2 className="mt-2 max-w-2xl text-[19px] font-semibold leading-snug tracking-tight text-[#0B1F3A]">
            {headline}
          </h2>
          {canReadStrategy ? (
            <>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#475569]">{reason}</p>
              <div className="mt-4 flex items-start gap-3 text-sm">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B1F3A]" />
                <p className="leading-6 text-[#1F2A40]">
                  <span className="font-medium text-[#0B1F3A]">Next: </span>
                  {nextAction}
                </p>
              </div>
            </>
          ) : (
            <RestrictedNotice
              message="Proposal strategy notes are internal to DACK reviewers."
              title="Recommendation detail restricted"
            />
          )}
        </div>
        <div className="flex flex-col items-start gap-3 lg:items-end">
          <ConfidenceTag confidence={confidence} />
          <div className="flex flex-wrap gap-2">
            <JumpButton
              label="Compliance Matrix"
              onClick={() => onNavigate("compliance-matrix")}
              primary
            />
            <JumpButton
              label={targetRequirementId ? "Requirements" : "Activity"}
              onClick={() => onNavigate(targetRequirementId ? "requirements" : "activity")}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ConfidenceTag({ confidence }: { confidence: number }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-[#F4F7FB] px-3 py-1 text-xs font-medium text-[#1F2A40]">
      <Sparkles className="h-3.5 w-3.5 text-[#0B1F3A]" />
      <span className="font-semibold text-[#0B1F3A]">{confidence}%</span>
      <span className="text-[#7889A0]">confidence</span>
    </div>
  );
}

function ReviewQueueSection({
  canApprove,
  canEdit,
  items,
  onNavigate,
}: {
  canApprove: boolean;
  canEdit: boolean;
  items: ReturnType<typeof selectReviewQueue>;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
}) {
  return (
    <div className="bg-white px-7 py-6 lg:px-9">
      <SectionHeader
        label="Human review queue"
        action={
          <JumpButton label="Open Requirements" onClick={() => onNavigate("requirements")} />
        }
        sub={`${items.length} item${items.length === 1 ? "" : "s"} awaiting reviewer decision`}
      />
      {items.length === 0 ? (
        <EmptyState message="No requirements are waiting for human review." />
      ) : (
        <ul className="mt-5 divide-y divide-[#EDF1F6]">
          {items.map((item) => (
            <li key={item.requirement.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium leading-snug text-[#0B1F3A]">
                  {item.requirement.title}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7889A0]">
                  <span>{item.requirement.category}</span>
                  <DotSep />
                  <span>{item.owner.name}</span>
                  <DotSep />
                  <span>Due {item.requirement.dueDate}</span>
                  <DotSep />
                  <RiskTag level={item.risk} />
                  <DotSep />
                  <span>{item.evidence}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {canApprove ? (
                  <MutedTag>Admin approval</MutedTag>
                ) : canEdit ? (
                  <MutedTag>Editor notes</MutedTag>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReadinessSidecar({
  blockers,
  canEdit,
  isExternal,
  onAcknowledgeBlocker,
  onNavigate,
}: {
  blockers: ReturnType<typeof selectBlockers>;
  canEdit: boolean;
  isExternal: boolean;
  onAcknowledgeBlocker?: (blockerId: string) => void;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
}) {
  return (
    <div className="bg-white px-7 py-6 lg:px-9">
      <SectionHeader
        label="Blockers"
        action={<JumpButton label="Open Activity" onClick={() => onNavigate("activity")} />}
        sub={
          blockers.length
            ? `${blockers.length} item${blockers.length === 1 ? "" : "s"} preventing forward motion`
            : "Nothing is blocking submission readiness"
        }
      />
      {blockers.length === 0 ? (
        <EmptyState message="No blockers detected. Cockpit is clear." tone="ready" />
      ) : (
        <ul className="mt-5 space-y-3">
          {blockers.map((blocker) => (
            <li key={blocker.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
              <span className={`mt-[7px] h-1.5 w-1.5 rounded-full ${toneDot.blocked}`} />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium leading-snug text-[#0B1F3A]">
                  {blocker.label}
                </div>
                <div className="mt-1 line-clamp-2 text-xs leading-5 text-[#7889A0]">{blocker.detail}</div>
              </div>
              {canEdit && !isExternal && onAcknowledgeBlocker ? (
                <button
                  className="shrink-0 text-xs font-semibold text-[#0B1F3A] hover:underline"
                  onClick={() => onAcknowledgeBlocker(blocker.id)}
                  type="button"
                >
                  Acknowledge
                </button>
              ) : (
                <MutedTag>{blocker.risk}</MutedTag>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FinalPackageSection({
  blocked,
  blockedItems,
  canSeeRates,
  onNavigate,
  ready,
  restrictedCount,
  total,
}: {
  blocked: number;
  blockedItems: ReturnType<typeof selectFinalPackageSummary>["blockedItems"];
  canSeeRates: boolean;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
  ready: number;
  restrictedCount: number;
  total: number;
}) {
  return (
    <div className="bg-white px-7 py-6 lg:px-9">
      <SectionHeader
        label="Final package"
        action={<JumpButton label="Open Final Package" onClick={() => onNavigate("final-package")} />}
        sub={`${ready} of ${total} ready · ${blocked} blocked${restrictedCount ? ` · ${restrictedCount} restricted` : ""}`}
      />
      <div className="mt-5 grid grid-cols-3 gap-3">
        <MicroStat label="Ready" tone="ready" value={`${ready}`} />
        <MicroStat label="Blocked" tone={blocked ? "blocked" : "neutral"} value={`${blocked}`} />
        <MicroStat label="Restricted" tone="neutral" value={`${restrictedCount}`} />
      </div>
      {blockedItems.length > 0 ? (
        <ul className="mt-5 space-y-2.5 text-sm">
          {blockedItems.map((item) => {
            const showLocked = item.sensitive && !canSeeRates;
            return (
              <li key={item.id} className="flex items-center gap-3">
                <FileWarning className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                <span className="min-w-0 flex-1 truncate text-[#1F2A40]">{item.label}</span>
                {showLocked ? (
                  <MutedTag>
                    <Lock className="mr-1 inline h-3 w-3 -translate-y-px" />
                    Restricted
                  </MutedTag>
                ) : (
                  <span className="text-xs font-medium text-[#B42318]">{item.status}</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function ComplianceSection({
  canReadStrategy,
  compliance,
  onNavigate,
}: {
  canReadStrategy: boolean;
  compliance: ReturnType<typeof selectComplianceSummary>;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
}) {
  if (!compliance) {
    return (
      <div className="bg-white px-7 py-6 lg:px-9">
        <SectionHeader label="Compliance readiness" sub="No compliance report linked yet" />
        <EmptyState message="Once a compliance report is generated it will appear here." />
      </div>
    );
  }

  const exportTone: Tone =
    compliance.exportReadiness === "Approved" || compliance.exportReadiness === "Ready For Generation"
      ? "ready"
      : compliance.exportReadiness === "Blocked"
        ? "blocked"
        : "watch";

  return (
    <div className="bg-white px-7 py-6 lg:px-9">
      <SectionHeader
        label="Compliance readiness"
        action={
          <JumpButton label="Open Compliance Reports" onClick={() => onNavigate("compliance-reports")} />
        }
        sub={`${compliance.openConfirmations} open confirmation${compliance.openConfirmations === 1 ? "" : "s"}`}
      />
      <dl className="mt-5 space-y-3 text-sm">
        <KeyValueRow label="Report status" value={compliance.reportStatus} />
        <KeyValueRow
          label="Export readiness"
          tone={exportTone}
          value={compliance.exportReadiness}
        />
        <KeyValueRow label="Reviewer approval" value={compliance.reviewerApproval} />
      </dl>
      {compliance.blockedReason && canReadStrategy ? (
        <p className="mt-5 text-xs leading-5 text-[#7889A0]">{compliance.blockedReason}</p>
      ) : null}
      {!canReadStrategy ? (
        <RestrictedNotice
          message="Reason for current compliance hold is internal to DACK reviewers."
          title="Compliance detail restricted"
        />
      ) : null}
    </div>
  );
}

function NextActionsSection({
  actions,
  canEdit,
  onNavigate,
}: {
  actions: ReturnType<typeof selectNextActions>;
  canEdit: boolean;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
}) {
  return (
    <div className="px-7 py-6 lg:px-9">
      <SectionHeader
        label="Next actions"
        action={<JumpButton label="Open Tasks" onClick={() => onNavigate("tasks")} />}
        sub={
          actions.length
            ? `Top ${actions.length} task${actions.length === 1 ? "" : "s"} by priority`
            : "No tasks queued"
        }
      />
      {actions.length === 0 ? (
        <EmptyState message="No next actions in queue." />
      ) : (
        <ul className="mt-5 divide-y divide-[#EDF1F6]">
          {actions.map(({ task, owner, requirementTitle }) => (
            <li key={task.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium leading-snug text-[#0B1F3A]">
                  {task.title}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7889A0]">
                  <span className="truncate">{requirementTitle}</span>
                  <DotSep />
                  <span>{owner ? owner.name : "Unassigned"}</span>
                  <DotSep />
                  <span>Due {task.dueDate}</span>
                  <DotSep />
                  <RiskTag level={task.priority} />
                  <DotSep />
                  <span>{task.status}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {canEdit ? <MutedTag>Assign</MutedTag> : <MutedTag>View only</MutedTag>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ActivitySection({
  events,
  onNavigate,
}: {
  events: ReturnType<typeof selectRecentActivity>;
  onNavigate: (target: RfpCockpitNavigationTarget) => void;
}) {
  return (
    <div className="px-7 py-6 lg:px-9">
      <SectionHeader
        label="Recent activity"
        action={<JumpButton label="Open Activity" onClick={() => onNavigate("activity")} />}
        sub={`Last ${events.length} event${events.length === 1 ? "" : "s"}`}
      />
      <ol className="mt-5 space-y-4">
        {events.map((event) => (
          <li key={event.id} className="grid grid-cols-[auto_1fr] gap-4">
            <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-[#C5CFDD]" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-[#7889A0]">
                <span className="font-semibold text-[#1F2A40]">{event.actorName}</span>
                <span>{event.actorRole}</span>
                <DotSep />
                <span>{formatRelative(event.occurredAt)}</span>
              </div>
              <p className="mt-1 text-sm leading-snug text-[#1F2A40]">{event.note}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SectionHeader({
  action,
  label,
  sub,
}: {
  action?: React.ReactNode;
  label: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
          {label}
        </div>
        {sub ? <div className="mt-1 text-sm text-[#475569]">{sub}</div> : null}
      </div>
      {action ?? null}
    </div>
  );
}

function SectionLabel({ children, icon: Icon }: { children: React.ReactNode; icon: typeof Bot }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
      <Icon className="h-3.5 w-3.5 text-[#0B1F3A]" />
      {children}
    </div>
  );
}

function JumpButton({
  label,
  onClick,
  primary = false,
}: {
  label: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      className={`group inline-flex items-center gap-1.5 text-xs font-semibold transition ${
        primary
          ? "rounded-full bg-[#0B1F3A] px-3.5 py-2 text-white hover:bg-[#13294a]"
          : "text-[#0B1F3A] hover:text-[#13294a]"
      }`}
      onClick={onClick}
      type="button"
    >
      {label}
      <ArrowUpRight className={`h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5`} />
    </button>
  );
}

function MutedTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-[#F4F7FB] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
      {children}
    </span>
  );
}

function RiskTag({ level }: { level: "Low" | "Medium" | "High" }) {
  const tone: Tone = level === "High" ? "blocked" : level === "Medium" ? "watch" : "ready";
  return (
    <span className={`inline-flex items-center gap-1.5 ${toneText[tone]}`}>
      <span className={`h-1 w-1 rounded-full ${toneDot[tone]}`} />
      {level} risk
    </span>
  );
}

function DotSep() {
  return <span className="text-[#C5CFDD]">·</span>;
}

function MicroStat({
  label,
  tone,
  value,
}: {
  label: string;
  tone: Tone;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] px-4 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
        {label}
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-xl font-semibold tracking-tight text-[#0B1F3A]">{value}</span>
        {tone !== "neutral" ? (
          <span className={`h-1.5 w-1.5 rounded-full ${toneDot[tone]}`} />
        ) : null}
      </div>
    </div>
  );
}

function KeyValueRow({
  label,
  tone,
  value,
}: {
  label: string;
  tone?: Tone;
  value: string;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-3">
      <dt className="text-sm text-[#475569]">{label}</dt>
      <dd
        className={`inline-flex items-center gap-2 text-sm font-medium ${
          tone ? toneText[tone] : "text-[#0B1F3A]"
        }`}
      >
        {tone ? <span className={`h-1.5 w-1.5 rounded-full ${toneDot[tone]}`} /> : null}
        {value}
      </dd>
    </div>
  );
}

function EmptyState({
  message,
  tone = "neutral",
}: {
  message: string;
  tone?: Tone;
}) {
  return (
    <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm text-[#475569]">
      <span className={`h-1.5 w-1.5 rounded-full ${toneDot[tone]}`} />
      {message}
    </div>
  );
}

function RestrictedNotice({ message, title }: { message: string; title: string }) {
  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl bg-[#F4F7FB] px-4 py-3 text-sm text-[#475569]">
      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#7889A0]" />
      <div className="min-w-0">
        <div className="font-semibold text-[#1F2A40]">{title}</div>
        <p className="mt-1 text-xs leading-5">{message}</p>
      </div>
    </div>
  );
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.parse("2026-05-26T17:00:00-04:00");
  if (Number.isNaN(then) || Number.isNaN(now)) return new Date(iso).toLocaleString();
  const diff = Math.max(0, now - then);
  const minutes = Math.round(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
