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

const STRICT = false; // set true at the freeze: anything without media is dropped instead of shown as pending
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

async function exampleSlides(examples){
  const out=[];
  for(const ex of examples){
    const base=`media/${ex.id}/`;
    if(STRICT && !(await has(base+"homr.svg") && await has(base+"ours.svg"))) continue;
    const nums=await getJSON(base+"numbers.json");
    const sm=(nums||{}).summed;
    const hn=sm?sm.homr_ned:pick(nums,"homr",["omr_ned_line","omr_ned_page","omr_ned","ned"]), on=sm?sm.ours_ned:pick(nums,"ours",["omr_ned_line","omr_ned_page","omr_ned","ned"]);
    const he=sm?sm.homr_edits:pick(nums,"homr",["edit_distance","edits","edit_count"]), oe=sm?sm.ours_edits:pick(nums,"ours",["edit_distance","edits","edit_count"]);
    const scan=()=>img(base+"scan.png","scan",ex.fallback);
    const P=ex.page?" page":"";
    // BEFORE
    const s1=$(`<section><div class="eg-tag">Before: the best program until now (homr)</div><h3>${ex.title}</h3><div class="stack"></div><aside class="notes">This is the scan. Now watch homr read it. Click the fragment to wipe the transcription in, then play it. It sounds wrong: wrong notes, missing voices. ${ex.src}.</aside></section>`);
    const st=s1.querySelector(".stack");
    st.append(scan());
    const lab=$(`<div class="label fragment">What homr writes down</div>`);
    const h=img(base+"homr.svg","homr transcription"); h.classList.add("fragment","wipe");
    const bar=$(`<div class="bar fragment"></div>`);
    bar.append(playBtn(base+"homr.mp3","Play homr"));
    bar.append($(`<div class="num"><small>OMR-NED</small>${fmt(hn)}</div>`));
    if(he!=null) bar.append($(`<div class="num"><small>edits (this line)</small>${he}</div>`));
    if(ex.page){ st.className="stack pagegrid"; const g=$(`<div class="pg"></div>`); g.append(st.firstChild,h); st.prepend(g); st.append(bar); } else st.append(lab,h,bar);
    const er=errs(nums); if(er) bar.append($(`<div class="small" style="font-size:.5em;flex-basis:100%">homr errors: ${er}</div>`));
    out.push(s1);
    // AFTER
    const s2=$(`<section><div class="eg-tag">After: cs2omr</div><h3>${ex.title}</h3><div class="stack"></div><aside class="notes">Same scan. Our model, 94 million parameters. Numbers: homr 0.2016 against ours 0.0956 on average over the 1,396 development lines, full stack, mean of three runs. Play ours, then the true score for comparison.</aside></section>`);
    const st2=s2.querySelector(".stack");
    st2.append(scan());
    const o=img(base+"ours.svg","our transcription"); o.classList.add("fragment","wipe");
    const bar2=$(`<div class="bar"></div>`);
    bar2.append(playBtn(base+"ours.mp3","Play cs2omr"),playBtn(base+"truth.mp3","Play the true score"));
    bar2.append($(`<div class="num"><small>homr</small>${fmt(hn)}</div>`),$(`<div class="num good"><small>cs2omr</small>${fmt(on)}</div>`));
    if(he!=null&&oe!=null) bar2.append($(`<div class="num"><small>edits homr / ours</small>${he} / ${oe}</div>`));
    if(ex.page){ st2.firstChild.remove(); const g=$(`<div class="pg"></div>`); g.append(scan(),o); st2.prepend(g); st2.append(bar2);} else st2.append($(`<div class="label">What cs2omr writes down</div>`),o,bar2);
    st2.append($(`<div class="small" style="font-size:.5em">${ex.id.startsWith('lieder')?'This page, OMR-NED (lower is better). Our model: homr cuts the systems, our reader reads them; one run, development page.':ex.page?'These four systems, OMR-NED (lower is better). Across all 1,396 development lines: homr 0.2016, cs2omr 0.0956 (mean of 3 runs). Page chosen as a showcase.':'This line, OMR-NED (lower is better). Across all 1,396 development lines: homr 0.2016, cs2omr 0.0956 (mean of 3 runs).'}</div>`));
    out.push(s2);
  }
  return out;
}
async function archiveSlides(items){
  const intro=$(`<section><h2>Music that only exists as a scan</h2><p class="sub">Archives hold thousands of pages that no one can search or hear. We read them and play them.</p><aside class="notes">Now the point of it. ARCHE, e-lautenwerk: pages in archives that only exist as images. With the model we take a page and we can play it.</aside></section>`);
  const out=[intro];
  if(STRICT) items=items.filter(()=>true);
  if(!items.length && STRICT) return [];
  if(!items.length){ out.push($(`<section><h3>Archive pages</h3>${pend("archive worker has not delivered yet")}</section>`)); return out; }
  for(const it of items){
    const base=`media/archive/${it.id}/`; if(STRICT && !(await has(base+"ours.svg"))) continue; const src=await getJSON(base+"source.json");
    const s=$(`<section><div class="eg-tag">${it.title||it.id}</div><div class="stack pagegrid"></div><aside class="notes">A printed piano reduction of Mahler, kept in the Gustav Mahler Archive (ARCHE), public domain. Scan on the left. Click: our transcription. Play it. There is no true score, so nobody has checked it note by note; by eye the piano part is close. The voice staff on the Lied page is not read.</aside></section>`);
    const st=s.querySelector(".stack"); const o=img(base+"ours.svg","our transcription"); o.classList.add("fragment","wipe"); const g=$(`<div class="pg"></div>`); g.append(img(base+"scan.jpg","archive scan"),o); st.append(g);
    const bar=$(`<div class="bar"></div>`); bar.append(playBtn(base+"ours.mp3","Play this page")); st.append(bar);
    if(src) st.append($(`<div class="small" style="font-size:.45em">ARCHE, Gustav Mahler Archive: <a href="${src.page_url}">${src.source_title}</a>. Scan licence: ${src.licence_page_image}</div>`));
    if(src&&src.time_signature&&/^WRONG/.test(src.time_signature.verdict||"")) st.append($(`<div class="small" style="font-size:.45em">Not checked note by note. Time signature printed as ${src.time_signature.ours}, the scan says ${src.time_signature.on_scan.split(" at")[0]}; same bar length.</div>`));
    out.push(s);
  }
  return out;
}
function benchTable(B){
  const best=B.columns.slice(2).map((_,c)=>Math.min(...B.rows.map(r=>parseFloat(r.v[c])).filter(x=>!isNaN(x))));
  let h=`<table class="bench"><tr>${B.columns.map(c=>`<th>${c}</th>`).join("")}</tr>`;
  for(const r of B.rows){ h+=`<tr class="${r.ours?"ours":""}"><td>${r.sys}</td><td>${r.params}</td>`+r.v.map((v,c)=>`<td class="${parseFloat(v)===best[c]?"best":""}">${v}</td>`).join("")+"</tr>"; }
  h+=`</table><p class="small">${B.note||""}</p>`;
  document.getElementById("benchtable").innerHTML=h;
}

