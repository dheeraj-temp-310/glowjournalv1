import {HABIT_ALIASES} from "./data.js?v=20261201-render-recovery-1";
import {isVitaminDScheduledDate} from "./supplements.js?v=20261201-render-recovery-1";

export const HABIT_DEFS=[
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

const STORAGE_KEY="glowJournalHabitOverridesV1";
const VALID_STATUSES=new Set(["completed","not_completed"]);

export function isHabitDue(key,dateISO){
  const habit=HABIT_DEFS.find(item=>item.key===key);
  if(!habit)return false;
  if(habit.schedule==="daily")return true;
  const day=new Date(dateISO+"T12:00:00").getDay();
  if(Number.isNaN(day))return false;
  if(habit.schedule==="sunday")return day===0;
  if(habit.schedule==="gym")return day!==0;
  if(habit.schedule==="vitaminD")return isVitaminDScheduledDate(dateISO);
  return false;
}

export function getOverrides(){
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");
    return saved&&typeof saved==="object"&&!Array.isArray(saved)?saved:{};
  }catch{
    return {};
  }
}

export function setHabitOverride(dateISO,key,status){
  if(!HABIT_ALIASES[key]||!isHabitDue(key,dateISO))return;
  if(status!==null&&!VALID_STATUSES.has(status))return;

  const overrides=getOverrides();
  let dateOverrides=overrides[dateISO];
  if(!dateOverrides||typeof dateOverrides!=="object"||Array.isArray(dateOverrides)){
    dateOverrides={};
  }

  if(status===null){
    delete dateOverrides[key];
    if(Object.keys(dateOverrides).length)overrides[dateISO]=dateOverrides;
    else delete overrides[dateISO];
  }else{
    dateOverrides[key]=status;
    overrides[dateISO]=dateOverrides;
  }

  try{
    localStorage.setItem(STORAGE_KEY,JSON.stringify(overrides));
  }catch{}
}

export function applyOverrides(logs){
  const result=(Array.isArray(logs)?logs:[]).map(log=>({
    ...log,
    habits:{...(log.habits||{})}
  }));
  const indexes=new Map(result.map((log,index)=>[log.date,index]));

  for(const [date,dateOverrides] of Object.entries(getOverrides())){
    if(!dateOverrides||typeof dateOverrides!=="object"||Array.isArray(dateOverrides))continue;
    let index=indexes.get(date);
    if(index===undefined){
      result.push({date,habits:{}});
      index=result.length-1;
      indexes.set(date,index);
    }
    const log=result[index];
    const habits={...(log.habits||{})};
    for(const [key,status] of Object.entries(dateOverrides)){
      const alias=HABIT_ALIASES[key]?.[0];
      if(alias&&VALID_STATUSES.has(status))habits[alias]=status;
    }
    result[index]={...log,habits};
  }

  return result.sort((a,b)=>String(a.date??"").localeCompare(String(b.date??"")));
}
