
(async () => {
  "use strict";
  let DATA = { profile: {}, dailyLogs: [], weeklyReports: [] };
  let dataLoadError = null;
  try {
    const response = await fetch("./data/progress.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load data/progress.json (" + response.status + ")");
    const source = await response.json();
    const p = source.profile || {};
    const status = value => value === true ? "completed" : value === false ? "not_completed" : (value || "not_reported");
    DATA = {
      profile: {
        heightCm: p.heightCm ?? null,
        startingWeightKg: p.startingWeightKg ?? null,
        goalWeightKg: p.goalWeightKg ?? null,
        calorieTarget: p.calorieTargetKcal ?? p.calorieTarget ?? null,
        proteinTargetG: p.proteinTargetG ?? null,
        timezone: p.timezone || "Asia/Kolkata"
      },
      dailyLogs: Array.isArray(source.daily) ? source.daily.map(item => ({
        date: item.date,
        weightKg: item.weightKg ?? null,
        caloriesKcal: item.caloriesKcal ?? null,
        proteinG: item.proteinG ?? null,
        studyHours: item.studyHours ?? null,
        sleepHours: item.sleepHours ?? null,
        notes: item.notes || "",
        habits: {
          faceWash: status(item.habits?.faceWash),
          minoxidil: status(item.habits?.minoxidil),
          scalpMassage: status(item.habits?.scalpMassage),
          biotin: status(item.habits?.biotin),
          charcoalMask: status(item.habits?.charcoalMask),
          faceScrub: status(item.habits?.faceScrub),
          dermaRoller: status(item.habits?.dermaRoller),
          gheeLips: status(item.habits?.gheeLips),
          b12: status(item.habits?.b12),
          vitaminD: status(item.habits?.vitaminD)
        }
      })) : [],
      weeklyReports: Array.isArray(source.weekly) ? source.weekly.map(item => ({
        weekLabel: item.weekLabel || ((item.weekStart || "") + " – " + (item.weekEnd || "")),
        averageWeightKg: item.averageWeightKg ?? null,
        averageCalories: item.averageCaloriesKcal ?? null,
        averageProtein: item.averageProteinG ?? null,
        studyHours: item.totalStudyHours ?? null,
        summary: item.summary || ""
      })) : []
    };
  } catch (error) {
    dataLoadError = error;
    console.error("Glow Journal data loading error:", error);
  }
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
  const currentDay = () => { const rows=allLogs(); return rows.find(x => x.date === todayISO()) || rows[rows.length-1] || null; };
  const currentWeight = () => { const a=allLogs().filter(x=>x.weightKg!=null); return a.length ? a[a.length-1].weightKg : (DATA.profile.startingWeightKg ?? null); };
  const habits = log => {
    const h = log?.habits || {};
    const status = value => value === true ? "completed" : value === false ? "not_completed" : (value || "not_reported");
    return [
      ["Face wash", status(h.faceWash)],
      ["Minoxidil", status(h.minoxidil ?? h.hairTreatment)],
      ["Scalp massage", status(h.scalpMassage ?? h.scalpCare)],
      ["Biotin", status(h.biotin ?? h.hairSupplement)],
      ["Charcoal mask", status(h.charcoalMask ?? h.weeklyMask)],
      ["Face scrub", status(h.faceScrub ?? h.exfoliation)],
      ["Derma roller", status(h.dermaRoller ?? h.skinTool)],
      ["Lip care", status(h.gheeLips ?? h.lipCare)],
      ["Vitamin B12", status(h.b12 ?? h.supplementA)],
      ["Vitamin D", status(h.vitaminD ?? h.scheduledSupplement)]
    ];
  };
  function chart(targetId, rows) {
    const el=$(targetId), pts=rows.filter(x=>x.weightKg!=null).slice(-12);
    if(!pts.length){el.innerHTML='<div class="empty-state">Your weight chart will grow as you add morning measurements.</div>';return;}
    if(pts.length===1){el.innerHTML='<div class="empty-state"><strong>'+pts[0].weightKg.toFixed(1)+' kg</strong><br>'+fmtDate(pts[0].date)+'</div>';return;}
    const vals=pts.map(x=>x.weightKg), min=Math.min(...vals)-1, max=Math.max(...vals)+1, w=640, h=170, pad=22;
    const xy=vals.map((v,i)=>({x:pad+i*(w-2*pad)/(vals.length-1),y:h-pad-(v-min)/(max-min)*(h-2*pad)}));
    const path=xy.reduce((d,p,i)=>{
      if(i===0)return "M"+p.x+","+p.y;
      const prev=xy[i-1],before=xy[i-2]||prev,next=xy[i+1]||p;
      const c1x=prev.x+(p.x-before.x)/6,c1y=prev.y+(p.y-before.y)/6;
      const c2x=p.x-(next.x-prev.x)/6,c2y=p.y-(next.y-prev.y)/6;
      return d+" C "+c1x+","+c1y+" "+c2x+","+c2y+" "+p.x+","+p.y;
    },"");
    const areaPath=path+" L "+xy[xy.length-1].x+","+(h-pad)+" L "+xy[0].x+","+(h-pad)+" Z";
    const grid=[pad,(h-pad+pad)/2,h-pad].map(y=>'<line class="chart-grid" x1="'+pad+'" y1="'+y+'" x2="'+(w-pad)+'" y2="'+y+'"/>').join("");
    const dots=xy.map((p,i)=>'<circle class="chart-point" cx="'+p.x+'" cy="'+p.y+'" r="4.5"><title>'+pts[i].weightKg+' kg · '+pts[i].date+'</title></circle>').join("");
    const labels=pts.map((p,i)=>'<text class="chart-label" x="'+xy[i].x+'" y="'+(h-2)+'" text-anchor="middle">'+new Date(p.date+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+'</text>').join("");
    const gradientId=targetId+"-gradient";
    el.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Weight trend chart"><defs><linearGradient id="'+gradientId+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--chart-fill)" stop-opacity=".38"/><stop offset="100%" stop-color="var(--chart-fill)" stop-opacity="0"/></linearGradient></defs>'+grid+'<path class="chart-area-fill" style="fill:url(#'+gradientId+')" d="'+areaPath+'"/><path class="chart-line" d="'+path+'"/>'+dots+labels+'</svg>';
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
    $("studyCaption").textContent=day?"Hours recorded on latest logged day":"Add a daily log to begin";
    $("snapshotDate").textContent=day ? fmtDate(day.date) : fmtDate(todayISO());
    $("habitSnapshot").innerHTML=day?habits(day).map(([name,val])=>'<div class="habit-item"><span>'+name+'</span><span class="status '+(val==="completed"?"": "off")+'">'+({completed:"Completed",partial:"Partial",not_completed:"Not completed",not_due:"Not due",not_reported:"Not reported"}[val]||"Not reported")+'</span></div>').join(""):'<div class="empty-state compact">Your daily habits will appear here after your first log.</div>';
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
      Object.entries({faceWash:"hFaceWash",hairTreatment:"hHairTreatment",scalpCare:"hScalpCare",hairSupplement:"hHairSupplement",weeklyMask:"hWeeklyMask",exfoliation:"hExfoliation",skinTool:"hSkinTool",lipCare:"hLipCare",supplementA:"sSupplementA",scheduledSupplement:"sScheduled"}).forEach(([k,id])=>$(id).checked=(h[k]===true || h[k]==="completed"));
    }
    dialog.showModal();
  }
  const closeDialogSmooth=()=>{
    if(!dialog.open||dialog.classList.contains("is-closing"))return;
    dialog.classList.add("is-closing");
    window.setTimeout(()=>{dialog.close();dialog.classList.remove("is-closing");},190);
  };
  dialog.querySelector(".close-btn").addEventListener("click",event=>{event.preventDefault();closeDialogSmooth();});
  dialog.addEventListener("cancel",event=>{event.preventDefault();closeDialogSmooth();});
  $("addLogBtn").addEventListener("click",openDialog);
  $("cancelLog").addEventListener("click",closeDialogSmooth);
  $("dailyForm").addEventListener("submit",event=>{
    event.preventDefault();
    const date=$("logDate").value; if(!date)return;
    const rec={date,weightKg:safeNum($("logWeight").value),caloriesKcal:safeNum($("logCalories").value),proteinG:safeNum($("logProtein").value),studyHours:safeNum($("logStudy").value),sleepHours:safeNum($("logSleep").value),notes:$("logNotes").value.trim(),habits:{
      faceWash:$("hFaceWash").checked,hairTreatment:$("hHairTreatment").checked,scalpCare:$("hScalpCare").checked,hairSupplement:$("hHairSupplement").checked,
      weeklyMask:$("hWeeklyMask").checked,exfoliation:$("hExfoliation").checked,skinTool:$("hSkinTool").checked,lipCare:$("hLipCare").checked,
      supplementA:$("sSupplementA").checked,scheduledSupplement:$("sScheduled").checked
    }};
    logs=logs.filter(x=>x.date!==date); logs.push(rec); save(); closeDialogSmooth(); render(); toast("Daily log saved on this device.");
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
    const updateSection=()=>{
      document.querySelectorAll(".page-section").forEach(s=>s.classList.toggle("hidden",s.id!==id));
      document.querySelectorAll(".nav-link").forEach(n=>n.classList.toggle("active",n===a));
      history.replaceState(null,"","#"+id); $("sidebar").classList.remove("open"); window.scrollTo({top:0,behavior:"smooth"});
    };
    if(typeof document.startViewTransition==="function") document.startViewTransition(updateSection);
    else updateSection();
  }));
  document.querySelectorAll(".module-card").forEach(a=>a.addEventListener("click",event=>{event.preventDefault(); const id=a.getAttribute("href").slice(1); document.querySelector('.nav-link[data-section="'+id+'"]')?.click();}));
  $("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",timeZone:"Asia/Kolkata"}).toUpperCase();
  render();
  if (dataLoadError) toast("Progress JSON could not be loaded. Check data/progress.json and refresh.");
  else toast("Progress data loaded from GitHub.");
})();



