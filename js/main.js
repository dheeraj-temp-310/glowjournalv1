import {loadData,todayISO} from "./data.js?v=20261201-render-recovery-1";
import {createLogStore} from "./store.js?v=20261204-habit-backup-store-1";
import {setHabitOverride} from "./habit-overrides.js?v=20261204-habit-overrides-1";
import {renderDashboard} from "./render.js?v=20261202-weight-chart-repaired-continuous-2";
import {initNavigation} from "./nav.js";
import {initPresentationFX} from "./fx.js";
import {isVitaminDScheduledDate} from "./supplements.js?v=20261201-render-recovery-1";
import {initTaskDetails} from "./task-detail.js?v=20261202-weight-chart-ranges-1";
import {initPersonalDevelopment} from "./personal-development.js?v=20261204-habit-backup-personal-dev-1";

const $=id=>document.getElementById(id);
const safeNum=value=>value===""||value==null?null:Number(value);
const toast=message=>{
  const element=$("toast");
  element.textContent=message;
  element.classList.add("show");
  window.setTimeout(()=>element.classList.remove("show"),2400);
};

async function start(){
  const {data,dataLoadError}=await loadData();
  const store=createLogStore(data);
  const allLogs=()=>store.allLogs();
  let refreshPersonalDevelopment=()=>{};
  const render=()=>{
    renderDashboard(data,allLogs());
    refreshPersonalDevelopment();
  };

  $("habitSnapshot").addEventListener("click",event=>{
    const toggle=event.target.closest(".habit-toggle");
    if(!toggle||toggle.disabled)return;
    const tile=toggle.closest(".habit-tile");
    const key=tile?.dataset.habit;
    if(!key)return;
    const nextStatus=tile.dataset.state==="completed"?"not_completed":"completed";
    setHabitOverride(todayISO(),key,nextStatus);
    render();
    const updatedToggle=Array.from($("habitSnapshot").querySelectorAll(".habit-toggle"))
      .find(control=>control.closest(".habit-tile")?.dataset.habit===key);
    updatedToggle?.focus();
  });
  const dialog=$("logDialog");
  const targetsDialog=$("targetsDialog");

  function closeDialogSmooth(){
    if(!dialog.open||dialog.classList.contains("is-closing"))return;
    dialog.classList.add("is-closing");
    window.setTimeout(()=>{
      dialog.close();
      dialog.classList.remove("is-closing");
    },400);
  }

  function openTargetsDialog(){
    const targets=store.getTargets();
    $("targetWeight").value=targets.goalWeightKg;
    $("targetCalories").value=targets.calorieTarget;
    $("targetProtein").value=targets.proteinTargetG;
    $("targetStudyHours").value=targets.studyHoursTarget;
    targetsDialog.showModal();
  }

  function closeTargetsDialog(){
    if(targetsDialog.open)targetsDialog.close();
  }

  $("editTargetsBtn").addEventListener("click",openTargetsDialog);
  $("cancelTargets").addEventListener("click",closeTargetsDialog);
  targetsDialog.querySelector(".close-btn").addEventListener("click",event=>{
    event.preventDefault();
    closeTargetsDialog();
  });
  targetsDialog.addEventListener("cancel",event=>{
    event.preventDefault();
    closeTargetsDialog();
  });
  $("targetsForm").addEventListener("submit",event=>{
    event.preventDefault();
    const result=store.updateTargets({
      goalWeightKg:safeNum($("targetWeight").value),
      calorieTarget:safeNum($("targetCalories").value),
      proteinTargetG:safeNum($("targetProtein").value),
      studyHoursTarget:safeNum($("targetStudyHours").value)
    });
    if(!result.ok){
      toast("Enter valid weight, calorie, protein and study-hour targets before saving.");
      return;
    }
    closeTargetsDialog();
    render();
    toast("Your targets have been saved on this device.");
  });

  function isGymRestDay(date){
    return !!date&&new Date(date+"T12:00:00").getDay()===0;
  }

  function updateGymControl(){
    const restDay=isGymRestDay($("logDate").value);
    const checkbox=$("logGym");
    checkbox.disabled=restDay;
    if(restDay)checkbox.checked=false;
    $("gymOption").classList.toggle("is-disabled",restDay);
    $("gymDayHint").textContent=restDay
      ?"Sunday is your planned rest day. Gym is automatically marked Not due."
      :"Tick Gym when you complete a session. Sunday is always a rest day.";
  }

  function updateVitaminDControl(){
    const selectedDate=$("logDate").value;
    const isDue=!!selectedDate&&isVitaminDScheduledDate(selectedDate);
    const checkbox=$("sScheduled");
    checkbox.disabled=!isDue;
    $("scheduledVitaminDOption").classList.toggle("is-disabled",!isDue);
    $("sScheduledHint").textContent=isDue
      ?"Vitamin D is scheduled for this date. Check only if the dose was taken."
      :"No Vitamin D dose is scheduled for this date. The checkbox is disabled.";
    if(!isDue)checkbox.checked=false;
  }

  function openDialog(){
    $("dailyForm").reset();
    $("logDate").value=todayISO();
    const old=allLogs().find(entry=>entry.date===todayISO());
    if(old){
      $("logWeight").value=old.weightKg??"";
      $("logCalories").value=old.caloriesKcal??"";
      $("logProtein").value=old.proteinG??"";
      $("logStudy").value=old.studyHours??"";
      $("logSleep").value=old.sleepHours??"";
      $("logPushups").value=old.pushups??"";
      $("logPullups").value=old.pullups??"";
      $("logNotes").value=old.notes||"";
      const habits=old.habits||{};
      Object.entries({
        faceWash:"hFaceWash",
        hairTreatment:"hHairTreatment",
        scalpCare:"hScalpCare",
        hairSupplement:"hHairSupplement",
        weeklyMask:"hWeeklyMask",
        exfoliation:"hExfoliation",
        skinTool:"hSkinTool",
        lipCare:"hLipCare",
        supplementA:"sSupplementA",
        creatine:"sCreatine",
        gym:"logGym",
        scheduledSupplement:"sScheduled",
        tongueTwisters:"hTongueTwisters",
        pencilExercise:"hPencilExercise"
      }).forEach(([key,id])=>{
        const value=habits[key];
        $(id).checked=value===true||value==="completed";
      });
      const savedVitaminD=habits.scheduledSupplement??habits.vitaminD;
      $("sScheduled").checked=savedVitaminD===true||savedVitaminD==="completed";
    }
    updateVitaminDControl();
    updateGymControl();
    dialog.showModal();
  }

  $("logDate").addEventListener("change",updateVitaminDControl);
  $("logDate").addEventListener("change",updateGymControl);
  $("addLogBtn").addEventListener("click",openDialog);
  $("cancelLog").addEventListener("click",closeDialogSmooth);
  dialog.querySelector(".close-btn").addEventListener("click",event=>{
    event.preventDefault();
    closeDialogSmooth();
  });
  dialog.addEventListener("cancel",event=>{
    event.preventDefault();
    closeDialogSmooth();
  });

  $("dailyForm").addEventListener("submit",event=>{
    event.preventDefault();
    const date=$("logDate").value;
    if(!date)return;
    const record={
      date,
      weightKg:safeNum($("logWeight").value),
      caloriesKcal:safeNum($("logCalories").value),
      proteinG:safeNum($("logProtein").value),
      studyHours:safeNum($("logStudy").value),
      sleepHours:safeNum($("logSleep").value),
      pushups:safeNum($("logPushups").value),
      pullups:safeNum($("logPullups").value),
      notes:$("logNotes").value.trim(),
      habits:{
        faceWash:$("hFaceWash").checked,
        hairTreatment:$("hHairTreatment").checked,
        scalpCare:$("hScalpCare").checked,
        hairSupplement:$("hHairSupplement").checked,
        weeklyMask:$("hWeeklyMask").checked,
        exfoliation:$("hExfoliation").checked,
        skinTool:$("hSkinTool").checked,
        lipCare:$("hLipCare").checked,
        supplementA:$("sSupplementA").checked,
        creatine:$("sCreatine").checked,
        gym:isGymRestDay(date)?"not_due":$("logGym").checked,
        scheduledSupplement:isVitaminDScheduledDate(date)?$("sScheduled").checked:null,
        tongueTwisters:$("hTongueTwisters").checked,
        pencilExercise:$("hPencilExercise").checked
      }
    };
    store.upsert(record);
    closeDialogSmooth();
    render();
    toast("Daily log saved on this device.");
  });

  $("exportBtn").addEventListener("click",store.exportBackup);
  $("importInput").addEventListener("change",async event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    const result=await store.importBackup(file);
    if(result.ok){
      render();
      toast("Backup imported.");
    }else{
      toast("Could not import that JSON file.");
    }
    event.target.value="";
  });

  $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{
    weekday:"long",day:"numeric",month:"long",timeZone:"Asia/Kolkata"
  }).toUpperCase();

  initNavigation();
  render();
  initTaskDetails(allLogs,store.getTargets);
  refreshPersonalDevelopment=initPersonalDevelopment({getLogs:allLogs});
  initPresentationFX();

  if(dataLoadError)toast("Progress JSON could not be loaded. Check data/progress.json and refresh.");
  else toast("Progress data loaded from GitHub.");
}

start();
