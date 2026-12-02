import {escapeHTML,formatDate,getHabitStatus,shiftDate,todayISO} from "./data.js?v=20261201-render-recovery-1";
import {isVitaminDScheduledDate,renderHaircare,renderSupplements} from "./supplements.js?v=20261201-render-recovery-1";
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
    ["Practice tongue twisters","tongueTwisters",getHabitStatus(log,"tongueTwisters")],
    ["Pencil exercise","pencilExercise",getHabitStatus(log,"pencilExercise")],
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
  {key:"tongueTwisters",name:"Practice tongue twisters",schedule:"daily"},
  {key:"pencilExercise",name:"Pencil exercise",schedule:"daily"},
  {key:"vitaminD",name:"Vitamin D",schedule:"vitaminD"}
];
const OVERVIEW_METRICS=[
  {key:"weightKg",name:"Weight"},
  {key:"caloriesKcal",name:"Calories"},
  {key:"proteinG",name:"Protein"},
  {key:"studyHours",name:"Study hours"},
  {key:"sleepHours",name:"Sleep hours"},
  {key:"pushups",name:"Push-ups"},
  {key:"pullups",name:"Pull-ups"}
];

function metricIsLogged(log,field){
  const value=log?.[field];
  return value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value));
}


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

function renderTaskCompletionChart(rows){
  const weekChart=$("overviewTaskWeekChart");
  if(!weekChart)return;

  const today=todayISO();
  const byDate=new Map(rows.map(row=>[row.date,row]));
  const weekDays=Array.from({length:7},(_,index)=>{
    const date=shiftDate(today,index-6);
    const log=byDate.get(date)||null;
    const dayAssigned=OVERVIEW_TASKS.filter(task=>taskIsAssigned(task,date,log));
    const dayCompleted=dayAssigned.filter(task=>getHabitStatus(log,task.key)==="completed").length;
    const dayReported=dayAssigned.filter(task=>["completed","not_completed","partial"].includes(getHabitStatus(log,task.key))).length;
    const dayMetricsLogged=OVERVIEW_METRICS.filter(metric=>metricIsLogged(log,metric.key)).length;
    const percent=dayAssigned.length?Math.round(dayCompleted/dayAssigned.length*100):0;
    return {
      date,log,
      assigned:dayAssigned.length,
      completed:dayCompleted,
      reported:dayReported,
      metricsLogged:dayMetricsLogged,
      percent
    };
  });

  const weekAssigned=weekDays.reduce((sum,day)=>sum+day.assigned,0);
  const weekCompleted=weekDays.reduce((sum,day)=>sum+day.completed,0);
  const weekReported=weekDays.reduce((sum,day)=>sum+day.reported,0);
  const weekMetricsLogged=weekDays.reduce((sum,day)=>sum+day.metricsLogged,0);
  const weekMetricsTotal=weekDays.length*OVERVIEW_METRICS.length;
  const weekLoggedDays=weekDays.filter(day=>!!day.log).length;
  const weekRate=weekAssigned?Math.round(weekCompleted/weekAssigned*100):0;
  const weekMetricRate=weekMetricsTotal?Math.round(weekMetricsLogged/weekMetricsTotal*100):0;

  $("overviewTaskWeekCount").textContent=weekCompleted+" / "+weekAssigned+" tasks completed";
  $("overviewTaskWeekRateLabel").textContent=weekRate+"% task completion";
  $("overviewTaskWeekMetricCount").textContent=weekMetricsLogged+" / "+weekMetricsTotal+" metrics logged";
  $("overviewTaskWeekMetricRate").textContent=weekMetricRate+"% logged";
  $("overviewTaskWeekFoot").textContent=
    weekLoggedDays+" of 7 days logged · "+
    weekReported+" of "+weekAssigned+" task statuses reported · "+
    weekMetricsLogged+" of "+weekMetricsTotal+" numeric metrics logged · "+
    "Not-due tasks excluded";

  weekChart.innerHTML=weekDays.map(day=>{
    const dateObject=new Date(day.date+"T12:00:00");
    const weekday=dateObject.toLocaleDateString("en-IN",{weekday:"short"});
    const dateText=dateObject.toLocaleDateString("en-IN",{day:"numeric",month:"short"});
    const dayClass=!day.log?"no-log":day.percent>=100?"full":day.percent>=70?"good":day.percent>=40?"mid":day.percent>0?"low":"zero";
    const metricsTitle=day.metricsLogged+" of "+OVERVIEW_METRICS.length+" metrics logged";
    return '<div class="task-completion-week-day task-completion-week-day--'+dayClass+'" title="'+dateText+': '+day.completed+' of '+day.assigned+' tasks completed · '+metricsTitle+'">'+
      '<div class="task-completion-week-day__top"><strong>'+weekday+'</strong><time>'+dateText+'</time></div>'+
      '<div class="task-completion-week-day__track"><span style="height:'+(day.assigned?day.percent:0)+'%"></span></div>'+
      '<strong class="task-completion-week-day__count">'+day.completed+'<small>/ '+day.assigned+' tasks</small></strong>'+
      '<span class="task-completion-week-day__metrics">Metrics '+day.metricsLogged+'/'+OVERVIEW_METRICS.length+' logged</span>'+
      '<span class="task-completion-week-day__log">'+(day.log?"Logged":"No log")+'</span>'+
    '</div>';
  }).join("");
}

