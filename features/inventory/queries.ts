import "server-only";
import { query } from "@/lib/oracle";
import { type DomainFilter, parseDomainFilter } from "@/lib/filter";
import type { InventoryRow } from "./definitions";
import { inventoryFilter } from "./filter.config";

/* ---------- SQL dasar (= InvtRpt.index00) ---------- */
// Jangan akhiri dengan ";" dan jangan pakai komentar "--" di dalamnya,
// karena string ini nanti dibungkus sebagai subquery.

const BASE_SQL = `
SELECT
  b.item,
  b.description,
  c.WHSE,
  c.bin_loc,
  b.brand,
  c.onhand,
  c.uom,
  b.unitcost unit_cost,
  (b.unitcost * b.onhand) amount
FROM m_item b INNER JOIN m_itemwhse c ON b.item = c.item
UNION
SELECT
  a.item,
  a.description,
  a.WHSE,
  a.bin_loc,
  a.brand,
  a.onhand,
  a.uom,
  a.unitcost unit_cost,
  (a.unitcost * a.onhand) amount
FROM m_item a
`.trim();

/* ---------- Filter ---------- */

export type InventoryFilter = {
  domain?: DomainFilter;
};

function buildWhere(domain?: DomainFilter) {
  return domain?.length
    ? parseDomainFilter(domain, inventoryFilter.types)
    : { clause: "", binds: {} };
}

/* ---------- Query untuk halaman (dengan paginasi, gaya Oracle 11g) ---------- */

export async function getInventoryPage({
  domain,
  page = 1,
  pageSize = 50,
}: {
  domain?: DomainFilter;
  page?: number;
  pageSize?: number;
} = {}) {
  const { clause, binds } = buildWhere(domain);
  const maxRow = page * pageSize;
  const minRow = (page - 1) * pageSize;
  console.log({ clause, binds });
  const q = `
  SELECT * FROM (
    SELECT t.*, ROWNUM rn FROM (
      SELECT * FROM (${BASE_SQL}) ${clause} ORDER BY item, whse
    ) t
    WHERE ROWNUM <= :maxRow
  )
  WHERE rn > :minRow`;
  // console.log(q, { ...binds, maxRow, minRow });
  const rows = await query<InventoryRow>(q, { ...binds, maxRow, minRow });

  const [{ total }] = await query<{ total: number }>(
    `SELECT COUNT(*) AS total FROM (${BASE_SQL}) ${clause}`,
    binds,
  );

  return { rows, total, page, pageSize };
}

/* ---------- Query untuk export (semua baris, tanpa paginasi) ---------- */
export async function getInventoryRows(domain?: DomainFilter) {
  const { clause, binds } = buildWhere(domain ?? []);
  const rows = await query<InventoryRow>(
    `SELECT * FROM (${BASE_SQL}) ${clause} ORDER BY item, whse, bin_loc, brand`,
    binds,
    { fetchArraySize: 1000 },
  );
  return { rows, domain };
}
