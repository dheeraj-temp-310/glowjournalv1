import {escapeHTML,formatDate,getHabitStatus,todayISO} from "./data.js?v=20261201-render-recovery-1";
import {renderDotStrip} from "./supplements.js?v=20261201-pers-dev-haircare-2";
import {getHabitStreakHealth,formatStreakCount} from "./streaks.js?v=20261201-pers-dev-haircare-2";

const YOUTUBE_HOSTS=new Set(["youtube.com","www.youtube.com","m.youtube.com","youtu.be","www.youtube-nocookie.com"]);

function getYouTubeVideo(entry){
  try{
    const url=new URL(entry.url);
    if(url.protocol!=="https:"||!YOUTUBE_HOSTS.has(url.hostname.toLowerCase()))return null;
    let videoId=url.searchParams.get("v")||"";
    if(url.hostname.toLowerCase()==="youtu.be")videoId=url.pathname.split("/").filter(Boolean)[0]||"";
    if(!videoId){
      const parts=url.pathname.split("/").filter(Boolean);
      if(["shorts","embed","live"].includes(parts[0]))videoId=parts[1]||"";
    }
    if(!/^[A-Za-z0-9_-]{6,20}$/.test(videoId))return null;
    return {url:url.href,videoId};
  }catch{
    return null;
  }
}

function isValidDate(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+"T12:00:00");
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
}

export function initPersonalDevelopment({getLogs=()=>[]}={}){
  const diaryList=document.getElementById("personalDevDiaryList");
  const diaryCount=document.getElementById("personalDevDiaryCount");
  const practiceList=document.getElementById("personalDevPracticeList");
  if(!diaryList||!diaryCount)return ()=>{};

  const PRACTICE_TASKS=[
    {key:"tongueTwisters",title:"Practice tongue twisters"},
    {key:"pencilExercise",title:"Pencil exercise"}
  ];

  function renderPractice(){
    if(!practiceList)return;
    const logs=getLogs().slice().sort((a,b)=>a.date.localeCompare(b.date));
    practiceList.innerHTML=PRACTICE_TASKS.map(task=>{
      const latest=logs.slice().reverse().find(log=>getHabitStatus(log,task.key)!=="not_reported")||null;
      const status=latest?getHabitStatus(latest,task.key):"not_reported";
      const statusLabel={
        completed:"Completed",
        not_completed:"Not completed",
        partial:"Partial",
        not_due:"Not due",
        not_reported:"Not reported"
      }[status]||"Not reported";
      const statusClass=status==="completed"?"taken":status==="not_completed"?"not-taken":status==="partial"?"partial":status==="not_due"?"not-due":"not-reported";
      const pill='<span class="status status-pill status-pill--'+statusClass+'">'+
        escapeHTML(latest?statusLabel+" · "+formatDate(latest.date):statusLabel)+'</span>';
      const streak=getHabitStreakHealth(logs,task.key);
      const health='<span class="streak-health-chip streak-health--'+streak.health.key+'">'+
        escapeHTML(streak.health.label)+'</span>';
      return '<button type="button" class="tracking-row task-open personal-dev-practice-row" data-task-id="'+task.key+'" aria-label="Open '+escapeHTML(task.title)+' details">'+
        '<span class="tracking-row__top"><span class="tracking-row__name">'+escapeHTML(task.title)+'</span>'+pill+
        '<span class="task-open-chevron" aria-hidden="true">↗</span></span>'+
        '<span class="tracking-row__history"><span>Last 7 days</span>'+renderDotStrip(logs,task.key)+'</span>'+
        '<span class="tracking-row__streak">'+health+'<span>Current '+formatStreakCount(streak.current)+
        ' · Best '+formatStreakCount(streak.best)+'</span></span>'+
      '</button>';
    }).join("");
  }

  renderPractice();

  function renderDiary(entries){
    const videos=entries
      .filter(entry=>entry&&isValidDate(entry.date)&&typeof entry.title==="string"&&getYouTubeVideo(entry))
      .sort((a,b)=>b.date.localeCompare(a.date));

    diaryCount.textContent=videos.length+" "+(videos.length===1?"video":"videos");

    if(!videos.length){
      diaryList.innerHTML='<div class="personal-dev-empty"><span class="personal-dev-empty__icon">▶</span><strong>Your video diary starts here.</strong><p>Send me a YouTube link with its date, and I’ll add it to this timeline.</p></div>';
      return;
    }

    diaryList.innerHTML=videos.map(entry=>{
      const video=getYouTubeVideo(entry);
      const title=entry.title.trim()||"Daily video diary";
      const label="VIDEO DIARY";
      return '<a class="personal-dev-video-card" href="'+escapeHTML(video.url)+'" target="_blank" rel="noopener noreferrer">'+
        '<div class="personal-dev-video-thumb">'+
          '<div class="personal-dev-video-thumb__fallback" aria-hidden="true">▶</div>'+
          '<img src="https://i.ytimg.com/vi/'+video.videoId+'/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" onerror="this.style.display=\'none\'">'+
          '<span class="personal-dev-video-thumb__play" aria-hidden="true">▶</span>'+
          '<span class="personal-dev-video-thumb__badge">'+label+'</span>'+
        '</div>'+
        '<div class="personal-dev-video-copy">'+
          '<strong>'+escapeHTML(title)+'</strong>'+
          '<span><time datetime="'+entry.date+'">'+escapeHTML(formatDate(entry.date))+'</time><span>·</span><span>'+"Your video diary"+'</span></span>'+
        '</div>'+
      '</a>';
    }).join("");
  }

  fetch("./data/personal-development.json?v=20261201-pers-dev-haircare-2",{cache:"no-store"})
    .then(response=>{
      if(!response.ok)throw new Error("Could not load the public video diary list.");
      return response.json();
    })
    .then(data=>renderDiary(Array.isArray(data.entries)?data.entries:[]))
    .catch(()=>{
      diaryCount.textContent="Unavailable";
      diaryList.innerHTML='<div class="personal-dev-empty"><strong>Diary list could not be loaded.</strong><p>Refresh the page to try again.</p></div>';
    });

  return renderPractice;
}
