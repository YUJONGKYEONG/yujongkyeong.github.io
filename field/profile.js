// Behaviours shared by the Tistory article (also /m/) and the standalone profile.
(() => {
  'use strict';
  const base = new URL('.',document.currentScript.src);
  const init = () => {
    const root = document.getElementById('yjk-profile-20261125');
    if (!root || root.dataset.bookReady) return;
    root.dataset.bookReady='true';
    const one=(s,e=root)=>e.querySelector(s), all=(s,e=root)=>[...e.querySelectorAll(s)];
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const byId=id=>document.getElementById(id);
    // Keep a date range on one line when it fits. On small screens, allow
    // the second complete date to move down without splitting a month and day.
    const datePrefix=/^(\s*)(\d{4}년(?: \d{1,2}월(?: \d{1,2}일)?)?)(?:~(\d{4}년(?: \d{1,2}월(?: \d{1,2}일)?)?))?(?=\s|$)/;
    const yearPrefix=/^(\s*)(\d{4}(?:~\d{4})?[.~])(?=\s|$)/;
    all('.big-box li,.content>ul:not(.external-links,.yb-family)>li').forEach(item=>{
      const first=item.firstChild;
      if(first?.nodeType!==Node.TEXT_NODE)return;
      const text=first.data, match=datePrefix.exec(text)||yearPrefix.exec(text);
      if(!match)return;
      const [whole,leading,start,end]=match, period=document.createElement('span');
      period.className='yb-dates';
      for(const part of (end?[start+'~',end]:[start])){
        const date=document.createElement('span');
        date.textContent=part;period.append(date);
      }
      first.replaceWith(leading,period,text.slice(whole.length));
    });
    // Some Tistory layouts discard IDs on spans and table rows during save.
    const targetNames=['학력','약력','증빙 자료','외부 링크'];
    const nav=all('.yb-nav a');
    nav.forEach(a=>{
      const pos=targetNames.indexOf(a.textContent.trim());
      if(pos<0 || !a.hash || byId(a.hash.slice(1)))return;
      const el=[one('.yb-study'),one('.big-box'),one('.evidence-library'),one('.external-links')][pos];
      if(el)el.id=a.hash.slice(1);
    });
    // The width of 14 Hangul glyphs varies across Korean system fonts. Keep
    // the default reading size wherever it fits. Use the full row when a
    // larger user font would otherwise require shrinking the name too far.
    const parts=['인하대학교','사범대학','부속중학교'];
    const fullName=parts.join('');
    function breakSchoolName(el,suffix=''){
      el.replaceChildren(parts[0],document.createElement('wbr'),parts[1],document.createElement('wbr'),parts[2]+suffix);
    }
    all('.categories a').forEach(link=>{
      if(link.children.length || link.textContent!==fullName+' 동문')return;
      const words=document.createElement('span');
      breakSchoolName(words,' 동문');
      link.replaceChildren(words);
    });
    const school=one('.yb-study .school-name-nowrap');
    if(school && school.parentElement.matches('.yb-degree')){
      const cell=school.parentElement, row=cell.closest('li');
      const name=school.textContent;
      const breakAtWords=!school.children.length && name===fullName;
      const fluid=window.CSS?.supports('container-type:inline-size') && CSS.supports('selector(:has(*))');
      let allocated=-1;
      const measureSchool=()=>{
        if(!root.clientWidth || !school.getClientRects().length)return;
        allocated=root.clientWidth;
        if(breakAtWords && school.children.length)school.textContent=name;
        row.classList.remove('yb-whole-line','yb-break-allowed');
        school.style.removeProperty('font-size');
        if(allocated<257){
          if(breakAtWords)breakSchoolName(school);
          return;
        }
        const baseSize=parseFloat(getComputedStyle(cell).fontSize);
        // A very large text setting can already have reflowed the name. Measure
        // the glyphs on all lines, not the width of the box containing them.
        const text=document.createRange();
        text.selectNodeContents(school);
        const advance=[...text.getClientRects()].reduce((sum,rect)=>sum+rect.width,0);
        const ink=advance*baseSize/parseFloat(getComputedStyle(school).fontSize);
        if(!(ink>0))return;
        // CSS can respond to a resize in the same frame, before the observer
        // runs. Only the measured typeface width needs to cross that boundary.
        if(fluid)school.style.setProperty('--yb-glyphs',String(Math.ceil(1000*ink/baseSize)/1000));
        if(cell.clientWidth-2<ink*.85)row.classList.add('yb-whole-line');
        const ratio=Math.min(1,Math.floor(1000*(cell.clientWidth-2)/ink)/1000);
        if(!fluid&&ratio>=.8)school.style.fontSize=ratio+'em';
        if(ratio<.8) {
          row.classList.add('yb-break-allowed');
          if(breakAtWords)breakSchoolName(school);
        }
      };
      measureSchool();
      if(document.fonts)document.fonts.ready.then(measureSchool);
      const reflow=()=>{if(root.clientWidth!==allocated)measureSchool();};
      if('ResizeObserver' in window)new ResizeObserver(reflow).observe(root);
      window.addEventListener('resize',reflow,{passive:true});
    }
    let shown, fixed=false, later=0;
    function move(){
      if(!shown)return;
      const {b,p}=shown, w=document.documentElement.clientWidth, h=window.visualViewport?.height||innerHeight;
      const r=b.getBoundingClientRect(), pw=p.offsetWidth, ph=p.offsetHeight;
      const atRight=r.left+r.width/2-pw/2, x=Math.max(12,Math.min(w-pw-12,atRight));
      let y=r.bottom+10;
      if(y+ph>h-12)y=r.top-ph-10;
      const top=Math.max(12,Math.min(h-12-ph,y));
      p.style.left=Math.round(x)+'px';p.style.top=Math.round(top)+'px';
    }
    function hide(back=false){
      clearTimeout(later);if(!shown)return;
      const {p,b}=shown;shown=null;fixed=false;
      if(p.hidePopover && p.matches(':popover-open'))p.hidePopover();
      p.classList.remove('yb-shown');b.setAttribute('aria-expanded','false');
      if(back)b.focus({preventScroll:true});
    }
    function show(o,pin){
      clearTimeout(later);
      if(shown===o){fixed=fixed||pin;return;}
      hide();shown=o;fixed=pin;
      const {b,p}=o;
      b.setAttribute('aria-expanded','true');
      if(p.showPopover){try{p.showPopover();}catch{p.removeAttribute('popover');}}
      p.classList.add('yb-shown');move();
    }
    all('.tooltip').forEach((wrap,i)=>{
      const b=one('.tooltip-trigger',wrap),p=one('.tooltiptext',wrap);
      if(!p||!b)return;
      const id=b.getAttribute('aria-controls')||'yb-note-'+(i+1);
      p.id=id;b.setAttribute('aria-controls',id);b.setAttribute('aria-expanded','false');
      p.setAttribute('role','region');p.setAttribute('aria-label',b.textContent+' 각주');
      if(p.showPopover)p.setAttribute('popover','manual');
      const close=document.createElement('button');close.type='button';close.className='yb-close';
      close.setAttribute('aria-label','각주 닫기');close.textContent='×';p.append(close);
      const o={wrap,b,p};
      b.addEventListener('click',e=>{
        e.preventDefault();
        if(shown===o&&fixed){hide(true);return;}
        show(o,true);
      });
      close.addEventListener('click',()=>hide(true));
      function enter(e){if(e.pointerType==='mouse'&&(!fixed||shown===o))show(o,false);}
      function leave(){if(!fixed)later=setTimeout(()=>{if(shown===o&&!p.matches(':hover')&&!p.contains(document.activeElement))hide();},280);}
      for(const node of [b,p]){
        node.addEventListener('pointerenter',enter);
        node.addEventListener('pointerleave',leave);
      }
      wrap.addEventListener('focusout',e=>{if(shown===o&&e.relatedTarget&&!wrap.contains(e.relatedTarget))hide();});
    });
    document.addEventListener('pointerdown',e=>{if(shown&&!shown.wrap.contains(e.target))hide();});
    document.addEventListener('keydown',e=>{if(shown&&e.key==='Escape'){e.preventDefault();hide(true);}});
    window.addEventListener('resize',move,{passive:true});
    window.addEventListener('scroll',()=>{if(!shown)return;const r=shown.b.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)hide();else move();},{passive:true});
    // The horizontal strip has its own scrolling context. Never move the entire
    // article when a reader only meant to change the currently visible document.
    const tracks=all('.evidence-group').map(group=>{
      const track=one('.evidence-track',group),links=all('.slide-nav a',group);
      if(!track||!links.length)return;
      const docs=all('.evidence-card,.award-card',track);
      let raf;
      function active(idx){
        links.forEach((a,i)=>{
          if(i===idx)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
        });
      }
      function current(){
        const r=track.getBoundingClientRect(),mid=r.x+r.width/2;
        let min=1e8,index=0;
        docs.forEach((doc,i)=>{const box=doc.getBoundingClientRect();const delta=Math.abs(box.x+box.width/2-mid);if(delta<min){index=i;min=delta;}});
        return index;
      }
      function sync(){
        cancelAnimationFrame(raf);
        raf=requestAnimationFrame(()=>{const scroll=track.scrollWidth-track.clientWidth>2;active(scroll?current():-1);track.tabIndex=scroll?0:-1;});
      }
      function to(i,animate=true){
        if(!docs[i]||track.scrollWidth-track.clientWidth<=2)return;
        const t=track.getBoundingClientRect(),d=docs[i].getBoundingClientRect();
        track.scrollTo({left:track.scrollLeft+(d.x+d.width/2)-(t.x+t.width/2),behavior:animate&&!motion.matches?'smooth':'instant'});
        active(i);
      }
      links.forEach((link,i)=>link.addEventListener('click',e=>{
        if(e.button!==0||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey)return;
        if(track.scrollWidth-track.clientWidth>2){e.preventDefault();to(i);}
      }));
      track.addEventListener('keydown',e=>{
        if(e.target!==track||e.altKey||e.ctrlKey||e.metaKey)return;
        const index=current(),requested={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:docs.length-1}[e.key];
        if(requested!==undefined){e.preventDefault();to(Math.min(docs.length-1,Math.max(0,requested)));}
      });
      track.addEventListener('scroll',sync,{passive:true});
      if('ResizeObserver' in window)new ResizeObserver(sync).observe(track);
      else window.addEventListener('resize',sync);
      sync();return {docs,to};
    }).filter(Boolean);
    function direct(){
      const target=byId(location.hash.slice(1));
      if(!target||!root.contains(target))return;
      hide();
      for (const t of tracks){const i=t.docs.indexOf(target);if(i>=0)t.to(i,false);}
    }
    window.addEventListener('hashchange',direct);direct();
    const art=one('.yb-intro .field-story');
    if(art) import(new URL('scene.mjs',base).href).then(m=>m.mount(art)).catch(()=>{/* static art remains */});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
