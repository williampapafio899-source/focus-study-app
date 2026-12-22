// Turns a reply into simple blocks. Everything becomes plain text nodes, so a reply can never add HTML or links.
export function parseInline(text) {
  const parts = [];
  const pattern = /\*\*([^*\n]+)\*\*|`([^`\n]+)`/g;
  let from = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > from) parts.push({ kind: 'text', text: text.slice(from, match.index) });
    parts.push(match[1] ? { kind: 'strong', text: match[1] } : { kind: 'code', text: match[2] });
    from = match.index + match[0].length;
  }
  if (from < text.length) parts.push({ kind: 'text', text: text.slice(from) });
  return parts;
}

export function parseReply(source) {
  const blocks = []; let code = null; let open = null;
  const close = () => { open = null; };
  for (const line of source.replace(/\r/g, '').split('\n')) {
    if (/^\s*```/.test(line)) { if (code) code = null; else { close(); code = { kind: 'pre', text: '' }; blocks.push(code); } continue; }
    if (code) { code.text += (code.text ? '\n' : '') + line; continue; }
    if (!line.trim()) { if (open?.kind === 'p') close(); else if (open) open.gap = true; continue; }
    const heading = line.match(/^#{1,6}\s+(.+)/); const bullet = line.match(/^\s*[-*]\s+(.+)/); const number = line.match(/^\s*(\d+)[.)]\s+(.+)/);
    if (heading) { close(); blocks.push({ kind: 'h', text: heading[1] }); continue; }
    if (bullet || number) {
      const kind = bullet ? 'ul' : 'ol';
      if (open?.kind !== kind) { open = { kind, items: [], start: number ? Number(number[1]) : 1 }; blocks.push(open); }
      open.items.push(bullet ? bullet[1] : number[2]); open.gap = false; continue;
    }
    if (open?.items && !open.gap) { open.items[open.items.length - 1] += ` ${line.trim()}`; continue; }
    if (open?.kind !== 'p') { open = { kind: 'p', text: '' }; blocks.push(open); }
    open.text += (open.text ? '\n' : '') + line.trim();
  }
  return blocks;
}

export function renderReply(doc, target, source) {
  const inline = (el, text) => { for (const part of parseInline(text)) { if (part.kind === 'text') el.append(part.text); else { const child = doc.createElement(part.kind); child.textContent = part.text; el.append(child); } } return el; };
  target.replaceChildren(...parseReply(source).map((block) => {
    if (block.kind === 'pre') { const pre = doc.createElement('pre'); pre.tabIndex = 0; pre.textContent = block.text; return pre; }
    if (block.items) { const list = doc.createElement(block.kind); if (block.kind === 'ol') list.start = block.start; list.append(...block.items.map((item) => inline(doc.createElement('li'), item))); return list; }
    return inline(doc.createElement(block.kind === 'h' ? 'h3' : 'p'), block.text);
  }));
}
