
(() => {
  "use strict";
  const DATA = window.GLOW_DATA || { profile: {}, dailyLogs: [], weeklyReports: [] };
  const $ = id => document.getElementById(id);
  const STORE = "glowJournalDailyLogsV1";
  const todayISO = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return p.year + "-" + p.month + "-" + p.day;
  };
  const safeNum = value => value === "" || value == null ? null : Number(value);
  let logs = [];
  try { logs = JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { logs = []; }
  const save = () => localStorage.setItem(STORE, JSON.stringify(logs));
  const allLogs = () => {
    const map = new Map();
    (DATA.dailyLogs || []).forEach(x => map.set(x.date, x));
    logs.forEach(x => map.set(x.date, x));
    return Array.from(map.values()).sort((a,b) => a.date.localeCompare(b.date));
  };
  const fmtDate = value => value ? new Date(value + "T12:00:00").toLocaleDateString("en-IN", {day:"numeric", month:"short", year:"numeric"}) : "—";
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = message => { const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2400); };
  const currentDay = () => allLogs().find(x => x.date === todayISO());
  const currentWeight = () => { const a=allLogs().filter(x=>x.weightKg!=null); return a.length ? a[a.length-1].weightKg : (DATA.profile.startingWeightKg ?? null); };
  const habits = log => {
    const h=log?.habits || {};
    return [["Face wash",h.faceWash],["Hair treatment",h.hairTreatment],["Scalp care",h.scalpCare],["Hair supplement",h.hairSupplement],["Weekly skincare",h.weeklyMask],["Exfoliation",h.exfoliation],["Skincare tool",h.skinTool],["Lip care",h.lipCare],["Daily supplement",h.supplementA],["Scheduled supplement",h.scheduledSupplement]];
  };
  function chart(targetId, rows) {
    const el=$(targetId), pts=rows.filter(x=>x.weightKg!=null).slice(-12);
    if(!pts.length){el.innerHTML='<div class="empty-state">Your weight chart will grow as you add morning measurements.</div>';return;}
    if(pts.length===1){el.innerHTML='<div class="empty-state"><strong>'+pts[0].weightKg.toFixed(1)+' kg</strong><br>'+fmtDate(pts[0].date)+'</div>';return;}
    const vals=pts.map(x=>x.weightKg), min=Math.min(...vals)-1, max=Math.max(...vals)+1, w=640, h=170, pad=22;
    const xy=vals.map((v,i)=>({x:pad+i*(w-2*pad)/(vals.length-1),y:h-pad-(v-min)/(max-min)*(h-2*pad)}));
    const path=xy.map((p,i)=>(i?"L":"M")+p.x+","+p.y).join(" ");
    const dots=xy.map((p,i)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4.5" fill="#829582" stroke="#fffefa" stroke-width="2"><title>'+pts[i].weightKg+' kg · '+pts[i].date+'</title></circle>').join("");
    const labels=pts.map((p,i)=>'<text x="'+xy[i].x+'" y="'+(h-2)+'" text-anchor="middle" font-size="10" fill="#929c91">'+new Date(p.date+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+'</text>').join("");
    el.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Weight trend chart"><path d="'+path+'" fill="none" stroke="#829582" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+dots+labels+'</svg>';
  }
  function render() {
    const rows=allLogs(), weight=currentWeight(), day=currentDay(), goal=DATA.profile.goalWeightKg ?? null, start=DATA.profile.startingWeightKg ?? null;
    const progress=(weight!=null && goal!=null && start!=null && start!==goal)?Math.max(0,Math.min(100,(start-weight)/(start-goal)*100)):0;
    $("currentWeight").innerHTML=(weight==null?"—":weight.toFixed(1))+' <small>kg</small>';
    $("bodyWeight").innerHTML=(weight==null?"—":weight.toFixed(1))+' <small>kg</small>';
    $("weightDelta").textContent=goal==null?"Goal: set privately":"Goal: "+goal+" kg";
    $("weightProgress").style.width=progress+"%";
    $("weightProgressText").textContent=(weight!=null&&goal!=null&&start!=null)?(weight<=goal?"Goal reached — maintain healthy habits":(Math.max(0,weight-goal).toFixed(1)+" kg to goal")):"Add a baseline and target in your private copy";
    $("remainingWeight").textContent=(weight!=null&&goal!=null)?(Math.max(0,weight-goal).toFixed(1)+" kg to go"):"Set a private target";
    $("todayCalories").innerHTML=(day?.caloriesKcal ?? "—")+' <small>kcal</small>';
    $("todayProtein").innerHTML=(day?.proteinG ?? "—")+' <small>g</small>';
    $("todayStudy").innerHTML=(day?.studyHours ?? "—")+' <small>hrs</small>';
    $("calorieProgress").style.width=(DATA.profile.calorieTarget?Math.min(100,(day?.caloriesKcal||0)/DATA.profile.calorieTarget*100):0)+"%";
    $("proteinProgress").style.width=(DATA.profile.proteinTargetG?Math.min(100,(day?.proteinG||0)/DATA.profile.proteinTargetG*100):0)+"%";
    $("calorieCaption").textContent=day?(DATA.profile.calorieTarget?Math.round((day.caloriesKcal||0)/DATA.profile.calorieTarget*100)+"% of private target":"Target not set in public source"):"Add a daily log to begin";
    $("proteinCaption").textContent=day?(DATA.profile.proteinTargetG?Math.round((day.proteinG||0)/DATA.profile.proteinTargetG*100)+"% of private target":"Target not set in public source"):"Add a daily log to begin";
    $("studyCaption").textContent=day?"Hours recorded today":"Add a daily log to begin";
    $("snapshotDate").textContent=fmtDate(todayISO());
    $("habitSnapshot").innerHTML=day?habits(day).map(([name,val])=>'<div class="habit-item"><span>'+name+'</span><span class="status '+(val?"":"off")+'">'+(val?"Completed":"Not recorded")+'</span></div>').join(""):'<div class="empty-state compact">Your daily habits will appear here after your first log.</div>';
    chart("weightChart",rows); chart("bodyWeightChart",rows);
    $("bodyTable").innerHTML=rows.length?rows.slice().reverse().map(x=>'<tr><td>'+fmtDate(x.date)+'</td><td>'+(x.weightKg??"—")+' kg</td><td>'+(x.caloriesKcal??"—")+'</td><td>'+(x.proteinG??"—")+' g</td></tr>').join(""):'<tr><td colspan="4" class="empty-cell">Daily logs will appear here.</td></tr>';
    const studyRows=rows.filter(x=>x.studyHours!=null);
    $("studyTable").innerHTML=studyRows.slice().reverse().map(x=>'<tr><td>'+fmtDate(x.date)+'</td><td>'+x.studyHours+' hrs</td><td>'+escapeHtml(x.notes||"—")+'</td></tr>').join("")||'<tr><td colspan="3" class="empty-cell">Your study logs will appear here.</td></tr>';
    $("allStudy").innerHTML=rows.reduce((s,x)=>s+(x.studyHours||0),0).toFixed(1)+' <small>hrs</small>';
    const since=new Date(); since.setDate(since.getDate()-6);
    $("weekStudy").innerHTML=rows.filter(x=>x.date>=since.toISOString().slice(0,10)).reduce((s,x)=>s+(x.studyHours||0),0).toFixed(1)+' <small>hrs</small>';
    const weekly=DATA.weeklyReports||[];
    $("weeklyCards").innerHTML=weekly.length?weekly.slice().reverse().map(w=>'<article class="weekly-card"><h3>'+escapeHtml(w.weekLabel||w.week||"Weekly review")+'</h3><div class="weekly-metrics">'+(w.averageWeightKg!=null?'<span>Avg weight <b>'+w.averageWeightKg+' kg</b></span>':'')+(w.averageCalories!=null?'<span>Avg calories <b>'+w.averageCalories+'</b></span>':'')+(w.averageProtein!=null?'<span>Avg protein <b>'+w.averageProtein+' g</b></span>':'')+(w.studyHours!=null?'<span>Study <b>'+w.studyHours+' hrs</b></span>':'')+'</div>'+(w.summary?'<p class="muted small-text">'+escapeHtml(w.summary)+'</p>':'')+'</article>').join(""):'<div class="empty-state">No weekly reviews added yet. Keep personal reports in your private Notion archive.</div>';
  }
  const dialog=$("logDialog");
  function openDialog() {
    $("logDate").value=todayISO();
    const old=allLogs().find(x=>x.date===todayISO());
    $("dailyForm").reset(); $("logDate").value=todayISO();
    if(old) {
      $("logWeight").value=old.weightKg??""; $("logCalories").value=old.caloriesKcal??""; $("logProtein").value=old.proteinG??"";
      $("logStudy").value=old.studyHours??""; $("logSleep").value=old.sleepHours??""; $("logNotes").value=old.notes||"";
      const h=old.habits||{};
      Object.entries({faceWash:"hFaceWash",hairTreatment:"hHairTreatment",scalpCare:"hScalpCare",hairSupplement:"hHairSupplement",weeklyMask:"hWeeklyMask",exfoliation:"hExfoliation",skinTool:"hSkinTool",lipCare:"hLipCare",supplementA:"sSupplementA",scheduledSupplement:"sScheduled"}).forEach(([k,id])=>$(id).checked=!!h[k]);
    }
    dialog.showModal();
  }
  $("addLogBtn").addEventListener("click",openDialog);
  $("cancelLog").addEventListener("click",()=>dialog.close());
  $("dailyForm").addEventListener("submit",event=>{
    event.preventDefault();
    const date=$("logDate").value; if(!date)return;
    const rec={date,weightKg:safeNum($("logWeight").value),caloriesKcal:safeNum($("logCalories").value),proteinG:safeNum($("logProtein").value),studyHours:safeNum($("logStudy").value),sleepHours:safeNum($("logSleep").value),notes:$("logNotes").value.trim(),habits:{
      faceWash:$("hFaceWash").checked,hairTreatment:$("hHairTreatment").checked,scalpCare:$("hScalpCare").checked,hairSupplement:$("hHairSupplement").checked,
      weeklyMask:$("hWeeklyMask").checked,exfoliation:$("hExfoliation").checked,skinTool:$("hSkinTool").checked,lipCare:$("hLipCare").checked,
      supplementA:$("sSupplementA").checked,scheduledSupplement:$("sScheduled").checked
    }};
    logs=logs.filter(x=>x.date!==date); logs.push(rec); save(); dialog.close(); render(); toast("Daily log saved on this device.");
  });
  $("exportBtn").addEventListener("click",()=>{
    const data={profile:DATA.profile,dailyLogs:allLogs(),weeklyReports:DATA.weeklyReports||[],exportedAt:new Date().toISOString()};
    const a=document.createElement("a"), blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    a.href=URL.createObjectURL(blob); a.download="glow-journal-backup.json"; a.click(); URL.revokeObjectURL(a.href);
  });
  $("importInput").addEventListener("change",async event=>{
    const file=event.target.files[0]; if(!file)return;
    try { const data=JSON.parse(await file.text()); if(!Array.isArray(data.dailyLogs))throw new Error("Invalid backup"); logs=data.dailyLogs; save(); render(); toast("Backup imported."); }
    catch { toast("Could not import that JSON file."); }
    event.target.value="";
  });
  document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",event=>{
    event.preventDefault(); const id=a.dataset.section;
    document.querySelectorAll(".page-section").forEach(s=>s.classList.toggle("hidden",s.id!==id));
    document.querySelectorAll(".nav-link").forEach(n=>n.classList.toggle("active",n===a));
    history.replaceState(null,"","#"+id); $("sidebar").classList.remove("open"); window.scrollTo({top:0,behavior:"smooth"});
  }));
  document.querySelectorAll(".module-card").forEach(a=>a.addEventListener("click",event=>{event.preventDefault(); const id=a.getAttribute("href").slice(1); document.querySelector('.nav-link[data-section="'+id+'"]')?.click();}));
  $("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",timeZone:"Asia/Kolkata"}).toUpperCase();
  render();
})();
