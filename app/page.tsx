import { redirect } from 'next/navigation';
import { normaliseTrackingNumber } from '@/lib/shipments';

async function openTracking(form: FormData) {
  'use server';
  redirect(`/track/${encodeURIComponent(normaliseTrackingNumber(String(form.get('trackingNumber') ?? '')))}`);
}

export default function Home() {
  return (
    <div className="lookup">
      <h1>Where’s your paper?</h1>
      <p className="lede">Enter the tracking number from your order. The page updates by itself as the shipment moves.</p>
      <search>
        <form action={openTracking} className="lookup-form">
          <label htmlFor="trackingNumber">Tracking number</label>
          <input
            id="trackingNumber" name="trackingNumber" className="code" required maxLength={40}
            autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
            enterKeyHint="search" aria-describedby="trackingNumber-hint"
          />
          <p id="trackingNumber-hint" className="hint">Starts with DM, for example DM-4F09A1C2B73D5E6F8A90</p>
          <button type="submit">Track shipment</button>
        </form>
      </search>
    </div>
  );
}
