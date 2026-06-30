import { NextRequest, NextResponse } from "next/server";
import { requireAccess } from "@/lib/access";
import { getHubTasks, getReleases } from "@/lib/data";
import { canAccessHub, getHub } from "@/lib/hubs";

const releaseExportHubs = ["manager", "release-ops", "distribution", "finance", "mrla"];

function escapeCsv(value: unknown) {
  const stringValue = String(value ?? "");
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replaceAll('"', '""')}"`;
  }
  return stringValue;
}

function inferMerchCategory(title: string, notes: string) {
  const text = `${title} ${notes}`.toLowerCase();
  if (/(hoodie|shirt|tee|hat|cap|jacket|clothing|apparel|size|variant|sku)/.test(text)) return "clothing";
  if (/(vinyl|cd|cassette|physical|album|poster|signed)/.test(text)) return "music sales";
  if (/(bundle|pack|drop|storefront|shop|cart|fulfillment|inventory)/.test(text)) return "storefront";
  return "merch";
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const access = await requireAccess();
  const { slug } = await params;
  const hub = getHub(slug);
  if (!hub || !canAccessHub(access.profile.role, hub, access.permissions)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const shouldExportReleases = releaseExportHubs.includes(slug);
  const [tasks, releases] = await Promise.all([
    getHubTasks(slug),
    shouldExportReleases ? getReleases() : Promise.resolve([]),
  ]);
  const rows = slug === "merch"
    ? [
        ["record_type", "hub", "task", "artist", "sales_category", "priority", "status", "due_date", "notes"],
        ...tasks.map((task) => [
          "merch_task",
          hub.label,
          task.title,
          task.artists?.name || "",
          inferMerchCategory(task.title, task.description || ""),
          task.priority,
          task.status,
          task.due_date || "",
          task.description || "",
        ]),
      ]
    : [
        ["record_type", "hub", "title", "artist", "release", "priority", "status", "due_date", "notes"],
        ...tasks.map((task) => [
          "task",
          hub.label,
          task.title,
          task.artists?.name || "",
          task.releases?.title || "",
          task.priority,
          task.status,
          task.due_date || "",
          task.description || "",
        ]),
        ...releases.map((release) => [
          "release",
          hub.label,
          release.title,
          release.artists?.name || "",
          release.title,
          release.rights_status,
          release.distribution_status,
          release.release_date || "",
          release.notes || "",
        ]),
      ];

  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="c2r-${slug}-export.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
