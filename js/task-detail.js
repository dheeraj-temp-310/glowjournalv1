import {escapeHTML,formatDate,getHabitStatus,shiftDate,todayISO} from "./data.js?v=20261201-render-recovery-1";
import {renderWeightChart} from "./render.js?v=20261204-habit-banner-direct-links-11";
import {getVitaminDSchedule,isVitaminDScheduledDate} from "./supplements.js?v=20261201-render-recovery-1";
import {getHabitStreakHealth,getMetricStreakHealth,formatStreakCount} from "./streaks.js?v=20261201-gym-restday-cards-4";

const TASKS={
  faceWash:{name:"Face wash",category:"Skincare",description:"Your face-wash check-ins and recorded history."},
  minoxidil:{name:"Minoxidil",category:"Haircare",description:"Your minoxidil check-ins and recorded history."},
  scalpMassage:{name:"Scalp massage",category:"Haircare",description:"Your scalp-massage check-ins and recorded history."},
  biotin:{name:"Biotin",category:"Supplement",description:"Your biotin check-ins and recorded history."},
  charcoalMask:{name:"Charcoal mask",category:"Skincare",description:"Your charcoal-mask check-ins and recorded history."},
  faceScrub:{name:"Face scrub",category:"Skincare",description:"Your face-scrub check-ins and recorded history."},
  dermaRoller:{name:"Derma roller",category:"Skincare",description:"Your derma-roller check-ins and recorded history."},
  lipCare:{name:"Lip care",category:"Skincare",description:"Your lip-care check-ins and recorded history."},
  vitaminB12:{name:"Vitamin B12",category:"Supplement",description:"Your Vitamin B12 check-ins and recorded history."},
  creatine:{name:"Creatine",category:"Supplement",description:"Your daily creatine check-ins and recorded history."},
  gym:{name:"Gym",category:"Strength training",description:"Your gym attendance, Monday to Saturday. Sunday is an automatic rest day."},
  tongueTwisters:{name:"Practice tongue twisters",category:"Personal development",description:"Your daily tongue-twister practice check-ins and consistency history."},
  pencilExercise:{name:"Pencil exercise",category:"Personal development",description:"Your daily pencil-exercise check-ins and consistency history."},
  vitaminD:{name:"Vitamin D",category:"Scheduled supplement",description:"Your staged Vitamin D schedule, planned dates and recorded doses."},
  calories:{name:"Calories",category:"Nutrition",type:"metric",field:"caloriesKcal",unit:"kcal",precision:0,description:"Daily calorie intake, seven-day trend and complete logged history."},
  protein:{name:"Protein",category:"Nutrition",type:"metric",field:"proteinG",unit:"g",precision:1,description:"Daily protein intake, seven-day trend and complete logged history."},
  weight:{name:"Weight",category:"Body",type:"metric",field:"weightKg",unit:"kg",precision:1,description:"Daily weight measurements, seven-day trend and complete history."},
  study:{name:"Study hours",category:"Focus",type:"metric",field:"studyHours",unit:"hrs",precision:1,description:"Daily study time, seven-day trend and complete study history."},
  pushups:{name:"Push-ups",category:"Strength",type:"metric",field:"pushups",unit:"reps",precision:0,description:"Daily push-up reps, seven-day trend and complete history."},
  pullups:{name:"Pull-ups",category:"Strength",type:"metric",field:"pullups",unit:"reps",precision:0,description:"Daily pull-up reps, seven-day trend and complete history."}
};

const $=id=>document.getElementById(id);
const sections=Array.from(document.querySelectorAll(".page-section"));
let parentSectionId="overview";
let currentTaskId=null;

function metricConfig(taskId){
  const task=TASKS[taskId];
  return task?.type==="metric"?task:null;
}

function metricValues(taskId,logs){
  const task=metricConfig(taskId);
  if(!task)return [];
  return logs
    .filter(log=>log.date<=todayISO()&&log[task.field]!==null&&log[task.field]!==undefined&&log[task.field]!==""&&Number.isFinite(Number(log[task.field])))
    .map(log=>({date:log.date,value:Number(log[task.field])}))
    .sort((a,b)=>a.date.localeCompare(b.date));
}

