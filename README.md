# Focus

Study timer that counts only the time you are at your screen, with 20 mood scenes and an optional AI study helper.

## Set up on your computer (Windows)

1. Install [Node.js](https://nodejs.org) (the LTS version) and [Git](https://git-scm.com/download/win).
2. Accept the invitation to this repository, then open PowerShell in the folder where you want it and run:

   ```powershell
   git clone https://github.com/williampapafio899-source/focus-study-app.git
   ```

3. Open the new `focus-study-app` folder and double-click **Start Focus.cmd**.

The first start downloads about 1 GB of parts and voice files, so it takes several minutes. After that it starts quickly.

**To get updates**, close Focus and double-click **Start Focus.cmd** again. It fetches the latest version by itself.

If you have an older copy of the Focus folder, keep it separate and use the new one. The large `dist-...` folders in it are old builds and are not needed.

## Turn on the AI helper

Without a key the helper gives sample answers. To turn it on, start a session, open a file, choose **Expand material**, click the chat icon, then the gear icon, and paste **your own** Claude API key from platform.claude.com. Each person uses their own key. Never put a key in a file here or send one in a message.

## Local development

```powershell
npm ci
npm run get:speech
npm start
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

The interface is plain JavaScript without a framework. The MediaPipe Tasks Vision package, WASM runtime, and face-landmarker model are stored locally so the vision path does not require a network connection at runtime.

The local vision signal is intentionally conservative: it detects a face and estimates screen-facing head orientation from landmarks. It is not biometric identification and does not claim precise point-of-gaze or comprehension measurement.
