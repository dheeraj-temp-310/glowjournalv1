export function initPresentationFX(){
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer=window.matchMedia("(hover:hover) and (pointer:fine)").matches;

  function attachCardGlow(card){
    if(card.dataset.cardGlowBound)return;
    card.dataset.cardGlowBound="1";
    let frame=0;
    let latestEvent=null;

    function updatePosition(event){
      latestEvent=event;
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(!latestEvent)return;
        const rect=card.getBoundingClientRect();
        card.style.setProperty("--mx",(latestEvent.clientX-rect.left)+"px");
        card.style.setProperty("--my",(latestEvent.clientY-rect.top)+"px");
      });
    }

    function enter(event){
      card.classList.add("has-cursor-glow");
      card.addEventListener("pointermove",updatePosition,{passive:true});
      updatePosition(event);
    }

    function leave(){
      card.removeEventListener("pointermove",updatePosition);
      card.classList.remove("has-cursor-glow");
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      latestEvent=null;
      card.style.removeProperty("--mx");
      card.style.removeProperty("--my");
    }

    card.addEventListener("pointerenter",enter);
    card.addEventListener("pointerleave",leave);
  }

  function attachCards(scope=document){
    scope.querySelectorAll?.(".stat-card,.module-card").forEach(attachCardGlow);
    if(scope.matches?.(".stat-card,.module-card"))attachCardGlow(scope);
  }

  if(finePointer){
    attachCards();
    const cardObserver=new MutationObserver(records=>{
      records.forEach(record=>record.addedNodes.forEach(node=>{
        if(node.nodeType===1)attachCards(node);
      }));
    });
    cardObserver.observe(document.body,{childList:true,subtree:true});
  }

  if(!reduced&&"IntersectionObserver" in window){
    const revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          entry.target.classList.add("fx-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },{threshold:.08,rootMargin:"0px 0px -36px 0px"});

    function observeReveals(scope=document){
      const selector=".stat-card,.panel,.module-card,.weekly-card,.supplement-card";
      const nodes=[];
      if(scope.matches?.(selector))nodes.push(scope);
      scope.querySelectorAll?.(selector).forEach(node=>nodes.push(node));
      nodes.forEach(node=>{
        if(node.dataset.fxReveal)return;
        node.dataset.fxReveal="1";
        const siblings=Array.from(node.parentElement?.children||[]).filter(item=>item.matches(selector));
        node.style.setProperty("--reveal-delay",Math.min(Math.max(0,siblings.indexOf(node)),5)*48+"ms");
        node.classList.add("fx-reveal");
        revealObserver.observe(node);
      });
    }
    observeReveals();
    const contentObserver=new MutationObserver(records=>{
      records.forEach(record=>record.addedNodes.forEach(node=>{
        if(node.nodeType===1)observeReveals(node);
      }));
    });
    contentObserver.observe(document.body,{childList:true,subtree:true});
  }

  if(!reduced&&"MutationObserver" in window){
    const animateValue=element=>{
      if(element.dataset.fxCounted)return;
      const node=element.firstChild;
      if(!node||node.nodeType!==Node.TEXT_NODE)return;
      const finalText=node.textContent.trim();
      const target=Number(finalText.replace(/,/g,""));
      if(!finalText||!Number.isFinite(target))return;
      element.dataset.fxCounted="1";
      const decimals=(finalText.split(".")[1]||"").length;
      const start=performance.now();
      const duration=600;
      function tick(now){
        const progress=Math.min(1,(now-start)/duration);
        const eased=1-Math.pow(1-progress,4);
        node.textContent=(target*eased).toFixed(decimals);
        if(progress<1)requestAnimationFrame(tick);
        else node.textContent=finalText;
      }
      requestAnimationFrame(tick);
    };
    document.querySelectorAll(".stat-value").forEach(element=>{
      animateValue(element);
      const observer=new MutationObserver(()=>animateValue(element));
      observer.observe(element,{childList:true,subtree:true,characterData:true});
    });
  }

  const tooltip=document.createElement("div");
  tooltip.className="chart-glass-tooltip";
  tooltip.setAttribute("role","tooltip");
  tooltip.setAttribute("aria-hidden","true");
  document.body.appendChild(tooltip);

  document.querySelectorAll(".chart-area").forEach(area=>{
    let activeDot=null;
    let moveHandler=null;
    area.addEventListener("pointerover",event=>{
      const dot=event.target.closest?.(".chart-point");
      if(!dot||!area.contains(dot)||dot===activeDot)return;
      activeDot?.classList.remove("is-hovered");
      activeDot=dot;
      activeDot.classList.add("is-hovered");
      const title=dot.querySelector("title");
      tooltip.textContent=title?.textContent||"";
      tooltip.classList.add("is-visible");
      tooltip.setAttribute("aria-hidden","false");
    });
    area.addEventListener("pointerout",event=>{
      const dot=event.target.closest?.(".chart-point");
      const next=event.relatedTarget?.closest?.(".chart-point");
      if(dot&&dot===activeDot&&!next){
        activeDot.classList.remove("is-hovered");
        activeDot=null;
        tooltip.classList.remove("is-visible");
        tooltip.setAttribute("aria-hidden","true");
      }
    });
    area.addEventListener("pointerenter",()=>{
      moveHandler=event=>{
        if(!activeDot)return;
        tooltip.style.left=(event.clientX+14)+"px";
        tooltip.style.top=(event.clientY+14)+"px";
      };
      area.addEventListener("pointermove",moveHandler,{passive:true});
    });
    area.addEventListener("pointerleave",()=>{
      if(moveHandler)area.removeEventListener("pointermove",moveHandler);
      moveHandler=null;
      activeDot?.classList.remove("is-hovered");
      activeDot=null;
      tooltip.classList.remove("is-visible");
      tooltip.setAttribute("aria-hidden","true");
    });
  });
}
