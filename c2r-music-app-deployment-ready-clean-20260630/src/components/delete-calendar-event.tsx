"use client";

import { Trash2 } from "lucide-react";
import { deleteArtistCalendarEventAction } from "@/app/actions/data";

export function DeleteCalendarEvent({ artistId, eventId, month }: { artistId: string; eventId: string; month: string }) {
  return <form action={deleteArtistCalendarEventAction} onSubmit={(event) => { if (!window.confirm("Remove this calendar event?")) event.preventDefault(); }}><input type="hidden" name="artistId" value={artistId} /><input type="hidden" name="eventId" value={eventId} /><input type="hidden" name="month" value={month} /><button className="icon-button calendar-delete" type="submit" title="Remove event" aria-label="Remove event"><Trash2 size={15} /></button></form>;
}

