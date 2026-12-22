import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecolorer } from "./recolorer";

function fakeCanvas() {
  const putImageData = vi.fn();
  const pixels = new Uint8ClampedArray([70, 130, 180, 255]);
  const ctx = {
    getImageData: () => ({ data: pixels }),
    putImageData,
  };
  return {
    canvas: { width: 1, height: 1, getContext: () => ctx } as unknown as HTMLCanvasElement,
    putImageData,
  };
}

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  posted: { id: number }[] = [];
  terminated = false;
  constructor() {
    FakeWorker.instances.push(this);
  }
  postMessage(message: { id: number }) {
    this.posted.push(message);
  }
  terminate() {
    this.terminated = true;
  }
}

const job = (canvas: HTMLCanvasElement) => ({
  canvas,
  shirtMask: new Uint8Array([1]),
  shirtHex: "#ff0000",
  pantsMask: new Uint8Array([0]),
  pantsHex: "#0000ff",
});

describe("createRecolorer", () => {
  afterEach(() => {
    FakeWorker.instances = [];
    vi.unstubAllGlobals();
  });

  it("draws only the newest answer from the worker", () => {
    vi.stubGlobal("Worker", FakeWorker);
    vi.stubGlobal(
      "ImageData",
      class {
        constructor(
          public data: Uint8ClampedArray,
          public width: number,
          public height: number,
        ) {}
      },
    );
    const { canvas, putImageData } = fakeCanvas();
    const recolorer = createRecolorer();
    recolorer.run(job(canvas));
    recolorer.run(job(canvas));
    const worker = FakeWorker.instances[0];
    const [first, second] = worker.posted;
    const reply = (id: number) =>
      worker.onmessage?.({
        data: { id, pixels: new Uint8ClampedArray(4).buffer, width: 1, height: 1 },
      } as MessageEvent);
    reply(first.id);
    expect(putImageData).not.toHaveBeenCalled();
    reply(second.id);
    expect(putImageData).toHaveBeenCalledTimes(1);
  });

  it("stops the worker when disposed", () => {
    vi.stubGlobal("Worker", FakeWorker);
    const { canvas } = fakeCanvas();
    const recolorer = createRecolorer();
    recolorer.run(job(canvas));
    recolorer.dispose();
    expect(FakeWorker.instances[0].terminated).toBe(true);
  });

  it("recolors on the page when there is no worker support", () => {
    vi.stubGlobal("Worker", undefined);
    vi.stubGlobal(
      "ImageData",
      class {
        constructor(public data: Uint8ClampedArray) {}
      },
    );
    const { canvas, putImageData } = fakeCanvas();
    createRecolorer().run(job(canvas));
    expect(putImageData).toHaveBeenCalledTimes(1);
  });
});
