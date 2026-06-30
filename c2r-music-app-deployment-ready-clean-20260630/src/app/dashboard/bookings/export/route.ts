import { NextRequest, NextResponse } from "next/server";
import { getBookings } from "@/lib/data";
import { statusLabel, type Booking } from "@/lib/types";

function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function matchesBooking(booking: Booking, query: { q?: string | null; type?: string | null; status?: string | null }) {
  const haystack = [
    booking.title,
    booking.artists?.name,
    booking.location,
    booking.deliverables,
    booking.creative_brief,
    booking.equipment,
  ].join(" ").toLowerCase();
  const q = (query.q || "").trim().toLowerCase();
  return (!q || haystack.includes(q))
    && (!query.type || query.type === "all" || booking.booking_type === query.type)
    && (!query.status || query.status === "all" || booking.status === query.status);
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const bookings = (await getBookings()).filter((booking) => matchesBooking(booking, {
    q: searchParams.get("q"),
    type: searchParams.get("type"),
    status: searchParams.get("status"),
  }));

  const rows = [
    ["Artist", "Title", "Type", "Status", "Preferred date", "Starts", "Ends", "Location", "Budget", "Assignee", "Deliverables"],
    ...bookings.map((booking) => [
      booking.artists?.name || "",
      booking.title,
      statusLabel(booking.booking_type),
      statusLabel(booking.status),
      booking.preferred_date || "",
      booking.starts_at || "",
      booking.ends_at || "",
      booking.location || "",
      booking.budget ?? "",
      booking.assignee?.full_name || "",
      booking.deliverables || "",
    ]),
  ];

  return new NextResponse(rows.map((row) => row.map(escapeCsv).join(",")).join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=c2r-bookings.csv",
    },
  });
}
