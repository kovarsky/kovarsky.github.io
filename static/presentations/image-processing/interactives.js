(() => {
'use strict';
const D=window.DATA, ink='#172c35',teal='#087e88',orange='#c46039',muted='#526771',paper='#faf9f5';
const cache={};
function source(name){if(cache[name])return cache[name];const d=D[name],s=atob(d.data),a=Uint8Array.from(s,x=>x.charCodeAt(0));return cache[name]={w:d.w,h:d.h,c:d.c,a};}
function raster(a,w,h,c=1){return {a,w,h,c};}
function gray(s){if(s.c===1)return s;return raster(Float32Array.from({length:s.w*s.h},(_,i)=>.299*s.a[i*3]+.587*s.a[i*3+1]+.114*s.a[i*3+2]),s.w,s.h);}
function map(s,f){return {...s,a:Float32Array.from(s.a,(v,i)=>f(v,i))};}
function toCanvas(s){const c=document.createElement('canvas');c.width=s.w;c.height=s.h;const x=c.getContext('2d'),d=x.createImageData(s.w,s.h);for(let i=0;i<s.w*s.h;i++){for(let k=0;k<3;k++)d.data[i*4+k]=s.a[i*s.c+(s.c===1?0:k)];d.data[i*4+3]=255;}x.putImageData(d,0,0);return c;}
function gaussian(s,sigma){if(sigma<=0)return {...s,a:Float32Array.from(s.a)};let rad=Math.ceil(3*sigma),ker=Float32Array.from({length:rad*2+1},(_,i)=>Math.exp(-((i-rad)**2)/(2*sigma*sigma))),sum=ker.reduce((a,b)=>a+b);ker=ker.map(x=>x/sum);let tmp=new Float32Array(s.a.length),out=new Float32Array(s.a.length);const {w,h,c,a}=s;for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<c;k++){let v=0;for(let j=-rad;j<=rad;j++)v+=a[(y*w+Math.max(0,Math.min(w-1,x+j)))*c+k]*ker[j+rad];tmp[(y*w+x)*c+k]=v;}for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<c;k++){let v=0;for(let j=-rad;j<=rad;j++)v+=tmp[(Math.max(0,Math.min(h-1,y+j))*w+x)*c+k]*ker[j+rad];out[(y*w+x)*c+k]=v;}return {...s,a:out};}
function morph(s,r,dilate){const out=new Uint8Array(s.a.length);for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){let v=dilate?0:255;outer:for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){let xx=x+dx,yy=y+dy;if(xx<0||xx>=s.w||yy<0||yy>=s.h)continue;const q=s.a[yy*s.w+xx];v=dilate?Math.max(v,q):Math.min(v,q);if(v===(dilate?255:0))break outer;}out[y*s.w+x]=v;}return {...s,a:out};}
function components(s){let labels=new Int32Array(s.w*s.h),items=[],queue=new Int32Array(labels.length),n=0;for(let i=0;i<labels.length;i++){if(!s.a[i]||labels[i])continue;n++;let head=0,tail=1;queue[0]=i;labels[i]=n;let area=0,x0=s.w,y0=s.h,x1=0,y1=0,sx=0,sy=0;while(head<tail){let p=queue[head++],x=p%s.w,y=Math.floor(p/s.w);area++;sx+=x;sy+=y;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let xx=x+dx,yy=y+dy,j=yy*s.w+xx;if(xx<0||xx>=s.w||yy<0||yy>=s.h||!s.a[j]||labels[j])continue;labels[j]=n;queue[tail++]=j;}}items.push({id:n,area,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,cx:sx/area,cy:sy/area});}return {labels,items,n};}
function hsv(r,g,b){r/=255;g/=255;b/=255;let max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,h=0;if(d){if(max===r)h=((g-b)/d+6)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;}return [h*30,max?255*d/max:0,max*255];}
function rgb(h,s,v){h=h/30;s/=255;v/=255;let c=v*s,x=c*(1-Math.abs(h%2-1)),m=v-c;let a=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return a.map(q=>Math.round((q+m)*255));}
function colorMask(s,lo=[90,80,40],hi=[130,255,255]){let a=Uint8Array.from({length:s.w*s.h},(_,i)=>{let p=hsv(...s.a.slice(i*3,i*3+3));return p.every((v,k)=>v>=lo[k]&&v<=hi[k])?255:0;});return raster(a,s.w,s.h);}
function cut(s,b){let x=Math.max(0,Math.floor(b.x)),y=Math.max(0,Math.floor(b.y)),w=Math.min(s.w-x,Math.ceil(b.w)),h=Math.min(s.h-y,Math.ceil(b.h));let a=new Float32Array(w*h*s.c);for(let j=0;j<h;j++)a.set(s.a.slice(((y+j)*s.w+x)*s.c,((y+j)*s.w+x+w)*s.c),j*w*s.c);return raster(a,w,h,s.c);}
function bbox(s){let xs=[],ys=[];s.a.forEach((v,i)=>{if(v){xs.push(i%s.w);ys.push(Math.floor(i/s.w));}});if(!xs.length)return null;let x=Math.min(...xs),y=Math.min(...ys);return {x,y,w:Math.max(...xs)-x+1,h:Math.max(...ys)-y+1};}
function solve(A,b){A=A.map((r,i)=>[...r,b[i]]);let n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];if(Math.abs(A[i][i])<1e-10)return null;let v=A[i][i];for(let k=i;k<=n;k++)A[i][k]/=v;for(let j=0;j<n;j++)if(i!==j){let v=A[j][i];for(let k=i;k<=n;k++)A[j][k]-=v*A[i][k];}}return A.map(r=>r[n]);}
function homography(src,dst){let A=[],b=[];for(let i=0;i<4;i++){let [x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v);}const h=solve(A,b);return h?[...h,1]:null;}
function project(H,x,y){let z=H[6]*x+H[7]*y+H[8];return [(H[0]*x+H[1]*y+H[2])/z,(H[3]*x+H[4]*y+H[5])/z];}
function warp(s,H,w,h,nearest=false){let a=new Uint8Array(w*h*s.c).fill(247);if(!H)return raster(a,w,h,s.c);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let [u,v]=project(H,x,y);if(u<0||v<0||u>s.w-1||v>s.h-1)continue;let ix=Math.floor(u),iy=Math.floor(v),dx=u-ix,dy=v-iy;for(let k=0;k<s.c;k++){let get=(xx,yy)=>s.a[(Math.min(s.h-1,yy)*s.w+Math.min(s.w-1,xx))*s.c+k];a[(y*w+x)*s.c+k]=nearest?get(Math.round(u),Math.round(v)):get(ix,iy)*(1-dx)*(1-dy)+get(ix+1,iy)*dx*(1-dy)+get(ix,iy+1)*(1-dx)*dy+get(ix+1,iy+1)*dx*dy;}}return raster(a,w,h,s.c);}
window.ImageLab={gaussian,morph,components,hsv,rgb,homography,project,warp,source};

