// Pure restoration planner; estimated page equivalents from verse-end map, not exact text geometry.
function buildRestorationPlan(counts,pageCounts){
 if(!Array.isArray(counts)||counts.length!==114||counts.reduce((a,b)=>a+b,0)!==6236||!Array.isArray(pageCounts)||pageCounts.length!==521||pageCounts.some(n=>!Number.isInteger(n)||n<1)||pageCounts.reduce((a,b)=>a+b,0)!==6236)throw Error('invalid reference map');
 const ends=pageCounts.flatMap((n,i)=>Array(n).fill(i+2)),starts=[];let sum=0;
 for(const n of counts){starts.push(sum+1);sum+=n}
 const phases=[[],[]];
 for(let s=114;s>=1;s--)for(let a=1;a<=counts[s-1];a++){const id=starts[s-1]+a-1,p=ends[id-1];phases[s>=78?0:1].push({id,s,a,p,w:1/pageCounts[p-2]})}
 const units=[];
 for(const [phase,rows] of phases.entries()){
  let weight=0,ranges=[],pages=new Set();
  function flush(){if(!ranges.length)return;units.push({id:units.length+1,phase:phase===0?'amma':'standard',ranges,estimatedPages:+weight.toFixed(6),sourcePages:[...pages]});weight=0;ranges=[];pages=new Set()}
  for(const v of rows){
   if(weight>0&&weight+v.w>1&&Math.abs(1-weight)<Math.abs(1-weight-v.w))flush();
   let r=ranges.at(-1);if(r&&r.surah===v.s&&r.last===v.id-1){r.last=v.id;r.lastAyah=v.a}else ranges.push({surah:v.s,first:v.id,last:v.id,firstAyah:v.a,lastAyah:v.a});
   weight+=v.w;pages.add(v.p);if(weight>=1-1e-9)flush();
  }flush();
 }return units;
}
function restorationSchedule(units,events,day,weekStart){
 const validIds=new Set(units.map(u=>u.id)),done=new Map(),review=new Map();
 const sorted=events.filter(e=>validIds.has(e.unit)&&typeof e.day==='string'&&e.day<=day).sort((a,b)=>a.day.localeCompare(b.day)||String(a.at||'').localeCompare(String(b.at||'')));
 for(const e of sorted){if(e.kind==='fix'&&!done.has(e.unit))done.set(e.unit,e);if(e.kind==='review'&&done.has(e.unit))review.set(e.unit,e)}
 const confirmed=[...done.keys()].reverse(),near=confirmed.slice(0,10),far=confirmed.slice(10),next=units.find(u=>!done.has(u.id));
 const phase=next?.phase||'complete',today=sorted.filter(e=>e.kind==='fix'&&e.day===day&&done.get(e.unit)===e).length,week=sorted.filter(e=>e.kind==='fix'&&e.day>=weekStart&&done.get(e.unit)===e&&units[e.unit-1].phase==='standard').length;
 const dayIsStudy=new Date(day+'T12:00:00Z').getUTCDay()!==4&&new Date(day+'T12:00:00Z').getUTCDay()!==5;
 const limit=phase==='amma'?Math.max(0,5-today):phase==='standard'&&dayIsStudy?Math.max(0,Math.min(1-today,5-week)):0;
 const pending=units.filter(u=>!done.has(u.id)&&u.phase===phase);
 function due(ids){return ids.filter(id=>review.get(id)?.day!==day).sort((a,b)=>{const aa=review.get(a),bb=review.get(b);return (aa?.rating==='weak'?0:1)-(bb?.rating==='weak'?0:1)||String(aa?.day||done.get(a).day).localeCompare(String(bb?.day||done.get(b).day))||a-b}).slice(0,2)}
 const listenCurrent=pending.slice(0,5),listenNext=pending.slice(5,10);
 return {phase,confirmed:done.size,near,far,fix:pending.slice(0,limit),nearToday:due(near),farToday:due(far),listenCurrent,listenNext,today,week};
}
if(typeof module!=='undefined')module.exports={buildRestorationPlan,restorationSchedule};
