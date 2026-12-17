# Live signals carry no data

When an event is recorded, a database trigger sends an empty signal and every open screen fetches the page again. We could have sent the changed shipment in the signal and saved a request, but then every client would merge partial updates, a dropped connection would leave gaps, and the signal would need its own rules about which fields each audience may see. Fetching again reuses the normal read path, so a screen is never out of step and never shows more than it should.

**Consequence:** each change costs one page fetch per open screen. If thousands watch one shipment, spread the fetches out or cache them.
