import type { ComponentProps } from 'react';

type Props = ComponentProps<'input'> & { label: string; name: string; hint?: string; invalid?: boolean };

export function Field({ label, name, hint, invalid = false, ...input }: Props) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name} name={name} aria-invalid={invalid}
        aria-describedby={hint ? `${name}-hint` : undefined} {...input}
      />
      {hint && <p id={`${name}-hint`} className="hint">{hint}</p>}
    </div>
  );
}
