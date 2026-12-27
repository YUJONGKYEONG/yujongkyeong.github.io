// Drawing coordinates refer to the 2172 x 724 triptych, from left to right.
// The art is stationary. New stems, articulated leaves, wings, light and water
// are drawn in front of it. No stretching of faces or of the original panels.
const {sin,cos,PI,min,max,sqrt}=Math, TAU=2*PI;
const clip=(n,lo=0,hi=1)=>max(lo,min(hi,n));
const fade=(p,a,b)=>{const x=clip((p-a)/(b-a));return x*x*(3-2*x);};
const wave=(t,s,w)=>Math.exp(-(((t-s)/w)**2));
const offsets=[1,727,1453];
const jump=(v,b)=>((v%b)+b)%b;
function pen(c,colour,w=1) { c.strokeStyle=colour;c.lineWidth=w;c.lineJoin='round';c.lineCap='round'; }
function curve(c,colour,w,...ps) {
  pen(c,colour,w); c.beginPath(); c.moveTo(ps[0],ps[1]);
  if(ps.length===8) c.bezierCurveTo(...ps.slice(2));
  else if(ps.length===6)c.quadraticCurveTo(...ps.slice(2));else c.lineTo(ps[2],ps[3]); c.stroke();
}
function poly(c,fill,ps,outline,w=1) {
  c.beginPath();c.moveTo(...ps[0]); for(let j=1;j<ps.length;j++)c.lineTo(...ps[j]); c.closePath();
  c.fillStyle=fill; c.fill(); if(outline){pen(c,outline,w);c.stroke();}
}
function dot(c,x,y,r,col){
  if(r<=.04)return;
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function glow(c,x,y,r,colour) {
  if(r<.1)return;
  const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,colour);a.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r);
}
function sparkle(c,x,y,r,alpha=1) {
  if(alpha<.015)return;
  c.save(); c.globalAlpha*=alpha; glow(c,x,y,2*r,'#fff8a9');
  poly(c,'#fffff6',[[x-r,y],[x-r*.12,y-r*.16],[x,y-r*1.4],[x+r*.12,y-r*.16],[x+r,y],[x+r*.12,y+r*.16],[x,y+r*1.4],[x-r*.12,y+r*.16]]);c.restore();
}

