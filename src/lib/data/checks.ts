import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { PET_MEDIA_BUCKET } from "@/lib/media/storage";
import { createMockData, demoMediaUrl } from "@/lib/mock";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { symptomCheckSchema, type SymptomCheck } from "@/lib/types/check";
import type { Media, MediaKind } from "@/lib/types/media";

type CheckRow = Tables<"symptom_checks"> & {
  check_media: Tables<"check_media">[];
};

const CHECK_COLUMNS = "*, check_media(*)";

/**
 * @param row - A row from `symptom_checks` with its `check_media`.
 * @returns The check in the shared shape, its result validated.
 * @throws ZodError when the row doesn't match.
 */
export function checkFromRow(row: CheckRow): SymptomCheck {
  return symptomCheckSchema.parse({
    id: row.id,
    petId: row.pet_id,
    createdAt: row.created_at,
    status: row.status,
    description: row.description,
    bodyRegion: row.body_region,
    personBitten: row.person_bitten,
    answers: row.answers,
    media: row.check_media.map((media) => ({
      id: media.id,
      kind: media.kind,
      path: media.path,
      durationSeconds: media.duration_seconds,
    })),
    result: row.result,
  });
}

/**
 * One check, if the viewer may see it: a sample check in the demo, the
 * owner's own otherwise.
 *
 * @param id - The check's id.
 * @returns The check, or null when there's no such check for this viewer.
 * @throws Error when the database can't be read.
 */
export async function getCheck(id: string): Promise<SymptomCheck | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return createMockData().checks.find((check) => check.id === id) ?? null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .select(CHECK_COLUMNS)
    .eq("owner_id", viewer.userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load the check: ${error.message}`);
  return data ? checkFromRow(data) : null;
}

/**
 * A pet's checks, newest first.
 *
 * @param petId - The pet, from `getPets`.
 * @returns Every check for that pet, including unfinished ones.
 * @throws Error when the database can't be read.
 */
export async function getChecks(petId: string): Promise<SymptomCheck[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return createMockData()
      .checks.filter((check) => check.petId === petId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .select(CHECK_COLUMNS)
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load checks: ${error.message}`);
  return data.map(checkFromRow);
}

/** How long a link to a check's clip, photo or voice note works. */
const MEDIA_URL_SECONDS = 15 * 60;

/**
 * Short-lived links to a check's or check-in's files, for showing and
 * playing them on its page. The bucket is private, so every link is
 * signed as the owner. The demo gets the sample clips it ships in
 * `public/demo` instead.
 *
 * @param check - A check from `getCheck`, or a check-in.
 * @returns A link per kind of file; in the demo, only files it ships a
 *   clip for; never a link for a file whose link couldn't be made.
 */
export async function getCheckMediaUrls(check: {
  media: readonly Pick<SymptomCheck["media"][number], "kind" | "path">[];
}): Promise<Partial<Record<MediaKind, string>>> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return Object.fromEntries(
      check.media.flatMap(({ kind, path }) => {
        const url = demoMediaUrl(path);
        return url ? [[kind, url]] : [];
      }),
    );
  }
  if (check.media.length === 0) return {};

  const supabase = await createClient();
  const links = await Promise.all(
    check.media.map(async ({ kind, path }) => {
      const { data } = await supabase.storage
        .from(PET_MEDIA_BUCKET)
        .createSignedUrl(path, MEDIA_URL_SECONDS);
      return [kind, data?.signedUrl] as const;
    }),
  );
  return Object.fromEntries(links.filter(([, url]) => url));
}

/**
 * A short-lived link to the pet's newest photo from its checks and
 * check-ins, for the frame on the wall of Home's room. Videos and voice
 * notes don't count.
 *
 * @param sources - The pet's checks and check-ins, each with its time
 *   and files.
 * @returns The link, or null in the demo (its sample files are made up),
 *   without a photo, or when the link can't be made.
 */
export async function getNewestPhotoUrl(
  sources: readonly { at: string; media: readonly Media[] }[],
): Promise<string | null> {
  const newest = sources
    .flatMap(({ at, media }) =>
      media
        .filter((item) => item.kind === "photo")
        .map((item) => ({ at, path: item.path })),
    )
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  if (!newest) return null;
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return null;
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from(PET_MEDIA_BUCKET)
    .createSignedUrl(newest.path, MEDIA_URL_SECONDS);
  return data?.signedUrl ?? null;
}
