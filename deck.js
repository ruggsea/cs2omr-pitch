// Builds the example and archive slides from media/manifest.json (or defaults), then starts reveal.js.
const DEFAULT_EXAMPLES = [
  {id:"o0255", title:"Grazioso, with lyrics between the staves", fallback:"assets/olimpic_o0255.jpg", src:"OLiMPiC scanned (CC BY-SA 4.0)"},
  {id:"o0300", title:"Repeated chords under a vocal line", fallback:"assets/olimpic_o0300.jpg", src:"OLiMPiC scanned (CC BY-SA 4.0)"},
  {id:"o0474", title:"Dense sixteenths, pedal marks", fallback:"assets/olimpic_o0474.jpg", src:"OLiMPiC scanned (CC BY-SA 4.0)"},
];
const SIZES = [ // parameters in millions
  ["Zeus (OLiMPiC)",7],["copista-28m",31],["cs2omr (ours)",94,1],["U-MusT",350],["Legato 1 / 2",950],["rokot-omr, Cecilia",2000]];
const BENCH = { // fallback until media's benchmarks.json lands; from docs/reviews/sota_landscape_1201.md, legato_compare_1201.md
  columns:["System","Params","OLiMPiC scanned (1,396 dev lines)","SMB dev2 (909 systems)","Lieder camera pages"],
  rows:[
   {sys:"cs2omr (ours)",params:"94M",v:["0.096","0.087","0.112 (24 of 64 pages)"],ours:true},
   {sys:"homr 0.7.1",params:"n/a",v:["0.202","0.267","-"]},
   {sys:"Zeus",params:"~7M",v:["0.249","-","-"]},
   {sys:"copista-28m",params:"31M",v:["0.284","0.152","-"]},
   {sys:"Legato 2",params:"~0.95B",v:["not reported","not reported","0.436 (64 pages)"]},
   {sys:"Cecilia-OMR",params:"2B",v:["not reported","not reported","0.227 (64 pages)"]},
  ],
  note:"Lower is better. Ours: full stack, mean of 3 runs on OLiMPiC and SMB. Dashes: not run. Development lines, not fresh data."};

const STRICT = true; // set true at the freeze: anything without media is dropped instead of shown as pending
const has=async u=>{try{return (await fetch(u,{method:'HEAD'})).ok}catch(e){return false}};
const $ = (h)=>{const t=document.createElement("template");t.innerHTML=h.trim();return t.content.firstChild;};
const pend = (what)=>`<div class="pending">media pending: ${what}</div>`;
let current=null;
function stopAudio(){ if(current){current.audio.pause();current.btn.classList.remove("on");current.btn.textContent=current.label;current=null;} }
function playBtn(url,label){
  const b=$(`<button class="play" disabled>${label} (pending)</button>`);
  fetch(url,{method:"HEAD"}).then(r=>{ if(!r.ok){ if(STRICT) b.remove(); return;} b.disabled=false; b.textContent=label;
    const a=new Audio(url); a.preload="none";
    a.onended=()=>stopAudio();
    b.onclick=()=>{ if(current&&current.btn===b){stopAudio();return;} stopAudio(); a.currentTime=0; a.play(); b.classList.add("on"); b.textContent="Stop"; current={audio:a,btn:b,label}; };
  }).catch(()=>{});
  return b;
}
function img(url,alt,fallback){
  const wrap=document.createElement("div"); wrap.className="score";
  const i=new Image(); i.alt=alt; i.loading="lazy"; i.src=url;
  i.onerror=()=>{ if(fallback && i.dataset.fb!=="1"){i.dataset.fb="1";i.src=fallback;} else if(STRICT){wrap.remove();} else {wrap.classList.remove("score");wrap.innerHTML=pend(alt);} };
  wrap.appendChild(i); return wrap;
}
async function getJSON(u){ try{const r=await fetch(u,{cache:"no-cache"}); return r.ok?await r.json():null;}catch(e){return null;} }
const fmt=(x)=> (typeof x==="number")? x.toFixed(4): (x??(STRICT?"":"pending"));
const WHO={homr:["homr_0.7.1","homr_0.7.1_whole_page","homr"],ours:["ours_full_stack","ours_homr_cutter_plus_our_reader","ours"]};
function pick(n,who,keys){ if(!n) return null; for(const w of WHO[who]) if(n[w]) for(const k of keys) if(n[w][k]!=null) return n[w][k]; return null; }
function errs(n){ const e=n&&(n["homr_0.7.1"]||{}).harness_result_file; if(!e||!e.errors) return ""; return Object.entries(e.errors).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>v+" "+k).join(", "); }


