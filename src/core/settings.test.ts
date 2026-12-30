// @vitest-environment node
import { expect, it } from 'vitest';
import en from '../../content/grown-ups.json';
import { PRIVACY_LINES, PRIVACY_VERSION } from './settings';

it('has a new version whenever the privacy text changes', () => {
  const texts: Record<string, { id: string; en: string }> = en;
  const text = PRIVACY_LINES.map((line) => texts[line.replace('grown-ups.', '')]);
  // If this fails and the new text is meant, raise PRIVACY_VERSION, so grown-ups agree to it again.
  expect({ version: PRIVACY_VERSION, text }).toMatchSnapshot();
});
