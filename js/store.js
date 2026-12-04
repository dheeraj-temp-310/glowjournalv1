import {applyOverrides,getOverrides} from "./habit-overrides.js?v=20261204-habit-overrides-1";

const STORE="glowJournalDailyLogsV1";
const TARGET_STORE="glowJournalTargetsV1";
const HABIT_OVERRIDE_STORE="glowJournalHabitOverridesV1";
const DEFAULT_TARGETS={
  goalWeightKg:62,
  calorieTarget:1550,
  proteinTargetG:80,
  studyHoursTarget:16
};

function isPlainObject(value){
  if(!value||typeof value!=="object"||Array.isArray(value))return false;
  const prototype=Object.getPrototypeOf(value);
  return prototype===Object.prototype||prototype===null;
}

function isValidISODate(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+"T00:00:00.000Z");
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
}

function validTarget(value,min,max){
  const number=Number(value);
  return Number.isFinite(number)&&number>=min&&number<=max?number:null;
}

export function createLogStore(data){
  let localLogs=[];
  let localTargets={};
  try{
    localLogs=JSON.parse(localStorage.getItem(STORE)||"[]");
    if(!Array.isArray(localLogs))localLogs=[];
  }catch{
    localLogs=[];
  }
  try{
    const saved=JSON.parse(localStorage.getItem(TARGET_STORE)||"{}");
    if(saved&&typeof saved==="object")localTargets=saved;
  }catch{
    localTargets={};
  }

  function getTargets(){
    return {
      goalWeightKg:validTarget(localTargets.goalWeightKg??data.profile.goalWeightKg??DEFAULT_TARGETS.goalWeightKg,30,250)??DEFAULT_TARGETS.goalWeightKg,
      calorieTarget:validTarget(localTargets.calorieTarget??data.profile.calorieTarget??DEFAULT_TARGETS.calorieTarget,500,10000)??DEFAULT_TARGETS.calorieTarget,
      proteinTargetG:validTarget(localTargets.proteinTargetG??data.profile.proteinTargetG??DEFAULT_TARGETS.proteinTargetG,10,500)??DEFAULT_TARGETS.proteinTargetG,
      studyHoursTarget:validTarget(localTargets.studyHoursTarget??data.profile.studyHoursTarget??DEFAULT_TARGETS.studyHoursTarget,1,24)??DEFAULT_TARGETS.studyHoursTarget
    };
  }

  function updateTargets(next){
    const targets={
      goalWeightKg:validTarget(next.goalWeightKg,30,250),
      calorieTarget:validTarget(next.calorieTarget,500,10000),
      proteinTargetG:validTarget(next.proteinTargetG,10,500),
      studyHoursTarget:validTarget(next.studyHoursTarget,1,24)
    };
    if(Object.values(targets).some(value=>value===null)){
      return {ok:false,error:new Error("Enter valid weight, calorie, protein and study-hour targets.")};
    }
    localTargets=targets;
    Object.assign(data.profile,targets);
    localStorage.setItem(TARGET_STORE,JSON.stringify(localTargets));
    return {ok:true,targets:getTargets()};
  }

  Object.assign(data.profile,getTargets());

  function save(){
    localStorage.setItem(STORE,JSON.stringify(localLogs));
  }

  function allLogs(){
    const merged=new Map();
    // Keep browser-only records, but let the latest GitHub JSON record win on matching dates.
    localLogs.forEach(entry=>merged.set(entry.date,entry));
    (data.dailyLogs||[]).forEach(entry=>merged.set(entry.date,entry));
    return applyOverrides(Array.from(merged.values()).sort((a,b)=>a.date.localeCompare(b.date)));
  }

  function upsert(record){
    localLogs=localLogs.filter(entry=>entry.date!==record.date);
    localLogs.push(record);
    save();
  }

  function exportBackup(){
    const backup={
      profile:{...data.profile,...getTargets()},
      dailyLogs:allLogs(),
      habitOverrides:getOverrides(),
      weeklyReports:data.weeklyReports||[],
      exportedAt:new Date().toISOString()
    };
    const anchor=document.createElement("a");
    const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
    anchor.href=URL.createObjectURL(blob);
    anchor.download="glow-journal-backup.json";
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }

  async function importBackup(file){
    try{
      const backup=JSON.parse(await file.text());
      if(!Array.isArray(backup.dailyLogs))throw new Error("Invalid backup");
      localLogs=backup.dailyLogs;
      save();
      if(Object.prototype.hasOwnProperty.call(backup,"habitOverrides")&&isPlainObject(backup.habitOverrides)){
        const validatedOverrides=Object.create(null);
        for(const [date,dateOverrides] of Object.entries(backup.habitOverrides)){
          if(!isValidISODate(date)||!isPlainObject(dateOverrides))continue;
          const validStatuses=Object.create(null);
          for(const [key,status] of Object.entries(dateOverrides)){
            if(status==="completed"||status==="not_completed")validStatuses[key]=status;
          }
          if(Object.keys(validStatuses).length)validatedOverrides[date]=validStatuses;
        }
        localStorage.setItem(HABIT_OVERRIDE_STORE,JSON.stringify(validatedOverrides));
      }
      if(backup.profile){
        const result=updateTargets({
          goalWeightKg:backup.profile.goalWeightKg??getTargets().goalWeightKg,
          calorieTarget:backup.profile.calorieTarget??backup.profile.calorieTargetKcal??getTargets().calorieTarget,
          proteinTargetG:backup.profile.proteinTargetG??getTargets().proteinTargetG,
          studyHoursTarget:backup.profile.studyHoursTarget??getTargets().studyHoursTarget
        });
        if(!result.ok)throw result.error;
      }
      return {ok:true};
    }catch(error){
      return {ok:false,error};
    }
  }

  return {
    allLogs,
    upsert,
    save,
    getTargets,
    updateTargets,
    exportBackup,
    importBackup
  };
}
