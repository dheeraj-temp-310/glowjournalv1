import {escapeHTML,formatDate,getHabitStatus,shiftDate,todayISO} from "./data.js?v=20261201-gym-restday-cards-4";
import {isVitaminDScheduledDate,renderHaircare,renderSupplements} from "./supplements.js?v=20261201-gym-restday-cards-4";
import {getHabitStreakHealth,getMetricStreakHealth} from "./streaks.js?v=20261201-gym-restday-cards-4";

const $=id=>document.getElementById(id);

function averageForField(rows,field){
  const values=rows
    .map(row=>row[field])
    .filter(value=>value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value)))
    .map(Number);
  return {
    average:values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null,
    count:values.length
  };
}

function lastSevenAverages(rows){
  const today=todayISO();
  const start=shiftDate(today,-6);
  const windowRows=rows.filter(row=>row.date>=start&&row.date<=today);
  return {
    weight:averageForField(windowRows,"weightKg"),
    calories:averageForField(windowRows,"caloriesKcal"),
    protein:averageForField(windowRows,"proteinG"),
    study:averageForField(windowRows,"studyHours"),
    pushups:averageForField(windowRows,"pushups"),
    pullups:averageForField(windowRows,"pullups")
  };
}

function averageLabel(label,result,unit,precision=0){
  if(result.average===null)return "7D AVG · —";
  return "7D AVG · "+result.average.toFixed(precision)+" "+unit+" · "+result.count+(result.count===1?" day":" days");
}

function streakMarkup(streak){
  return '<span class="streak-health-chip streak-health--'+streak.health.key+'">'+streak.health.label+'</span>'+
    '<span class="streak-current">'+streak.current+'-day streak</span>'+
    '<span class="streak-best">Best '+streak.best+' days</span>';
}

function setStreakHealth(id,streak){
  const element=$(id);
  if(element)element.innerHTML=streakMarkup(streak);
}

function habitSnapshotItems(log){
  return [
    ["Face wash","faceWash",getHabitStatus(log,"faceWash")],
    ["Minoxidil","minoxidil",getHabitStatus(log,"minoxidil")],
    ["Scalp massage","scalpMassage",getHabitStatus(log,"scalpMassage")],
    ["Biotin","biotin",getHabitStatus(log,"biotin")],
    ["Charcoal mask","charcoalMask",getHabitStatus(log,"charcoalMask")],
    ["Face scrub","faceScrub",getHabitStatus(log,"faceScrub")],
    ["Derma roller","dermaRoller",getHabitStatus(log,"dermaRoller")],
    ["Lip care","lipCare",getHabitStatus(log,"lipCare")],
    ["Vitamin B12","vitaminB12",getHabitStatus(log,"vitaminB12")],
    ["Creatine","creatine",getHabitStatus(log,"creatine")],
    ["Gym","gym",getHabitStatus(log,"gym")],
    ["Vitamin D","vitaminD",getHabitStatus(log,"vitaminD")]
  ];
}

function snapshotLabel(status){
  return ({
    completed:"Completed",
    partial:"Partial",
    not_completed:"Not completed",
    not_due:"Not due",
    not_reported:"Not reported"
  })[status]||"Not reported";
}

function renderHabitSnapshot(listId,dateId,date,log,emptyText){
  const dateElement=$(dateId);
  const listElement=$(listId);
  dateElement.textContent=formatDate(log?.date||date);
  if(!log){
    listElement.innerHTML='<div class="empty-state compact">'+escapeHTML(emptyText)+'</div>';
    return;
  }
  listElement.innerHTML=habitSnapshotItems(log).map(([name,key,status])=>{
    const statusClass=status==="completed"?"taken":status==="not_completed"?"not-taken":status==="partial"?"partial":status==="not_due"?"not-due":"not-reported";
    return '<button type="button" class="habit-item task-open" data-task-id="'+key+'" aria-label="Open '+name+' details"><span>'+name+'</span><span class="status status-pill--'+statusClass+'">'+snapshotLabel(status)+'</span><span class="task-open-chevron" aria-hidden="true">↗</span></button>';
  }).join("");
}

const OVERVIEW_TASKS=[
  {key:"faceWash",name:"Face wash",schedule:"daily"},
  {key:"minoxidil",name:"Minoxidil",schedule:"daily"},
  {key:"scalpMassage",name:"Scalp massage",schedule:"daily"},
  {key:"biotin",name:"Biotin",schedule:"daily"},
  {key:"charcoalMask",name:"Charcoal mask",schedule:"sunday"},
  {key:"faceScrub",name:"Face scrub",schedule:"sunday"},
  {key:"dermaRoller",name:"Derma roller",schedule:"sunday"},
  {key:"lipCare",name:"Lip care",schedule:"daily"},
  {key:"vitaminB12",name:"Vitamin B12",schedule:"daily"},
  {key:"creatine",name:"Creatine",schedule:"daily"},
  {key:"gym",name:"Gym",schedule:"gym"},
  {key:"vitaminD",name:"Vitamin D",schedule:"vitaminD"}
];

