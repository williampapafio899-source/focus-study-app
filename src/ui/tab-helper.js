// What the study helper may do with study tabs: open approved pages, read, scroll and highlight. It cannot click,
// type or submit. The main process still blocks every site that is not approved.
const READ = `(() => { const root = document.querySelector('main, article, [role=main]') || document.body; const all = (root?.innerText || '').trim(); const reach = Math.max(1, document.documentElement.scrollHeight); const from = all.length > 11000 ? Math.min(all.length - 11000, Math.max(0, Math.floor(all.length * (scrollY / reach)) - 1500)) : 0; return { title: document.title, url: location.href, part: from > 0 || all.length > 11000, text: all.slice(from, from + 11000) }; })()`;
const SCROLL = { up: 'scrollBy({ top: -innerHeight * 0.8, behavior: "smooth" })', down: 'scrollBy({ top: innerHeight * 0.8, behavior: "smooth" })', top: 'scrollTo({ top: 0, behavior: "smooth" })' };

// Finds words across formatting and highlights them without changing the page.
export function pointScript(text) {
  return `(() => { const tidy = (s) => s.toLowerCase().replace(/[\\u2018\\u2019]/g, "'").replace(/[\\u201c\\u201d]/g, '"').replace(/\\s/g, ' ');
    const want = tidy(${JSON.stringify(text)}).trim().replace(/ +/g, ' '); const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let all = ''; const map = [];
    for (let node; (node = walk.nextNode());) { const box = node.parentElement; if (!box || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(box.tagName) || !box.checkVisibility()) continue; const s = tidy(node.data); for (let i = 0; i < s.length; i += 1) { if (s[i] === ' ' && all.endsWith(' ')) continue; all += s[i]; map.push([node, i]); } }
    const at = want ? all.indexOf(want) : -1; if (at < 0) return false; const [a, i] = map[at]; const [b, j] = map[at + want.length - 1]; const range = new Range(); range.setStart(a, i); range.setEnd(b, j + 1);
    if (!document.getElementById('focus-helper-mark')) { const css = document.createElement('style'); css.id = 'focus-helper-mark'; css.textContent = '::highlight(focus-helper) { background-color: #ffe08a; color: #17212b; }'; document.head.append(css); }
    CSS.highlights.set('focus-helper', new Highlight(range)); a.parentElement.scrollIntoView({ block: 'center', behavior: 'smooth' }); return true; })()`;
}

function loaded(view) {
  return new Promise((resolve) => {
    const end = () => { clearTimeout(timer); view.removeEventListener('did-stop-loading', end); resolve(); };
    const timer = setTimeout(end, 15000); view.addEventListener('did-stop-loading', end);
  });
}

export function createTabHelper({ tabs, isAllowed, confirm }) {
  let allowed = false;
  const run = async ({ action, input }) => {
    if (action === 'open_page') {
      if (input.url && !isAllowed(input.url)) return { ok: false, text: 'That site is not on the approved list. The student can add education sites on the first screen. Try another source.' };
      const view = tabs.open(input.url || `https://www.google.com/search?q=${encodeURIComponent(input.search)}`, (input.search ? `Search: ${input.search}` : new URL(input.url).hostname.replace(/^www\./, '')).slice(0, 26));
      if (!view) return { ok: false, text: 'All 3 study tabs are in use by files. Ask the student to close one.' };
      await loaded(view); return { ok: true, text: `Opened "${view.getTitle()}" at ${view.getURL()}.` };
    }
    const view = tabs.active();
    if (!view) return { ok: false, text: 'No study tab is open.' };
    if (view.tagName === 'PRE') return action === 'read_page' ? { ok: true, text: view.textContent.slice(0, 11000) } : { ok: false, text: 'That only works on web pages.' };
    if (view.tagName !== 'WEBVIEW') {
      if (action !== 'read_page') return { ok: false, text: 'A PDF cannot be scrolled or highlighted from here. Refer to page numbers instead.' };
      return view.studyFile ? { ok: true, text: view.studyFile.name.slice(0, 120), pdf: new Uint8Array(await view.studyFile.arrayBuffer()) } : { ok: false, text: 'That file could not be read.' };
    }
    if (action === 'read_page') { const page = await view.executeJavaScript(READ); return { ok: true, text: `${page.title}\n${page.url}\n${page.part ? '(Only the part near where the student is reading.)\n' : ''}\n${page.text}` }; }
    if (action === 'point_at') return await view.executeJavaScript(pointScript(input.text)) ? { ok: true, text: 'Highlighted and scrolled into view.' } : { ok: false, text: 'Those exact words are not on the page. Copy a shorter piece from read_page.' };
    if (action === 'scroll_page') { await view.executeJavaScript(`${SCROLL[input.direction]}; true`); return { ok: true, text: 'Scrolled.' }; }
    return { ok: false, text: 'Unknown action.' };
  };
  return {
    reset() { allowed = false; },
    async handle(request) {
      if (!allowed) allowed = await confirm();
      if (!allowed) return { ok: false, text: 'The student said no to using their tabs for now. Answer without them.' };
      try { return await run(request); } catch { return { ok: false, text: 'The page did not respond.' }; }
    },
  };
}
