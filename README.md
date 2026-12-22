# Focus

Offline-first Windows study-session prototype.

## Local development

```powershell
npm install
npm test
npm run check
npm run verify:offline
```

The current UI is a dependency-free browser prototype. The MediaPipe Tasks Vision package, WASM runtime, and face-landmarker model are stored locally so the vision path does not require a network connection at runtime.

The local vision signal is intentionally conservative: it detects a face and estimates screen-facing head orientation from landmarks. It is not biometric identification and does not claim precise point-of-gaze or comprehension measurement.
