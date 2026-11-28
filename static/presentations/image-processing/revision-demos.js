(() => {
'use strict';
const scenes=new Set(['channel-arithmetic','median-filter','edge-kernel']);
function channels(s,gains){return {...s,a:Uint8Array.from(s.a,(v,i)=>Math.trunc(Math.max(0,Math.min(255,Math.fround(v*gains[i%3])))))};}
function noise(s,density){return {...s,a:Uint8Array.from(s.a,(v,i)=>{const p=Math.floor(i/s.c);let h=p+123456789;h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);const u=((h^(h>>>16))>>>0)/4294967296;return u<density/2?0:u<density?255:v;})};}
function local(s,size,median){const r=(size-1)/2,a=new Uint8Array(s.a.length),values=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)for(let c=0;c<s.c;c++){values.length=0;let sum=0;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const v=s.a[(Math.max(0,Math.min(s.h-1,y+dy))*s.w+Math.max(0,Math.min(s.w-1,x+dx)))*s.c+c];values.push(v);sum+=v;}a[(y*s.w+x)*s.c+c]=median?values.sort((a,b)=>a-b)[(values.length-1)/2]:Math.round(sum/values.length);}return {...s,a};}
function sobel(s,axis){const kx=[-1,0,1,-2,0,2,-1,0,1],kernel=axis==='x'?kx:kx.map((_,i)=>kx[(i%3)*3+Math.floor(i/3)]),raw=new Float32Array(s.w*s.h);for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){let sum=0;for(let j=0;j<3;j++)for(let i=0;i<3;i++)sum+=kernel[j*3+i]*s.a[Math.max(0,Math.min(s.h-1,y+j-1))*s.w+Math.max(0,Math.min(s.w-1,x+i-1))];raw[y*s.w+x]=sum;}return {...s,kernel,raw,a:Uint8Array.from(raw,v=>Math.min(255,Math.abs(v)/4))};}
function init(root){
 const source=window.ImageLab.source,scene=root.dataset.scene,c=root.querySelector('canvas'),g=c.getContext('2d'),controls=root.querySelector('.lab-controls'),out=root.querySelector('output');
 c.width=900;c.height=scene==='median-filter'?730:610;const s=source(scene==='channel-arithmetic'?'cat':'catGray'),state={};let draw=()=>{};
 const text=(v,x,y,size=25,color='#172c35')=>{g.font=`${size}px "Avenir Next",Arial,sans-serif`;g.fillStyle=color;g.textAlign='center';g.fillText(String(v),x,y);};
 const clear=()=>{g.fillStyle='#faf9f5';g.fillRect(0,0,c.width,c.height);};
 function image(s,x,y,w,h,label){const cv=document.createElement('canvas');cv.width=s.w;cv.height=s.h;const ctx=cv.getContext('2d'),im=ctx.createImageData(s.w,s.h);for(let p=0;p<s.w*s.h;p++){for(let k=0;k<3;k++)im.data[p*4+k]=s.a[p*s.c+(s.c===1?0:k)];im.data[p*4+3]=255;}ctx.putImageData(im,0,0);const q=Math.min(w/s.w,h/s.h);g.drawImage(cv,x+(w-s.w*q)/2,y+(h-s.h*q)/2,s.w*q,s.h*q);text(label,x+w/2,y+h+30,25,'#526771');}
 function range(key,label,min,max,value,step){state[key]=value;const l=document.createElement('label'),r=document.createElement('input'),v=document.createElement('span');r.type='range';r.min=min;r.max=max;r.value=value;r.step=step;r.dataset.key=key;r.setAttribute('aria-label',label);const format=n=>scene==='channel-arithmetic'?Number(n).toFixed(2):String(n);v.textContent=format(value);l.append(label+' ',r,v);controls.append(l);r.oninput=()=>{state[key]=+r.value;v.textContent=format(r.value);draw();};return r;}
 if(scene==='channel-arithmetic'){
  const inputs=['R','G','B'].map((k,i)=>range(k,k,0,2,[1,.7,1.5][i],.05));
  const reset=document.createElement('button');reset.textContent='Без коррекции';reset.onclick=()=>inputs.forEach(r=>{r.value=1;r.oninput();});controls.append(reset);
  draw=()=>{clear();const gains=['R','G','B'].map(k=>state[k]),result=channels(s,gains);image(s,0,10,430,310,'Исходное');image(result,470,10,430,310,'После коррекции');gains.forEach((v,i)=>text(`${'RGB'[i]}′ = ${v.toFixed(2)} × ${'RGB'[i]}`,150+i*300,430,32,'#087e88'));const p=(100*s.w+120)*3;const before=[...s.a.slice(p,p+3)],after=[...result.a.slice(p,p+3)];text(`Пиксель [${before.join(', ')}] → [${after.join(', ')}]`,450,515,27);text('float → отдельный коэффициент каждого канала → clip → uint8',450,574,22,'#526771');root.result=result;out.textContent=`R × ${state.R} · G × ${state.G} · B × ${state.B}`;};
 }else if(scene==='median-filter'){
  range('density','Доля шума',0,.2,.08,.01);range('size','Окно',3,7,3,2);
  draw=()=>{clear();const noisy=noise(s,state.density),mean=local(noisy,state.size,false),median=local(noisy,state.size,true);[s,noisy,mean,median].forEach((a,i)=>image(a,(i%2)*465,Math.floor(i/2)*355,435,290,['Исходное','Шум «соль и перец»','Среднее','Медиана'][i]));const mae=a=>a.a.reduce((sum,v,i)=>sum+Math.abs(v-s.a[i]),0)/s.a.length;root.result={noisy,mean,median,mae:{noisy:mae(noisy),mean:mae(mean),median:mae(median)}};out.textContent=`Окно ${state.size} × ${state.size} · средняя абсолютная ошибка: шум ${mae(noisy).toFixed(1)}, среднее ${mae(mean).toFixed(1)}, медиана ${mae(median).toFixed(1)}`;};
 }else{
  state.axis='x';const sel=document.createElement('select');sel.dataset.key='axis';sel.setAttribute('aria-label','Направление ядра Собеля');for(const [value,label]of [['x','Kₓ — вертикальные границы'],['y','Kᵧ — горизонтальные границы']]){const o=document.createElement('option');o.value=value;o.textContent=label;sel.append(o);}sel.onchange=()=>{state.axis=sel.value;draw();};controls.append(sel);
  draw=()=>{clear();const result=sobel(s,state.axis);image(s,0,0,430,300,'Исходное');image(result,470,0,430,300,'Модуль отклика / 4');result.kernel.forEach((v,i)=>{const x=80+(i%3)*58,y=390+Math.floor(i/3)*58;g.fillStyle=v===0?'#edf1ee':v<0?'#f3e8e2':'#dceceb';g.fillRect(x,y,54,54);text(v,x+27,y+36,30);});text(`K${state.axis==='x'?'ₓ':'ᵧ'}`,45,490,32,'#087e88');text('Сумма коэффициентов = 0',575,440,27);text('Однородная область → 0',575,492,27);text('Резкий переход → большой |отклик|',575,544,24,'#087e88');root.result=result;out.textContent='Отрицательные значения сохраняем в float; модуль берём только для визуализации.';};
 }
 root.state=state;root.draw=draw;draw();root.dataset.ready='true';
}
window.ImageRevision={scenes,channels,noise,local,sobel,init};
})();
