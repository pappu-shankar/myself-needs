import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor, toPage } from "./cursor";

const rows = [
  { date: "2026-03-03", id: 3 },
  { date: "2026-03-02", id: 2 },
  { date: "2026-03-01", id: 1 },
];

describe("cursor pagination", () => {
  it("gives a next cursor only when more rows exist", () => {
    expect(toPage(rows, 2, (row) => row)).toEqual({
      items: rows.slice(0, 2),
      nextCursor: "2026-03-02~2",
    });
    expect(toPage(rows, 3, (row) => row).nextCursor).toBeNull();
  });

  it("round-trips a cursor and ignores a tampered one", () => {
    expect(decodeCursor(encodeCursor(rows[0]))).toEqual(rows[0]);
    expect(decodeCursor("2026-03-01~1; DROP TABLE")).toBeNull();
    expect(decodeCursor(undefined)).toBeNull();
  });
});
