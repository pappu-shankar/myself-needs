"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import type { CameraMovement } from "@/modules/health/contracts";
import { getMovementConfig, type MovementConfig } from "@/modules/health/client/pose/movements";
import { RepCounter, type RepCounterSnapshot } from "@/modules/health/client/pose/rep-counter";
import { readOverlayColors } from "@/modules/health/client/pose/overlay";
import { replayFileName } from "@/modules/health/client/pose/replay";
import type { SetRecording } from "./set-replay";
import {
  VIDEO_CONSTRAINTS,
  beginRecording,
  cameraErrorStatus,
  createSession,
  endRecording,
  endSession,
  errorText,
  readCameraSupport,
  readSpeechSupport,
  scheduleFrame,
  serverCameraSupport,
  serverSpeechSupport,
  subscribeNothing,
  type ActiveRecording,
  type LandmarkerModule,
  type Session,
  type Status,
} from "./rep-session";
import { repAnnouncement, targetPercent } from "./rep-format";
import { createFrameLoop } from "./frame-loop";
import { STATUS_MESSAGES } from "./status-messages";

export interface RepCounterResult {
  movement: CameraMovement;
  reps: number;
  avgRomScore: number | null;
  /** Distinct form cues seen during the set, most frequent first. */
  flags: string[];
}

export interface RepCounterOptions {
  defaultMovement?: CameraMovement;
  targetReps?: number;
  /** When given, "Use N reps" hands the count back and stops the camera. */
  onFinish?: (result: RepCounterResult) => void;
  voiceCoach?: boolean;
  autoFinish?: boolean;
}

/**
 * All the state and camera plumbing of the rep counter: webcam, pose model,
 * frame loop, voice coach, auto-log countdown and set recording. The panel
 * only renders what this returns.
 */
