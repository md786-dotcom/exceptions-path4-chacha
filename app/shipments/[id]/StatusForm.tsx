'use client';

import { useActionState } from 'react';
import { Field } from '@/components/Field';
import { recordStatus } from '../actions';

type Props = { shipmentId: string; options: { value: string; label: string }[] };

export function StatusForm({ shipmentId, options }: Props) {
  const [refusal, action, pending] = useActionState(recordStatus.bind(null, shipmentId), null);
  const invalid = (name: string) => refusal?.fields.includes(name) ?? false;

  return (
    <form action={action} className="stack">
      {refusal && <p role="alert" className="alert">{refusal.message}</p>}
      <div className="field">
        <label htmlFor="status">New status</label>
        {/* A live update can change the options. The key clears the choice and keeps the typed text. */}
        <select key={options.map(({ value }) => value).join()} id="status" name="status" required
          defaultValue="" aria-invalid={invalid('status')}>
          <option value="" disabled>Choose a status</option>
          {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <Field label="Location" name="location" required maxLength={120} autoComplete="off"
        defaultValue={refusal?.values.location} invalid={invalid('location')} />
      <Field label="Note (optional)" name="note" maxLength={500} autoComplete="off"
        hint="The customer can read this on their tracking page."
        defaultValue={refusal?.values.note} invalid={invalid('note')} />
      <button type="submit" disabled={pending}>{pending ? 'Recording…' : 'Record status'}</button>
    </form>
  );
}
