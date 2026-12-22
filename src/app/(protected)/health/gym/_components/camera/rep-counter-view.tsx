"use client";

import { Camera, Clapperboard, LoaderCircle, Check, RotateCcw, Square } from "lucide-react";
import { CAMERA_MOVEMENTS, CAMERA_MOVEMENT_LABELS } from "@/modules/health/contracts";
import type { CameraMovement } from "@/modules/health/contracts";
import type { RepCounterSnapshot } from "@/modules/health/client/pose/rep-counter";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { formatSeconds } from "./rep-format";
import type { STATUS_MESSAGES } from "./status-messages";

type StatusMessage = (typeof STATUS_MESSAGES)[keyof typeof STATUS_MESSAGES];

/** Movement picker with the start / stop / reset / "use N reps" buttons. */
export function CounterControls({
  selectId,
  hintId,
  movement,
  onMovement,
  running,
  canStart,
  startLabel,
  reps,
  onStart,
  onStop,
  onReset,
  onFinish,
}: {
  selectId: string;
  hintId: string;
  movement: CameraMovement;
  onMovement: (next: CameraMovement) => void;
  running: boolean;
  canStart: boolean;
  startLabel: string;
  reps: number;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
  /** Absent when nothing is waiting for the count. */
  onFinish?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex min-w-48 flex-1 flex-col gap-1.5">
        <Label htmlFor={selectId}>Movement</Label>
        <NativeSelect
          id={selectId}
          value={movement}
          aria-describedby={hintId}
          onChange={(e) => onMovement(e.target.value as CameraMovement)}
        >
          {CAMERA_MOVEMENTS.map((m) => (
            <option key={m} value={m}>
              {CAMERA_MOVEMENT_LABELS[m]}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-wrap gap-2">
        {running ? (
          <Button type="button" variant="outline" onClick={onStop}>
            <Square aria-hidden="true" />
            Stop
          </Button>
        ) : (
          <Button type="button" variant="default" onClick={onStart} disabled={!canStart}>
            <Camera aria-hidden="true" />
            {startLabel}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onReset} disabled={reps === 0}>
          <RotateCcw aria-hidden="true" />
          Reset
        </Button>
        {onFinish && (
          <Button type="button" variant="secondary" onClick={onFinish} disabled={reps === 0}>
            <Check aria-hidden="true" />
            Use {reps} {reps === 1 ? "rep" : "reps"}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Voice and auto-log switches, and the replay button once a set is recorded. */
export function CounterToggles({
  voiceChecked,
  speechSupported,
  onVoice,
  autoLog,
  onAutoLog,
  showReplay,
  onReplay,
}: {
  voiceChecked: boolean;
  speechSupported: boolean;
  onVoice: (checked: boolean) => void;
  /** Absent when there is nowhere to log to. */
  autoLog?: { checked: boolean };
  onAutoLog: (checked: boolean) => void;
  showReplay: boolean;
  onReplay: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 text-sm">
      <Choice
        checked={voiceChecked}
        disabled={!speechSupported}
        onChange={(e) => onVoice(e.target.checked)}
        label="Voice"
        description={
          speechSupported ? "— speaks reps and form cues" : "— not supported in this browser"
        }
      />
      {autoLog && (
        <Choice
          checked={autoLog.checked}
          onChange={(e) => onAutoLog(e.target.checked)}
          label="Auto-log"
          description="— logs the set once you stop moving"
        />
      )}
      {showReplay && (
        <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={onReplay}>
          <Clapperboard aria-hidden="true" />
          Replay set
        </Button>
      )}
    </div>
  );
}

/** The cancelable "Logging N reps…" countdown before auto-log hands off. */
export function CountdownBanner({
  reps,
  remaining,
  onCancel,
}: {
  reps: number;
  remaining: number;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-secondary px-4 py-3 text-secondary-foreground">
      <span aria-hidden="true" className="text-2xl font-semibold tabular-nums">
        {remaining}
      </span>
      <p role="status" aria-live="assertive" className="flex-1 font-medium">
        Logging {reps} {reps === 1 ? "rep" : "reps"}…
      </p>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}

/** The mirrored camera preview with its skeleton canvas, status overlay and live cue. */
export function CameraStage({
  videoRef,
  canvasRef,
  aspect,
  compact,
  running,
  statusMessage,
  errorDetail,
  cue,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  aspect: number;
  compact: boolean;
  running: boolean;
  statusMessage: StatusMessage | null;
  errorDetail: string | null;
  cue: string | null;
}) {
  const StatusIcon = statusMessage?.icon;
  return (
    <div
      className={cn(
        "relative mx-auto w-full overflow-hidden rounded-lg bg-muted",
        compact ? "max-h-72" : "max-h-[70dvh]",
      )}
      style={{ aspectRatio: String(aspect) }}
    >
      {/* Mirrored like a selfie view; video and canvas share the transform
          and object-fit so the skeleton lines up with the body. */}
      <div className="absolute inset-0 -scale-x-100">
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Camera preview"
          className={cn("size-full object-contain", !running && "invisible")}
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full object-contain"
        />
      </div>

      {statusMessage && StatusIcon && (
        <div
          role={statusMessage.tone}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center"
        >
          <StatusIcon
            aria-hidden="true"
            className={cn(
              "size-8 text-muted-foreground",
              StatusIcon === LoaderCircle && "motion-safe:animate-spin",
            )}
          />
          <p className="font-medium">{statusMessage.title}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{statusMessage.description}</p>
          {errorDetail && statusMessage.tone === "alert" && (
            <p className="max-w-sm text-xs text-muted-foreground">Details: {errorDetail}</p>
          )}
        </div>
      )}

      {running && cue && (
        <p className="absolute inset-x-2 bottom-2 rounded-md bg-background/85 px-3 py-2 text-center text-sm font-medium text-foreground shadow-sm">
          {cue}
        </p>
      )}
    </div>
  );
}

/** Rep count, target progress, range of motion and form notes. */
export function RepStats({
  snapshot,
  running,
  compact,
  targetReps,
  targetPct,
  targetReached,
}: {
  snapshot: RepCounterSnapshot;
  running: boolean;
  compact: boolean;
  targetReps?: number;
  targetPct: number;
  targetReached: boolean;
}) {
  const lastRep = snapshot.lastRep;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm text-muted-foreground">Reps</p>
        <p className="flex items-baseline gap-2">
          <span
            key={snapshot.reps}
            className={cn(
              "font-semibold tabular-nums motion-safe:animate-in motion-safe:duration-200 motion-safe:zoom-in-90",
              compact ? "text-5xl" : "text-6xl",
            )}
          >
            {snapshot.reps}
          </span>
          {targetReps ? (
            <span className="text-lg text-muted-foreground tabular-nums">/ {targetReps}</span>
          ) : null}
        </p>
        {targetReps ? (
          <div className="mt-2 flex flex-col gap-1">
            <div
              role="progressbar"
              aria-label="Reps toward target"
              aria-valuemin={0}
              aria-valuemax={targetReps}
              aria-valuenow={Math.min(snapshot.reps, targetReps)}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${targetPct}%` }}
              />
            </div>
            {targetReached && <p className="text-sm font-medium">Target reached</p>}
          </div>
        ) : null}
        <p className="mt-2 text-sm text-muted-foreground tabular-nums">
          {running
            ? snapshot.visible && snapshot.currentAngle !== null
              ? `${snapshot.phaseLabel} · ${Math.round(snapshot.currentAngle)}°`
              : "Waiting for a clear view"
            : "Not tracking"}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Last rep range of motion</span>
          <span className="font-medium tabular-nums">{lastRep ? `${lastRep.romScore}%` : "—"}</span>
        </div>
        <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${lastRep?.romScore ?? 0}%` }}
          />
        </div>
        {lastRep && (
          <p className="text-xs text-muted-foreground tabular-nums">
            Lowering {formatSeconds(lastRep.tempoMs.eccentric)} · Lifting{" "}
            {formatSeconds(lastRep.tempoMs.concentric)}
          </p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div className="col-span-2">
          <dt className="text-muted-foreground">Form cue</dt>
          <dd className="font-medium">
            {running && snapshot.cue ? snapshot.cue : (lastRep?.flags[0] ?? "—")}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted-foreground">Avg range of motion</dt>
          <dd className="font-medium tabular-nums">
            {snapshot.avgRomScore === null ? "—" : `${snapshot.avgRomScore}%`}
          </dd>
        </div>
      </dl>

      {!compact && snapshot.flagSummary.length > 0 && (
        <div className="text-sm">
          <p className="text-muted-foreground">Form notes this set</p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {snapshot.flagSummary.map((f) => (
              <li key={f.id} className="tabular-nums">
                {f.message} <span className="text-muted-foreground">×{f.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
