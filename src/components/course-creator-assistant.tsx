"use client";

import { useMemo, useState } from "react";
import { Copy, Sparkles } from "lucide-react";
import { roleLabels, type AppRole } from "@/lib/types";

type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

interface RolePreset {
  division: string;
  focusSuggestions: string[];
  learningObjectives: string[];
  weeklyThemes: string[];
  collaboration: string[];
  automationIdeas: string[];
  quizTopics: string[];
  finalProject: string;
}

const courseRoles: AppRole[] = [
  "owner",
  "admin",
  "hr",
  "manager",
  "ar",
  "release_ops",
  "rights_admin",
  "distribution",
  "marketing",
  "creative",
  "production",
  "finance",
  "catalog",
  "culture",
  "network",
  "sports",
  "gaming",
  "comedy",
  "sub_label_manager",
];

const genericPreset: RolePreset = {
  division: "C2R Music LLC",
  focusSuggestions: [
    "Operational excellence",
    "Cross-team communication",
    "Workflow quality control",
  ],
  learningObjectives: [
    "Operate the hub accurately and independently.",
    "Document repeatable workflows for the wider team.",
    "Improve speed, visibility, and accountability inside C2R systems.",
  ],
  weeklyThemes: [
    "Foundations and platform setup",
    "Execution rhythm and reporting",
    "Cross-team coordination and QA",
    "Optimization, SOPs, and automation",
  ],
  collaboration: [
    "Weekly team check-in",
    "Friday KPI recap",
    "Daily updates inside the assigned hub",
  ],
  automationIdeas: [
    "Generate SOP first drafts",
    "Summarize blockers and daily handoffs",
    "Turn recurring work into reusable checklists",
  ],
  quizTopics: [
    "Hub workflow order",
    "Role responsibilities",
    "Escalation standards",
    "Quality-control checkpoints",
  ],
  finalProject:
    "Build one documented workflow that improves turnaround time and visibility for the department.",
};

