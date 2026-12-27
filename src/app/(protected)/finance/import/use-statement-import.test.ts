import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as React from "react";
import type * as Lookups from "./statement-lookups";
import { act, renderHook, waitFor } from "@testing-library/react";

const actions = vi.hoisted(() => ({
  createImportBatchAction: vi.fn(),
  commitImportChunkAction: vi.fn(),
  suggestCategoriesAction: vi.fn(),
  saveColumnMappingAction: vi.fn(),
  findDuplicateRowsAction: vi.fn(),
}));

vi.mock("@/modules/finance/actions/domain/import", () => actions);
vi.mock("./statement-lookups", async (importOriginal) => ({
  // The real chunked suggestion request, over the mocked action above.
  ...(await importOriginal<typeof Lookups>()),
  loadSavedMapping: vi.fn(async () => null),
  loadTransferSuggestions: vi.fn(async () => new Map()),
}));

import { useStatementImport } from "./use-statement-import";

const account = { id: 7, name: "Savings", currency: "INR", institutionId: null };
const csv = "Date,Description,Amount\n2026-03-01,Coffee,-120.00\n2026-03-02,Salary,50000.00\n";

function fileEvent(name: string) {
  const file = new File([csv], name, { type: "text/csv" });
  return { target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>;
}

beforeEach(() => {
  vi.clearAllMocks();
  actions.suggestCategoriesAction.mockResolvedValue({ ok: true, data: {} });
  actions.findDuplicateRowsAction.mockResolvedValue({ ok: true, data: [] });
  actions.createImportBatchAction.mockResolvedValue({ ok: true, data: { id: 1 } });
  actions.commitImportChunkAction.mockResolvedValue({
    ok: true,
    data: { committed: 2, skipped: 0, errors: [] },
  });
});

async function importFile(name: string) {
  const { result } = renderHook(() => useStatementImport([account]));
  await act(() => result.current.onFile(fileEvent(name)));
  await waitFor(() => expect(result.current.step).toBe("review"));
  await act(() => result.current.commit());
  expect(result.current.step).toBe("done");
  return actions.createImportBatchAction.mock.calls[0][0] as { fileName: string };
}

describe("useStatementImport", () => {
  it("records the uploaded file's own name on the batch, not the parser's", async () => {
    const batch = await importFile("hdfc-march-2026.csv");
    expect(batch.fileName).toBe("hdfc-march-2026.csv");
  });

  it("keeps a very long file name within the batch limit and keeps its extension", async () => {
    const batch = await importFile(`${"a".repeat(600)}.csv`);
    expect(batch.fileName).toHaveLength(500);
    expect(batch.fileName.endsWith(".csv")).toBe(true);
  });

  it("asks for suggestions in chunks so a long statement still gets them", async () => {
    const rows = Array.from({ length: 600 }, (_, i) => `2026-03-01,Shop ${i},-1.00`).join("\n");
    const big = new File([`Date,Description,Amount\n${rows}\n`], "long.csv", { type: "text/csv" });
    actions.suggestCategoriesAction.mockImplementation(async ({ items }: { items: unknown[] }) => ({
      ok: true,
      data: Object.fromEntries(
        items.map((_, i) => [String(i), { categoryId: 3, confidence: 0.9, source: "model" }]),
      ),
    }));
    const { result } = renderHook(() => useStatementImport([account]));
    await act(() =>
      result.current.onFile({
        target: { files: [big] },
      } as unknown as React.ChangeEvent<HTMLInputElement>),
    );
    await waitFor(() => expect(result.current.step).toBe("review"));
    await waitFor(() =>
      expect(result.current.candidates.every((c) => c.categorySuggestion != null)).toBe(true),
    );
    const sizes = actions.suggestCategoriesAction.mock.calls.map(
      ([arg]) => (arg as { items: unknown[] }).items.length,
    );
    expect(sizes).toEqual([500, 100]);
  });

  it("marks an untouched model guess so commit does not learn it as a rule", async () => {
    actions.suggestCategoriesAction.mockResolvedValue({
      ok: true,
      data: { "0": { categoryId: 3, confidence: 0.9, source: "model" }, "1": null },
    });
    await importFile("guess.csv");
    const sent = actions.commitImportChunkAction.mock.calls[0][0] as {
      candidates: { learnCategory?: boolean }[];
    };
    expect(sent.candidates[0].learnCategory).toBe(false);
    expect(sent.candidates[1].learnCategory).toBe(true);
  });
});
