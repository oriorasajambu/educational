import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './app';

afterEach(cleanup);

describe('App', () => {
  it('names the game in its only main heading', () => {
    render(<App />);

    const headings = screen.getAllByRole('heading', { level: 1 });

    expect(headings.map((heading) => heading.textContent)).toEqual(['Ekspedisi Satwa Nusantara']);
  });

  it('marks the English line as English, because the page itself is Indonesian', () => {
    render(<App />);

    expect(screen.getByText('This game is being made.').closest('[lang]')).toHaveProperty(
      'lang',
      'en',
    );
  });
});
