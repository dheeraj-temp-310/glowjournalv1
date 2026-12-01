import {escapeHTML,formatDate,getHabitStatus,shiftDate,todayISO} from "./data.js?v=20261201-gym-restday-cards-3";
import {getHabitStreakHealth,formatStreakCount} from "./streaks.js?v=20261201-gym-restday-cards-3";

const HAIR_ITEMS=[
  {name:"Minoxidil",key:"minoxidil",group:"hair"},
  {name:"Scalp massage",key:"scalpMassage",group:"hair"},
  {name:"Biotin",key:"biotin",group:"hair"},
  {name:"Charcoal mask",key:"charcoalMask",group:"skin"},
  {name:"Face scrub",key:"faceScrub",group:"skin"},
  {name:"Derma roller",key:"dermaRoller",group:"skin"},
  {name:"Ghee on lips",key:"lipCare",group:"skin"},
  {name:"Face wash",key:"faceWash",group:"skin"}
];

const SUPPLEMENTS=[
  {name:"Biotin",key:"biotin",className:"biotin"},
  {name:"Vitamin B12",key:"vitaminB12",className:"b12"},
  {name:"Creatine",key:"creatine",className:"creatine"}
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
  return '<span class="dot-strip '+tintClass+'" role="group" aria-label="Last seven days">'+dots.join("")+'</span>';
}

function renderTrackingRow(item,logs){
  const latest=logs.slice().reverse().find(log=>getHabitStatus(log,item.key)!=="not_reported")||null;
  const status=latest?getHabitStatus(latest,item.key):"not_reported";
  const label=latest?habitStatusText(status)+" · "+formatDate(latest.date):habitStatusText(status);
  const className=status==="completed"?"taken":status==="not_completed"?"not-taken":status==="partial"?"partial":status==="not_due"?"not-due":"not-reported";
  const pill='<span class="status status-pill status-pill--'+className+'">'+escapeHTML(label)+'</span>';
  const streak=getHabitStreakHealth(logs,item.key);
  const health='<span class="streak-health-chip streak-health--'+streak.health.key+'">'+streak.health.label+'</span>';
  return '<button type="button" class="tracking-row task-open" data-task-id="'+item.key+'" aria-label="Open '+escapeHTML(item.name)+' details"><span class="tracking-row__top"><span class="tracking-row__name">'+item.name+'</span>'+pill+'<span class="task-open-chevron" aria-hidden="true">↗</span></span><span class="tracking-row__history"><span>Last 7 days</span>'+renderDotStrip(logs,item.key)+'</span><span class="tracking-row__streak">'+health+'<span>Current '+formatStreakCount(streak.current)+' · Best '+formatStreakCount(streak.best)+'</span></span></button>';
}

