import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createVoice } from './voice';

/** Stands in for the browser's audio element, and remembers what it played. */
class FakeAudio extends EventTarget {
  src = '';
  played: string[] = [];
  pause = vi.fn();
  play = () => {
    this.played.push(this.src);
    return this.src.includes('broken') ? Promise.reject(new Error('404')) : Promise.resolve();
  };
  async finish() {
    this.dispatchEvent(new Event('ended'));
    await settle();
  }
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the voice', () => {
  let audio: FakeAudio;
  let voice: ReturnType<typeof createVoice>;
  const spoken = () => audio.played.filter((src) => !src.startsWith('data:'));

  beforeEach(() => {
    audio = new FakeAudio();
    voice = createVoice(
      (line, locale) => (line === 'not-recorded' ? undefined : `${locale ?? ''}${line}.mp3`),
      audio as unknown as HTMLAudioElement,
    );
  });

  it('stays silent until the first tap', () => {
    voice.say(['hello']);
    expect(audio.played).toEqual([]);
    voice.unlock();
    voice.say(['hello']);
    expect(spoken()).toEqual(['hello.mp3']);
  });

  it('says lines one after the other', async () => {
    voice.unlock();
    voice.say(['one', 'two']);
    expect(spoken()).toEqual(['one.mp3']);
    await audio.finish();
    expect(spoken()).toEqual(['one.mp3', 'two.mp3']);
  });

  it('skips a line that has no recording or fails to load', async () => {
    voice.unlock();
    voice.say(['not-recorded', 'broken', 'two']);
    await settle();
    expect(spoken()).toEqual(['broken.mp3', 'two.mp3']);
  });

  it('can be stopped, but not by something it said before', () => {
    voice.unlock();
    audio.pause.mockClear();
    const stopFirst = voice.say(['one']);
    const stopSecond = voice.say(['two']);
    audio.pause.mockClear();
    stopFirst();
    expect(audio.pause).not.toHaveBeenCalled();
    stopSecond();
    expect(audio.pause).toHaveBeenCalledOnce();
  });

  it('can say a name in another language', () => {
    voice.unlock();
    voice.say(['tiger'], 'en');
    expect(spoken()).toEqual(['entiger.mp3']);
  });

  it('drops the rest of the old lines when it says something new', async () => {
    voice.unlock();
    voice.say(['one', 'two']);
    voice.say(['three']);
    await audio.finish();
    expect(spoken()).toEqual(['one.mp3', 'three.mp3']);
  });

  it('says nothing while it is muted', async () => {
    voice.unlock();
    voice.say(['one', 'two']);
    voice.setMuted(true);
    await audio.finish();
    voice.say(['three']);
    expect(spoken()).toEqual(['one.mp3']);
    voice.setMuted(false);
    voice.say(['four']);
    expect(spoken()).toEqual(['one.mp3', 'four.mp3']);
  });
});
