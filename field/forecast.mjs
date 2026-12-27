// City centres, not device locations. Seoul is always the first choice.
// Data from MET Norway, Locationforecast 2.0, CC BY 4.0.
export const places = [
  ['수도권', [
    ['서울',37.5665,126.978],['인천',37.4563,126.7052],['수원',37.2636,127.0286],
    ['고양',37.6584,126.832],['성남',37.4201,127.1262],['부천',37.5034,126.766],
    ['용인',37.2411,127.1776],['안양',37.3943,126.9568],['안산',37.3219,126.8309],
    ['의정부',37.7381,127.0337],['남양주',37.636,127.2165],['평택',36.9921,127.1127],
    ['파주',37.76,126.78],['화성',37.1995,126.8314],['김포',37.6153,126.7156],
    ['광명',37.4786,126.8647],['시흥',37.38,126.803],['이천',37.272,127.435],
  ]],
  ['강원', [
    ['춘천',37.8813,127.73],['원주',37.3422,127.9202],['강릉',37.7519,128.8761],
    ['속초',38.207,128.592],['동해',37.525,129.114],['태백',37.164,128.986],
    ['평창',37.37,128.39],['양양',38.076,128.62],
  ]],
  ['충청', [
    ['대전',36.3504,127.3845],['세종',36.48,127.289],['청주',36.6424,127.489],
    ['충주',36.991,127.926],['제천',37.132,128.191],['천안',36.815,127.114],
    ['아산',36.79,127.002],['공주',36.446,127.119],['서산',36.785,126.45],
    ['보령',36.333,126.613],['홍성',36.602,126.665],
  ]],
  ['호남', [
    ['광주',35.1595,126.8526],['전주',35.8242,127.148],['군산',35.967,126.737],
    ['익산',35.948,126.957],['정읍',35.57,126.856],['남원',35.417,127.39],
    ['목포',34.812,126.392],['여수',34.76,127.662],['순천',34.95,127.487],
    ['광양',34.94,127.695],['나주',35.016,126.71],['해남',34.573,126.599],
  ]],
  ['영남', [
    ['부산',35.1796,129.0756],['대구',35.8714,128.6014],['울산',35.539,129.311],
    ['창원',35.228,128.681],['김해',35.2285,128.889],['진주',35.18,128.108],
    ['거제',34.88,128.62],['통영',34.855,128.433],['양산',35.335,129.038],
    ['포항',36.019,129.343],['경주',35.856,129.225],['안동',36.568,128.73],
    ['구미',36.119,128.345],['경산',35.825,128.741],['영주',36.806,128.625],
    ['상주',36.411,128.159],['울릉',37.484,130.905],
  ]],
  ['제주', [['제주',33.4996,126.5312],['서귀포',33.254,126.56]]]
];
export const regions = new Map(places.flatMap(([,list]) => list.map(row => [row[0],row])));
export const read = key => { try { return localStorage.getItem('hohae.2.' + key); } catch { return null; } };
export const save = (key,value) => { try { localStorage.setItem('hohae.2.' + key, value); } catch { /* storage can be disabled */ } };
export const region = () => { const name=read('city'); return regions.has(name) ? name : '서울'; };
const hour=3600000, pending=new Map(), memo=new Map();
const valid = x => x && Number.isFinite(x.at) && Number.isFinite(x.temp) && Number.isFinite(x.wind)
  && Math.abs(x.temp)<95 && x.wind>=0 && x.wind<160 && Number.isFinite(x.from)
  && typeof x.symbol==='string' && /^[a-z_]{1,48}$/.test(x.symbol)
  && /clearsky|fair|cloudy|fog|rain|sleet|snow/.test(x.symbol);
