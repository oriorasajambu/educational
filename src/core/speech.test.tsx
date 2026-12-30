import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeechProvider, useReminder, useSaying } from './speech';

const say = vi.fn(() => vi.fn());
const voice = { say, stop: vi.fn(), setMuted: vi.fn() };

function Question({ line, open }: { line: string; open: boolean }) {
  const { caption, repeat } = useSaying(line);
  useReminder(open ? line : null, repeat);
  return <p>{caption}</p>;
}
const show = (line: string, { open = true, hushed = false } = {}) => (
  <SpeechProvider
    locale="en"
    lines={{ one: 'One?', two: 'Two?' }}
    voice={voice}
    captions
    hushed={hushed}
  >
    <Question line={line} open={open} />
  </SpeechProvider>
);

describe('a question', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    say.mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  const wait = (seconds: number) => {
    vi.advanceTimersByTime(seconds * 1000);
    return say.mock.calls.length;
  };

  it('is repeated once when the child does nothing, and then no more', () => {
    render(show('one'));
    expect(wait(5)).toBe(1);
    expect(wait(10)).toBe(2);
    expect(wait(120)).toBe(2);
  });

  it('is not repeated while the child is busy', () => {
    render(show('one'));
    for (let i = 0; i < 5; i++) {
      wait(8);
      fireEvent.pointerDown(document.body);
    }
    expect(wait(8)).toBe(1);
    expect(wait(8)).toBe(2);
  });

  it('is not repeated once it was answered', () => {
    render(show('one', { open: false }));
    expect(wait(60)).toBe(1);
  });

  it('is silent while hushed, and said again afterwards', () => {
    const { rerender } = render(show('one', { hushed: true }));
    expect(wait(60)).toBe(0);
    rerender(show('one'));
    expect(wait(1)).toBe(1);
  });
});
