# Focus — Design Decisions

## Product character

Calm, trustworthy, focused, and quietly encouraging. The interface should feel like a dedicated study instrument rather than a surveillance dashboard or gamified productivity tool.

## Visual direction

- Warm near-white or deep charcoal surfaces depending on theme.
- One high-contrast accent for active focus state, with a separate accessible warning color.
- Large, legible timer as the primary visual anchor.
- Low visual density during a session.
- No feeds, badges, streak pressure, or decorative motion that competes with study material.

## Core screens

1. Welcome and privacy explanation.
2. Session setup.
3. Camera readiness check.
4. Active study session.
5. Paused / attention-needed state.
6. Session summary.
7. Settings, accessibility, and privacy controls.

## Active-session layout

- Main content area for the learner's study material.
- Persistent but compact timer.
- Small status indicator with both icon and text.
- Pause/end controls that remain accessible.
- Optional keyboard shortcut hints.

## Interaction principles

- Make the current state obvious in under one second.
- Explain interruptions without blame: “Focus paused because the camera could not confirm screen presence.”
- Separate “camera cannot detect” from “learner looked away.”
- Confirm destructive session actions.
- Keep setup short enough that it does not become another procrastination surface.

## Accessibility direction

- Support light and dark themes.
- Use system font sizing where possible.
- Maintain strong contrast and visible focus rings.
- Provide text alternatives for all camera-state feedback.
- Include manual mode as a first-class option, not a hidden fallback.

## Motion

Use only small state transitions: timer changes, status changes, and completion feedback. Respect reduced-motion preferences.

One exception, requested by the product owner: an animated study scene fills the empty space around the timer and study window. It is slow and gentle, never covers study material, naps while the timer is paused, and can be turned off from the scene picker.

The learner can pick from 20 mood scenes, the original study friends, or no scene. Rules for every mood scene:

- The side gutters carry the detail. The top centre stays quiet so the timer is easy to read.
- Each scene has its own place, palette, and movement, and an animal who studies too and naps when the timer pauses.
- Performance limit (`LIMIT` in `src/ui/worlds/stage.js`): 20 frames a second at most, and drawing may use at most a fifth of the app's main thread. A scene that breaks the limit slows itself down.
- Scenes are drawn in code. They load no image files and use no network.

## Study helper

Requested by the product owner. It answers questions, draws a roadmap, makes narrated lessons, helps inside study tabs, and holds voice calls.

- It appears only while study material fills the screen: a small round icon at the bottom right that opens the panel when clicked. The normal session screen shows only the scene.
- The panel's header is a strip of the learner's chosen scene, and Pip, the animal friend, is its face. Radii: panel 24px, cards 16px, controls 11px.
- Off by default. Without an AI account it gives clearly labelled sample answers and uses no internet.
- The key is encrypted by Windows and is only ever read in the main process. `electron/assistant.cjs` and `electron/media.cjs` are the only files that use the internet; `npm run verify:offline` checks this.
- Sent to the AI: the goal, messages, roadmap progress, and pages or files the learner allows. Never sent: camera data or voice recordings.
- It asks before using study tabs. It can open approved sites, read, scroll and highlight. It cannot click, type, sign in or submit.
- Every reply is counted against a monthly limit that the learner sets.
- Speech is recognised on the device with Whisper base. Replies are read aloud with Windows voices.
- Lessons play like a short film: a slow camera over a living mood scene, words and diagrams that build in step with the voice, and word-by-word captions. The first scene plays while the rest are being written.
- Optional fal.ai account: FLUX.2 klein paints a picture for each lesson scene, and Kokoro gives Pip a natural voice. It receives picture descriptions and the words Pip speaks, with storage turned off. Without it, lessons use the mood scenes and Windows voices. Both accounts share the one monthly limit.
