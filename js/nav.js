export function initNavigation(){
  const sidebar=document.getElementById("sidebar");
  const menuButton=document.getElementById("menuBtn");
  const nav=document.querySelector(".nav");
  const backdrop=document.createElement("button");
  backdrop.type="button";
  backdrop.className="sidebar-backdrop";
  backdrop.setAttribute("aria-label","Close navigation");
  backdrop.tabIndex=-1;
  sidebar.insertAdjacentElement("afterend",backdrop);

  const indicator=document.createElement("span");
  indicator.className="nav-indicator";
  indicator.setAttribute("aria-hidden","true");
  nav.prepend(indicator);

  const links=Array.from(nav.querySelectorAll(".nav-link"));
  const sections=Array.from(document.querySelectorAll(".page-section"));
  const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");

  function updateIndicator(){
    const active=nav.querySelector(".nav-link.active");
    if(!active)return;
    indicator.style.height=active.offsetHeight+"px";
    indicator.style.transform="translate3d(0,"+active.offsetTop+"px,0)";
  }

  function closeSidebar(restoreFocus=false){
    const wasOpen=sidebar.classList.contains("open");
    sidebar.classList.remove("open");
    backdrop.classList.remove("is-visible");
    menuButton.setAttribute("aria-expanded","false");
    if(window.innerWidth<=760)sidebar.inert=true;
    if(restoreFocus&&wasOpen&&window.innerWidth<=760)menuButton.focus();
  }

  function openSidebar(){
    sidebar.inert=false;
    sidebar.classList.add("open");
    backdrop.classList.add("is-visible");
    menuButton.setAttribute("aria-expanded","true");
    requestAnimationFrame(()=>nav.querySelector(".nav-link.active")?.focus());
  }

  function updateSection(id,{writeHash=false,transition=true}={}){
    const section=sections.find(item=>item.id===id)||sections[0];
    const nextId=section.id;
    const apply=()=>{
      sections.forEach(item=>item.classList.toggle("hidden",item!==section));
      links.forEach(link=>{
        const active=link.dataset.section===nextId;
        link.classList.toggle("active",active);
        if(active)link.setAttribute("aria-current","page");
        else link.removeAttribute("aria-current");
      });
      section.classList.remove("is-entering");
      void section.offsetWidth;
      section.classList.add("is-entering");
      if(writeHash)history.replaceState(null,"","#"+nextId);
      closeSidebar(true);
      updateIndicator();
      window.scrollTo({top:0,behavior:reduceMotion.matches?"auto":"smooth"});
    };
    if(transition&&!reduceMotion.matches&&typeof document.startViewTransition==="function"){
      document.startViewTransition(apply);
    }else{
      apply();
    }
  }

  links.forEach(link=>link.addEventListener("click",event=>{
    event.preventDefault();
    updateSection(link.dataset.section,{writeHash:true});
  }));

  document.querySelectorAll(".module-card").forEach(card=>card.addEventListener("click",event=>{
    event.preventDefault();
    const id=card.getAttribute("href").slice(1);
    const target=links.find(link=>link.dataset.section===id);
    if(target)target.click();
  }));

  menuButton.addEventListener("click",()=>{
    if(sidebar.classList.contains("open"))closeSidebar(true);
    else openSidebar();
  });
  backdrop.addEventListener("click",()=>closeSidebar(true));
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&sidebar.classList.contains("open"))closeSidebar(true);
  });
  window.addEventListener("hashchange",()=>{
    const id=window.location.hash.slice(1);
    if(id)updateSection(id,{transition:false});
  });
  window.addEventListener("resize",()=>{
    updateIndicator();
    if(window.innerWidth>760){
      sidebar.inert=false;
      closeSidebar(false);
    }else if(!sidebar.classList.contains("open")){
      sidebar.inert=true;
    }
  },{passive:true});
  if("ResizeObserver" in window){
    const observer=new ResizeObserver(updateIndicator);
    observer.observe(nav);
    links.forEach(link=>observer.observe(link));
  }
  if(document.fonts?.ready)document.fonts.ready.then(updateIndicator);
  const initial=window.location.hash.slice(1)||"overview";
  if(window.innerWidth<=760)sidebar.inert=true;
  updateSection(initial,{transition:false});
  requestAnimationFrame(updateIndicator);
}
