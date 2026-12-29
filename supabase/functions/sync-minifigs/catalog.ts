import type { CsvRow } from "../_shared/rebrickableCsv.ts";

export function buildMinifigCatalog(
  minifigRows: CsvRow[],
  inventoryRows: CsvRow[],
  inventoryMinifigRows: CsvRow[],
) {
  const minifigs = minifigRows.map((m) => ({
    id: m.fig_num,
    name: m.name,
    image_url: m.img_url || null,
  }));
  const minifigIds = new Set(minifigs.map((m) => m.id));

  const latestInventories = new Map<string, { id: string; version: number }>();
  for (const { id, version, set_num } of inventoryRows) {
    const latest = latestInventories.get(set_num);
    if (!latest || Number(version) > latest.version) {
      latestInventories.set(set_num, { id, version: Number(version) });
    }
  }
  const setIdByInventory = new Map([...latestInventories].map(([setId, { id }]) => [id, setId]));

  const links = new Map<string, { set_id: string; minifig_id: string; quantity: number }>();
  for (const { inventory_id, fig_num, quantity } of inventoryMinifigRows) {
    const setId = setIdByInventory.get(inventory_id);
    const count = Number(quantity);
    if (!setId || !minifigIds.has(fig_num) || !(count > 0)) continue;

    const key = `${setId}|${fig_num}`;
    const existing = links.get(key);
    if (existing) existing.quantity += count;
    else links.set(key, { set_id: setId, minifig_id: fig_num, quantity: count });
  }

  return { minifigs, setMinifigs: [...links.values()] };
}