export function renderHaircare(logs){
  const hairContainer=document.getElementById("hairTracking");
  const skinContainer=document.getElementById("skinTracking");
  if(!hairContainer||!skinContainer)return;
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

function supplementCard(item,logs,todayLog){
  const status=getHabitStatus(todayLog,item.key);
  const state=supplementState(status);
  const takenLogs=logs.filter(log=>getHabitStatus(log,item.key)==="completed");
  const lastTaken=takenLogs.length?takenLogs[takenLogs.length-1].date:null;
  const week=adherence(logs,item.key,7);
  const month=adherence(logs,item.key,30);
  const weekValue=week.percent===null?"—":week.percent+"%";
  const monthValue=month.percent===null?"—":month.percent+"%";
  const streak=getHabitStreakHealth(logs,item.key);
  const streakLabel=formatStreakCount(streak.current);
  const streakHealth='<span class="streak-health-chip streak-health--'+streak.health.key+'">'+streak.health.label+'</span>';
  return `
    <article class="supplement-card supplement-card--${item.className}">
      <div class="supplement-card__head">
        <button type="button" class="supplement-card__title task-open" data-task-id="${item.key}" aria-label="Open ${item.name} details">${item.name}<span aria-hidden="true">↗</span></button>
        ${renderStatusPill(status,{supplement:true})}
      </div>
      <div class="supplement-card__metrics">
        <div class="supplement-metric"><span>Last taken</span><strong>${lastTaken?formatDate(lastTaken):"—"}</strong></div>
        <div class="supplement-metric"><span>Current streak</span><strong>${streakLabel}</strong></div>
        <div class="supplement-metric"><span>Best streak</span><strong>${formatStreakCount(streak.best)}</strong></div>
        <div class="supplement-metric"><span>Streak health</span><strong>${streakHealth}</strong></div>
        <div class="supplement-metric"><span>7-day adherence</span><strong>${weekValue}</strong></div>
        <div class="supplement-metric"><span>30-day adherence</span><strong>${monthValue}</strong></div>
      </div>
      <div class="supplement-card__history">
        <span class="supplement-card__history-label">Last 7 days · ${week.taken}/${week.reported} reported</span>
        ${renderDotStrip(logs,item.key,{tintClass:"dot-strip--"+item.className})}
      </div>
    </article>`;
}

function vitaminDScheduleCard(logs){
  const today=todayISO();
  const todayLog=logs.find(log=>log.date===today)||null;
  const dueToday=isVitaminDScheduledDate(today);
  const todayStatus=getHabitStatus(todayLog,"vitaminD");
  const allDates=allVitaminDDates();
  const nextDate=dueToday&&todayStatus==="completed"
    ?allDates.find(date=>date>today)||null
    :allDates.find(date=>date>=today)||null;
  const completedDates=logs
    .filter(log=>isVitaminDScheduledDate(log.date)&&getHabitStatus(log,"vitaminD")==="completed")
    .map(log=>log.date)
    .sort();
  const lastTaken=completedDates.at(-1)||null;
  const streak=getHabitStreakHealth(logs,"vitaminD",{scheduledDates:allDates});
  const streakHealth='<span class="streak-health-chip streak-health--'+streak.health.key+'">'+streak.health.label+'</span>';

  let statusClass="not-due";
  let statusLabel="Not due";
  if(dueToday){
    if(todayStatus==="completed"){statusClass="taken";statusLabel="Taken";}
    else if(todayStatus==="not_completed"){statusClass="not-taken";statusLabel="Not taken";}
    else if(todayStatus==="partial"){statusClass="partial";statusLabel="Partial";}
    else {statusClass="due";statusLabel="Due today";}
  }

  return `
    <article class="supplement-card supplement-card--vitamin-d vitamin-d-scheduled-card">
      <div class="supplement-card__head">
        <button type="button" class="supplement-card__title task-open" data-task-id="vitaminD" aria-label="Open Vitamin D details">Vitamin D <span aria-hidden="true">↗</span></button>
        <span class="status status-pill status-pill--${statusClass}">${statusLabel}</span>
      </div>
      <div class="supplement-card__metrics">
        <div class="supplement-metric"><span>Last recorded dose</span><strong>${lastTaken?formatDate(lastTaken):"—"}</strong></div>
        <div class="supplement-metric"><span>Next scheduled dose</span><strong>${nextDate?formatDate(nextDate):"Schedule complete"}</strong></div>
        <div class="supplement-metric"><span>Current dose streak</span><strong>${formatStreakCount(streak.current)}</strong></div>
        <div class="supplement-metric"><span>Best dose streak</span><strong>${formatStreakCount(streak.best)}</strong></div>
        <div class="supplement-metric"><span>Streak health</span><strong>${streakHealth}</strong></div>
        <div class="supplement-metric"><span>Current interval</span><strong>${vitaminDIntervalLabel(nextDate)}</strong></div>
      </div>
      <p class="vitamin-d-card-note">${dueToday?"This is a scheduled date. Record the dose only if taken.":"Vitamin D is not scheduled every day. The next planned date is shown above."}</p>
    </article>`;
}

function renderHistoryTable(logs){
  const tbody=document.getElementById("supplementHistoryBody");
  if(!tbody)return;
  if(!logs.length){
    tbody.innerHTML='<tr><td colspan="5" class="empty-cell">Your supplement history will appear here after your first log.</td></tr>';
    return;
  }
  const byDate=new Map(logs.map(log=>[log.date,log]));
  const dates=Array.from({length:14},(_,index)=>shiftDate(todayISO(),-index));
  tbody.innerHTML=dates.map(date=>{
    const log=byDate.get(date);
    const dailyCells=SUPPLEMENTS.map(item=>{
      const state=supplementState(getHabitStatus(log,item.key));
      return '<td><span class="supplement-mark is-'+state.key+'" aria-label="'+state.label+'" title="'+state.label+'">'+state.mark+'</span></td>';
    }).join("");
    const vitaminDStatus=isVitaminDScheduledDate(date)
      ?getHabitStatus(log,"vitaminD")
      :"not_due";
    const vitaminDState=supplementState(vitaminDStatus);
    const vitaminDCell='<td><span class="supplement-mark is-'+vitaminDState.key+'" aria-label="'+(isVitaminDScheduledDate(date)?vitaminDState.label:"Not scheduled")+'" title="'+(isVitaminDScheduledDate(date)?vitaminDState.label:"Not scheduled")+'">'+vitaminDState.mark+'</span></td>';
    return '<tr><td>'+formatDate(date)+'</td>'+dailyCells+vitaminDCell+'</tr>';
  }).join("");
}

const VITAMIN_D_WEEKLY_DATES=[
  "2026-11-29",
  "2026-12-06",
  "2026-12-13",
  "2026-12-20"
];
const VITAMIN_D_FORTNIGHTLY_DATES=[
  "2027-01-03",
  "2027-01-17",
  "2027-01-31",
  "2027-02-14"
];
const VITAMIN_D_FOUR_WEEK_START="2027-03-07";
const VITAMIN_D_FOUR_WEEK_COUNT=100;
const VITAMIN_D_INTERVAL_DAYS=28;

export function getVitaminDSchedule(){
  const fourWeekly=createDateSeries(VITAMIN_D_FOUR_WEEK_START,VITAMIN_D_FOUR_WEEK_COUNT,VITAMIN_D_INTERVAL_DAYS);
  return {
    weekly:[...VITAMIN_D_WEEKLY_DATES],
    fortnightly:[...VITAMIN_D_FORTNIGHTLY_DATES],
    fourWeekly,
    allDates:[...VITAMIN_D_WEEKLY_DATES,...VITAMIN_D_FORTNIGHTLY_DATES,...fourWeekly].sort(),
    intervalDays:VITAMIN_D_INTERVAL_DAYS,
    fourWeeklyCount:VITAMIN_D_FOUR_WEEK_COUNT
  };
}

function allVitaminDDates(){
  return getVitaminDSchedule().allDates;
}

export function isVitaminDScheduledDate(date){
  return allVitaminDDates().includes(date);
}

function vitaminDIntervalLabel(date){
  if(!date)return "Schedule complete";
  if(date<="2026-12-20")return "Weekly · every 7 days";
  if(date<="2027-02-14")return "Fortnightly · every 14 days";
  return "Every 4 weeks · 28 days";
}

function addDaysISO(date,days){
  const [year,month,day]=date.split("-").map(Number);
  return new Date(Date.UTC(year,month-1,day+days)).toISOString().slice(0,10);
}

function createDateSeries(start,count,intervalDays){
  return Array.from({length:count},(_,index)=>addDaysISO(start,index*intervalDays));
}

function renderDatePills(dates){
  return '<div class="vitamin-d-date-pills">'+dates.map(date=>
    '<span class="vitamin-d-date-pill">'+formatDate(date)+'</span>'
  ).join("")+'</div>';
}

function renderScheduleCards(profile,logs=[]){
  const section=document.getElementById("supplementSchedules");
  const container=document.getElementById("supplementScheduleCards");
  if(!section||!container)return;

  const fourWeekDates=createDateSeries(
    VITAMIN_D_FOUR_WEEK_START,
    VITAMIN_D_FOUR_WEEK_COUNT,
    VITAMIN_D_INTERVAL_DAYS
  );
  const allDates=[
    ...VITAMIN_D_WEEKLY_DATES,
    ...VITAMIN_D_FORTNIGHTLY_DATES,
    ...fourWeekDates
  ];
  const today=todayISO();
  const todayLog=logs.find(log=>log.date===today)||null;
  const todayDoseTaken=isVitaminDScheduledDate(today)&&getHabitStatus(todayLog,"vitaminD")==="completed";
  const nextDate=allDates.find(date=>todayDoseTaken?date>today:date>=today)||null;
  const finalFourWeekDate=fourWeekDates[fourWeekDates.length-1];
  const fourWeekList=fourWeekDates.map((date,index)=>
    '<li><span class="vitamin-d-dose-number">'+(index+1)+'</span><time datetime="'+date+'">'+formatDate(date)+'</time></li>'
  ).join("");

  const vitaminDCard=
    '<article class="supplement-schedule-card vitamin-d-schedule-card">'+
      '<div class="vitamin-d-schedule-top">'+
        '<div><button type="button" class="supplement-card__title task-open" data-task-id="vitaminD" aria-label="Open Vitamin D details">Vitamin D <span aria-hidden="true">↗</span></button><span>Planned dates based on the schedule you provided</span></div>'+
        '<span class="vitamin-d-next">'+(nextDate?'Next planned · '+formatDate(nextDate):'No upcoming dates')+'</span>'+
      '</div>'+
      '<div class="vitamin-d-phases">'+
        '<section class="vitamin-d-phase">'+
          '<span class="vitamin-d-phase-label">Phase 1 · Weekly</span>'+
          '<strong>Every 7 days · 4 dates</strong>'+
          renderDatePills(VITAMIN_D_WEEKLY_DATES)+
        '</section>'+
        '<section class="vitamin-d-phase">'+
          '<span class="vitamin-d-phase-label">Phase 2 · Fortnightly</span>'+
          '<strong>Every 14 days · 4 dates</strong>'+
          renderDatePills(VITAMIN_D_FORTNIGHTLY_DATES)+
        '</section>'+
        '<section class="vitamin-d-phase vitamin-d-phase--monthly">'+
          '<span class="vitamin-d-phase-label">Phase 3 · Four-week cycle</span>'+
          '<strong>Every 28 days · 100 planned dates</strong>'+
          '<span>Starts '+formatDate(VITAMIN_D_FOUR_WEEK_START)+' and ends '+formatDate(finalFourWeekDate)+'</span>'+
          '<span>7 March 2027 is counted as date 1 of the 100.</span>'+
        '</section>'+
      '</div>'+
      '<details class="vitamin-d-all-dates">'+
        '<summary>View all 100 four-weekly dates</summary>'+
        '<ol class="vitamin-d-date-list">'+fourWeekList+'</ol>'+
      '</details>'+
    '</article>';

  const extraSchedules=(Array.isArray(profile?.supplements)?profile.supplements:[])
    .filter(item=>String(item.name||"").toLowerCase()!=="vitamin d")
    .map(item=>'<article class="supplement-schedule-card"><strong>'+escapeHTML(item.name||"")+'</strong>'+(item.dose?'<span>'+escapeHTML(item.dose)+'</span>':"")+(item.schedule?'<span>'+escapeHTML(item.schedule)+'</span>':"")+(item.note?'<p>'+escapeHTML(item.note)+'</p>':"")+'</article>');
  section.hidden=false;
  container.innerHTML=[vitaminDCard,...extraSchedules].join("");
}

export function renderSupplements(logs,profile){
  const container=document.getElementById("supplementCards");
  if(!container)return;
  const todayLog=logs.find(log=>log.date===todayISO())||null;
  container.innerHTML=[
    ...SUPPLEMENTS.map(item=>supplementCard(item,logs,todayLog)),
    vitaminDScheduleCard(logs)
  ].join("");
  renderHistoryTable(logs);
  renderScheduleCards(profile,logs);
}
