# Focus — Project Brief

## Product summary

Focus is an offline-first Windows desktop application that helps learners complete genuine study sessions by combining a distraction-reduced study environment, a countdown timer, and local camera-based presence detection.

During a session, the application uses the device's standard RGB camera and on-device computer vision to determine whether the learner is looking toward the screen. The timer counts down while the learner is present and pauses when they look away for a configurable grace period. No camera frames, gaze data, or session history leave the device. The one exception to working offline is the optional study helper: when the learner connects their own AI account, their goal, messages, and any page or file they let it read are sent to the AI.

## Product promise

“A private study session that only counts the time you are actually present.”

## Primary audience

### Initial audience

University students who study with digital materials on Windows laptops or desktop computers.

### Broader audience

Any ready learner using digital materials: school students, adult learners, professionals, language learners, and independent researchers.

This broader audience requires simple onboarding, readable controls, clear explanations of camera behavior, keyboard accessibility, high-contrast support, and graceful operation for users who cannot or do not want to use gaze tracking.

## Problem

Learners often begin a study session with good intentions but lose time to social media, messaging, browsing, or passive screen presence. Existing blockers can restrict applications, but they do not distinguish between a running timer and meaningful presence at the screen. Privacy-sensitive users may also reject cloud-based monitoring.

## Goals

1. Provide a dependable, calm study workspace on Windows.
2. Prove that local screen-presence detection can control a study timer in real time.
3. Make privacy understandable: camera processing is local and the app works without an account or internet connection.
4. Establish an architecture that can later support allowlisted content, stronger Windows lockdown, accessibility options, and optional accountability features.
5. Make the core experience useful without requiring parental control or cloud services.

## Non-goals for Phase 1

- Full anti-cheat or biometric identity verification.
- Precise point-of-gaze tracking within a document.
- Emotion, productivity, or comprehension measurement.
- Cloud accounts, synchronization, analytics, or remote monitoring.
- Absolute prevention of every operating-system escape path.
- Mobile support.
- Network-wide filtering or router configuration.
- Parental controls.
- Payments or commercial distribution infrastructure.

## Core user journey

1. The learner opens Focus and sees a short explanation of local camera processing.
2. They choose a study duration and optionally select a local file or enter a study URL.
3. The app performs a camera and lighting check without saving frames.
4. The learner starts the session.
5. Focus displays the approved study surface, timer, and compact presence status.
6. While the learner is looking toward the screen, the timer counts down.
7. If the learner looks away or tracking becomes unavailable, Focus shows a non-alarming warning and pauses after the configured grace period.
8. The learner returns to the screen and resumes automatically or manually, according to session settings.
9. At completion, Focus displays counted focus time, paused time, and session completion status locally.

## Functional requirements

### Session setup

- Select duration using presets and a custom duration.
- Select a local study file or supported study surface.
- Preview camera availability and lighting quality.
- Explain what is detected and what is never stored.
- Offer a no-camera/manual timer mode for accessibility and camera refusal.

### Focus detection

- Use the standard RGB front-facing camera when available.
- Process frames locally on the device.
- Detect whether a face is present and oriented sufficiently toward the screen.
- Expose a simple state model: `focused`, `grace-period`, `paused`, `camera-unavailable`, and `session-complete`.
- Use smoothing and a configurable grace period to avoid pausing on natural blinks, brief glances, or detection jitter.
- Never claim to measure learning, comprehension, or exact eye contact.

### Timer

- Count down only during active focused time.
- Pause when the learner is absent beyond the grace period.
- Preserve elapsed and paused time across temporary UI errors.
- Prevent accidental reset during a running session.
- Provide clear state feedback without creating visual distraction.

### Privacy and local operation

- Work without an account and without internet access.
- Store settings and session summaries locally.
- Do not save camera frames, recordings, face embeddings, or raw gaze data.
- Show camera permission state and an always-available camera-off mode.
- Make all network-dependent features explicitly out of scope until a later consent-based phase.

### Study environment

Phase 1 should provide a controlled in-app surface rather than claiming full OS lockdown. The initial surface may be a local document viewer and/or a restricted webview only if it can operate safely offline. Full Windows shell masking and escape prevention are later milestones requiring explicit security review.

## Accessibility requirements

- Keyboard-first navigation and visible focus indicators.
- Scalable text and high-contrast-friendly color choices.
- Avoid color as the only indicator of focus state.
- Screen-reader labels for timer, camera status, and controls.
- Reduced-motion behavior.
- Manual timer mode when gaze tracking is unsuitable.
- Clear language that does not shame or diagnose the learner.
- Adjustable warning grace period and sensitivity where technically reliable.

## Safety and trust requirements

- Never make the app impossible to exit. Provide a clearly documented emergency exit and recovery path.
- Explain that gaze detection can be inaccurate due to lighting, glasses, camera position, disability, or device limitations.
- Avoid storing sensitive video-derived data.
- Make camera use visible and controllable through standard Windows permission settings.
- Do not market presence detection as proof of academic integrity.

## Success criteria for Phase 1

- A learner can complete a session entirely offline.
- The timer reliably pauses after sustained screen absence and resumes after return.
- Brief natural movements do not cause excessive false pauses.
- No camera frames or raw tracking data are written to disk.
- The app remains usable with camera disabled through manual mode.
- A test build can be installed and run on supported Windows hardware.

## Open risks

- RGB-camera gaze estimation is probabilistic and sensitive to lighting, posture, camera placement, glasses, and accessibility needs.
- Windows kiosk behavior cannot be made fully secure from a normal user-space application without OS-managed policies or elevated administration.
- In-app web access and allowlisting are security-sensitive and should not be treated as complete browser control.
- Electron-style applications may have memory and packaging overhead; the runtime should be selected after validating camera and computer-vision support.

## Product boundaries

Focus is a private study aid, not surveillance software, a parental monitoring service, or an academic-integrity system. The initial product should optimize for trust, control, and useful feedback rather than aggressive enforcement.

