/* FreeKaam calendar helpers: keep date-only values in the user's local timezone. */
(()=>{'use strict';
 const pad=n=>String(n).padStart(2,'0');
 const valid=d=>{if(!(d instanceof Date)||Number.isNaN(d.getTime()))throw new TypeError('A valid date is required.');return d;};
 const format=d=>{valid(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
 const parseMonth=m=>{if(!/^\\d{4}-\\d{2}$/.test(String(m||'')))throw new TypeError('Month must be YYYY-MM.');const [y,mo]=m.split('-').map(Number);if(mo<1||mo>12)throw new TypeError('Month must be valid.');return {year:y,month:mo};};
 window.FreeKaamDates=Object.freeze({today:()=>format(new Date()),format,monthStart:(value=new Date())=>{const d=valid(value);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-01';},monthEnd:(month)=>{const {year,month:mo}=parseMonth(month);return format(new Date(year,mo,0));}});
})();