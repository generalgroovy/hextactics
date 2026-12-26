/** Shared silhouettes use currentColor so the foil and ink remain legible on either surface. */
export function Crest(){
 return <svg className="hx-crest" aria-hidden="true" viewBox="0 0 124 44" fill="none" stroke="currentColor">
  <path d="M1 22H37L46 17M123 22H87L78 17M20 26H36L46 31M104 26H88L78 31" opacity=".6"/>
  <path d="M62 2 80 12V32L62 42 44 32V12ZM44 12 80 32M44 32 80 12"/>
  <path fill="currentColor" d="M62 5 66 18 74 22 66 26 62 39 58 26 50 22 58 18Z"/>
  <path d="M62 15 65 22 62 29 59 22Z" fill="#192b3a"/>
 </svg>;
}
export function PathIcon({friends=false}:{friends?:boolean}){
 return <svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
  {friends?<><circle cx="10.5" cy="10" r="4.3"/><path d="M2 23Q3 16 10.5 16T19 23ZM18 6a4 4 0 0 1 0 8m2 3q5 1 6 6h-4"/></>:
  <path d="M14 9V2l7 2-7 2M8 16 6 13V9h3v2h3V9h4v2h3V9h3v4l-2 3 2 8H6zM8 16h12M12 24v-3a2 2 0 0 1 4 0v3"/>}
 </svg>;
}
export function Fireflies(){
 return <span className="hx-fireflies" aria-hidden="true">{Array.from({length:16},(_,i)=>
  <i key={i} style={{left:(i*37+4)%99+'%',top:(i*13+43)%52+43+'%',animationDelay:-i*.87+'s',animationDuration:(5+i%5)+'s'}}/>)}</span>;
}
