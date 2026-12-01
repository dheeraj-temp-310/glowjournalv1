import {escapeHTML,formatDate,todayISO} from "./data.js?v=20261201-gym-restday-cards-4";

const PRACTICE_STORE="glowJournalPersonalDevelopmentV1";
const PRACTICE_TASKS=[
  {key:"tongueTwisters",title:"Practice tongue twisters",detail:"Clear speech · articulation"},
  {key:"pencilExercise",title:"Pencil exercise",detail:"Speech practice · control"}
];
const YOUTUBE_HOSTS=new Set(["youtube.com","www.youtube.com","m.youtube.com","youtu.be","www.youtube-nocookie.com"]);

function readPracticeData(){
  try{
    const saved=JSON.parse(localStorage.getItem(PRACTICE_STORE)||"{}");
    return saved&&typeof saved==="object"&&!Array.isArray(saved)?saved:{};
  }catch{
    return {};
  }
}

function isValidDate(value){
  return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(new Date(value+"T12:00:00").getTime());
}

function safeYouTubeUrl(value){
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||!YOUTUBE_HOSTS.has(url.hostname.toLowerCase()))return null;
    return url.href;
  }catch{
    return null;
  }
}

export function initPersonalDevelopment(){
  const dateInput=document.getElementById("personalDevDate");
  const taskList=document.getElementById("personalDevTaskList");
  const countLabel=document.getElementById("personalDevTaskCount");
  const progressFill=document.getElementById("personalDevTaskFill");
  const progressText=document.getElementById("personalDevTaskProgressText");
  const saveNote=document.getElementById("personalDevSaveNote");
  const diaryList=document.getElementById("personalDevDiaryList");
  const diaryCount=document.getElementById("personalDevDiaryCount");
  if(!dateInput||!taskList||!diaryList)return;

  let practiceData=readPracticeData();
  const today=todayISO();
  dateInput.max=today;
  dateInput.value=today;

  function dayState(date){
    const value=practiceData[date];
    return value&&typeof value==="object"?value:{};
  }

  function renderTasks(){
    const date=dateInput.value;
    const state=dayState(date);
    const completed=PRACTICE_TASKS.filter(task=>state[task.key]===true).length;
    const percent=Math.round(completed/PRACTICE_TASKS.length*100);

    taskList.innerHTML=PRACTICE_TASKS.map(task=>{
      const checked=state[task.key]===true;
      return '<label class="personal-dev-task'+(checked?' is-complete':'')+'">'+
        '<input type="checkbox" data-practice-task="'+task.key+'" '+(checked?'checked':'')+'>'+
        '<span class="personal-dev-task__check" aria-hidden="true"><span>✓</span></span>'+
        '<span class="personal-dev-task__copy"><strong>'+escapeHTML(task.title)+'</strong><small>'+escapeHTML(task.detail)+'</small></span>'+
        '<span class="personal-dev-task__state">'+(checked?"Done":"To do")+'</span>'+
      '</label>';
    }).join("");

    countLabel.textContent=completed+" / "+PRACTICE_TASKS.length+" done";
    progressFill.style.width=percent+"%";
    progressText.textContent=percent===100?"Both practices completed. Nice consistency.":completed+" of "+PRACTICE_TASKS.length+" daily practices completed";
    saveNote.textContent=date===today?"Today's checks are saved on this device.":"Viewing saved checks for "+formatDate(date)+".";
  }

  taskList.addEventListener("change",event=>{
    const input=event.target;
    const key=input?.dataset?.practiceTask;
    if(!PRACTICE_TASKS.some(task=>task.key===key))return;
    const date=dateInput.value;
    practiceData[date]={...dayState(date),[key]:input.checked};
    try{
      localStorage.setItem(PRACTICE_STORE,JSON.stringify(practiceData));
      renderTasks();
    }catch{
      saveNote.textContent="Could not save on this device. Check browser storage settings.";
      input.checked=!input.checked;
    }
  });

  dateInput.addEventListener("change",()=>{
    if(!isValidDate(dateInput.value)||dateInput.value>today){
      dateInput.value=today;
    }
    renderTasks();
  });

  function renderDiary(entries){
    const validEntries=entries
      .filter(entry=>entry&&isValidDate(entry.date)&&typeof entry.url==="string"&&safeYouTubeUrl(entry.url))
      .sort((a,b)=>b.date.localeCompare(a.date));
    diaryCount.textContent=validEntries.length+" "+(validEntries.length===1?"video":"videos");
    if(!validEntries.length){
      diaryList.innerHTML='<div class="personal-dev-empty"><span class="personal-dev-empty__icon">▶</span><strong>Your video diary starts here.</strong><p>Send me a YouTube link with its date, and I’ll add it to this public timeline.</p></div>';
      return;
    }
    diaryList.innerHTML=validEntries.map(entry=>{
      const title=typeof entry.title==="string"&&entry.title.trim()?entry.title.trim():"Daily video diary";
      const url=safeYouTubeUrl(entry.url);
      return '<a class="personal-dev-diary-card" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">'+
        '<span class="personal-dev-diary-card__play" aria-hidden="true">▶</span>'+
        '<span class="personal-dev-diary-card__copy"><strong>'+escapeHTML(title)+'</strong><small>'+escapeHTML(formatDate(entry.date))+' · YouTube diary</small></span>'+
        '<span class="personal-dev-diary-card__open" aria-hidden="true">↗</span>'+
      '</a>';
    }).join("");
  }

  renderTasks();
  fetch("./data/personal-development.json?v=20261201-pers-dev-1",{cache:"no-store"})
    .then(response=>{
      if(!response.ok)throw new Error("Could not load the public diary list.");
      return response.json();
    })
    .then(data=>renderDiary(Array.isArray(data.entries)?data.entries:[]))
    .catch(()=>{
      diaryCount.textContent="Unavailable";
      diaryList.innerHTML='<div class="personal-dev-empty"><strong>Diary list could not be loaded.</strong><p>Refresh the page to try again.</p></div>';
    });
}
