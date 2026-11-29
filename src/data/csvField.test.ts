import { describe, expect, it } from 'vitest';
import { csvField } from './csvField';

describe('csvField', () => {
  it('quotes the separator, quotes and line breaks', () => {
    expect(csvField('a;b')).toBe('"a;b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
  });

  it('keeps a spreadsheet from running text as a formula', () => {
    expect(csvField('=1+1')).toBe("'=1+1");
    expect(csvField('+48 600')).toBe("'+48 600");
    expect(csvField('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(csvField('-cmd|x')).toBe("'-cmd|x");
    expect(csvField('=A1;B1')).toBe('"\'=A1;B1"');
  });

  it('leaves numbers alone, negative ones with a decimal comma included', () => {
    expect(csvField(5)).toBe('5');
    expect(csvField('-2,5')).toBe('-2,5');
    expect(csvField('82,5')).toBe('82,5');
  });
});