const rolePresets: Partial<Record<AppRole, RolePreset>> = {
  owner: {
    division: "C2R Music Executive Office",
    focusSuggestions: ["Growth strategy", "Partnership development", "Revenue systems"],
    learningObjectives: [
      "Build executive visibility across label, media, and network divisions.",
      "Turn priorities into measurable operating plans.",
      "Improve revenue paths, delegation, and decision speed.",
    ],
    weeklyThemes: [
      "Executive dashboards and company health",
      "Partnerships, revenue, and investment planning",
      "Hiring, delegation, and leadership rhythm",
      "Scaling systems across the C2R ecosystem",
    ],
    collaboration: ["Executive review", "Leadership standup", "Department head scorecard"],
    automationIdeas: [
      "Summarize KPIs across divisions",
      "Draft partner outreach and follow-up notes",
      "Spot operational gaps from hub activity",
    ],
    quizTopics: ["Growth planning", "Delegation", "Revenue priorities", "Leadership cadence"],
    finalProject:
      "Create a 90-day executive growth plan tied to revenue, staffing, and operating-system upgrades.",
  },
  admin: {
    division: "C2R Admin Hub",
    focusSuggestions: ["SOP design", "Access control", "Operational documentation"],
    learningObjectives: [
      "Maintain stable systems and role visibility across the company.",
      "Support account approvals, documentation, and process clean-up.",
      "Improve reliability for every hub using clear admin standards.",
    ],
    weeklyThemes: [
      "Access and account workflows",
      "Documentation and SOP control",
      "Cross-team support requests",
      "Workflow improvements and system polish",
    ],
    collaboration: ["Admin queue review", "Support handoff recap", "Weekly documentation audit"],
    automationIdeas: [
      "Generate policy drafts and SOP outlines",
      "Convert support notes into admin tasks",
      "Create onboarding packs by role",
    ],
    quizTopics: ["Approvals", "Documentation", "Escalation paths", "System hygiene"],
    finalProject:
      "Ship a complete admin playbook that improves approvals, support response, and SOP consistency.",
  },
  hr: {
    division: "C2R HR Hub",
    focusSuggestions: ["Onboarding", "Role readiness", "Training operations"],
    learningObjectives: [
      "Approve and organize accounts with clean role assignment.",
      "Deliver consistent onboarding for artists and staff.",
      "Track training, availability, and team readiness across hubs.",
    ],
    weeklyThemes: [
      "Hiring and account setup",
      "Onboarding workflows and training",
      "Availability and workload visibility",
      "Retention, review cycles, and process improvements",
    ],
    collaboration: ["Onboarding review", "Manager check-in", "Monthly training recap"],
    automationIdeas: [
      "Create onboarding checklists by role",
      "Draft learning plans and review forms",
      "Summarize training completion and gaps",
    ],
    quizTopics: ["Approvals", "Onboarding", "Training records", "Role assignment"],
    finalProject:
      "Build a full hiring-to-approval onboarding sequence that reduces setup delays for new team members.",
  },
  manager: {
    division: "C2R Manager Hub",
    focusSuggestions: ["Artist development", "Release planning", "Calendar control"],
    learningObjectives: [
      "Run artist calendars, release prep, and task routing with speed.",
      "Improve communication between artist teams, MRLA, distro, and creative.",
      "Keep artist-specific information clean, current, and actionable.",
    ],
    weeklyThemes: [
      "Artist planning and availability",
      "Release submission and assets",
      "Cross-team follow-up and issue tracking",
      "Catalog upkeep and campaign readiness",
    ],
    collaboration: ["Artist weekly sync", "Release review", "Cross-hub handoff report"],
    automationIdeas: [
      "Generate weekly artist agendas",
      "Summarize missing assets and blockers",
      "Draft manager handoff notes for MRLA and distro",
    ],
    quizTopics: ["Artist scheduling", "Release intake", "Escalation timing", "Task ownership"],
    finalProject:
      "Launch a role-based manager workflow for one artist that improves release turnaround and team response time.",
  },
  ar: {
    division: "C2R A&R Hub",
    focusSuggestions: ["Talent scouting", "Artist evaluation", "Roster planning"],
    learningObjectives: [
      "Score prospects consistently and document talent research.",
      "Move approved artists into structured onboarding with HR.",
      "Connect market insight to roster decisions and release timing.",
    ],
    weeklyThemes: [
      "Discovery funnel and scouting sources",
      "Evaluation criteria and artist scoring",
      "Release-fit and market analysis",
      "Roster recommendations and HR handoff",
    ],
    collaboration: ["Talent review", "Roster committee sync", "HR submission check-in"],
    automationIdeas: [
      "Summarize artist research",
      "Draft talent scorecards",
      "Turn demos into structured evaluation notes",
    ],
    quizTopics: ["Scouting", "Evaluation", "Market research", "Roster decisions"],
    finalProject:
      "Produce a full A&R case file for a new artist with market analysis, recommendation, and onboarding handoff.",
  },
  rights_admin: {
    division: "C2R MRLA Hub",
    focusSuggestions: ["Publishing setup", "Registrations", "Metadata accuracy"],
    learningObjectives: [
      "Review releases for splits, ownership, and licensing readiness.",
      "Complete PRO, MLC, SoundExchange, and publishing registration steps.",
      "Prevent royalty leakage through accurate metadata control.",
    ],
    weeklyThemes: [
      "Rights intake and metadata review",
      "Publishing, PRO, and MLC workflows",
      "Licensing and contract cross-checks",
      "Royalty collection readiness and audit controls",
    ],
    collaboration: ["Rights queue review", "Manager handoff sync", "Distro readiness checkpoint"],
    automationIdeas: [
      "Summarize missing rights data",
      "Create registration checklists",
      "Draft clearance status updates for managers",
    ],
    quizTopics: ["Metadata", "Publishing", "Rights clearance", "Royalty collection"],
    finalProject:
      "Clear and register one complete release package with zero missing rights fields and a documented audit trail.",
  },
  distribution: {
    division: "C2R Distribution",
    focusSuggestions: ["DSP delivery", "Metadata QA", "Release reporting"],
    learningObjectives: [
      "Move approved releases through distribution without metadata errors.",
      "Track delivery status and launch readiness across the roster.",
      "Keep reporting clear for managers, finance, and executives.",
    ],
    weeklyThemes: [
      "Catalog intake and DSP requirements",
      "Metadata QA and packaging",
      "Delivery status tracking and launch checks",
      "Post-delivery reporting and issue resolution",
    ],
    collaboration: ["Release ops sync", "MRLA readiness review", "Launch recap"],
    automationIdeas: [
      "Draft distro status summaries",
      "Flag incomplete release fields",
      "Generate release delivery checklists",
    ],
    quizTopics: ["DSP standards", "Metadata QA", "Delivery stages", "Reporting"],
    finalProject:
      "Ship a release-delivery dashboard that improves distro visibility and reduces avoidable return issues.",
  },
  marketing: {
    division: "C2R Marketing Hub",
    focusSuggestions: ["Campaign planning", "Audience growth", "Analytics"],
    learningObjectives: [
      "Build structured campaigns around releases and content.",
      "Use analytics to improve audience growth and conversion.",
      "Coordinate creative, managers, and media teams around launch deadlines.",
    ],
    weeklyThemes: [
      "Campaign planning and offer design",
      "Content calendar and paid media",
      "Audience growth and measurement",
      "Optimization, recap, and next campaign planning",
    ],
    collaboration: ["Campaign kickoff", "Creative review", "Weekly analytics recap"],
    automationIdeas: [
      "Draft caption banks and rollout calendars",
      "Summarize campaign performance",
      "Generate audience-growth experiments",
    ],
    quizTopics: ["Campaign planning", "KPIs", "Content strategy", "Audience growth"],
    finalProject:
      "Design and report on a revenue-focused campaign playbook for an active artist release.",
  },
  creative: {
    division: "C2R Creative Hub",
    focusSuggestions: ["Creative briefs", "Revision control", "Asset delivery"],
    learningObjectives: [
      "Translate briefs into on-brand visual deliverables.",
      "Manage revisions, approvals, and final exports cleanly.",
      "Support release, marketing, and media teams with reliable asset packaging.",
    ],
    weeklyThemes: [
      "Creative briefs and intake",
      "Production schedules and review cycles",
      "Asset quality control and delivery",
      "Creative system improvements and documentation",
    ],
    collaboration: ["Brief review", "Approval sync", "Delivery handoff"],
    automationIdeas: [
      "Generate shot lists and deliverable checklists",
      "Summarize feedback into revision tasks",
      "Draft creative SOPs by asset type",
    ],
    quizTopics: ["Briefing", "Approvals", "File delivery", "Quality control"],
    finalProject:
      "Create a reusable creative-delivery framework that speeds up approvals and reduces missing assets.",
  },
  production: {
    division: "C2R Production Hub",
    focusSuggestions: ["Operator scheduling", "Shoot execution", "Content delivery"],
    learningObjectives: [
      "Coordinate photographers, videographers, and designers with clean schedules.",
      "Improve shot planning, call times, and post-production handoffs.",
      "Keep production files and delivery standards organized across projects.",
    ],
    weeklyThemes: [
      "Crew planning and calendar control",
      "Shoot prep and field execution",
      "Post-production workflows and file management",
      "Operator utilization and process improvements",
    ],
    collaboration: ["Crew call", "Producer sync", "Delivery review"],
    automationIdeas: [
      "Create production call sheets",
      "Summarize edit notes",
      "Draft operator schedules and wrap reports",
    ],
    quizTopics: ["Scheduling", "Production prep", "File handling", "Delivery"],
    finalProject:
      "Build a production-ops workflow that improves operator scheduling and content delivery time.",
  },
  finance: {
    division: "C2R Finance Hub",
    focusSuggestions: ["Business taxes", "Deductibles", "Revenue tracking"],
    learningObjectives: [
      "Track income, expenses, and deductible categories accurately.",
      "Improve tax readiness with cleaner records and repeatable workflows.",
      "Give leadership clear visibility into revenue and spending.",
    ],
    weeklyThemes: [
      "Revenue categories and expense intake",
      "Deductibles and tax-ready bookkeeping",
      "Royalty and payout review",
      "Reporting, forecasting, and audit readiness",
    ],
    collaboration: ["Finance review", "Owner KPI sync", "Tax-prep checkpoint"],
    automationIdeas: [
      "Classify expenses into deductible groups",
      "Summarize monthly cash movement",
      "Generate tax-prep checklists and review notes",
    ],
    quizTopics: ["Bookkeeping", "Taxes", "Deductibles", "Reporting"],
    finalProject:
      "Create a tax-ready month-end finance pack that improves deductible tracking and business reporting.",
  },
  sports: {
    division: "C2R Sports Network",
    focusSuggestions: ["Team calendars", "Broadcast operations", "Stats packaging"],
    learningObjectives: [
      "Manage team schedules and game-day production flow.",
      "Package statistics, highlights, and sponsor deliverables accurately.",
      "Support a mini-ESPN style workflow with clean coverage planning.",
    ],
    weeklyThemes: [
      "Team calendar structure and coverage planning",
      "Broadcast prep and talent coordination",
      "Stats, highlights, and sponsor deliverables",
      "Postgame recap and workflow optimization",
    ],
    collaboration: ["Game-week planning", "Broadcast check", "Stats desk handoff"],
    automationIdeas: [
      "Generate game-day run sheets",
      "Summarize team stats and storylines",
      "Draft sponsor recap packages",
    ],
    quizTopics: ["Scheduling", "Broadcast flow", "Stats accuracy", "Sponsor delivery"],
    finalProject:
      "Build a full team operations system for one sports property, including calendar, stats, and broadcast readiness.",
  },
  comedy: {
    division: "C2R Comedy Network",
    focusSuggestions: ["Talent booking", "Event operations", "Ticket growth"],
    learningObjectives: [
      "Coordinate comedy talent, venues, and content planning.",
      "Improve event execution and audience conversion.",
      "Track ticketing, sponsors, and post-event follow-up.",
    ],
    weeklyThemes: [
      "Talent and venue booking",
      "Event planning and content capture",
      "Audience growth and ticket conversion",
      "Sponsor recap and process optimization",
    ],
    collaboration: ["Booking review", "Event rundown", "Revenue recap"],
    automationIdeas: [
      "Draft talent briefs",
      "Create event checklists",
      "Summarize ticket and sponsor performance",
    ],
    quizTopics: ["Booking", "Events", "Ticket sales", "Sponsor follow-up"],
    finalProject:
      "Design an end-to-end comedy event operating plan that improves booking clarity and revenue reporting.",
  },
};

