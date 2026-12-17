# Shipment Tracking

Follows every paper shipment from the branch that sends it to the customer who ordered it.

## Language

**Shipment**:
One consignment of paper travelling from an origin to a destination for a customer.
_Avoid_: Order, package, parcel

**Tracking number**:
The unguessable code that identifies a shipment to the public. Holding it is what allows someone to follow the shipment.
_Avoid_: Shipment ID, order number

**Status**:
Where a shipment is in its journey: created, in transit, delayed, missing, out for delivery or delivered.
_Avoid_: State, stage

**Event**:
A permanent record that a shipment took on a status at a place and time.
_Avoid_: Update, log entry

**Timeline**:
All events of one shipment, newest first.
_Avoid_: History, audit log

**Transition**:
A permitted move from one status to another.

**Promised date**:
The calendar day the customer was told to expect delivery.
_Avoid_: ETA, due date

**Late**:
Describes a shipment that is not delivered and whose promised date has passed. It is not a status: a late shipment can be in transit, delayed or missing.
_Avoid_: Overdue, delayed

**Delayed**:
A status staff record when something is holding a shipment up, whether or not it is late yet.

**Missing**:
A status for a shipment nobody can locate. A missing shipment that turns up goes back in transit.
_Avoid_: Lost

**Staff**:
People allowed to see every shipment and record events. Having an account does not by itself make someone staff.
_Avoid_: Admin, user

**Customer**:
The business a shipment is for. Customers have no account; they follow shipments by tracking number.
_Avoid_: Client, buyer
