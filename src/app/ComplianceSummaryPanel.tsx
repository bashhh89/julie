import { AlertTriangle, BadgeCheck, FileText, LockKeyhole, MapPinned, ShieldCheck } from "lucide-react";
import type {
  AgencyReportingStyle,
  ComplianceFinding,
  ComplianceMetric,
  ComplianceReport,
  NeedsConfirmationItem,
  ProjectPortfolioReference,
  ReportExport,
  ReviewerApproval,
  SourceCitation,
} from "./complianceTypes";
import { userById } from "./mockData";

function statusClass(status: string) {
  if (status === "Approved" || status === "Verified" || status === "Ready For Generation") {
    return "border-[#b8dbc6] bg-[#edf7f1] text-[#2E7D4F]";
  }
  if (status === "Blocked" || status === "Rejected") {
    return "border-[#efb4ad] bg-[#fff1ef] text-[#B42318]";
  }
  return "border-[#e9c980] bg-[#fff7e8] text-[#8a5b08]";
}

export function ComplianceSummaryPanel({
  agencyStyle,
  citations,
  findings,
  metrics,
  needsConfirmationItems,
  portfolioReferences,
  report,
  reportExports,
  reviewerApprovals,
}: {
  agencyStyle: AgencyReportingStyle;
  citations: SourceCitation[];
  findings: ComplianceFinding[];
  metrics: ComplianceMetric[];
  needsConfirmationItems: NeedsConfirmationItem[];
  portfolioReferences: ProjectPortfolioReference[];
  report: ComplianceReport;
  reportExports: ReportExport[];
  reviewerApprovals: ReviewerApproval[];
}) {
  const verifiedMetrics = metrics.filter((metric) => metric.status === "Verified");
  const openConfirmations = needsConfirmationItems.filter((item) => item.status === "Open");
  const highImpactOpen = openConfirmations.filter((item) => item.impact === "High");
  const citedPages = Array.from(new Set(citations.map((citation) => citation.pageNumber))).sort((a, b) => a - b);
  const approval = reviewerApprovals[0];
  const reviewer = approval ? userById(approval.reviewerUserId) : null;

  return (
    <section className="rounded-md border border-[#D8DEE8] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-normal text-[#64748B]">
            <ShieldCheck className="h-4 w-4 text-[#123E63]" />
            DACK Compliance Report
          </div>
          <h2 className="mt-1 text-lg font-bold text-[#0B1F3A]">{report.title}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-[#64748B]">
            Connected to this RFP through source citations, needs-confirmation items, findings, reviewer approval, and final package readiness.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={`rounded-md border px-2.5 py-1 text-xs font-bold ${statusClass(report.status)}`}>
            {report.status}
          </span>
          <span className={`rounded-md border px-2.5 py-1 text-xs font-bold ${statusClass(report.exportReadiness)}`}>
            Export: {report.exportReadiness}
          </span>
        </div>
      </div>

      {highImpactOpen.length ? (
        <div className="mt-4 flex items-start gap-3 rounded-md border border-[#efb4ad] bg-[#fff1ef] p-3 text-sm text-[#8f1c14]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <div className="font-bold">Blocked until confirmations resolved</div>
            <div className="mt-1 leading-5">
              {highImpactOpen.length} high-impact item{highImpactOpen.length === 1 ? "" : "s"} must be confirmed before report export readiness can advance.
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <SummaryStat label="Verified metrics" value={`${verifiedMetrics.length}/${metrics.length}`} />
        <SummaryStat label="Open confirmations" value={openConfirmations.length.toString()} tone={openConfirmations.length ? "amber" : "green"} />
        <SummaryStat label="Linked findings" value={findings.length.toString()} />
        <SummaryStat label="Cited pages" value={citedPages.join(", ")} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-md border border-[#D8DEE8] bg-[#F6F8FB] p-3">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
            <FileText className="h-4 w-4 text-[#123E63]" />
            Findings mapped to workflow
          </div>
          <div className="space-y-2">
            {findings.slice(0, 3).map((finding) => (
              <div key={finding.id} className="rounded-md border border-[#D8DEE8] bg-white p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 text-sm font-bold text-[#0B1F3A]">{finding.title}</div>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${finding.severity === "High" ? "bg-[#fff1ef] text-[#B42318]" : "bg-[#fff7e8] text-[#8a5b08]"}`}>
                    {finding.checklistRelevance}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#64748B]">{finding.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-md border border-[#D8DEE8] bg-[#EAF2FF] p-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123E63]">
              <MapPinned className="h-4 w-4" />
              Agency style and portfolio context
            </div>
            <p className="mt-2 text-xs leading-5 text-[#334155]">
              {agencyStyle.styleType}: {agencyStyle.languageRules[0]} {agencyStyle.languageRules[2]}
            </p>
            <div className="mt-3 space-y-2">
              {portfolioReferences.map((reference) => (
                <div key={reference.id} className="rounded-md bg-white/75 p-2 text-xs text-[#334155]">
                  <b>{reference.name}</b>: {reference.relevance}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-[#D8DEE8] bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <BadgeCheck className="h-4 w-4 text-[#2E7D4F]" />
                Reviewer approval
              </div>
              <span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${statusClass(approval?.status ?? "Pending")}`}>
                {approval?.status ?? "Pending"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#64748B]">
              {reviewer ? `Reviewer: ${reviewer.name}. ` : null}
              {approval?.note ?? "Reviewer approval is required before export."}
            </p>
          </div>

          <div className="rounded-md border border-[#D8DEE8] bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
              <LockKeyhole className="h-4 w-4 text-[#B42318]" />
              Export readiness
            </div>
            <div className="mt-2 space-y-2">
              {reportExports.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#334155]">{item.format}</span>
                  <span className={`rounded-full px-2 py-0.5 font-bold ${item.status === "Blocked" ? "bg-[#fff1ef] text-[#B42318]" : "bg-[#edf7f1] text-[#2E7D4F]"}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SummaryStat({ label, value, tone = "blue" }: { label: string; value: string; tone?: "blue" | "amber" | "green" }) {
  const toneClass =
    tone === "green"
      ? "bg-[#edf7f1] text-[#2E7D4F]"
      : tone === "amber"
        ? "bg-[#fff7e8] text-[#8a5b08]"
        : "bg-[#EAF2FF] text-[#123E63]";

  return (
    <div className={`rounded-md p-3 ${toneClass}`}>
      <div className="text-xl font-black">{value}</div>
      <div className="mt-1 text-xs font-bold uppercase tracking-normal">{label}</div>
    </div>
  );
}
