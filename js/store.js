const STORE="glowJournalDailyLogsV1";
const TARGET_STORE="glowJournalTargetsV1";
const HABIT_OVERRIDE_STORE="glowJournalHabitOverridesV1";
const HABIT_KEYS=["faceWash","minoxidil","scalpMassage","biotin","charcoalMask","faceScrub","dermaRoller","lipCare","vitaminB12","creatine","gym","tongueTwisters","pencilExercise","vitaminD"];
const DEFAULT_TARGETS={
  goalWeightKg:62,
  calorieTarget:1550,
  proteinTargetG:80,
  studyHoursTarget:16
};

function validTarget(value,min,max){
  const number=Number(value);
  return Number.isFinite(number)&&number>=min&&number<=max?number:null;
}

export function createLogStore(data){
  let localLogs=[];
  let localTargets={};
  let localHabitOverrides={};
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
  try{
    const saved=JSON.parse(localStorage.getItem(HABIT_OVERRIDE_STORE)||"{}");
    if(saved&&typeof saved==="object")localHabitOverrides=saved;
  }catch{
    localHabitOverrides={};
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

  function saveHabitOverrides(){
    localStorage.setItem(HABIT_OVERRIDE_STORE,JSON.stringify(localHabitOverrides));
  }

  function allLogs(){
    const merged=new Map();
    // Keep browser-only records, but let the latest GitHub JSON record win on matching dates.
    localLogs.forEach(entry=>merged.set(entry.date,entry));
    (data.dailyLogs||[]).forEach(entry=>merged.set(entry.date,entry));
    return Array.from(merged.values()).map(entry=>{
      const overrides=localHabitOverrides[entry.date];
      return overrides?{...entry,habits:{...(entry.habits||{}),...overrides}}:entry;
    }).sort((a,b)=>a.date.localeCompare(b.date));
  }

  function upsert(record){
    localLogs=localLogs.filter(entry=>entry.date!==record.date);
    localLogs.push(record);
    const habits=record.habits||{};
    const aliases={
      faceWash:habits.faceWash,
      minoxidil:habits.minoxidil??habits.hairTreatment,
      scalpMassage:habits.scalpMassage??habits.scalpCare,
      biotin:habits.biotin??habits.hairSupplement,
      charcoalMask:habits.charcoalMask??habits.weeklyMask,
      faceScrub:habits.faceScrub??habits.exfoliation,
      dermaRoller:habits.dermaRoller??habits.skinTool,
      lipCare:habits.gheeLips??habits.lipCare,
      vitaminB12:habits.b12??habits.supplementA,
      creatine:habits.creatine,
      gym:habits.gym,
      tongueTwisters:habits.tongueTwisters,
      pencilExercise:habits.pencilExercise,
      vitaminD:habits.vitaminD??habits.scheduledSupplement
    };
    const next={...(localHabitOverrides[record.date]||{})};
    Object.entries(aliases).forEach(([key,value])=>{
      const storedKey=key==="vitaminB12"?"b12":key;
      if(value===null||value===undefined)delete next[storedKey];
      else next[storedKey]=value;
    });
    if(Object.keys(next).length)localHabitOverrides[record.date]=next;
    else delete localHabitOverrides[record.date];
    saveHabitOverrides();
    save();
  }

  function setHabit(date,key,completed){
    const parsedDate=typeof date==="string"?new Date(date+"T12:00:00"):null;
    const validDate=!!parsedDate&&Number.isFinite(parsedDate.getTime())&&parsedDate.toISOString().slice(0,10)===date;
    if(!validDate||!HABIT_KEYS.includes(key)||typeof completed!=="boolean"){
      return {ok:false,error:new Error("Invalid habit update.")};
    }
    const exists=localLogs.some(entry=>entry.date===date)||(data.dailyLogs||[]).some(entry=>entry.date===date);
    if(!exists){
      localLogs.push({date,weightKg:null,caloriesKcal:null,proteinG:null,studyHours:null,sleepHours:null,pushups:null,pullups:null,notes:"",habits:{}});
      save();
    }
    const storedKey=key==="vitaminB12"?"b12":key;
    localHabitOverrides[date]={...(localHabitOverrides[date]||{}),[storedKey]:completed};
    saveHabitOverrides();
    return {ok:true};
  }

  function exportBackup(){
    const backup={
      profile:{...data.profile,...getTargets()},
      dailyLogs:allLogs(),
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
      localHabitOverrides={};
      backup.dailyLogs.forEach(entry=>{
        if(entry.date&&entry.habits&&typeof entry.habits==="object"){
          localHabitOverrides[entry.date]={...entry.habits};
          if(localHabitOverrides[entry.date].vitaminB12!==undefined&&localHabitOverrides[entry.date].b12===undefined){
            localHabitOverrides[entry.date].b12=localHabitOverrides[entry.date].vitaminB12;
            delete localHabitOverrides[entry.date].vitaminB12;
          }
        }
      });
      saveHabitOverrides();
      save();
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
    setHabit,
    save,
    getTargets,
    updateTargets,
    exportBackup,
    importBackup
  };
}
