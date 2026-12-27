import {places, region, save, read, forecast, atmosphere, describe} from './forecast.mjs';
import {drawPanel} from './garden.mjs';

const make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el;};
const label=(el,s)=>el.setAttribute('aria-label',s);
const artwork=new URL('./together.webp',import.meta.url).href;
const paths={
  start:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  stop:'<path d="M8 5v14m8-14v14" stroke-width="3.6"/>',
  replay:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  place:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  close:'<path d="M5 5l14 14M5 19L19 5"/>',
  prev:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',
  zoom:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
  source:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>'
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
function instruments(a) {
  if(a.temp==null)return svg('<path d="M6 17a5 5 0 0 1-.5-9.5A7.5 7.5 0 0 1 19 9a4 4 0 0 1-1 8H6zM3 3l18 18"/>');
  const fill=Math.max(0,Math.min(1,(a.temp+20)/60));
  const tempColour=a.temp<4?'#1480ba':a.temp<24?'#068158':'#e2ad00';
  const push=Math.min(1,Math.sqrt(a.wind/12));
  const colour=a.wet?'#63c5ee':'#f9dc59';
  let sky=a.night?'<path d="M19 17A9 9 0 0 1 9 5a9 9 0 1 0 10 12Z" fill="#ffde68"/>':
    '<circle cx="12" cy="12" r="5" fill="#ffdd52"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>';
  if(a.wet||a.kind==='cloud'||a.kind==='fog'){
    sky='<path d="M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11.5 1A3.5 3.5 0 0 1 18 15Z" fill="#c8ecf7"/>';
    sky+=a.kind==='snow'?'<path d="M7 19v1m5 0v1m5-2v1"/>':a.wet?'<path d="M7 18l-1 2m6-2-1 3m6-3-1 2"/>':a.kind==='fog'?'<path d="M5 19h13M8 22h8"/>':'';
  }
  return svg('<g transform="translate(1 4)">'+sky+'</g>'+
    '<path d="M36 5a3 3 0 0 1 6 0v13.7a5.9 5.9 0 1 1-6 0Z"/>'+
    '<circle cx="39" cy="23.5" r="3.8" fill="'+tempColour+'" stroke="none"/>'+
    '<path d="M39 24V'+(19-fill*14).toFixed(1)+'" stroke="'+tempColour+'" stroke-width="2.9"/>'+
    '<path d="M45 5h3m-3 5h2m-2 5h3M58 5v23m-3 0h6"/>'+
    '<g transform="translate(60 7) rotate('+(58-65*push).toFixed(1)+')">'+
    '<path d="M0 0L20 2v6L0 10Z" fill="'+colour+'"/><path d="M6 1v8M13 2v6" stroke-width="2.4"/></g>',88,32);
}
export function mount(root, source=forecast) {
  if (!root || root.dataset.ready || !root.getClientRects().length) return;
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  const conn=navigator.connection;
  let paused=mq.matches || !!conn?.saveData || read('pause')==='1', visible=false;
  let frame=0, timer=0, ticket=0, t=0, last=0, city=region(),a=atmosphere(null);
  let nextCheck=0,zoomIndex=-1;
  const asset=root.querySelector('img')?.getAttribute('src') || artwork;
  const group=make('div','fs-strip'),tray=make('div','fs-desk'),items=[];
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
  const weather=make('span','fs-dials');weather.setAttribute('role','img');weather.setAttribute('aria-live','polite');
  const place=make('label','fs-tool fs-place');place.innerHTML=svg(paths.place);
  const select=make('select','fs-choices');
  for(const [area,locs] of places) {
    const opt=make('optgroup');opt.label=area;
    locs.forEach(([name])=>opt.append(new Option(name,name)));select.append(opt);
  }
  select.value=city;place.append(select);
  const info=make('a','fs-tool fs-source');info.href=new URL('weather.html',import.meta.url).href;
  info.rel='noopener noreferrer';info.target='_blank';info.innerHTML=svg(paths.source);
  label(info,'날씨 그림 안내 및 자료 출처 · MET Norway · CC BY 4.0 · 새 창');
  const toggle=button('stop','만평 멈추기',flip),replay=button('replay','처음부터 다시 보기',()=>{
    t=0;paused=false;save('pause','0');sync();redraw();
  });
  const smallToggle=button('stop','만평 멈추기',flip);
  function flip(){paused=!paused;save('pause',paused?'1':'0');sync();}
  const sep=make('span','fs-line');sep.setAttribute('aria-hidden','true');
  tray.append(place,weather,info,sep,replay,toggle);
  const close=button('close','확대 닫기',()=>box.close());
  const back=button('prev','이전 장면',()=>open((zoomIndex+2)%3));
  const next=button('next','다음 장면',()=>open((zoomIndex+1)%3));
  dock.append(back,smallToggle,next,close);box.append(stage,dock);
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
  root.replaceChildren(group,tray);if(caption)root.append(caption);document.body.append(box);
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
    for(const b of [toggle,smallToggle]){
      label(b,paused?'만평 재생':'만평 멈추기');b.innerHTML=svg(paths[paused?'start':'stop']);
    }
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
    const desc=describe(city,row);
    label(weather,desc);label(select,'날씨 지역 선택 · '+city);
    // No visible captions on the comic. A pointer resting on the instruments
    // can inspect the exact hourly values already announced by a screen reader.
    weather.title=desc;
    weather.innerHTML=instruments(a);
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
