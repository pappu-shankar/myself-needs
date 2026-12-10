import { applyHueShift } from "./recolor-canvas";

/** What the page sends: the canvas pixels plus both masks and target colours. */
export interface RecolorRequest {
  id: number;
  pixels: ArrayBuffer;
  width: number;
  height: number;
  shirtMask: Uint8Array;
  shirtHex: string;
  pantsMask: Uint8Array;
  pantsHex: string;
}

export interface RecolorResponse {
  id: number;
  pixels: ArrayBuffer;
  width: number;
  height: number;
}

/** The pixel work, apart from the messaging so it can be tested without a worker. */
export function recolorPixels(request: RecolorRequest): RecolorResponse {
  const afterShirt = applyHueShift(
    new Uint8ClampedArray(request.pixels),
    request.shirtMask,
    request.shirtHex,
  );
  const result = applyHueShift(afterShirt, request.pantsMask, request.pantsHex);
  return { id: request.id, pixels: result.buffer, width: request.width, height: request.height };
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<RecolorRequest>) => void) | null;
  postMessage(message: RecolorResponse, transfer: Transferable[]): void;
};

// Only attach inside a worker; importing this file in a test must do nothing.
if (typeof document === "undefined" && typeof scope.postMessage === "function") {
  scope.onmessage = (event) => {
    const response = recolorPixels(event.data);
    scope.postMessage(response, [response.pixels]);
  };
}
