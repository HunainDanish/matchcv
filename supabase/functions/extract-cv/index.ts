// Turn an uploaded PDF or Word CV into plain text. Nothing is stored.
import { extractText, getDocumentProxy } from 'npm:unpdf';
import { unzipSync, strFromU8 } from 'npm:fflate';

import { cors, fail, json } from '../_shared/http.ts';

const MAX_BYTES = 5 * 1024 * 1024;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** A .docx is a zip; its text lives in word/document.xml as <w:t> runs inside <w:p> paragraphs. */
function docxText(bytes: Uint8Array) {
  const files = unzipSync(bytes, { filter: (f) => f.name === 'word/document.xml' });
  const xml = files['word/document.xml'];
  if (!xml) throw new Error('not a docx');
  return strFromU8(xml)
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<w:br[^>]*\/>|<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTITIES[e])
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('Use POST.', 405);

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get('file');
    if (f instanceof File) file = f;
  } catch {
    return fail('Send the CV as a file upload.');
  }
  if (!file) return fail('No file was sent. Pick a PDF or Word file.');
  if (file.size > MAX_BYTES) return fail('That file is over 5 MB. Export a smaller PDF and try again.', 413);

  const name = file.name.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());

  try {
    let text = '';
    if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
      const pdf = await getDocumentProxy(bytes);
      text = (await extractText(pdf, { mergePages: true })).text as string;
    } else if (name.endsWith('.docx') || file.type.includes('wordprocessingml')) {
      text = docxText(bytes);
    } else if (name.endsWith('.doc')) {
      return fail('Old .doc files are not supported. Save it as .docx or PDF and try again.', 415);
    } else {
      return fail('Pick a PDF or Word (.docx) file.', 415);
    }
    text = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return json({ text });
  } catch (e) {
    console.error('extract failed', e);
    return fail("Couldn't read that file. If it's password-protected or damaged, paste the text instead.", 422);
  }
});
