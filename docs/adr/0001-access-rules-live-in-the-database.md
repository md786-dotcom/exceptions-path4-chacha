# Access rules live in the database

The browser holds a public key that can call the database directly, so checks made only in our server code could be skipped. Row-level security decides who can read, and tables accept no direct writes: the only way in is a function that checks the caller is staff and that the status change is legal, then saves the status and its event together.

**Considered:** checking in server actions and giving the server an all-powerful key. Less SQL, but one forgotten check would expose every shipment.

**Consequence:** a new kind of write needs a migration, not just a server action.