function metricWeek(taskId,logs){
  const task=metricConfig(taskId);
  const values=new Map(metricValues(taskId,logs).map(entry=>[entry.date,entry.value]));
  return Array.from({length:7},(_,index)=>{
    const date=shiftDate(todayISO(),index-6);
    return {date,value:values.has(date)?values.get(date):null};
  });
}

function formatMetric(value,task){
  return Number(value).toLocaleString("en-IN",{maximumFractionDigits:task.precision,minimumFractionDigits:task.precision})+" "+task.unit;
}

function statusDetails(status){
  return ({
    completed:{label:"Completed",className:"taken",mark:"✓",height:44},
    not_completed:{label:"Not completed",className:"not-taken",mark:"×",height:44},
    partial:{label:"Partial",className:"partial",mark:"½",height:30},
    not_due:{label:"Not due",className:"not-due",mark:"–",height:16},
    not_reported:{label:"Not reported",className:"not-reported",mark:"·",height:16},
    due:{label:"Due today",className:"due",mark:"!",height:24}
  })[status]||{label:"Not reported",className:"not-reported",mark:"·",height:16};
}

function getTaskStatus(taskId,date,byDate){
  if(taskId==="gym"&&new Date(date+"T12:00:00").getDay()===0)return "not_due";
  if(taskId==="vitaminD"&&!isVitaminDScheduledDate(date))return "not_due";
  const status=getHabitStatus(byDate.get(date),taskId);
  if(taskId==="vitaminD"&&date===todayISO()&&status==="not_reported")return "due";
  return status;
}

function latestCompleted(taskId,logs){
  const completed=logs.filter(log=>
    getHabitStatus(log,taskId)==="completed"&&
    (taskId!=="vitaminD"||isVitaminDScheduledDate(log.date))
  );
  return completed.length?completed[completed.length-1].date:null;
}

function getNextDose(logs){
  const today=todayISO();
  const schedule=getVitaminDSchedule();
  const todayLog=logs.find(log=>log.date===today);
  const doneToday=isVitaminDScheduledDate(today)&&getHabitStatus(todayLog,"vitaminD")==="completed";
  return schedule.allDates.find(date=>doneToday?date>today:date>=today)||null;
}

function taskStreak(taskId,logs){
  if(metricConfig(taskId)){
    return getMetricStreakHealth(logs,TASKS[taskId].field);
  }
  if(taskId==="vitaminD"){
    return getHabitStreakHealth(logs,taskId,{scheduledDates:getVitaminDSchedule().allDates});
  }
  return getHabitStreakHealth(logs,taskId);
}

function streakPanelMarkup(streak,taskId){
  const circumference=226.2;
  const progress=Math.min(1,streak.current/7);
  const offset=(circumference*(1-progress)).toFixed(1);
  const focus=metricConfig(taskId)?"Logging rhythm":taskId==="vitaminD"?"Scheduled-dose rhythm":"Habit rhythm";
  const healthText={
    strong:"You have a steady rhythm. Keep the pattern going.",
    growing:"Your consistency is taking shape. Keep showing up.",
    building:"A couple of check-ins are in. Build on them.",
    paused:"Your previous streak is still part of your progress. Start a fresh run.",
    "not-started":"Your first completed check-in will start the streak."
  }[streak.health.key];
  return '<article class="task-streak-panel task-streak-panel--'+streak.health.key+'">'+
    '<div class="task-streak-ring" role="img" aria-label="'+streak.current+' day current streak. Best streak '+streak.best+' days.">'+
      '<svg viewBox="0 0 100 100" aria-hidden="true">'+
        '<circle class="task-streak-ring-track" cx="50" cy="50" r="36"/>'+
        '<circle class="task-streak-ring-progress" cx="50" cy="50" r="36" style="--streak-ring-offset:'+offset+';stroke-dasharray:'+circumference+';stroke-dashoffset:'+offset+'"/>'+
      '</svg>'+
      '<div class="task-streak-ring-center"><strong>'+streak.current+'</strong><span>DAY STREAK</span></div>'+
    '</div>'+
    '<div class="task-streak-copy">'+
      '<span class="task-streak-eyebrow">'+focus+'</span>'+
      '<div class="task-streak-title-row"><h2>Consistency health</h2><span class="streak-health-chip streak-health--'+streak.health.key+'">'+streak.health.label+'</span></div>'+
      '<p>'+healthText+'</p>'+
      '<div class="task-streak-meta">'+
        '<div><span>Current streak</span><strong>'+formatStreakCount(streak.current)+'</strong></div>'+
        '<div><span>Personal best</span><strong>'+formatStreakCount(streak.best)+'</strong></div>'+
        '<div><span>Total completed</span><strong>'+streak.completedCount+'</strong></div>'+
      '</div>'+
    '</div>'+
  '</article>';
}

