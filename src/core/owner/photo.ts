// Owner's rule (2026-12-01): the portrait is shown only when its source exists and is at least
// 400 px on its short side, so the photo block never shows a blurry or missing image.
export const OWNER_MIN_SOURCE_PX = 400

export type OwnerPhotoMeta = { sourceWidth: number; sourceHeight: number }
/** File URLs by pixel size: 96 (48 px avatar at 2x), 192 (96 px phone photo at 2x), 240 (120 px desktop at 2x). */
export type OwnerPhoto = { avatar: string; small: string; large: string }

/** The photo set to render, or null when the source is missing, too small or a file is absent. */
export function pickOwnerPhoto(
  meta: OwnerPhotoMeta | undefined,
  files: Record<number, string | undefined>,
): OwnerPhoto | null {
  if (!meta || Math.min(meta.sourceWidth, meta.sourceHeight) < OWNER_MIN_SOURCE_PX) return null
  const [avatar, small, large] = [files[96], files[192], files[240]]
  if (!avatar || !small || !large) return null
  return { avatar, small, large }
}