// Each leaf blade is built around a bent midrib. Rotate the two halves
// in depth around the midrib; project the veins with the same transformation.
function leaf(c,x,y,length,breadth,angle,fold,bend,phase,paper) {
  const ca=cos(angle),sa=sin(angle),cf=cos(fold),sf=sin(fold);
  function point(u,v) {
    const span=breadth*Math.pow(max(0,sin(PI*u)),.83)*(1+.12*sin(u*TAU));
    const a=span*v, b=bend*sin(PI*u), ridge=span*(1-Math.abs(v))*.19;
    const h=a*cf-ridge*sf+b, z=a*sf+ridge+sin(phase)*length*u*.075;
    const scale=450/(450-z);
    return [x+(length*u*ca-h*sa)*scale,y+(length*u*sa+h*ca)*scale];
  }
  const lo=[],hi=[],mid=[];
  for(let i=0;i<15;i++) {const u=i/14;lo.push(point(u,-1));hi.push(point(u,1));mid.push(point(u,0));}
  const palette=paper?['#8aa516','#a7bc1f','#415618','#e7e88a']:['#699a11','#b8d619','#364d17','#fcf58a'];
  const outline='rgba(255,247,149,.92)';
  poly(c,palette[0],[...lo,...hi.slice().reverse()],paper?palette[2]:outline,paper?1.6:3.2);
  const dark=sf>.28;
  poly(c,palette[1],[...(dark?lo:hi),...mid.slice().reverse()]);
  for(let s of [-1,1]){
    for(let i=1;i<7;i++) {
      const u=.06+i*.105, a=point(u,0),b=point(u+.105,s*.36),d=point(u+.16,s*.91);
      curve(c,paper?'#d5dc67':'#e3ec68',.95,...a,...b,...d);
    }
  }
  pen(c,paper?'#465824':'#f5f38c',paper?1.1:2.1);
  c.beginPath(); for (const p of mid)c.lineTo(...p);c.stroke();
}
function shoot(c,x,y,s,t,weather,paper=false) {
  c.save();c.translate(x,y);c.scale(s,s);
  const gust=paper?0:(.22+min(weather.wind,13)*.056);
  const drift=gust*(sin(t*1.9)+.36*sin(t*3.18+.8)+weather.flow*.4);
  const bend=drift*10;
  const core=paper?'#3d5210':'#324b20';
  function petiole(sx,sy,cx,cy,ex,ey) {
    curve(c,core,6,sx,sy,cx,cy,ex,ey);
    curve(c,paper?'#94a113':'#eff264',3,sx,sy,cx,cy,ex,ey);
  }
  petiole(0,1,0,-23,bend,-64);
  for(let j=0;j<3;j++) {
    const [baseX,baseY,ang,len,r,sway]=[[-15,-39,-2.72,88,19,1],[13,-34,-.29,87,19,-1],[0,-64,-1.50,75,27,.6]][j];
    const az=paper?0:gust*sin(t*(2.3+j*.17)+1.2*j);
    const lx=baseX+bend*(j===2?1:.52),ly=baseY+az*2;
    if(j!==2)petiole(bend*.26,-23,lx*.58,-34,lx,ly);
    leaf(c,lx,ly,len,r,ang+(paper?0:drift*.11+az*.06),.15+az*.49,(j===2?2:6)*sway+az*2,paper?0:t+j,paper);
  }
  c.restore();
}
function firstPlant(c,t,a,phase) {
  c.save();
  // The translucent viewfinder has its own focal plane, bounded by the yellow frame.
  c.beginPath();c.moveTo(288,471);c.lineTo(506,464);c.lineTo(514,601);c.lineTo(294,609);c.closePath();c.clip();
  const g=c.createLinearGradient(319,606,444,457);
  g.addColorStop(0,'#123733');g.addColorStop(.58,'#175554');g.addColorStop(1,'#31828d');
  c.fillStyle=g;c.fillRect(280,460,244,157);
  for(let i=0;i<8;i++)glow(c,300+(i*59)%215,479+(i*59)%125,14+i*4,'rgba(166,235,191,.18)');
  poly(c,'#ffffff0e',[[300,613],[401,454],[418,450],[318,616]]);
  c.restore();
  shoot(c,404,617,.985,t,a);
  // Light travels only across the chosen view, never the hidden roots.
  const f=fade(phase,.7,1.25)*(1-fade(phase,3.05,3.6));
  if(f>0) {
    c.save();c.globalAlpha*=f;const y=480+115*fade(phase,1,3.16);
    const g=c.createLinearGradient(0,y-32,0,y);g.addColorStop(0,'#66eaf900');g.addColorStop(1,'#76ffff57');
    c.fillStyle=g;c.fillRect(294,y-30,213,30);curve(c,'#c2fffb',2.3,294,y,507,y-4);
    for(let [x,y,dx,dy] of [[296,482,1,1],[499,475,-1,1],[301,599,1,-1],[505,592,-1,-1]]) {
      curve(c,'#fffecc',3,x,y,x+dx*12,y);curve(c,'#fffecc',3,x,y,x,y+dy*12);
    }
    c.restore();
  }
  sparkle(c,527,451,15,wave(phase,.85,.31));
  // A warm reflection travels from the thumb to the far edge of the frame.
  const press=fade(phase,.12,.55)*(1-fade(phase,1.16,1.7));
  if(press>.003){
    const u=fade(phase,.17,1.38);
    c.save();c.globalAlpha*=press;
    glow(c,293,451,31,'#fff3b39c');
    curve(c,'#fffbd9',2.3,307,456,306+215*u,450);
    sparkle(c,307+214*u,456-6*u,9);c.restore();
  }
}