function renderSummary(taskId,logs){
  const metric=metricConfig(taskId);
  let cells;
  if(metric){
    const values=metricValues(taskId,logs);
    const week=metricWeek(taskId,logs).filter(day=>day.value!==null);
    const latest=values[values.length-1]||null;
    const average=week.length?week.reduce((sum,day)=>sum+day.value,0)/week.length:null;
    cells=[
      ["Latest recorded",latest?formatMetric(latest.value,metric):"—"],
      ["7-day average",average===null?"—":formatMetric(average,metric)],
      ["Days with entries",week.length+" of 7 days"]
    ];
  }else{
    const completed=latestCompleted(taskId,logs);
    const taskLogs=logs.filter(log=>{
      if(taskId==="vitaminD"&&!isVitaminDScheduledDate(log.date))return false;
      const status=getHabitStatus(log,taskId);
      return status==="completed"||status==="not_completed"||status==="partial";
    });
    const next=taskId==="vitaminD"?getNextDose(logs):null;
    cells=[
      ["Last completed",completed?formatDate(completed):"—"],
      ["Recorded days",String(taskLogs.length)],
      [taskId==="vitaminD"?"Next scheduled dose":taskId==="gym"?"Training days":"Future schedule",taskId==="vitaminD"?(next?formatDate(next):"Schedule complete"):taskId==="gym"?"Monday–Saturday · Sunday off":"Not configured"]
    ];
  }
  const streak=taskStreak(taskId,logs);
  $("taskDetailSummary").innerHTML=
    '<div class="task-summary-primary">'+cells.map(([label,value],index)=>
      '<article class="task-summary-card task-summary-card--'+index+'"><span>'+label+'</span><strong>'+escapeHTML(value)+'</strong></article>'
    ).join("")+'</div>'+
    streakPanelMarkup(streak,taskId);
}

function metricTargetStatus(taskId,value,target){
  if(value===null)return "empty";
  if(!target||!Number.isFinite(target)||target<=0)return "logged";
  const ratio=value/target;
  if(taskId==="protein"){
    if(ratio>=1)return "full";
    if(ratio>=.7)return "partial";
    return "low";
  }
  if(taskId==="calories"){
    if(ratio>=.85&&ratio<=1.05)return "full";
    if((ratio>=.7&&ratio<.85)||(ratio>1.05&&ratio<=1.15))return "partial";
    return "low";
  }
  if(taskId==="study"){
    if(ratio>=1)return "level-5";
    if(ratio>=.75)return "level-4";
    if(ratio>=.5)return "level-3";
    if(ratio>=.25)return "level-2";
    return "level-1";
  }
  return "logged";
}

