import {escapeHTML,formatDate,getHabitStatus,shiftDate,todayISO} from "./data.js";

const HAIR_ITEMS=[
  {name:"Scalp massage",key:"scalpMassage",group:"hair"},
  {name:"Charcoal mask",key:"charcoalMask",group:"skin"},
  {name:"Face scrub",key:"faceScrub",group:"skin"},
  {name:"Ghee on lips",key:"lipCare",group:"skin"},
  {name:"Face wash",key:"faceWash",group:"skin"}
];

const SUPPLEMENTS=[
  {name:"Biotin",key:"biotin",className:"biotin"},
  {name:"Vitamin B12",key:"vitaminB12",className:"b12"},
  {name:"Vitamin D",key:"vitaminD",className:"vitamin-d"}
];

function habitStatusText(status){
  return ({
    completed:"Completed",
    not_completed:"Not completed",
    partial:"Partial",
    not_due:"Not due",
    not_reported:"Not reported"
  })[status]||"Not reported";
}

function supplementState(status){
  if(status==="completed")return {key:"taken",label:"Taken",mark:"✓"};
  if(status==="not_completed")return {key:"not-taken",label:"Not taken",mark:"×"};
  if(status==="partial")return {key:"partial",label:"Partial",mark:"½"};
  if(status==="not_due")return {key:"not-due",label:"Not due",mark:"–"};
  return {key:"not-reported",label:"Not reported",mark:"·"};
}

export function renderStatusPill(status,{supplement=false}={}){
  if(supplement){
    const state=supplementState(status);
    return '<span class="status status-pill status-pill--'+state.key+'">'+state.label+'</span>';
  }
  const className=status==="completed"?"taken":status==="not_completed"?"not-taken":status==="partial"?"partial":status==="not_due"?"not-due":"not-reported";
  return '<span class="status status-pill status-pill--'+className+'">'+habitStatusText(status)+'</span>';
}

export function renderDotStrip(logs,key,{tintClass=""}={}){
  const today=todayISO();
  const byDate=new Map(logs.map(log=>[log.date,log]));
  const dots=[];
  for(let offset=-6;offset<=0;offset++){
    const date=shiftDate(today,offset);
    const status=getHabitStatus(byDate.get(date),key);
    const state=status==="completed"?"is-complete":status==="not_completed"?"is-missed":status==="partial"?"is-partial":status==="not_due"?"is-not-due":"is-unreported";
    const label=habitStatusText(status);
    dots.push(
      '<span class="tracking-dot '+state+(date===today?" is-today":"")+'" title="'+escapeHTML(formatDate(date)+": "+label)+'" aria-label="'+escapeHTML(formatDate(date)+": "+label)+'"></span>'
    );
  }
  return '<div class="dot-strip '+tintClass+'" role="group" aria-label="Last seven days">'+dots.join("")+'</div>';
}

function renderTrackingRow(item,logs){
  const latest=logs.slice().reverse().find(log=>getHabitStatus(log,item.key)!=="not_reported")||null;
  const status=latest?getHabitStatus(latest,item.key):"not_reported";
  const label=latest?habitStatusText(status)+" · "+formatDate(latest.date):habitStatusText(status);
  const className=status==="completed"?"taken":status==="not_completed"?"not-taken":status==="partial"?"partial":status==="not_due"?"not-due":"not-reported";
  const pill='<span class="status status-pill status-pill--'+className+'">'+escapeHTML(label)+'</span>';
  return '<div class="tracking-row"><div class="tracking-row__top"><span class="tracking-row__name">'+item.name+'</span>'+pill+'</div><div class="tracking-row__history"><span>Last 7 days</span>'+renderDotStrip(logs,item.key)+'</div></div>';
}

export function renderHaircare(logs){
  const hairContainer=document.getElementById("hairTracking");
  const skinContainer=document.getElementById("skinTracking");
  if(!hairContainer||!skinContainer)return;
  if(!logs.length){
    const empty='<div class="empty-state">Add your first daily log to see your care routine history here.</div>';
    hairContainer.innerHTML=empty;
    skinContainer.innerHTML=empty;
    return;
  }
  hairContainer.innerHTML=HAIR_ITEMS.filter(item=>item.group==="hair").map(item=>renderTrackingRow(item,logs)).join("");
  skinContainer.innerHTML=HAIR_ITEMS.filter(item=>item.group==="skin").map(item=>renderTrackingRow(item,logs)).join("");
}

function adherence(logs,key,days){
  const today=todayISO();
  let taken=0,reported=0;
  for(let offset=-(days-1);offset<=0;offset++){
    const date=shiftDate(today,offset);
    const log=logs.find(entry=>entry.date===date);
    const status=getHabitStatus(log,key);
    if(status==="completed") { taken++; reported++; }
    else if(status==="not_completed") reported++;
  }
  return {percent:reported?Math.round(taken/reported*100):null,taken,reported};
}

