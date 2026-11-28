(() => {
'use strict';
const scenes=new Set(['norm-linear','norm-standard','norm-rgb','norm-dataset','norm-ground-detect','norm-ground-correct']);
const f=Math.fround,colors=['#b84a39','#33865a','#3679ab'];
function stats(s,channels=false){
 const n=channels?s.c:1,count=s.a.length/n,mean=new Float64Array(n),std=new Float64Array(n);
 for(let i=0;i<s.a.length;i++)mean[i%n]+=s.a[i];
 for(let k=0;k<n;k++)mean[k]/=count;
 for(let i=0;i<s.a.length;i++)std[i%n]+=(s.a[i]-mean[i%n])**2;
 for(let k=0;k<n;k++)std[k]=Math.sqrt(std[k]/count);
 return {mean:[...mean],std:[...std]};
}
function finish(s,raw){
 let clipped=0;const a=new Uint8Array(raw.length);
 for(let p=0;p<s.w*s.h;p++){
  let hit=false;
  for(let k=0;k<s.c;k++){const i=p*s.c+k,v=raw[i];if(!Number.isFinite(v))throw Error('Non-finite intensity');hit ||= v<0||v>255;a[i]=Math.trunc(Math.max(0,Math.min(255,v)));}
  clipped+=hit?1:0;
 }
 return {...s,a,raw,clipped:clipped/(s.w*s.h)};
}
function linear(s,a,b){
 if(!Number.isFinite(a)||!Number.isFinite(b))throw Error('Invalid linear parameters');
 return finish(s,Float32Array.from(s.a,v=>f(f(f(a)*v)+f(b))));
}
function normalize(s,targetMean,targetStd,channels=false,sourceStats=null){
 const st=sourceStats||stats(s,channels),n=channels?s.c:1;
 const mu=Array.isArray(targetMean)?targetMean:Array(n).fill(targetMean),sd=Array.isArray(targetStd)?targetStd:Array(n).fill(targetStd);
 if(mu.length!==n||sd.length!==n||[...mu,...sd].some(v=>!Number.isFinite(v))||sd.some(v=>v<0))throw Error('Invalid target statistics');
 const raw=new Float32Array(s.a.length);
 for(let i=0;i<raw.length;i++){const k=i%n,z=f(f(s.a[i]-f(st.mean[k]))/f(f(st.std[k])+1e-6));raw[i]=f(f(z*f(sd[k]))+f(mu[k]));}
 return {...finish(s,raw),sourceStats:st,targetMean:mu,targetStd:sd};
}
function histogram(s,bins=32,min=0,max=256,channels=false){
 const n=channels?s.c:1,count=s.a.length/n,result=Array.from({length:n},()=>new Float64Array(bins));
 for(let i=0;i<s.a.length;i++){let b=Math.floor((s.a[i]-min)/(max-min)*bins);b=Math.max(0,Math.min(bins-1,b));result[i%n][b]+=1/count;}
 return result;
}
function pool(images){
 if(!images.length||images.some(s=>s.c!==images[0].c))throw Error('Incompatible image group');
 const a=new Uint8Array(images.reduce((n,s)=>n+s.a.length,0));let p=0;
 for(const s of images){a.set(s.a,p);p+=s.a.length;}
 return {w:a.length/images[0].c,h:1,c:images[0].c,a};
}
function groundCorrect(s){if(s.c!==3)throw Error('RGB required');return finish(s,Float32Array.from(s.a,(v,i)=>f(v*f([.85,1,1.3][i%3]))));}
function groundStats(s){
 const st=stats(s,true);let sum=0;
 for(let i=0;i<s.a.length;i+=3){const hi=Math.max(...s.a.slice(i,i+3)),lo=Math.min(...s.a.slice(i,i+3));sum+=hi?(hi-lo)/hi:0;}
 return {...st,ratio:st.mean[2]/st.mean[0],saturation:sum/(s.w*s.h)};
}
function gray(s){
 if(s.c===1)return s;
 return {w:s.w,h:s.h,c:1,a:Uint8Array.from({length:s.w*s.h},(_,i)=>Math.round(.299*s.a[i*3]+.587*s.a[i*3+1]+.114*s.a[i*3+2]))};
}
function init(root){
 const scene=root.dataset.scene,c=root.querySelector('canvas'),g=c.getContext('2d'),controls=root.querySelector('.lab-controls'),out=root.querySelector('output'),source=window.ImageLab.source;
 const ink='#172c35',teal='#087e88',orange='#c46039',muted='#526771',paper='#faf9f5';
 c.width=scene==='norm-dataset'?1500:900;c.height=scene==='norm-dataset'?460:scene==='norm-ground-correct'?750:680;
 const text=(s,x,y,size=23,color=ink,align='center')=>{g.fillStyle=color;g.font=`${size}px "Avenir Next",Arial,sans-serif`;g.textAlign=align;g.fillText(s,x,y);};
 const line=(x,y,u,v,color=muted,width=1)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();};
 const number=(v,d=1)=>v.toFixed(d).replace('.',',');
 const clear=()=>{g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);};
 function image(s,x,y,w,h){
  const canvas=document.createElement('canvas');canvas.width=s.w;canvas.height=s.h;const ctx=canvas.getContext('2d'),im=ctx.createImageData(s.w,s.h);
  for(let p=0;p<s.w*s.h;p++){for(let k=0;k<3;k++)im.data[p*4+k]=s.a[p*s.c+(s.c===1?0:k)];im.data[p*4+3]=255;}
  ctx.putImageData(im,0,0);const q=Math.min(w/s.w,h/s.h);g.drawImage(canvas,x+(w-s.w*q)/2,y+(h-s.h*q)/2,s.w*q,s.h*q);
 }
 function hist(s,x,y,w,h,ymax,channels=false,min=0,max=256){
  const hs=histogram(s,32,min,max,channels),st=stats(s,channels);
  for(let k=0;k<hs.length;k++){
   g.strokeStyle=channels?colors[k]:teal;g.fillStyle=channels?colors[k]:teal;g.lineWidth=2;g.beginPath();
   hs[k].forEach((v,j)=>{const xx=x+j*w/32,yy=y+h-v/ymax*h;if(channels){j?g.lineTo(xx,yy):g.moveTo(xx,yy);g.lineTo(xx+w/32,yy);}else g.fillRect(xx,y+h-v/ymax*h,w/32-1,v/ymax*h);});if(channels)g.stroke();
   const xx=x+(st.mean[k]-min)/(max-min)*w;
   if(xx>=x&&xx<=x+w){g.setLineDash([4,4]);line(xx,y,xx,y+h,channels?colors[k]:teal);g.setLineDash([]);}
  }
  line(x,y+h,x+w,y+h);line(x,y,x,y+h);
  text(number(ymax*100,1)+'%',x+3,y-8,15,muted,'left');text('0',x-5,y+h+3,14,muted,'right');
  const ticks=min===0&&max===256?[0,128,255]:[min,min<0&&max>0?0:(min+max)/2,max];
  ticks.forEach(v=>text(number(v,0),x+(v-min)/(max-min)*w,y+h+22,17,muted));
 }
 const maxHist=(images,channels=false,min=0,max=256)=>Math.max(.01,...images.flatMap(s=>histogram(s,32,min,max,channels).flatMap(a=>[...a])))*1.12;
 function labels(s,x,y,channels=false,size=22){
  const st=stats(s,channels);
  if(channels)for(let k=0;k<3;k++)text(`${'RGB'[k]}  μ ${number(st.mean[k])}  σ ${number(st.std[k])}`,x,y+k*28,size,colors[k]);
  else text(`μ ${number(st.mean[0])}   σ ${number(st.std[0])}`,x,y,size,teal);
 }
 function range(key,label,min,max,value,step=1){
  const l=document.createElement('label'),r=document.createElement('input'),v=document.createElement('span');r.type='range';Object.assign(r,{min,max,value,step});r.dataset.key=key;r.setAttribute('aria-label',label);v.textContent=value;l.append(label+' ',r,v);controls.append(l);
  r.addEventListener('input',()=>{state[key]=+r.value;v.textContent=r.value;draw();});inputs[key]=r;state[key]=value;return l;
 }
 function select(key,options,value){
  const el=document.createElement('select');el.dataset.key=key;el.setAttribute('aria-label',key==='mode'?'Режим нормализации':'Эталонная фотография');
  for(const [v,label] of options){const o=document.createElement('option');o.value=v;o.textContent=label;el.append(o);}el.value=value;state[key]=value;controls.append(el);inputs[key]=el;
  el.addEventListener('change',()=>{state[key]=el.value;draw();});return el;
 }
 function button(label,fn){const el=document.createElement('button');el.textContent=label;controls.append(el);el.addEventListener('click',()=>{fn();draw();});return el;}
 let state={},inputs={},draw=()=>{};
 const base=source('normGray');
 if(['norm-linear','norm-standard','norm-rgb'].includes(scene)){
  state.view=scene==='norm-rgb'?'interactive':'examples';
  const tabs=document.createElement('div');tabs.className='normalization-tabs';root.insertBefore(tabs,c);
  const setView=view=>{state.view=view;draw();};
  if(scene!=='norm-rgb')for(const [key,label] of [['examples','Примеры'],['interactive','Нормализация изображений']]){const b=document.createElement('button');b.textContent=label;b.addEventListener('click',()=>setView(key));b.dataset.view=key;tabs.append(b);}
  select('mode',[['manual','Ручное линейное преобразование'],['auto','Среднее и стандартное отклонение'],['rgb','Нормализация RGB-каналов']],scene==='norm-linear'?'manual':scene==='norm-standard'?'auto':'rgb');
  select('reference',[['normCool','Эталон: холодный'],['normNeutral','Эталон: исходный'],['normWarm','Эталон: тёплый']],'normCool');
  const la=range('a','a',0,3,1,.05),lb=range('b','b',-150,150,0),lm=range('mean','μ target',0,255,120),ls=range('std','σ target',0,120,30);
  const match=button('Привести к эталону',()=>{
   const src=state.mode==='rgb'?source('normWarm'):base,ref=state.mode==='rgb'?source(state.reference):gray(source(state.reference));
   const a=stats(src,state.mode==='rgb'),b=stats(ref,state.mode==='rgb');
   if(state.mode==='manual'){state.a=b.std[0]/(a.std[0]+1e-6);state.b=b.mean[0]-state.a*a.mean[0];}
   else if(state.mode==='auto'){state.mean=b.mean[0];state.std=b.std[0];}
   for(const key of ['a','b','mean','std']){inputs[key].value=state[key];inputs[key].nextSibling.textContent=number(state[key],2);}
  });match.dataset.action='match';
  function examples(){
   if(scene==='norm-linear'){
    const images=[base,linear(base,1,40),linear(base,1.5,0),linear(base,.5,60)],max=maxHist(images);
    const captions=['Исходное изображение','Увеличение яркости','Увеличение разброса','Уменьшение разброса'],coeffs=['a = 1; b = 0','a = 1; b = 40','a = 1,5; b = 0','a = 0,5; b = 60'];
    images.forEach((s,i)=>{const x=i%2*450,y=Math.floor(i/2)*340;text(captions[i],x+225,y+22,23);text(coeffs[i],x+225,y+49,22,teal);image(s,x+15,y+62,420,144);hist(s,x+45,y+224,360,54,max);labels(s,x+225,y+322);});
    root.examples=images;
   }else{
    const z={w:window.NORMMETA.teachingZ.length,h:1,c:1,a:Float64Array.from(window.NORMMETA.teachingZ)},original={...z,a:Float64Array.from(z.a,v=>60+20*v)},result={...z,a:Float64Array.from(z.a,v=>120+30*v)};
    const sets=[original,z,result],bounds=[[0,120],[-3,3],[30,210]],peaks=sets.map((s,i)=>maxHist([s],false,...bounds[i])),max=Math.max(...peaks);
    text('Учебный пример: три массива до ограничения диапазона',450,22,22,muted);
    sets.forEach((s,i)=>{const x=i*300;text(['I','Z','I′'][i],x+150,55,24,teal);hist(s,x+30,80,240,90,max,false,...bounds[i]);labels(s,x+150,222);});
    text('Одна фотография: варианты яркости и контраста',450,266,23,muted);
    const before=[source('normGroup0'),source('normGroup1'),source('normGroup3')],after=before.map(s=>normalize(s,120,30));
    text('До',8,295,23,muted,'left');text('После: μ target = 120; σ target = 30',450,485,23,teal);
    before.forEach((s,i)=>{image(s,15+i*300,300,270,115);labels(s,150+i*300,443);image(after[i],15+i*300,505,270,120);labels(after[i],150+i*300,660);});
    root.examples={before,after,teaching:sets};
   }
  }
  function interactive(){
   const rgb=state.mode==='rgb',src=rgb?source('normWarm'):base,ref=rgb?source(state.reference):gray(source(state.reference)),target=stats(ref,rgb);
   const result=state.mode==='manual'?linear(src,state.a,state.b):normalize(src,rgb?target.mean:state.mean,rgb?target.std:state.std,rgb),images=[src,ref,result],max=maxHist(images,rgb);
   images.forEach((s,i)=>{const x=i*300;text(['Исходная фотография','Эталонная фотография','Результат'][i],x+150,30,22);image(s,x+10,55,280,200);hist(s,x+25,300,250,120,max,rgb);labels(s,x+150,477,rgb,21);});
   text(`Ограничено до 0 или 255: ${number(result.clipped*100,2)}% пикселей`,450,rgb?590:535,23,teal);
   if(stats(src,rgb).std.some(v=>v<1e-6))text('Постоянный канал: σ = 0; получить ненулевой разброс нельзя.',450,625,20,orange);
   text('Относительные частоты · общая шкала · пунктир: среднее',450,rgb?640:580,21,muted);
   root.result=result;root.reference=ref;root.source=src;root.statistics=images.map(s=>stats(s,rgb));
  }
  draw=()=>{
   c.height=state.view==='examples'?680:660;clear();controls.style.display=state.view==='examples'?'none':'';
   tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===state.view)));
   la.style.display=lb.style.display=state.mode==='manual'?'':'none';lm.style.display=ls.style.display=state.mode==='auto'?'':'none';
   state.view==='examples'?examples():interactive();out.textContent='';
  };
 }else if(scene==='norm-dataset'){
  const group=[0,1,2,3].map(i=>source('normGroup'+i)),target=[0,1,2,3].map(i=>source('normTarget'+i)),targetStats=stats(pool(target)),groupStats=stats(pool(group));
  const each=group.map(s=>normalize(s,120,30)),together=group.map(s=>normalize(s,targetStats.mean,targetStats.std,false,groupStats));
  draw=()=>{
   clear();text('До',10,22,23,muted,'left');text('После: μ target = 120; σ target = 30',360,210,23,teal);
   group.forEach((s,i)=>{const x=10+i*180;image(s,x,35,168,110);labels(s,x+84,169,false,18);image(each[i],x,225,168,110);labels(each[i],x+84,360,false,18);});
   text('Одна коррекция для всех четырёх изображений',1130,22,23,teal);
   together.forEach((s,i)=>{const x=780+i*180;image(s,x,35,165,100);labels(s,x+82,159,false,18);});
   const groups=[group,target,together],cols=[orange,muted,teal],names=['Исходная группа','Целевая группа','После общей коррекции'];
   const means=groups.map(xs=>xs.map(s=>stats(s).mean[0]));
   const histograms=means.map(a=>{const bins=Array(16).fill(0);a.forEach(v=>bins[Math.min(15,Math.floor(v/16))]+=.25);return bins});const top=Math.max(...histograms.flat());
   text('Распределение средней яркости фотографий',1130,205,22,muted);
   histograms.forEach((a,k)=>{g.fillStyle=cols[k];a.forEach((v,i)=>{const x=800+i*660/16+k*13,y=350-v/top*110;g.fillRect(x,y,11,v/top*110);});});
   line(800,350,1460,350);line(800,240,800,350);text(number(top*100,0)+'%',798,230,17,muted);[0,128,255].forEach(v=>text(v,800+v/255*660,376,18,muted));
   names.forEach((name,i)=>text(name,855+i*230,415,18,cols[i]));
   text('Учебные группы: четыре варианта одной фотографии; все изображения имеют одинаковый размер.',750,453,21,muted);
   root.result={group,target,each,together,groupStats,targetStats,means};
  };
 }else if(scene==='norm-ground-detect'){
  c.height=510;
  draw=()=>{
   clear();image(source('normGroundSynthetic'),15,10,420,170);image(source('normGroundReal'),465,10,420,170);
   text('Синтетическое изображение',225,207,23,orange);text('Реальное изображение',675,207,23,teal);
   text('Доли пикселей классов в обучающих данных',450,262,26,teal);
   const shares=[['other',80.3],['trees',18],['water',.98],['buildings',.67]];
   shares.forEach(([name,p],i)=>{const y=285+i*37;text(name,160,y+18,23,ink,'right');g.fillStyle=teal;g.fillRect(180,y,560*p/100,23);text(number(p,2)+'%',195+560*p/100,y+20,23,teal,'left');});
   text('Опубликованные оценки автора, не измерения этих фрагментов',450,463,19,muted);
   text('Доли округлены: сумма 99,95%',450,498,19,muted);root.pixelShares=shares;
  };
 }else if(scene==='norm-ground-correct'){
  const a=source('normGroundSynthetic'),b=groundCorrect(a),images=[a,b];
  draw=()=>{
   clear();const max=maxHist(images,true);
   images.forEach((s,i)=>{const x=i*450;text(i?'После: R × 0,85; B × 1,30':'До коррекции',x+225,28,24,teal);image(s,x+10,45,430,235);hist(s,x+45,320,360,90,max,true);labels(s,x+225,465,true,23);const st=groundStats(s);text(`B/R = ${number(st.ratio,3)}`,x+225,565,27,teal);text(`Дополнительно: S = ${number(st.saturation,3)}`,x+225,599,20,muted);});
   text(`Ограничено: ${number(b.clipped*100,2)}% пикселей`,450,632,22,muted);
   text('Учебный эксперимент на фрагменте авторской иллюстрации',450,669,21,muted);
   text('B/R = mean(B) / mean(R) по всем пикселям фрагмента',450,704,19,muted);
   text('S = mean((max(R,G,B) − min(R,G,B)) / max(R,G,B)); для чёрного S = 0',450,735,18,muted);
   root.result=b;root.statistics=images.map(groundStats);
  };
 }
 root.state=state;root.draw=draw;draw();root.dataset.ready='true';
}
window.ImageNormalization={scenes,stats,linear,normalize,histogram,pool,groundCorrect,groundStats,gray,init};
})();
