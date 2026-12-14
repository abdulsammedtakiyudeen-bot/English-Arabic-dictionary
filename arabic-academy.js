(() => {
"use strict";
const dataUrl="./arabic-academy-lessons.json";
const STORE="iald_scheduled_academy_progress_v1";
const list=document.getElementById("aaLessonList");
const $=s=>document.querySelector(s);
let lessons=[], studied=new Set(), activeFilter="all";
try{studied=new Set(JSON.parse(localStorage.getItem(STORE)||"[]").map(Number));}catch{}
const todayAccra=()=>{try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Accra",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}catch{return new Date().toISOString().slice(0,10);}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const prettyDate=iso=>iso?new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(iso+"T12:00:00Z")):"Available at launch";
const available=l=>!l.releaseDate||todayAccra()>=l.releaseDate;
function save(){try{localStorage.setItem(STORE,JSON.stringify([...studied]));}catch{}}
function updateProgress(){
 const n=studied.size, label=$("#aaProgressLabel"),bar=$("#aaProgressBar"),hint=$("#aaProgressHint");
 if(label)label.textContent=`${n} of ${lessons.length} studied`;
 if(bar)bar.style.width=(lessons.length?Math.min(100,n/lessons.length*100):0)+"%";
 if(hint)hint.textContent=n===0?"Start with any released lesson. Your progress is saved on this device.":`You have marked ${n} lesson${n===1?"":"s"} as studied. Released lessons remain available for revision.`;
}
function statusFor(l){if(studied.has(l.number))return ["Studied","done"];if(available(l))return ["Available",""];return ["Upcoming","upcoming"];}
function lessonCard(l){
 const isOpen=available(l),isDone=studied.has(l.number),[status,cls]=statusFor(l);
 const video=l.video?`<div class="aa-video" id="aaVideo${l.number}"><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(l.video)}?rel=0" title="${esc(l.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`:"";
 const watch=l.video?`<button class="aa-btn" type="button" data-watch="${l.number}">Watch lesson</button>`:`<span class="aa-btn secondary" aria-label="Video is being prepared">Video selection in progress</span>`;
 const vocab=(l.vocab||[]).map(v=>`<span>${esc(v)}</span>`).join("");
 return `<article class="aa-lesson" data-lesson="${l.number}">
  <div class="aa-lesson-top"><span class="aa-lesson-number">LESSON ${String(l.number).padStart(2,"0")}</span><span class="aa-status ${cls}">${status}</span></div>
  <h3>${esc(l.title)}</h3><p class="aa-date">${isOpen?"Released":"Unlocks"} · ${esc(prettyDate(l.releaseDate))}</p>
  <p class="aa-summary">${esc(l.summary)}</p>
  <div class="aa-objective"><strong>Learning focus:</strong> ${esc(l.objective)}</div>
  ${vocab?`<div class="aa-vocab" aria-label="Key vocabulary">${vocab}</div>`:""}
  <div class="aa-lesson-actions">${isOpen?watch:`<button class="aa-btn secondary" type="button" disabled>Unlocks on ${esc(prettyDate(l.releaseDate))}</button>`}
  ${isOpen?`<button class="aa-btn secondary" type="button" data-practice="${l.number}">Practice task</button><button class="aa-btn secondary" type="button" data-done="${l.number}">${isDone?"✓ Studied":"Mark as studied"}</button>`:""}</div>
  ${isOpen?`${video}${l.video?`<p class="aa-video-fallback"><a href="https://www.youtube.com/watch?v=${encodeURIComponent(l.video)}" target="_blank" rel="noopener noreferrer">Open this lesson on YouTube ↗</a></p>`:"<p class='aa-video-fallback'>The lecture video for this lesson will be added before its scheduled release.</p>"}<div class="aa-practice" id="aaPractice${l.number}"><strong>Try this activity</strong>${esc(l.practice)}</div>`:""}
 </article>`;
}
function render(){
 const filtered=lessons.filter(l=>activeFilter==="all"||(activeFilter==="available"&&available(l))||(activeFilter==="upcoming"&&!available(l))||(activeFilter==="completed"&&studied.has(l.number)));
 list.innerHTML=filtered.map(lessonCard).join("")||'<p class="aa-empty">No lessons in this filter yet.</p>';
 list.querySelectorAll("[data-watch]").forEach(b=>b.addEventListener("click",()=>{
  const card=b.closest(".aa-lesson"),v=card.querySelector(".aa-video");if(!v)return;
  const was=v.classList.contains("open");
  list.querySelectorAll(".aa-video.open").forEach(x=>x.classList.remove("open"));
  v.classList.toggle("open",!was);b.textContent=was?"Watch lesson":"Hide lesson";
 }));
 list.querySelectorAll("[data-practice]").forEach(b=>b.addEventListener("click",()=>{
  const p=document.getElementById("aaPractice"+b.dataset.practice);p?.classList.toggle("open");b.textContent=p?.classList.contains("open")?"Hide practice":"Practice task";
 }));
 list.querySelectorAll("[data-done]").forEach(b=>b.addEventListener("click",()=>{
  const n=Number(b.dataset.done);studied.add(n);save();render();updateProgress();
 }));
 updateProgress();
}
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll("[data-filter]").forEach(x=>x.classList.remove("active"));b.classList.add("active");activeFilter=b.dataset.filter;render();
}));
let lastLocalDay=todayAccra();
setInterval(()=>{const next=todayAccra();if(next!==lastLocalDay){lastLocalDay=next;render();}},30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){lastLocalDay=todayAccra();render();}});
fetch(dataUrl).then(r=>{if(!r.ok)throw new Error("Could not load Academy lessons.");return r.json();}).then(d=>{lessons=d;render();}).catch(()=>{
 list.innerHTML='<p class="aa-empty">The lesson list could not load. Please refresh the page when your internet connection is available.</p>';
});
})();