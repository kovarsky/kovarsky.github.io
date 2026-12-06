(() => {
'use strict';
const N=NEIGHBOR_LESSON_DATA,W=MANIFOLD_DATA.swiss,H=NonlinearStory.draw;
const {C,text,line,point,ring,words,fit,scatter,path,fmt,distance}=H,cloud=ManifoldLab.cloud;
const animationBounds=N.animation.frames.reduce((b,f)=>{f.coordinates.forEach(p=>p.forEach((v,j)=>{b[0][j]=Math.min(b[0][j],v);b[1][j]=Math.max(b[1][j],v);}));return b;},[[Infinity,Infinity],[-Infinity,-Infinity]]);
const animationFit=fit(animationBounds,[790,65,610,265]);
const palette=[C.teal,C.orange,'#7960ae'],red='#c43c40',blue='#242c70';
const shared={a:W.pair[0],ki:1,get b(){return ManifoldLab.shared.target;},set b(v){ManifoldLab.shared.target=v;}};
const graphs=W.states.map((g,k)=>{const a=Array.from({length:W.points.length},()=>[]);g.edges.forEach(([i,j],e)=>{const w=N.graphs[k].weights[e];a[i].push([j,w]);a[j].push([i,w]);});return a;});
const cache=new Map();
function shortest(ki,a){
 const key=ki+':'+a;if(cache.has(key))return cache.get(key);
 const n=W.points.length,d=Array(n).fill(Infinity),prev=Array(n).fill(-1),seen=new Uint8Array(n);d[a]=0;
 for(let t=0;t<n;t++){let u=-1,best=Infinity;for(let i=0;i<n;i++)if(!seen[i]&&d[i]<best){u=i;best=d[i];}if(u<0)break;seen[u]=1;for(const [v,w] of graphs[ki][u])if(best+w<d[v]){d[v]=best+w;prev[v]=u;}}
 const result={distances:d,pathTo(b){if(!Number.isFinite(d[b]))return [];const p=[];for(let v=b;v!==-1;v=prev[v])p.push(v);return p.reverse();}};
 if(cache.size>24)cache.clear();cache.set(key,result);return result;
}
const images=N.graphs.map(g=>{const im=new Image();im.src=g.heatmap;im.onload=()=>document.querySelectorAll('.neighbor-lesson').forEach(r=>r.render?.());return im;});
const button=(key,label)=>`<button data-action="${key}">${label}</button>`;
const kControl=()=>'<label>Соседей k <input type="range" min="0" max="2" step="1" value="1" data-k><span data-k-value>10</span></label>';
const pairControl=()=>['A','B'].map(n=>`<label>${n} <input type="number" min="0" max="799" value="${shared[n.toLowerCase()]}" data-pair="${n.toLowerCase()}" aria-label="Номер точки ${n}"></label>`).join('')+button('pair','Соседние витки');
const inBox=(p,b)=>p[0]>=b[0]&&p[0]<=b[0]+b[2]&&p[1]>=b[1]&&p[1]<=b[1]+b[3];
function mark(c,ps,ids=[shared.a,shared.b]){ids.forEach((i,j)=>{ring(c,ps[i],j?C.ink:C.orange,9);text(c,j?'B':'A',ps[i][0]+15,ps[i][1]-14,21,j?C.ink:C.orange);});}
function curve(c,box,sigma,denominator,xmax,ymax,d,p){
 const [x,y,w,h]=box,f=(dx,dy)=>[x+w*dx/xmax,y+h-h*dy/ymax];
 line(c,[x,y+h],[x+w,y+h],C.muted,1.3);line(c,[x,y+h],[x,y],C.muted,1.3);
 path(c,Array.from({length:181},(_,i)=>{const v=i/180*xmax;return f(v,Math.exp(-v*v/(2*sigma*sigma))/denominator);}),C.teal,3);
 for(let i=0;i<=4;i++){const xx=i*xmax/4;text(c,fmt(xx,2),x+i*w/4,y+h+20,17,C.muted);}
 text(c,'Расстояние',x+w/2,y+h+47,21,C.muted);text(c,'Сходство',x,y-22,21,C.muted,'left');text(c,fmt(ymax,2),x-12,y,16,C.muted,'right');
 if(d<=xmax){const q=f(d,p);line(c,[q[0],y+h],q,C.orange,1.5);point(c,q,C.orange,6);}
 return {xmax,ymax,d,p};
}
function forceAt(frame,i){
 const ys=frame.coordinates,n=ys.length,P=N.animation.joint_probabilities,at=[0,0],rep=[0,0];let Z=0;
 for(let a=0;a<n;a++)for(let b=0;b<a;b++)Z+=2/(1+distance(ys[a],ys[b])**2);
 for(let j=0;j<n;j++)if(j!==i){const t=1/(1+distance(ys[i],ys[j])**2);for(let z=0;z<2;z++){const delta=ys[i][z]-ys[j][z];at[z]-=4*P[i][j]*frame.exaggeration*t*delta;rep[z]+=4*t*t/Z*delta;}}
 return {attraction:at,repulsion:rep};
}
function arrow(c,p,v,col,scale){const q=[p[0]+v[0]*scale,p[1]-v[1]*scale],len=distance(p,q);if(len<.1)return;line(c,p,q,col,3);const a=Math.atan2(q[1]-p[1],q[0]-p[0]);path(c,[[q[0]-9*Math.cos(a-.45),q[1]-9*Math.sin(a-.45)],q,[q[0]-9*Math.cos(a+.45),q[1]-9*Math.sin(a+.45)]],col,3);}
for(const r of document.querySelectorAll('.neighbor-lesson')){
 const id=+r.dataset.lesson,cv=r.querySelector('canvas'),c=cv.getContext('2d'),ctl=r.querySelector('.lab-controls'),out=r.querySelector(':scope > output');
 const s=r.state={yaw:-.65,pitch:id===932?.35:1.05,step:0,selected:id===930?11:0,frame:0,playing:false,forces:false,seed:42,reveal:false};
 let hits=[],heatBox=null,drag=null,raf=0,last=0;
 if(id===920)ctl.innerHTML=button('prev','← Назад')+button('next','Следующий шаг →')+kControl()+button('view','Сброс вида');
 if(id===921||id===922)ctl.innerHTML=kControl()+pairControl();
 if(id===932)ctl.innerHTML=button('play','Запустить')+'<label>Итерация <input type="range" data-frame min="0" max="1000" step="10" value="0"><span data-iteration>0 / 1000</span></label>'+button('reset','Сброс')+'<label><input type="checkbox" data-forces> Силы для выбранной точки</label>';
 if(id===933)ctl.innerHTML='<label>random_state <select data-seed><option>0</option><option selected>42</option><option>99</option></select></label>'+button('reveal','Показать исходные данные');
 function heatmap(box){
  heatBox=box;const [x,y,w,h]=box,im=images[shared.ki],n=W.points.length;
  if(im.complete&&im.naturalWidth)c.drawImage(im,x,y,w,h);
  for(let i=0;i<n;i++){c.fillStyle=W.colors[i];c.fillRect(x+i*w/n,y-9,w/n+1,5);c.fillRect(x-9,y+i*h/n,5,h/n+1);}
  const xx=x+(shared.b+.5)*w/n,yy=y+(shared.a+.5)*h/n;
  c.save();c.strokeStyle='#c46039b0';c.lineWidth=1;c.setLineDash([4,3]);line(c,[x,yy],[x+w,yy],'#c46039b0');line(c,[xx,y],[xx,y+h],'#c46039b0');c.restore();c.strokeStyle=C.orange;c.lineWidth=2;c.strokeRect(xx-4,yy-4,8,8);
  text(c,`A = ${shared.a} · B = ${shared.b}`,x+w/2,y+h+24,20,C.orange);
  text(c,'Цвет = длина пути · серый = нет пути',x+w/2,y+h+53,18,C.muted);
  for(let i=0;i<100;i++){c.fillStyle=`rgb(${Math.round(246-238*i/99)},${Math.round(248-122*i/99)},${Math.round(244-108*i/99)})`;c.fillRect(x+35+i*(w-70)/100,y+h+74,(w-70)/100+1,10);}
  text(c,'0',x+22,y+h+79,15,C.muted,'right');text(c,fmt(N.heatmap_max,0),x+w-25,y+h+79,15,C.muted,'left');
 }
 function addCloud(points,box,options={}){const q=cloud(c,points,box,{...s,ki:shared.ki},options);hits.push({box,ps:q.ps,three:true});return q.ps;}
 function render(){
  c.fillStyle=C.paper;c.fillRect(0,0,cv.width,cv.height);hits=[];heatBox=null;let message='';
  if(id===920||id===921||id===922){
   const {a,b,ki}=shared,g=W.states[ki],sol=shortest(ki,a),route=sol.pathTo(b),direct=distance(W.points[a],W.points[b]),geodesic=sol.distances[b];
   const warning=g.components>1?`Граф несвязен: ${g.components} компоненты. Между ними нет пути.`:g.shortcuts?`${g.shortcuts} рёбер соединяют разные витки: появляются короткие пути.`:'Связный граф без рёбер между витками приближает геометрию поверхности.';
   if(id===920){
    const labels=['1. Исходные точки','2. Соседи выбранной точки','3. Полный граф соседей'];
    addCloud(W.points,[15,20,920,450],{anchor:a,local:s.step>=1,edges:s.step===2,edgeWidth:g.k===2?1.4:.7,edgeColor:(i,j)=>g.k===2?'#526771a0':Math.abs(W.t[i]-W.t[j])>Math.PI?'#c4603930':'#52677116'});
    text(c,labels[s.step],970,60,27,C.teal,'left');
    words(c,['Поверхность нам неизвестна. Есть только 800 точек в 3D.','Находим k ближайших точек по обычному расстоянию в 3D.','Повторяем для каждой точки. Оранжевым выделены связи точки A.'][s.step],970,118,445,26);
    text(c,`k = ${g.k}`,970,280,34,C.teal,'left');if(s.step===2)text(c,`Рёбер: ${g.edges.length}`,970,329,24,C.muted,'left');
    words(c,warning,970,385,445,23,g.components>1||g.shortcuts?C.orange:C.muted);
    message='Вращайте облако мышью. Щелчок по точке выбирает её окружение. Значения k: 2, 10, 80.';
   }else if(id===921){
    text(c,'Кратчайший путь по графу',415,26,26);text(c,'Матрица расстояний D',1170,26,26);
    addCloud(W.points,[15,50,800,330],{anchor:a,target:b,edges:true,pair:true,direct:true,directColor:red,route:true,path:route});heatmap([1005,65,320,320]);
    text(c,`По прямой: ${fmt(direct)}`,220,424,27,red);text(c,`По графу: ${fmt(geodesic)}`,610,424,27,blue);
    message=warning+' Выберите A и B по номеру или ячейку матрицы; щелчок по облаку — B, Shift + щелчок — A.';
   }else{
    ['Исходные данные','Матрица расстояний D','Новые координаты Isomap'].forEach((t,i)=>text(c,t,240+485*i,23,25));
    addCloud(W.points,[15,65,450,300],{anchor:a,target:b,pair:true,edges:true,route:true,path:route});heatmap([585,65,280,280]);
    if(g.embedding){const f=scatter(c,g.embedding,[1010,70,400,295],i=>W.colors[i],null,[],2);const ps=g.embedding.map(f);line(c,ps[a],ps[b],blue,3);mark(c,ps);hits.push({box:[1010,70,400,295],ps,three:false});text(c,`На карте: ${fmt(distance(g.embedding[a],g.embedding[b]))}`,1210,410,24,blue);}
    else{words(c,'Общая карта не строится',1040,165,350,29,C.orange);words(c,'Нет расстояний между несвязными компонентами.',1040,245,350,24,C.muted);}
    text(c,`По графу: ${fmt(geodesic)}`,240,410,25,blue);message=warning;
   }
   ctl.querySelector('[data-k]').value=ki;ctl.querySelector('[data-k-value]').textContent=g.k;
   ctl.querySelectorAll('[data-pair]').forEach(e=>{if(document.activeElement!==e)e.value=shared[e.dataset.pair];});
   if(id===920){ctl.querySelector('[data-action=prev]').disabled=s.step===0;ctl.querySelector('[data-action=next]').disabled=s.step===2;}
   r.result={count:800,pair:[a,b],k:g.k,ki,components:g.components,shortcuts:g.shortcuts,step:s.step,direct,geodesic,route,embedding:g.embedding,heatBox};
  }
  if(id===930){
   const D=N.similarity,a=0,b=s.selected,ps=D.points,f=fit(ps,[90,65,520,300]),p=D.probabilities[a][b],d=D.distances[a][b],max=Math.max(...D.probabilities[a]);
   ps.forEach((q,i)=>{if(i===a)return;const w=D.probabilities[a][i]/max;c.globalAlpha=.015+.985*w;line(c,f(ps[a]),f(q),C.teal,.4+6*w);});c.globalAlpha=1;
   ps.forEach((q,i)=>point(c,f(q),i===a?C.orange:C.teal,i===a?7:4));ring(c,f(ps[b]),C.ink,9);text(c,'A',f(ps[0])[0]-15,f(ps[0])[1]-15,22,C.orange,'right');
   const xmax=Math.max(...D.distances[a])*1.03,graph=curve(c,[850,75,500,270],D.sigmas[a],D.denominators[a],xmax,1/D.denominators[a],d,p);
   text(c,'Наведите на любую точку облака',350,425,23,C.muted);text(c,`Расстояние ${fmt(d,3)} · сходство ${fmt(p,4)}`,1100,425,23,C.teal);
   hits.push({box:[60,30,610,350],ps:ps.map(f),three:false});r.result={selected:b,d,p,graph};
  }
  if(id===931){
   const D=N.local,centers=D.centers,scale=48,xmax=4*Math.max(...D.anchors.map(i=>D.sigmas[i])),ymax=Math.max(...D.anchors.map(i=>1/D.denominators[i]));const pairs=[];
   D.anchors.forEach((a,j)=>{
    const b=D.pairs[j][1],cx=350+j*745,group=D.points.map((p,i)=>({p,i})).filter(q=>D.groups[q.i]===j),f=p=>[cx+(p[0]-centers[j][0])*scale,145-(p[1]-centers[j][1])*scale],max=Math.max(...D.probabilities[a]);
    text(c,j?'Разреженное облако':'Плотное облако',cx,20,26);group.forEach(({p,i})=>{if(i===a)return;const w=D.probabilities[a][i]/max;c.globalAlpha=.025+.975*w;line(c,f(D.points[a]),f(p),C.teal,.5+4*w);});c.globalAlpha=1;
    group.forEach(({p,i})=>point(c,f(p),i===a?C.orange:C.teal,i===a?6:3));group.filter(q=>q.i!==a).sort((u,v)=>D.distances[a][u.i]-D.distances[a][v.i]).slice(0,4).forEach(q=>ring(c,f(q.p),C.orange,5));ring(c,f(D.points[b]),C.ink,8);
    const d=D.distances[a][b],p=D.probabilities[a][b];curve(c,[cx-245,280,490,105],D.sigmas[a],D.denominators[a],xmax,ymax,d,p);text(c,`Расстояние ${fmt(d,3)} · сходство ${fmt(p,3)}`,cx,460,24,C.teal);pairs.push({a,b,d,p,sigma:D.sigmas[a]});
   });r.result={pairs,xmax,ymax,cloudScale:scale};
  }
  if(id===932){
   const D=N.animation,frame=D.frames[s.frame],ys=frame.coordinates,i=s.selected,nn=D.neighbors[i],current=ys.map((p,j)=>({j,d:distance(p,ys[i])})).filter(q=>q.j!==i).sort((a,b)=>a.d-b.d).slice(0,8).map(q=>q.j);
   text(c,'Исходные объекты в 3D',350,24,26);text(c,'Те же объекты на плоскости',1100,24,26);
   const ps=addCloud(D.points,[30,60,630,275],{color:j=>palette[D.labels[j]]});
   const f=animationFit,qs=ys.map(f);qs.forEach((p,j)=>point(c,p,palette[D.labels[j]],3));line(c,[800,350],[800+10*f.scale,350],C.muted,2);text(c,'10 ед.',810+10*f.scale,350,18,C.muted,'left');hits.push({box:[770,50,650,290],ps:qs,three:false});
   for(const pp of [ps,qs]){current.forEach(j=>ring(c,pp[j],'#7960ae',9));nn.forEach(j=>ring(c,pp[j],C.orange,6));ring(c,pp[i],C.ink,12);point(c,pp[i],C.ink,4);}
   let forces=null;if(s.forces){forces=forceAt(frame,i);const size=Math.max(Math.hypot(...forces.attraction),Math.hypot(...forces.repulsion),1e-20),factor=60/size;arrow(c,qs[i],forces.attraction,C.teal,factor);arrow(c,qs[i],forces.repulsion,red,factor);text(c,'Стрелки: притяжение / отталкивание',1100,360,20,C.muted);}
   text(c,'Оранжевые кольца: 8 соседей в исходных данных',380,398,21,C.orange);text(c,'Фиолетовые: 8 соседей на текущей карте',1080,398,21,'#7960ae');
   ctl.querySelector('[data-frame]').value=frame.iteration;ctl.querySelector('[data-iteration]').textContent=frame.iteration+' / 1000';ctl.querySelector('[data-action=play]').textContent=s.playing?'Пауза':'Запустить';
   message=`Объект #${i}. Наведите на точку, чтобы сравнить её соседей. Камера слева вращается мышью.`;
   r.result={iteration:frame.iteration,coordinates:ys,selected:i,originalNeighbors:nn,currentNeighbors:current,forces,playing:s.playing,mapScale:f.scale,mapBounds:animationBounds};
  }
  if(id===933){
   const D=N.limits,ys=D.maps[s.seed],color=i=>palette[D.labels[i]];
   text(c,s.step?'Исходные данные · 2D':'Как выглядели исходные данные?',350,24,26);text(c,`t-SNE · 2D · random_state = ${s.seed}`,1095,24,26);
   [D.points,ys].forEach((ps,j)=>{if(j===0&&s.step===0){words(c,'Какие группы были ближе друг к другу? Как различались их размеры и плотности?',95,125,535,28,C.teal);return;}const f=scatter(c,ps,[45+j*745,70,610,250],color,null,[],3);for(let group=0;group<3;group++){const subset=ps.filter((_,i)=>D.labels[i]===group),center=[0,1].map(z=>subset.reduce((v,p)=>v+p[z]/subset.length,0)),p=f(center);text(c,'ABC'[group],p[0],p[1]-24,24,palette[group]);}});
   ['A: 80 объектов','B: 80 объектов','C: 80 объектов'].forEach((label,j)=>{point(c,[395+j*250,370],palette[j],5);text(c,label,410+j*250,370,23,palette[j],'left');});
   s.reveal=s.step===2;r.querySelector('.lesson-limits-conclusion').hidden=!s.reveal;ctl.querySelector('[data-action=reveal]').textContent=['Показать исходные данные','Показать вывод','Сначала'][s.step];
   r.result={seed:s.seed,points:D.points,coordinates:ys,reveal:s.reveal,sourceVisible:s.step>0};
  }
  if(id===911){
   const sample=Array.from({length:45},(_,i)=>{const a=i*2.399,z=(i%9)/9;return[2*Math.cos(a)*z+.6*Math.sin(a),Math.cos(a)*z+.8*Math.sin(a)];}),f=fit(sample,[25,45,300,120]);sample.forEach(p=>point(c,f(p),C.muted,3));const mean=[0,1].map(j=>sample.reduce((v,p)=>v+p[j]/sample.length,0)),cov=[0,0,0];sample.forEach(p=>{const x=p[0]-mean[0],y=p[1]-mean[1];cov[0]+=x*x;cov[1]+=x*y;cov[2]+=y*y;});const theta=.5*Math.atan2(2*cov[1],cov[0]-cov[2]),u=[Math.cos(theta),Math.sin(theta)];line(c,f(mean.map((v,j)=>v-2.2*u[j])),f(mean.map((v,j)=>v+2.2*u[j])),C.teal,4);text(c,'Направление разброса',175,192,21,C.muted);
   cloud(c,W.points,[400,8,290,170],{yaw:-.65,pitch:1.05,ki:1},{route:true,anchor:W.pair[0],target:W.pair[1],path:shortest(1,W.pair[0]).pathTo(W.pair[1])});text(c,'Пути вдоль поверхности',545,192,21,C.muted);
   const p=[[800,70],[890,90],[860,140]];p.forEach((q,i)=>point(c,q,palette[i],6));arrow(c,p[0],[1,.1],C.teal,42);arrow(c,p[1],[-1,.1],C.teal,28);arrow(c,p[2],[.6,-.8],red,36);text(c,'Сходство и силы',905,192,21,C.muted);
   const q=sample.slice(0,18),ff=fit(q,[1165,35,245,120]);for(let a=0;a<q.length;a++)for(let b=0;b<a;b++){const d=distance(q[a],q[b]);if(d<.8)line(c,ff(q[a]),ff(q[b]),'#087e8877',2.5/(.4+d));}q.forEach(p=>point(c,ff(p),C.teal,4));text(c,'Взвешенные связи',1275,192,21,C.muted);text(c,'Схемы идей',725,225,17,C.muted);r.result={schematic:true};
  }
  out.textContent=message;ctl.hidden=!ctl.children.length;out.hidden=!message;r.hits=hits;r.dataset.ready='true';
 }
 function redrawGraphs(){document.querySelectorAll('.neighbor-lesson').forEach(v=>{if([920,921,922].includes(+v.dataset.lesson))v.render?.();});}
 function stop(){s.playing=false;cancelAnimationFrame(raf);raf=0;render();}
 function tick(now){if(!s.playing)return;if(!r.closest('section').classList.contains('present')||document.hidden){stop();return;}if(now-last>=120){last=now;s.frame++;if(s.frame>=N.animation.frames.length-1){s.frame=N.animation.frames.length-1;stop();return;}render();}raf=requestAnimationFrame(tick);}
 r.render=render;r.stop=stop;
 ctl.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='prev')s.step=Math.max(0,s.step-1);if(a==='next')s.step=Math.min(2,s.step+1);if(a==='view'){s.yaw=-.65;s.pitch=1.05;}if(a==='pair'){shared.a=W.pair[0];shared.b=W.pair[1];redrawGraphs();}if(a==='play'){if(s.playing){stop();return;}if(s.frame===N.animation.frames.length-1)s.frame=0;s.playing=true;last=performance.now();raf=requestAnimationFrame(tick);}if(a==='reset'){stop();s.frame=0;}if(a==='reveal'){if(id===933)s.step=(s.step+1)%3;else s.reveal=!s.reveal;}render();});
 ctl.querySelector('[data-k]')?.addEventListener('input',e=>{shared.ki=+e.target.value;redrawGraphs();});
 ctl.querySelectorAll('[data-pair]').forEach(e=>e.onchange=()=>{if(!e.checkValidity()||e.value==='')return;shared[e.dataset.pair]=Math.round(+e.value);redrawGraphs();});
 ctl.querySelector('[data-frame]')?.addEventListener('input',e=>{const frame=Math.round(+e.target.value/10);stop();s.frame=frame;render();});
 ctl.querySelector('[data-forces]')?.addEventListener('change',e=>{s.forces=e.target.checked;render();});
 ctl.querySelector('[data-seed]')?.addEventListener('change',e=>{s.seed=+e.target.value;render();});ctl.onkeydown=e=>e.stopPropagation();
 const mouse=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*cv.width/b.width,(e.clientY-b.top)*cv.height/b.height];};
 const nearest=p=>{let best=15,index=null;for(const h of hits)if(inBox(p,h.box))h.ps.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<best){best=d;index=i;}});return index;};
 cv.onpointerdown=e=>{const p=mouse(e);if(hits.some(h=>h.three&&inBox(p,h.box))){drag={p,yaw:s.yaw,pitch:s.pitch};cv.setPointerCapture(e.pointerId);e.preventDefault();}};
 cv.onpointermove=e=>{const p=mouse(e);if(drag){s.yaw=drag.yaw+(p[0]-drag.p[0])*.009;s.pitch=Math.max(-1.3,Math.min(1.3,drag.pitch+(p[1]-drag.p[1])*.009));render();}else if(id===930||id===932){const i=nearest(p);if(i!==null&&i!==s.selected&&!(id===930&&i===0)){s.selected=i;render();}}};
 cv.onpointerup=e=>{const p=mouse(e),click=!drag||distance(p,drag.p)<6;if(click&&[920,921,922].includes(id)){if(heatBox&&inBox(p,heatBox)){shared.a=Math.min(799,Math.floor((p[1]-heatBox[1])/heatBox[3]*800));shared.b=Math.min(799,Math.floor((p[0]-heatBox[0])/heatBox[2]*800));}else{const i=nearest(p);if(i!==null)shared[id===920||e.shiftKey?'a':'b']=i;}redrawGraphs();}drag=null;};
 cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
 if(id===932){Reveal.on('slidechanged',()=>{if(s.playing&&!r.closest('section').classList.contains('present'))stop();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.playing)stop();});}
 render();
}
window.NeighborLesson={data:N,shared,shortest,forceAt};
})();
