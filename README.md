# Focus

Offline-first Windows study-session prototype.

## Local development

```powershell
npm install
npm test
npm run check
npm run verify:offline
```

## Study helper

The helper is off until you open its settings in the app and paste your own Claude API key. Voice calls need the speech files, about 80 MB, which are not stored in git:

```powershell
npm run get:speech
```

See "Study helper" in `DESIGN-DECISIONS.md` for what it sends and what stays on the device.

The current UI is a dependency-free browser prototype. The MediaPipe Tasks Vision package, WASM runtime, and face-landmarker model are stored locally so the vision path does not require a network connection at runtime.

The local vision signal is intentionally conservative: it detects a face and estimates screen-facing head orientation from landmarks. It is not biometric identification and does not claim precise point-of-gaze or comprehension measurement.
