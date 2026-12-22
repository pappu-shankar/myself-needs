import { getErrorStats } from "@/modules/core/log";
import { getAppVersionLabel } from "@/modules/core/env/app-version";

export const dynamic = "force-dynamic";

/** Public liveness probe. Deliberately reveals nothing but a version string and an error count. */
export function GET() {
  return Response.json(
    { ok: true, version: getAppVersionLabel(), errorsSinceStart: getErrorStats().count },
    { headers: { "Cache-Control": "no-store" } },
  );
}
