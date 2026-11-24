/**
 * D2 / v194: render a recipient's read receipt only when the authenticated
 * message API supplied a valid ISO 8601 timestamp. Merely having a truthy
 * read_at value is not evidence of delivery or reading.
 *
 * This is presentation validation, not a substitute for backend auth.
 */
const ISO_DIRECT_READ_194 =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;

export function confirmedDirectRead194(readAt: unknown): boolean {
  if(typeof readAt!=='string')return false;
  const parts=ISO_DIRECT_READ_194.exec(readAt);
  if(!parts)return false;
  const [,y,mo,d,h,mi,s,tz]=parts;
  const year=Number(y),month=Number(mo),day=Number(d);
  const hour=Number(h),minute=Number(mi),second=Number(s);
  if(year<1||month<1||month>12||day<1||
     day>new Date(Date.UTC(year,month,0)).getUTCDate()||
     hour>23||minute>59||second>59)return false;
  if(tz!=='Z'){
    const offsetHours=Number(tz.slice(1,3));
    const offsetMinutes=Number(tz.slice(4,6));
    if(offsetHours>23||offsetMinutes>59)return false;
  }
  return Number.isFinite(Date.parse(readAt));
}
