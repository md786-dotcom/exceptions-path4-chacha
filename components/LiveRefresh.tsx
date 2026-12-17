'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';

/** Refetches the page whenever the database signals a change on `topic`. */
export function LiveRefresh({ topic }: { topic: string }) {
  const router = useRouter();
  const [live, setLive] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(topic, { config: { private: true } });
    let closed = false;

    channel.on('broadcast', { event: 'changed' }, () => router.refresh());
    // The channel is private, so it must join with the reader's own session.
    supabase.realtime.setAuth().then(() => {
      if (closed) return;
      channel.subscribe((status) => {
        if (closed) return;
        setLive(status === 'SUBSCRIBED');
        // Also runs after a dropped connection: catch up on anything missed.
        if (status === 'SUBSCRIBED') router.refresh();
      });
    });

    return () => {
      closed = true;
      supabase.removeChannel(channel);
    };
  }, [topic, router]);

  return (
    <p role="status" aria-label="Connection" className="connection" data-live={live}>
      {live ? 'Live' : 'Connecting…'}
    </p>
  );
}
