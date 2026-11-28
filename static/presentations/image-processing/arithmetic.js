(() => {
'use strict';
const scenes=new Set(['arithmetic-two','image-difference','mask-apply','mask-composite','alpha-map']);
function same(a,b){if(a.w!==b.w||a.h!==b.h||a.c!==b.c)throw Error('Images must have identical shapes');}
function roundEven(x){const f=Math.floor(x),d=x-f;return d===.5?(f%2?f+1:f):Math.round(x);}
function blend(a,b,alpha,weighted=false){
 same(a,b);const scalar=typeof alpha==='number';
 if(!scalar&&alpha.length!==a.w*a.h)throw Error('Alpha must have shape (H, W)');
 if(scalar&&(!Number.isFinite(alpha)||alpha<0||alpha>1))throw Error('Alpha outside [0, 1]');
 const out=new Uint8Array(a.a.length),raw=new Float32Array(a.a.length);
 for(let i=0;i<out.length;i++){
  let t=scalar?alpha:alpha[Math.floor(i/a.c)];
  if(!Number.isFinite(t)||t<0||t>1)throw Error('Alpha outside [0, 1]');
  const v=weighted?t*a.a[i]+(1-t)*b.a[i]:Math.fround(Math.fround(t*a.a[i])+Math.fround(Math.fround(1-t)*b.a[i]));
  raw[i]=v;out[i]=Math.max(0,Math.min(255,weighted?roundEven(v):Math.trunc(v)));
 }
 return {w:a.w,h:a.h,c:a.c,a:out,raw};
}
function add(a,b){same(a,b);const raw=Float32Array.from(a.a,(v,i)=>v+b.a[i]);return {...a,raw,a:Uint8Array.from(raw,v=>Math.min(255,v))};}
function absdiff(a,b){same(a,b);return {...a,a:Uint8Array.from(a.a,(v,i)=>Math.abs(v-b.a[i]))};}
function alphaMap(w,h,mode,value=.5,position=.5,width=.3){
 if(w<1||h<1||width<0||value<0||value>1||position<0||position>1)throw Error('Invalid alpha map parameters');
 if(!['uniform','binary','smooth'].includes(mode))throw Error('Unknown alpha mode');
 const a=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=(x+.5)/w;
  a[y*w+x]=mode==='uniform'?value:mode==='binary'||width===0?(t<position?1:0):Math.max(0,Math.min(1,.5+(position-t)/width));
 }
 return a;
}
function applyMask(a,mask){
 if(mask.w!==a.w||mask.h!==a.h||mask.c!==1)throw Error('Mask shape mismatch');
 if(mask.a.some(v=>v!==0&&v!==1))throw Error('Use a boolean or 0/1 mask');
 return {...a,a:Uint8Array.from(a.a,(v,i)=>v*mask.a[Math.floor(i/a.c)])};
}
function combine(a,b,mask){same(a,b);applyMask(a,mask);return {...a,a:Uint8Array.from(a.a,(v,i)=>mask.a[Math.floor(i/a.c)]?v:b.a[i])};}
function init(root){
 const {source}=window.ImageLab,scene=root.dataset.scene,c=root.querySelector('canvas'),g=c.getContext('2d'),controls=root.querySelector('.lab-controls'),out=root.querySelector('output');
 const ink='#172c35',teal='#087e88',orange='#c46039',muted='#526771',paper='#faf9f5';
 c.height=scene==='mask-composite'?610:scene==='alpha-map'?660:scene==='image-difference'?450:scene==='arithmetic-two'?620:650;
 if(scene==='image-difference')c.width=1500;
 let state={},regions=[],draw=()=>{};
 const A=source('blendA'),B=source('blendB');
 const text=(s,x,y,size=23,color=ink,align='center')=>{g.fillStyle=color;g.font=`${size}px "Avenir Next",Arial,sans-serif`;g.textAlign=align;g.fillText(s,x,y);};
 function clear(){g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);regions=[];g.textBaseline='alphabetic';}
 function image(s,x,y,w,h,label='',smooth=true){
  const cv=document.createElement('canvas');cv.width=s.w;cv.height=s.h;
  const ctx=cv.getContext('2d'),pixels=ctx.createImageData(s.w,s.h);
  for(let i=0;i<s.w*s.h;i++){for(let k=0;k<3;k++)pixels.data[i*4+k]=s.a[i*s.c+(s.c===1?0:k)];pixels.data[i*4+3]=255;}
  ctx.putImageData(pixels,0,0);
  const scale=Math.min(w/s.w,h/s.h),ww=s.w*scale,hh=s.h*scale,xx=x+(w-ww)/2,yy=y+(h-hh)/2;
  g.imageSmoothingEnabled=smooth;g.drawImage(cv,xx,yy,ww,hh);
  if(label)text(label,x+w/2,y+h+27,22,muted);
  return {x:xx,y:yy,w:ww,h:hh,scale};
 }
 function range(key,label,min,max,value,step=1){
  state[key]=value;const el=document.createElement('label'),input=document.createElement('input'),valueEl=document.createElement('span');
  input.type='range';Object.assign(input,{min,max,value,step});input.dataset.key=key;input.setAttribute('aria-label',label);valueEl.textContent=value;
  el.append(label+' ',input,valueEl);controls.append(el);
  input.addEventListener('input',()=>{state[key]=+input.value;valueEl.textContent=input.value;draw();});return input;
 }
 function grid(values,x,y,label){
  text(label,x+105,y-18,24,teal);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const v=values[j*3+i];g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x+i*68,y+j*54,65,51);
   text(v,x+i*68+32,y+j*54+34,22,v>140?ink:'white');
  }
  g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(x+68,y+54,65,51);
 }
 const point=e=>{const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
 const vector=a=>'['+[...a].join(', ')+']';
 if(scene==='arithmetic-two'){
  const alphaInput=range('alpha','alpha',0,1,.5,.01);state.mode='sum';const mode=document.createElement('select');mode.dataset.key='mode';mode.setAttribute('aria-label','Операция с двумя изображениями');for(const [v,label] of [['sum','Сумма A + B'],['blend','Смешивание']]){const o=document.createElement('option');o.value=v;o.textContent=label;mode.append(o);}mode.value=state.mode;controls.prepend(mode);mode.onchange=()=>{state.mode=mode.value;draw();};state.x=150;state.y=100;
  const ma=[0,80,160,40,120,200,80,160,240],mb=[240,80,30,20,200,180,160,60,100];
  draw=()=>{
   clear();const t=state.alpha,sum=state.mode==='sum';alphaInput.disabled=sum;const result=sum?add(A,B):blend(A,B,t,true),mc=ma.map((v,i)=>sum?Math.min(255,v+mb[i]):roundEven(t*v+(1-t)*mb[i]));
   grid(ma,20,32,'A');grid(mb,280,32,'B');grid(mc,540,32,'C');
   text(sum?'120 + 200 = 320 → clip → 255':`${t.toFixed(2)} × 120 + ${(1-t).toFixed(2)} × 200 = ${(t*120+(1-t)*200).toFixed(2)}`,380,243,25,teal);
   [A,B,result].forEach((s,i)=>{regions.push(image(s,10+i*253,282,230,230,['A','B','C'][i]));const r=regions[i];g.strokeStyle=orange;g.lineWidth=2;g.strokeRect(r.x+state.x*r.scale-3,r.y+state.y*r.scale-3,7,7);});
   text(sum?'C = clip(A + B, 0, 255)':`C = ${t.toFixed(2)}A + ${(1-t).toFixed(2)}B`,380,580,29,teal);
   const p=(state.y*A.w+state.x)*3;
   out.textContent=`(${state.x}, ${state.y})  A ${vector(A.a.slice(p,p+3))}  B ${vector(B.a.slice(p,p+3))}\nC = ${vector(result.a.slice(p,p+3))}`;
   root.result=result;
  };
  c.addEventListener('pointermove',e=>{const p=point(e),r=regions.find(r=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h);if(r){state.x=Math.min(A.w-1,Math.floor((p.x-r.x)/r.scale));state.y=Math.min(A.h-1,Math.floor((p.y-r.y)/r.scale));draw();}});
 }else if(scene==='image-difference'){
  const a=source('parkingCropA'),b=source('parkingCropB'),d=absdiff(a,b);
  draw=()=>{
   clear();[a,b,d].forEach((s,i)=>image(s,i*500+15,10,470,230,['A — пустая область парковки','B — появился автомобиль','D = |A − B|'][i],false));
   ['parkingA','parkingB'].forEach((name,i)=>{const r=image(source(name),470+i*290,290,240,140);g.strokeStyle=orange;g.lineWidth=2;g.strokeRect(r.x+119*r.scale,r.y+108*r.scale,51*r.scale,37*r.scale);});
   text('Кадры одной камеры',310,368,23,muted);
   root.result=d;
  };
 }else if(scene==='mask-apply'){
  const a=source('compositeA'),m=source('compositeMask'),mView={...m,a:Uint8Array.from(m.a,v=>v*255)},removed=applyMask(a,m),red={...a,a:Uint8Array.from(a.a)};
  for(let i=0;i<m.a.length;i++)if(m.a[i])red.a.set([255,0,0],i*3);
  draw=()=>{
   clear();[a,mView,removed].forEach((s,i)=>image(s,i*253+10,15,225,190,['A','M','C'][i]));
   text('×',250,115,31,teal);text('=',505,115,31,teal);
   ['H × W × 3','H × W','H × W × 3'].forEach((t,i)=>text(t,i*253+123,267,23,teal));
   [a,mView,red].forEach((s,i)=>image(s,i*253+10,350,225,190,['img','mask','result'][i]));
   text('result[mask == 1] = [255, 0, 0]',380,625,25,teal);root.result=removed;root.recolored=red;
  };
 }else if(scene==='mask-composite'){
  const a=source('compositeA'),b=source('compositeB'),m=source('compositeMask'),mView={...m,a:Uint8Array.from(m.a,v=>v*255)},result=combine(a,b,m),removed=applyMask(a,m);
  const gray=source('compositeGray'),local=combine(a,gray,m);
  draw=()=>{
   clear();[a,mView,removed,result].forEach((s,i)=>image(s,(i%2)*390,Math.floor(i/2)*310,370,245,['Исходная фотография','Маска','Объект на чёрном фоне','Объект на новом фоне'][i]));
   root.result=result;root.removed=removed;
  };
 }else if(scene==='alpha-map'){
  const modeNames={'uniform':'Равномерное смешивание','binary':'Бинарная маска','smooth':'Плавная маска'};
  state.mode='smooth';const mode=document.createElement('select');mode.dataset.key='mode';mode.setAttribute('aria-label','Режим смешивания');
  for(const [key,label] of Object.entries(modeNames)){const o=document.createElement('option');o.value=key;o.textContent=label;mode.append(o);}mode.value=state.mode;controls.append(mode);mode.addEventListener('change',()=>{state.mode=mode.value;draw();});
  const alpha=range('alpha','alpha',0,1,.5,.01),position=range('position','Положение границы',0,1,.5,.01),width=range('width','Ширина перехода',0,1,.3,.01);
  draw=()=>{
   clear();alpha.disabled=state.mode!=='uniform';position.disabled=state.mode==='uniform';width.disabled=state.mode!=='smooth';
   image(A,150,0,200,160,'A');image(B,410,0,200,160,'B');
   Object.entries(modeNames).forEach(([key,label],i)=>{
    const m=alphaMap(A.w,A.h,key,state.alpha,state.position,state.width),result=blend(A,B,m),view={w:A.w,h:1,c:1,a:Uint8Array.from(m.slice(0,A.w),v=>Math.round(v*255))};
    text(label,i*253+126,236,18,muted);
    const mapRaster={w:A.w,h:50,c:1,a:Uint8Array.from({length:A.w*50},(_,j)=>view.a[j%A.w])};
    image(mapRaster,i*253+10,255,230,48,'',false);image(result,i*253+10,335,230,230);
    if(key===state.mode){g.strokeStyle=teal;g.lineWidth=3;g.strokeRect(i*253+5,249,240,322);root.result=result;root.alpha=m;}
   });
   text(state.mode==='uniform'?`α = ${state.alpha.toFixed(2)}`:state.width===0||state.mode==='binary'?'α ∈ {0, 1}':'0 ≤ α ≤ 1',380,624,28,teal);
   out.textContent=modeNames[state.mode];
  };
 }
 root.draw=draw;root.state=state;draw();root.dataset.ready='true';
}
window.ImageArithmetic={scenes,blend,add,absdiff,alphaMap,applyMask,combine,init};
})();
