"use client";

import { useId } from "react";
import { ShieldCheck } from "lucide-react";
import type { CameraMovement } from "@/modules/health/contracts";
import { cn } from "@/lib/utils";
import { SetReplay } from "./set-replay";
import {
  CameraStage,
  CountdownBanner,
  CounterControls,
  CounterToggles,
  RepStats,
} from "./rep-counter-view";
import { useRepCounter, type RepCounterResult } from "./use-rep-counter";

export { AUTO_FINISH_COUNTDOWN_S } from "./rep-session";
export type { RepCounterResult } from "./use-rep-counter";

/**
 * Live camera rep counter: webcam → MediaPipe pose (in-browser WASM, model
 * served from public/models/) → RepCounter state machine. Nothing leaves the
 * machine. The MediaPipe bundle is only imported once the camera starts, so
 * pages that merely render the panel don't pay for it.
 *
 * Extras, all on-device: a voice coach (speech synthesis), hands-free
 * auto-log (the counter's end-of-set signal → a cancelable countdown →
 * `onFinish`) and set replay (MediaRecorder video + landmark timeline).
 */
export interface RepCounterPanelProps {
  defaultMovement?: CameraMovement;
  targetReps?: number;
  /** Tighter layout for embedding in the live workout. */
  compact?: boolean;
  /** When given, a "Use N reps" button hands the count back and stops the camera. */
  onFinish?: (result: RepCounterResult) => void;
  /** Initial state of the "Voice" toggle (speaks rep counts and form cues). */
  voiceCoach?: boolean;
  /** Initial state of the "Auto-log" toggle (only shown with `onFinish`):
   * when the set ends, a 3-second cancelable countdown, then `onFinish`. */
  autoFinish?: boolean;
}

export function RepCounterPanel({
  defaultMovement = "squat",
  targetReps,
  compact = false,
  onFinish,
  voiceCoach = false,
  autoFinish = false,
}: RepCounterPanelProps) {
  const selectId = useId();
  const hintId = useId();
  const counter = useRepCounter({ defaultMovement, targetReps, onFinish, voiceCoach, autoFinish });
  const { config, running, snapshot, countdown, replay } = counter;

  return (
    <section aria-label="Camera rep counter" className="flex flex-col gap-4">
      <CounterControls
        selectId={selectId}
        hintId={hintId}
        movement={counter.movement}
        onMovement={counter.changeMovement}
        running={running}
        canStart={counter.canStart}
        startLabel={
          counter.status === "idle" || counter.busyStarting ? "Start camera" : "Try again"
        }
        reps={snapshot.reps}
        onStart={() => void counter.start()}
        onStop={counter.stop}
        onReset={counter.reset}
        onFinish={onFinish ? counter.finish : undefined}
      />

      <p id={hintId} className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">
          {config.view === "side" ? "Side view" : "Front view"}:
        </span>{" "}
        {config.placement}
        {running && " Changing the movement resets the count."}
      </p>

      <CounterToggles
        voiceChecked={counter.voiceOn && counter.speechSupported}
        speechSupported={counter.speechSupported}
        onVoice={counter.setVoiceOn}
        autoLog={onFinish ? { checked: counter.autoFinishOn } : undefined}
        onAutoLog={counter.changeAutoFinish}
        showReplay={Boolean(replay) && !running}
        onReplay={counter.openReplay}
      />

      {countdown && (
        <CountdownBanner
          reps={countdown.reps}
          remaining={countdown.remaining}
          onCancel={counter.cancelCountdown}
        />
      )}

      <div className={cn("grid gap-4", !compact && "lg:grid-cols-[minmax(0,1fr)_17rem]")}>
        <CameraStage
          videoRef={counter.videoRef}
          canvasRef={counter.canvasRef}
          aspect={counter.videoAspect}
          compact={compact}
          running={running}
          statusMessage={counter.statusMessage}
          errorDetail={counter.errorDetail}
          cue={snapshot.cue}
        />
        <RepStats
          snapshot={snapshot}
          running={running}
          compact={compact}
          targetReps={targetReps}
          targetPct={counter.targetPct}
          targetReached={counter.targetReached}
        />
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
        Processed on this device — video never leaves your computer. The set is recorded for replay
        on this device only and discarded on reset or when you close the replay.
      </p>
      {replay && counter.replayOpen && (
        <SetReplay recording={replay} onClose={counter.dropReplay} />
      )}
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {counter.announcement}
      </p>
    </section>
  );
}
