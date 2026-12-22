# Vendored MediaPipe models

The files in this folder are served at `/models/` so the camera features (gym rep counter, fashion live recolor) make no network call at runtime. They are not committed. `scripts/fetch-fashion-models.sh` copies the WASM runtime from `node_modules/@mediapipe/tasks-vision/wasm` and downloads the two models from the URLs below. Only this file is committed.

`src/test/model-files.test.ts` recomputes the SHA-256 of every file listed here and fails on a mismatch. It also fails on an unlisted file in this folder and on a download URL in the fetch script that does not appear here. When this folder is absent, as on a fresh checkout or in CI, the model checks are skipped, but the WASM checksums are still compared with `node_modules`. After a deliberate upgrade, update the version, source and SHA-256 here in the same change.

Recorded 2026-12-22. The two model hashes were checked against a fresh download from the URLs below, and the WASM hashes against `@mediapipe/tasks-vision` 1.0.1 in `node_modules`.

## Models

| File | Used by | Source | Version | Licence | SHA-256 |
|---|---|---|---|---|---|
| `pose_landmarker_lite.task` | `health/client/pose/landmarker.ts`, `fashion/client/pose-segmentation.ts` | https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task | Pose Landmarker lite, float16, model version 1. The bundle holds `pose_detector.tflite` (BlazePose detector, 2021-10-18) and `pose_landmarks_detector.tflite` (BlazePose GHUM 39-keypoint lite, 2021-07-02), both dated 2023-04-27 in the archive. | Apache-2.0 (MediaPipe model card) | `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a` |
| `selfie_segmentation.tflite` | `fashion/client/pose-segmentation.ts` | https://storage.googleapis.com/mediapipe-assets/selfie_segmentation.tflite | Selfie segmentation, 256×256, build `selfiesegmentation_mlkit-256x256-2021_01_19-v1215` (from the file's metadata) | Apache-2.0 (MediaPipe model card) | `9ee168ec7c8f2a16c56fe8e1cfbc514974cbbb7e434051b455635f1bd1462f5c` |

## WASM runtime

These are copied unchanged from `@mediapipe/tasks-vision` 1.0.1 (`package.json` pins `^1.0.1`). The package's `package.json` declares `"license": "Apache-2.0"`; the package ships no separate LICENSE file.

| File | Used by | Source | Version | Licence | SHA-256 |
|---|---|---|---|---|---|
| `wasm/vision_wasm_internal.js` | both camera features | `node_modules/@mediapipe/tasks-vision/wasm` | tasks-vision 1.0.1 | Apache-2.0 | `e170ee67dd4e16c1a6fcd8840a206687e5a59b22c20e4a902bc445b095454d73` |
| `wasm/vision_wasm_internal.wasm` | both camera features | `node_modules/@mediapipe/tasks-vision/wasm` | tasks-vision 1.0.1 | Apache-2.0 | `8da277a733926eacd0474b8704b36742d6ec3231c57a860c5b889dff8f1df886` |
| `wasm/vision_wasm_module_internal.js` | both camera features | `node_modules/@mediapipe/tasks-vision/wasm` | tasks-vision 1.0.1 | Apache-2.0 | `da8934057f147b622e82cfb4c0dbd85461c598e268588b5a8ba9ca963a8ff82d` |
| `wasm/vision_wasm_module_internal.wasm` | both camera features | `node_modules/@mediapipe/tasks-vision/wasm` | tasks-vision 1.0.1 | Apache-2.0 | `2dabd8e23c60984628beb7bb338764c81a08e6837145273f59578684b5d53c1b` |
| `wasm/vision_wasm_nosimd_internal.js` | both camera features | `node_modules/@mediapipe/tasks-vision/wasm` | tasks-vision 1.0.1 | Apache-2.0 | `e81d715a3d42cc3373602eb2f7aff795d164934db680e32496b65dab537f9658` |
| `wasm/vision_wasm_nosimd_internal.wasm` | both camera features | `node_modules/@mediapipe/tasks-vision/wasm` | tasks-vision 1.0.1 | Apache-2.0 | `a28483cd42e74e855bf5ebdb6b40d9b66a5b49e35e95020bc97669e6822a3192` |

## Licence note

The model files contain no licence text. The Apache-2.0 entries for the two models come from Google's published MediaPipe model cards (Pose Landmarker / BlazePose GHUM, and Selfie Segmentation). They were not checked against a file shipped with the models. Recheck the model card before you swap a model.
