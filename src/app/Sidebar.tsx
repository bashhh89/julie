"use client";

import {
  Archive,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  FileInput,
  Files,
  FolderKanban,
  LayoutDashboard,
  PenLine,
  Settings,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import type { User } from "./types";

type NavItem = {
  label: string;
  detail?: string;
  count?: string | number;
  active?: boolean;
  locked?: boolean;
};

type NavSection = {
  id: string;
  title: string;
  icon: typeof LayoutDashboard;
  items: NavItem[];
};

const navSections: NavSection[] = [
  {
    id: "command",
    title: "Command Center",
    icon: LayoutDashboard,
    items: [
      { label: "Pipeline", detail: "Active pursuits", count: 12 },
      { label: "RFP Inbox", detail: "New solicitations", count: 7 },
      { label: "RFP Control Room", detail: "Active review", active: true },
      { label: "Proposals", detail: "Plans and packages", count: 18 },
    ],
  },
  {
    id: "knowledge",
    title: "Knowledge Base",
    icon: BriefcaseBusiness,
    items: [
      { label: "Staff", detail: "People and availability" },
      { label: "Projects", detail: "DACK project history" },
      { label: "Resumes", detail: "Resume versions" },
      { label: "Project Sheets", detail: "Reusable experience" },
      { label: "Content Library", detail: "Approved language" },
    ],
  },
  {
    id: "intelligence",
    title: "Intelligence",
    icon: ClipboardCheck,
    items: [
      { label: "Agency Intel", detail: "Client style and history" },
      { label: "DACK Scout", detail: "AI recommendations" },
      { label: "Compliance Reports", detail: "Reporting readiness", count: 3 },
      { label: "Analytics", detail: "Pursuit intelligence" },
    ],
  },
  {
    id: "controls",
    title: "Controls",
    icon: ShieldCheck,
    items: [
      { label: "Rates", detail: "Restricted finance data", count: "Locked", locked: true },
      { label: "Templates", detail: "Proposal formats" },
      { label: "Marketing", detail: "Inventory and website readiness" },
      { label: "Settings", detail: "Roles and platform controls" },
    ],
  },
];

const itemIcons: Record<string, typeof LayoutDashboard> = {
  Pipeline: LayoutDashboard,
  "RFP Control Room": LayoutDashboard,
  "RFP Inbox": FileInput,
  Proposals: Files,
  "Compliance Matrix": ClipboardCheck,
  "Proposal Plan": FolderKanban,
  "Writing Queue": PenLine,
  "Final Package": Archive,
  Staff: UsersRound,
  Projects: BriefcaseBusiness,
  Resumes: UsersRound,
  "Project Sheets": BriefcaseBusiness,
  "Content Library": Files,
  "Agency Intel": Building2,
  "DACK Scout": ShieldCheck,
  "Compliance Reports": ClipboardCheck,
  Analytics: BarChart3,
  Rates: CircleDollarSign,
  Templates: Files,
  Marketing: BarChart3,
  Settings,
};

export function Sidebar({ currentUser }: { currentUser: User }) {
  const [collapsed, setCollapsed] = useState(false);
  const [openSection, setOpenSection] = useState("command");

  return (
    <aside
      className={`flex w-full flex-col bg-[#0B1F3A] text-white transition-[width] duration-200 lg:min-h-full ${
        collapsed ? "lg:w-20" : "lg:w-[292px]"
      }`}
    >
      <div className={`border-b border-white/10 ${collapsed ? "px-3 py-5" : "px-5 py-5"}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {collapsed ? (
              <div className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-white text-base font-black text-[#0B1F3A]">
                D
              </div>
            ) : (
              <>
                <div className="text-2xl font-black tracking-normal">D | A | C | K</div>
                <div className="mt-1 text-sm text-[#EAF2FF]">Consulting Solutions</div>
                <div className="mt-3 text-xs font-semibold uppercase tracking-normal text-white/55">
                  Proposal Command Center
                </div>
              </>
            )}
          </div>
          <button
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/8 text-[#EAF2FF] transition hover:bg-white/15 lg:flex"
            onClick={() => setCollapsed((current) => !current)}
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
            type="button"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <nav className={`${collapsed ? "px-2" : "px-3"} flex gap-2 overflow-x-auto py-3 lg:block lg:flex-1 lg:space-y-2 lg:overflow-visible`}>
        {navSections.map((section) => {
          const SectionIcon = section.icon;
          const isOpen = openSection === section.id;

          if (collapsed) {
            return (
              <button
                key={section.id}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition lg:mx-auto ${
                  section.items.some((item) => item.active)
                    ? "bg-[#123E63] text-white"
                    : "text-[#EAF2FF]/80 hover:bg-white/10 hover:text-white"
                }`}
                onClick={() => setOpenSection(section.id)}
                title={section.title}
                type="button"
              >
                <SectionIcon className="h-5 w-5" />
              </button>
            );
          }

          return (
            <div key={section.id} className="w-72 shrink-0 lg:w-full">
              <button
                className={`flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-semibold transition ${
                  isOpen ? "bg-white/10 text-white" : "text-[#EAF2FF]/80 hover:bg-white/8 hover:text-white"
                }`}
                onClick={() => setOpenSection(isOpen ? "" : section.id)}
                type="button"
              >
                <SectionIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{section.title}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? "rotate-180" : ""}`} />
              </button>

              {isOpen ? (
                <div className="mt-1 space-y-1 pl-2">
                  {section.items.map((item) => {
                    const ItemIcon = itemIcons[item.label] ?? LayoutDashboard;
                    return (
                      <button
                        key={item.label}
                        className={`group grid w-full grid-cols-[32px_1fr_auto] items-center gap-2 rounded-md px-2.5 py-2 text-left transition ${
                          item.active
                            ? "bg-[#123E63] text-white"
                            : "text-[#EAF2FF]/72 hover:bg-white/7 hover:text-white"
                        }`}
                        type="button"
                      >
                        <span className={`flex h-8 w-8 items-center justify-center rounded-md ${item.active ? "bg-white/12" : "bg-white/6"}`}>
                          <ItemIcon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold">{item.label}</span>
                          {item.detail ? <span className="block truncate text-[11px] text-[#EAF2FF]/55">{item.detail}</span> : null}
                        </span>
                        {item.count ? (
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                              item.locked ? "bg-[#fff7e8] text-[#6f4704]" : item.active ? "bg-white/15 text-white" : "bg-white/10 text-[#EAF2FF]"
                            }`}
                          >
                            {item.count}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className={`hidden border-t border-white/10 ${collapsed ? "p-3" : "p-4"} lg:block`}>
        <div className={`flex items-center gap-3 rounded-md bg-white/8 ${collapsed ? "justify-center p-2" : "p-3"}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#0B1F3A]">
            {currentUser.initials}
          </div>
          {collapsed ? null : (
            <>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{currentUser.name}</div>
                <div className="text-xs text-[#EAF2FF]">
                  {currentUser.role} · {currentUser.permissionLevel}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-[#EAF2FF]" />
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
