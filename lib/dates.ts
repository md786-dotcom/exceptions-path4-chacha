// Every screen shows the same clock, wherever the server or the reader is.
const timeZone = 'Asia/Kolkata';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const moment = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone,
});

/** A calendar day stored as YYYY-MM-DD, such as a promised date. */
export const formatDay = (isoDay: string) => day.format(new Date(isoDay));
export const formatMoment = (timestamp: string) => `${moment.format(new Date(timestamp))} IST`;
/** Today as YYYY-MM-DD, so it compares directly with a stored day. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
