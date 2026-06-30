"use client";

import { useMemo, useState } from "react";
import { createRoyaltyEstimateAction } from "@/app/actions/data";
import { FormSubmit } from "@/components/form-submit";
import type { Release } from "@/lib/types";

const presets: Record<string, number> = { Spotify: 0.004, "Apple Music": 0.0075, YouTube: 0.0015, Tidal: 0.009, Other: 0.0035 };

export function RoyaltyCalculator({ releases }: { releases: Release[] }) {
  const [platform, setPlatform] = useState("Spotify");
  const [streams, setStreams] = useState(100000);
  const [rate, setRate] = useState(presets.Spotify);
  const estimate = useMemo(() => Math.max(0, streams) * Math.max(0, rate), [streams, rate]);
  function choosePlatform(value: string) { setPlatform(value); setRate(presets[value] || presets.Other); }
  return (
    <form className="royalty-tool" action={createRoyaltyEstimateAction}>
      <div className="royalty-result"><span>Estimated gross</span><strong>{estimate.toLocaleString("en-US", { style: "currency", currency: "USD" })}</strong><small>Planning estimate before splits, fees, recoupment, and taxes.</small></div>
      <div className="form-grid">
        <label>Release<small>Attach this estimate to an accessible release.</small><select name="releaseId" required><option value="">Select release</option>{releases.map((release) => <option key={release.id} value={release.id}>{release.artists?.name} — {release.title}</option>)}</select></label>
        <label>Platform<small>Preset rates are editable planning assumptions.</small><select name="platform" value={platform} onChange={(event) => choosePlatform(event.target.value)}>{Object.keys(presets).map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Streams / views<small>Enter the reporting or forecast volume.</small><input name="streams" type="number" min="0" step="1" value={streams} onChange={(event) => setStreams(Number(event.target.value))} required /></label>
        <label>Rate per stream<small>Actual rates vary by territory, plan, and period.</small><input name="rate" type="number" min="0" step="0.0001" value={rate} onChange={(event) => setRate(Number(event.target.value))} required /></label>
        <label>Period start<small>Optional reporting window.</small><input name="periodStart" type="date" /></label>
        <label>Period end<small>Optional reporting window.</small><input name="periodEnd" type="date" /></label>
      </div>
      <FormSubmit>Save estimate</FormSubmit>
    </form>
  );
}