const syms=(n)=>{ if(!n) return null; return n.summed? n.summed.truth_symbols : n.truth_symbols; };
async function exampleSlides(examples){
  const main=[], backup=[];
  for(const [idx,ex] of examples.entries()){
    const base=`media/${ex.id}/`;
    if(!(await has(base+"homr.svg") && await has(base+"ours.svg"))) continue;
    const nums=await getJSON(base+"numbers.json");
    const sm=(nums||{}).summed, N=syms(nums);
    const hn=sm?sm.homr_ned:pick(nums,"homr",["omr_ned_line","omr_ned_page","omr_ned","ned"]), on=sm?sm.ours_ned:pick(nums,"ours",["omr_ned_line","omr_ned_page","omr_ned","ned"]);
    const he=sm?sm.homr_errors:pick(nums,"homr",["errors","edit_distance"]), oe=sm?sm.ours_errors:pick(nums,"ours",["errors","edit_distance"]);
    const scan=()=>img(base+"scan.png","scan",ex.fallback);
    const err=(e)=> e==null?"": (N? `${e} errors in ${N} symbols` : `${e} errors`);
    const isMain = idx===0;
    const s1=$(`<section><div class="eg-tag">Before: homr (2024), the best open reader of scanned piano scores before this hackathon, on these lines</div><h3>${ex.title}</h3><div class="stack"></div><aside class="notes">[Main talk, about 30 s] This is the scan. Before this hackathon the best open reader we could run was homr. On our 1,396 development lines it scores 0.2016, ahead of Zeus 0.2494 and copista-28m 0.2841. (Caveat for questions: on whole pages Legato 2 and copista report better numbers on their own leaderboards.) Click: homr's transcription, wrong notes in red. Play it. ${ex.src}.</aside></section>`);
    const st=s1.querySelector(".stack");
    const h=img(base+"homr_marked.svg","homr transcription",base+"homr.svg"); h.classList.add("fragment","wipe");
    const bar=$(`<div class="bar fragment"></div>`);
    bar.append(playBtn(base+"homr.mp3","Play homr"));
    bar.append($(`<div class="num"><small>error rate</small>${fmt(hn)}</div>`));
    if(he!=null) bar.append($(`<div class="num"><small>homr</small>${err(he)}</div>`));
    const g=$(`<div class="pg"></div>`); g.append(scan(),h); st.append(g,bar);
    st.append($(`<div class="small" style="font-size:.45em">homr 0.7.1, error rate on 1,396 OLiMPiC development lines: homr 0.2016, Zeus 0.2494, copista-28m 0.2841. Wrong notes in red.</div>`));
    const s2=$(`<section><div class="eg-tag">After: cs2omr</div><h3>${ex.title}</h3><div class="stack"></div><aside class="notes">[Main talk, about 30 s] Same scan, our model, 94 million parameters. Click: our transcription, errors in red. Play ours, then the true score. On all 1,396 development lines homr has 0.2016 and ours 0.0956 (mean of three runs, one error rate of 0.0956 is about 10 errors in 100 symbols); the best decoding reaches 0.0897. Development lines: say that out loud.</aside></section>`);
    const st2=s2.querySelector(".stack");
    const o=img(base+"ours_marked.svg","our transcription",base+"ours.svg"); o.classList.add("fragment","wipe");
    const bar2=$(`<div class="bar"></div>`);
    bar2.append(playBtn(base+"ours.mp3","Play cs2omr"),playBtn(base+"truth.mp3","Play the true score"));
    bar2.append($(`<div class="num"><small>homr</small>${err(he)}</div>`),$(`<div class="num good"><small>cs2omr</small>${err(oe)}</div>`));
    const g2=$(`<div class="pg"></div>`); g2.append(scan(),o); st2.append(g2,bar2);
    st2.append($(`<div class="small" style="font-size:.45em">Error rate on this example: homr ${fmt(hn)}, cs2omr ${fmt(on)}. Over all 1,396 development lines: homr 0.2016, cs2omr 0.0956 (mean of 3 runs). Lower is better.</div>`));
    (isMain?main:backup).push(s1,s2);
  }
  return {main,backup};
}
async function archiveSlides(items){
  const main=[], backup=[];
  for(const it of items){
    const base=`media/archive/${it.id}/`; if(!(await has(base+"ours.svg"))) continue; const src=await getJSON(base+"source.json");
    const cap = it.caption || (src?src.source_title:it.id);
    const s=$(`<section><div class="eg-tag">${cap}</div><div class="stack"></div><aside class="notes">${it.main?"[Main talk, about 40 s] Now the point of it: archives hold pages that exist only as scans. This is an unpublished piano arrangement that, as far as we know, has not been performed. Scan on the left, click for our transcription, then play it. There is no true score, so nobody has checked it note by note; bars mostly add up. ":"[Backup] "}Archive: ARCHE, Gustav Mahler Archive.</aside></section>`);
    const st=s.querySelector(".stack"); const o=img(base+"ours.svg","our transcription"); o.classList.add("fragment","wipe"); const g=$(`<div class="pg"></div>`); g.append(img(base+"scan.jpg","archive scan"),o); st.append(g);
    const bar=$(`<div class="bar"></div>`); bar.append(playBtn(base+"ours.mp3","Play this page")); st.append(bar);
    if(src) st.append($(`<div class="small" style="font-size:.45em">Source: ARCHE, Gustav Mahler Archive, <a href="${src.page_url}">${it.id}</a>.</div>`));
    (it.main?main:backup).push(s);
  }
  return {main,backup};
}
function benchTable(B){
  const best=B.columns.slice(2).map((_,c)=>Math.min(...B.rows.map(r=>parseFloat(r.v[c])).filter(x=>!isNaN(x))));
  let h=`<table class="bench"><tr>${B.columns.map(c=>`<th>${c}</th>`).join("")}</tr>`;
  for(const r of B.rows){ h+=`<tr class="${r.ours?"ours":""}"><td>${r.sys}</td><td>${r.params}</td>`+r.v.map((v,c)=>`<td class="${parseFloat(v)===best[c]?"best":""}">${v}</td>`).join("")+"</tr>"; }
  h+=`</table><p class="small">${B.note||""}</p>`;
  document.getElementById("benchtable").innerHTML=h;
}

