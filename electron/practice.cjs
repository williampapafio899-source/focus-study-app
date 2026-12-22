const { PRACTICE_LESSON } = require('./lesson.cjs');

// Sample replies for trying the panel before an AI account is connected. Nothing here uses the internet.
const SHARES = [
  ['Write down what you know', 'List everything you remember about the topic without looking, then circle the gaps.', 0.12],
  ['Learn the main idea', 'Read or watch one good explanation and note the idea in your own words.', 0.28],
  ['Follow one full example', 'Work through a solved example and say why each line happens.', 0.22],
  ['Solve one without notes', 'Close your material and try a similar problem from start to finish.', 0.26],
  ['Explain it out loud', 'Teach it to an imaginary friend. Wherever you get stuck is what to review.', 0.12],
];

function practiceRoadmap(goal, minutes) {
  return { title: goal || 'Your study session', steps: SHARES.map(([title, detail, share]) => ({ title, detail, minutes: Math.max(1, Math.round(minutes * share)) })) };
}

async function practiceReply({ text, goal, minutes, emit, signal, delay }) {
  const wantsMap = /road ?map|\bplan\b|\bsteps\b/i.test(text);
  const wantsLesson = !wantsMap && /video|lesson/i.test(text);
  const topic = goal ? `"${goal}"` : 'your goal';
  const answer = wantsMap
    ? 'Here is a **sample roadmap** that fits your session. Tick each step as you finish it. Once the AI is connected, the steps will be written for your exact topic.'
    : wantsLesson ? 'Here is a **sample lesson** about remembering what you study. Once the AI is connected, lessons will be about whatever you ask for.'
    : `This is a **sample answer**, so I can't explain ${topic} yet. Once the AI is connected, I will:\n\n- answer what you actually asked\n- show a small example\n- check you understood with one question\n\nYou can still ask me for a sample roadmap or a sample lesson now.`;
  if (wantsMap) emit({ type: 'roadmap', roadmap: practiceRoadmap(goal, minutes) });
  if (wantsLesson) {
    emit({ type: 'lesson-start', id: 'sample', title: PRACTICE_LESSON.title });
    for (const scene of PRACTICE_LESSON.scenes) emit({ type: 'lesson-scene', id: 'sample', scene });
    emit({ type: 'lesson-end', id: 'sample', problem: null });
  }
  for (const delta of answer.match(/\S+\s*/g)) {
    if (signal.aborted) return;
    emit({ type: 'text', delta });
    await new Promise((resolve) => { setTimeout(resolve, delay); });
  }
}

module.exports = { practiceReply, practiceRoadmap };
