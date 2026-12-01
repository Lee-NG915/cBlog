/** Editorial dates use UTC+8 in both server rendering and the editor. */
export function publicationDate(value: string, withTime = false) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const text = new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString();
  return text.slice(0, 10).replaceAll("-", ".") + (withTime ? ` ${text.slice(11, 16)}` : "");
}

/**
 * Returns `updatedAt` only when it is a valid date and not earlier than `publishedAt`.
 * Prevents rendering or indexing nonsensical `dateModified < datePublished` metadata.
 */
export function resolveExplicitEditedDate(
  publishedAt?: string | null,
  updatedAt?: string | null,
): string | undefined {
  if (!updatedAt) return undefined;
  const updatedMs = Date.parse(updatedAt);
  if (!Number.isFinite(updatedMs)) return undefined;

  if (publishedAt) {
    const publishedMs = Date.parse(publishedAt);
    if (Number.isFinite(publishedMs) && updatedMs < publishedMs) {
      return undefined;
    }
  }

  return updatedAt;
}

/**
 * Resolves a valid `dateModified` / `lastModified` timestamp (>= `publishedAt`),
 * falling back to `publishedAt` when `updatedAt` is absent or earlier than `publishedAt`.
 */
export function resolveValidModifiedDate(
  publishedAt?: string | null,
  updatedAt?: string | null,
): string | undefined {
  const explicitEdited = resolveExplicitEditedDate(publishedAt, updatedAt);
  if (explicitEdited) return explicitEdited;

  if (!publishedAt) return undefined;
  return Number.isFinite(Date.parse(publishedAt)) ? publishedAt : undefined;
}
