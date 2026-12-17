'use client';

import { useActionState } from 'react';
import { Field } from '@/components/Field';
import { createShipment } from '../actions';

export function NewShipmentForm() {
  const [refusal, action, pending] = useActionState(createShipment, null);
  const field = (name: string) => ({
    name,
    defaultValue: refusal?.values[name],
    invalid: refusal?.fields.includes(name),
    required: true,
  });

  return (
    <form action={action} className="stack">
      {refusal && <p role="alert" className="alert">{refusal.message}</p>}
      <Field label="Customer" maxLength={120} autoComplete="off" {...field('customerName')} />
      <div className="pair">
        <Field label="From" maxLength={120} autoComplete="off" {...field('origin')} />
        <Field label="To" maxLength={120} autoComplete="off" {...field('destination')} />
      </div>
      <Field label="Contents" maxLength={200} autoComplete="off" {...field('contents')} />
      <div className="pair">
        <Field label="Reams" type="number" min={1} max={100000} step={1} inputMode="numeric" {...field('reams')} />
        <Field label="Promised date" type="date" {...field('promisedOn')} />
      </div>
      <button type="submit" disabled={pending}>{pending ? 'Creating…' : 'Create shipment'}</button>
    </form>
  );
}
