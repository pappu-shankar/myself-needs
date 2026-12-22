# Offline behaviour, the service worker and the web worker

## What happens with no connection

- A small banner on every signed-in page says the device is offline (`src/components/shell/offline-banner.tsx`). A page already open keeps working for reading and for the calculators, which compute on the device.
- Opening a page while offline shows `public/offline.html` instead of the browser's error screen.
- A save that fails because the connection dropped keeps the page and the typed input. Forms use `useSafeActionState`; buttons and other client code use `useRunAction` or `callAction` (`src/test/action-calls.test.ts` checks it). Create forms declared `idempotent` don't save twice when a retry follows a save whose response was lost, and a save made after the session ended offers a sign-in in a new tab instead of leaving the page. See [system-design.md](./system-design.md#server-actions-and-pages-the-enforced-conventions).

## What the service worker stores

`public/sw.js` keeps only **public** files, in two caches:

| Cache | Holds | Why |
|---|---|---|
| `static-<version>` | `/_next/static/*` (hashed scripts, styles, fonts) and `/offline.html` | The app shell loads fast and the offline page always exists |
| `models-<version>` | `/models/*` (the on-device pose models, about 40 MB) | The camera rep counter and the photo editor work without a connection once used |

It **never stores a page, a data response, an API reply or a Server Action**. Pages hold private data, and a copy that outlives the sign-in would be readable on a shared device. Pages always go to the network; the offline page only appears when the network cannot be reached. `e2e/offline.spec.ts` checks every cached address against that list.

It is registered in production builds only (`service-worker-register.tsx`), with `updateViaCache: "none"`, so a new worker is fetched on every visit. To ship a change to the worker's rules, change `VERSION` in `public/sw.js`; old caches are deleted when the new worker activates.

`src/proxy.ts` already allows it: `worker-src 'self' blob:` in the content security policy, and `/sw.js` is answered with `Cache-Control: no-store`.

## The web worker

Recoloring a photo in the fashion editor loops over every pixel, on every colour change. `src/modules/fashion/client/recolor.worker.ts` does that off the main thread, and `recolorer.ts` talks to it:

- Each request carries both colours, so only the newest answer is drawn and older ones are dropped.
- The pixels are transferred, not copied.
- If a worker cannot be created (or it errors), the same function runs on the page, so the editor never depends on worker support.

## Not done on purpose

- Reading private pages offline. It would need an encrypted on-device copy of the vault that is cleared on sign-out; that is a separate piece of work.
- Queuing a save made offline to send later. A queued write could repeat or conflict (F-23).
- An install manifest. It needs app icons that do not exist yet.
