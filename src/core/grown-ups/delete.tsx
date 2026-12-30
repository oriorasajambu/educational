import { useState } from 'preact/hooks';
import { Button, useText } from './parts';

interface Props {
  /** The line on the button. The question before it happens has the same name with `-sure`. */
  line: string;
  onDelete: () => void;
}

/** Deleting can't be undone, so it always asks once more. */
export function Delete({ line, onDelete }: Props) {
  const text = useText();
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button
        tone="danger"
        class="text-start"
        onPress={() => {
          setAsking(true);
        }}
      >
        {text(line)}
      </Button>
    );
  return (
    <div role="alert" class="space-y-2 rounded-[0.8em] border-[0.14em] border-danger p-3">
      <p>{text(`${line}-sure`)}</p>
      <div class="flex flex-wrap gap-2">
        <Button
          onPress={() => {
            setAsking(false);
          }}
        >
          {text('delete-no')}
        </Button>
        <Button tone="danger" onPress={onDelete}>
          {text('delete-yes')}
        </Button>
      </div>
    </div>
  );
}
