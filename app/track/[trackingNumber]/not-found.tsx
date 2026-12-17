import Link from 'next/link';

export default function ShipmentNotFound() {
  return (
    <div className="notice">
      <h1>We can’t find that shipment</h1>
      <p>Check the tracking number against your order. It starts with DM and has 20 characters after the dash.</p>
      <p><Link href="/">Try another number</Link></p>
    </div>
  );
}
