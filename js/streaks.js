import {getHabitStatus,shiftDate,todayISO} from "./data.js?v=20261201-gym-restday-cards-3";

const DAY_MS=86400000;

function isoFromDate(date){
  return date.toISOString().slice(0,10);
}

function listCalendarDates(start,end){
  const dates=[];
  for(let date=start;date<=end;date=shiftDate(date,1))dates.push(date);
  return dates;
}

function classifyStreak(current,best){
  if(current>=7)return {key:"strong",label:"Strong",description:"7 or more consecutive days"};
  if(current>=3)return {key:"growing",label:"Growing",description:"3–6 consecutive days"};
  if(current>=1)return {key:"building",label:"Building",description:"1–2 consecutive days"};
  if(best>0)return {key:"paused",label:"Paused",description:"A previous streak is ready to restart"};
  return {key:"not-started",label:"Not started",description:"No completed streak recorded yet"};
}

export function calculateStreakHealth(logs,{
  key=null,
  field=null,
  scheduledDates=null,
  today=todayISO()
}={}){
  const byDate=new Map(logs.map(log=>[log.date,log]));
  const schedule=Array.isArray(scheduledDates)
    ?Array.from(new Set(scheduledDates.filter(date=>date<=today))).sort()
    :null;
  const firstLog=logs.reduce((first,log)=>!first||log.date<first?log.date:first,null);

  const statusAt=date=>{
    if(schedule&&!schedule.includes(date))return "not_due";
    if(key==="gym"&&new Date(date+"T12:00:00").getDay()===0)return "not_due";
    const log=byDate.get(date);
    if(field){
      const value=log?.[field];
      return value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value))
        ?"completed":"not_reported";
    }
    return getHabitStatus(log,key);
  };

  const expectedDates=schedule
    ?schedule
    :(firstLog?listCalendarDates(firstLog,today):[]);

  let best=0,run=0,completedCount=0;
  for(const date of expectedDates){
    const status=statusAt(date);
    if(status==="not_due")continue;
    if(status==="completed"){
      run++;
      completedCount++;
      best=Math.max(best,run);
    }else{
      run=0;
    }
  }

  let current=0;
  if(expectedDates.length){
    let anchor=today;
    const todayStatus=statusAt(today);
    if(todayStatus==="not_completed"||todayStatus==="partial"){
      anchor=null;
    }else if(todayStatus!=="completed"){
      anchor=schedule
        ?(schedule.filter(date=>date<today).at(-1)||null)
        :shiftDate(today,-1);
    }

    if(anchor){
      let cursor=anchor;
      while(cursor>=(firstLog||schedule?.[0]||anchor)){
        const status=statusAt(cursor);
        if(status==="not_due"){
          cursor=shiftDate(cursor,-1);
          continue;
        }
        if(status!=="completed")break;
        current++;
        cursor=shiftDate(cursor,-1);
      }
    }
  }

  const health=classifyStreak(current,best);
  return {
    current,
    best,
    completedCount,
    health,
    isScheduled:!!schedule,
    expectedDates
  };
}

export function getMetricStreakHealth(logs,field){
  return calculateStreakHealth(logs,{field});
}

export function getHabitStreakHealth(logs,key,options={}){
  return calculateStreakHealth(logs,{key,...options});
}

export function formatStreakCount(count){
  return count+" "+(count===1?"day":"days");
}
