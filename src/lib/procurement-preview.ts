/** Display-only projection; never persists or changes the inventory. */
export function projectedProcurementStock(currentStock: number, requested: number): number {
  return currentStock + (Number.isSafeInteger(requested) && requested > 0 ? requested : 0);
}