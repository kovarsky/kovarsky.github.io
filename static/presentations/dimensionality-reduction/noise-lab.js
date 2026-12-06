(() => {
'use strict';
const D=window.DIGITS_LAB_DATA,N=window.NOISE_LAB_DATA;
const {txt,clean,line,raster}=window.DigitsLab.draw,{pct,num}=window.DigitsLab.format;
const ink='#172c35',muted='#526771',teal='#087e88',orange='#c46039',purple='#7960ae';
const originals=D.selected_indices.slice(0,5).map(i=>D.images[i]);
function noisy(label,sigma,noise=N.noise){return originals[label].map((x,j)=>x+sigma*noise[label][j]);}
function restored(label,k){return D.mean.map((m,j)=>m+N.noisy_scores[label].slice(0,k).reduce((sum,z,i)=>sum+z*D.components[i][j],0));}
function gaussian(seed){let a=seed>>>0;function uniform(){a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}return()=>Math.sqrt(-2*Math.log(1-uniform()))*Math.cos(2*Math.PI*uniform());}
function chart(c,{x,y,w,h,series,ymax=1,baseline,mark,minimum=false,percent=false}){
 const px=k=>x+k/64*w,py=v=>y+h-v/ymax*h;
 for(let t=0;t<=4;t++){let v=ymax*t/4;line(c,x,py(v),x+w,py(v));txt(c,percent?pct(v,0):num(v,0),x-12,py(v)+6,18,muted,'right');}
 for(const k of [0,10,20,30,40,50,64])txt(c,''+k,px(k),y+h+26,18,muted,'center');
 c.setLineDash([7,5]);line(c,x,py(baseline),x+w,py(baseline),muted,2);c.setLineDash([]);
 for(const {values,color} of series){c.beginPath();c.strokeStyle=color;c.lineWidth=3;let started=false;values.forEach((v,k)=>{if(v===null)return;if(!started){c.moveTo(px(k),py(v));started=true;}else c.lineTo(px(k),py(v));});c.stroke();}
 if(mark!==undefined){line(c,px(mark),y,px(mark),y+h,purple,1.5);for(const {values,color} of series){c.beginPath();c.fillStyle=color;c.arc(px(mark),py(values[mark]),5,0,Math.PI*2);c.fill();}}
 if(minimum){let k=N.min_k,v=N.noisy_errors[k];c.strokeStyle=orange;c.lineWidth=2;c.beginPath();c.arc(px(k),py(v),7,0,Math.PI*2);c.stroke();txt(c,`Минимум: k = ${k}, MSE = ${num(v)}`,px(k)+18,y+14,20,orange);}
}
function legend(c,items,x,y,gap){items.forEach(([label,color,dashed],i)=>{if(dashed)c.setLineDash([6,4]);line(c,x+i*gap,y-6,x+i*gap+25,y-6,color,3);c.setLineDash([]);txt(c,label,x+i*gap+34,y,18,color);});}
function geometry(c){const G=N.geometry,px=x=>270+x*45,py=y=>130-y*45;txt(c,'Схема: шум поперёк PC1 уходит, вдоль — остаётся',5,23,22);line(c,px(-3.9*G.axis[0]),py(-3.9*G.axis[1]),px(3.9*G.axis[0]),py(3.9*G.axis[1]),teal,2);
 for(let i=0;i<9;i++){let p=G.clean[i];for(let a of [-.08,.08]){c.beginPath();c.fillStyle=teal;c.globalAlpha=.35;c.arc(px(p[0]-G.axis[1]*a),py(p[1]+G.axis[0]*a),3,0,Math.PI*2);c.fill();}c.globalAlpha=1;}
 for(const i of [1,3,5,7]){let p=G.clean[i],q=p.map((v,j)=>v+G.noise[i][j]),z=q.reduce((s,v,j)=>s+v*G.axis[j],0),r=G.axis.map(v=>v*z);line(c,px(p[0]),py(p[1]),px(q[0]),py(q[1]),orange,1.5);c.setLineDash([4,3]);line(c,px(q[0]),py(q[1]),px(r[0]),py(r[1]),purple,1.5);c.setLineDash([]);for(const [v,color] of [[p,teal],[q,orange],[r,purple]]){c.beginPath();c.fillStyle=color;c.arc(px(v[0]),py(v[1]),4.5,0,Math.PI*2);c.fill();}}
 txt(c,'PC1',450,60,18,teal);legend(c,[['Чистые',teal],['С шумом',orange],['Проекция',purple]],10,232,175);
}
window.NoiseLab={data:N,noisy,restored};
for(const root of document.querySelectorAll('[data-noise-lab]')){
 const mode=root.dataset.noiseLab,canvas=root.querySelector('canvas'),c=canvas.getContext('2d');
 const state={sigma:4,k:15,noise:N.noise,realization:0};root.state=state;
 function noise(){clean(c);const levels=[0,2,4,8,state.sigma],names=['Оригинал','Слабый шум','Умеренный шум','Сильный шум','Ползунок'];
 levels.forEach((sigma,j)=>{const x=120+j*265;txt(c,names[j],x+40,26,23,j===4?purple:ink,'center');txt(c,`σ = ${num(sigma,1)}`,x+40,53,20,muted,'center');for(let label=0;label<5;label++)raster(c,noisy(label,sigma,state.noise),x,72+label*90,80);});
 root.querySelector('.lab-controls output').textContent=num(state.sigma,1);
 root.querySelector('.noise-realization').textContent=state.realization===0?'Шум эксперимента: seed 42. Ползунок меняет только амплитуду; следующие слайды используют σ = 4.':`Новая реализация №${state.realization}: ползунок меняет только амплитуду. Графики далее используют исходный шум эксперимента (seed 42).`;
 root.result={sigma:state.sigma,realization:state.realization,images:originals.map((_,i)=>noisy(i,state.sigma,state.noise))};}
 function filter(){clean(c);geometry(c);txt(c,'MSE на пиксель относительно чистого оригинала',730,23,22);let ymax=Math.ceil(Math.max(...N.clean_errors,...N.noisy_errors)/5)*5;
 chart(c,{x:755,y:46,w:650,h:150,series:[{values:N.clean_errors,color:teal},{values:N.noisy_errors,color:orange}],ymax,baseline:N.baseline_error,mark:state.k,minimum:true});
 legend(c,[['Чистые',teal],['С шумом',orange],['Вход без PCA',muted,true]],750,250,195);
 const ks=[null,-1,5,15,30,64,state.k];ks.forEach((k,j)=>{let x=65+j*205;txt(c,k===null?'Оригинал':k===-1?'Шум σ = 4':j===6?`k = ${k}`:`${k} компонент`,x+24,287,21,j===6?purple:ink,'center');for(let label=0;label<5;label++)raster(c,k===null?originals[label]:k===-1?noisy(label,4):restored(label,k),x,300+label*47,44);});
 root.querySelector('.lab-controls output').textContent=state.k;
 root.querySelector('.noise-stat').textContent=`k = ${state.k}: MSE чистых ${num(N.clean_errors[state.k])} · с шумом ${num(N.noisy_errors[state.k])} · без PCA ${num(N.baseline_error)}`;
 root.result={k:state.k,clean_error:N.clean_errors[state.k],noisy_error:N.noisy_errors[state.k],reconstructed:originals.map((_,i)=>restored(i,state.k))};}
 function accuracy(){clean(c);let index=Math.round(state.sigma*2),values=[null,...N.accuracy[index]],base=N.baseline_accuracy[index],score=N.accuracy[index][29];txt(c,'Accuracy на test',75,28,25);
 chart(c,{x:75,y:53,w:850,h:305,series:[{values:[null,...D.results.map(r=>r.accuracy)],color:teal},{values,color:orange}],baseline:base,mark:30,percent:true});txt(c,'Количество главных компонент',500,420,22,muted,'center');
 txt(c,`Шум σ = ${num(state.sigma,1)}`,1195,50,25,muted,'center');txt(c,'Без PCA · 64 пикселя',1195,110,24,ink,'center');txt(c,pct(base),1195,162,43,muted,'center');txt(c,'PCA · 30 компонент',1195,235,24,ink,'center');txt(c,pct(score),1195,289,43,orange,'center');
 const diff=(score-base)*100;txt(c,`Разница ${diff>=0?'+':''}${num(diff)} п. п.`,1195,347,25,diff>=0?teal:orange,'center');
 legend(c,[['Чистые',teal],['С шумом',orange],['Шум без PCA',muted,true]],75,395,255);
 root.querySelector('.lab-controls output').textContent=num(state.sigma,1);
 root.querySelector('.noise-stat').textContent=state.sigma===4?'30 вместо 64 признаков: влияние PCA на устойчивость зависит от уровня шума и числа компонент.':`σ = ${num(state.sigma,1)} · 30 вместо 64 признаков · изменение Accuracy: ${diff>=0?'+':''}${num(diff)} п. п.`;
 root.result={sigma:state.sigma,clean:D.results.map(r=>r.accuracy),noisy:N.accuracy[index],baseline:base,accuracy30:score};}
 const draw={noise,filter,accuracy}[mode];
 root.querySelector('[data-sigma]')?.addEventListener('input',e=>{state.sigma=+e.target.value;draw();});
 root.querySelector('[data-k]')?.addEventListener('input',e=>{state.k=+e.target.value;draw();});
 if(mode==='noise'){
 root.querySelector('[data-new-noise]').onclick=()=>{state.realization++;const rand=gaussian(42+state.realization);state.noise=originals.map(row=>row.map(()=>rand()));draw();};
 root.querySelector('[data-reset-noise]').onclick=()=>{state.realization=0;state.noise=N.noise;draw();};
 }
 if(mode==='accuracy')root.querySelector('[data-example]').onclick=()=>{state.sigma=4;root.querySelector('[data-sigma]').value=4;draw();};
 draw();root.dataset.ready='true';
}
})();
