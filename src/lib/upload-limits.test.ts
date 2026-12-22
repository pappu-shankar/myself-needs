// @vitest-environment node
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import {
  MAX_PHOTO_UPLOAD_BYTES,
  MULTIPART_HEADROOM_BYTES,
  PHOTO_TOO_LARGE_MESSAGE,
  SERVER_ACTION_BODY_LIMIT_BYTES,
  formatMegabytes,
} from "./upload-limits";
import { MAX_PHOTO_BYTES, PHOTO_TOO_LARGE } from "@/modules/fashion/validation/photos";

describe("upload limits", () => {
  it("next.config uses the shared Server Action body limit", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe(
      SERVER_ACTION_BODY_LIMIT_BYTES,
    );
  });

  it("a fashion photo plus multipart overhead fits under the body limit", () => {
    expect(MAX_PHOTO_BYTES).toBe(MAX_PHOTO_UPLOAD_BYTES);
    expect(MAX_PHOTO_UPLOAD_BYTES + MULTIPART_HEADROOM_BYTES).toBeLessThanOrEqual(
      SERVER_ACTION_BODY_LIMIT_BYTES,
    );
    // Next.js's own rule of thumb for multipart overhead is 10–20 KB.
    expect(MULTIPART_HEADROOM_BYTES).toBeGreaterThanOrEqual(20 * 1024);
  });

  it("the message states the same limit the check uses", () => {
    expect(PHOTO_TOO_LARGE).toBe(PHOTO_TOO_LARGE_MESSAGE);
    expect(PHOTO_TOO_LARGE_MESSAGE).toBe(`Photo must be under ${formatMegabytes(MAX_PHOTO_BYTES)}`);
    expect(formatMegabytes(9 * 1024 * 1024)).toBe("9 MB");
  });
});