/* ROUND 2 PRESENTATION FX — isolated from data and form logic */
(function glowJournalPresentationFX(){
  "use strict";
  const root=document.documentElement;
  const reducedQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
  const fineQuery=window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduced=()=>reducedQuery.matches;

  // Activate Inter-specific optical sizing and OpenType features only after the local face loads.
  if(document.fonts&&document.fonts.load){
    document.fonts.load('400 14px "Inter"').then(function(loaded){
      if(loaded&&loaded.length)root.classList.add("inter-loaded");
    }).catch(function(){});
  }

  // Progressive topbar blur follows scroll position; the listener does no repeated DOM querying.
  const topbar=document.querySelector(".topbar");
  const addButton=document.getElementById("addLogBtn");
  let topbarFrame=0;
  let buttonRect=null;
  function measureButton(){if(addButton)buttonRect=addButton.getBoundingClientRect();}
  function updateScrollEdge(){
    if(topbarFrame)return;
    topbarFrame=requestAnimationFrame(function(){
      topbarFrame=0;
      const progress=Math.max(0,Math.min(1,window.scrollY/72));
      if(topbar){
        topbar.style.setProperty("--scroll-progress",progress.toFixed(3));
        topbar.classList.toggle("is-scrolled",progress>.025);
      }
      measureButton();
    });
  }
  window.addEventListener("scroll",updateScrollEdge,{passive:true});
  window.addEventListener("resize",function(){updateScrollEdge();measureButton();},{passive:true});
  updateScrollEdge();
  measureButton();

  // Reveal content as it enters view. Observer is refreshed for cards added after the JSON render.
  if(!reduced()&&"IntersectionObserver" in window){
    const revealObserver=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add("fx-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },{threshold:.08,rootMargin:"0px 0px -36px 0px"});
    function observeReveals(scope){
      const nodes=[];
      if(scope&&scope.nodeType===1&&scope.matches&&scope.matches(".stat-card,.panel,.module-card,.weekly-card"))nodes.push(scope);
      if(scope&&scope.querySelectorAll)nodes.push.apply(nodes,scope.querySelectorAll(".stat-card,.panel,.module-card,.weekly-card"));
      nodes.forEach(function(node){
        if(node.dataset.fxReveal)return;
        node.dataset.fxReveal="1";
        const parent=node.parentElement;
        const siblings=parent?Array.from(parent.children).filter(function(s){return s.matches(".stat-card,.panel,.module-card,.weekly-card");}):[];
        node.style.setProperty("--reveal-delay",Math.min(siblings.indexOf(node),5)*48+"ms");
        node.classList.add("fx-reveal");
        revealObserver.observe(node);
      });
    }
    observeReveals(document);
    const contentObserver=new MutationObserver(function(records){
      records.forEach(function(record){
        record.addedNodes.forEach(function(node){if(node.nodeType===1)observeReveals(node);});
      });
    });
    contentObserver.observe(document.body,{childList:true,subtree:true});
  }

  // Count each stat once, after the real value is rendered. The final string is restored verbatim.
  if(!reduced()&&"MutationObserver" in window){
    const statObserver=new MutationObserver(function(records){
      records.forEach(function(record){
        const el=record.target;
        if(!el.classList||!el.classList.contains("stat-value")||el.dataset.fxCounted)return;
        const node=el.firstChild;
        if(!node||node.nodeType!==3)return;
        const finalText=node.textContent.trim();
        const target=Number(finalText.replace(/,/g,""));
        if(!finalText||!Number.isFinite(target))return;
        el.dataset.fxCounted="1";
        const decimals=(finalText.split(".")[1]||"").length;
        const start=performance.now();
        const duration=600;
        function tick(now){
          const t=Math.min(1,(now-start)/duration);
          const eased=1-Math.pow(1-t,4);
          node.textContent=(target*eased).toFixed(decimals);
          if(t<1)requestAnimationFrame(tick);
          else node.textContent=finalText;
        }
        requestAnimationFrame(tick);
      });
    });
    document.querySelectorAll(".stat-value").forEach(function(el){
      statObserver.observe(el,{childList:true,subtree:true,characterData:true});
    });
  }

  // Reduced-motion devices retain the static visual system, without cursor effects or animated counters.
  if(reduced()||!fineQuery.matches)return;

  const glassSelector=".stat-card,.panel,.module-card,.weekly-card,.quote-card";
  const nav=document.querySelector(".nav");
  const ambient=document.querySelector(".ambient-orbs");
  const ambientLight=document.createElement("div");
  ambientLight.className="cursor-ambient-light";
  ambientLight.setAttribute("aria-hidden","true");
  if(ambient)ambient.appendChild(ambientLight);

  const tooltip=document.createElement("div");
  tooltip.className="chart-glass-tooltip";
  tooltip.setAttribute("role","tooltip");
  tooltip.setAttribute("aria-hidden","true");
  document.body.appendChild(tooltip);

  let viewportWidth=Math.max(1,window.innerWidth);
  let viewportHeight=Math.max(1,window.innerHeight);
  let targetLightX=50,targetLightY=50,lightX=50,lightY=50;
  let pointerX=0,pointerY=0;
  let currentSurface=null,surfaceRect=null,surfaceX=50,surfaceY=50;
  let tiltX=0,tiltY=0,targetTiltX=0,targetTiltY=0;
  let magnetX=0,magnetY=0,targetMagnetX=0,targetMagnetY=0;
  let tooltipX=0,tooltipY=0,tooltipTargetX=0,tooltipTargetY=0,tooltipVisible=false;
  let frame=0;
  let currentDot=null;

  function requestFrame(){if(!frame)frame=requestAnimationFrame(renderFrame);}
  function clamp(v,min,max){return Math.max(min,Math.min(max,v));}

  function setNavPill(link){
    if(!nav)return;
    const target=link||nav.querySelector(".nav-link.active");
    if(!target){nav.style.setProperty("--nav-pill-opacity","0");return;}
    const navBox=nav.getBoundingClientRect();
    const itemBox=target.getBoundingClientRect();
    nav.style.setProperty("--nav-pill-y",(itemBox.top-navBox.top)+"px");
    nav.style.setProperty("--nav-pill-height",itemBox.height+"px");
    nav.style.setProperty("--nav-pill-opacity","1");
  }
  if(nav){
    setNavPill();
    nav.addEventListener("pointerover",function(event){
      const link=event.target.closest(".nav-link");
      if(link&&nav.contains(link))setNavPill(link);
    });
    nav.addEventListener("pointerout",function(event){
      if(!nav.contains(event.relatedTarget))setNavPill();
    });
  }

  function enterSurface(surface){
    if(!surface)return;
    if(currentSurface!==surface){
      if(currentSurface){
        currentSurface.classList.remove("fx-spotlight","fx-tilt");
        currentSurface.style.setProperty("--tilt-x","0deg");
        currentSurface.style.setProperty("--tilt-y","0deg");
      }
      currentSurface=surface;
      surfaceRect=surface.getBoundingClientRect();
      currentSurface.classList.add("fx-spotlight");
      if(surface.matches(".stat-card,.module-card"))currentSurface.classList.add("fx-tilt");
    }
  }
  function leaveSurface(surface){
    if(currentSurface!==surface)return;
    currentSurface.classList.remove("fx-spotlight","fx-tilt");
    currentSurface.style.setProperty("--tilt-x","0deg");
    currentSurface.style.setProperty("--tilt-y","0deg");
    currentSurface=null;
    surfaceRect=null;
    targetTiltX=0;targetTiltY=0;
    requestFrame();
  }

  document.addEventListener("pointerover",function(event){
    const surface=event.target.closest(glassSelector);
    if(surface)enterSurface(surface);
    const point=event.target.closest(".chart-point");
    if(point){
      currentDot=point;
      const title=point.querySelector("title");
      tooltip.textContent=title?title.textContent:"";
      tooltip.classList.add("is-visible");
      tooltip.setAttribute("aria-hidden","false");
      tooltipVisible=true;
    }
  });
  document.addEventListener("pointerout",function(event){
    const fromSurface=event.target.closest(glassSelector);
    const toSurface=event.relatedTarget&&event.relatedTarget.closest?event.relatedTarget.closest(glassSelector):null;
    if(fromSurface&&fromSurface!==toSurface)leaveSurface(fromSurface);
    const fromPoint=event.target.closest(".chart-point");
    const toPoint=event.relatedTarget&&event.relatedTarget.closest?event.relatedTarget.closest(".chart-point"):null;
    if(fromPoint&&!toPoint){
      currentDot=null;tooltipVisible=false;tooltip.classList.remove("is-visible");tooltip.setAttribute("aria-hidden","true");
    }
  });

  function onPointerMove(event){
    pointerX=event.clientX;pointerY=event.clientY;
    targetLightX=clamp(pointerX/viewportWidth*100,0,100);
    targetLightY=clamp(pointerY/viewportHeight*100,0,100);
    if(currentSurface&&surfaceRect){
      surfaceX=clamp((pointerX-surfaceRect.left)/Math.max(1,surfaceRect.width)*100,0,100);
      surfaceY=clamp((pointerY-surfaceRect.top)/Math.max(1,surfaceRect.height)*100,0,100);
      if(currentSurface.matches(".stat-card,.module-card")){
        targetTiltX=clamp((surfaceX-50)/50*2.5,-2.5,2.5);
        targetTiltY=clamp((50-surfaceY)/50*2.5,-2.5,2.5);
      }
    }
    if(buttonRect){
      const dx=pointerX< buttonRect.left?buttonRect.left-pointerX:(pointerX>buttonRect.right?pointerX-buttonRect.right:0);
      const dy=pointerY< buttonRect.top?buttonRect.top-pointerY:(pointerY>buttonRect.bottom?pointerY-buttonRect.bottom:0);
      if(Math.hypot(dx,dy)<=60){
        targetMagnetX=clamp((pointerX-(buttonRect.left+buttonRect.width/2))*.10,-5,5);
        targetMagnetY=clamp((pointerY-(buttonRect.top+buttonRect.height/2))*.10,-5,5);
      }else{targetMagnetX=0;targetMagnetY=0;}
    }
    if(currentDot){tooltipTargetX=pointerX;tooltipTargetY=pointerY;}
    requestFrame();
  }
  window.addEventListener("pointermove",onPointerMove,{passive:true});

  window.addEventListener("resize",function(){
    viewportWidth=Math.max(1,window.innerWidth);viewportHeight=Math.max(1,window.innerHeight);
    updateScrollEdge();
    if(nav)setNavPill();
  },{passive:true});

  function renderFrame(){
    frame=0;
    lightX+=(targetLightX-lightX)*.08;
    lightY+=(targetLightY-lightY)*.08;
    ambientLight.style.setProperty("--light-x",lightX.toFixed(2)+"%");
    ambientLight.style.setProperty("--light-y",lightY.toFixed(2)+"%");
    if(currentSurface){
      currentSurface.style.setProperty("--mx",surfaceX.toFixed(2)+"%");
      currentSurface.style.setProperty("--my",surfaceY.toFixed(2)+"%");
    }
    tiltX+=(targetTiltX-tiltX)*.16;
    tiltY+=(targetTiltY-tiltY)*.16;
    if(currentSurface&&currentSurface.classList.contains("fx-tilt")){
      currentSurface.style.setProperty("--tilt-x",tiltX.toFixed(2)+"deg");
      currentSurface.style.setProperty("--tilt-y",tiltY.toFixed(2)+"deg");
    }
    magnetX+=(targetMagnetX-magnetX)*.20;
    magnetY+=(targetMagnetY-magnetY)*.20;
    if(addButton){
      addButton.style.setProperty("--mag-x",magnetX.toFixed(2)+"px");
      addButton.style.setProperty("--mag-y",magnetY.toFixed(2)+"px");
    }
    if(tooltipVisible){
      tooltipX+=(tooltipTargetX-tooltipX)*.34;
      tooltipY+=(tooltipTargetY-tooltipY)*.34;
      tooltip.style.setProperty("--tip-x",tooltipX.toFixed(1)+"px");
      tooltip.style.setProperty("--tip-y",tooltipY.toFixed(1)+"px");
    }
    const active=Math.abs(targetLightX-lightX)>.08||Math.abs(targetLightY-lightY)>.08||
      Math.abs(targetTiltX-tiltX)>.03||Math.abs(targetTiltY-tiltY)>.03||
      Math.abs(targetMagnetX-magnetX)>.03||Math.abs(targetMagnetY-magnetY)>.03||
      (tooltipVisible&&(Math.abs(tooltipTargetX-tooltipX)>.3||Math.abs(tooltipTargetY-tooltipY)>.3));
    if(active)requestFrame();
  }
})();