function renderMetricSevenDayVisual(taskId,logs,targets={}){
  const task=metricConfig(taskId);
  const days=metricWeek(taskId,logs);
  const known=days.filter(day=>day.value!==null);
  const target=taskId==="protein"?(targets.proteinTargetG??80):taskId==="calories"?(targets.calorieTarget??1550):taskId==="study"?(targets.studyHoursTarget??16):null;
  const targetLabel=target?formatMetric(target,task):null;
  const average=known.length?known.reduce((sum,day)=>sum+day.value,0)/known.length:null;
  const bars=days.map(day=>{
    const dateObject=new Date(day.date+"T12:00:00");
    const dayName=dateObject.toLocaleDateString("en-IN",{weekday:"short"});
    const dayNumber=dateObject.toLocaleDateString("en-IN",{day:"numeric"});
    const monthName=dateObject.toLocaleDateString("en-IN",{month:"short"});
    const state=metricTargetStatus(taskId,day.value,target);
    const ratio=target&&day.value!==null?day.value/target:0;
    const height=day.value===null?4:Math.max(2,Math.round(Math.min(target?(taskId==="study"?1:1.15):1, target?ratio:day.value/Math.max(1,...known.map(item=>item.value)))*68));
    const number=day.value===null?"—":Number(day.value).toLocaleString("en-IN",{maximumFractionDigits:task.precision,minimumFractionDigits:task.precision});
    const label=day.value===null?"No entry":formatMetric(day.value,task);
    const progress=target&&day.value!==null?Math.round(ratio*100)+"% of target":state==="logged"?"Logged":state==="empty"?"No entry":state;
    return '<div class="metric-week-day'+(taskId==="study"?" metric-week-day--study":"")+' metric-week-day--'+state+'" title="'+escapeHTML(formatDate(day.date)+" · "+label+" · "+progress)+'">'+
      '<div class="metric-week-value">'+escapeHTML(number)+(day.value===null?"":'<small>'+escapeHTML(task.unit)+'</small>')+'</div>'+
      '<div class="metric-week-bar-wrap"><span class="metric-week-bar metric-week-bar--'+state+(day.value===null?" is-empty":"")+'" style="--metric-bar-height:'+height+'px"></span></div>'+
      '<strong>'+dayName+'</strong>'+
      '<time datetime="'+day.date+'"><span>'+dayNumber+'</span><small>'+monthName+'</small></time>'+
      (taskId==="study"?'<span class="metric-week-progress">'+(day.value===null?"—":Math.round(ratio*100)+"%")+'</span>':"")+
    '</div>';
  }).join("");
  $("taskDetailSevenDayCount").textContent=known.length+" / 7 days logged";
  const legend=taskId==="study"
    ?'<div class="metric-week-legend study-metric-week-legend">'+[
      ["level-1","<"+target/4+"h"],
      ["level-2",target/4+"–<"+target/2+"h"],
      ["level-3",target/2+"–<"+target*.75+"h"],
      ["level-4",target*.75+"–<"+target+"h"],
      ["level-5","≥"+target+"h"]
    ].map(([level,label])=>'<span><i class="is-'+level+'"></i> '+label+'</span>').join("")+
      '<span><i class="is-empty"></i> No entry</span></div>'
    :target
      ?'<div class="metric-week-legend"><span><i class="is-full"></i> On target</span><span><i class="is-partial"></i> Near target</span><span><i class="is-low"></i> Off target</span><span><i class="is-empty"></i> No entry</span></div>'
      :'<div class="metric-week-legend"><span><i class="is-logged"></i> Logged</span><span><i class="is-empty"></i> No entry</span></div>';
  $("taskDetailWeekVisual").innerHTML=
    '<div class="task-week-summary">7-day average · '+(average===null?"—":escapeHTML(formatMetric(average,task)))+' · '+known.length+' logged '+(known.length===1?"day":"days")+(targetLabel?(taskId==="study"?' · Daily target ':' · Target ')+escapeHTML(targetLabel):'')+'</div>'+
    '<div class="metric-week-scroll"><div class="metric-week-grid">'+bars+'</div></div>'+
    legend;
}

