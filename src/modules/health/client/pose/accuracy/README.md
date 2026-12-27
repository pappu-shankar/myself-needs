# Rep counter accuracy

`rep-accuracy.test.ts` replays labelled clips through the real `RepCounter` and compares the count with the label. It prints a table of the count error for each clip and fails when a clip is off by more than its tolerance:

| Clip kind | Tolerance | Meaning |
|---|---|---|
| `clean` | 0 | Exact landmarks; the count must match exactly. |
| `noisy` | ±1 | Jitter, dropped frames, occlusion. Every real recording is `noisy`. |

The tolerances live in `labelled-clip.ts` (`CLEAN_TOLERANCE`, `NOISY_TOLERANCE`).

## The clips

- `synthetic-clips.ts` builds one clean and one noisy clip for every camera movement from the stick figures in `../test-poses.ts`. Each set has 6 full reps of varying depth and tempo, a setup hold, a rest, one rep paused at the turnaround, a fidget at the start position (halfway to `startAt`) and a near-miss half-rep. The fidget and the half-rep must not count. The noisy clip adds landmark jitter, visibility wobble, frame-time jitter, about 3 % dropped detections and a 300 ms occlusion. All of it comes from a seeded generator, so every run gets the same clips.
- `recorded/*.json` holds real clips. The test loads every `.json` file in that folder. It is empty for now.

## Adding a real recorded clip

A clip is a `LabelledClip` (see `labelled-clip.ts`) saved as JSON. Its `frames` use the timeline format that the set replay already records (`PoseTimeline` in `../replay.ts`): `{ t, side, points }` per frame, where `points` is `[index, x, y, visibility, …]` for the movement's key joints, or `null` when nobody was detected.

1. Start a dev server against the test vault, never `data/`: `APP_DATA_DIR=data-dev pnpm dev`.
2. On the gym camera page, choose the movement, turn on set replay and record one set.
3. Copy the timeline. In the browser devtools, set a breakpoint in `src/app/(protected)/health/gym/_components/camera/use-rep-counter.ts` where `recording.timeline.frames` is handed to the replay, then run `copy(JSON.stringify(recording.timeline.frames))` in the console.
4. Watch the replay video and count the reps by eye. Count only reps you would log; a half-rep is not a rep.
5. Save `recorded/<movement>-<short-description>.json`:

   ```json
   {
     "name": "squat (recorded, side view, phone at hip height)",
     "movement": "squat",
     "expectedReps": 8,
     "kind": "noisy",
     "aspectRatio": 1.7778,
     "source": "Recorded in data-dev, Pixel 7 rear camera, 2026-12",
     "frames": [ ... ]
   }
   ```

   `aspectRatio` is the video's width divided by its height (16 / 9 for most phone landscape video). The counter needs it to measure angles on square pixels.
6. Run `pnpm test accuracy`. If the clip fails, decide whether the label or the counter is wrong. Change the thresholds in `../movement-configs-*.ts` only with several clips that agree.

A clip holds body landmarks only, with no video or image. It is still a recording of a person, so commit only clips of people who agreed to share them.

## Recording plan (F-62)

Aim for at least 3 real clips per movement before trusting or tuning a threshold:

| Vary | Cover |
|---|---|
| View | side and front (the camera page's own guidance first) |
| Distance | whole body in frame, and close enough that feet or hands touch the edge |
| Tempo | normal, slow eccentric, fast reps |
| Set shape | a rest mid-set, one partial rep you would not log |
| Light | daylight and indoor evening light |

Record in `data-dev` only, label by eye from the replay, and keep the file name descriptive (`squat-side-slow.json`). F-62 stays open until each camera movement has its clips.
