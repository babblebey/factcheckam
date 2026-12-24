import type { FormEvent } from 'react';
import { MAX_INPUT_CHARS } from '@/lib/schemas';

const EXAMPLES = [
  { label: 'Water boils at 50°C', text: 'Water boils at 50 degrees Celsius at sea level.' },
  { label: 'Great Wall from the Moon', text: 'The Great Wall of China is visible to the naked eye from the Moon.' },
  { label: 'Honey never spoils', text: 'Honey never spoils because it contains almost no water.' },
];

export function Intake({
  text,
  onTextChange,
  onSubmit,
  error,
}: {
  text: string;
  onTextChange: (text: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  error: string | null;
}) {
  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <section className="intake">
      <p className="eyebrow">
        <span className="accent">New verification</span>
      </p>
      <h1 className="display">What needs checking?</h1>
      <p className="lede">
        Paste a claim, quote, or article. We pull out the factual claims, search the web for evidence, and return a
        verdict for each one.
      </p>

      <form className="input-card" onSubmit={onSubmit}>
        <textarea
          aria-label="Text to check"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_INPUT_CHARS}
          placeholder={`e.g. "${EXAMPLES[0].text}"`}
        />
        <div className="input-foot">
          <span className="mono">
            {text.length} / {MAX_INPUT_CHARS}
          </span>
          <div className="input-actions">
            <button className="btn-primary" type="submit" disabled={text.trim().length === 0}>
              Verify
            </button>
          </div>
        </div>
      </form>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <div className="examples">
        <span className="mono">From the desk</span>
        {EXAMPLES.map((example) => (
          <button key={example.label} type="button" className="chip" onClick={() => onTextChange(example.text)}>
            {example.label}
          </button>
        ))}
      </div>
    </section>
  );
}
