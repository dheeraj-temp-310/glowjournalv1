const STATUS_VALUES=new Set(["completed","not_completed","partial","not_due","not_reported"]);
export const HABIT_ALIASES={
  faceWash:["faceWash"],
  minoxidil:["minoxidil","hairTreatment"],
  scalpMassage:["scalpMassage","scalpCare"],
  biotin:["biotin","hairSupplement"],
  charcoalMask:["charcoalMask","weeklyMask"],
  faceScrub:["faceScrub","exfoliation"],
  dermaRoller:["dermaRoller","skinTool"],
  lipCare:["gheeLips","lipCare"],
  vitaminB12:["b12","supplementA"],
  creatine:["creatine"],
  gym:["gym"],
  tongueTwisters:["tongueTwisters"],
  pencilExercise:["pencilExercise"],
  vitaminD:["vitaminD","scheduledSupplement"]
};

export function normalizeStatus(value){
  if(value===true)return "completed";
  if(value===false)return "not_completed";
  if(typeof value==="string"&&STATUS_VALUES.has(value.toLowerCase()))return value.toLowerCase();
  return "not_reported";
}

export function getHabitStatus(log,key){
  if(key==="gym"&&log?.date&&new Date(log.date+"T12:00:00").getDay()===0)return "not_due";
  const habits=log?.habits||{};
  const aliases=HABIT_ALIASES[key]||[key];
  for(const alias of aliases){
    if(Object.prototype.hasOwnProperty.call(habits,alias)&&habits[alias]!==null&&habits[alias]!==undefined){
      return normalizeStatus(habits[alias]);
    }
  }
  return "not_reported";
}

export function todayISO(){
  const parts=Object.fromEntries(
    new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).map(part=>[part.type,part.value])
  );
  return parts.year+"-"+parts.month+"-"+parts.day;
}

export function shiftDate(date,offset){
  const [year,month,day]=date.split("-").map(Number);
  return new Date(Date.UTC(year,month-1,day+offset)).toISOString().slice(0,10);
}

export function formatDate(value){
  return value
    ?new Date(value+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})
    :"—";
}

export function escapeHTML(value){
  return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

export async function loadData(){
  let data={profile:{},dailyLogs:[],weeklyReports:[]};
  let dataLoadError=null;
  try{
    const response=await fetch("./data/progress.json",{cache:"no-store"});
    if(!response.ok)throw new Error("Could not load data/progress.json ("+response.status+")");
    const source=await response.json();
    const profileSource=source.profile||{};
    const profile={
      heightCm:profileSource.heightCm??null,
      startingWeightKg:profileSource.startingWeightKg??null,
      goalWeightKg:profileSource.goalWeightKg??null,
      calorieTarget:profileSource.calorieTargetKcal??profileSource.calorieTarget??null,
      proteinTargetG:profileSource.proteinTargetG??null,
      timezone:profileSource.timezone||"Asia/Kolkata"
    };
    if(Array.isArray(profileSource.supplements))profile.supplements=profileSource.supplements;
    data={
      profile,
      dailyLogs:Array.isArray(source.daily)?source.daily.map(item=>({
        date:item.date,
        weightKg:item.weightKg??null,
        caloriesKcal:item.caloriesKcal??null,
        proteinG:item.proteinG??null,
        studyHours:item.studyHours??null,
        sleepHours:item.sleepHours??null,
        pushups:item.pushups??null,
        pullups:item.pullups??null,
        notes:item.notes||"",
        habits:{
          faceWash:normalizeStatus(item.habits?.faceWash),
          minoxidil:normalizeStatus(item.habits?.minoxidil),
          scalpMassage:normalizeStatus(item.habits?.scalpMassage),
          biotin:normalizeStatus(item.habits?.biotin),
          charcoalMask:normalizeStatus(item.habits?.charcoalMask),
          faceScrub:normalizeStatus(item.habits?.faceScrub),
          dermaRoller:normalizeStatus(item.habits?.dermaRoller),
          gheeLips:normalizeStatus(item.habits?.gheeLips),
          b12:normalizeStatus(item.habits?.b12),
          creatine:normalizeStatus(item.habits?.creatine),
          gym:normalizeStatus(item.habits?.gym),
          tongueTwisters:normalizeStatus(item.habits?.tongueTwisters),
          pencilExercise:normalizeStatus(item.habits?.pencilExercise),
          vitaminD:normalizeStatus(item.habits?.vitaminD??item.habits?.scheduledSupplement)
        }
      })):[],
      weeklyReports:Array.isArray(source.weekly)?source.weekly.map(item=>({
        weekLabel:item.weekLabel||((item.weekStart||"")+" – "+(item.weekEnd||"")),
        averageWeightKg:item.averageWeightKg??null,
        averageCalories:item.averageCaloriesKcal??null,
        averageProtein:item.averageProteinG??null,
        studyHours:item.totalStudyHours??null,
        summary:item.summary||""
      })):[]
    };
  }catch(error){
    dataLoadError=error;
    console.error("Glow Journal data loading error:",error);
  }
  return {data,dataLoadError};
}