const WEIGHT_CHART_RANGES=[
  {key:"12",button:"Last 12 logged",label:"Last 12 logged"},
  {key:"1m",button:"1 month",label:"Last 1 month"},
  {key:"3m",button:"3 months",label:"Last 3 months"},
  {key:"all",button:"All time",label:"All time"}
];
const weightChartStates=new WeakMap();
const WEIGHT_CHART_GAP_DAYS=7;

function shiftISODateByMonths(date,months){
  const [year,month,day]=date.split("-").map(Number);
  const targetMonth=new Date(Date.UTC(year,month-1+months,1));
  const lastDay=new Date(Date.UTC(targetMonth.getUTCFullYear(),targetMonth.getUTCMonth()+1,0)).getUTCDate();
  const targetDay=Math.min(day,lastDay);
  return targetMonth.getUTCFullYear()+"-"+
    String(targetMonth.getUTCMonth()+1).padStart(2,"0")+"-"+
    String(targetDay).padStart(2,"0");
}

export function renderWeightChart(targetId,rows){
  const element=$(targetId);
  if(!element)return;

  let state=weightChartStates.get(element);
  if(!state){
    state={range:"12",rows:[],toolbar:null};
    weightChartStates.set(element,state);
  }
  state.rows=rows||[];

  if(!state.toolbar||!state.toolbar.isConnected){
    const toolbar=document.createElement("div");
    toolbar.className="weight-chart-range";
    toolbar.setAttribute("role","group");
    toolbar.setAttribute("aria-label","Choose weight chart date range");
    toolbar.innerHTML=WEIGHT_CHART_RANGES.map(range=>
      '<button type="button" class="weight-chart-range__button" data-weight-range="'+range.key+'" aria-pressed="'+(range.key===state.range?'true':'false')+'">'+range.button+'</button>'
    ).join("");
    toolbar.addEventListener("click",event=>{
      const button=event.target.closest("button[data-weight-range]");
      if(!button||!toolbar.contains(button))return;
      state.range=button.dataset.weightRange;
      renderWeightChart(targetId,state.rows);
    });
    element.parentNode.insertBefore(toolbar,element);
    state.toolbar=toolbar;
  }

  const selectedRange=WEIGHT_CHART_RANGES.find(range=>range.key===state.range)||WEIGHT_CHART_RANGES[0];
  state.toolbar.querySelectorAll("[data-weight-range]").forEach(button=>{
    const active=button.dataset.weightRange===state.range;
    button.classList.toggle("is-active",active);
    button.setAttribute("aria-pressed",active?"true":"false");
  });

  const labelId=targetId==="taskDetailWeightChart"?"taskDetailWeightRangeLabel":
    targetId==="bodyWeightChart"?"bodyWeightRangeLabel":null;
  const rangeLabel=labelId?$(labelId):null;

  const today=todayISO();
  const startDate=state.range==="1m"?shiftISODateByMonths(today,-1):
    state.range==="3m"?shiftISODateByMonths(today,-3):null;
  const allPoints=state.rows
    .filter(row=>row.weightKg!==null&&row.weightKg!==undefined&&row.weightKg!==""&&
      Number.isFinite(Number(row.weightKg))&&row.date<=today)
    .slice()
    .sort((a,b)=>a.date.localeCompare(b.date));
  const points=state.range==="12"
    ?allPoints.slice(-12)
    :state.range==="all"
      ?allPoints
      :allPoints.filter(row=>row.date>=startDate);

  if(rangeLabel){
    const measurementCount=points.length+" "+(points.length===1?"measurement":"measurements");
    rangeLabel.textContent=targetId==="taskDetailWeightChart"
      ?selectedRange.label+" · "+measurementCount+" · kg"
      :selectedRange.label+" · "+points.length+" entries";
  }

  element.classList.remove("chart-area--single");
  if(!points.length){
    element.innerHTML='<div class="empty-state">'+
      (state.range==="all"
        ?"No historical weight measurements have been logged yet."
        :"No weight measurements in this period. Select a wider range to see more history.")+
      '</div>';
    return;
  }
  if(points.length===1){
    element.classList.add("chart-area--single");
    element.innerHTML=
      '<div class="single-measurement">'+
        '<span class="single-measurement__label">Latest measurement in this period</span>'+
        '<strong>'+Number(points[0].weightKg).toFixed(1)+' <small>kg</small></strong>'+
        '<span class="single-measurement__date">'+formatDate(points[0].date)+'</span>'+
      '</div>';
    return;
  }

  const values=points.map(point=>Number(point.weightKg));
  const min=Math.min(...values)-1;
  const max=Math.max(...values)+1;
  const width=640,height=190,pad=24;
  const timestamps=points.map(point=>new Date(point.date+"T12:00:00").getTime());
  const timeSpan=timestamps[timestamps.length-1]-timestamps[0];
  const coordinates=values.map((value,index)=>{
    const timeRatio=timeSpan>0
      ?(timestamps[index]-timestamps[0])/timeSpan
      :index/(values.length-1);
    return {
      x:pad+timeRatio*(width-2*pad),
      y:height-pad-(value-min)/(max-min)*(height-2*pad)
    };
  });

  // Split the line where there has been no measurement for more than a week.
  // This avoids implying a continuous trend across long periods without data.
  const segments=[];
  let segmentStart=0;
  for(let index=1;index<points.length;index++){
    const gapDays=(timestamps[index]-timestamps[index-1])/86400000;
    if(gapDays>WEIGHT_CHART_GAP_DAYS){
      segments.push({start:segmentStart,end:index-1});
      segmentStart=index;
    }
  }
  segments.push({start:segmentStart,end:points.length-1});

  // Straight segments show the measured values faithfully and avoid spline overshoot.
  const linePath=segments.map(segment=>{
    let path="M"+coordinates[segment.start].x+","+coordinates[segment.start].y;
    for(let index=segment.start+1;index<=segment.end;index++){
      path+=" L "+coordinates[index].x+","+coordinates[index].y;
    }
    return path;
  }).join(" ");

  // Dashed connectors bridge periods with no weigh-ins without implying extra measurements.
  const gapPath=segments.slice(1).map((segment,index)=>{
    const previous=segments[index];
    const from=coordinates[previous.end];
    const to=coordinates[segment.start];
    return "M"+from.x+","+from.y+" L "+to.x+","+to.y;
  }).join(" ");

  const baseline=height-pad;
  const areaPath=segments.filter(segment=>segment.end>segment.start).map(segment=>{
    let path="M"+coordinates[segment.start].x+","+coordinates[segment.start].y;
    for(let index=segment.start+1;index<=segment.end;index++){
      path+=" L "+coordinates[index].x+","+coordinates[index].y;
    }
    path+=" L "+coordinates[segment.end].x+","+baseline+
      " L "+coordinates[segment.start].x+","+baseline+" Z";
    return path;
  }).join(" ");

  // Keep all measurements in the line; use a limited set of markers on dense ranges.
  const markerLimit=20;
  const markerCount=Math.min(markerLimit,points.length);
  const markerIndexes=new Set(Array.from({length:markerCount},(_,index)=>
    markerCount===1?0:Math.round(index*(points.length-1)/(markerCount-1))
  ));
  segments.forEach(segment=>{
    markerIndexes.add(segment.start);
    markerIndexes.add(segment.end);
  });
  const isDense=points.length>markerLimit;
  const dots=Array.from(markerIndexes).sort((a,b)=>a-b).map(index=>{
    const point=coordinates[index];
    const measurement=points[index];
    return '<circle class="chart-point'+(isDense?' chart-point--sampled':'')+'" cx="'+point.x+'" cy="'+point.y+'" r="'+(isDense?3.5:4.5)+'"><title>'+measurement.weightKg+' kg · '+measurement.date+'</title></circle>';
  }).join("");

  // Date-axis ticks are evenly spaced in time, so nearby check-ins cannot collide.
  const tickCount=Math.min(6,Math.max(2,Math.floor((width-2*pad)/100)+1));
  const spansMultipleYears=new Set(points.map(point=>point.date.slice(0,4))).size>1;
  const labelFormat=spansMultipleYears
    ?{day:"numeric",month:"short",year:"2-digit"}
    :{day:"numeric",month:"short"};
  const labels=Array.from({length:tickCount},(_,index)=>{
    const ratio=index/(tickCount-1);
    const timestamp=timeSpan>0?timestamps[0]+timeSpan*ratio:timestamps[0];
    const x=pad+ratio*(width-2*pad);
    const anchor=index===0?"start":index===tickCount-1?"end":"middle";
    const label=new Date(timestamp).toLocaleDateString("en-IN",labelFormat);
    return '<text class="chart-label" x="'+x+'" y="'+(height-2)+'" text-anchor="'+anchor+'">'+label+'</text>';
  }).join("");

  const grid=[pad,(height+pad)/2,height-pad].map(y=>
    '<line class="chart-grid" x1="'+pad+'" y1="'+y+'" x2="'+(width-pad)+'" y2="'+y+'"/>'
  ).join("");
  const gradientId=targetId+"-gradient";
  element.innerHTML=
    '<svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Weight trend chart, '+selectedRange.label.toLowerCase()+', '+points.length+' measurements">'+
      '<defs><linearGradient id="'+gradientId+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--color-chart-fill)" stop-opacity=".30"/><stop offset="100%" stop-color="var(--color-chart-fill)" stop-opacity="0"/></linearGradient></defs>'+
      grid+
      (areaPath?'<path class="chart-area-fill" d="'+areaPath+'" style="fill:url(#'+gradientId+')"/>':"")+
      (gapPath?'<path class="chart-gap-line" d="'+gapPath+'"/>':"")+
      '<path class="chart-line" d="'+linePath+'"/>'+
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