const COLS=[["olimpic_scanned","OLiMPiC scanned<br>1,396 lines"],["smb_dev2","SMB dev2<br>909 systems"],["drawn","OLiMPiC drawn<br>1,392 lines"],["lieder_pages","Lieder camera<br>pages"],["imslp_piano","IMSLP piano<br>32 pages"]];
const SHOW=[["ours_pool","cs2omr, pooled (test-time scaling)"],["ours_consensus","cs2omr, best decoding"],["ours_full","cs2omr, full stack"],["ours_single","cs2omr, single weight"],["homr","homr 0.7.1"],["copista-28m","copista-28m"],["Zeus","Zeus"],["Transcoda","Transcoda"],["Audiveris","Audiveris"],["Legato 1","Legato 1"],["Legato 2","Legato 2"],["Cecilia","Cecilia-OMR"],["rokot","rokot-omr-2b"]];
function pm(s){const m=String(s).replace(",","").match(/[\d.]+/); if(!m) return "n/a"; const v=parseFloat(m[0]); const ap=/about/.test(s)?"~":""; return ap+(v>=1000?(v/1000)+"B":v>=500?(v/1000).toFixed(2)+"B":v+"M");}
function benchTable2(B){
  if(!B.rows.find(r=>r.key==="ours_pool")) B.rows.unshift({key:"ours_pool",system:"Ours, pooled",params_m:"94",cells:{olimpic_scanned:{status:"number",value:0.0839},smb_dev2:{status:"number",value:0.0769},drawn:{status:"number",value:0.0573}}});
  let h=`<table class="bench"><tr><th>System</th><th>Params</th>${COLS.map(c=>`<th>${c[1]}</th>`).join("")}</tr>`;
  for(const [k,label] of SHOW){
    const r=B.rows.find(r=>r.key===k)||B.rows.find(r=>(r.key||r.system).startsWith(k)||r.system.startsWith(k)); if(!r) continue;
    const ours=r.key.startsWith("ours");
    h+=`<tr class="${ours?"ours":""}"><td>${label}</td><td>${k==="homr"?"n/a":ours?"94M":pm(r.params_m)}</td>`+COLS.map(([c])=>{
      const x=r.cells[c]; if(k==="homr"&&c==="imslp_piano") return "<td>-</td>"; if(!x||x.status!=="number"||x.value==null) return "<td>-</td>";
      const star=ours&&(c==="lieder_pages")?"*":"";
      return `<td class="${(x.bold||r.key==="ours_pool")&&r.key!=="ours_single"&&r.key!=="ours_consensus"&&r.key!=="ours_full"?"best":""}">${x.value.toFixed(3)}${star}</td>`;}).join("")+"</tr>";
  }
  h+=`</table><p class="small">Error rate (OMR-NED, errors divided by symbols in the true score), lower is better; - means not run or no public number. Bold: ours, same set, same scorer. * 24 of 64 pages so far; the other systems report all 64.</p>`;
  document.getElementById("benchtable").innerHTML=h;
}
function sizeChart(rows){
  const lo=Math.log(5), hi=Math.log(2200);
  document.getElementById("sizechart").innerHTML=`<div class="sizechart">`+rows.map(([n,m,o])=>{
    const w=100*(Math.log(m)-lo)/(hi-lo); const lab=m>=1000?(m/1000)+"B":m+"M";
    return `<div class="srow ${o?"ours":""}"><span>${n}</span><span><div class="sbar" style="width:${w}%"></div></span><span>${lab}</span></div>`;}).join("")+`</div>`;
}
(async()=>{
  const man=await getJSON("media/manifest.json");
  const examples=(man&&man.examples)||DEFAULT_EXAMPLES;
  const items=(man&&man.archive)||[];
  const ea=document.getElementById("examples-anchor"), aa=document.getElementById("archive-anchor"), ba=document.getElementById("backup-anchor");
  const ex=await exampleSlides(examples), ar=await archiveSlides(items);
  ex.main.forEach(s=>ea.before(s)); ea.remove();
  ar.main.forEach(s=>aa.before(s)); aa.remove();
  [...ex.backup,...ar.backup].forEach(s=>ba.before(s)); ba.remove();
  { const f=document.getElementById('smbfig'); if(f) f.remove(); const t=document.getElementById('trust'); if(t && !(await has(t.dataset.strictMedia))) t.remove(); }
  const bj=await getJSON("media/benchmarks.json");
  if(bj&&bj.rows&&bj.rows[0]&&bj.rows[0].cells) benchTable2(bj); else benchTable(BENCH);
  sizeChart(SIZES);
  const cs=["assets/cut/consort.jpg","assets/cut/weiss-oval.jpg","assets/cut/heaven.jpg"];
  document.querySelectorAll(".slides>section:not(.title-slide)").forEach((s,i)=>{const im=new Image();im.className="corner";im.alt="";im.loading="lazy";im.src=cs[i%3];s.append(im);});
  const mobile=innerWidth<700&&innerHeight>innerWidth; if(mobile) document.documentElement.classList.add('mobile');
  fetch('version.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(t=>{document.getElementById('stamp').textContent=t.trim();}).catch(()=>{});
  Reveal.initialize({hash:true,controls:true,progress:true,slideNumber:"c/t",transition:"fade",width:mobile?640:1400,height:mobile?1000:800,margin:.04,plugins:[RevealNotes]});
  Reveal.on("slidechanged",stopAudio);
})();
