/* Domain types + domain -> Oracle SQL. Nothing about URLs here. */

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const VALID_OPS = ["=", "!=", ">", ">=", "<", "<=", "like", "ilike"] as const;
// const SET_VALID_OPS = new Set<string>(VALID_OPS);

export type FilterOperator = (typeof VALID_OPS)[number];
export type FilterCondition = [string, FilterOperator, string | number];
export type LogicalOperator = "|" | "&";
export type DomainItem = LogicalOperator | FilterCondition | DomainFilter;
export type DomainFilter = DomainItem[];

export type FieldType = "text" | "number";
export type FieldMap = Record<string, FieldType>;
export type BindValue = string | number | Date | null;

// below the types
const OPS_BY_TYPE: Record<FieldType, FilterOperator[]> = {
  text: ["=", "!=", "like", "ilike"],
  number: ["=", "!=", ">", ">=", "<", "<="],
};
const MAX_DEPTH = 6;
const MAX_LEAVES = 100;
const MAX_TEXT_LENGTH = 200;

/** AND semua node. n-ary: ["&", a, b, c] */
export function createDomain(nodes: DomainItem[]): DomainFilter {
  if (nodes.length <= 1) return nodes.length ? [nodes[0]] : [];
  return ["&", ...nodes];
}

function isLeaf(x: unknown): x is FilterCondition {
  return (
    Array.isArray(x) &&
    x.length === 3 &&
    typeof x[0] === "string" &&
    x[0] !== "|" &&
    x[0] !== "&" &&
    typeof x[1] === "string"
  );
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
export function parseDomainFilter(
  domain: DomainFilter,
  fields: FieldMap,
): {
  clause: string;
  binds: Record<string, BindValue>;
} {
  const safe = sanitizeDomain(domain, fields); // final guard: whitelist + limits
  const binds: Record<string, BindValue> = {};
  let n = 0;

  const leaf = ([field, op, value]: FilterCondition): string => {
    const key = `b${++n}`;
    if (op === "like" || op === "ilike") {
      binds[key] = `%${escapeLike(String(value))}%`;
      return `UPPER(${field}) LIKE UPPER(:${key}) ESCAPE '\\'`;
    }
    binds[key] = value;
    return `${field} ${op} :${key}`;
  };

  const walk = (node: DomainItem): string => {
    if (isLeaf(node)) return leaf(node);
    if (!Array.isArray(node)) throw new Error("invalid domain item");
    const [head, ...rest] = node;
    const logical = head === "&" || head === "|";
    const parts = (logical ? rest : node).map(walk).filter(Boolean);
    if (parts.length <= 1) return parts[0] ?? "";
    return `(${parts.join(head === "|" ? " OR " : " AND ")})`;
  };

  const sql = walk(safe);
  return { clause: sql ? `WHERE ${sql}` : "", binds };
}

/**
 * Validasi domain mentah (boleh bersarang: ["|", a, ["&", b, c]]) terhadap whitelist.
 * Melempar error kalau ada yang tidak valid; tidak ada yang "diperbaiki" diam-diam.
 */
export function sanitizeDomain(
  domain: unknown,
  fields: FieldMap,
): DomainFilter {
  let leaves = 0;

  const leaf = (c: unknown[]): FilterCondition => {
    if (++leaves > MAX_LEAVES) throw new Error("too many conditions");

    const [field, op, value] = c;

    // hasOwn: cegah "__proto__", "constructor", dst. Cocok persis, case-sensitive.
    const type =
      typeof field === "string" && Object.hasOwn(fields, field)
        ? fields[field]
        : undefined;
    if (!type) throw new Error("field not allowed");

    if (!OPS_BY_TYPE[type].includes(op as FilterOperator)) {
      throw new Error("operator not allowed for this field");
    }

    const okValue =
      type === "number"
        ? typeof value === "number" && Number.isFinite(value)
        : typeof value === "string" &&
          value.trim() !== "" &&
          value.length <= MAX_TEXT_LENGTH;
    if (!okValue) throw new Error("invalid value");

    return [field as string, op as FilterOperator, value as string | number];
  };

  const node = (n: unknown, depth: number): DomainItem => {
    if (depth > MAX_DEPTH) throw new Error("domain too deep");
    if (!Array.isArray(n)) throw new Error("invalid node");

    // leaf: [field, op, value] (elemen pertama bukan operator logika)
    if (
      n.length === 3 &&
      typeof n[0] === "string" &&
      n[0] !== "&" &&
      n[0] !== "|"
    ) {
      return leaf(n);
    }

    // group: ["&" | "|", ...nodes]; "&"/"|" hanya sah di posisi pertama
    const [head, ...rest] = n;
    if (head === "&" || head === "|") {
      return [head, ...rest.map((r) => node(r, depth + 1))];
    }

    // array biasa = digabung AND
    return n.map((r) => node(r, depth + 1));
  };

  return node(domain, 0) as DomainFilter;
}
