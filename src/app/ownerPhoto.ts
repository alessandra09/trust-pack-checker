import { pickOwnerPhoto, type OwnerPhotoMeta } from '../core/owner/photo.ts'

// Found at build time: if the portrait files or their metadata are removed, the photo block is not rendered.
const metas = import.meta.glob<OwnerPhotoMeta>('../assets/owner/owner.json', {
  eager: true,
  import: 'default',
})
const squares = import.meta.glob<string>('../assets/owner/owner-square-*.webp', {
  eager: true,
  import: 'default',
})
const bySize = Object.fromEntries(
  Object.entries(squares).map(([path, url]) => [Number(/-(\d+)\.webp$/.exec(path)?.[1]), url]),
)

export const OWNER_PHOTO = pickOwnerPhoto(Object.values(metas)[0], bySize)
