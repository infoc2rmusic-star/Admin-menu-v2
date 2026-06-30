"use client";

import { Trash2 } from "lucide-react";
import { deleteArtistContractAction } from "@/app/actions/data";

export function DeleteArtistContract({ artistId, contractId }: { artistId: string; contractId: string }) {
  return <form action={deleteArtistContractAction} onSubmit={(event) => { if (!window.confirm("Permanently remove this contract and its private file?")) event.preventDefault(); }}><input type="hidden" name="artistId" value={artistId} /><input type="hidden" name="contractId" value={contractId} /><button className="icon-button calendar-delete" type="submit" title="Remove contract" aria-label="Remove contract"><Trash2 size={15} /></button></form>;
}

