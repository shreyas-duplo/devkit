import { pickReply } from './reply-picker';

describe('pickReply', () => {
  it('answers latency questions', () => expect(pickReply('Checkout is SLOW today')).toContain('ms'));
  it('lists causes for errors', () => expect(pickReply('getting 500 errors')).toMatch(/^- /m));
  it('gives a code block for deploys', () => expect(pickReply('how do I rollback?')).toContain('```'));
  it('gives steps for sign-in', () => expect(pickReply("can't sign in")).toMatch(/^- /m));
  it('first rule wins', () => expect(pickReply('slow deploy')).toBe(pickReply('slow')));
  it('falls back', () => expect(pickReply('hello')).toContain('Which service'));
});
