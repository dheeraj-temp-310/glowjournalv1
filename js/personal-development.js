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
      const statusLabel=checked?"Completed":status==="not_completed"?"Not completed":status==="partial"?"Partial":"Not checked";
      return '<label class="personal-dev-practice-row'+(checked?' is-complete':'')+'">'+
        '<input type="checkbox" data-personal-dev-habit="'+task.key+'" '+(checked?'checked':'')+'>'+
        '<span class="personal-dev-practice-row__check" aria-hidden="true"><span>✓</span></span>'+
        '<span class="personal-dev-practice-row__copy"><strong>'+escapeHTML(task.title)+'</strong><small>'+escapeHTML(task.detail)+'</small></span>'+
        '<span class="personal-dev-practice-row__status">'+statusLabel+'</span>'+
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
      const key=input?.dataset?.personalDevHabit;
      if(!key)return;
      savePractice(key,input.checked);
    });
    renderPractice();
  }

  function renderDiary(entries){
    const videos=entries
      .filter(entry=>entry&&isValidDate(entry.date)&&typeof entry.title==="string"&&getYouTubeVideo(entry))
      .sort((a,b)=>b.date.localeCompare(a.date));

    const samples=videos.filter(entry=>entry.sample===true).length;
    diaryCount.textContent=videos.length+" "+(videos.length===1?"video":"videos")+
      (samples?" · "+samples+" samples":"");

    if(!videos.length){
      diaryList.innerHTML='<div class="personal-dev-empty"><span class="personal-dev-empty__icon">▶</span><strong>Your video diary starts here.</strong><p>Send me a YouTube link with its date, and I’ll add it to this timeline.</p></div>';
      return;
    }

    diaryList.innerHTML=videos.map(entry=>{
      const video=getYouTubeVideo(entry);
      const title=entry.title.trim()||"Daily video diary";
      const sample=entry.sample===true;
      const label=sample?"TEST SAMPLE":"VIDEO DIARY";
      return '<a class="personal-dev-video-card" href="'+escapeHTML(video.url)+'" target="_blank" rel="noopener noreferrer">'+
        '<div class="personal-dev-video-thumb">'+
          '<div class="personal-dev-video-thumb__fallback" aria-hidden="true">▶</div>'+
          '<img src="https://i.ytimg.com/vi/'+video.videoId+'/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" onerror="this.style.display=\'none\'">'+
          '<span class="personal-dev-video-thumb__play" aria-hidden="true">▶</span>'+
          '<span class="personal-dev-video-thumb__badge'+(sample?" is-sample":"")+'">'+label+'</span>'+
        '</div>'+
        '<div class="personal-dev-video-copy">'+
          '<strong>'+escapeHTML(title)+'</strong>'+
          '<span><time datetime="'+entry.date+'">'+escapeHTML(formatDate(entry.date))+'</time><span>·</span><span>'+(sample?"Example video":"Your video diary")+'</span></span>'+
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