function taskIsAssigned(task,date,log){
  const status=log?getHabitStatus(log,task.key):"not_reported";
  if(status==="not_due")return false;
  if(status==="completed"||status==="not_completed"||status==="partial")return true;
  const weekday=new Date(date+"T12:00:00").getDay();
  if(task.schedule==="sunday")return weekday===0;
  if(task.schedule==="gym")return weekday!==0;
  if(task.schedule==="vitaminD")return isVitaminDScheduledDate(date);
  return true;
}

let taskCompletionViewMode="today";
let latestTaskCompletionRows=[];
let taskCompletionViewBound=false;

function renderTaskCompletionChart(rows){
  const chart=$("overviewTaskCompletionChart");
  const weekChart=$("overviewTaskWeekChart");
  if(!chart||!weekChart)return;
  latestTaskCompletionRows=rows;
  const today=todayISO();
  const byDate=new Map(rows.map(row=>[row.date,row]));
  const todayLog=byDate.get(today)||null;
  const previousLog=rows.filter(row=>row.date<today).sort((a,b)=>a.date.localeCompare(b.date)).slice(-1)[0]||null;
  const todayTab=$("overviewTaskTodayTab");
  const lastTab=$("overviewTaskLastLoggedTab");

  if(!taskCompletionViewBound){
    todayTab?.addEventListener("click",()=>{
      taskCompletionViewMode="today";
      renderTaskCompletionChart(latestTaskCompletionRows);
    });
    lastTab?.addEventListener("click",()=>{
      if(lastTab.disabled)return;
      taskCompletionViewMode="last";
      renderTaskCompletionChart(latestTaskCompletionRows);
    });
    taskCompletionViewBound=true;
  }
  if(taskCompletionViewMode==="last"&&!previousLog)taskCompletionViewMode="today";
  if(todayTab){
    todayTab.classList.toggle("is-active",taskCompletionViewMode==="today");
    todayTab.setAttribute("aria-pressed",String(taskCompletionViewMode==="today"));
  }
  if(lastTab){
    lastTab.disabled=!previousLog;
    lastTab.classList.toggle("is-active",taskCompletionViewMode==="last");
    lastTab.setAttribute("aria-pressed",String(taskCompletionViewMode==="last"));
  }

  const selectedLog=taskCompletionViewMode==="last"?previousLog:todayLog;
  const selectedDate=selectedLog?.date||today;
  const assigned=OVERVIEW_TASKS.filter(task=>taskIsAssigned(task,selectedDate,selectedLog));
  const completed=assigned.filter(task=>getHabitStatus(selectedLog,task.key)==="completed").length;
  const reported=assigned.filter(task=>["completed","not_completed","partial"].includes(getHabitStatus(selectedLog,task.key))).length;
  const remaining=Math.max(0,assigned.length-completed);
  const rate=assigned.length?Math.round(completed/assigned.length*100):0;
  const dateLabel=new Date(selectedDate+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  const selectedModeLabel=taskCompletionViewMode==="last"?"Last logged":"Today";

  $("overviewTaskCompletionTitle").textContent=taskCompletionViewMode==="last"?"Last logged task progress":"Today's task progress";
  $("overviewTaskCompletionSubtitle").textContent=taskCompletionViewMode==="last"?"Assigned vs completed on the last logged day":"Assigned today vs completed today";
  $("overviewTaskCompletionDate").textContent=dateLabel+" · "+selectedModeLabel;
  $("overviewTasksAssignedLabel").textContent=taskCompletionViewMode==="last"?"Assigned on last logged day":"Assigned today";
  $("overviewTasksCompletedLabel").textContent=taskCompletionViewMode==="last"?"Completed on last logged day":"Completed today";
  $("overviewTasksAssigned").textContent=String(assigned.length);
  $("overviewTasksCompleted").textContent=String(completed);
  $("overviewTasksRate").textContent=rate+"%";
  $("overviewTaskCompletionRate").textContent=rate+"% completed";
  $("overviewTaskCompletionCount").textContent=completed+" / "+assigned.length+" completed";
  $("overviewTaskCompletionFill").style.width=rate+"%";

  const taskRows=OVERVIEW_TASKS.map(task=>{
    const isAssigned=taskIsAssigned(task,selectedDate,selectedLog);
    const status=isAssigned?getHabitStatus(selectedLog,task.key):"not_due";
    const statusLabel={completed:"Completed",not_completed:"Not completed",partial:"Partial",not_due:"Not due",not_reported:"Not reported"}[status]||"Not reported";
    const statusClass=status==="completed"?"taken":status==="not_completed"?"not-taken":status==="partial"?"partial":status==="not_due"?"not-due":"not-reported";
    return '<button type="button" class="task-completion-row task-open" data-task-id="'+task.key+'" aria-label="Open '+escapeHTML(task.name)+' details">'+
      '<span class="task-completion-row__name">'+escapeHTML(task.name)+'</span>'+
      '<span class="status status-pill status-pill--'+statusClass+'">'+statusLabel+'</span>'+
      '<span class="task-open-chevron" aria-hidden="true">↗</span>'+
    '</button>';
  }).join("");
  chart.innerHTML='<div class="task-completion-task-grid">'+taskRows+'</div>'+
    '<div class="task-completion-daily-footer"><span>'+assigned.length+' assigned '+(taskCompletionViewMode==="last"?"on last logged day":"today")+'</span><span>'+completed+' completed · '+remaining+' remaining</span><span>'+reported+' statuses reported</span></div>';

  const weekDays=Array.from({length:7},(_,index)=>{
    const date=shiftDate(today,index-6);
    const log=byDate.get(date)||null;
    const dayAssigned=OVERVIEW_TASKS.filter(task=>taskIsAssigned(task,date,log));
    const dayCompleted=dayAssigned.filter(task=>getHabitStatus(log,task.key)==="completed").length;
    const dayReported=dayAssigned.filter(task=>["completed","not_completed","partial"].includes(getHabitStatus(log,task.key))).length;
    const percent=dayAssigned.length?Math.round(dayCompleted/dayAssigned.length*100):0;
    return {date,log,assigned:dayAssigned.length,completed:dayCompleted,reported:dayReported,percent};
  });
  const weekAssigned=weekDays.reduce((sum,day)=>sum+day.assigned,0);
  const weekCompleted=weekDays.reduce((sum,day)=>sum+day.completed,0);
  const weekReported=weekDays.reduce((sum,day)=>sum+day.reported,0);
  const weekLoggedDays=weekDays.filter(day=>!!day.log).length;
  const weekRate=weekAssigned?Math.round(weekCompleted/weekAssigned*100):0;
  const weekStart=weekDays[0].date;
  $("overviewTaskWeekRange").textContent=
    new Date(weekStart+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+
    " – "+
    new Date(today+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"});
  $("overviewTaskWeekAssigned").textContent=String(weekAssigned);
  $("overviewTaskWeekCompleted").textContent=String(weekCompleted);
  $("overviewTaskWeekRate").textContent=weekRate+"%";
  $("overviewTaskWeekFill").style.width=weekRate+"%";
  $("overviewTaskWeekCount").textContent=weekCompleted+" / "+weekAssigned+" completed";
  $("overviewTaskWeekRateLabel").textContent=weekRate+"% completed";
  $("overviewTaskWeekFoot").textContent=weekLoggedDays+" of 7 days logged · "+weekReported+" of "+weekAssigned+" task statuses reported · Not-due tasks excluded";

  weekChart.innerHTML=weekDays.map(day=>{
    const dateObject=new Date(day.date+"T12:00:00");
    const weekday=dateObject.toLocaleDateString("en-IN",{weekday:"short"});
    const dateText=dateObject.toLocaleDateString("en-IN",{day:"numeric",month:"short"});
    const dayClass=!day.log?"no-log":day.percent>=100?"full":day.percent>=70?"good":day.percent>=40?"mid":day.percent>0?"low":"zero";
    return '<div class="task-completion-week-day task-completion-week-day--'+dayClass+'" title="'+dateText+': '+day.completed+' of '+day.assigned+' assigned tasks completed">'+
      '<div class="task-completion-week-day__top"><strong>'+weekday+'</strong><time>'+dateText+'</time></div>'+
      '<div class="task-completion-week-day__track"><span style="height:'+(day.assigned?day.percent:0)+'%"></span></div>'+
      '<strong class="task-completion-week-day__count">'+day.completed+'<small>/ '+day.assigned+'</small></strong>'+
      '<span class="task-completion-week-day__log">'+(day.log?"Logged":"No log")+'</span>'+
    '</div>';
  }).join("");
}
function renderWeightChart(targetId,rows){
  const element=$(targetId);
  if(!element)return;
  const points=rows.filter(row=>row.weightKg!=null).slice(-12);
  element.classList.remove("chart-area--single");
  if(!points.length){
    element.innerHTML='<div class="empty-state">Your weight chart will grow as you add morning measurements.</div>';
    return;
  }
  if(points.length===1){
    element.classList.add("chart-area--single");
    element.innerHTML=
      '<div class="single-measurement">'+
        '<span class="single-measurement__label">Latest measurement</span>'+
        '<strong>'+Number(points[0].weightKg).toFixed(1)+' <small>kg</small></strong>'+
        '<span class="single-measurement__date">'+formatDate(points[0].date)+'</span>'+
      '</div>';
    return;
  }
  const values=points.map(point=>Number(point.weightKg));
  const min=Math.min(...values)-1;
  const max=Math.max(...values)+1;
  const width=640,height=190,pad=24;
  const coordinates=values.map((value,index)=>({
    x:pad+index*(width-2*pad)/(values.length-1),
    y:height-pad-(value-min)/(max-min)*(height-2*pad)
  }));
  const path=coordinates.reduce((result,point,index)=>{
    if(index===0)return "M"+point.x+","+point.y;
    const previous=coordinates[index-1];
    const before=coordinates[index-2]||previous;
    const next=coordinates[index+1]||point;
    const c1x=previous.x+(point.x-before.x)/6;
    const c1y=previous.y+(point.y-before.y)/6;
    const c2x=point.x-(next.x-previous.x)/6;
    const c2y=point.y-(next.y-previous.y)/6;
    return result+" C "+c1x+","+c1y+" "+c2x+","+c2y+" "+point.x+","+point.y;
  },"");
  const area=path+" L "+coordinates[coordinates.length-1].x+","+(height-pad)+" L "+coordinates[0].x+","+(height-pad)+" Z";
  const grid=[pad,(height+pad)/2,height-pad].map(y=>'<line class="chart-grid" x1="'+pad+'" y1="'+y+'" x2="'+(width-pad)+'" y2="'+y+'"/>').join("");
  const dots=coordinates.map((point,index)=>
    '<circle class="chart-point" cx="'+point.x+'" cy="'+point.y+'" r="4.5"><title>'+points[index].weightKg+' kg · '+points[index].date+'</title></circle>'
  ).join("");
  const labels=points.map((point,index)=>
    '<text class="chart-label" x="'+coordinates[index].x+'" y="'+(height-2)+'" text-anchor="middle">'+
    new Date(point.date+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"})+'</text>'
  ).join("");
  const gradientId=targetId+"-gradient";
  element.innerHTML=
    '<svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Weight trend chart">'+
      '<defs><linearGradient id="'+gradientId+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--color-chart-fill)" stop-opacity=".34"/><stop offset="100%" stop-color="var(--color-chart-fill)" stop-opacity="0"/></linearGradient></defs>'+
      grid+
      '<path class="chart-area-fill" d="'+area+'" style="fill:url(#'+gradientId+')"/>'+
      '<path class="chart-line" d="'+path+'"/>'+
      dots+labels+
    '</svg>';
}

function renderStats(data,rows){
  const weightRows=rows.filter(row=>row.weightKg!=null);
  const weight=weightRows.length?Number(weightRows[weightRows.length-1].weightKg):(data.profile.startingWeightKg??null);
  const day=rows.find(row=>row.date===todayISO())||rows[rows.length-1]||null;
  const latestWeightRow=weightRows[weightRows.length-1]||null;
  const latestCaloriesRow=rows.slice().reverse().find(row=>row.caloriesKcal!==null&&row.caloriesKcal!==undefined);
  const latestProteinRow=rows.slice().reverse().find(row=>row.proteinG!==null&&row.proteinG!==undefined);
  const latestStudyRow=rows.slice().reverse().find(row=>row.studyHours!==null&&row.studyHours!==undefined);
  const latestPushupsRow=rows.slice().reverse().find(row=>row.pushups!==null&&row.pushups!==undefined);
  const latestPullupsRow=rows.slice().reverse().find(row=>row.pullups!==null&&row.pullups!==undefined);
  const latestCreatineRow=rows.slice().reverse().find(row=>["completed","not_completed","partial"].includes(getHabitStatus(row,"creatine")))||null;
  const latestGymRow=rows.slice().reverse().find(row=>["completed","not_completed","partial"].includes(getHabitStatus(row,"gym")))||null;
  const goal=data.profile.goalWeightKg??62;
  const start=data.profile.startingWeightKg??null;
  const calorieTarget=data.profile.calorieTarget??1550;
  const proteinTarget=data.profile.proteinTargetG??80;
  const studyTarget=data.profile.studyHoursTarget??16;
  const averages=lastSevenAverages(rows);
  const streaks={
    weight:getMetricStreakHealth(rows,"weightKg"),
    calories:getMetricStreakHealth(rows,"caloriesKcal"),
    protein:getMetricStreakHealth(rows,"proteinG"),
    study:getMetricStreakHealth(rows,"studyHours"),
    pushups:getMetricStreakHealth(rows,"pushups"),
    pullups:getMetricStreakHealth(rows,"pullups"),
    creatine:getHabitStreakHealth(rows,"creatine"),
    gym:getHabitStreakHealth(rows,"gym")
  };
  setStreakHealth("weightStreakHealth",streaks.weight);
  setStreakHealth("calorieStreakHealth",streaks.calories);
  setStreakHealth("proteinStreakHealth",streaks.protein);
  setStreakHealth("studyStreakHealth",streaks.study);
  setStreakHealth("bodyWeightStreakHealth",streaks.weight);
  setStreakHealth("bodyCaloriesStreakHealth",streaks.calories);
  setStreakHealth("bodyProteinStreakHealth",streaks.protein);
  setStreakHealth("bodyPushupsStreakHealth",streaks.pushups);
  setStreakHealth("bodyPullupsStreakHealth",streaks.pullups);
  setStreakHealth("bodyCreatineStreakHealth",streaks.creatine);
  setStreakHealth("bodyGymStreakHealth",streaks.gym);
  $("bodyWeightAverage7d").textContent=averageLabel("7-day average",averages.weight,"kg",1);
  $("bodyCaloriesAverage7d").textContent=averageLabel("Calories · 7-day avg",averages.calories,"kcal",0);
  $("bodyProteinAverage7d").textContent=averageLabel("Protein · 7-day avg",averages.protein,"g",1);
  $("pushupsAverage7d").textContent=averageLabel("7-day average",averages.pushups,"reps",0);
  $("pullupsAverage7d").textContent=averageLabel("7-day average",averages.pullups,"reps",0);
  const progress=(weight!==null&&goal!==null&&start!==null&&start!==goal)
    ?Math.max(0,Math.min(100,(start-weight)/(start-goal)*100)):0;

  $("currentWeight").innerHTML=(averages.weight.average===null?"—":averages.weight.average.toFixed(1))+" <small>kg</small>";
  $("latestWeightEntry").textContent=latestWeightRow
    ?"Latest entry · "+Number(latestWeightRow.weightKg).toFixed(1)+" kg · "+formatDate(latestWeightRow.date)
    :"Latest entry · No weight logged";
  $("weightAverageDays").textContent=averages.weight.count+" / 7 days";
  $("bodyWeight").innerHTML=(weight===null?"—":weight.toFixed(1))+" <small>kg</small>";
  $("bodyLatestCalories").innerHTML=(latestCaloriesRow?latestCaloriesRow.caloriesKcal:"—")+" <small>kcal</small>";
  $("bodyLatestProtein").innerHTML=(latestProteinRow?latestProteinRow.proteinG:"—")+" <small>g</small>";
  $("bodyPushups").innerHTML=(latestPushupsRow?latestPushupsRow.pushups:"—")+" <small>reps</small>";
  $("bodyPullups").innerHTML=(latestPullupsRow?latestPullupsRow.pullups:"—")+" <small>reps</small>";
  $("bodyCaloriesDate").textContent=latestCaloriesRow?"Logged "+formatDate(latestCaloriesRow.date):"No calories logged yet";
  $("bodyProteinDate").textContent=latestProteinRow?"Logged "+formatDate(latestProteinRow.date):"No protein logged yet";
  $("bodyPushupsDate").textContent=latestPushupsRow?"Logged "+formatDate(latestPushupsRow.date):"No push-ups logged yet";
  $("bodyPullupsDate").textContent=latestPullupsRow?"Logged "+formatDate(latestPullupsRow.date):"No pull-ups logged yet";
  const creatineStatus=latestCreatineRow?getHabitStatus(latestCreatineRow,"creatine"):"not_reported";
  const creatineStatusLabel=creatineStatus==="completed"?"Taken":creatineStatus==="not_completed"?"Not taken":creatineStatus==="partial"?"Partial":"Not reported";
  $("bodyCreatineValue").className="stat-value stat-status-value "+(creatineStatus==="completed"?"is-taken":creatineStatus==="not_completed"?"is-missed":"is-neutral");
  $("bodyCreatineValue").textContent=creatineStatusLabel;
  $("bodyCreatineStatusDate").textContent=latestCreatineRow?"Logged "+formatDate(latestCreatineRow.date):"No Creatine entry yet";
  const weekStart=shiftDate(todayISO(),-6);
  const creatineWeek=rows.filter(row=>row.date>=weekStart&&row.date<=todayISO()).map(row=>getHabitStatus(row,"creatine")).filter(status=>status==="completed"||status==="not_completed");
  const creatineTaken=creatineWeek.filter(status=>status==="completed").length;
  $("bodyCreatineWeekSummary").textContent="7D · "+creatineTaken+"/"+creatineWeek.length+" logged as taken";
  const todayIsGymRestDay=new Date(todayISO()+"T12:00:00").getDay()===0;
  const gymStatus=todayIsGymRestDay?"not_due":latestGymRow?getHabitStatus(latestGymRow,"gym"):"not_reported";
  $("bodyGymValue").className="stat-value stat-status-value "+(gymStatus==="completed"?"is-taken":gymStatus==="not_completed"?"is-missed":gymStatus==="not_due"?"is-rest":"is-neutral");
  $("bodyGymValue").textContent=gymStatus==="completed"?"Done":gymStatus==="not_completed"?"Missed":gymStatus==="not_due"?"Rest day":"—";
  $("bodyGymStatusDate").textContent=todayIsGymRestDay?"Sunday · Planned rest":latestGymRow?"Logged "+formatDate(latestGymRow.date):"No gym entry yet";
  const gymWeek=Array.from({length:7},(_,i)=>shiftDate(todayISO(),i-6)).map(date=>{
    if(new Date(date+"T12:00:00").getDay()===0)return "not_due";
    return getHabitStatus(rows.find(row=>row.date===date),"gym");
  });
  const gymCompleted=gymWeek.filter(status=>status==="completed").length;
  const gymReported=gymWeek.filter(status=>status==="completed"||status==="not_completed").length;
  $("bodyGymWeekSummary").textContent=gymCompleted+" sessions · "+gymReported+"/6 logged · Sun off";
  $("weightDelta").textContent=goal===null?"Goal not set":"Goal: "+goal+" kg";
  const weightGoalLegend=$("weightChartGoalLegend");
  if(weightGoalLegend)weightGoalLegend.textContent=goal===null?"Goal not set":"Goal: "+goal+" kg";
  $("bodyWeightGoalLabel").textContent=goal===null?"Goal not set":"Goal: "+goal+" kg";
  $("weightProgress").style.width=progress+"%";
  $("weightProgressText").textContent=weight===null
    ?"Add a weight entry to start tracking toward "+goal+" kg"
    :(weight<=goal?"Goal reached — maintain healthy habits":Math.max(0,weight-goal).toFixed(1)+" kg to goal");
  $("remainingWeight").textContent=(weight!==null&&goal!==null)
    ?(weight<=goal?"Goal reached":Math.max(0,weight-goal).toFixed(1)+" kg to go")
    :"Set a target";

  $("todayCalories").innerHTML=(averages.calories.average===null?"—":Math.round(averages.calories.average).toLocaleString("en-IN"))+" <small>kcal</small>";
  $("todayProtein").innerHTML=(averages.protein.average===null?"—":averages.protein.average.toFixed(1))+" <small>g</small>";
  $("todayStudy").innerHTML=(averages.study.average===null?"—":averages.study.average.toFixed(1))+" <small>hrs/day</small>";
  $("calorieAverageDays").textContent=averages.calories.count+" / 7 days";
  $("proteinAverageDays").textContent=averages.protein.count+" / 7 days";
  $("overviewStudyAverageDays").textContent=averages.study.count+" / 7 days";
  $("latestCaloriesEntry").textContent=latestCaloriesRow
    ?"Latest entry · "+Number(latestCaloriesRow.caloriesKcal).toLocaleString("en-IN")+" kcal · "+formatDate(latestCaloriesRow.date)
    :"Latest entry · No calories logged";
  $("latestProteinEntry").textContent=latestProteinRow
    ?"Latest entry · "+Number(latestProteinRow.proteinG).toFixed(1)+" g · "+formatDate(latestProteinRow.date)
    :"Latest entry · No protein logged";
  $("latestStudyEntry").textContent=latestStudyRow
    ?"Latest entry · "+Number(latestStudyRow.studyHours).toFixed(1)+" hrs · "+formatDate(latestStudyRow.date)
    :"Latest entry · No study hours logged";

  $("calorieTargetLabel").textContent=calorieTarget.toLocaleString("en-IN")+" kcal target";
  $("proteinTargetLabel").textContent=proteinTarget+" g target";
  $("studyTargetLabel").textContent=studyTarget+" hrs/day target";
  $("bodyCaloriesTargetLabel").textContent=calorieTarget.toLocaleString("en-IN")+" kcal target";
  $("bodyProteinTargetLabel").textContent=proteinTarget+" g target";
  const caloriePercent=averages.calories.average!==null?Math.round(averages.calories.average/calorieTarget*100):null;
  const proteinPercent=averages.protein.average!==null?Math.round(averages.protein.average/proteinTarget*100):null;
  const studyPercent=averages.study.average!==null?Math.round(averages.study.average/studyTarget*100):null;
  const bodyCaloriePercent=day?.caloriesKcal!=null?Math.round(day.caloriesKcal/calorieTarget*100):null;
  const bodyProteinPercent=day?.proteinG!=null?Math.round(day.proteinG/proteinTarget*100):null;
  $("calorieProgress").style.width=Math.min(100,caloriePercent??0)+"%";
  $("proteinProgress").style.width=Math.min(100,proteinPercent??0)+"%";
  $("studyProgress").style.width=Math.min(100,studyPercent??0)+"%";
  $("bodyCaloriesTargetProgress").style.width=Math.min(100,bodyCaloriePercent??0)+"%";
  $("bodyProteinTargetProgress").style.width=Math.min(100,bodyProteinPercent??0)+"%";
  $("calorieCaption").textContent=caloriePercent===null?"No entries in the last 7 days":caloriePercent+"% of daily target · 7-day average";
  $("proteinCaption").textContent=proteinPercent===null?"No entries in the last 7 days":proteinPercent+"% of daily target · 7-day average";
  $("studyCaption").textContent=studyPercent===null?"No study entries in the last 7 days":studyPercent+"% of 16-hour target · 7-day average";
  $("bodyCaloriesTargetCaption").textContent=bodyCaloriePercent===null?"No entry for latest logged day":bodyCaloriePercent+"% of daily target";
  $("bodyProteinTargetCaption").textContent=bodyProteinPercent===null?"No entry for latest logged day":bodyProteinPercent+"% of daily target";
  const todayDate=todayISO();
  const todayLog=rows.find(row=>row.date===todayDate)||null;
  const previousLog=rows.filter(row=>row.date<todayDate).sort((a,b)=>a.date.localeCompare(b.date)).slice(-1)[0]||null;
  renderHabitSnapshot("habitSnapshot","snapshotDate",todayDate,todayLog||{date:todayDate,habits:{}},"No habits logged today yet.");
  renderHabitSnapshot("lastHabitSnapshot","lastSnapshotDate",previousLog?.date||null,previousLog,"No previous check-in yet.");
}

function renderBodyTable(rows){
  $("bodyTable").innerHTML=rows.length
    ?rows.slice().reverse().map(row=>'<tr><td>'+formatDate(row.date)+'</td><td>'+(row.weightKg??"—")+' kg</td><td>'+(row.caloriesKcal??"—")+'</td><td>'+(row.proteinG??"—")+' g</td><td>'+(row.pushups??"—")+'</td><td>'+(row.pullups??"—")+'</td><td>'+snapshotLabel(getHabitStatus(row,"gym"))+'</td></tr>').join("")
    :'<tr><td colspan="7" class="empty-cell">Daily logs will appear here.</td></tr>';
}

function renderStudyChart(rows,options={}){
  const chartId=options.chart||"studyHoursChart";
  const countId=options.count||"studyChartCount";
  const averageId=options.average||"studyChartAverage";
  const targetId=options.targetLabel||"studyDailyTarget";
  const target=Math.max(1,Number(options.targetHours)||16);
  const today=todayISO();
  const byDate=new Map(rows.map(row=>[row.date,row]));
  const days=Array.from({length:7},(_,index)=>{
    const date=shiftDate(today,index-6);
    const row=byDate.get(date);
    const hasEntry=row?.studyHours!==null&&row?.studyHours!==undefined&&row?.studyHours!=="";
    return {
      date,
      value:hasEntry&&Number.isFinite(Number(row.studyHours))?Number(row.studyHours):null
    };
  });
  const logged=days.filter(day=>day.value!==null);
  const total=logged.reduce((sum,day)=>sum+day.value,0);
  const average=logged.length?total/logged.length:null;
  const bars=days.map(day=>{
    const dateObject=new Date(day.date+"T12:00:00");
    const weekday=dateObject.toLocaleDateString("en-IN",{weekday:"short"});
    const dateLabel=dateObject.toLocaleDateString("en-IN",{day:"numeric",month:"short"});
    const ratio=day.value===null?0:day.value/target;
    const percent=day.value===null?null:Math.round(ratio*100);
    const level=percent===null?0:ratio>=1?5:ratio>=.75?4:ratio>=.5?3:ratio>=.25?2:1;
    const label=day.value===null?"No entry":day.value.toFixed(1)+" hrs · "+percent+"% of "+target+"h target";
    return '<div class="study-day '+(day.value===null?"study-day--empty":"study-day--level-"+level)+'" title="'+escapeHTML(formatDate(day.date)+" · "+label)+'" aria-label="'+escapeHTML(formatDate(day.date)+" · "+label)+'">'+
      '<span class="study-day__value">'+(day.value===null?"—":day.value.toFixed(1))+(day.value===null?"":'<small>h</small>')+'</span>'+
      '<div class="study-day__plot" aria-hidden="true"><span class="study-day__bar" style="--study-bar-percent:'+Math.min(100,day.value===null?0:day.value/target*100)+'%"></span></div>'+
      '<strong>'+weekday+'</strong>'+
      '<time datetime="'+day.date+'">'+dateLabel+'</time>'+
      '<span class="study-day__percent">'+(percent===null?"Not logged":percent+"%")+'</span>'+
    '</div>';
  }).join("");
  $(countId).textContent=logged.length+" / 7 days logged";
  $(targetId).textContent="Daily target · "+target+" hrs";
  if(options.legend){
    const quarter=target/4;
    const hour=value=>Number.isInteger(value)?String(value):Number(value.toFixed(1)).toString();
    const ranges=[
      "<"+hour(quarter)+"h",
      hour(quarter)+"–<"+hour(quarter*2)+"h",
      hour(quarter*2)+"–<"+hour(quarter*3)+"h",
      hour(quarter*3)+"–<"+hour(target)+"h",
      "≥"+hour(target)+"h"
    ];
    $(options.legend).innerHTML=ranges.map((label,index)=>'<span><i class="level-'+(index+1)+'"></i> '+label+'</span>').join("")+
      '<span><i class="level-empty"></i> No entry</span>';
  }
  const averagePercent=average===null?null:Math.round(average/target*100);
  $(averageId).textContent=average===null
    ?"Logged-day average · —"
    :"Logged-day avg · "+average.toFixed(1)+" hrs · "+averagePercent+"% of target";
  $(chartId).innerHTML=
    '<div class="study-hours-chart__grid">'+bars+'</div>'+
    '<div class="study-hours-chart__footer"><span>'+total.toFixed(1)+' hrs total this week</span><span>'+(7-logged.length)+' days without an entry</span></div>';
}

function renderStudy(data,rows){
  const studyRows=rows.filter(row=>row.studyHours!=null);
  $("studyTable").innerHTML=studyRows.slice().reverse().map(row=>
    '<tr><td>'+formatDate(row.date)+'</td><td>'+row.studyHours+' hrs</td><td>'+escapeHTML(row.notes||"—")+'</td></tr>'
  ).join("")||'<tr><td colspan="3" class="empty-cell">Your study logs will appear here.</td></tr>';
  $("allStudy").innerHTML=rows.reduce((sum,row)=>sum+(row.studyHours||0),0).toFixed(1)+' <small>hrs</small>';
  const sinceISO=shiftDate(todayISO(),-6);
  const weekRows=rows.filter(row=>row.date>=sinceISO&&row.date<=todayISO());
  const studyTarget=Number(data.profile.studyHoursTarget)||16;
  renderStudyChart(rows,{targetHours:studyTarget,legend:"studyTargetLegend"});

  $("weekStudy").innerHTML=weekRows.reduce((sum,row)=>sum+(row.studyHours||0),0).toFixed(1)+' <small>hrs</small>';
  const average=averageForField(weekRows,"studyHours");
  $("studyAveragePage").innerHTML=(average.average===null?"—":average.average.toFixed(1))+' <small>hrs/day</small>';
  $("studyAverageDays").textContent=average.count+" of 7 days have a study entry";
  setStreakHealth("studyPageStreakHealth",getMetricStreakHealth(rows,"studyHours"));
}

function renderWeekly(data){
  const weekly=data.weeklyReports||[];
  $("weeklyCards").innerHTML=weekly.length
    ?weekly.slice().reverse().map(item=>
      '<article class="weekly-card"><h3>'+escapeHTML(item.weekLabel||item.week||"Weekly review")+'</h3><div class="weekly-metrics">'+
      (item.averageWeightKg!=null?'<span>Avg weight <b>'+item.averageWeightKg+' kg</b></span>':"")+
      (item.averageCalories!=null?'<span>Avg calories <b>'+item.averageCalories+'</b></span>':"")+
      (item.averageProtein!=null?'<span>Avg protein <b>'+item.averageProtein+' g</b></span>':"")+
      (item.studyHours!=null?'<span>Study <b>'+item.studyHours+' hrs</b></span>':"")+
      '</div>'+(item.summary?'<p class="muted small-text">'+escapeHTML(item.summary)+'</p>':"")+'</article>'
    ).join("")
    :'<div class="empty-state">No weekly reviews added yet.</div>';
}

export function renderDashboard(data,logs){
  renderStats(data,logs);
  renderTaskCompletionChart(logs);
  renderWeightChart("weightChart",logs);
  renderWeightChart("bodyWeightChart",logs);
  renderBodyTable(logs);
  renderStudy(data,logs);
  renderWeekly(data);
  renderHaircare(logs);
  renderSupplements(logs,data.profile);
}
