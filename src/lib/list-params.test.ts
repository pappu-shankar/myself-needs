import { describe, expect, it } from "vitest";
import { listHref, parseListParams } from "./list-params";

const spec = { statuses: ["active", "archived"], sorts: ["name", "newest"] } as const;

describe("list params", () => {
  it("falls back to the defaults for missing or unknown values", () => {
    expect(parseListParams({ status: "nope", sort: ["newest", "name"] }, spec)).toEqual({
      query: "",
      status: "active",
      sort: "newest",
    });
  });

  it("leaves defaults out of the URL", () => {
    const state = parseListParams({ q: " rent " }, spec);
    expect(listHref("/x", state, spec)).toBe("/x?q=rent");
    expect(listHref("/x", state, spec, { query: "", status: "archived" })).toBe(
      "/x?status=archived",
    );
  });
});
