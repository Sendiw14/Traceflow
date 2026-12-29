"use client";

import { memo, type ReactNode, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";

export interface Column<T> {
  id: string;
  header: string;
  /** Present → header is a sort button. */
  sort?: (row: T) => number | string | bigint;
  align?: "num";
  cell: (row: T) => ReactNode;
  /** Extra classes for this column's cells (custom phone layouts). */
  className?: string;
  /** Middle widths show priority columns only; this column stays for assistive technology below 1024 px. */
  hideBelowLg?: boolean;
}

type Dir = "asc" | "desc";

/** Memoised: sorting moves rows without rendering their cells again (redesign spec §16, 200 rows). */
const Row = memo(function Row<T>({ row, columns, testId, className }: { row: T; columns: Column<T>[]; testId: string; className?: string }) {
  return (
    <tr data-testid={testId} className={className}>
      {columns.map((c) => (
        <td key={c.id} data-label={c.header} className={`${c.align === "num" ? "num" : ""} ${c.hideBelowLg ? "max-lg:sr-only" : ""} ${c.className ?? ""}`}>{c.cell(row)}</td>
      ))}
    </tr>
  );
}) as <T>(p: { row: T; columns: Column<T>[]; testId: string; className?: string }) => ReactNode;

/** Native <table>; sortable headers are buttons with aria-sort. Sorts only the rows passed in. */
export function SortableTable<T>({ caption, columns, rows, rowKey, testId, rowTestId, initial, layout = "stack", rowClassName, theadClassName }: {
  caption: string; columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; testId: string; rowTestId: string; initial?: { id: string; dir: Dir };
  /** "stack": generic label/value rows on phones; "custom": the caller lays rows out with rowClassName and column classes. */
  layout?: "stack" | "custom"; rowClassName?: string; theadClassName?: string;
}) {
  const [sort, setSort] = useState<{ id: string; dir: Dir } | null>(initial ?? null);
  const sorted = useMemo(() => {
    const col = sort ? columns.find((c) => c.id === sort.id) : undefined;
    if (!sort || !col?.sort) return rows;
    const f = col.sort;
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = f(a), y = f(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sign;
    });
  }, [rows, sort, columns]);

  return (
    <div className="overflow-x-auto">
      <table className={`data ${layout === "stack" ? "stack" : ""}`} data-testid={testId}>
        <caption>{caption}{sort ? ` · sorted within ${rows.length} loaded rows` : ""}</caption>
        <thead className={theadClassName}>
          <tr>
            {columns.map((c) => (
              <th key={c.id} scope="col" className={`${c.align === "num" ? "num" : ""} ${c.hideBelowLg ? "max-lg:sr-only" : ""}`}
                aria-sort={sort?.id === c.id ? (sort.dir === "asc" ? "ascending" : "descending") : c.sort ? "none" : undefined}>
                {c.sort ? (
                  <button type="button" className="inline-flex cursor-pointer items-center border-0 bg-transparent p-0 font-semibold text-ink-2"
                    onClick={() => setSort((s) => (s?.id === c.id ? { id: c.id, dir: s.dir === "asc" ? "desc" : "asc" } : { id: c.id, dir: "desc" }))}>
                    {c.header}{sort?.id === c.id && <Icon name="chevron" size={16} className="ml-1 inline-block align-[-3px]" style={{ transform: sort.dir === "asc" ? "rotate(-90deg)" : "rotate(90deg)" }} />}
                  </button>
                ) : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <Row key={rowKey(r)} row={r} columns={columns} testId={rowTestId} className={rowClassName} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
