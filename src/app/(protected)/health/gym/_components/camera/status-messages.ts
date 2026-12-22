import { Camera, CameraOff, LoaderCircle, Lock, TriangleAlert, VideoOff } from "lucide-react";
import type { Status } from "./rep-session";

/** What the camera area says for every state except "running". */
export const STATUS_MESSAGES: Record<
  Exclude<Status, "running">,
  { title: string; description: string; icon: typeof Camera; tone: "status" | "alert" }
> = {
  idle: {
    title: "Camera is off",
    description: "Start the camera, then step back until you're in frame.",
    icon: Camera,
    tone: "status",
  },
  "starting-camera": {
    title: "Waiting for the camera…",
    description: "Allow camera access if your browser asks.",
    icon: LoaderCircle,
    tone: "status",
  },
  "loading-model": {
    title: "Loading the pose model…",
    description: "Runs on this device — the first start takes a few seconds.",
    icon: LoaderCircle,
    tone: "status",
  },
  denied: {
    title: "Camera permission denied",
    description:
      "Allow camera access for this site (the camera icon in the address bar), then try again.",
    icon: CameraOff,
    tone: "alert",
  },
  "no-camera": {
    title: "No camera found",
    description: "This browser can't see a camera. Connect a webcam or use a device that has one.",
    icon: VideoOff,
    tone: "alert",
  },
  busy: {
    title: "Camera is in use",
    description: "Another app or tab is using the camera. Close it and try again.",
    icon: CameraOff,
    tone: "alert",
  },
  insecure: {
    title: "Camera needs a secure connection",
    description:
      "Browsers only allow the camera on https:// or localhost. Open the app at http://127.0.0.1 rather than a network address.",
    icon: Lock,
    tone: "alert",
  },
  "model-error": {
    title: "Couldn't load the pose model",
    description:
      "The model files in public/models/ are missing or failed to load. Run scripts/fetch-fashion-models.sh, then try again.",
    icon: TriangleAlert,
    tone: "alert",
  },
  "camera-error": {
    title: "Couldn't start the camera",
    description: "Something went wrong opening the camera. Try again.",
    icon: TriangleAlert,
    tone: "alert",
  },
};
