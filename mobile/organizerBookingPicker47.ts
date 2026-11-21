/** Organizer Booking Picker v47.0: deterministic 24-hour slots, no date library. */
const two=(n:number)=>String(n).padStart(2,'0');
export function formatBookingTime(hour:number,minute:number):string|null {
  if (!Number.isInteger(hour)||hour<0||hour>23||
      !Number.isInteger(minute)||minute<0||minute>59)return null;
  return `${two(hour)}:${two(minute)}`;
}
export function bookingTimeParts(value:string):{hour:number;minute:number} {
  const match=/^(\d{2}):(\d{2})$/.exec(value);
  if(!match)return {hour:12,minute:0};
  const hour=Number(match[1]),minute=Number(match[2]);
  return formatBookingTime(hour,minute)?{hour,minute}:{hour:12,minute:0};
}
export const BOOKING_HOURS=Array.from({length:24},(_,i)=>i);
export const BOOKING_MINUTES=Array.from({length:12},(_,i)=>i*5);