function currentStreak(logs,key){
  const byDate=new Map(logs.map(log=>[log.date,log]));
  const today=todayISO();
  let cursor=today;
  const todayStatus=getHabitStatus(byDate.get(today),key);
  if(todayStatus==="not_completed"||todayStatus==="partial")return 0;
  if(todayStatus!=="completed"){
    cursor=shiftDate(today,-1);
    if(getHabitStatus(byDate.get(cursor),key)!=="completed")return 0;
  }
  let count=0;
  while(getHabitStatus(byDate.get(cursor),key)==="completed"){
    count++;
    cursor=shiftDate(cursor,-1);
  }
  return count;
}

function supplementCard(item,logs,todayLog){
  const status=getHabitStatus(todayLog,item.key);
  const state=supplementState(status);
  const takenLogs=logs.filter(log=>getHabitStatus(log,item.key)==="completed");
  const lastTaken=takenLogs.length?takenLogs[takenLogs.length-1].date:null;
  const week=adherence(logs,item.key,7);
  const month=adherence(logs,item.key,30);
  const weekValue=week.percent===null?"—":week.percent+"%";
  const monthValue=month.percent===null?"—":month.percent+"%";
  const streak=currentStreak(logs,item.key);
  const streakLabel=streak+" "+(streak===1?"day":"days");
  return `
    <article class="supplement-card supplement-card--${item.className}">
      <div class="supplement-card__head">
        <h2 class="supplement-card__title">${item.name}</h2>
        ${renderStatusPill(status,{supplement:true})}
      </div>
      <div class="supplement-card__metrics">
        <div class="supplement-metric"><span>Last taken</span><strong>${lastTaken?formatDate(lastTaken):"—"}</strong></div>
        <div class="supplement-metric"><span>Current streak</span><strong>${streakLabel}</strong></div>
        <div class="supplement-metric"><span>7-day adherence</span><strong>${weekValue}</strong></div>
        <div class="supplement-metric"><span>30-day adherence</span><strong>${monthValue}</strong></div>
      </div>
      <div class="supplement-card__history">
        <span class="supplement-card__history-label">Last 7 days · ${week.taken}/${week.reported} reported</span>
        ${renderDotStrip(logs,item.key,{tintClass:"dot-strip--"+item.className})}
      </div>
    </article>`;
}

function renderHistoryTable(logs){
  const tbody=document.getElementById("supplementHistoryBody");
  if(!tbody)return;
  if(!logs.length){
    tbody.innerHTML='<tr><td colspan="4" class="empty-cell">Your supplement history will appear here after your first log.</td></tr>';
    return;
  }
  const byDate=new Map(logs.map(log=>[log.date,log]));
  const dates=Array.from({length:14},(_,index)=>shiftDate(todayISO(),-index));
  tbody.innerHTML=dates.map(date=>{
    const log=byDate.get(date);
    const cells=SUPPLEMENTS.map(item=>{
      const state=supplementState(getHabitStatus(log,item.key));
      return '<td><span class="supplement-mark is-'+state.key+'" aria-label="'+state.label+'" title="'+state.label+'">'+state.mark+'</span></td>';
    }).join("");
    return '<tr><td>'+formatDate(date)+'</td>'+cells+'</tr>';
  }).join("");
}

function renderScheduleCards(profile){
  const section=document.getElementById("supplementSchedules");
  const container=document.getElementById("supplementScheduleCards");
  if(!section||!container)return;
  const schedules=Array.isArray(profile?.supplements)?profile.supplements:[];
  if(!schedules.length){
    section.hidden=true;
    container.innerHTML="";
    return;
  }
  section.hidden=false;
  container.innerHTML=schedules.map(item=>'<article class="supplement-schedule-card"><strong>'+escapeHTML(item.name||"")+'</strong>'+(item.dose?'<span>'+escapeHTML(item.dose)+'</span>':"")+(item.schedule?'<span>'+escapeHTML(item.schedule)+'</span>':"")+(item.note?'<p>'+escapeHTML(item.note)+'</p>':"")+'</article>').join("");
}

export function renderSupplements(logs,profile){
  const container=document.getElementById("supplementCards");
  if(!container)return;
  if(!logs.length){
    container.innerHTML='<div class="empty-state">Add your first daily log to see supplement tracking here.</div>';
  }else{
    const todayLog=logs.find(log=>log.date===todayISO())||null;
    container.innerHTML=SUPPLEMENTS.map(item=>supplementCard(item,logs,todayLog)).join("");
  }
  renderHistoryTable(logs);
  renderScheduleCards(profile);
}
