import { describe, expect, it } from 'vitest';
import { latestCall } from './latestCall';

describe('latestCall', () => {
  it('lets only the newest request through, whatever order the answers come in', async () => {
    const begin = latestCall();
    const shown: string[] = [];
    const search = async (query: string, delay: number) => {
      const isLatest = begin();
      await new Promise((r) => setTimeout(r, delay));
      if (isLatest()) shown.push(query);
    };
    // "chleb" answers last although it was asked first; "chleba" is what the person is looking at.
    await Promise.all([search('chleb', 30), search('chleba', 5)]);
    expect(shown).toEqual(['chleba']);
  });
});
