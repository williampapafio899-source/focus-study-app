import { FaceLandmarker, FilesetResolver } from '../../node_modules/@mediapipe/tasks-vision/vision_bundle.mjs';
import { estimateGaze } from './gaze-estimator.js';

const NOSE = 1;
const LEFT_EYE = 33;
const RIGHT_EYE = 263;
const FOREHEAD = 10;
const CHIN = 152;
const LEFT_EYE_TOP = 159;
const LEFT_EYE_BOTTOM = 145;
const RIGHT_EYE_TOP = 386;
const RIGHT_EYE_BOTTOM = 374;

function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

export function estimateOrientation(landmarks) {
  const nose = landmarks[NOSE];
  const leftEye = landmarks[LEFT_EYE];
  const rightEye = landmarks[RIGHT_EYE];
  const forehead = landmarks[FOREHEAD];
  const chin = landmarks[CHIN];
  const eyeLidPoints = [landmarks[LEFT_EYE_TOP], landmarks[LEFT_EYE_BOTTOM], landmarks[RIGHT_EYE_TOP], landmarks[RIGHT_EYE_BOTTOM]];
  if (!nose || !leftEye || !rightEye || !forehead || !chin || eyeLidPoints.some((point) => !point)) return { focused: false, confidence: 0, reason: 'insufficient-landmarks' };
  const eyeMidX = (leftEye.x + rightEye.x) / 2;
  const eyeSpan = Math.max(distance(leftEye, rightEye), 0.001);
  const yaw = Math.abs(nose.x - eyeMidX) / eyeSpan;
  const faceHeight = Math.max(distance(forehead, chin), 0.001);
  const pitch = Math.abs(nose.y - (forehead.y + faceHeight * 0.47)) / faceHeight;
  const leftOpenness = Math.abs(landmarks[LEFT_EYE_TOP].y - landmarks[LEFT_EYE_BOTTOM].y) / eyeSpan;
  const rightOpenness = Math.abs(landmarks[RIGHT_EYE_TOP].y - landmarks[RIGHT_EYE_BOTTOM].y) / eyeSpan;
  const eyeOpenness = (leftOpenness + rightOpenness) / 2;
  const focused = yaw < 0.34 && pitch < 0.18 && eyeOpenness >= 0.08;
  const confidence = Math.max(0, Math.min(1, 1 - Math.max(yaw / 0.6, pitch / 0.32)));
  return { focused, confidence, reason: focused ? 'screen-facing-eyes-open' : eyeOpenness < 0.08 ? 'eyes-closed' : 'head-orientation' };
}

export async function startPresenceMonitor({ video, modelPath = './models/face_landmarker.task', wasmPath = './node_modules/@mediapipe/tasks-vision/wasm', onPresence, onGaze, onError }) {
  const vision = await FilesetResolver.forVisionTasks(wasmPath);
  const landmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numFaces: 1,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    outputFaceBlendshapes: true,
  });
  let running = true;
  let lastTimestamp = -1;
  const loop = () => {
    if (!running) return;
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      const timestamp = performance.now();
      if (timestamp > lastTimestamp) {
        lastTimestamp = timestamp;
        try {
          const result = landmarker.detectForVideo(video, timestamp);
          const landmarks = result.faceLandmarks?.[0];
          onPresence(landmarks ? estimateOrientation(landmarks) : { focused: false, confidence: 0, reason: 'no-face' });
          if (landmarks) onGaze?.(estimateGaze(landmarks), timestamp);
        } catch (error) { onError?.(error); }
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return () => { running = false; landmarker.close(); };
}
