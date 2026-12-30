import { PRIVACY_LINES } from '../settings';
import { useSpeech } from '../speech';

export function Privacy() {
  const { words } = useSpeech();
  return (
    <ul class="list-disc space-y-1 pl-5">
      {PRIVACY_LINES.map((line) => (
        <li key={line}>{words(line)}</li>
      ))}
    </ul>
  );
}
