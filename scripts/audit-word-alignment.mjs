// Offline alignment audit; does not change production page turns.
// Run: node scripts/audit-word-alignment.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const boundary=read('data/continuation-review.json');
const timing=read('data/continuation-timing-candidates.json');
const tests=read('data/continuation-v715-user-tests.json');
const key=r=>r.surah+':'+r.ayah;
const verified=new Set(tests.results.filter(r=>r.pageTurn==='synchronized').map(key));
const boundaries=[boundary.approvedPilot,...boundary.candidates];
assert.equal(new Set(boundaries.map(key)).size,boundaries.length);
const timings=new Map(timing.rows.map(r=>[key(r),r]));
assert.equal(timings.size,timing.rows.length);
const html=fs.readFileSync('index.html','utf8');
const records=new Map([...html.matchAll(/url:'([^']+)',key:'(\d+:\d+)',from:(\d+),to:(\d+),at:(\d+(?:\.\d+)?)/g)].map(m=>[m[2],{url:m[1],from:+m[3],to:+m[4],ms:Math.round(+m[5]*1000)}]));
function classify(b,t){
  const issues=[];
  if(!t)return {state:'missing-timing',issues:['no alignment data']};
  const index=b.wordIndex??(b.nextPageWord===t.word&&t.contextMatches?.length===1&&t.contextMatches[0]===t.wordIndex&&t.canonicalMatch===true?t.wordIndex:null);
  if(t.from!==b.from||t.to!==b.to||t.wordIndex!==index||!Number.isInteger(index))issues.push('boundary mismatch');
  if(t.canonicalMatch!==true)issues.push('canonical word not matched');
  if(!/^[a-f0-9]{64}$/.test(t.sha256||''))issues.push('recording checksum missing');
  const expected='https://cdn.mp3quran.net/audio/wadee-yamani/r1/'+String(b.surah).padStart(3,'0')+'.mp3';
  if(t.recording!==expected)issues.push('recording mismatch');
  const hits=(t.hits||[]).filter(h=>h[0]===index&&Number.isFinite(h[1])&&Number.isFinite(h[2])&&h[1]>=0&&h[2]>h[1]&&Number.isFinite(h[3])&&h[3]>=0&&h[3]<=1).sort((a,b)=>a[1]-b[1]);
  if(!hits.length)return {state:'missing-timing',issues:[...issues,'no valid first hit']};
  const first=hits[0],live=records.get(key(b));
  if(live&&(live.url!==t.recording||live.from!==b.from||live.to!==b.to||live.ms!==first[1]))issues.push('runtime record differs');
  const observed=verified.has(key(b))&&!!live&&!issues.length;
  if(hits.length>1&&!observed)issues.push('multiple occurrences');
  if(first[3]<0.70&&!observed)issues.push('first confidence below provisional threshold');
  return {state:issues.length?'exception':observed?'user-tested':'candidate',firstMs:first[1],confidence:first[3],occurrences:hits.length,issues};
}
const rows=boundaries.map(b=>({surah:b.surah,ayah:b.ayah,from:b.from,to:b.to,wordIndex:b.wordIndex??timings.get(key(b))?.wordIndex,word:b.nextPageWord,...classify(b,timings.get(key(b)))}));
const counts={};for(const r of rows)counts[r.state]=(counts[r.state]||0)+1;
console.log(JSON.stringify({scope:'known boundaries only; not complete mushaf',policy:'first hit, never substitute a later repeat; threshold 0.70 is a provisional review filter, not accuracy guarantee',counts,rows},null,2));