function renderSevenDayVisual(taskId,logs,targets){
  if(metricConfig(taskId)){
    renderMetricSevenDayVisual(taskId,logs,targets);
    return;
  }
  const today=todayISO();
  const byDate=new Map(logs.map(log=>[log.date,log]));
  let completed=0,missed=0,partial=0,notDue=0,notReported=0;
  const days=Array.from({length:7},(_,index)=>{
    const date=shiftDate(today,index-6);
    const status=getTaskStatus(taskId,date,byDate);
    const info=statusDetails(status);
    if(status==="completed")completed++;
    else if(status==="not_completed")missed++;
    else if(status==="partial")partial++;
    else if(status==="not_due")notDue++;
    else notReported++;
    const dateObject=new Date(date+"T12:00:00");
    const day=dateObject.toLocaleDateString("en-IN",{weekday:"short"});
    const dateLabel=dateObject.toLocaleDateString("en-IN",{day:"numeric",month:"short"});
    return '<div class="task-week-day">'+
      '<span class="task-day-bar task-day-bar--'+info.className+'" style="--bar-height:'+info.height+'px" title="'+escapeHTML(formatDate(date)+": "+info.label)+'">'+info.mark+'</span>'+
      '<strong>'+day+'</strong><time datetime="'+date+'">'+dateLabel+'</time>'+
      '<span class="task-day-label">'+info.label+'</span>'+
    '</div>';
  }).join("");
  const summary=[completed+" completed",missed+" missed",partial+" partial"];
  if(taskId==="vitaminD")summary.push(notDue+" not due");
  else if(taskId==="gym")summary.push(notDue+" rest day");
  else summary.push(notReported+" not reported");
  const scheduledDays=7-notDue;
  $("taskDetailSevenDayCount").textContent=taskId==="vitaminD"
    ?completed+" / "+scheduledDays+" scheduled completed"
    :taskId==="gym"?completed+" / "+scheduledDays+" training days completed":completed+" / 7 completed";
  $("taskDetailWeekVisual").innerHTML=
    '<div class="task-week-summary">'+summary.join(" · ")+'</div>'+
    '<div class="task-week-grid">'+days+'</div>'+
    '<div class="task-week-legend">'+
      '<span><i class="task-legend-dot is-complete"></i> Completed</span>'+
      '<span><i class="task-legend-dot is-missed"></i> Missed</span>'+
      '<span><i class="task-legend-dot is-partial"></i> Partial</span>'+
      '<span><i class="task-legend-dot is-neutral"></i> '+(taskId==="gym"?"Sunday rest / not reported":"Not reported / not due")+'</span>'+
    '</div>';
}

function renderVitaminDSchedule(){
  const schedule=getVitaminDSchedule();
  const today=todayISO();
  const past=schedule.allDates.filter(date=>date<today);
  const future=schedule.allDates.filter(date=>date>=today);
  const phases=[
    {name:"Weekly phase",rule:"Every 7 days · 4 dates",dates:schedule.weekly},
    {name:"Fortnightly phase",rule:"Every 14 days · 4 dates",dates:schedule.fortnightly},
    {name:"Four-week phase",rule:"Every 28 days · 100 dates",dates:schedule.fourWeekly}
  ];
  const phaseMarkup=phases.map(phase=>
    '<section class="task-schedule-phase"><span>'+phase.name+'</span><strong>'+phase.rule+'</strong><div class="task-schedule-dates">'+
    phase.dates.slice(0,phase.dates.length>12?4:phase.dates.length).map(date=>'<time datetime="'+date+'">'+formatDate(date)+'</time>').join("")+
    (phase.dates.length>12?'<span class="task-schedule-more">+'+(phase.dates.length-4)+' more</span>':"")+
    '</div></section>'
  ).join("");
  const allDates=schedule.allDates.map((date,index)=>{
    const state=date<today?"Past":date===today?"Today":"Upcoming";
    return '<li><span>'+(index+1)+'</span><time datetime="'+date+'">'+formatDate(date)+'</time><em>'+state+'</em></li>';
  }).join("");
  return '<div class="task-schedule-counts">'+
    '<div><strong>'+past.length+'</strong><span>Past planned dates</span></div>'+
    '<div><strong>'+future.length+'</strong><span>Upcoming dates</span></div>'+
    '<div><strong>'+schedule.allDates.length+'</strong><span>Total planned dates</span></div>'+
    '</div>'+
    '<div class="task-schedule-phases">'+phaseMarkup+'</div>'+
    '<details class="task-schedule-all"><summary>View full Vitamin D schedule</summary><ol>'+allDates+'</ol></details>';
}

