import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="notice">
      <h1>We can’t find that page</h1>
      <p><Link href="/">Track a shipment</Link></p>
    </div>
  );
}