const between=(v,a,b)=>Math.min(b,Math.max(a,v));
export function parseSchedule(payload, now) {
  const rows=payload?.properties?.timeseries;
  if (!Array.isArray(rows)) return [];
  return rows.map(({time,data}) => {
    const d=data?.instant?.details, next=data?.next_1_hours;
    return { at:Date.parse(time), temp:d?.air_temperature, wind:d?.wind_speed,
      from:d?.wind_from_direction, cloud:between(Number(d?.cloud_area_fraction)||0,0,100),
      symbol:next?.summary?.symbol_code, mm:between(Number(next?.details?.precipitation_amount)||0,0,50) };
  }).filter(x=>valid(x) && x.at>now-hour && x.at<now+6*hour).sort((a,b)=>a.at-b.at);
}
export function current(schedule, now) {
  return Array.isArray(schedule) ? schedule.find(x=>valid(x) && x.at<=now && x.at>now-hour) || null : null;
}
// Some symbols (including steady precipitation and overcast) have no day/night suffix.
// Solar elevation at the chosen city centre, using NOAA's fractional-year equations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function afterSunset(city, now=Date.now()) {
  if(!regions.has(city)||!Number.isFinite(now))return false;
  const [,lat,lon]=regions.get(city),{PI,sin,cos}=Math,rad=PI/180;
  const year=new Date(now).getUTCFullYear(),start=Date.UTC(year,0,1);
  const g=2*PI*(now-start-43200000)/(Date.UTC(year+1,0,1)-start);
  const correction=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
  const decl=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
  const angle=(now%86400000/240000+correction/4+lon-180)*rad;
  const altitudeSine=sin(lat*rad)*sin(decl)+cos(lat*rad)*cos(decl)*cos(angle);
  return altitudeSine<sin(-.833*rad);
}
export function atmosphere(row,city,now=Date.now()) {
  if (!valid(row)) return {kind:'neutral',sun:false,night:false,flow:0,wind:0,temp:null,cloud:0,wet:false,mm:0};
  const {symbol,wind,temp,cloud,mm,from}=row;
  const kind=/sleet/.test(symbol)?'sleet':/snow/.test(symbol)?'snow':/rain/.test(symbol)?'rain':
    /fog/.test(symbol)?'fog':/cloudy/.test(symbol)?'cloud':'clear';
  return {kind,wet:['rain','sleet','snow'].includes(kind),sun:kind==='clear'||/partlycloudy/.test(symbol),
    night:/_night$/.test(symbol)||(!/_day$/.test(symbol)&&afterSunset(city,now)),
    cloud:between(cloud||0,0,100),temp,wind,mm:mm||0,
    // Project the meteorological direction (coming from) onto the picture plane.
    flow:-Math.sin(from*Math.PI/180)};
}
export function describe(place,row) {
  if (!valid(row)) return place+' · 예보 연결 대기 · 기본 그림';
  const a=atmosphere(row), names={rain:'비',snow:'눈',sleet:'진눈깨비',fog:'안개',clear:'맑음',cloud:'구름'};
  const time=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'numeric',hourCycle:'h23'}).format(row.at);
  return place+' · '+time+' 예보 · '+names[a.kind]+' · '+row.temp+'°C · '+row.wind+' m/s';
}
async function download(name) {
  const [,lat,lon]=regions.get(name);
  const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),8500);
  try {
    const response=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+lat+'&lon='+lon,
      {credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
    if (!response.ok) throw Error('Unavailable');
    const rows=parseSchedule(await response.json(),Date.now());
    if (!rows.length) throw Error('No recent forecast');
    // The browser also honours Expires / Last-Modified. Reuse a whole forecast locally.
    const data={rows,received:Date.now()};
    memo.set(name,data);save('forecast.'+name,JSON.stringify(data));
    return data;
  } finally {clearTimeout(timer);}
}
export async function forecast(name) {
  if (!regions.has(name)) return null;
  let data=memo.get(name);
  if (!data) { try {data=JSON.parse(read('forecast.'+name));} catch { /* ignore malformed cache */ } }
  const now=Date.now(), age=now-data?.received;
  const cached=age>=0 && age<6*hour ? current(data.rows,now) : null;
  if (cached && age<hour) return cached;
  if (!pending.has(name)) pending.set(name,download(name).finally(()=>pending.delete(name)));
  try {const fresh=await pending.get(name);return current(fresh.rows,Date.now());} catch {return cached;}
}
