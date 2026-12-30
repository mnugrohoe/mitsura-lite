"use server";
import { getInventoryRows } from "./queries";
import { inventoryFilter } from "./filter.config";
import { resolveFilter, type FilterState } from "@/lib/filter-config";
import { auth } from "@/auth";

// export async function searchInventory(input: FilterState, page = 1) {
export async function searchInventory(input: FilterState) {
  if (!(await auth())) throw new Error("Unauthorized");

  const { state, domain } = resolveFilter(inventoryFilter, input);
  // const data = await getInventoryRows({
  //   domain,
  //   page: Math.max(1, Math.floor(Number(page)) || 1),
  // });
  const data = await getInventoryRows(domain);
  return { ...data, state };
}
export type InventoryResult = Awaited<ReturnType<typeof searchInventory>>;