const COLS=[["olimpic_scanned","OLiMPiC scanned<br>1,396 lines"],["smb_dev2","SMB dev2<br>909 systems"],["drawn","OLiMPiC drawn<br>1,392 lines"],["lieder_pages","Lieder camera<br>pages"],["quartets_pages","Quartets camera<br>pages"],["imslp_piano","IMSLP piano<br>32 pages"]];
const SHOW=[["ours_full","cs2omr (ours)"],["homr","homr 0.7.1"],["copista-28m","copista-28m"],["Zeus","Zeus"],["Transcoda","Transcoda"],["Audiveris","Audiveris"],["Legato 1","Legato 1"],["Legato 2","Legato 2"],["Cecilia","Cecilia-OMR"],["rokot","rokot-omr-2b"]];
function pm(s){const m=String(s).replace(",","").match(/[\d.]+/); if(!m) return "n/a"; const v=parseFloat(m[0]); const ap=/about/.test(s)?"~":""; return ap+(v>=1000?(v/1000)+"B":v>=500?(v/1000).toFixed(2)+"B":v+"M");}
function benchTable2(B){
  let h=`<table class="bench"><tr><th>System</th><th>Params</th>${COLS.map(c=>`<th>${c[1]}</th>`).join("")}</tr>`;
  for(const [k,label] of SHOW){
    const r=B.rows.find(r=>(r.key||r.system).startsWith(k)||r.system.startsWith(k)); if(!r) continue;
    const ours=r.key==="ours_full";
    h+=`<tr class="${ours?"ours":""}"><td>${label}</td><td>${k==="homr"?"n/a":pm(r.params_m)}</td>`+COLS.map(([c])=>{
      const x=r.cells[c]; if(k==="homr"&&c==="imslp_piano") return "<td>-</td>"; if(!x||x.status!=="number"||x.value==null) return "<td>-</td>";
      const star=ours&&(c==="lieder_pages")?"*":"";
      return `<td class="${x.bold?"best":""}">${x.value.toFixed(3)}${star}</td>`;}).join("")+"</tr>";
  }
  h+=`</table><p class="small">OMR-NED, lower is better; - means not run or no public number. Bold: ours, same set, same scorer. * 24 development pages only, other systems 64. Quartets: four parts do not fit our piano format today.</p>`;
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
  const ea=document.getElementById("examples-anchor"), aa=document.getElementById("archive-anchor");
  for(const s of await exampleSlides(examples)) ea.before(s); ea.remove();
  let arch=await archiveSlides(items); if(STRICT && arch.length<=1) arch=[];
  for(const s of arch) aa.before(s); aa.remove();
  if(STRICT){const f=document.getElementById('smbfig'); if(f) f.remove(); const t=document.getElementById('trust'); if(t && !(await has(t.dataset.strictMedia))) t.remove();}
  const bj=await getJSON("media/benchmarks.json");
  if(bj&&bj.rows&&bj.rows[0]&&bj.rows[0].cells) benchTable2(bj); else benchTable(BENCH);
  sizeChart(SIZES);
  const cs=["assets/cut/consort.jpg","assets/cut/weiss-oval.jpg","assets/cut/heaven.jpg"];
  document.querySelectorAll(".slides>section:not(.title-slide)").forEach((s,i)=>{const im=new Image();im.className="corner";im.alt="";im.loading="lazy";im.src=cs[i%3];s.append(im);});
  const mobile=innerWidth<700&&innerHeight>innerWidth; if(mobile) document.documentElement.classList.add('mobile');
  Reveal.initialize({hash:true,controls:true,progress:true,slideNumber:"c/t",transition:"fade",width:mobile?640:1400,height:mobile?1000:800,margin:.04,plugins:[RevealNotes]});
  Reveal.on("slidechanged",stopAudio);
})();