export function useRepCounter({
  defaultMovement = "squat",
  targetReps,
  onFinish,
  voiceCoach = false,
  autoFinish = false,
}: RepCounterOptions) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const counterRef = useRef<RepCounter | null>(null);
  const sessionRef = useRef<Session>(createSession());

  const support = useSyncExternalStore(subscribeNothing, readCameraSupport, serverCameraSupport);
  const speechSupported = useSyncExternalStore(
    subscribeNothing,
    readSpeechSupport,
    serverSpeechSupport,
  );
  const [voiceOn, setVoiceOn] = useState(voiceCoach);
  const [autoFinishOn, setAutoFinishOn] = useState(autoFinish);
  const [countdown, setCountdown] = useState<{ reps: number; remaining: number } | null>(null);
  const [replay, setReplay] = useState<SetRecording | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);
  const [movement, setMovement] = useState<CameraMovement>(defaultMovement);
  const [status, setStatus] = useState<Status>("idle");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [videoAspect, setVideoAspect] = useState(16 / 9);
  const [snapshot, setSnapshot] = useState<RepCounterSnapshot>(() =>
    new RepCounter({ movement: defaultMovement }).snapshot(),
  );

  // Unmount: camera off, loop cancelled, speech silenced, recording dropped,
  // WASM/GPU memory released.
  useEffect(() => {
    const session = sessionRef.current;
    session.disposed = false;
    return () => {
      session.disposed = true;
      endSession(session);
      if (session.replayUrl) URL.revokeObjectURL(session.replayUrl);
      session.replayUrl = null;
      void session.mod?.closeLandmarker();
    };
  }, []);

  // The frame loop reads the toggles from the session, not from React state.
  useEffect(() => {
    const session = sessionRef.current;
    session.voice = voiceOn && speechSupported;
    if (!session.voice) session.coach?.cancel();
  }, [voiceOn, speechSupported]);
  useEffect(() => {
    sessionRef.current.autoFinish = autoFinishOn && onFinish !== undefined;
  }, [autoFinishOn, onFinish]);

  const completeCountdown = useEffectEvent(() => finish());
  useEffect(() => {
    if (!countdown) return;
    const id = setTimeout(() => {
      if (countdown.remaining <= 1) completeCountdown();
      else setCountdown({ ...countdown, remaining: countdown.remaining - 1 });
    }, 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const config = getMovementConfig(movement);
  const running = status === "running";
  const busyStarting = status === "starting-camera" || status === "loading-model";
  const shownStatus: Status =
    status === "idle" && (support === "insecure" || support === "no-camera") ? support : status;
  const canStart = support === "ok" && !running && !busyStarting;

  function dropReplay() {
    const session = sessionRef.current;
    if (session.replayUrl) URL.revokeObjectURL(session.replayUrl);
    session.replayUrl = null;
    setReplay(null);
    setReplayOpen(false);
  }

  function keepRecording(recording: ActiveRecording) {
    const session = sessionRef.current;
    // MediaRecorder's stop event is async — the panel may be gone by now
    // (e.g. the workout closed it on "Use N reps").
    if (session.disposed || recording.chunks.length === 0) {
      recording.chunks.length = 0;
      return;
    }
    const blob = new Blob(recording.chunks, { type: recording.mimeType });
    recording.chunks.length = 0;
    if (session.replayUrl) URL.revokeObjectURL(session.replayUrl);
    const url = URL.createObjectURL(blob);
    session.replayUrl = url;
    setReplayOpen(false);
    setReplay({
      url,
      mimeType: recording.mimeType,
      fileName: replayFileName(recording.startedAt, recording.mimeType),
      durationMs: (recording.stoppedAt ?? performance.now()) - recording.t0,
      frames: recording.timeline.frames,
      repMarks: recording.repMarks,
      movement: recording.movement,
      capped: recording.capped,
    });
  }

  function restartRecording(config: MovementConfig) {
    const session = sessionRef.current;
    endRecording(session, false);
    if (session.stream && status === "running") beginRecording(session, config, keepRecording);
  }

  function cancelCountdown() {
    const session = sessionRef.current;
    session.autoDismissedAtReps = snapshot.reps;
    session.countdownReps = null;
    setCountdown(null);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }

  async function start() {
    const session = sessionRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const currentSupport = readCameraSupport();
    if (currentSupport !== "ok") {
      setStatus(currentSupport === "insecure" ? "insecure" : "no-camera");
      return;
    }

    endSession(session);
    dropReplay();
    setCountdown(null);
    session.autoDismissedAtReps = 0;
    const token = session.token;
    setErrorDetail(null);
    setStatus("starting-camera");

    // Model download/compile and the permission prompt run in parallel.
    const model = import("@/modules/health/client/pose/landmarker").then(async (mod) => {
      await mod.loadLandmarker();
      return mod;
    });
    model.catch(() => undefined); // awaited below; don't report it unhandled if the camera fails first

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(VIDEO_CONSTRAINTS);
    } catch (error) {
      if (session.token !== token) return;
      setStatus(cameraErrorStatus(error));
      setErrorDetail(errorText(error));
      return;
    }
    if (session.token !== token) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    session.stream = stream;
    session.video = video;
    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      // Muted inline playback is always allowed; a rejection here means Stop
      // was pressed mid-start, which the token check below handles.
    }
    if (session.token !== token) return;

    setStatus("loading-model");
    let mod: LandmarkerModule;
    try {
      mod = await model;
    } catch (error) {
      if (session.token !== token) return;
      endSession(session);
      setStatus("model-error");
      setErrorDetail(errorText(error));
      return;
    }
    if (session.token !== token) return;
    session.mod = mod;

    const syncSize = () => {
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (!width || !height || (canvas.width === width && canvas.height === height)) return;
      canvas.width = width;
      canvas.height = height;
      session.aspect = width / height;
      counterRef.current?.setAspectRatio(session.aspect);
      setVideoAspect(session.aspect);
    };
    syncSize();

    const counter = counterRef.current ?? new RepCounter({ movement, aspectRatio: session.aspect });
    counter.setAspectRatio(session.aspect);
    counterRef.current = counter;
    session.colors = readOverlayColors(canvas);
    session.reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    session.lastKey = "";
    const ctx = canvas.getContext("2d");

    const onFrame = createFrameLoop({
      session,
      token,
      video,
      mod,
      counterRef,
      ctx,
      syncSize,
      clearCanvas,
      onModelError: (detail) => {
        setStatus("model-error");
        setErrorDetail(detail);
      },
      setCountdown,
      publish: setSnapshot,
    });

    setStatus("running");
    beginRecording(session, counter.config, keepRecording);
    scheduleFrame(session, onFrame);
  }

  function stop() {
    const session = sessionRef.current;
    endRecording(session, true);
    endSession(session);
    clearCanvas();
    setCountdown(null);
    setStatus("idle");
  }

  function reset() {
    const counter = counterRef.current;
    const session = sessionRef.current;
    session.lastKey = "";
    session.autoDismissedAtReps = 0;
    session.countdownReps = null;
    setCountdown(null);
    if (running) restartRecording(counter?.config ?? getMovementConfig(movement));
    else dropReplay();
    if (counter) {
      counter.reset();
      setSnapshot(counter.snapshot());
    } else {
      setSnapshot(new RepCounter({ movement }).snapshot());
    }
  }

  function changeMovement(next: CameraMovement) {
    const session = sessionRef.current;
    const counter = new RepCounter({ movement: next, aspectRatio: session.aspect });
    counterRef.current = counter;
    session.lastKey = "";
    session.autoDismissedAtReps = 0;
    session.countdownReps = null;
    setCountdown(null);
    if (running) restartRecording(counter.config);
    setMovement(next);
    setSnapshot(counter.snapshot());
  }

  function finish() {
    setCountdown(null);
    onFinish?.({
      movement,
      reps: snapshot.reps,
      avgRomScore: snapshot.avgRomScore,
      flags: snapshot.flagSummary.map((f) => f.message),
    });
    stop();
  }

  const lastRep = snapshot.lastRep;
  const targetPct = targetPercent(snapshot.reps, targetReps);
  const targetReached = targetReps !== undefined && targetReps > 0 && snapshot.reps >= targetReps;
  const announcement = repAnnouncement(snapshot, targetReps);
  const statusMessage = shownStatus === "running" ? null : STATUS_MESSAGES[shownStatus];

  function changeAutoFinish(checked: boolean) {
    setAutoFinishOn(checked);
    if (!checked && countdown) cancelCountdown();
  }

  return {
    videoRef,
    canvasRef,
    movement,
    config,
    status,
    running,
    busyStarting,
    canStart,
    statusMessage,
    errorDetail,
    videoAspect,
    snapshot,
    lastRep,
    targetPct,
    targetReached,
    announcement,
    speechSupported,
    voiceOn,
    setVoiceOn,
    autoFinishOn,
    changeAutoFinish,
    countdown,
    cancelCountdown,
    replay,
    replayOpen,
    openReplay: () => setReplayOpen(true),
    dropReplay,
    start,
    stop,
    reset,
    finish,
    changeMovement,
  };
}
