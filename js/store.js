const STORE="glowJournalDailyLogsV1";

export function createLogStore(data){
  let localLogs=[];
  try{
    localLogs=JSON.parse(localStorage.getItem(STORE)||"[]");
    if(!Array.isArray(localLogs))localLogs=[];
  }catch{
    localLogs=[];
  }

  function save(){
    localStorage.setItem(STORE,JSON.stringify(localLogs));
  }

  function allLogs(){
    const merged=new Map();
    (data.dailyLogs||[]).forEach(entry=>merged.set(entry.date,entry));
    localLogs.forEach(entry=>merged.set(entry.date,entry));
    return Array.from(merged.values()).sort((a,b)=>a.date.localeCompare(b.date));
  }

  function upsert(record){
    localLogs=localLogs.filter(entry=>entry.date!==record.date);
    localLogs.push(record);
    save();
  }

  function exportBackup(){
    const backup={
      profile:data.profile,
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
      save();
      return {ok:true};
    }catch(error){
      return {ok:false,error};
    }
  }

  return {
    allLogs,
    upsert,
    save,
    exportBackup,
    importBackup
  };
}
