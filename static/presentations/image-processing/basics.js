(() => {
'use strict';
const scenes=new Set(['pixels-gray','pixels-rgb','brightness','overflow']);
function scalar(s,op,value){
 if(!['+','−','×','÷'].includes(op)||!Number.isFinite(value)||(op==='÷'&&value===0))throw Error('Invalid scalar operation');
 const raw=Float32Array.from(s.a,v=>op==='+'?v+value:op==='−'?v-value:op==='×'?v*value:v/value);
 return {...s,raw,a:Uint8Array.from(raw,v=>Math.trunc(Math.max(0,Math.min(255,v))))};
}
function init(root){
 const {source}=window.ImageLab,scene=root.dataset.scene,c=root.querySelector('canvas'),g=c.getContext('2d'),controls=root.querySelector('.lab-controls'),out=root.querySelector('output');
 const ink='#172c35',teal='#087e88',orange='#c46039',muted='#526771',paper='#faf9f5';
 c.width=900;c.height=scene==='pixels-rgb'?735:scene==='pixels-gray'?670:600;
 const cat=source('cat'),gray=source('catGray'),state={x:120,y:100,op:'+',value:100,compare:scene==='overflow'};let regions=[],draw=()=>{};
 const text=(s,x,y,size=23,color=ink,align='center')=>{g.fillStyle=color;g.font=`${size}px "Avenir Next",Arial,sans-serif`;g.textAlign=align;g.fillText(String(s),x,y);};
 function clear(){g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);regions=[];}
 function image(s,x,y,w,h,label='',smooth=true){const cv=document.createElement('canvas');cv.width=s.w;cv.height=s.h;const ctx=cv.getContext('2d'),im=ctx.createImageData(s.w,s.h);for(let p=0;p<s.w*s.h;p++){for(let k=0;k<3;k++)im.data[p*4+k]=s.a[p*s.c+(s.c===1?0:k)];im.data[p*4+3]=255;}ctx.putImageData(im,0,0);const q=Math.min(w/s.w,h/s.h),xx=x+(w-q*s.w)/2,yy=y+(h-q*s.h)/2;g.imageSmoothingEnabled=smooth;g.drawImage(cv,xx,yy,q*s.w,q*s.h);if(label)text(label,x+w/2,y+h+30,23,muted);return {x:xx,y:yy,w:s.w*q,h:s.h*q,scale:q};}
 const mark=(r,size=1)=>{g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(r.x+(state.x-(size-1)/2)*r.scale,r.y+(state.y-(size-1)/2)*r.scale,size*r.scale,size*r.scale);};
 const point=e=>{const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
 if(scene==='pixels-gray'||scene==='pixels-rgb'){
  const isRGB=scene==='pixels-rgb',s=isRGB?cat:gray,channels=[0,1,2].map(k=>({...gray,a:Uint8Array.from(gray.a,(_,i)=>cat.a[i*3+k])}));
  draw=()=>{
   clear();const b=image(s,0,18,440,300,isRGB?`RGB · (${s.h}, ${s.w}, 3)`:`Grayscale · (${s.h}, ${s.w})`);regions.push(b);mark(b,7);
   const x0=state.x-3,y0=state.y-3,cell=43,xx=540,yy=18;
   for(let j=0;j<7;j++)for(let i=0;i<7;i++){
    const p=((y0+j)*s.w+x0+i)*s.c,col=isRGB?[...s.a.slice(p,p+3)]:Array(3).fill(s.a[p]);g.fillStyle=`rgb(${col.join(',')})`;g.fillRect(xx+i*cell,yy+j*cell,cell,cell);g.strokeStyle='#ffffff88';g.lineWidth=1;g.strokeRect(xx+i*cell,yy+j*cell,cell,cell);
    if(!isRGB)text(s.a[p],xx+(i+.5)*cell,yy+(j+.65)*cell,17,col[0]>140?ink:'white');
   }
   g.strokeStyle=orange;g.lineWidth=3;g.strokeRect(xx+3*cell,yy+3*cell,cell,cell);text('Фрагмент 7 × 7',690,348,23,muted);
   const p=state.y*s.w+state.x,values=[...s.a.slice(p*s.c,(p+1)*s.c)];
   if(isRGB){
    channels.forEach((ch,k)=>{const r=image(ch,20+k*300,390,260,175,`img[:, :, ${k}] · ${'RGB'[k]}`);regions.push(r);mark(r);const col=[0,0,0];col[k]=values[k];g.fillStyle=`rgb(${col.join(',')})`;g.fillRect(55+k*300,625,65,65);text(`${'RGB'[k]} = ${values[k]}`,135+k*300,665,25,ink,'left');});
    text(`img[${state.y}, ${state.x}] = [${values.join(', ')}]`,450,731,27,teal);
   }else{
    g.fillStyle=`rgb(${values[0]},${values[0]},${values[0]})`;g.fillRect(110,410,140,140);text(`gray[${state.y}, ${state.x}] = ${values[0]}`,550,478,34,teal);text('Один пиксель — одно число',450,607,28,teal);text(`Форма массива: (${s.h}, ${s.w})`,450,650,25,muted);
   }
   root.result={x:state.x,y:state.y,values,channels:s.c,shape:[s.h,s.w,...(isRGB?[3]:[])]};
  };
  c.style.cursor='crosshair';const move=e=>{const p=point(e),b=regions.find(r=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h);if(!b)return;state.x=Math.max(3,Math.min(s.w-4,Math.floor((p.x-b.x)/b.scale)));state.y=Math.max(3,Math.min(s.h-4,Math.floor((p.y-b.y)/b.scale)));draw();};c.addEventListener('pointermove',move);c.addEventListener('pointerdown',move);
 }else{
  const select=document.createElement('select');select.dataset.key='op';select.setAttribute('aria-label','Арифметическая операция');for(const [v,label] of (scene==='overflow'?[['+','Прибавить']]:[['+','Прибавить'],['−','Вычесть'],['×','Умножить'],['÷','Разделить']])){const o=document.createElement('option');o.value=v;o.textContent=label;select.append(o);}controls.append(select);
  const lab=document.createElement('label'),slider=document.createElement('input'),shown=document.createElement('span');slider.type='range';slider.dataset.key='value';lab.append('Число ',slider,shown);controls.append(lab);
  const checkLab=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.dataset.key='compare';check.checked=state.compare;checkLab.append(check,'Показать переполнение uint8');if(scene==='overflow')controls.append(checkLab);
  function settings(){const linear=['+','−'].includes(state.op);slider.min=linear?0:1;slider.max=linear?180:3;slider.step=linear?1:.1;slider.value=state.value;shown.textContent=state.value;check.disabled=!linear;check.checked=state.compare&&linear;}
  select.onchange=()=>{state.op=select.value;state.value=['+','−'].includes(state.op)?100:state.op==='×'?1.5:2;state.compare=false;settings();draw();};slider.oninput=()=>{state.value=+slider.value;shown.textContent=slider.value;draw();};check.onchange=()=>{state.compare=check.checked;draw();};settings();
  draw=()=>{
   clear();const r=scalar(cat,state.op,state.value),compare=state.compare&&['+','−'].includes(state.op),bad={...cat,a:Uint8Array.from(r.raw,v=>((Math.trunc(v)%256)+256)%256)};
   const imgs=compare?[cat,bad,r]:[cat,r],labels=compare?['Исходное','Операция в uint8','float → clip → uint8']:['Исходное',scene==='overflow'?'float → clip → uint8':'Результат'];imgs.forEach((s,i)=>image(s,10+i*900/imgs.length,30,900/imgs.length-20,295,labels[i]));
   text(`img ${state.op} ${state.value}`,450,405,39,teal);const v=state.op==='+'?200+state.value:state.op==='−'?200-state.value:state.op==='×'?200*state.value:200/state.value;
   text(`Пиксель 200 → ${Number(v.toFixed(2))} → ${Math.trunc(Math.max(0,Math.min(255,v)))}`,450,465,30,ink);
   if(scene==='overflow')text('Последний шаг: ограничение 0–255 и преобразование в uint8',450,509,21,muted);
   if(compare)text(`В uint8: 200 ${state.op} ${state.value} → ${((Math.trunc(v)%256)+256)%256}`,450,570,28,orange);
   root.result=r;root.wrapped=bad;
  };
 }
 root.state=state;root.draw=draw;draw();root.dataset.ready='true';
}
window.ImageBasics={scenes,scalar,init};
})();
