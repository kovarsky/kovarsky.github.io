(() => {
'use strict';
const D=window.PCA_MATH_DATA,ink='#172c35',muted='#526771',teal='#087e88',orange='#c46039',purple='#7960ae',grid='#d7dfdc';
const fmt=(x,n=2)=>(Math.abs(x)<1e-9?0:x).toLocaleString('ru-RU',{maximumFractionDigits:n});
const dot=(a,b)=>a.reduce((s,v,j)=>s+v*b[j],0);
const mean=points=>points[0].map((_,j)=>points.reduce((s,p)=>s+p[j],0)/points.length);
function stats(points){const m=mean(points),variances=m.map((_,j)=>points.reduce((s,p)=>s+(p[j]-m[j])**2,0)/points.length),spread=points.reduce((s,p)=>s+p.reduce((v,x,j)=>v+(x-m[j])**2,0),0)/points.length;return {mean:m,variances,spread};}
const base=[[-2],[-1],[0],[1],[2]],clouds=[base,D.points,D.spatial.points],shifts=[[2],[1,.6],[.6,.6,.8]];
const initial=clouds.map((points,i)=>points.map(p=>p.map((x,j)=>x+shifts[i][j]))),centers=initial.map(mean);
const colors={data:teal,center:orange,distance:purple};
function text(c,s,x,y,size=23,color=ink,align='center'){c.fillStyle=color;c.font=`${size}px "Avenir Next",Arial`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function line(c,a,b,color=grid,w=1,dash=[]){c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dash);c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([]);}
function point(c,p,color=teal,r=2){c.beginPath();c.fillStyle=color;c.arc(...p,r,0,2*Math.PI);c.fill();}
function clear(c){c.clearRect(0,0,c.canvas.width,c.canvas.height);}
function math(el,s){katex.render(s,el,{displayMode:true,throwOnError:true});}
const basis=[[Math.cos(.6),0,-Math.sin(.6)],[-Math.sin(.6)*Math.sin(.4),Math.cos(.4),-Math.cos(.6)*Math.sin(.4)]];
function view(dim,cx,cy,scale){return p=>[cx+scale*(dim===3?dot(basis[0],p):p[0]),cy-scale*(dim===3?dot(basis[1],p):dim===2?p[1]:0)];}
function axes(c,dim,to,limit=4.5){for(let j=0;j<dim;j++){const a=Array(dim).fill(0),b=[...a];const extent=Array.isArray(limit)?limit[j]:limit;a[j]=-extent;b[j]=extent;line(c,to(a),to(b),'#adbdba',1.3);text(c,['x','y','z'][j],...to(b.map(x=>x*1.07)),19,muted);}text(c,'0',to(Array(dim).fill(0))[0]-9,to(Array(dim).fill(0))[1]+16,17,muted);}
function cloud(c,points,to){c.globalAlpha=.35;points.forEach(p=>point(c,to(p),teal,1.3));c.globalAlpha=1;}
function rotation(angle){const a=angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-Math.sin(a),Math.cos(a)],projected=D.points.map(p=>[dot(p,u),dot(p,v)]);return {...stats(projected),u,v,points:projected};}
function spatial(root,c){
 const source=initial[2],original=stats(source),selected=D.example,axisColors=[teal,purple,orange];
 const state={step:0,progress:0,animating:false};root.state=state;
 function render(){clear(c);const points=source.map(p=>p.map((v,j)=>v-state.progress*original.mean[j])),s=stats(points),to=view(3,420,245,65),m=s.mean,p=points[selected];
  for(let j=0;j<3;j++){const a=[0,0,0],b=[0,0,0];a[j]=-3.5;b[j]=3.5;line(c,to(a),to(b),axisColors[j],1.5);text(c,['x','y','z'][j],...to(b.map(v=>v*1.07)),24,axisColors[j]);}
  cloud(c,points,to);point(c,to(m),orange,7);text(c,'x̄',to(m)[0]-18,to(m)[1]+20,25,orange);
  if(state.step>=2){point(c,to(p),teal,7);line(c,to(m),to(p),ink,2.7);text(c,'xᵢ',to(p)[0]+16,to(p)[1]-12,25,ink);let prev=[...m];for(let j=0;j<3;j++){let next=[...prev];next[j]=p[j];line(c,to(prev),to(next),axisColors[j],2.7,[5,3]);const middle=to(prev.map((v,k)=>(v+next[k])/2));text(c,['Δx','Δy','Δz'][j],middle[0]+(j?18:0),middle[1]+(j?0:18),21,axisColors[j]);prev=next;}}
  const panel=root.querySelector('.spread-spatial-explanation');panel.replaceChildren();const para=(text,cls='')=>{let e=document.createElement('p');e.className=cls;e.textContent=text;panel.append(e);return e;},eq=tex=>{let e=document.createElement('div');e.className='formula';panel.append(e);math(e,tex);};
  para('Выборочное среднее x̄ = ('+s.mean.map(v=>fmt(v,2)).join('; ')+')');
  if(state.step>=1){s.variances.forEach((v,j)=>{para(`Varₙ(${['x','y','z'][j]}) = ${fmt(v,3)}`).style.color=axisColors[j];});}
  if(state.step>=2){para('Общий разброс (total variance) — средний квадрат расстояния до центра.');eq(String.raw`D=\frac1n\sum_{i=1}^{n}\|\mathbf x_i-\bar{\mathbf x}\|_2^2`);}
  if(state.step>=3){eq(String.raw`D=\operatorname{Var}_n(x)+\operatorname{Var}_n(y)+\operatorname{Var}_n(z)`);para('D = '+fmt(s.spread,3),'spread-spatial-total');para('Общий разброс — сумма дисперсий по всем координатам.','spread-spatial-conclusion');}
  const next=root.querySelector('[data-next]');next.textContent=['Дисперсии координат','Расстояние до центра','Теорема Пифагора','Сумма дисперсий'][state.step];next.disabled=state.step===3;root.querySelector('[data-center]').disabled=state.animating||state.progress===1;
  root.querySelector('.spread-center-status').textContent=state.progress===1?'После центрирования x̄ᶜ = (0; 0; 0). Дисперсии и D прежние.':state.animating?'Вычитаем среднее из каждой точки…':'Один и тот же набор точек на всех шагах.';
  root.result={...s,points,source,progress:state.progress,step:state.step,selected,delta:p.map((v,j)=>v-m[j])};
 }
 function animate(){if(state.animating||state.progress===1)return;const start=performance.now(),from=state.progress;state.animating=true;function frame(now){const t=Math.min(1,(now-start)/900);state.progress=from+(1-from)*t*t*(3-2*t);state.animating=t<1;render();if(state.animating)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
 root.querySelector('[data-next]').onclick=()=>{state.step=Math.min(3,state.step+1);render();};root.querySelector('[data-center]').onclick=animate;root.querySelector('[data-reset]').onclick=()=>{if(state.animating)return;state.step=0;state.progress=0;render();};render();
}
function covarianceExamples(){let seed=42;const uniform=()=>{seed=(1664525*seed+1013904223)>>>0;return(seed+.5)/4294967296;},normal=()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform()),normalize=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length,b=a.map(v=>v-m),scale=Math.sqrt(b.reduce((s,v)=>s+v*v,0)/a.length);return b.map(v=>v/scale);};
 const x=normalize(Array.from({length:180},normal));let y=normalize(Array.from({length:180},normal));const cross=x.reduce((s,v,i)=>s+v*y[i],0)/x.length;y=normalize(y.map((v,i)=>v-cross*x[i]));
 return [.85,0,-.85].map(r=>{const points=x.map((v,i)=>[v,r*v+Math.sqrt(1-r*r)*y[i]]),s=stats(points),cov=points.reduce((sum,p)=>sum+(p[0]-s.mean[0])*(p[1]-s.mean[1]),0)/points.length;return {points,...s,cov};});
}
const covarianceData=covarianceExamples();
function covariance(root,c){const state={step:0};root.state=state;
 function render(){const matrix=state.step===2;root.querySelector('.covariance-clouds').hidden=matrix;root.querySelector('.covariance-matrix').hidden=!matrix;
  if(!matrix){clear(c);covarianceData.forEach((data,j)=>{const cx=240+j*485,to=view(2,cx,138,33);for(let i=-3;i<=3;i++){line(c,to([i,-3]),to([i,3]),grid);line(c,to([-3,i]),to([3,i]),grid);}line(c,to([-3.4,0]),to([3.4,0]),teal,1.8);line(c,to([0,-3.4]),to([0,3.4]),purple,1.8);text(c,'x',...to([3.7,0]),20,teal);text(c,'y',...to([.4,2.5]),20,purple);c.globalAlpha=.6;data.points.forEach(p=>point(c,to(p),ink,2.2));c.globalAlpha=1;
   text(c,'μ = ('+data.mean.map(v=>fmt(v)).join('; ')+') · Var(x) = '+fmt(data.variances[0])+' · Var(y) = '+fmt(data.variances[1]),cx,268,20,muted);if(state.step===1)text(c,'Cov(x, y) = '+fmt(data.cov,2),cx,25,24,[teal,muted,orange][j]);});
   const pane=root.querySelector('.covariance-definition');pane.replaceChildren();if(state.step===1){const p=document.createElement('p');p.textContent='Ковариация характеризует совместную изменчивость двух признаков.';pane.append(p);const eq=document.createElement('div');pane.append(eq);math(eq,String.raw`\operatorname{Cov}(x,y)=\frac1n\sum_i(x_i-\bar x)(y_i-\bar y)`);const signs=document.createElement('div');signs.className='covariance-signs';['Положительная: отклонения чаще одного знака.','Около нуля: нет выраженной линейной совместной изменчивости.','Отрицательная: отклонения чаще разных знаков.'].forEach(t=>{let p=document.createElement('p');p.textContent=t;signs.append(p);});pane.append(signs);}}
  if(matrix){const axes=['x','y','z'],colors=[teal,purple,orange],cell=(i,j,numeric=false)=>String.raw`\color{${i===j?colors[i]:muted}}{${numeric?fmt(D.spatial.covariance[i][j],3).replace(',','{,}'):i===j?`\\operatorname{Var}(${axes[i]})`:`\\operatorname{Cov}(${axes[i]},${axes[j]})`}}`;
   for(const [selector,numeric] of [['.covariance-symbolic',false],['.covariance-numeric',true]]){const el=root.querySelector(selector);el.replaceChildren();const heading=document.createElement('p');heading.textContent=numeric?'Матрица того же 3D-облака рыбы':'От двух признаков к трём';el.append(heading);const eq=document.createElement('div');el.append(eq);math(eq,String.raw`C=\begin{pmatrix}${axes.map((_,i)=>axes.map((_,j)=>cell(i,j,numeric)).join('&')).join('\\\\')}\end{pmatrix}`);const caption=document.createElement('p');caption.textContent=numeric?'Все значения рассчитаны по 3000 точкам.':'На диагонали — дисперсии; вне диагонали — попарные ковариации.';el.append(caption);}}
  root.querySelector('.covariance-conclusion').textContent=matrix?'Ковариационная матрица описывает разброс данных и линейные связи между координатами.':state.step===1?'Нулевая ковариация не означает независимость признаков.':'Одних дисперсий недостаточно, чтобы описать форму облака.';
  const next=root.querySelector('[data-next]');next.disabled=matrix;next.textContent=['Показать ковариацию','Ковариационная матрица','Матрица показана'][state.step];root.result={step:state.step,examples:covarianceData,fishCovariance:D.spatial.covariance};
 }
 root.querySelector('[data-next]').onclick=()=>{state.step=Math.min(2,state.step+1);render();};root.querySelector('[data-reset]').onclick=()=>{state.step=0;render();};render();
}
window.SpreadLab={stats,rotation,initial,centers,clouds,covarianceData};
for(const root of document.querySelectorAll('[data-spread]')){
 const mode=root.dataset.spread,canvas=root.querySelector('canvas'),c=canvas.getContext('2d');
 if(mode==='spatial'){spatial(root,c);
 }else if(mode==='covariance'){covariance(root,c);
 }else if(mode==='mean'){
  const state={progress:0,animating:false};root.state=state;
  function render(){clear(c);const current=initial.map((points,i)=>points.map(p=>p.map((v,j)=>v-state.progress*centers[i][j]))),means=current.map(mean);
   current.forEach((points,j)=>{const dim=j+1,cx=235+j*490,to=view(dim,cx,dim===1?153:165,34);text(c,`${dim}D`,cx-150,25,27,teal);axes(c,dim,to,dim===1?4.5:dim===2?[5,3.3]:[4,3.3,4]);if(dim===1){for(let i=-4;i<=4;i++){line(c,to([i]).map((v,k)=>v+(k===1?-5:0)),to([i]).map((v,k)=>v+(k===1?5:0)),muted);if(i!==0)text(c,''+i,to([i])[0],183,17,muted);}points.forEach(p=>point(c,to(p),teal,5));}else cloud(c,points,to);
    const m=means[j];if(dim===2){line(c,to(m),to([m[0],0]),orange,1.8,[5,4]);line(c,to(m),to([0,m[1]]),orange,1.8,[5,4]);}if(dim===3){let q=[...m];for(let k=2;k>=0;k--){let next=[...q];next[k]=0;line(c,to(q),to(next),orange,1.8,[5,4]);q=next;}}
    point(c,to(m),orange,8);text(c,'μ',to(m)[0]+18,to(m)[1]-17,24,orange);text(c,'Центр: '+(dim>1?'(':'')+m.map(v=>fmt(v)).join('; ')+(dim>1?')':''),cx,295,24,orange);
   });root.querySelector('.spread-center-status').textContent=state.progress===1?'После центрирования: μ′ = 0 во всех трёх случаях.':state.animating?'Вычитаем среднее из каждой точки…':'Оранжевая точка — среднее; бирюзовые точки — данные.';
   root.result={clouds:current,means,progress:state.progress};
  }
  function animate(target){if(state.animating||state.progress===target)return;const start=performance.now(),from=state.progress,duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1000;state.animating=true;root.querySelectorAll('button').forEach(b=>b.disabled=true);
   function frame(now){const t=duration?Math.min(1,(now-start)/duration):1,e=t*t*(3-2*t);state.progress=from+(target-from)*e;if(t===1){state.progress=target;state.animating=false;root.querySelectorAll('button').forEach(b=>b.disabled=false);}render();if(t<1)requestAnimationFrame(frame);}requestAnimationFrame(frame);
  }
  root.querySelector('[data-center]').onclick=()=>animate(1);root.querySelector('[data-reset]').onclick=()=>animate(0);render();
 }else if(mode==='variance'){
  const state={scale:1,step:0};root.state=state;
  function render(){clear(c);const values=[-4,-2,0,2,4].map(x=>x*state.scale),s=stats(values.map(x=>[x])),squares=values.map(x=>(x-s.mean[0])**2),P=x=>[400+x*31,93];
   text(c,'Пять точек: измеряем отклонения от μ',400,25,25);line(c,P(-7),P(7),muted,1.5);for(let x=-6;x<=6;x+=2){line(c,[P(x)[0],88],[P(x)[0],98],muted);text(c,''+x,P(x)[0],123,17,muted);}values.forEach(x=>point(c,P(x),teal,6));point(c,P(s.mean[0]),orange,8);text(c,'μ = '+fmt(s.mean[0]),400,64,23,orange);
   values.forEach((x,i)=>{let cx=90+i*155,side=Math.abs(x-s.mean[0])*20,left=cx-side/2,y=340;if(state.step>=1){c.fillStyle='#087e8826';c.fillRect(left,y-side,side,side);c.strokeStyle=teal;c.lineWidth=2;c.strokeRect(left,y-side,side,side);if(side>20)text(c,fmt(squares[i]),cx,y-side/2,23,teal);}
    const a=[x<0?left:left+side,y+12],b=[x<0?left+side:left,y+12];line(c,a,b,purple,3);point(c,a,teal,5);point(c,b,orange,5);text(c,`xᵢ = ${fmt(x)}`,cx,178,22);text(c,`|xᵢ − μ| = ${fmt(Math.abs(x))}`,cx,385,20,purple);
   });text(c,state.step===0?'Отрезки — расстояния до среднего':'Площади квадратов — квадраты отклонений',400,422,21,muted);
   const comparisons=[[-2,-1,0,1,2],[-4,-2,0,2,4],[-6,-3,0,3,6]];const computed=[];
   comparisons.forEach((values,j)=>{let cy=78+j*140,to=x=>[1160+x*31,cy];line(c,to(-7),to(7),muted,1.5);for(let x=-6;x<=6;x+=2){line(c,[to(x)[0],cy-5],[to(x)[0],cy+5],muted);text(c,''+x,to(x)[0],cy+24,16,muted);}values.forEach(x=>point(c,to(x),teal,5));point(c,to(0),orange,7);const comparison=stats(values.map(x=>[x])),variance=comparison.spread;computed.push(variance);text(c,`μ = ${fmt(comparison.mean[0])} · Var = ${fmt(variance)} · ${['малый','средний','большой'][j]} разброс`,1160,cy+55,24,teal);});
   const f=x=>fmt(x,3).replace(',','{,}');let tex=String.raw`\mu=${f(s.mean[0])},\qquad\sum_i(x_i-\mu)=0`;
   if(state.step===1)tex=String.raw`(x_i-\mu)^2:\quad ${squares.map(f).join(String.raw`,\; `)}`;
   if(state.step===2)tex=String.raw`\operatorname{Var}(x)=\frac{${squares.map(f).join('+')}}{${values.length}}=${f(s.spread)}`;
   math(root.querySelector('.spread-variance-equation'),tex);root.querySelector('input').value=state.scale;root.querySelector('.lab-controls output').textContent=fmt(state.scale)+'×';const next=root.querySelector('[data-next]');next.textContent=['Показать квадраты','Посчитать дисперсию','Дисперсия вычислена'][state.step];next.disabled=state.step===2;root.result={values,squares,mean:s.mean[0],variance:s.spread,comparisons:computed,step:state.step};
  }
  root.querySelector('[data-next]').onclick=()=>{state.step=Math.min(2,state.step+1);render();};root.querySelector('[data-reset]').onclick=()=>{state.step=0;state.scale=1;render();};root.querySelector('input').oninput=e=>{state.scale=+e.target.value;render();};render();
 }else{
  const chosen=D.example,selected=[[D.points[chosen][0]],D.points[chosen],D.spatial.points[chosen]],datasets=[D.points.map(p=>[p[0]]),D.points,D.spatial.points];
  const identities=[];selected.forEach((p,j)=>{const dim=j+1,to=view(dim,235+j*490,133,dim===1?38:29),m=mean(datasets[j]),delta=p.map((v,k)=>v-m[k]);text(c,`${dim}D`,85+j*490,20,25,teal);axes(c,dim,to,dim===1?4.2:dim===2?[4.2,3.3]:[4.2,3.3,4.2]);cloud(c,datasets[j],to);point(c,to(m),orange,6);point(c,to(p),teal,6);line(c,to(m),to(p),purple,2.7);
   if(dim>1){let previous=[...m];for(let k=0;k<dim;k++){let next=[...previous];next[k]=p[k];line(c,to(previous),to(next),orange,2,[5,3]);const middle=previous.map((v,i)=>(v+next[i])/2),screen=to(middle);text(c,['Δx','Δy','Δz'][k],screen[0]+(k===0?0:14),screen[1]+(k===0?15:0),18,orange);previous=next;}}
   if(dim===2){const foot=[p[0],m[1]],z=0.16,sgn=Math.sign(delta[1]);line(c,to([foot[0]-z,foot[1]]),to([foot[0]-z,foot[1]+sgn*z]),orange,1.5);line(c,to([foot[0]-z,foot[1]+sgn*z]),to([foot[0],foot[1]+sgn*z]),orange,1.5);}
   identities.push({point:p,center:m,delta,squared:dot(delta,delta)});
  });
  const cv=root.querySelector('.spread-rotate'),cc=cv.getContext('2d');root.state={angle:0};
  function render(){clear(cc);const r=rotation(root.state.angle),to=view(2,290,112,29);cloud(cc,D.points,to);const axisColors=[teal,purple];[r.u,r.v].forEach((v,j)=>{line(cc,to(v.map(x=>-x*2.9)),to(v.map(x=>x*2.9)),axisColors[j],2);text(cc,'u'+(j+1),...to(v.map(x=>x*3.3)),21,axisColors[j]);});point(cc,to([0,0]),orange,6);text(cc,'Рыба неподвижна — вращаются только оси',300,202,18,muted);
   const bar=root.querySelector('.spread-total-bar');bar.children[0].style.width=100*r.variances[0]/r.spread+'%';bar.children[1].style.width=100*r.variances[1]/r.spread+'%';root.querySelector('.spread-total-values').innerHTML=`<span>Var(u₁) = ${fmt(r.variances[0],3)}</span><em>Var(u₂) = ${fmt(r.variances[1],3)}</em><b>D = ${fmt(r.spread,3)}</b>`;root.querySelector('output').textContent=root.state.angle+'°';root.result={...r,identities,source:D.points};
  }
  root.querySelector('input').oninput=e=>{root.state.angle=+e.target.value;render();};render();
 }
 root.querySelector('.lab-controls').onkeydown=e=>e.stopPropagation();root.dataset.ready='true';
}
})();