function renderGymSchedule(){
  return '<div class="task-schedule-empty gym-schedule-card">'+
    '<span class="task-schedule-empty-mark">Gym</span>'+
    '<strong>Training days · Monday to Saturday</strong>'+
    '<p>Log a Gym session on training days. Every Sunday is automatically marked as a rest day and is excluded from your Gym streak.</p>'+
    '<div class="gym-week-strip">'+
      ["Mon","Tue","Wed","Thu","Fri","Sat"].map(day=>'<span>'+day+'</span>').join("")+
      '<span class="is-rest">Sun · Rest</span>'+
    '</div>'+
    '</div>';
}

function renderGenericSchedule(){
  return '<div class="task-schedule-empty">'+
    '<span class="task-schedule-empty-mark">↗</span>'+
    '<strong>No future schedule saved</strong>'+
    '<p>This tracker shows every date recorded in your daily check-ins. No separate future due dates are saved for this task.</p>'+
    '</div>';
}

function renderSchedule(taskId){
  const metric=metricConfig(taskId);
  if(metric){
    $("taskDetailSchedule").innerHTML=
      '<div class="task-schedule-empty"><span class="task-schedule-empty-mark">▤</span>'+
      '<strong>Daily entries</strong><p>Record '+escapeHTML(metric.name.toLowerCase())+' in each daily log. There is no separate future dose schedule for this metric.</p></div>';
    return;
  }
  $("taskDetailSchedule").innerHTML=taskId==="vitaminD"?renderVitaminDSchedule():taskId==="gym"?renderGymSchedule():renderGenericSchedule();
}

function renderHistory(taskId,logs){
  const metric=metricConfig(taskId);
  if(metric){
    const values=metricValues(taskId,logs).slice().reverse();
    $("taskDetailHistoryStatusHeading").textContent="Value";
    $("taskDetailHistoryCount").textContent=values.length+" entries";
    $("taskDetailHistoryBody").innerHTML=values.length?values.map(entry=>
      '<tr><td>'+formatDate(entry.date)+'</td><td>'+new Date(entry.date+"T12:00:00").toLocaleDateString("en-IN",{weekday:"short"})+'</td><td><strong>'+escapeHTML(formatMetric(entry.value,metric))+'</strong></td></tr>'
    ).join(""):'<tr><td colspan="3" class="empty-cell">No '+escapeHTML(metric.name.toLowerCase())+' entries recorded yet.</td></tr>';
    return;
  }
  $("taskDetailHistoryStatusHeading").textContent="Status";
  const today=todayISO();
  const byDate=new Map(logs.map(log=>[log.date,log]));
  const dates=new Set(logs.map(log=>log.date).filter(date=>date<=today));
  if(taskId==="vitaminD"){
    getVitaminDSchedule().allDates.filter(date=>date<=today).forEach(date=>dates.add(date));
  }
  if(taskId==="gym"&&logs.length){
    const first=logs.reduce((earliest,log)=>log.date<earliest?log.date:earliest,logs[0].date);
    for(let date=first;date<=today;date=shiftDate(date,1))dates.add(date);
  }
  const ordered=Array.from(dates).sort((a,b)=>b.localeCompare(a));
  $("taskDetailHistoryCount").textContent=ordered.length+" dates";
  if(!ordered.length){
    $("taskDetailHistoryBody").innerHTML='<tr><td colspan="3" class="empty-cell">No history recorded yet.</td></tr>';
    return;
  }
  $("taskDetailHistoryBody").innerHTML=ordered.map(date=>{
    const status=getTaskStatus(taskId,date,byDate);
    const info=statusDetails(status);
    const label=status==="not_reported"&&taskId==="vitaminD"&&isVitaminDScheduledDate(date)?"Not recorded":info.label;
    return '<tr><td>'+formatDate(date)+'</td><td>'+new Date(date+"T12:00:00").toLocaleDateString("en-IN",{weekday:"short"})+'</td>'+
      '<td><span class="status status-pill status-pill--'+info.className+'">'+label+'</span></td></tr>';
  }).join("");
}

