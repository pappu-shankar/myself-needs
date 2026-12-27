import { getTableConfig } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";
import { healthMetrics } from "./schema/metrics";

describe("health_metrics", () => {
  it("is indexed by type then date, the way it is trended", () => {
    const [byTypeAndDate] = getTableConfig(healthMetrics).indexes;
    expect(byTypeAndDate.config.name).toBe("health_metrics_type_date_idx");
    expect(byTypeAndDate.config.columns.map((column) => "name" in column && column.name)).toEqual([
      "type",
      "date",
    ]);
  });
});