// The open hand presents the record. Four articulated fingers share a fixed
// wrist. Project the links from the base joints so the tips follow arcs as
// the fingers uncurl, with a slight delay from the index to the little finger.
function present(c,t,phase){
  c.save();
  const sheet=c.createLinearGradient(1067,519,1166,606);
  sheet.addColorStop(0,'#fdf8f1');sheet.addColorStop(1,'#fbf7f2');
  poly(c,sheet,[[1065,515],[1150,514],[1186,530],[1195,537],[1204,551],
    [1203,599],[1193,604],[1153,606],[1064,552]]);
  const dark='#0b1728';
  poly(c,'#223553',[[1212,541],[1219,575],[1198,600],[1177,600],[1151,586],
    [1157,546],[1184,536],[1205,537]],dark,2.4);
  const fingers=[
    [1178,589,18, .41, [30,25,22],.36],
    [1183,579,21, .37, [39,34,28],.29],
    [1193,566,23, .31, [43,39,36],.17],
    [1205,554,26, .19, [38,36,36],.03]
  ];
  for(let i=0;i<4;i++){
    const [x,y,h,slope,lengths,yaw]=fingers[i],u=phase-(3-i)*.085;
    const show=fade(u,4.65,6.2)*(1-fade(u,9.35,11.25));
    const bend=.68-.59*show+.04*sin(1.6*t+.9*i);
    let X=x,Y=y,Z=0,p=[x,y];
    for(let k=0;k<3;k++){
      const a=slope+(.09+.22*k)*bend-.045*show;
      const l=lengths[k],b=yaw+.06*bend;
      X-=l*cos(a)*cos(b);Y-=l*sin(a);Z-=l*sin(b);
      const z=560/(560-Z),q=[x+(X-x)*z,y+(Y-y)*z];
      const dx=p[0]-q[0],dy=p[1]-q[1],len=sqrt(dx*dx+dy*dy);
      const r=h*.5*(1-.066*k)*z;
      c.save();c.translate(...p);c.rotate(Math.atan2(dy,dx));
      dot(c,0,0,r*.94,dark);
      const colour=c.createLinearGradient(0,-r,0,r);
      colour.addColorStop(0,i===3?'#8693aa':'#61748e');
      colour.addColorStop(.47,i===3?'#435a84':'#354d70');
      colour.addColorStop(.55,'#253955');colour.addColorStop(1,'#1b2d47');
      const e=k===2?r*.85:r*.48;
      c.beginPath();c.moveTo(-3,-r*.86);
      c.quadraticCurveTo(-len*.55,-1.2*r,-len+e,-r*.96);
      c.quadraticCurveTo(-len-1,-r*.88,-len-1,0);
      c.quadraticCurveTo(-len+1,r*.89,-len+e,r*.93);
      c.lineTo(-r*.4,r);c.quadraticCurveTo(2,r*.74,0,0);
      c.lineTo(-3,-r*.86);c.closePath();c.fillStyle=colour;c.fill();pen(c,dark,2.6);c.stroke();
      curve(c,'#0d1f37',1.5,-4,r*.15,-len+4,r*.01);
      if(i===3){
        curve(c,'#fff0bd',2.55,-5,-r*.77,-len*.55,-r*.98,-len+e,-r*.81);
        const pulse=wave(phase,5.2+k*.24,.43)+.6*wave(phase,8.3+k*.24,.53);
        if(pulse>.01){
          c.save();c.globalAlpha*=pulse;
          curve(c,'#69f8fa',2,-6,1,-len+6,0);glow(c,-len+6,0,8,'#40dbe0aa');c.restore();
        }
      }
      c.restore();p=q;
    }
  }
  c.restore();
}
function record(c,t,a,phase) {
  // A stroke-by-stroke reveal inside the top half of the notebook.
  // The dashed space below it is deliberately left empty throughout.
  const alpha=.80*fade(phase,.2,1.1)*(1-fade(phase,6.1,6.6));
  if(alpha>.002) {
    c.save();c.globalAlpha*=alpha;
    const paper=c.createLinearGradient(0,281,0,417);
    paper.addColorStop(0,'#fdf8f1');paper.addColorStop(1,'#fbf7ef');
    c.fillStyle=paper;c.fillRect(989,280,188,134);
    const f=fade(phase,3.2,5.95);
    if(f>0) {
      c.save();
      const y=411-135*f;
      c.beginPath();c.rect(990,y,186,415-y);c.clip();
      shoot(c,1076,409,.88,0,a,true);
      c.restore();
      sparkle(c,1080+64*sin(13*f)*sin(PI*f),y,9,sin(PI*f));
    }
    c.restore();
  }
  const pick=fade(phase,6,6.7)*(1-fade(phase,8.9,9.6));
  if(pick>.01) {
    c.save();c.globalAlpha*=pick*.87;c.setLineDash([9,6]);c.lineDashOffset=-t*16;
    pen(c,'#088bad',2.8);c.strokeRect(968,421,218,48);c.restore();
  }
}
function optics(c,idx,t,phase){
  const [x,y,r,points]=[
    [645,284,18,[[471,348],[500,354],[582,311]]],
    [1356,210,13,[[1220,249],[1249,255],[1309,227]]],
    [1892,298,7,[[1828,322],[1840,326],[1871,311]]]
  ][idx];
  const on=wave(phase,[2.1,4.6,10.7][idx],1.46),spin=(t*.9+sin(t*.68))*1.5;
  c.save();c.globalAlpha*=.65+.35*on;
  glow(c,x,y,r*(1.3+on*1.1),'#28fff5');
  for(let i=0;i<3;i++){
    const u=spin+i*TAU/3;
    pen(c,'#aafff9',r*.11);c.beginPath();c.arc(x,y,r*.76,u,u+1.12);c.stroke();
  }
  dot(c,x,y,r*(.18+.11*cos(spin*3)),'#e0fffd');
  const v=(1+sin(t*1.81-idx*2))*.5,step=v<.3?0:1,u=step===0?v/.3:(v-.3)/.7;
  const q=points[step],end=points[step+1],px=q[0]+(end[0]-q[0])*u,py=q[1]+(end[1]-q[1])*u;
  glow(c,px,py,r*(.93+on*.86),'#4ffeff');dot(c,px,py,r*.15,'#f9ffff');c.restore();
}
function blink(c,x,y,w,rot,n,colour) {
  if(n<.025)return;
  c.save();c.translate(x,y);c.rotate(rot);c.scale(w,w);
  const top=-.145, bottom=-.12+.39*n;
  c.beginPath();c.moveTo(-.57,-.16);c.quadraticCurveTo(0,-.29,.55,top);
  c.lineTo(.53,-.01);c.quadraticCurveTo(0,2*bottom,-.55,-.03);c.closePath();c.fillStyle=colour;c.fill();
  curve(c,'#34262a',.052,-.53,-.02,0,2*bottom,.51,-.01);
  c.restore();
}
function face(c,i,t,a) {
  const b=jump(t+i*1.3,7.6),n=max(wave(b,3.07,.091),wave(b,6.81,.085));
  if(i===0) {
    blink(c,243,279,51,.16,n,'#e6a16c');blink(c,323,293,43,.01,n,'#d48e61');
  } else if(i===1) {
    blink(c,842,285,50,-.16,n,'#dc9a67');blink(c,905,275,32,-.23,n,'#cf8554');
  }
  if(a.temp!==null && a.temp<4 && i===0){
    const v=jump(t,4.35)/4.35;
    for(let j=0;j<3;j++)glow(c,276+v*(55+j*19),374-v*(24+j*10),10+v*28,'rgba(242,254,255,'+(.22*sin(PI*v))+')');
  }
}
function creek(c,t,a,phase){
  // The glass refracts a separate close-up of the plant. Its stem joins the real one.
  c.save();c.beginPath();c.ellipse(1796,440,48.5,39.5,.27,0,TAU);c.clip();
  const g=c.createLinearGradient(1781,397,1804,478);
  g.addColorStop(0,'#365e64');g.addColorStop(.48,'#a7c67b');g.addColorStop(1,'#ddea6a');
  c.fillStyle=g;c.fillRect(1737,386,120,115);
  for(let j=0;j<19;j++)curve(c,'#deed8755',1,1745+j*6,477,1754+j*6,448+sin(j)*18);
  shoot(c,1802,491,.48,t+.17,a);
  const q=jump(.116*t,1);
  poly(c,'#ffffff25',[[1684+q*216,493],[1730+q*216,386],[1751+q*216,386],[1704+q*216,493]]);
  dot(c,1827,422,5,'#ffffe8');dot(c,1817,415,2,'#ffffe8');c.restore();
  sparkle(c,1835,415,13,wave(phase,10.7,.47));
  const reflection=a.night?'#b2e7ff96':'#ffffe2cc';
  for(let j=0;j<21;j++){
    const v=jump(t*(.15+.025*(j%5))+j*.311,1);
    const x=2137-313*v+(j%3)*12,y=629+96*v+sin(j*13)*13;
    curve(c,reflection,.8+1.6*jump(j*.61,1),x,y,x+3+9*sin(v*PI),y-1.5);
    if(j%6===0)sparkle(c,x,y,4,.68*wave(v,.65,.13));
  }
  for(let j=0;j<6;j++) {
    const v=jump(t*.47+j/6,1);
    c.save();c.globalAlpha*=1-v;pen(c,'#eafffd',1.2);c.beginPath();
    c.ellipse(2015+55*sin(j),660+8*j,3+14*v,1+3*v,-.21,0,TAU);c.stroke();c.restore();
  }
}
function butterfly(c,x,y,t,a) {
  // Two pairs of wings on independent hinges. The outer edges catch the light.
  const beat=sin(t*(18+.12*a.temp)),roll=.15+.37*sin(t*1.74);
  c.save();c.translate(x,y);c.rotate(roll);c.scale(.82,.82);
  for(const s of [-1,1]) {
    const hinge=.66+beat*.59+s*.17;
    c.save(); c.transform(s*cos(hinge),-.39*sin(hinge),0,.95-.15*sin(hinge),0,0);
    c.beginPath(); c.moveTo(0,1);c.bezierCurveTo(5,-12,27,-27,29,-19);
    c.bezierCurveTo(34,-7,25,2,16,4);c.bezierCurveTo(28,13,12,22,1,6);c.closePath();
    c.fillStyle='#fbd927';c.fill();pen(c,'#1a3840',2.6);c.stroke();
    curve(c,'#b18b22',1,2,1,12,-8,25,-16);curve(c,'#b18b22',1,2,2,11,5,17,5);
    for(const p of [[26,-14],[25,-9],[22,-5],[16,10]])dot(c,...p,1.4,'#fff7ce');
    c.restore();
  }
  curve(c,'#132b3d',3,0,-5,0,9);
  for(const s of [-1,1])curve(c,'#132b3d',1,0,-5,s*3,-10,s*6,-10);
  c.restore();
}
function bird(c,x,y,s,t,dir){
  // The shoulder drives the wing and the wingtips trail slightly.
  c.save();c.translate(x,y);c.scale(s*dir,s);
  for(const side of [-1,1]){
    const h=sin(t+side*.15), k=sin(t-.66+side*.15);
    const h1=-5+7*h,h2=-5+11*k;
    poly(c,side<0?'#27506a':'#0e3b55',[[1,0],[side*7-1,h1],[side*15-2,h2],[side*7-3,h1+3],[-2,2]]);
  }
  poly(c,'#123653',[[6,-1],[1,-2],[-9,3],[-4,3],[-6,6],[2,1]]);
  c.restore();
}
function wildlife(c,i,t,a) {
  if(i===0)return;
  if(i===2) {
    // A small bank of cloud passes behind the subjects and the insect.
    const u=sin(t*.45)*3;
    const sky=c.createLinearGradient(1801,74,1801,133);
    sky.addColorStop(0,'#88d4f0');sky.addColorStop(1,'#8cd0ef');
    c.save();c.translate(1801,106);
    c.beginPath();c.ellipse(0,0,33,27,-.37,0,TAU);c.clip();
    c.fillStyle=sky;c.fillRect(-40,-32,80,70);c.restore();
    c.save();c.translate(1804+u,107);
    for(let k=0;k<20;k++){
      c.fillStyle=k%3?'#ffffff90':'#f8fdffd0';
      c.beginPath();c.ellipse((k%8-3)*12+3*cos(k),9*sin(k*.5)+u*1.2,4+15*jump(k*.27,1),1.7+sin(.72*k),-.19,0,TAU);c.fill();
    }
    c.restore();
    if(!a.night && !a.wet && a.temp!==null && a.temp>9 && a.wind<8) {
      const x=1798+94*sin(.56*t)+23*sin(1.25*t),y=117+46*sin(t*.95+.21)+8*cos(2.2*t);
      butterfly(c,x,y,t,a);
    }
  }
  if(a.night || a.kind==='fog' || a.mm>2 || a.wind>13)return;
  const dir=a.flow<-.2?-1:1,n=i===2?4:2;
  const duration=i===2?19:14;
  for(let k=0;k<n;k++) {
    const u=jump(t*(1+.045*a.wind)+i*3-k*.94,duration)/duration;
    if(u>.79)continue;
    const travel=u/.79, x=(i===2?1463:926)+(dir<0?1-travel:travel)*(i===2?541:280);
    const y=58+sin(k*1.63)*16+13*cos(5*travel)+2*sin(t*1.6);
    c.save();c.globalAlpha*=fade(travel,0,.09)*(1-fade(travel,.88,1))*.91;
    bird(c,x,y,(i===2?.74:.55)-k*.047,t*(6+k*.47)+k,dir);c.restore();
  }
}
function weatherLayer(c,i,t,a) {
  const x=offsets[i];
  if(a.night) {
    const blue=c.createLinearGradient(x,0,x,724);
    blue.addColorStop(0,'rgba(4,22,64,.79)');blue.addColorStop(.24,'rgba(14,45,88,.38)');
    blue.addColorStop(.61,'rgba(6,28,69,.24)');blue.addColorStop(1,'rgba(2,29,62,.48)');
    c.fillStyle=blue;c.fillRect(x,0,720,725);
    if(!a.wet && a.cloud<76){
      for(let j=0;j<17;j++){
        const k=(j*193)%718;
        if((i===0 && k>95 && k<420)||(i===1 && (k<214||k>498)))continue;
        dot(c,x+k,9+(j*47)%67,1.4+.68*sin(t+j),'#f4fbff');
      }
      if(i===2) {
        dot(c,1987,57,20,'#fffae6');
        glow(c,1987,57,50,'#fffcda58');
      }
    }
    if(i===2 && a.temp>=16 && a.temp<33 && !a.wet && a.wind<5 && a.kind!=='fog') {
      // A warm, still night by the creek. Keep the lights in the grass.
      for(let j=0;j<7;j++){
        const u=t*(.64+.055*j)+j*7.37;
        const cx=1485+j*94+19*sin(u*1.37)+9*sin(u*2.41);
        const cy=577+48*cos(u*.9)+12*sin(u*2.51);
        const light=Math.pow(.5+.5*sin(u*2.8),2.4);
        c.save();c.globalAlpha*=light;
        glow(c,cx,cy,16,'#ffed7eac');dot(c,cx,cy,2.35,'#fffdd1');c.restore();
      }
    }
  } else if(a.sun) {
    const strength=clip(1-a.cloud/116)*(.63+.21*cos(t*.72+i));
    c.save();c.globalAlpha*=strength;
    const l=x+505+18*sin(.43*t);
    const g=c.createLinearGradient(l,0,l-200,399);
    g.addColorStop(0,'#fff4b95c');g.addColorStop(1,'#fff8ca00');
    for(let [w,s] of [[83,35],[128,13],[156,75]])poly(c,g,[[l+w,0],[l+w+s,0],[l+w+s-300,430],[l+w-374,430]]);
    glow(c,x+676,-23,225,'#fffbc9a2');c.restore();
  }
  if(a.kind==='cloud'||a.wet||a.kind==='fog'){
    const g=c.createLinearGradient(0,0,0,478);
    g.addColorStop(0,a.wet?'#16395683':'#45698752');g.addColorStop(1,'#478cb000');
    c.fillStyle=g;c.fillRect(x,0,720,487);
    if(a.kind==='fog')glow(c,x+310+74*sin(t*.26),88,526,'#f0f9ff87');
  }
  const air=a.wind, wind=a.flow*min(air,18);
  if(a.wet) {
    const count=42+min(64,Math.ceil(a.mm*14));
    for(let k=0;k<count;k++) {
      const depth=.33+.67*jump(.618*k,1), snow=a.kind==='snow'||(a.kind==='sleet'&&k%2);
      const speed=(snow?72:571)*(depth+.38);
      const dy=jump(k*177+t*speed,773)-24;
      const dx=x+jump(299*k+(snow?12*sin(t+k):0)+wind*16*t*depth,758)-18;
      // Keep faces, scene focus and the empty box free of foreground streaks.
      if(i===1 && dx>930 && dx<1232 && dy>240 && dy<670)continue;
      if(i===0 && dx>278 && dx<535 && dy>449 && dy<619)continue;
      c.save();c.globalAlpha*=depth*(dy>166 && dy<395?.38:.82);
      if(snow)dot(c,dx,dy,3.7*depth,'#fafefd');
      else curve(c,'#d5f7ff',1.45*depth,dx,dy,dx+wind*depth*.62,dy+24*depth);
      c.restore();
    }
  } else if((a.temp!==null && a.temp<0)||a.temp>24) {
    const frost=a.temp<0;
    for(let k=0;k<14;k++) {
      const u=jump(t*.072*(1+.12*air)+k*.618,1);
      const px=x+jump(251*k+wind*t*4+8*sin(t+k),718);
      const py=719-130*u;
      if(i===1&&px<1236&&px>926)continue;
      c.save();c.globalAlpha*=sin(PI*u)*.77;
      dot(c,px,py,1.8+sin(k),frost?'#e3fdff':'#ffed8f');c.restore();
    }
  }
}
function grass(c,i,t,a) {
  if(i===1)return;
  for(let j=0;j<29;j++){
    const z=jump(j*.3672,1),x=offsets[i]+(j%2?z*139:719-z*145),y=727+sin(j)*6;
    const h=30+z*(i===2?70:58), lean=(25*cos(j*.618)+(3+min(15,a.wind)*1.2)*(sin(t*2+.023*x)+a.flow*.7));
    const w=1.4+z*4;
    c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w+lean*.12,y-h*.8,x+lean,y-h);
    c.quadraticCurveTo(x+w+lean*.24,y-h*.47,x+w,y);c.closePath();
    c.fillStyle=['#185d3b','#4b891d','#95ba1b','#347c2e'][j%4];c.fill();
    curve(c,'#deeb64',.85,x-1,y,x-2+lean*.2,y-h*.6,x+lean,y-h);
  }
}
export function drawPanel(c,i,t,weather) {
  const a=weather,p=jump(t,15);
  const ratioX=c.canvas.width/718,ratioY=c.canvas.height/724;
  c.setTransform(ratioX,0,0,ratioY,-offsets[i]*ratioX,0);
  c.clearRect(offsets[i]-2,-2,724,728);c.save();
  if(i===0)firstPlant(c,t,a,p);else if(i===1){record(c,t,a,p);present(c,t,p);}else creek(c,t,a,p);
  optics(c,i,t,p);face(c,i,t,a);grass(c,i,t,a);
  wildlife(c,i,t,a);
  weatherLayer(c,i,t,a);c.restore();
}
