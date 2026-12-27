import {places, region, save, read, forecast, atmosphere} from './forecast.mjs';
import {drawPanel} from './garden.mjs';

const make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el;};
const label=(el,s)=>el.setAttribute('aria-label',s);
const artwork=new URL('./together.webp',import.meta.url).href;
const paths={
  start:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  stop:'<path d="M8 5v14m8-14v14" stroke-width="3.6"/>',
  place:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  close:'<path d="M5 5l14 14M5 19L19 5"/>',
  prev:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',
  zoom:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>'
};
const svg=(inside,w=24,h=24)=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+inside+'</svg>';
function button(icon,title,action) {
  const b=make('button','fs-tool fs-'+icon);
  b.type='button';label(b,title);b.innerHTML=svg(paths[icon]);b.addEventListener('click',action);return b;
}
const labels=[
  '유종경이 관찰할 새싹을 고르고 로봇과 함께 바라본다.',
  '로봇이 본 잎 세 장을 그리고 가려진 부분은 빈칸으로 남긴다.',
  '두 친구가 나란히 무릎을 굽혀 작은 식물을 함께 살펴본다.'
];
export function mount(root, source=forecast) {
  if (!root || root.dataset.ready || !root.getClientRects().length) return;
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  const conn=navigator.connection;
  let paused=mq.matches || !!conn?.saveData || read('pause')==='1', visible=false;
  let frame=0, timer=0, ticket=0, t=0, last=0, city=region(),a=atmosphere(null);
  let nextCheck=0,zoomIndex=-1;
  const asset=root.querySelector('img')?.getAttribute('src') || artwork;
  const group=make('div','fs-strip'),items=[];
  const box=make('dialog','fs-viewer'),stage=make('div','fs-stage'),dock=make('div','fs-dock');
  let big=null;
  function pane(i,inViewer=false) {
    const item=make(inViewer?'div':'button','fs-cell fs-panel-'+i);
    const img=make('img','fs-print'),art=make('canvas','fs-live');
    img.alt='';img.src=asset;img.draggable=false;img.decoding='async';
    img.setAttribute('fetchpriority','high');art.setAttribute('aria-hidden','true');
    item.append(img,art);label(item,labels[i]+(inViewer?'':' 크게 보기'));
    if(!inViewer) {
      item.type='button';item.setAttribute('aria-haspopup','dialog');
      item.addEventListener('click',()=>open(i));
      const corner=make('span','fs-corner');corner.innerHTML=svg(paths.zoom);item.append(corner);
    } else item.setAttribute('role','img');
    const ctx=art.getContext('2d');
    return {item,art,ctx,i};
  }
  for(let i=0;i<3;i++){
    const p=pane(i);items.push(p);group.append(p.item);
  }
  // The profile and native region picker are separate controls in the home header.
  const profile=document.querySelector('.site-header .site-nav > a.nav-profile');
  const place=make('label','fs-place');
  place.innerHTML=svg(paths.place);
  const select=make('select','fs-choices');
  for(const [area,locs] of places) {
    const opt=make('optgroup');opt.label=area;
    locs.forEach(([name])=>opt.append(new Option(name,name)));select.append(opt);
  }
  select.value=city;place.append(select);
  if(profile)profile.after(place);
  // Keep the forecast attribution available away from the wordless artwork.
  const footer=document.querySelector('.site-footer .footer-note');
  if(footer && !footer.querySelector('.fs-credit')){
    const credit=make('a','fs-credit');
    credit.href=new URL('weather.html',import.meta.url).href;
    credit.textContent='MET Norway · CC BY 4.0';
    label(credit,'만평 날씨 자료와 이용 안내 · MET Norway · CC BY 4.0');
    footer.append(credit);
  }
  const viewerToggle=button('stop','만평 멈추기',flip);
  function flip(){paused=!paused;save('pause',paused?'1':'0');sync();}
  const close=button('close','확대 닫기',()=>box.close());
  const back=button('prev','이전 장면',()=>open((zoomIndex+2)%3));
  const next=button('next','다음 장면',()=>open((zoomIndex+1)%3));
  dock.append(back,viewerToggle,next,close);box.append(stage,dock);
  box.addEventListener('close',()=>{
    zoomIndex=-1;big=null;stage.replaceChildren();resize();sync();
  });
  box.addEventListener('click',e=>{if(e.target===box)box.close();});
  box.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'){e.preventDefault();back.click();}
    if(e.key==='ArrowRight'){e.preventDefault();next.click();}
  });
  let drag;
  stage.addEventListener('touchstart',e=>{drag=e.touches.length===1?e.touches[0]:null;},{passive:true});
  stage.addEventListener('touchend',e=>{
    const end=e.changedTouches[0];if(!end||!drag)return;
    const dx=end.clientX-drag.clientX,dy=end.clientY-drag.clientY;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.6)(dx<0?next:back).click();
    drag=null;
  },{passive:true});
  function open(i){
    if(!box.showModal){window.open(asset,'_blank','noopener,noreferrer');return;}
    zoomIndex=i;big=pane(i,true);stage.replaceChildren(big.item);
    label(box,labels[i]);if(!box.open)box.showModal();resize();sync();
  }
  const caption=root.querySelector('figcaption');
  root.replaceChildren(group);if(caption)root.append(caption);document.body.append(box);
  root.dataset.ready='true';
  function redraw(){
    for(const p of big?[big]:items)if(p.ctx&&p.art.width)drawPanel(p.ctx,p.i,t,a);
  }
  function resize(){
    for(const p of big?[big]:items){
      const w=p.item.getBoundingClientRect().width;
      const px=Math.round(Math.min(920,Math.max(1,w)*Math.min(2,devicePixelRatio||1)));
      if(px!==p.art.width){p.art.width=px;p.art.height=Math.round(px*724/718);}
    }
    redraw();
  }
  function tick(now) {
    if(!last || now-last>=1000/26) {
      if(last)t+=Math.min(.09,(now-last)*.001);
      redraw();last=now;
    }
    frame=requestAnimationFrame(tick);
  }
  function active(){return (visible||box.open)&&!document.hidden;}
  function sync(){
    label(viewerToggle,paused?'만평 재생':'만평 멈추기');
    viewerToggle.innerHTML=svg(paths[paused?'start':'stop']);
    cancelAnimationFrame(frame);last=0;
    root.dataset.motion=paused?'paused':active()?'playing':'idle';
    if(active()&&!paused)frame=requestAnimationFrame(tick);
    clearTimeout(timer);
    if(active()&&Date.now()>=nextCheck)refresh();
    else schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(active()&&!paused)timer=setTimeout(refresh,Math.max(1000,nextCheck-Date.now()));
  }
  function apply(row) {
    a=atmosphere(row,city);
    label(select,'만평 지역 선택 · '+city);
    select.title=city+' · 지역 선택';
    root.dataset.weather=a.kind;root.dataset.light=a.night?'night':'day';
    box.dataset.light=root.dataset.light;box.dataset.weather=a.kind;
    redraw();
  }
  async function refresh(){
    const mine=++ticket;
    nextCheck=Date.now()+900000;
    let row=null;
    try {row=await source(city);} catch {/* Static overview when the forecast is unavailable. */}
    if(mine!==ticket)return;
    if(row && row.at+3600000<Date.now())row=null;
    apply(row);
    nextCheck=row ? row.at+3600000+Math.random()*34000 : Date.now()+900000+Math.random()*60000;
    schedule();
  }
  select.addEventListener('change',()=>{
    city=select.value;save('city',city);apply(null);refresh();
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);clearTimeout(timer);});
  window.addEventListener('pageshow',sync);
  if(mq.addEventListener)mq.addEventListener('change',()=>{paused=mq.matches||read('pause')==='1';sync();redraw();});
  if('ResizeObserver' in window){
    const ro=new ResizeObserver(resize);ro.observe(group);ro.observe(stage);
  }else window.addEventListener('resize',resize);
  resize();apply(null);
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    io.observe(root);
  }else visible=true;
  sync();
}
