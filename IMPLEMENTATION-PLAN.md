# Focus — Phase 1 Technical Implementation Plan

## Phase 1 objective

Deliver a Windows desktop proof-of-product that validates the complete local loop:

`camera frame → face/screen-presence estimate → smoothed focus state → timer state → visible learner feedback`

The phase is successful when the loop is usable offline, testable, privacy-preserving, and tolerant of ordinary movement.

## Recommended technical direction

Use a Windows desktop shell with a web-based UI and a native/local computer-vision boundary. The exact shell should be selected after a short spike comparing Electron and Flutter against camera access, MediaPipe support, packaging size, and Windows permission behavior.

Recommended initial spike:

- TypeScript for UI and state logic.
- React for the desktop interface.
- MediaPipe Tasks Vision or an equivalent maintained on-device face-landmark solution.
- Local persistence using SQLite or a small structured local store.
- A desktop bridge that exposes camera status and vision results without exposing arbitrary filesystem or shell access to the UI.

The implementation must keep the vision adapter replaceable so the product is not coupled to one SDK or one gaze-estimation technique.

## Proposed module boundaries

```text
app/
  presentation/       setup, session, summary, settings UI
  session/            timer state machine and session orchestration
  vision/             camera capture, landmark adapter, focus estimator
  privacy/            permission state, retention policy, offline guardrails
  persistence/        local settings and session summaries
  platform/           Windows integration and safe exit behavior
```

## State model

```text
idle
  → preparing
  → focused
  → grace-period
  → paused
  → focused
  → completed
```

Exceptional states:

```text
camera-unavailable
vision-initialization-failed
permission-denied
manual-mode
```

The timer must derive its counted duration from explicit state transitions, not from UI rendering frequency.

## Focus estimation behavior

Phase 1 should use a conservative presence heuristic rather than promising precise gaze tracking:

1. Capture frames locally at a bounded rate.
2. Detect a face and relevant landmarks.
3. Estimate whether head orientation and eye-region geometry are consistent with looking toward the screen.
4. Smooth results across a short rolling window.
5. Enter `grace-period` on uncertain or absent detection.
6. Enter `paused` only after sustained absence.
7. Resume when confidence is stable again.

The estimator should return confidence and diagnostic reason internally, while the UI exposes plain-language states.

## Privacy architecture

- Camera frames remain in memory and are discarded after processing.
- No camera frame, landmark array, embedding, or raw confidence stream is persisted.
- Session summaries contain only user-approved local metrics such as planned duration, focused duration, paused duration, and completion time.
- Network access is not required for core operation.
- Dependencies should be bundled or installed locally; avoid runtime telemetry.
- Add automated checks that fail if vision output is written to persistence APIs.

## Milestones

### 1. Project foundation

- Create the Windows desktop project.
- Add TypeScript/React UI shell.
- Establish linting, formatting, unit test, and packaging commands.
- Document supported Windows versions and camera assumptions.

Acceptance: app opens to a functional welcome screen and runs without network access.

### 2. Timer state machine

- Implement deterministic timer logic independent of the UI.
- Add unit tests for focus, grace-period, pause, resume, reset protection, and completion.

Acceptance: fake focus events produce exact expected counted and paused durations.

### 3. Camera and vision spike

- Request camera permission.
- Show a local camera readiness preview without recording.
- Integrate the selected landmark/face detector.
- Measure performance and detection behavior on representative devices.

Acceptance: camera frames are processed locally, no frame files are created, and diagnostics distinguish no camera, no face, and uncertain orientation.

### 4. Focus-to-timer integration

- Connect the estimator to the timer state machine.
- Add smoothing and configurable grace-period behavior.
- Add clear active, warning, and paused states.
- Add manual mode.

Acceptance: a user can complete a short offline session and understand every timer transition.

### 5. Session persistence and summary

- Store settings and aggregate session summaries locally.
- Add session completion screen.
- Add privacy settings and data-clear action.

Acceptance: restarting the app does not reveal camera data, while approved summaries remain available.

### 6. Windows packaging and test pass

- Produce an installable test build.
- Test camera permission denial, device sleep/wake, monitor changes, window resizing, and offline startup.
- Test keyboard navigation and manual mode.

Acceptance: a clean Windows machine can install and run the MVP with documented setup steps.

## Verification strategy

- Unit tests for timer and state transitions.
- Vision adapter tests using synthetic or consented local test fixtures; do not commit personal camera recordings.
- Manual test matrix across lighting, glasses, camera positions, head movement, and multiple monitors.
- Filesystem audit during sessions to verify no images or raw tracking artifacts are created.
- Offline test with network disabled.
- Accessibility smoke test using keyboard navigation, Windows display scaling, and a screen reader where available.

## Deferred phases

### Phase 2 — Study environment

Status: substantially implemented. Focus supports local text/Markdown/PDF materials, an in-app fullscreen focus mode, local settings/history, and an HTTPS educational webview with domain, redirect, and new-window checks. Remaining work is adversarial testing against real sites and richer document rendering.

### Phase 3 — Windows enforcement

Investigate Windows Assigned Access, Shell Launcher, family-safety controls, and administrator-managed policies. Do not describe a normal desktop overlay as unbreakable kiosk security.

Status: app-level focus mode implemented; system-level policy prepared but not applied in this environment. Focus includes Shell Launcher XML generation, administrator guidance, and a read-only kiosk readiness preflight (`scripts/Test-FocusKioskReadiness.ps1`). The current machine is Windows 11 Home and not elevated, which cannot validate Shell Launcher. A supported Enterprise/Education test device and elevated administrator account are required for policy application and breakout testing.

### Phase 4 — Optional web allowlisting

Status: foundation implemented. Core validation is HTTPS-only and rejects lookalike domains; Electron webview navigation, redirects, and new windows are checked. Remaining work: site compatibility and adversarial navigation tests.

### Phase 5 — Optional accountability features

Local profiles, exportable reports, and parent/mentor workflows only with explicit consent and privacy review.

### Phase 6 — Eye-gaze refinement

Status: iris signal, fixation/saccade signal, and calibration primitive implemented locally. Remaining work: user-facing multi-point calibration, hardware matrix testing, and careful threshold tuning. These signals must remain engagement estimates, not claims of comprehension or brain activity.

## Initial acceptance checklist

- [ ] Starts offline.
- [ ] Explains camera processing clearly.
- [ ] Runs without an account.
- [ ] Supports camera permission denial.
- [ ] Counts only active focus time.
- [ ] Pauses after sustained screen absence.
- [ ] Does not save camera frames or raw vision data.
- [ ] Has a safe exit path.
- [ ] Supports keyboard navigation and readable scaling.
- [ ] Produces a repeatable Windows test build.