function monthLabel(value: string) {
  if (!value) return "Next Month";
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function titleCase(text: string) {
  return text
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function buildMasterPrompt({
  role,
  month,
  skillLevel,
  focusArea,
  division,
  preset,
}: {
  role: AppRole;
  month: string;
  skillLevel: SkillLevel;
  focusArea: string;
  division: string;
  preset: RolePreset;
}) {
  const resolvedFocus = focusArea || preset.focusSuggestions[0];
  return `C2R MUSIC MONTHLY COURSE GENERATOR PROMPT

You are the Head of Training & Development for C2R Music LLC.

Create a professional monthly training course for this team member.

Company: C2R Music LLC
Division: ${division}
Role: ${roleLabels[role]}
Month: ${monthLabel(month)}
Skill Level: ${skillLevel}
Focus Area: ${resolvedFocus}

Company Mission:
Develop artists, distribute music, create content, generate revenue, and expand the C2R ecosystem.

Role-Specific Focus:
${preset.learningObjectives.map((item) => `- ${item}`).join("\n")}

Weekly Themes To Emphasize:
${preset.weeklyThemes.map((item, index) => `${index + 1}. ${item}`).join("\n")}

Team Collaboration Expectations:
${preset.collaboration.map((item) => `- ${item}`).join("\n")}

Automation Priorities:
${preset.automationIdeas.map((item) => `- ${item}`).join("\n")}

Build the course with these required sections:
1. Course overview
2. Four-week training plan
3. Monday-Friday daily tasks with estimated completion time
4. Team collaboration and reporting structure
5. SOP development
6. Performance scorecard out of 100
7. Quiz with 20 multiple choice and 5 scenario questions plus answer key
8. Final project with measurable business value
9. AI automation section with ChatGPT prompts, Codex prompts, workflows, and dashboard ideas
10. Manager evaluation form

Output:
- Complete course
- Quiz
- Assignments
- SOP template
- KPI dashboard
- Final project
- Manager review form
- Graduation certificate text

Use headings, checklists, tables, and downloadable resource recommendations. Make the training practical for an independent record label, media company, distribution company, sports network, and entertainment brand.`;
}

function buildAssistantBrief({
  role,
  month,
  skillLevel,
  focusArea,
  division,
  preset,
}: {
  role: AppRole;
  month: string;
  skillLevel: SkillLevel;
  focusArea: string;
  division: string;
  preset: RolePreset;
}) {
  const resolvedFocus = focusArea || preset.focusSuggestions[0];
  return [
    `Course title: ${monthLabel(month)} ${roleLabels[role]} ${titleCase(resolvedFocus)} Sprint`,
    `Division: ${division}`,
    `Skill level: ${skillLevel}`,
    "",
    "Learning objectives:",
    ...preset.learningObjectives.map((item) => `- ${item}`),
    "",
    "Weekly breakdown:",
    ...preset.weeklyThemes.map((item, index) => `Week ${index + 1}: ${item}`),
    "",
    "Quiz coverage:",
    ...preset.quizTopics.map((item) => `- ${item}`),
    "",
    "Automation ideas:",
    ...preset.automationIdeas.map((item) => `- ${item}`),
    "",
    `Final project: ${preset.finalProject}`,
  ].join("\n");
}

export function CourseCreatorAssistant() {
  const [role, setRole] = useState<AppRole>("manager");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("Intermediate");
  const [focusArea, setFocusArea] = useState("");
  const [divisionOverride, setDivisionOverride] = useState("");
  const [copied, setCopied] = useState<"" | "brief" | "prompt">("");

  const preset = rolePresets[role] || genericPreset;
  const division = divisionOverride || preset.division;
  const resolvedFocus = focusArea || preset.focusSuggestions[0];

  const assistantBrief = useMemo(
    () =>
      buildAssistantBrief({
        role,
        month,
        skillLevel,
        focusArea: resolvedFocus,
        division,
        preset,
      }),
    [division, month, preset, resolvedFocus, role, skillLevel],
  );

  const masterPrompt = useMemo(
    () =>
      buildMasterPrompt({
        role,
        month,
        skillLevel,
        focusArea: resolvedFocus,
        division,
        preset,
      }),
    [division, month, preset, resolvedFocus, role, skillLevel],
  );

  async function copyValue(value: string, target: "brief" | "prompt") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(target);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  }

  return (
    <div className="course-creator-grid">
      <section className="section-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Owner / admin tool</p>
            <h2>Course builder inputs</h2>
          </div>
        </div>
        <div className="course-panel">
          <div className="form-grid">
            <label>
              Role
              <small>Choose the position this monthly training is built for.</small>
              <select value={role} onChange={(event) => setRole(event.target.value as AppRole)}>
                {courseRoles.map((value) => (
                  <option key={value} value={value}>
                    {roleLabels[value]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Month
              <small>Training window for this course cycle.</small>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
            </label>
            <label>
              Skill level
              <small>Sets the depth, pace, and difficulty of the course.</small>
              <select value={skillLevel} onChange={(event) => setSkillLevel(event.target.value as SkillLevel)}>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
            <label>
              Division label
              <small>Override the default division name if this course is for a special team.</small>
              <input
                value={divisionOverride}
                onChange={(event) => setDivisionOverride(event.target.value)}
                placeholder={preset.division}
              />
            </label>
            <label className="full">
              Focus area
              <small>Pick the main skill or business outcome this month should improve.</small>
              <input
                value={focusArea}
                onChange={(event) => setFocusArea(event.target.value)}
                placeholder={preset.focusSuggestions[0]}
              />
            </label>
          </div>
          <div className="suggestion-row">
            {preset.focusSuggestions.map((suggestion) => (
              <button
                className="button compact"
                key={suggestion}
                onClick={() => setFocusArea(suggestion)}
                type="button"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="course-creator-side">
        <section className="section-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Special AI assistant</p>
              <h2>C2R Training AI</h2>
            </div>
            <button className="button compact" onClick={() => copyValue(assistantBrief, "brief")} type="button">
              <Copy size={15} />
              {copied === "brief" ? "Copied" : "Copy brief"}
            </button>
          </div>
          <div className="course-panel">
            <div className="assistant-card">
              <span className="row-icon">
                <Sparkles size={17} />
              </span>
              <div>
                <strong>{monthLabel(month)} {roleLabels[role]} training plan</strong>
                <p>{division} · {skillLevel} · {resolvedFocus}</p>
              </div>
            </div>
            <div className="course-columns">
              <div>
                <h3>Objectives</h3>
                <ul className="course-list">
                  {preset.learningObjectives.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div>
                <h3>Weekly flow</h3>
                <ol className="course-list numbered">
                  {preset.weeklyThemes.map((item) => <li key={item}>{item}</li>)}
                </ol>
              </div>
            </div>
            <div className="course-columns">
              <div>
                <h3>Quiz focus</h3>
                <ul className="course-list">
                  {preset.quizTopics.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div>
                <h3>Automation ideas</h3>
                <ul className="course-list">
                  {preset.automationIdeas.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </div>
            <div className="assistant-summary">
              <strong>Final project</strong>
              <p>{preset.finalProject}</p>
            </div>
            <pre className="prompt-preview compact">{assistantBrief}</pre>
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Generator prompt</p>
              <h2>Master course prompt</h2>
            </div>
            <button className="button compact" onClick={() => copyValue(masterPrompt, "prompt")} type="button">
              <Copy size={15} />
              {copied === "prompt" ? "Copied" : "Copy prompt"}
            </button>
          </div>
          <div className="course-panel">
            <pre className="prompt-preview">{masterPrompt}</pre>
          </div>
        </section>
      </div>
    </div>
  );
}
