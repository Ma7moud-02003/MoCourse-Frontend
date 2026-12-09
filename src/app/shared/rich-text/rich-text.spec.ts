import { richBlocks } from './rich-text';

describe('rich text', () => {
  it('takes a fenced block out of the text and keeps its language', () => {
    const blocks = richBlocks(
      'ما هو ناتج تنفيذ الشيفة التالية؟\n```javascript\nlet arr = [1, 2, 3, 4];\nconsole.log(arr);\n```',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['para', 'code']);
    expect(blocks[0].pieces[0].text).toContain('ما هو ناتج');
    expect(blocks[1].lang).toBe('javascript');
    expect(blocks[1].code).toBe('let arr = [1, 2, 3, 4];\nconsole.log(arr);');
  });

  it('reads `code` written between two backticks inside a sentence', () => {
    const [block] = richBlocks('اكتب `n % 2 === 0` جوه الشرط');
    expect(block.pieces.map((p) => p.kind)).toEqual(['text', 'code', 'text']);
    expect(block.pieces[1].text).toBe('n % 2 === 0');
  });

  it('reads a fence with no language, and one written on a single line', () => {
    expect(richBlocks('```\nlet x = 1;\n```')[0]).toMatchObject({ kind: 'code', lang: '', code: 'let x = 1;' });
    expect(richBlocks('شوف ```let x = 1;``` كده')[1]).toMatchObject({ kind: 'code', lang: '', code: 'let x = 1;' });
  });

  it('keeps a fence that was never closed instead of dropping the code', () => {
    const blocks = richBlocks('السؤال\n```js\nlet x = 1;');
    expect(blocks[1]).toMatchObject({ kind: 'code', lang: 'js', code: 'let x = 1;' });
  });

  it('splits paragraphs on blank lines and keeps single new lines inside one', () => {
    const blocks = richBlocks('أول سطر\nتاني سطر\n\nفقرة تانية');
    expect(blocks).toHaveLength(2);
    expect(blocks[0].pieces[0].text).toBe('أول سطر\nتاني سطر');
    expect(blocks[1].pieces[0].text).toBe('فقرة تانية');
  });

  it('gives nothing for empty text', () => {
    expect(richBlocks('')).toEqual([]);
    expect(richBlocks(null)).toEqual([]);
    expect(richBlocks('   ')).toEqual([]);
  });
});
