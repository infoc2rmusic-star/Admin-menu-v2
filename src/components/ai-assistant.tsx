"use client";

import { useMemo, useState } from "react";
import { Sparkles, ShieldAlert, WandSparkles } from "lucide-react";
import { saveAiAssistantLogAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import type { AiAssistantLog } from "@/lib/types";

const modeOptions = [
  { value: "content", label: "Content" },
  { value: "debug", label: "Debug" },
  { value: "workflow", label: "Workflow" },
  { value: "forms", label: "Forms" },
  { value: "metadata", label: "Metadata" },
  { value: "copy", label: "Copy" },
] as const;

type AssistantMode = AiAssistantLog["mode"];

function makeDraft(mode: AssistantMode, prompt: string) {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return "Describe the request first, then generate a short, specific recommendation.";
  }

  switch (mode) {
    case "debug":
      return [
        "Likely issue:",
        trimmed.split(/[.!?]/)[0],
        "Suggested fix:",
        "Move the expensive work server-side, simplify the render path, and verify the affected query or component in isolation.",
      ].join(" ");
    case "content":
      return `Write a premium, launch-ready version of: ${trimmed}. Keep the tone concise, editorial, and release focused.`;
    case "workflow":
      return `Turn this into a clear checklist with owners, deadlines, and a confirmation gate before the final step: ${trimmed}.`;
    case "forms":
      return `Help complete the form by listing the missing fields, suggested values, and any validation risks for: ${trimmed}.`;
    case "metadata":
      return `Flag missing metadata, blocked fields, and required follow-ups for: ${trimmed}. Prioritize release safety and downstream rights checks.`;
    case "copy":
      return `Improve the page copy for clarity, confidence, and premium tone: ${trimmed}.`;
    default:
      return trimmed;
  }
}

const templates: Array<{ mode: AssistantMode; title: string; prompt: string; confirmation?: boolean }> = [
  {
    mode: "debug",
    title: "Debug app error",
    prompt: "The release table feels slow on mobile after adding more rows. Explain the likely code problem and suggest a fix.",
    confirmation: false,
  },
  {
    mode: "content",
    title: "Write artist bio",
    prompt: "Create a polished artist bio for Nova Lane that sounds premium and concise.",
  },
  {
    mode: "workflow",
    title: "Build task list",
    prompt: "Create a release handoff checklist for rights, distribution, and manager approvals.",
  },
  {
    mode: "metadata",
    title: "Missing metadata",
    prompt: "Identify the missing UPC, ISRC, split sheet, and asset fields for a release submission.",
  },
];

export function AiAssistantPanel({ initialMode = "workflow", initialPrompt = "" }: { initialMode?: AssistantMode; initialPrompt?: string }) {
  const [mode, setMode] = useState<AssistantMode>(initialMode);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [responseSummary, setResponseSummary] = useState("");
  const [requiresConfirmation, setRequiresConfirmation] = useState(true);
  const [status, setStatus] = useState<AiAssistantLog["status"]>("draft");

  const draft = useMemo(() => makeDraft(mode, prompt), [mode, prompt]);

  function applyTemplate(template: (typeof templates)[number]) {
    setMode(template.mode);
    setPrompt(template.prompt);
    setResponseSummary(makeDraft(template.mode, template.prompt));
    setRequiresConfirmation(template.confirmation ?? ["workflow", "forms", "metadata"].includes(template.mode));
    setStatus(template.mode === "debug" || template.mode === "copy" ? "suggested" : "draft");
  }

  function generateDraft() {
    setResponseSummary(draft);
    if (["workflow", "forms", "metadata"].includes(mode)) {
      setRequiresConfirmation(true);
    }
    if (!["applied", "confirmed"].includes(status)) {
      setStatus("suggested");
    }
  }

  return (
    <section className="assistant-shell">
      <div className="assistant-panel">
        <div className="assistant-card">
          <div className="section-heading compact">
            <div>
              <p className="eyebrow">AI assistant</p>
              <h2>Draft content, debug notes, and workflow steps</h2>
            </div>
            <Sparkles size={18} />
          </div>
          <p className="assistant-copy">
            The assistant never changes important data automatically. Use it to draft work, confirm the output, and save a log when the recommendation is ready.
          </p>
          <div className="assistant-template-grid">
            {templates.map((template) => (
              <button className="assistant-template" key={template.title} onClick={() => applyTemplate(template)} type="button">
                <WandSparkles size={16} />
                <span>{template.title}</span>
              </button>
            ))}
          </div>
          <form action={saveAiAssistantLogAction} className="stack-form assistant-form">
            <div className="form-grid">
              <label className="full">
                Mode
                <small>Choose the kind of assistance you need.</small>
                <select name="mode" value={mode} onChange={(event) => setMode(event.target.value as AssistantMode)}>
                  {modeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                Prompt
                <small>Describe the app error, task, or copy block.</small>
                <textarea name="prompt" rows={5} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Tell the assistant what you need..." required />
              </label>
              <label className="full">
                Draft response
                <small>This is the editable recommendation that will be logged.</small>
                <textarea name="responseSummary" rows={6} value={responseSummary} onChange={(event) => setResponseSummary(event.target.value)} placeholder="Generate a draft or write the response here..." required />
              </label>
              <label>
                Log status
                <small>Suggested is the default safe state.</small>
                <select name="status" value={status} onChange={(event) => setStatus(event.target.value as AiAssistantLog["status"])}>
                  <option value="draft">Draft</option>
                  <option value="suggested">Suggested</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="applied">Applied</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <label>
                Confirmation required
                <small>Keep this on for any important data change.</small>
                <div className="toggle-row">
                  <input checked={requiresConfirmation} name="requiresConfirmation" onChange={(event) => setRequiresConfirmation(event.target.checked)} type="checkbox" />
                  <span>{requiresConfirmation ? "Yes, confirm before applying" : "No, suggestion only"}</span>
                </div>
              </label>
            </div>
            <div className="assistant-actions">
              <button className="button" onClick={generateDraft} type="button">
                Generate draft
              </button>
              <div className="assistant-warning">
                <ShieldAlert size={15} />
                <span>Human confirmation is required before anything sensitive can be applied.</span>
              </div>
              <FormSubmit>Save assistant log</FormSubmit>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
