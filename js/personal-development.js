import {escapeHTML,formatDate,getHabitStatus,todayISO} from "./data.js?v=20261201-render-recovery-1";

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

export function initPersonalDevelopment({getLogs=()=>[],upsert=()=>{},onChange=()=>{},notify=()=>{}}={}){
  const diaryList=document.getElementById("personalDevDiaryList");
  const diaryCount=document.getElementById("personalDevDiaryCount");
  const practiceDate=document.getElementById("personalDevPracticeDate");
  const practiceList=document.getElementById("personalDevPracticeList");
  const practiceNote=document.getElementById("personalDevPracticeNote");
  if(!diaryList||!diaryCount)return;

  const PRACTICE_TASKS=[
    {key:"tongueTwisters",title:"Practice tongue twisters",detail:"Speech clarity and articulation"},
    {key:"pencilExercise",title:"Pencil exercise",detail:"Speech and mouth-control practice"}
  ];
  const today=todayISO();

  function renderPractice(){
    if(!practiceDate||!practiceList)return;
    const date=practiceDate.value||today;
    const log=getLogs().find(entry=>entry.date===date)||null;
    practiceList.innerHTML=PRACTICE_TASKS.map(task=>{
      const status=getHabitStatus(log,task.key);
      const checked=status==="completed";
      const statusMeta={
        completed:{label:"Completed",mark:"✓",className:"is-complete"},
        not_completed:{label:"Not completed",mark:"×",className:"is-missed"},
        partial:{label:"Partial",mark:"½",className:"is-partial"},
        not_due:{label:"Not due",mark:"–",className:"is-not-due"},
        not_reported:{label:"Not logged",mark:"·",className:"is-unreported"}
      }[status]||{label:"Not logged",mark:"·",className:"is-unreported"};
      return '<label class="check personal-dev-practice-check'+(checked?' is-complete':'')+'">'+
        '<input type="checkbox" name="'+task.key+'" data-personal-dev-habit="'+task.key+'" '+(checked?'checked':'')+'>'+
        '<span class="personal-dev-practice-copy"><strong>'+escapeHTML(task.title)+'</strong><small>'+escapeHTML(task.detail)+'</small></span>'+
        '<span class="personal-dev-practice-status '+statusMeta.className+'"><i aria-hidden="true">'+statusMeta.mark+'</i><span>'+statusMeta.label+'</span></span>'+
      '</label>';
    }).join("");
    const completed=PRACTICE_TASKS.filter(task=>getHabitStatus(log,task.key)==="completed").length;
    if(practiceNote)practiceNote.textContent=completed+" of 2 practices completed · Saved with your daily log for "+formatDate(date)+".";
  }

  function savePractice(key,checked){
    const date=practiceDate?.value||today;
    if(!PRACTICE_TASKS.some(task=>task.key===key)||!isValidDate(date)||date>today)return;
    const current=getLogs().find(entry=>entry.date===date)||null;
    const base=current?{...current}:{date,weightKg:null,caloriesKcal:null,proteinG:null,studyHours:null,sleepHours:null,pushups:null,pullups:null,notes:"",habits:{}};
    upsert({...base,habits:{...(base.habits||{}),[key]:checked}});
    onChange();
    renderPractice();
    notify((checked?"Completed: ":"Unchecked: ")+PRACTICE_TASKS.find(task=>task.key===key).title);
  }

  if(practiceDate&&practiceList){
    practiceDate.max=today;
    practiceDate.value=today;
    practiceDate.addEventListener("change",()=>{
      if(!isValidDate(practiceDate.value)||practiceDate.value>today)practiceDate.value=today;
      renderPractice();
    });
    practiceList.addEventListener("change",event=>{
      const input=event.target;
      const key=input?.name||input?.getAttribute?.("data-personal-dev-habit")||input?.dataset?.personalDevHabit;
      if(!key)return;
      savePractice(key,input.checked);
    });
    renderPractice();
  }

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

  fetch("./data/personal-development.json?v=20261201-render-recovery-1",{cache:"no-store"})
    .then(response=>{
      if(!response.ok)throw new Error("Could not load the public video diary list.");
      return response.json();
    })
    .then(data=>renderDiary(Array.isArray(data.entries)?data.entries:[]))
    .catch(()=>{
      diaryCount.textContent="Unavailable";
      diaryList.innerHTML='<div class="personal-dev-empty"><strong>Diary list could not be loaded.</strong><p>Refresh the page to try again.</p></div>';
    });
}
