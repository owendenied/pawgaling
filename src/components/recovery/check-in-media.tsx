import { deleteCheckInMedia } from "@/app/(app)/recovery/check-in/[id]/actions";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import type { MediaKind } from "@/lib/types/media";

/** What each kind of file is called in the delete buttons. */
export const MEDIA_NAMES: Record<MediaKind, string> = {
  video: "video",
  photo: "photo",
  voice_note: "voice note",
};

/**
 * What the owner sent with a check-in, each file with a way to delete it.
 * The privacy page promises owners can delete any photo or video they
 * shared; the comparison already ran, so the result stays.
 */
export function CheckInMedia({
  checkInId,
  name,
  media,
  deletable,
}: {
  checkInId: string;
  /** The pet's name, for the photo's alt text. */
  name: string;
  /** Links to the check-in's files: signed for an owner, sample clips in the demo. */
  media: Partial<Record<MediaKind, string>>;
  /** The owner may delete the files (never the demo's sample clips). */
  deletable: boolean;
}) {
  const files = (Object.keys(MEDIA_NAMES) as MediaKind[]).filter(
    (kind) => media[kind],
  );
  if (files.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="type-section text-ink">What you sent</h2>
      {files.map((kind) => {
        const url = media[kind]!;
        const label = MEDIA_NAMES[kind];
        return (
          <div key={kind} className="flex flex-col items-start gap-3">
            {kind === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link
              <img
                src={url}
                alt={`Your check-in photo of ${name}`}
                className="max-h-72 rounded-card object-contain"
              />
            ) : kind === "video" ? (
              <video
                src={url}
                controls
                playsInline
                preload="metadata"
                aria-label={`Your check-in video of ${name}`}
                className="max-h-80 w-full max-w-xl rounded-card bg-ink"
              />
            ) : (
              <audio src={url} controls preload="metadata" />
            )}
            {deletable && (
              <ConfirmDeleteButton
                label={`Delete ${label}`}
                title={`Delete this ${label}?`}
                description={`The ${label} is removed from Pawgaling for good. This check-in's result stays. This can't be undone.`}
                confirmLabel={`Delete ${label}`}
                action={deleteCheckInMedia.bind(null, checkInId, kind)}
              />
            )}
          </div>
        );
      })}
    </section>
  );
}