function renderTask(taskId,logs,targets){
  const task=TASKS[taskId];
  $("taskDetailCategory").textContent=task.category.toUpperCase();
  $("taskDetailTitle").textContent=task.name;
  $("taskDetailDescription").textContent=task.description;
  renderSummary(taskId,logs);
  const weightChartPanel=$("taskDetailWeightChartPanel");
  if(weightChartPanel){
    weightChartPanel.hidden=taskId!=="weight";
    if(taskId==="weight")renderWeightChart("taskDetailWeightChart",logs);
  }
  renderSevenDayVisual(taskId,logs,targets);
  renderSchedule(taskId);
  renderHistory(taskId,logs);
}

export function initTaskDetails(getLogs,getTargets=()=>({})){
  const page=$("taskDetailPage");
  if(!page)return;
  let isOpen=false;

  function showTask(taskId,{push=true,restoreParent=null}={}){
    if(!TASKS[taskId])return;
    if(!isOpen){
      const active=sections.find(section=>!section.classList.contains("hidden"));
      parentSectionId=restoreParent||active?.id||"overview";
    }
    currentTaskId=taskId;
    sections.forEach(section=>section.classList.add("hidden"));
    page.classList.remove("hidden");
    isOpen=true;
    renderTask(taskId,getLogs(),getTargets());
    window.scrollTo({top:0,behavior:"smooth"});
    if(push){
      const url=new URL(window.location.href);
      url.searchParams.set("task",taskId);
      history.pushState({taskDetail:true,taskId,parentSectionId}, "", url);
    }
  }

  function restoreParent(){
    page.classList.add("hidden");
    sections.forEach(section=>section.classList.toggle("hidden",section.id!==parentSectionId));
    isOpen=false;
    currentTaskId=null;
    const url=new URL(window.location.href);
    if(url.searchParams.has("task")){
      url.searchParams.delete("task");
      history.replaceState(history.state,"",url);
    }
    window.scrollTo({top:0,behavior:"smooth"});
  }

  $("taskDetailBack").addEventListener("click",()=>{
    if(history.state?.taskDetail)history.back();
    else restoreParent();
  });

  document.addEventListener("click",event=>{
    const detailLink=event.target.closest("a.habit-snapshot-detail[data-task-id]");
    if(detailLink){
      event.preventDefault();
      event.stopPropagation();
      showTask(detailLink.dataset.taskId);
      return;
    }
    const taskButton=event.target.closest("[data-task-id]:not(.habit-snapshot-detail)");
    if(!taskButton)return;
    event.preventDefault();
    showTask(taskButton.dataset.taskId);
  });

  document.addEventListener("keydown",event=>{
    if(event.key!=="Enter"&&event.key!==" ")return;
    const taskButton=event.target.closest('[data-task-id][role="button"]');
    if(!taskButton)return;
    event.preventDefault();
    showTask(taskButton.dataset.taskId);
  });

  document.addEventListener("click",event=>{
    if(!isOpen||!event.target.closest(".nav-link,.brand"))return;
    const url=new URL(window.location.href);
    url.searchParams.delete("task");
    history.replaceState({...history.state,taskDetail:false},"",url);
    restoreParent();
  },true);

  window.addEventListener("popstate",event=>{
    if(event.state?.taskDetail&&TASKS[event.state.taskId]){
      showTask(event.state.taskId,{push:false,restoreParent:event.state.parentSectionId});
    }else if(isOpen){
      restoreParent();
    }
  });

  const requestedTask=new URL(window.location.href).searchParams.get("task");
  if(TASKS[requestedTask])showTask(requestedTask,{push:false});
}
