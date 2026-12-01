import {escapeHTML,formatDate} from "./data.js?v=20261201-gym-restday-cards-4";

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

export function initPersonalDevelopment(){
  const diaryList=document.getElementById("personalDevDiaryList");
  const diaryCount=document.getElementById("personalDevDiaryCount");
  if(!diaryList||!diaryCount)return;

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

  fetch("./data/personal-development.json?v=20261201-pers-dev-gallery-2",{cache:"no-store"})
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
