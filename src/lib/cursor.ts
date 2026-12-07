/**
 * Keyset pagination for history-shaped lists, newest first on `(date, id)`.
 * A query fetches `limit + 1` rows older than the cursor; `toPage` trims the
 * extra one and says where the next page starts.
 */
export interface Cursor {
  date: string;
  id: number;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export function encodeCursor({ date, id }: Cursor): string {
  return `${date}~${id}`;
}

/** Returns null for a missing or tampered value, which means "first page". */
export function decodeCursor(value: string | null | undefined): Cursor | null {
  const match = /^([0-9T:. Z+-]{10,32})~(\d{1,15})$/.exec(value ?? "");
  return match ? { date: match[1], id: Number(match[2]) } : null;
}

export function toPage<T>(rows: T[], limit: number, cursorOf: (row: T) => Cursor): Page<T> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items,
    nextCursor: rows.length > limit && last ? encodeCursor(cursorOf(last)) : null,
  };
}
