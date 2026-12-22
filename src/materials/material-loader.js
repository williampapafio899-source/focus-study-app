export function materialKind(fileName = '') {
  const extension = fileName.toLowerCase().split('.').pop();
  if (extension === 'pdf') return 'pdf';
  if (extension === 'txt' || extension === 'md') return 'text';
  if (extension === 'html' || extension === 'htm') return 'html';
  return 'unsupported';
}

export async function readLocalText(file) {
  if (materialKind(file.name) !== 'text') throw new Error('Only text and Markdown files can be read as text');
  return file.text();
}
