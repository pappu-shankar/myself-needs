import { recolorCanvas } from "./recolor-canvas";
import type { RecolorRequest, RecolorResponse } from "./recolor.worker";

interface Job {
  canvas: HTMLCanvasElement;
  shirtMask: Uint8Array;
  shirtHex: string;
  pantsMask: Uint8Array;
  pantsHex: string;
}

export interface Recolorer {
  /** Recolor in the background; a newer call makes an older, unfinished one moot. */
  run(job: Job): void;
  dispose(): void;
}

/**
 * Recolors the photo canvas in a web worker so dragging a colour picker never
 * freezes the page. Falls back to doing it on the page when a worker cannot be
 * made. Only the newest request is drawn: each request carries both colours and
 * keeps the pixels' own lightness, so skipping an older one loses nothing.
 */
export function createRecolorer(): Recolorer {
  let worker: Worker | null = null;
  let broken = false;
  let latest = 0;
  let lastJob: Job | null = null;
  const canvases = new Map<number, HTMLCanvasElement>();

  function fallBack() {
    broken = true;
    worker?.terminate();
    worker = null;
    canvases.clear();
    if (lastJob) recolorCanvas(lastJob.canvas, ...masksAndColours(lastJob));
  }

  function masksAndColours(job: Job): [Uint8Array, string, Uint8Array, string] {
    return [job.shirtMask, job.shirtHex, job.pantsMask, job.pantsHex];
  }

  function start(): Worker | null {
    if (broken || typeof Worker === "undefined") return null;
    if (worker) return worker;
    try {
      worker = new Worker(new URL("./recolor.worker.ts", import.meta.url), { type: "module" });
    } catch {
      broken = true;
      return null;
    }
    worker.onmessage = (event: MessageEvent<RecolorResponse>) => {
      const { id, pixels, width, height } = event.data;
      const canvas = canvases.get(id);
      canvases.delete(id);
      if (!canvas || id !== latest) return;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx || canvas.width !== width || canvas.height !== height) return;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
    };
    worker.onerror = fallBack;
    return worker;
  }

  return {
    run(job) {
      lastJob = job;
      const active = start();
      if (!active) {
        recolorCanvas(job.canvas, ...masksAndColours(job));
        return;
      }
      const ctx = job.canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      const { width, height } = job.canvas;
      const data = ctx.getImageData(0, 0, width, height);
      const id = ++latest;
      canvases.set(id, job.canvas);
      const request: RecolorRequest = {
        id,
        pixels: data.data.buffer,
        width,
        height,
        shirtMask: job.shirtMask,
        shirtHex: job.shirtHex,
        pantsMask: job.pantsMask,
        pantsHex: job.pantsHex,
      };
      active.postMessage(request, [request.pixels]);
    },
    dispose() {
      worker?.terminate();
      worker = null;
      canvases.clear();
      latest++;
    },
  };
}
