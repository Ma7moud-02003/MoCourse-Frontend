import { Component, computed, input } from '@angular/core';

// One piece of a paragraph: ordinary text, or `code` written between two backticks.
export interface InlinePiece {
  kind: 'text' | 'code';
  text: string;
}

// One block of the text: a paragraph, or a fenced code block.
export interface RichBlock {
  kind: 'para' | 'code';
  pieces: InlinePiece[];
  lang: string;
  code: string;
}

// A paragraph is split on `code` so the code can be taken out of the Arabic direction.
function inlinePieces(text: string): InlinePiece[] {
  const pieces: InlinePiece[] = [];
  for (const piece of text.split(/(`[^`\n]+`)/g)) {
    if (!piece) continue;
    const isCode = piece.length > 2 && piece.startsWith('`') && piece.endsWith('`');
    pieces.push(isCode ? { kind: 'code', text: piece.slice(1, -1) } : { kind: 'text', text: piece });
  }
  return pieces;
}

function paragraphs(raw: string): RichBlock[] {
  return raw
    .split(/\n[ \t]*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => ({ kind: 'para', pieces: inlinePieces(part), lang: '', code: '' }));
}

// Read the fence that starts at `from` (the index of the first ```):
// the language written after the fence, the code inside it, and where it ends.
function readFence(text: string, from: number) {
  const bodyStart = from + 3;
  const lineEnd = text.indexOf('\n', bodyStart);
  const firstClose = text.indexOf('```', bodyStart);

  // ```code``` on one line: no language, the code sits between the two fences.
  if (lineEnd === -1 || (firstClose !== -1 && firstClose < lineEnd)) {
    const end = firstClose === -1 ? text.length : firstClose;
    return {
      lang: '',
      code: text.slice(bodyStart, end),
      end: firstClose === -1 ? text.length : firstClose + 3,
    };
  }

  // ```language, then a new line, then the code, then a closing fence.
  const lang = text.slice(bodyStart, lineEnd).trim().split(/\s+/)[0] ?? '';
  const close = text.indexOf('```', lineEnd + 1);
  const end = close === -1 ? text.length : close;
  return { lang, code: text.slice(lineEnd + 1, end), end: close === -1 ? text.length : close + 3 };
}

// The whole text as blocks, so a code block can be drawn left to right
// while the Arabic around it stays right to left.
export function richBlocks(raw: string | null | undefined): RichBlock[] {
  const text = (raw ?? '').replace(/\r\n/g, '\n');
  const blocks: RichBlock[] = [];
  let rest = 0;
  let fence = text.indexOf('```');

  while (fence !== -1) {
    blocks.push(...paragraphs(text.slice(rest, fence)));
    const read = readFence(text, fence);
    blocks.push({ kind: 'code', pieces: [], lang: read.lang, code: read.code.replace(/\s+$/, '') });
    rest = read.end;
    fence = text.indexOf('```', rest);
  }

  blocks.push(...paragraphs(text.slice(rest)));
  return blocks;
}

// Anything a teacher or a student writes (a question, a lesson, a description)
// goes through here. Code inside it is drawn left to right, in a monospace font,
// without changing a letter of what was written; everything else keeps the page's direction.
@Component({
  selector: 'app-rich-text',
  templateUrl: './rich-text.html',
  styleUrl: './rich-text.css',
  host: { '[class.inline-mode]': "mode() === 'inline'" },
})
export class RichText {
  readonly text = input<string | null | undefined>('');
  // 'full' gives a code block its own left-to-right box;
  // 'inline' keeps everything in the line (answer choices, one-line previews).
  readonly mode = input<'full' | 'inline'>('full');
  readonly blocks = computed(() => richBlocks(this.text()));
}
