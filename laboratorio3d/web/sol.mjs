import SunCalc from 'suncalc'
// Centro del Casco. La hora civil contemporánea se mantiene independiente de la fecha catastral.
export const lat=42.847, lon=-2.673
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
export const clock=d=>fmt.format(d)
export const hhmm=m=>[Math.floor(m/60),Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':')
const minutes=d=>{const [h,m]=clock(d).split(':').map(Number);return h*60+m}
export function local(date,value){
 const noon=new Date(date+'T12:00:00Z')
 let instant=new Date(+noon+(value-minutes(noon))*60000)
 // En días de cambio de hora, elegir la primera hora válida posterior al salto.
 const delta=(value-minutes(instant)+2160)%1440-720
 const corrected=new Date(+instant+delta*60000)
 return minutes(corrected)===value||delta>0?corrected:instant
}
export function solar(date,value){
 const instant=local(date,value),s=SunCalc.getPosition(instant,lat,lon)
 const c=Math.cos(s.altitude)
 return {time:clock(instant),angle:s.altitude*180/Math.PI,az:(180+s.azimuth*180/Math.PI+360)%360,
    dir:[-Math.sin(s.azimuth)*c,Math.sin(s.altitude),Math.cos(s.azimuth)*c]}
}
export function marks(date){
 const t=SunCalc.getTimes(new Date(date+'T12:00Z'),lat,lon)
 return {dawn:minutes(t.sunrise)+25,noon:minutes(t.solarNoon),dusk:minutes(t.sunset)-26,night:minutes(t.sunset)+75,
   sunrise:clock(t.sunrise),sunset:clock(t.sunset)}
}
