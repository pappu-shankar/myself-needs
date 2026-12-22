import type { RefObject } from "react";
import type { Pose } from "@/modules/health/client/pose/geometry";
import type { RepCounter, RepCounterSnapshot } from "@/modules/health/client/pose/rep-counter";
import { REP_FLASH_MS, drawPoseOverlay } from "@/modules/health/client/pose/overlay";
import { MAX_RECORDING_MS } from "@/modules/health/client/pose/replay";
import { createVoiceCoach } from "@/modules/health/client/pose/voice";
import {
  ANGLE_REFRESH_MS,
  AUTO_FINISH_COUNTDOWN_S,
  endRecording,
  endSession,
  errorText,
  scheduleFrame,
  type LandmarkerModule,
  type Session,
} from "./rep-session";
import { angleText, snapshotKey } from "./rep-format";

export interface FrameLoopDeps {
  session: Session;
  /** The session token this loop belongs to; a newer start/stop supersedes it. */
  token: number;
  video: HTMLVideoElement;
  mod: LandmarkerModule;
  counterRef: RefObject<RepCounter | null>;
  ctx: CanvasRenderingContext2D | null;
  syncSize: () => void;
  clearCanvas: () => void;
  onModelError: (detail: string | null) => void;
  setCountdown: (next: { reps: number; remaining: number } | null) => void;
  publish: (snapshot: RepCounterSnapshot) => void;
}

/**
 * One handler per camera start: detect a pose on each new video frame, feed the
 * rep counter, drive the voice coach, recording and auto-log countdown, draw the
 * overlay, and publish to React only when something worth showing changed.
 */
export function createFrameLoop(deps: FrameLoopDeps): () => void {
  const { session, token, video, ctx } = deps;
  const onFrame = () => {
    if (session.token !== token) return;
    if (video.readyState >= 2 && video.currentTime !== session.lastVideoTime) {
      session.lastVideoTime = video.currentTime;
      deps.syncSize();
      const now = performance.now();
      let landmarks: Pose | null;
      try {
        landmarks = deps.mod.detect(video, now);
      } catch (error) {
        endSession(session);
        deps.clearCanvas();
        deps.onModelError(errorText(error));
        return;
      }
      const active = deps.counterRef.current;
      if (active) {
        const snap = active.update(now, landmarks);
        const newRep = snap.reps > session.lastReps;
        if (newRep) session.lastRepAt = now;
        session.lastReps = snap.reps;

        const recording = session.recording;
        if (recording) {
          const t = now - recording.t0;
          recording.timeline.add(t, snap.visible ? landmarks : null, snap.side ?? "left");
          if (newRep) recording.repMarks.push(t);
          if (t >= MAX_RECORDING_MS) {
            recording.capped = true;
            endRecording(session, true);
          }
        }

        if (session.voice) {
          const coach = (session.coach ??= createVoiceCoach());
          if (newRep) {
            coach.rep(snap.reps);
            coach.cue(snap.lastRep?.flags[0]);
          } else if (snap.cue !== session.lastCue) {
            coach.cue(snap.cue);
          }
        }
        session.lastCue = snap.cue;

        if (session.countdownReps !== null && (newRep || !session.autoFinish)) {
          // Still going (or auto-log switched off): no hand-off.
          session.countdownReps = null;
          deps.setCountdown(null);
        } else if (
          session.countdownReps === null &&
          session.autoFinish &&
          snap.setEnded &&
          snap.reps > session.autoDismissedAtReps
        ) {
          session.countdownReps = snap.reps;
          deps.setCountdown({ reps: snap.reps, remaining: AUTO_FINISH_COUNTDOWN_S });
          if (session.voice) session.coach?.cue(`Logging ${snap.reps} reps`);
        }

        if (ctx && session.colors) {
          const since = now - session.lastRepAt;
          const flash = !session.reduceMotion && since < REP_FLASH_MS ? since / REP_FLASH_MS : null;
          drawPoseOverlay(
            ctx,
            snap.visible ? landmarks : null,
            active.config.overlay(snap.side ?? "left"),
            { colors: session.colors, flash },
          );
        }

        const key = snapshotKey(snap);
        const angle = angleText(snap);
        if (
          key !== session.lastKey ||
          (angle !== session.lastAngle && now - session.lastPublishAt >= ANGLE_REFRESH_MS)
        ) {
          session.lastKey = key;
          session.lastAngle = angle;
          session.lastPublishAt = now;
          deps.publish(snap);
        }
      }
    }
    scheduleFrame(session, onFrame);
  };
  return onFrame;
}
