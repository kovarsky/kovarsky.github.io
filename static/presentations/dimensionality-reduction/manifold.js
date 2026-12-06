(() => {
'use strict';
const G=MANIFOLD_DATA,W=G.swiss,H=NonlinearStory.draw,{C,text,line,point,ring,words,fit,scatter,path,swiss,fmt,distance}=H;
const names=['plane','s_curve','swiss'],titles=['Плоскость','S-curve','Swiss roll'],shared={target:W.pair[1]},color=i=>G.colors[i];
const buttons=items=>items.map(([a,t])=>`<button data-action="${a}">${t}</button>`).join('');
function cloud(c,points,box,state,options={}){
 const mean=points[0]?points.reduce((a,p)=>a.map((v,j)=>v+p[j]/points.length),[0,0,0]):[0,0,0];
 const radius=Math.max(1,...points.map(p=>distance(p,mean)));
 return swiss(c,box,state,{data:W,points,center:mean,scale:Math.min(box[2],box[3])/(2.15*radius),small:true,...options});
}
function highlight(c,ps,selected){if(selected===null)return;for(const i of G.intrinsic_neighbors[selected])ring(c,ps[i],C.orange,5);ring(c,ps[selected],C.ink,9);point(c,ps[selected],C.orange,3.5);}
for(const r of document.querySelectorAll('.manifold-lab')){
 const id=+r.dataset.manifold,cv=r.querySelector('canvas'),c=cv.getContext('2d'),ctl=r.querySelector('.lab-controls'),out=r.querySelector('output');
 const s=r.state={yaw:-.65,pitch:1.05,selected:null,reference:false,mode:'graph',ki:1};let hits=[],drag=null,coords=null;
 if(id===918)ctl.innerHTML=buttons([['pca','Результат PCA'],['reference','Идеальная развёртка']]);
 if(id===919)ctl.innerHTML=buttons([['near','Рядом на поверхности'],['far','Соседние витки'],['reset','Сброс вида']]);
 if(id===920)ctl.innerHTML=buttons([['graph','Соседи и пути'],['isomap','Результат Isomap'],['compare','Сравнить поверхности']])+'<label data-k-control>Соседей <select data-k><option value="0">2 — мало</option><option value="1" selected>10 — достаточно</option><option value="2">80 — много</option></select></label>'+buttons([['reference','Сравнить с эталоном']]);
 function plot(ps,box){const f=scatter(c,ps,box,color,null,[],2);const projected=ps.map(f);highlight(c,projected,s.selected);hits.push({box,ps:projected,three:false});}
 function drawCloud(name,box){const q=cloud(c,G.surfaces[name].points,box,s);highlight(c,q.ps,s.selected);hits.push({box,ps:q.ps,three:true});return q;}
 function comparison(isomap=false){
  names.forEach((name,j)=>{
   const x=175+j*425,box1=[x,60,390,190],box2=[x,340,390,190];text(c,titles[j],x+195,22,25);
   if(isomap)plot(G.surfaces[name].pca,box1);else drawCloud(name,box1);
   plot(s.reference?G.internal:G.surfaces[name][isomap?'isomap':'pca'],box2);
  });
  words(c,isomap?'PCA':'Данные в 3D',20,135,125,23,C.muted);
  words(c,s.reference?'Эталон (u, v)':isomap?'Isomap':'PCA в 2D',20,410,135,23,C.teal);
  line(c,[175,292],[1420,292],C.line,1);
 }
 function render(){
  c.fillStyle=C.paper;c.fillRect(0,0,cv.width,cv.height);hits=[];let message='';
  if(id===912){
   const {project}=swiss(c,[30,0,610,290],s,{data:W,points:[],center:[0,0,0],scale:125});
   c.beginPath();c.arc(335,145,125,0,2*Math.PI);c.fillStyle='#e3edeb';c.fill();
   const xyz=(a,b)=>[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];
   for(let a=0;a<2*Math.PI;a+=Math.PI/6)path(c,Array.from({length:81},(_,i)=>project(xyz(a,-Math.PI/2+i/80*Math.PI))),'#91adaa',1);
   for(let b=-Math.PI/3;b<=Math.PI/3;b+=Math.PI/6)path(c,Array.from({length:121},(_,i)=>project(xyz(i/120*2*Math.PI,b))),'#91adaa',1);
   for(let i=0;i<18;i++){const p=project(xyz(i*2.4,Math.sin(i)*1.1));if(p[2]>0)point(c,p,C.orange,4);}
   cloud(c,W.points,[790,0,610,290],s);
   text(c,'Геометрия известна',335,325,26,C.teal);text(c,'Известны только координаты точек',1095,325,26,C.teal);
  }
  if(id===917){
   names.forEach((name,j)=>{drawCloud(name,[15+j*480,5,450,290]);text(c,titles[j],240+j*480,315,26);});
   text(c,'Общие внутренние координаты (u, v)',725,365,25,C.teal);
   plot(G.internal,[385,405,680,130]);text(c,'u →',1100,530,21,C.muted);text(c,'v ↑',345,420,21,C.muted);
   message='Вращайте облака мышью. Наведите на точку: её ID и ближайшие соседи на исходном листе совпадут во всех видах.';
  }
  if(id===918){comparison();message='Нужны не просто две координаты, а две координаты, сохраняющие внутреннюю геометрию.';}
  if(id===919||id===920){
   const g=W.states[s.ki],a=W.pair[0],b=shared.target,direct=distance(W.points[a],W.points[b]),surface=distance(G.internal[a],G.internal[b]);
   if(id===920&&s.mode==='compare'){
    comparison(true);message='Везде Isomap с 10 соседями. Эталон — известные внутренние координаты; алгоритмы их не получают.';
   }else{
    const graph=id===920;
    coords=cloud(c,W.points,graph?[15,50,720,420]:[20,0,940,470],s,{pair:true,target:b,surface:!graph,direct:!graph,geo:!graph,directColor:'#c43c40',geoColor:'#267caa',edges:graph,route:graph});
    if(!graph){
     text(c,'Евклидово расстояние',1020,80,24,'#c43c40','left');text(c,fmt(direct),1020,125,43,'#c43c40','left');
     text(c,'Геодезическое расстояние',1020,225,24,'#267caa','left');text(c,fmt(surface),1020,270,43,'#267caa','left');
     words(c,'Внутреннее расстояние может быть гораздо больше.',1020,375,385,24);
     message='Как вычислить расстояние вдоль поверхности, если у нас есть только отдельные точки?';
    }else{
     text(c,'Граф ближайших соседей и путь A → B',375,22,25);
     if(s.mode==='isomap'){
      text(c,'Новые координаты Isomap',1110,22,25);
      if(g.embedding){const f=scatter(c,g.embedding,[820,85,565,340],color,null,[],2.7);for(const i of [a,b])ring(c,f(g.embedding[i]),C.ink,9);}
      else {words(c,'Общая карта не строится',850,170,490,34,C.orange);words(c,'Нет расстояний между несвязными компонентами.',850,260,490,25);}
     }else{
      text(c,'Длина пути между A и B',1085,40,27);
      [['Напрямик',direct,C.orange],['По графу',g.anchor_distances[b],'#242c70'],['По поверхности',surface,C.teal]].forEach(([label,value,col],i)=>{text(c,label,850,155+i*90,26,col,'left');text(c,fmt(value),1385,155+i*90,34,col,'right');});
     }
     text(c,`k = ${g.k} · компонент: ${g.components}`,375,500,24,C.muted);
     message=g.components>1?'Слишком мало соседей: граф распался; между некоторыми точками пути нет.':g.shortcuts?`${g.shortcuts} рёбер перескакивают между витками и сокращают внутренние расстояния.`:'Связный граф без связей между витками приближает геометрию листа.';
    }
   }
   r.result={count:G.n,pair:[a,b],direct,surface,graph:g.anchor_distances[b],k:g.k,components:g.components,mode:s.mode,embedding:!!g.embedding,comparisonK:G.k,reference:s.reference};
  }else r.result={count:G.n,selected:s.selected,reference:s.reference,ids:G.ids};
  if(s.selected!==null&&[917,918].includes(id))message+=` Выбрана точка #${s.selected}; оранжевые кольца — её 8 соседей по (u, v).`;
  if(id===920){ctl.querySelector('[data-k-control]').hidden=s.mode==='compare';ctl.querySelector('[data-action=reference]').hidden=s.mode!=='compare';}
  ctl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action==='reference'?s.reference:b.dataset.action==='pca'?!s.reference:b.dataset.action===s.mode)));
  out.textContent=message;r.hits=hits;r.dataset.ready='true';
 }
 r.render=render;
 ctl.querySelectorAll('button').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='reference')s.reference=!s.reference;else if(a==='pca')s.reference=false;else if(a==='near'||a==='far')shared.target=a==='near'?W.near:W.pair[1];else if(a==='reset'){s.yaw=-.65;s.pitch=1.05;}else s.mode=a;render();});
 ctl.querySelector('[data-k]')?.addEventListener('change',e=>{s.ki=+e.target.value;render();});ctl.onkeydown=e=>e.stopPropagation();
 const mouse=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*cv.width/b.width,(e.clientY-b.top)*cv.height/b.height];};
 cv.onpointerdown=e=>{const p=mouse(e),in3D=hits.some(h=>h.three&&p[0]>=h.box[0]&&p[0]<=h.box[0]+h.box[2]&&p[1]>=h.box[1]&&p[1]<=h.box[1]+h.box[3]);if(in3D||id===919&&p[0]<960||id===920&&s.mode!=='compare'&&p[0]<740){drag={p,yaw:s.yaw,pitch:s.pitch};cv.setPointerCapture(e.pointerId);e.preventDefault();}};
 cv.onpointermove=e=>{const p=mouse(e);if(drag){s.yaw=drag.yaw+(p[0]-drag.p[0])*.009;s.pitch=Math.max(-1.3,Math.min(1.3,drag.pitch+(p[1]-drag.p[1])*.009));render();}else if(hits.length){let best=11,found=null;for(const h of hits)h.ps.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<best){best=d;found=i;}});if(found!==s.selected){s.selected=found;render();}}};
 cv.onpointerup=e=>{if(drag&&id===919&&distance(mouse(e),drag.p)<6){const p=mouse(e);let best=16;coords.ps.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(i!==W.pair[0]&&d<best){best=d;shared.target=i;}});}drag=null;render();};cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
 render();
}
window.ManifoldLab={data:G,shared,cloud};
})();