function init(root){
 const scene=root.dataset.scene,c=root.querySelector('canvas'),g=c.getContext('2d'),controls=root.querySelector('.lab-controls'),out=root.querySelector('output');
 c.height=['statistics','eda','museum','plankton','toolkit','convolution','interpolation'].includes(scene)?720:['ground','vesuvius','retina'].includes(scene)?390:590;
 if(scene==='prokudin')c.height=640;
 if(scene==='museum')c.height=540;
 if(scene==='neighbors')c.height=210;
 if(scene==='augmentation')c.height=365;
 if(scene==='gaussian')c.height=700;
 if(scene==='convolution')c.height=510;
 let state={},regions=[],draw=()=>{};
 function clear(){g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);regions=[];g.textBaseline='alphabetic';}
 function text(s,x,y,size=23,color=ink,align='left'){g.fillStyle=color;g.font=`${size}px "Avenir Next",Arial,sans-serif`;g.textAlign=align;g.fillText(s,x,y);g.textAlign='left';}
 function line(x,y,u,v,color=teal,width=2){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();}
 function img(s,x,y,w,h,label='',smooth=true){const q=Math.min(w/s.w,h/s.h),ww=s.w*q,hh=s.h*q,xx=x+(w-ww)/2,yy=y+(h-hh)/2;g.imageSmoothingEnabled=smooth;g.drawImage(toCanvas(s),xx,yy,ww,hh);if(label)text(label,x+w/2,y+h+28,22,muted,'center');return {x:xx,y:yy,w:ww,h:hh,scale:q};}
 function range(key,label,min,max,value,step=1){state[key]=value;let l=document.createElement('label');l.append(label+' ');let r=document.createElement('input');r.type='range';r.min=min;r.max=max;r.step=step;r.value=value;r.setAttribute('aria-label',label);r.dataset.key=key;let v=document.createElement('span');v.textContent=value;l.append(r,v);controls.append(l);r.addEventListener('input',()=>{state[key]=+r.value;v.textContent=r.value;draw();});return r;}
 function button(label,fn){let b=document.createElement('button');b.textContent=label;b.addEventListener('click',()=>{fn();draw();});controls.append(b);return b;}
 function check(key,label,value=false){state[key]=value;let l=document.createElement('label'),r=document.createElement('input');r.type='checkbox';r.checked=value;r.dataset.key=key;l.append(r,label);controls.append(l);r.addEventListener('change',()=>{state[key]=r.checked;draw();});}
 function select(key,options,value){state[key]=value;const s=document.createElement('select');s.setAttribute('aria-label',options.join(', '));s.dataset.key=key;options.forEach(x=>{let o=document.createElement('option');o.textContent=x;o.value=x;s.append(o);});s.value=value;controls.append(s);s.addEventListener('change',()=>{state[key]=s.value;draw();});}
 function histogram(s,x,y,w,h,color=teal){let bins=new Uint32Array(64);gray(s).a.forEach(v=>bins[Math.max(0,Math.min(63,Math.floor(v/4))) ]++);let max=Math.max(...bins);g.fillStyle=color;bins.forEach((v,i)=>g.fillRect(x+i*w/64,y+h-h*v/max,w/64-1,h*v/max));line(x,y+h,x+w,y+h,muted,1);text('0',x,y+h+23,17,muted);text('255',x+w,y+h+23,17,muted,'right');return bins;}
 function grid(a,w,h,x,y,size=40,focus=null,format=v=>Math.round(v)){for(let j=0;j<h;j++)for(let i=0;i<w;i++){let v=a[j*w+i],active=focus&&i>=focus.x&&i<focus.x+focus.w&&j>=focus.y&&j<focus.y+focus.h;g.fillStyle=active?'#c8e3dc':'#edf0eb';g.fillRect(x+i*size,y+j*size,size-2,size-2);text(v===null?'':format(v),x+(i+.5)*size,y+(j+.66)*size,Math.min(22,size*(scene==='convolution'?.5:.4)),active?teal:ink,'center');}}
 function chartPoints(points,x,y,w,h,xmax,ymax,labels=['','']){line(x,y+h,x+w,y+h,muted);line(x,y,x,y+h,muted);text(labels[0],x+w,y+h+28,20,muted,'right');text(labels[1],x,y-15,20,muted);points.forEach(p=>{g.fillStyle=p.color||teal;g.beginPath();g.arc(x+p.x/xmax*w,y+h-p.y/ymax*h,p.r||6,0,Math.PI*2);g.fill();});}
 function bars(values,labels,x,y,w,h){const max=Math.max(...values)*1.05,bw=w/values.length;values.forEach((v,i)=>{g.fillStyle=i%2?orange:teal;g.fillRect(x+i*bw+15,y+h-v/max*h,bw-30,v/max*h);text(String(v).replace('.',','),x+(i+.5)*bw,y+h-v/max*h-12,23,ink,'center');text(labels[i],x+(i+.5)*bw,y+h+28,18,muted,'center');});}
 function point(e){let r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};}
 function setCanvasPointer(fn){c.style.cursor='crosshair';c.addEventListener('pointerdown',e=>{fn(point(e));draw();});}
 const cat=source('cat'),objects=source('objects'),binary=source('binary');
 if(scene==='pixels'){
  state.x=120;state.y=100;
  draw=()=>{clear();let b=img(cat,0,10,400,400);regions=[b];let x=state.x,y=state.y;g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(b.x+(x-3)*b.scale,b.y+(y-3)*b.scale,7*b.scale,7*b.scale);let fragment=cut(cat,{x:x-3,y:y-3,w:7,h:7});img(fragment,430,15,315,315,'',false);for(let j=0;j<7;j++)for(let i=0;i<7;i++){let v=fragment.a[(j*7+i)*3];g.strokeStyle='#ffffff80';g.lineWidth=1;g.strokeRect(430+i*45,15+j*45,45,45);text(v,452+i*45,44+j*45,18,v>140?ink:'white','center');}text('img[:, :, 0]',590,366,24,teal,'center');let p=cat.a.slice((y*cat.w+x)*3,(y*cat.w+x)*3+3);g.fillStyle=`rgb(${[...p].join(',')})`;g.fillRect(430,405,80,80);text(`img[${y}, ${x}]`,535,435,27);text(`[${[...p].join(', ')}]`,535,475,27);out.textContent=`x = ${x}     y = ${y}     RGB = [${[...p].join(', ')}]`;};
  c.addEventListener('pointermove',e=>{let p=point(e),b=regions[0];if(p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h){state.x=Math.max(3,Math.min(cat.w-4,Math.floor((p.x-b.x)/b.scale)));state.y=Math.max(3,Math.min(cat.h-4,Math.floor((p.y-b.y)/b.scale)));draw();}});
 }else if(scene==='prokudin'){
  const r=source('prokudinr'),gg=source('prokuding'),b=source('prokudinb');
  range('rx','R: x',-15,15,0);range('ry','R: y',-15,15,0);range('gx','G: x',-15,15,0);range('gy','G: y',-15,15,0);
  button('Совмещение',()=>{for(let [key,val] of Object.entries({rx:D.prokudinOffsets.r.x,ry:D.prokudinOffsets.r.y,gx:D.prokudinOffsets.g.x,gy:D.prokudinOffsets.g.y})){state[key]=val;let e=controls.querySelector(`[data-key=${key}]`);e.value=val;e.nextSibling.textContent=val;}});
  draw=()=>{clear();[r,gg,b].forEach((s,i)=>img(s,i*250,0,240,180,['red','green','blue'][i]));let a=new Uint8Array(r.w*r.h*3);for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){[r,gg,b].forEach((s,k)=>{let dx=k===0?state.rx:k===1?state.gx:0,dy=k===0?state.ry:k===1?state.gy:0,xx=x-dx,yy=y-dy;a[(y*r.w+x)*3+k]=xx>=0&&xx<r.w&&yy>=0&&yy<r.h?s.a[yy*r.w+xx]:0;});}img(raster(a,r.w,r.h,3),155,235,450,345,'rgb');};
 }else if(scene==='brightness'){
  range('v','img +',0,180,100);
  draw=()=>{clear();img(cat,260,0,240,190,'img');let bad=map(cat,v=>(v+state.v)%256),good=map(cat,v=>Math.min(255,v+state.v));img(bad,0,260,365,300,'uint8');img(good,390,260,365,300,'np.clip');out.textContent=`200 + ${state.v} = ${200+state.v} → ${(200+state.v)%256}     np.clip → ${Math.min(255,200+state.v)}`;};
 }else if(scene==='statistics'){
  draw=()=>{clear();for(let i=0;i<6;i++){let x=i%3*253,y=Math.floor(i/3)*355,s=D.retinaStats[i];img(source('eye'+i),x,y,240,190);text(`mean = ${s.brightness.toFixed(1)}`,x+120,y+222,22,ink,'center');text(`std = ${s.contrast.toFixed(1)}`,x+120,y+250,22,ink,'center');text(`RGB [${s.rgb.map(x=>x.toFixed(0)).join(', ')}]`,x+120,y+280,19,teal,'center');text(`< 30: ${(s.dark*100).toFixed(1)}%`,x+120,y+309,21,muted,'center');}};
 }else if(scene==='histogram'){
  state.shuffle=false;button('Перемешивание пикселей',()=>state.shuffle=!state.shuffle);
  const grayscale=gray(cat),a=Float32Array.from(grayscale.a);let seed=17;for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]];}const shuffled={...grayscale,a};
  draw=()=>{clear();let variants=[map(grayscale,v=>v*.45),map(grayscale,v=>Math.min(255,v+100)),map(grayscale,v=>100+v*.2)];variants.forEach((s,i)=>{img(s,i*253,0,240,140,['Тёмное','Светлое','Низкоконтрастное'][i]);histogram(s,i*253+16,195,215,95);});img(state.shuffle?shuffled:grayscale,0,350,310,200,'');histogram(grayscale,380,365,355,160);out.textContent='plt.hist(gray.ravel(), bins=256)';};
 }else if(scene==='eda'){
  state.selected=0;draw=()=>{clear();for(let i=0;i<6;i++)img(source('eye'+i),i*125,0,116,95);const rows=D.retinaStats.slice(0,5);text('brightness     contrast     width     height',25,142,22,teal);rows.forEach((s,i)=>text(`${s.brightness.toFixed(1).padStart(6)}          ${s.contrast.toFixed(1).padStart(5)}          ${s.width}         ${s.height}`,25,180+i*32,22));let points=D.retinaStats.map((s,i)=>({x:s.brightness,y:i<16?1:2,color:i<16?teal:orange}));chartPoints(points,50,390,660,115,100,2.5,['brightness','']);text('1–16',4,461,18,teal);text('17–32',4,414,18,orange);let s=D.retinaStats[state.selected];img(source('eye'+state.selected),30,555,180,140);text(`brightness = ${s.brightness.toFixed(2)}`,250,605,26,teal);text(`contrast = ${s.contrast.toFixed(2)}`,250,645,26);out.textContent=`${state.selected+1} / 32`;regions=points.map((p,i)=>({x:50+p.x/100*660,y:505-p.y/2.5*115,i}));};setCanvasPointer(p=>{state.selected=regions.reduce((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)<Math.hypot(p.x-b.x,p.y-b.y)?a:b).i;});
 }else if(scene==='ground'){
  draw=()=>{clear();[['S',.27,.15,.19],['B / R',.76,.90,.95]].forEach(([name,synthetic,lo,hi],i)=>{let x=i*390,max=i?1:.3; text(name,x+25,30,25,teal);g.fillStyle=teal;g.fillRect(x+45,285-synthetic/max*220,85,synthetic/max*220);text('≈ '+String(synthetic).replace('.',','),x+87,270-synthetic/max*220,25,teal,'center');g.fillStyle=orange;g.fillRect(x+230,285-hi/max*220,85,(hi-lo)/max*220);line(x+272,285-lo/max*220,x+272,285,orange,2);text('≈ '+lo.toFixed(2).replace('.',',')+'–'+hi.toFixed(2).replace('.',','),x+270,270-hi/max*220,22,orange,'center');text('Синтетические',x+87,325,20,muted,'center');text('Реальные',x+272,325,20,muted,'center');});};
 }else if(scene==='threshold'){
  range('t','Порог',0,255,100);check('matrix','gray < 100');draw=()=>{clear();let m=map(gray(objects),v=>v<state.t?255:0);if(state.matrix){let gs=gray(objects),small=cut(gs,{x:95,y:172,w:5,h:5});grid(small.a,5,5,80,0,48);grid([...small.a].map(v=>v<state.t?1:0),5,5,440,0,48);text('gray',200,280,24,teal,'center');text('mask',560,280,24,teal,'center');}else img(objects,125,0,510,265,'img');img(m,0,320,360,230,'mask');let pixels=objects.a.filter((v,i)=>m.a[Math.floor(i/3)]);let rows=Math.floor(pixels.length/3);text('img[mask]',580,385,27,teal,'center');text(`(${rows}, 3)`,580,435,28,ink,'center');out.textContent=`mask.mean() = ${(m.a.reduce((a,b)=>a+(b>0),0)/m.a.length).toFixed(3)}`;};
 }else if(scene==='hsv'){
  range('h','H',0,179,0);range('s','S',0,255,220);range('v','V',0,255,220);
  const car=cut(objects,{x:5,y:5,w:170,h:115}),carHSV=Array.from({length:car.w*car.h},(_,i)=>hsv(...car.a.slice(i*3,i*3+3)));
  draw=()=>{clear();
   for(let i=0;i<360;i++){g.strokeStyle=`hsl(${i},100%,50%)`;g.lineWidth=38;g.beginPath();g.arc(190,190,140,i*Math.PI/180,(i+1.5)*Math.PI/180);g.stroke();}
   const col=rgb(state.h,state.s,state.v),angle=state.h*Math.PI/90;
   g.fillStyle=`rgb(${col.join(',')})`;g.beginPath();g.arc(190,190,105,0,Math.PI*2);g.fill();
   g.strokeStyle=ink;g.lineWidth=5;g.beginPath();g.arc(190+140*Math.cos(angle),190+140*Math.sin(angle),12,0,Math.PI*2);g.stroke();
   text(`H = ${state.h}`,190,390,24,teal,'center');
   for(let x=0;x<300;x++){g.fillStyle=`rgb(${rgb(state.h,255*x/299,state.v)})`;g.fillRect(415+x,60,1,90);g.fillStyle=`rgb(${rgb(state.h,state.s,255*x/299)})`;g.fillRect(415+x,240,1,90);}
   for(const [value,y] of [[state.s,60],[state.v,240]]){const x=415+value/255*299;line(x,y-7,x,y+97,paper,7);line(x,y-7,x,y+97,ink,3);}
   text(`S = ${state.s}`,415,190,25);text(`V = ${state.v}`,415,370,25);
   const previews=[.3,.65,1].map((factor,i)=>{const a=new Uint8Array(car.a.length);carHSV.forEach(([h,s,v],p)=>a.set(rgb(s>30?state.h:h,Math.min(255,s*state.s/220),Math.min(255,v*state.v/220)*factor),p*3));const preview={...car,a};img(preview,20+i*250,430,220,120);text(`Яркость × ${factor}`,130+i*250,585,20,ink,'center');return preview;});
   root.result={hsv:[state.h,state.s,state.v],rgb:col,previews};out.textContent=`HSV [${state.h}, ${state.s}, ${state.v}] → RGB [${col.join(', ')}]`;
  };
 }else if(scene==='segmentation'){
  check('overlay','Наложение маски');['H','S','V'].forEach((k,i)=>{range('lo'+i,k+' ≥',0,i?255:179,[90,80,40][i]);range('hi'+i,k+' ≤',0,i?255:179,[130,255,255][i]);});
  draw=()=>{clear();let mask=colorMask(objects,[state.lo0,state.lo1,state.lo2],[state.hi0,state.hi1,state.hi2]);img(objects,0,20,365,400,'img');let view=mask;if(state.overlay){const color={...objects,a:Uint8Array.from(objects.a,(_,i)=>[255,0,0][i%3])},alpha=Float32Array.from(mask.a,v=>v?0.5:0);view=ImageArithmetic.blend(color,objects,alpha);}img(view,395,20,365,400,state.overlay?'α = 0,5 · mask':'mask');out.textContent=`${mask.a.filter(x=>x>0).length} / ${mask.a.length}`;};
 }else if(scene==='bbox'){
  state.extra=null;button('Посторонний пиксель',()=>state.extra=state.extra?null:[12,12]);
  draw=()=>{clear();let mask=colorMask(objects);if(state.extra)mask.a[state.extra[1]*mask.w+state.extra[0]]=255;let box=bbox(mask),b=img(objects,0,10,365,270,'img'),mb=img(mask,395,10,365,270,'mask');regions=[mb];if(box){for(let r of [b,mb]){g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(r.x+box.x*r.scale,r.y+box.y*r.scale,box.w*r.scale,box.h*r.scale);}img(cut(objects,box),110,340,540,210,'crop');out.textContent=`Bounding box: (${box.x}, ${box.y})   ${box.w} × ${box.h}`;}};setCanvasPointer(p=>{const b=regions[0];let x=Math.floor((p.x-b.x)/b.scale),y=Math.floor((p.y-b.y)/b.scale);if(x>=0&&x<objects.w&&y>=0&&y<objects.h)state.extra=[x,y];});
 }else if(scene==='museum'){
  state.error=false;
  draw=()=>{clear();let photo=source('museum'),m=source('museumMask'),[bx,by,bw,bh]=D.museumBox;let b=img(photo,0,0,365,240,'8192 × 5464');img(m,400,0,355,240,'mask');let box=bbox(m),right=bx+bw;g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(b.x+right*b.scale,b.y,(photo.w-right)*b.scale,(by+bh)*b.scale);let crop=cut(photo,{x:right,y:0,w:photo.w-right,h:by+bh});img(crop,0,295,475,180,'crop');img(photo,520,295,230,180,'VLM');};
 }else if(scene==='neighbors'){
  draw=()=>{clear();let a=[10,12,11,11,200,10,12,10,12],b=[190,205,195,198,200,210,194,203,201];grid(a,3,3,100,10,55,{x:1,y:1,w:1,h:1});grid(b,3,3,470,10,55,{x:1,y:1,w:1,h:1});text('32',182,205,26,teal,'center');text((b.reduce((a,b)=>a+b)/9).toFixed(1),552,205,26,teal,'center');};
 }else if(scene==='convolution'){
  range('step','3 × 3',0,24,12);let a=Array.from({length:49},(_,i)=>((i*7+Math.floor(i/7)*13)%45)+10);a[24]=200;
  draw=()=>{clear();let x=state.step%5,y=Math.floor(state.step/5),outa=Array(25).fill(null),sum=0,terms=[];for(let p=0;p<=state.step;p++){let sx=p%5,sy=Math.floor(p/5),v=0;for(let j=0;j<3;j++)for(let i=0;i<3;i++)v+=a[(sy+j)*7+sx+i];outa[p]=v/9;}for(let j=0;j<3;j++)for(let i=0;i<3;i++){let v=a[(y+j)*7+x+i];sum+=v;terms.push(v);}grid(a,7,7,5,5,40,{x,y,w:3,h:3});grid(outa,5,5,455,25,45,{x,y,w:1,h:1});text('⅑',385,180,48,teal,'center');text(`${terms.slice(0,3).join(' + ')} +`,30,312,24);text(`${terms.slice(3,6).join(' + ')} +`,30,340,24);text(`${terms.slice(6).join(' + ')} = ${sum}`,30,368,24);text(`${sum} / 9 = ${(sum/9).toFixed(2)}`,440,340,29,teal);let avg=map(cat,(v,i)=>{let k=i%3,p=Math.floor(i/3),x=p%cat.w,y=Math.floor(p/cat.w),sum=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)sum+=cat.a[(Math.max(0,Math.min(cat.h-1,y+dy))*cat.w+Math.max(0,Math.min(cat.w-1,x+dx)))*3+k];return sum/9;});img(cat,85,390,250,80,'img');img(avg,430,390,250,80,'result');out.textContent=`(${x+1}, ${y+1})`;};
 }else if(scene==='gaussian'){
  range('sigma','sigma',0,12,3,.5);
  draw=()=>{clear();const sigma=state.sigma,blurred=gaussian(cat,sigma),radius=Math.ceil(3*sigma),n=2*radius+1;
   img(cat,0,0,365,245,'img');img(blurred,395,0,365,245,'blurred');
   const one=Array.from({length:n},(_,i)=>sigma?Math.exp(-((i-radius)**2)/(2*sigma*sigma)):1),sum=one.reduce((a,b)=>a+b);one.forEach((v,i)=>one[i]=v/sum);
   const kernel=one.flatMap(y=>one.map(x=>x*y)),shown=Math.min(5,n),offset=(n-shown)/2,cell=82;
   text(n>5?'Центральная часть ядра 5 × 5':'Ядро '+n+' × '+n,245,330,25,teal,'center');
   for(let y=0;y<shown;y++)for(let x=0;x<shown;x++){const v=kernel[(y+offset)*n+x+offset],xx=40+x*cell,yy=350+y*54;g.fillStyle='#dceceb';g.fillRect(xx,yy,cell-3,51);text(v.toFixed(4),xx+cell/2,yy+34,21,ink,'center');}
   const scale=220/n,max=Math.max(...kernel);kernel.forEach((v,i)=>{g.fillStyle=`rgba(8,126,136,${.08+.92*v/max})`;g.fillRect(505+(i%n)*scale,350+Math.floor(i/n)*scale,scale,scale);});
   text('Полное ядро '+n+' × '+n,615,610,23,teal,'center');text('Сумма всех весов = 1',245,660,26,teal,'center');
   root.kernel={size:n,values:kernel};root.result=blurred;out.textContent=`sigma = ${sigma} · размер ядра ${n} × ${n}`;
  };
 }else if(scene==='background'){
  range('sigma','sigma',1,35,15);let s=source('shadow');draw=()=>{clear();let b=gaussian(s,state.sigma),d=map(s,(v,i)=>v-b.a[i]),view=map(d,v=>v+128);img(s,0,0,240,170,'I');img(b,260,0,240,170,'B̂');img(view,520,0,240,170,'D̂');let y=75;[s,b,d].forEach((s,k)=>{g.strokeStyle=[ink,orange,teal][k];g.lineWidth=2;g.beginPath();for(let x=0;x<s.w;x++){let v=s.a[y*s.w+x];let px=35+x/s.w*690,py=530-v*.95;if(x===0)g.moveTo(px,py);else g.lineTo(px,py);}g.stroke();});line(30,530,735,530,muted,1);text('I',35,260,25,ink);text('B̂',100,260,25,orange);text('D̂',165,260,25,teal);out.textContent=`sigma = ${state.sigma}`;};
 }else if(scene==='retina'){
  draw=()=>{clear();let s=source('retina'),b=gaussian(s,10),d=map(s,(v,i)=>v-b.a[i]+128),enhanced=map(s,(v,i)=>4*(v-b.a[i])+128);[s,b,d,enhanced].forEach((s,i)=>img(s,i*190,30,180,270,['I','Blur(I)','I − Blur(I)','4(I − Blur(I)) + 128'][i]));};
 }else if(scene==='morphology'||scene==='opening'){
  range('r','3 × 3',1,8,1);if(scene==='opening')select('op',['Открытие (opening)','Закрытие (closing)'],'Открытие (opening)');
  draw=()=>{clear();let r=state.r,a,b,la,lb;if(scene==='morphology'){a=morph(binary,r,false);b=morph(binary,r,true);la='Эрозия';lb='Дилатация';img(binary,240,0,280,190,'mask',false);grid([0,0,1,0,1,1,0,1,1],3,3,15,40,48);grid([0,0,1,0,1,1,0,1,1],3,3,600,40,48);text('min → 0',87,222,24,teal,'center');text('max → 1',672,222,24,teal,'center');img(a,0,295,350,230,la,false);img(b,410,295,350,230,lb,false);}else{let close=state.op.startsWith('Закрытие');a=morph(binary,r,close);b=morph(a,r,!close);[binary,a,b].forEach((s,i)=>img(s,i*253,150,245,260,['mask',close?'Дилатация':'Эрозия',close?'Эрозия':'Дилатация'][i],false));}out.textContent=`kernel: ${2*r+1} × ${2*r+1}`;};
 }else if(scene==='components'){
  const original=source('coins'),mask=source('coinMask'),base=components(mask),item=base.items[0];
  const offset=Math.round(item.w*.8),w=item.w+offset+12,h=item.h+12;
  const touching=raster(new Uint8Array(w*h).fill(70),w,h,1),touchMask=raster(new Uint8Array(w*h),w,h,1);
  for(const shift of [0,offset])for(let y=0;y<item.h;y++)for(let x=0;x<item.w;x++){
   const src=(item.y+y)*mask.w+item.x+x,dst=(y+6)*w+x+shift+6;
   if(base.labels[src]===item.id){touchMask.a[dst]=255;touching.a[dst]=original.a[src*original.c];}
  }
  check('touching','Соприкасающиеся монеты');
  draw=()=>{clear();const s=state.touching?touching:original,m=state.touching?touchMask:mask,cc=components(m);img(s,0,0,365,260,'img');img(m,395,0,365,260,'mask');let colored=new Uint8Array(m.w*m.h*3);cc.labels.forEach((v,i)=>{let col=v?rgb(v*41%179,180,210):[245,246,240];colored.set(col,i*3);});let b=img(raster(colored,m.w,m.h,3),90,320,580,245,'labels');cc.items.forEach(p=>{g.strokeStyle=ink;g.lineWidth=1;g.strokeRect(b.x+p.x*b.scale,b.y+p.y*b.scale,p.w*b.scale,p.h*b.scale);text(p.id,b.x+p.cx*b.scale,b.y+p.cy*b.scale+5,16,ink,'center');});out.textContent=state.touching?`Учебный пример: две монеты · связных компонент: ${cc.n}`:`n = ${cc.n+1}     component_count = ${cc.n}`;root.result={components:cc.n,objects:state.touching?2:24};};
 }else if(scene==='filter'){
  range('area','Площадь',0,2500,100,25);let m={...binary,a:Uint8Array.from(binary.a)};for(let y=8;y<95;y+=17)for(let x=5;x<155;x+=23)if(!m.a[y*m.w+x]){for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++)m.a[(y+dy)*m.w+x+dx]=255;}let cc=components(m);
  draw=()=>{clear();let ids=new Set(cc.items.filter(x=>x.area>=state.area).map(x=>x.id)),clean=map(m,(v,i)=>ids.has(cc.labels[i])?255:0);img(m,0,0,365,260,'mask',false);img(clean,395,0,365,260,'clean_mask',false);let values=cc.items.map(x=>x.area).sort((a,b)=>a-b);let max=Math.max(...values);values.forEach((v,i)=>{let x=35+i*690/values.length;g.fillStyle=v>=state.area?teal:'#cad4cf';g.fillRect(x,540-v/max*180,690/values.length-3,v/max*180);});line(35,540-state.area/max*180,735,540-state.area/max*180,orange,2);text('Площадь',740,580,22,muted,'right');out.textContent=`${ids.size} / ${cc.n}`;};
 }else if(scene==='vesuvius'){
  c.height=510;
  draw=()=>{clear();const v=[.596,.614,.625,.627];let min=.59,max=.63;v.forEach((p,i)=>{let x=70+i*205,y=155-(p-min)/(max-min)*110;if(i)line(x-205,155-(v[i-1]-min)/(max-min)*110,x,y,teal,4);g.fillStyle=teal;g.beginPath();g.arc(x,y,7,0,7);g.fill();text(p.toFixed(3).replace('.',','),x,y-18,26,teal,'center');text(i+1,x,190,22,muted,'center');});text('Private Leaderboard',380,230,24,ink,'center');text('Иллюстрация',380,282,22,muted,'center');for(let i=0;i<4;i++)img(source('surface'+i),i*190+4,305,180,130,String(i+1),false);};
 }else if(scene==='plankton'){
  range('i','Объект',1,16,1);draw=()=>{clear();let i=state.i,s=source('plankton'+i),m=source('planktonMask'+i),p=D.planktonFeatures[i-1];img(s,0,0,240,225,'img');img(m,260,0,240,225,'mask');let b=img(s,520,0,240,225,'');const cx=b.x+p.center[1]*b.scale,cy=b.y+p.center[0]*b.scale;let dx=Math.sin(p.orientation)*p.major*b.scale/2,dy=Math.cos(p.orientation)*p.major*b.scale/2;line(cx-dx,cy-dy,cx+dx,cy+dy,orange,3);dx=Math.cos(p.orientation)*p.minor*b.scale/2;dy=-Math.sin(p.orientation)*p.minor*b.scale/2;line(cx-dx,cy-dy,cx+dx,cy+dy,teal,3);let points=D.planktonFeatures.map((p,j)=>({x:p.area,y:p.E,color:j===i-1?orange:teal,r:j===i-1?9:5}));let max=Math.max(...points.map(p=>p.x))*1.1;chartPoints(points,70,310,640,180,max,1,['Площадь','E']);text('0',50,500,20,muted);text('1',50,320,20,muted);let sorted=D.planktonFeatures.map((p,i)=>({...p,i:i+1})).sort((a,b)=>a.E-b.E);[sorted[15],sorted[8],sorted[0]].forEach((p,j)=>img(source('plankton'+p.i),40+j*245,540,210,115,`E = ${p.E.toFixed(3)}`));out.textContent=`area = ${p.area}    E = ${p.E.toFixed(3)}`;};
 }else if(scene==='resize'){
  draw=()=>{clear();let s=source('car');[cat,source('eye0'),s].forEach((a,i)=>img(a,15+i*253,0,230,240,`${a.w} × ${a.h}`));const cv=toCanvas(s);let x=0;g.drawImage(cv,x,315,230,230);text('Растягивание',115,580,22,muted,'center');let side=Math.min(s.w,s.h);g.drawImage(cv,(s.w-side)/2,(s.h-side)/2,side,side,265,315,230,230);text('Кадрирование',380,580,22,muted,'center');g.fillStyle='#e3e9e3';g.fillRect(530,315,230,230);img(s,530,315,230,230);text('Добавление полей',645,580,22,muted,'center');};
 }else if(scene==='affine'){
  range('angle','Поворот',-90,90,30);range('scale','Масштаб',.4,1.5,1,.05);range('tx','Сдвиг x',-100,100,0);range('ty','Сдвиг y',-100,100,0);range('shear','Наклон',-.5,.5,0,.05);
  draw=()=>{clear();let s=source('car'),cv=toCanvas(s),angle=state.angle*Math.PI/180;for(let i=0;i<2;i++){let cx=185+i*390,cy=275;g.save();g.beginPath();g.rect(i*390,20,370,500);g.clip();g.translate(cx+(i?state.tx:0),cy+(i?state.ty:0));if(i){g.rotate(-angle);g.scale(state.scale,state.scale);g.transform(1,0,state.shear,1,0,0);}for(let a=-300;a<=300;a+=40){line(a,-300,a,300,'#c4d6d1',1);line(-300,a,300,a,'#c4d6d1',1);}g.drawImage(cv,-150,-100,300,200);g.restore();}text('p',185,570,30,teal,'center');text('p′ = Ap + b',575,570,30,teal,'center');out.textContent=`${state.angle}°    × ${state.scale.toFixed(2)}    (${state.tx}, ${state.ty})`;};
 }else if(scene==='interpolation'){
  range('zoom','Масштаб',3,12,8);draw=()=>{clear();let s=cut(cat,{x:85,y:60,w:24,h:24}),a=Uint8Array.from({length:64},(_,i)=>(i%8>=4?254:0)),mask=raster(a,8,8);[false,true].forEach((smooth,i)=>{img(s,i*390,0,350,195,['Ближайший сосед','Билинейная интерполяция'][i],smooth);let tiny=toCanvas(mask),scaled=document.createElement('canvas');scaled.width=8*state.zoom;scaled.height=8*state.zoom;let xx=scaled.getContext('2d');xx.imageSmoothingEnabled=smooth;xx.drawImage(tiny,0,0,scaled.width,scaled.height);let d=xx.getImageData(0,0,scaled.width,scaled.height);for(let j=0;j<d.data.length;j+=4){let v=Math.round(d.data[j]/127),col=v===0?[230,235,230]:v===1?[196,96,57]:[8,126,136];d.data[j]=col[0];d.data[j+1]=col[1];d.data[j+2]=col[2];}xx.putImageData(d,0,0);g.imageSmoothingEnabled=false;g.drawImage(scaled,i*390+35,280,280,160);});text('0',145,473,25,muted);text('2',280,473,25,teal);text('0',535,473,25,muted);text('1',570,473,25,orange);text('2',670,473,25,teal);grid([10,30,50,90],2,2,290,510,75);g.fillStyle=orange;g.beginPath();g.arc(290+37.5+.3*75,510+37.5+.7*75,7,0,7);g.fill();text('(0,3; 0,7)',470,580,24,orange);text('48,2',470,625,28,teal);out.textContent='0 — фон     1 — человек     2 — автомобиль';};
 }else if(scene==='perspective'){
  let s=source('ecg'),corners=[[30,35],[325,5],[345,245],[15,265]],baseCorners=corners.map(x=>[...x]);let flat=raster(s.a,s.w,s.h,s.c);const w=s.w,h=s.h;corners=[[.10*w,.25*h],[.80*w,.08*h],[.96*w,.65*h],[.26*w,.82*h]];baseCorners=corners.map(x=>[...x]);let distorted=flat;let drag=-1;
  draw=()=>{clear();let b=img(distorted,0,35,365,420,'img');regions=[b];const H=homography([[0,0],[359,0],[359,249],[0,249]],corners);let corrected=warp(distorted,H,360,250);img(corrected,395,35,365,420,'result');g.strokeStyle=orange;g.lineWidth=3;g.beginPath();corners.forEach((p,i)=>{let x=b.x+p[0]*b.scale,y=b.y+p[1]*b.scale;i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.stroke();corners.forEach((p,i)=>{g.fillStyle=orange;g.beginPath();g.arc(b.x+p[0]*b.scale,b.y+p[1]*b.scale,9,0,7);g.fill();text(i+1,b.x+p[0]*b.scale+14,b.y+p[1]*b.scale-10,22,ink);});text('src_points',180,535,24,teal,'center');text('dst_points',575,535,24,teal,'center');};
  c.style.cursor='crosshair';c.addEventListener('pointerdown',e=>{let p=point(e),b=regions[0];let ds=corners.map(q=>Math.hypot(p.x-b.x-q[0]*b.scale,p.y-b.y-q[1]*b.scale));drag=ds.indexOf(Math.min(...ds));if(ds[drag]>30){drag=-1;return;}c.setPointerCapture(e.pointerId);});c.addEventListener('pointermove',e=>{if(drag<0)return;let p=point(e),b=regions[0];corners[drag]=[Math.max(0,Math.min(w-1,(p.x-b.x)/b.scale)),Math.max(0,Math.min(h-1,(p.y-b.y)/b.scale))];draw();});c.addEventListener('pointerup',()=>drag=-1);c.addEventListener('pointercancel',()=>drag=-1);button('↺',()=>corners=baseCorners.map(x=>[...x]));root.getPoints=()=>corners;
 }else if(scene==='augmentation'){
  select('mode',['Цвет и освещение','Геометрия','Замена фона'],'Цвет и освещение');range('angle','Поворот',-90,90,30,5);
  draw=()=>{clear();controls.querySelector('input').disabled=state.mode!=='Геометрия';
   if(state.mode==='Цвет и освещение'){
    const a=source('cat'),bright=map(a,v=>Math.max(0,Math.min(255,v*1.3+15))),warm=map(a,(v,i)=>Math.max(0,Math.min(255,v*[1.2,1,.75][i%a.c])));
    [a,bright,warm].forEach((r,i)=>img(r,i*253,25,245,270,['Исходное','Яркость и контраст','Цветовые каналы'][i]));
   }else if(state.mode==='Замена фона'){
    [source('car'),source('carMask'),source('maskCombined')].forEach((r,i)=>img(r,i*253,25,245,270,['Исходное','Маска','Новый фон'][i]));
   }else{
    const cv=toCanvas(source('cat'));
    for(let i=0;i<3;i++){g.save();g.beginPath();g.rect(i*253,25,245,270);g.clip();g.translate(123+i*253,160);if(i===1)g.rotate(state.angle*Math.PI/180);if(i===2)g.scale(-1,1);g.drawImage(cv,-110,-83,220,166);g.restore();text(['Исходное','Поворот','Отражение'][i],123+i*253,323,22,muted,'center');}
   }
   out.textContent=state.mode;
  };
 }else if(scene==='toolkit'){
  draw=()=>{clear();let mask=colorMask(objects),clean=morph(binary,1,false);const items=[cat,mask,gaussian(cat,4),binary,source('coinMask'),source('plankton1'),source('car'),source('car'),source('ecg')];items.forEach((s,i)=>{let y=i*78;if(i===0){histogram(s,30,y+10,270,43);}else if(i===7){g.save();g.translate(150,y+37);g.rotate(-.3);g.drawImage(toCanvas(s),-70,-35,140,70);g.restore();}else img(s,30,y,270,69);});};
 }
 root.draw=draw;root.state=state;draw();root.dataset.ready='true';
}
function start(){document.querySelectorAll('.demo').forEach(root=>{if(window.ImageRevision?.scenes.has(root.dataset.scene))window.ImageRevision.init(root);else if(window.ImageBasics?.scenes.has(root.dataset.scene))window.ImageBasics.init(root);else if(window.ImageEDA?.scenes.has(root.dataset.scene))window.ImageEDA.init(root);else if(window.ImageNormalization?.scenes.has(root.dataset.scene))window.ImageNormalization.init(root);else if(window.ImageArithmetic?.scenes.has(root.dataset.scene))window.ImageArithmetic.init(root);else init(root);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
