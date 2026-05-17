/** Max checklist items to assess per analysis (unset = full checklist). */
export function resolveCheckTargetCount(
  fullItemCount: number,
  limit?: number,
): number {
  if (!limit) {
    return fullItemCount;
  }

  return Math.min(fullItemCount, limit);
}

export function getChecklistItemsInScope<T extends { id: string }>(
  items: T[],
  limit?: number,
): T[] {
  if (!limit) {
    return items;
  }

  return items.slice(0, limit);
}

export function countCheckResultsInScope(
  results: { checklistItemId: string }[],
  scopedItemIds: Set<string>,
): number {
  return results.filter((result) => scopedItemIds.has(result.checklistItemId))
    .length;
}
