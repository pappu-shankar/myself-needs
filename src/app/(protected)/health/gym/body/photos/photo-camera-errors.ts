import { CameraOff, Lock, TriangleAlert, VideoOff, type Camera } from "lucide-react";
import type { Status } from "./photo-camera-session";

/** What the camera area says for each state that stops capture. */
export const PHOTO_CAMERA_ERRORS: Partial<
  Record<Status, { title: string; description: string; icon: typeof Camera }>
> = {
  denied: {
    title: "Camera permission denied",
    description:
      "Allow camera access for this site (the camera icon in the address bar), then try again — or upload a photo instead.",
    icon: CameraOff,
  },
  "no-camera": {
    title: "No camera found",
    description: "This browser can't see a camera. Upload a photo from your gallery instead.",
    icon: VideoOff,
  },
  busy: {
    title: "Camera is in use",
    description: "Another app or tab is using the camera. Close it and try again.",
    icon: CameraOff,
  },
  insecure: {
    title: "Camera needs a secure connection",
    description:
      "Browsers only allow the camera on https:// or localhost. Open the app at http://127.0.0.1, or upload a photo instead.",
    icon: Lock,
  },
  "camera-error": {
    title: "Couldn't start the camera",
    description: "Something went wrong opening the camera. Try again.",
    icon: TriangleAlert,
  },
};
