// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("@/test/fake-next")).nextHeaders);
vi.mock("next/navigation", async () => (await import("@/test/fake-next")).nextNavigation);
vi.mock("next/cache", async () => (await import("@/test/fake-next")).nextCache);

import { switchBrowser } from "@/test/fake-next";
import {
  asUser,
  form,
  inviteAndJoin,
  setupAdmin,
  setupMultiUserEnv,
  teardownMultiUserEnv,
} from "@/test/multi-user";
import { VIEWER_READ_ONLY_MESSAGE } from "@/modules/core/action/define-action";
import {
  createSpaceAction,
  inviteMemberAction,
  switchVaultAction,
} from "@/modules/core/spaces/actions";
import { getGarmentFileBytes, getGarments } from "../service/garments";
import { getOutfitsForPhoto } from "../service/outfits";
import { getPhotos } from "../service/photos";
import { uploadGarmentAction } from "./garments";
import { saveOutfitAction } from "./outfits";
import { savePhysiqueAction } from "./physiques";
import { uploadPhotoAction } from "./photos";

beforeEach(() => {
  setupMultiUserEnv();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  teardownMultiUserEnv();
});

/** Leaves "bob" looking at alice's space as a viewer. */
async function joinAsViewer() {
  const admin = await setupAdmin("alice");
  await inviteAndJoin(admin, "bob");
  switchBrowser("alice");
  const { data } = await createSpaceAction({}, form({ name: "Household" }));
  await inviteMemberAction({}, form({ spaceId: data!.id, username: "bob", role: "viewer" }));
  switchBrowser("bob");
  await switchVaultAction({ kind: "space", id: data!.id });
}

function upload(fields: Record<string, string>, file?: File): FormData {
  const data = form(fields);
  if (file) data.set("photo", file);
  return data;
}

const jpeg = new File(["bytes"], "me.jpg", { type: "image/jpeg" });
const size = { widthPx: "800", heightPx: "1200" };
const garment = {
  category: "shirt",
  representativeColorLabL: "50",
  representativeColorLabA: "0",
  representativeColorLabB: "-10",
  representativeColorHex: "#3366aa",
};

describe("fashion actions", () => {
  it("rejects a missing, empty, wrong-type or oversized photo, and blank dimensions", async () => {
    await setupAdmin("alice");
    const errorFor = async (data: FormData) => (await uploadPhotoAction({}, data)).error;

    expect(await errorFor(upload(size))).toBe("Choose a photo to upload");
    expect(await errorFor(upload(size, new File([], "empty.jpg", { type: "image/jpeg" })))).toBe(
      "Choose a photo to upload",
    );
    expect(await errorFor(upload(size, new File(["x"], "a.gif", { type: "image/gif" })))).toBe(
      "Photo must be a JPEG, PNG, or WebP image",
    );
    const huge = new File([new Uint8Array(15 * 1024 * 1024 + 1)], "big.jpg", {
      type: "image/jpeg",
    });
    expect(await errorFor(upload(size, huge))).toBe("Photo must be under 15 MB");
    expect(await errorFor(upload({ widthPx: "", heightPx: "" }, jpeg))).toBe(
      "Missing photo dimensions",
    );
    expect(await asUser("alice", () => getPhotos())).toEqual([]);
  });

  it("returns new ids as data and saves an outfit against the photo", async () => {
    await setupAdmin("alice");

    const photo = await uploadPhotoAction({}, upload(size, jpeg));
    const photoId = photo.data!.photoId;
    const outfit = await saveOutfitAction(
      {},
      form({
        photoId: String(photoId),
        name: "Casual",
        shirtColorHex: "#3366aa",
        pantsColorHex: "#222222",
        note: "",
      }),
    );

    expect(outfit.ok).toBe(true);
    expect(await asUser("alice", () => getOutfitsForPhoto(photoId))).toMatchObject([
      { id: outfit.data!.outfitId, note: null, shirtContrastScore: null },
    ]);
  });

  it("stores an uploaded garment's file and row", async () => {
    await setupAdmin("alice");

    const state = await uploadGarmentAction({}, upload(garment, jpeg));

    const [row] = await asUser("alice", () => getGarments());
    expect(state.data).toEqual({ garmentId: row.id });
    const file = await asUser("alice", () => getGarmentFileBytes(row.filename));
    expect(file?.buffer.toString()).toBe("bytes");
  });

  it("reports a missing photo and unparsable physique JSON as state", async () => {
    await setupAdmin("alice");

    const outfit = await saveOutfitAction(
      {},
      form({ photoId: "999", name: "x", shirtColorHex: "#111111", pantsColorHex: "#222222" }),
    );
    const physique = await savePhysiqueAction(
      {},
      form({ photoId: "1", ratiosJson: "{", categoriesJson: "{}", description: "d" }),
    );

    expect(outfit.error).toBe("Photo not found");
    expect(physique.error).toBe("Invalid physique summary");
  });

  it("refuses a space viewer's writes", async () => {
    await joinAsViewer();

    const state = await uploadGarmentAction({}, upload(garment, jpeg));

    expect(state.error).toBe(VIEWER_READ_ONLY_MESSAGE);
    expect(await asUser("bob", () => getGarments())).toEqual([]);
  });
});
