(() => {
'use strict';
const D=window.DIM_DATA, G=D.digits;
const C={paper:'#faf9f5',ink:'#172c35',muted:'#526771',teal:'#087e88',orange:'#c46039',line:'#d7dfdc',blue:'#4678af',purple:'#8f5aa5'};
const palette=['#087e88','#c46039','#787a26','#7955a1','#cf4971','#3d80c0','#6c923c','#a06d3a','#b651ab','#607080'];
const fmt=(x,n=2)=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:n,minimumFractionDigits:n});
const dotp=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), norm=a=>Math.hypot(...a), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function txt(c,s,x,y,size=23,color=C.ink,align='left'){c.fillStyle=color;c.font=`${size}px "Avenir Next","Helvetica Neue",Arial,sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y);}
function line(c,a,b,color=C.line,width=1,dash=[]){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([]);}
function dot(c,p,r=4,color=C.teal,stroke=null){c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke();}}
function arrow(c,a,b,color=C.teal,width=3){line(c,a,b,color,width);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);line(c,b,[b[0]-12*Math.cos(t-.4),b[1]-12*Math.sin(t-.4)],color,width);line(c,b,[b[0]-12*Math.cos(t+.4),b[1]-12*Math.sin(t+.4)],color,width);}
function bounds(points){return [Math.min(...points.map(p=>p[0])),Math.max(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[1]))];}
function plot(c,box,points,{range=null,xlabel='x₁',ylabel='x₂',title='',equal=true,axes=true}={}){
  let [x,y,w,h]=box;const pad={l:58,r:28,t:title?45:24,b:52};let [lo,hi,bo,to]=range||bounds(points);
  if(lo===hi){lo-=1;hi+=1;}if(bo===to){bo-=1;to+=1;}if(!range){let dx=(hi-lo)*.12,dy=(to-bo)*.12;lo-=dx;hi+=dx;bo-=dy;to+=dy;}
  let sx=(w-pad.l-pad.r)/(hi-lo),sy=(h-pad.t-pad.b)/(to-bo);if(equal){sx=sy=Math.min(sx,sy);let cx=(lo+hi)/2,cy=(bo+to)/2,dx=(w-pad.l-pad.r)/sx,dy=(h-pad.t-pad.b)/sy;lo=cx-dx/2;hi=cx+dx/2;bo=cy-dy/2;to=cy+dy/2;}
  let ox=x+pad.l+(w-pad.l-pad.r-(hi-lo)*sx)/2,oy=y+pad.t+(h-pad.t-pad.b-(to-bo)*sy)/2;
  const P=p=>[ox+(p[0]-lo)*sx,oy+(to-p[1])*sy];
  const edge=[ox,oy,(hi-lo)*sx,(to-bo)*sy];
  if(title)txt(c,title,x+w/2,y+18,24,C.ink,'center');
  if(axes){
    for(let i=0;i<5;i++){let a=lo+(hi-lo)*i/4,b=bo+(to-bo)*i/4;
      line(c,P([a,bo]),P([a,to]),C.line,1);line(c,P([lo,b]),P([hi,b]),C.line,1);
      txt(c,fmt(a,Math.max(Math.abs(lo),Math.abs(hi))>100?0:1),P([a,bo])[0],oy+(to-bo)*sy+20,17,C.muted,'center');
      txt(c,fmt(b,Math.max(Math.abs(bo),Math.abs(to))>100?0:1),ox-10,P([lo,b])[1],17,C.muted,'right');
    }
    txt(c,xlabel,ox+(hi-lo)*sx/2,oy+(to-bo)*sy+46,20,C.muted,'center');
    txt(c,ylabel,ox,oy-15,20,C.muted);
  }
  return {P,edge,range:[lo,hi,bo,to],scale:sx,box};
}
function scatter(c,p,points,colors=C.teal,r=4,alpha=1){c.globalAlpha=alpha;points.forEach((v,i)=>dot(c,p.P(v),r,typeof colors==='function'?colors(i):colors));c.globalAlpha=1;}
function poly(c,p,points,color=C.teal,width=3){for(let i=1;i<points.length;i++)line(c,p.P(points[i-1]),p.P(points[i]),color,width);}
function imagePixels(c,arr,x,y,size,kind='gray',max=1){const cell=size/8;arr.forEach((v,i)=>{let color;if(kind==='signed'){let a=Math.min(1,Math.abs(v)/max),base=v>=0?[8,126,136]:[196,96,57];color=`rgb(${base.map(b=>Math.round(250+(b-250)*a)).join(',')})`;}else if(kind==='error'){let t=Math.min(1,Math.max(0,v/max));color=`rgb(${Math.round(250-54*t)},${Math.round(249-153*t)},${Math.round(245-188*t)})`;}else{let t=Math.round(255*Math.max(0,Math.min(1,v/max)));color=`rgb(${t},${t},${t})`;}c.fillStyle=color;c.fillRect(x+(i%8)*cell,y+Math.floor(i/8)*cell,cell+.3,cell+.3);});c.strokeStyle=C.line;c.lineWidth=1;c.strokeRect(x,y,size,size);}
function colorbar(c,x,y,w,kind='gray',max=1){for(let i=0;i<w;i++){let v=i/(w-1),col=kind==='signed'?((v<.5)?[196,96,57]:[8,126,136]):(kind==='error'?[196,96,57]:[255,255,255]);let a=kind==='signed'?Math.abs(v-.5)*2:v;c.fillStyle=kind==='gray'?`rgb(${[a*255,a*255,a*255].join(',')})`:`rgb(${col.map(b=>250+(b-250)*a).join(',')})`;c.fillRect(x+i,y,1,13);}txt(c,kind==='signed'?'−'+fmt(max):'0',x,y+31,17,C.muted);txt(c,fmt(max),x+w,y+31,17,C.muted,'right');}
const pixels=id=>G.pixels[id].map(v=>v/16);
function legend(c,x,y){palette.forEach((v,i)=>{dot(c,[x+i*61,y],5,v);txt(c,i,x+12+i*61,y,19);});}
function squareBounds(arrays){const b=bounds(arrays.flat());let m=Math.max(...b.map(Math.abs))*1.12;return [-m,m,-m,m];}
function project3(p){const a=.5,e=.82;return [Math.cos(a)*p[0]+Math.sin(a)*p[2],-Math.sin(e)*Math.sin(a)*p[0]+Math.cos(e)*p[1]+Math.sin(e)*Math.cos(a)*p[2]];}
function plot3(c,box,points,{title='',colors=C.teal,r=3,axes=true}={}){
  const q=points.map(project3),p=plot(c,box,q,{title,axes:false});scatter(c,p,q,colors,r,.75);
  const Q=v=>p.P(project3(v));
  if(axes){const b=[-12,0,-12];[['x₁',[8,0,0]],['x₂',[0,8,0]],['x₃',[0,0,8]]].forEach(([s,v])=>{arrow(c,Q(b),Q(b.map((a,i)=>a+v[i])),C.muted,1.5);txt(c,s,...Q(b.map((a,i)=>a+v[i])),17,C.muted);});}
  return {P:Q,p};
}
const swissColor=i=>{const t=(D.swiss.t[i]-4.71)/9.43;return `hsl(${230-t*210},58%,48%)`;};
function swissMesh(c,p,height=21){
 c.globalAlpha=.38;
 for(let h=0;h<=height+.01;h+=height/4){let prev=null;for(let t=4.71;t<=14.14;t+=.08){const q=p.P([t*Math.cos(t),h,t*Math.sin(t)]);if(prev)line(c,prev,q,C.teal,h===0||h===height?2:1);prev=q;}}
 for(let t=4.71;t<=14.14;t+=.65)line(c,p.P([t*Math.cos(t),0,t*Math.sin(t)]),p.P([t*Math.cos(t),height,t*Math.sin(t)]),C.teal,1);
 c.globalAlpha=1;
}
function cloudPlot(c,box,angle,{title='',projections=true,points=D.cloud.points,range=[-5.3,5.3,-3.5,3.5],highlight=2}={}){
 const p=plot(c,box,points,{range,title});const v=[Math.cos(angle),Math.sin(angle)],z=points.map(a=>dotp(a,v));
 projectionAxis(c,p,v);
 if(projections)points.forEach((a,i)=>{const b=v.map(v=>v*z[i]);line(c,p.P(a),p.P(b),i===highlight?C.orange:'#9ac1bf',i===highlight?3:1);dot(c,p.P(b),3,C.orange);});
 scatter(c,p,points,C.teal,5,.9);if(highlight>=0)dot(c,p.P(points[highlight]),7,C.teal,C.orange);
 return {p,v,z,variance:z.reduce((s,v)=>s+v*v,0)/(z.length-1),sse:points.reduce((s,a,i)=>s+dotp(a,a)-z[i]*z[i],0)};
}
function strip(c,z,box,title='Координата z'){const [x,y,w,h]=box,P=v=>[x+35+(v+7)/14*(w-70),y+22];line(c,P(-7),P(7),C.muted,1.5);for(let t=-6;t<=6;t+=2){const q=P(t);line(c,[q[0],q[1]-6],[q[0],q[1]+6],C.muted);txt(c,t,q[0],q[1]+25,18,C.muted,'center');}z.forEach((v,i)=>{const a=P(v);a[1]+=(i%3-1)*6;dot(c,a,4,C.orange);});txt(c,title,x+w/2,y+h-5,21,C.muted,'center');}
function bar(c,x,y,w,fraction,labelA,labelB){c.fillStyle=C.teal;c.fillRect(x,y,w*fraction,28);c.fillStyle=C.orange;c.fillRect(x+w*fraction,y,w*(1-fraction),28);txt(c,labelA,x,y+51,22,C.teal);txt(c,labelB,x+w,y+51,22,C.orange,'right');}
function projectionAxis(c,p,v){const [lo,hi,bo,to]=p.range;let low=-Infinity,high=Infinity;[[lo,hi,v[0]],[bo,to,v[1]]].forEach(([a,b,z])=>{if(Math.abs(z)>1e-10){const t=[a/z,b/z].sort((a,b)=>a-b);low=Math.max(low,t[0]);high=Math.min(high,t[1]);}});line(c,p.P(v.map(a=>a*low)),p.P(v.map(a=>a*high)),C.orange,3);}
function map(c,box,name,title,{color=true,query=null,neighbors=null,range=null}={}){const points=G.maps[name],p=plot(c,box,points,{title,xlabel:'координата 1',ylabel:'координата 2',range});scatter(c,p,points,i=>color?palette[G.labels[i]]:'#8d9f9e',2.8,.65);if(neighbors)neighbors.forEach(i=>dot(c,p.P(points[i]),5.5,C.paper,C.orange));if(query!==null){dot(c,p.P(points[query]),9,C.ink,C.paper);txt(c,'×',...p.P(points[query]),21,C.paper,'center');}return p;}
function control(root,html){root.querySelector('.lab-controls').innerHTML=html;}
function button(name,action){return `<button type="button" data-action="${action}">${name}</button>`;}
function resetButton(){return button('Сброс','reset');}
function steps(root,n,render){root.state={step:0};control(root,button('Следующий шаг','next'));root.querySelector('button').onclick=()=>{root.state.step=(root.state.step+1)%n;render();};}
const renderers={};
renderers['18']=(r,c,w,h)=>{const d=D.scale[r.state.mode],p=plot(c,[30,0,840,500],d.points,{title:['Исходный масштаб','Первый признак × 100','Стандартизированные признаки'][r.state.mode],xlabel:['длина, м','длина, см','признак 1, σ'][r.state.mode],ylabel:['масса, кг','масса, кг','признак 2, σ'][r.state.mode]});scatter(c,p,d.points,C.teal,5);const reach=Math.max(p.range[1]-p.range[0],p.range[3]-p.range[2])*.43;line(c,p.P(d.mean.map((v,j)=>v-d.axes[0][j]*reach)),p.P(d.mean.map((v,j)=>v+d.axes[0][j]*reach)),C.orange,4);txt(c,'Первая ось PCA',450,548,27,C.orange,'center');r.result={mode:r.state.mode,axis:d.axes[0],range:p.range};};
const four=[[-2,-1],[-1,-2],[1,2],[2,1]];
function fourPlot(c,box,axes=0,projections=false){const p=plot(c,box,four,{range:[-3,3,-3,3]});if(axes){line(c,p.P([-3,-3]),p.P([3,3]),C.orange,3);if(axes>1)line(c,p.P([-3,3]),p.P([3,-3]),C.purple,2);}if(projections)four.forEach(a=>{let b=mean(a);line(c,p.P(a),p.P([b,b]),C.orange,2);dot(c,p.P([b,b]),7,C.orange);});scatter(c,p,four,C.teal,8);four.forEach((a,i)=>txt(c,'ABCD'[i],p.P(a)[0]+16,p.P(a)[1]-20,24,C.teal));return p;}
renderers['19']=(r,c,w,h)=>{fourPlot(c,[10,20,470,500]);txt(c,'C = ⅓',530,240,40,C.ink);[['10','8'],['8','10']].forEach((row,i)=>row.forEach((s,j)=>txt(c,s,690+j*100,200+i*90,42,i===j?C.teal:C.orange,'center')));line(c,[635,154],[635,330],C.ink,3);line(c,[845,154],[845,330],C.ink,3);txt(c,'Оба признака меняются согласованно',450,540,26,C.teal,'center');};
renderers['20']=(r,c,w,h)=>{const i=r.state.step,angles=[0,Math.PI/4,Math.PI/2],v=[Math.cos(angles[i]),Math.sin(angles[i])],p=fourPlot(c,[0,0,540,500]);line(c,p.P(v.map(a=>a*-3)),p.P(v.map(a=>a*3)),C.orange,4);txt(c,'⅓',585,110,32,C.ink);line(c,[625,50],[625,170],C.ink,2);line(c,[850,50],[850,170],C.ink,2);[[10,8],[8,10]].forEach((row,a)=>row.forEach((value,b)=>{const active=i===1||(i===0&&a===0&&b===0)||(i===2&&a===1&&b===1);txt(c,value,670+b*120,80+a*60,32,active?(a===b?C.teal:C.orange):'#bbc6c0','center');}));[10/3,6,10/3].forEach((a,j)=>{c.fillStyle=j===i?C.teal:'#b8ccc5';c.fillRect(590+j*92,420-a*33,60,a*33);txt(c,['x₁','↗','x₂'][j],620+j*92,451,29,C.muted,'center');txt(c,j===1?'6':'10/3',620+j*92,486,24,j===i?C.teal:C.muted,'center');});txt(c,i===1?'Ковариация добавляет 8/3':'Вклад ковариации равен 0',460,540,27,C.teal,'center');};
renderers['21']=(r,c,w,h)=>{fourPlot(c,[0,0,530,500],2);txt(c,'v₁ = (1, 1) / √2',690,70,29,C.orange,'center');txt(c,'v₂ = (1, −1) / √2',690,120,29,C.purple,'center');[6,2/3].forEach((v,i)=>{c.fillStyle=i?C.purple:C.orange;c.fillRect(600+i*145,410-v*38,90,v*38);txt(c,i?'λ₂ = 2/3':'λ₁ = 6',645+i*145,450,25,i?C.purple:C.orange,'center');});txt(c,'Больше дисперсия — раньше компонента',450,545,26,C.teal,'center');};
renderers['22']=(r,c,w,h)=>{fourPlot(c,[0,0,880,450],1,r.state.step>=1);if(r.state.step>=2)bar(c,95,475,710,.9,'90% сохранено','10% потеряно');const table=r.closest('section').querySelector('table');table.classList.toggle('stage0',r.state.step===0);table.classList.toggle('stage1',r.state.step===1);r.result={step:r.state.step};};
renderers['23']=(r,c,w,h)=>{function matrix(x,y,rows,cols,active){for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){c.fillStyle=j<active?C.teal:'#d9e3dd';c.fillRect(x+j*24,y+i*27,18,21);}}matrix(20,120,9,10,10);matrix(355,120,10,2,2);matrix(615,120,9,2,2);txt(c,'×',305,250,45,C.ink,'center');txt(c,'=',540,250,45,C.ink,'center');[['X_c',140,'n × d'],['W_k',400,'d × k'],['Z',640,'n × k']].forEach(([s,x,d])=>{txt(c,s,x,60,35,C.teal,'center');txt(c,d,x,450,30,C.muted,'center');});txt(c,'Одна строка → k новых координат',450,540,28,C.teal,'center');};
renderers['24']=(r,c,w,h)=>{
 const ps=G.cumulative.map((v,i)=>[i+1,100*v]),p=plot(c,[20,10,860,510],ps,{range:[0,64,0,103],title:'Накопленная объяснённая дисперсия',xlabel:'k, число компонент',ylabel:'доля, %',equal:false});poly(c,p,ps,C.teal,4);line(c,p.P([0,95]),p.P([64,95]),C.orange,2,[7,5]);txt(c,'95%',p.P([61,95])[0],p.P([61,95])[1]-18,22,C.orange,'right');
 const k95=G.cumulative.findIndex(v=>v>=.95)+1;[2,10,k95].forEach((k,i)=>{const a=p.P([k,100*G.cumulative[k-1]]);dot(c,a,7,C.orange);line(c,a,[a[0],p.P([k,0])[1]],'#9ac1bf',1,[4,4]);txt(c,`k=${k}: ${fmt(G.cumulative[k-1]*100,1)}%`,a[0]+15,a[1]+(i===2?35:-24),23,C.teal);});r.result={k95};
};
renderers['25']=(r,c,w,h)=>{
 const max=Math.max(...G.components.flat().map(Math.abs));imagePixels(c,G.mean,50,45,145);txt(c,'Среднее μ',122,215,22,C.ink,'center');for(let i=0;i<5;i++){imagePixels(c,G.components[i],300+i*205,45,145,'signed',max);txt(c,'v'+(i+1),372+i*205,215,24,C.teal,'center');}colorbar(c,1250,250,150,'signed',max);
 const delta=2*Math.sqrt(G.variance[0]);[-1,0,1].forEach((s,i)=>{const a=G.mean.map((v,j)=>v+s*delta*G.components[0][j]);imagePixels(c,a,400+i*230,280,135);txt(c,['μ − 2√λ₁v₁','μ','μ + 2√λ₁v₁'][i],467+i*230,447,24,C.ink,'center');});colorbar(c,65,338,180);txt(c,'Яркость',65,305,23,C.muted);
};
renderers['26']=(r,c,w,h)=>{
 const ex=G.reconstructions[r.state.example],s=ex.states.find(v=>v.k===r.state.k);[pixels(ex.id),s.pixels,s.error].forEach((v,i)=>{txt(c,['Оригинал','Восстановление','Абсолютная ошибка'][i],145+i*300,55,26,i===2?C.orange:C.ink,'center');imagePixels(c,v,35+i*300,100,220,i===2?'error':'gray');colorbar(c,35+i*300,350,220,i===2?'error':'gray',1);});
 txt(c,`${s.k} из 64 координат`,450,444,31,C.teal,'center');txt(c,'MSE = '+fmt(s.mse,6),450,500,31,C.orange,'center');txt(c,`Digits #${ex.id} · цифра ${ex.label} · validation`,450,550,22,C.muted,'center');r.result={id:ex.id,k:s.k,mse:s.mse};
};
renderers['27']=(r,c,w,h)=>{
 const d=G.denoise;[[d.clean,'Чистый оригинал',0],[d.noisy,'С шумом',d.mse[0]]].forEach(([a,t,m],i)=>{imagePixels(c,a,70+i*255,55,180);txt(c,t,160+i*255,30,24,C.ink,'center');txt(c,'MSE = '+fmt(m,4),160+i*255,267,24,C.muted,'center');});
 [5,20,64].forEach((k,i)=>{imagePixels(c,d.rebuilt[i],650+i*255,175,180);txt(c,'k = '+k,740+i*255,142,27,C.teal,'center');txt(c,'MSE = '+fmt(d.mse[i+1],4),740+i*255,388,24,C.orange,'center');});txt(c,'Ошибка относительно чистого оригинала',1000,447,26,C.muted,'center');colorbar(c,190,355,270);
};
renderers['28']=(r,c,w,h)=>{
 const st=r.state.step,x=Array.from({length:31},(_,i)=>-5+i/3),ps=x.map(v=>[v,.2]).concat(x.map(v=>[v,-.2])),p=plot(c,[20,20,860,400],ps,{range:[-6,6,-2.5,2.5],title:st<2?'Класс задаёт вертикальная координата':'Проекция на первую компоненту'});
 if(st<2){scatter(c,p,ps,i=>i<31?C.teal:C.orange,5);if(st===1)line(c,p.P([-6,0]),p.P([6,0]),C.purple,4);}else{scatter(c,p,ps.map(v=>[v[0],0]),i=>i<31?C.teal:C.orange,6,.5);}
 if(st===3){txt(c,'Координата y сохраняет класс',450,450,29,C.teal,'center');line(c,[210,520],[690,520],C.muted,2);dot(c,[300,520],12,C.orange);dot(c,[600,520],12,C.teal);txt(c,'−0,2',300,560,26,C.orange,'center');txt(c,'+0,2',600,560,26,C.teal,'center');}else txt(c,st===2?'Одинаковые x: классы полностью смешались':'Большая дисперсия по x₁',450,510,28,C.teal,'center');
};
renderers['30']=(r,c,w,h)=>{
 const p=plot(c,[10,20,880,470],G.quality.map(s=>[s.k,s.accuracy*100]),{range:[0,66,55,100],title:'Accuracy на validation',xlabel:'k, число компонент',ylabel:'accuracy, %',equal:false});poly(c,p,G.quality.map(s=>[s.k,s.accuracy*100]),C.teal,3);scatter(c,p,G.quality.map(s=>[s.k,s.accuracy*100]),C.teal,6);
 [G.baseline,G.baseline-.01].forEach((v,i)=>line(c,p.P([0,v*100]),p.P([64,v*100]),i?C.orange:C.muted,2,[6,5]));
 txt(c,'Без PCA: '+fmt(G.baseline*100,2)+'%',590,320,26,C.muted,'center');txt(c,'Допуск: '+fmt((G.baseline-.01)*100,2)+'%',590,365,26,C.orange,'center');
 const chosen=G.quality.find(s=>s.k===G.chosen);if(chosen)dot(c,p.P([chosen.k,chosen.accuracy*100]),10,C.paper,C.orange);
 txt(c,chosen?`Минимум среди проверенных: k = ${chosen.k}`:'Подходящего k нет',450,540,30,C.teal,'center');r.result={chosen:G.chosen,baseline:G.baseline};
};
renderers['31']=(r,c,w,h)=>{
 const d=D.swiss,p=plot3(c,[0,0,700,460],d.points,{title:'Свёрнутый лист в 3D',colors:swissColor,r:3});swissMesh(c,p);const q=plot(c,[740,0,700,460],d.pca,{title:'PCA: две координаты',xlabel:'PC1',ylabel:'PC2'});scatter(c,q,d.pca,swissColor,3,.8);d.pair.forEach((i,j)=>{dot(c,p.P(d.points[i]),10,j?C.ink:C.paper,C.ink);dot(c,q.P(d.pca[i]),10,j?C.ink:C.paper,C.ink);});
};
renderers['32']=(r,c,w,h)=>{
 const d=D.swiss,st=r.state.step,p=plot3(c,[0,0,950,470],d.points,{title:st?'Путь по графу соседства':'Расстояние вдоль поверхности',colors:swissColor,r:2.5});if(!st)swissMesh(c,p);const [a,b]=d.pair;line(c,p.P(d.points[a]),p.P(d.points[b]),C.orange,5);
 const path=st?d.states[1].path.map(i=>d.points[i]):d.surface_path;for(let i=1;i<path.length;i++)line(c,p.P(path[i-1]),p.P(path[i]),C.ink,4);d.pair.forEach(i=>dot(c,p.P(d.points[i]),10,C.paper,C.ink));
 txt(c,'Напрямик',1130,115,31,C.orange,'center');txt(c,fmt(d.direct),1130,170,40,C.orange,'center');txt(c,st?'По графу (k = 8)':'Путь по поверхности',1130,275,29,C.ink,'center');txt(c,fmt(st?d.states[1].path_length:d.surface_length),1130,330,40,C.ink,'center');
};
renderers['33']=(r,c,w,h)=>{
 const d=D.swiss,s=d.states[r.state.mode],st=r.state.step,p=plot3(c,[0,0,710,510],d.points,{title:`Swiss roll · k = ${s.k}`,colors:swissColor,r:2.6});
 if(st>=1){const chosen=new Set([d.pair[0],...s.path]);s.edges.forEach(([a,b])=>{if(chosen.has(a)||chosen.has(b)){const shortcut=Math.abs(d.t[a]-d.t[b])>Math.PI;line(c,p.P(d.points[a]),p.P(d.points[b]),shortcut?C.orange:'#9aafab',shortcut?1.9:.7);}});}
 if(st>=2&&s.path.length)for(let i=1;i<s.path.length;i++)line(c,p.P(d.points[s.path[i-1]]),p.P(d.points[s.path[i]]),C.ink,4);
 d.pair.forEach(i=>dot(c,p.P(d.points[i]),9,C.paper,C.ink));
 if(st===3&&s.embedding){const q=plot(c,[750,0,690,510],s.embedding,{title:'Результат Isomap',xlabel:'координата 1',ylabel:'координата 2'});scatter(c,q,s.embedding,swissColor,3,.8);d.pair.forEach(i=>dot(c,q.P(s.embedding[i]),8,C.paper,C.ink));}
 else {txt(c,s.components>1?'Граф несвязный':'Шаг '+(st+1)+' из 4',1090,180,38,s.components>1?C.orange:C.teal,'center');txt(c,['Исходные точки','Рёбра соседства','Кратчайший путь','Карта не строится'][st],1090,245,30,C.ink,'center');txt(c,`Компонент связности: ${s.components}`,1090,340,27,C.muted,'center');}
 r.querySelector('output').textContent=`k = ${s.k} · компонент связности: ${s.components} · связей между витками: ${s.shortcuts}`+(st>=2?(s.path.length?' · путь: '+fmt(s.path_length):' · между выбранными точками нет пути'):'');r.result={k:s.k,step:st,components:s.components,shortcuts:s.shortcuts,path:s.path};
};
renderers['34']=(r,c,w,h)=>{
 const st=r.state.step,pts=[[140,100],[240,140],[160,230],[500,260],[620,220],[570,360]],edges=[[0,1,1],[0,2,.8],[1,2,.7],[2,3,.12],[3,4,.9],[3,5,.7],[4,5,.8]];
 txt(c,'Сильные и слабые сходства',450,25,29,C.ink,'center');
 if(st===1){dot(c,[450,230],30,C.teal);txt(c,'Все объекты в одной точке',450,350,27,C.ink,'center');txt(c,'Различия между сходствами потерялись',450,435,28,C.orange,'center');}
 else{edges.forEach(([a,b,s])=>line(c,pts[a],pts[b],s>.5?C.teal:'#becac5',s*8));pts.forEach((p,i)=>{dot(c,p,14,i<3?C.teal:C.orange);txt(c,String.fromCharCode(65+i),p[0],p[1]-28,24,C.ink,'center');});txt(c,st===2?'Сильные связи преимущественно короче':'Толщина линии обозначает сходство',450,480,28,C.teal,'center');}
};
renderers['35']=(r,c,w,h)=>{const range=squareBounds([G.maps.tsne5,G.maps.tsne30,G.maps.tsne50]);map(c,[0,0,900,520],'tsne'+r.state.perplexity,'perplexity = '+r.state.perplexity,{range});legend(c,140,554);r.result={perplexity:r.state.perplexity,range};};
renderers['36']=(r,c,w,h)=>{[D.density.original,D.density.embedding].forEach((ps,i)=>{const p=plot(c,[10+i*720,0,700,465],ps,{title:i?'t-SNE: размеры стали похожими':'Исходные группы: разный разброс'});scatter(c,p,ps,j=>j<100?C.teal:C.orange,4,.7);});};
renderers['37']=(r,c,w,h)=>{
 const ids=[G.examples[3],...G.neighbors[G.examples[3]]],points=ids.map(i=>G.maps.umap50[i]),p=plot(c,[0,10,330,400],points,{title:'Граф соседства',axes:false});const lookup=new Map(ids.map((v,i)=>[v,i]));G.graphs['50'].forEach(([a,b,v])=>line(c,p.P(points[lookup.get(a)]),p.P(points[lookup.get(b)]),'#76aaa4',Math.max(.5,v*5)));scatter(c,p,points,C.teal,7);
 map(c,[350,0,540,420],'umap5','n_neighbors = 5');map(c,[910,0,540,420],'umap50','n_neighbors = 50');txt(c,'Для новых объектов: fit(train), затем transform(new)',730,461,27,C.teal,'center');
};
renderers['38']=(r,c,w,h)=>{
 const query=r.state.query,nn=G.neighbors[query],names=['pca','tsne30','umap50'],hits=[];r.hitPlots=[];
 names.forEach((name,i)=>{const p=map(c,[i*482,0,470,350],name,['PCA','t-SNE','UMAP'][i],{color:r.state.color,query,neighbors:nn});const hit=G.map_neighbors[name][query].filter(v=>nn.includes(v)).length;hits.push(hit);txt(c,`${hit} из 10 исходных соседей`,i*482+240,375,23,C.teal,'center');r.hitPlots.push({name,plot:p});});
 imagePixels(c,pixels(query),90,399,78);txt(c,`Digits #${query}`,190,414,23,C.ink);txt(c,'Кольца: 10 соседей в 64 признаках',190,452,23,C.orange);if(r.state.color)legend(c,760,435);else txt(c,'Метки классов пока выключены',1080,435,25,C.muted,'center');
 r.querySelector('output').textContent='';r.result={query,neighbors:nn,hits,color:r.state.color};
};
renderers['39']=(r,c,w,h)=>{
 const x=[160,425,720,1015,1290],sizes=[9,7,4,7,9],counts=[64,32,8,32,64];
 for(let i=1;i<x.length;i++)for(let a=0;a<sizes[i-1];a++)for(let b=0;b<sizes[i];b++)line(c,[x[i-1],150+(a-(sizes[i-1]-1)/2)*28],[x[i],150+(b-(sizes[i]-1)/2)*28],'#d2ddd5',.7);
 x.forEach((xx,i)=>{for(let j=0;j<sizes[i];j++)dot(c,[xx,150+(j-(sizes[i]-1)/2)*28],i===2?10:7,i===2?C.orange:C.teal);txt(c,counts[i],xx,310,31,i===2?C.orange:C.ink,'center');});
 imagePixels(c,pixels(G.examples[3]),35,340,95);txt(c,'Кодировщик',400,365,27,C.teal,'center');txt(c,'z',720,365,30,C.orange,'center');txt(c,'Декодировщик',1015,365,27,C.teal,'center');txt(c,'Вход: 64 яркости',230,420,23,C.muted,'center');txt(c,'Выход: 64 предсказываемые яркости',1190,420,25,C.muted,'center');
};
renderers['41']=(r,c,w,h)=>{
 cloudPlot(c,[0,20,360,360],.55,{range:[-7,7,-7,7]});fourPlot(c,[370,20,340,360],2);
 const ps=G.quality.map(s=>[s.k,s.accuracy*100]),p=plot(c,[730,20,340,360],ps,{range:[0,64,55,100],equal:false,xlabel:'k',ylabel:'accuracy, %'});poly(c,p,ps,C.teal,3);scatter(c,p,ps,C.orange,4);
 imagePixels(c,G.denoise.clean,1120,110,135);imagePixels(c,G.denoise.noisy,1280,110,135);txt(c,'Чистая / с шумом',1270,300,25,C.muted,'center');
};
renderers['42']=(r,c,w,h)=>{
 cloudPlot(c,[0,0,900,185],.59,{range:[-7,7,-4,4],projections:false});
 for(let i=0;i<20;i++){dot(c,[180+i*28,260],5,C.teal);dot(c,[180+i*28,300],5,C.orange);}txt(c,'Малый разброс, важное различие',450,350,26,C.muted,'center');
 map(c,[90,390,720,180],'tsne30','',{color:true});
};

const stepCounts={'20':3,'22':3,'28':4,'32':2,'34':3};
function initialize(root){
 const id=root.dataset.scene,canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const render=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle=C.paper;ctx.fillRect(0,0,canvas.width,canvas.height);renderers[id]?.(root,ctx,canvas.width,canvas.height);root.dataset.ready='true';};
 root.render=render;root.state={};
 if(stepCounts[id])steps(root,stepCounts[id],render);
 if(id==='18'){
   root.state={mode:0};control(root,'<label>Масштаб <select aria-label="Масштаб признаков"><option value="0">Исходный</option><option value="1">Первый признак × 100</option><option value="2">Стандартизация</option></select></label>'+resetButton());
   const el=root.querySelector('select');el.onchange=()=>{root.state.mode=+el.value;render();};root.querySelector('button').onclick=()=>{el.value=0;root.state.mode=0;render();};
 }
 if(id==='26'){
   root.state={example:3,k:5};control(root,'<label>Цифра <select data-key="digit" aria-label="Цифра для восстановления">'+G.reconstructions.map((s,i)=>`<option value="${i}" ${i===3?'selected':''}>${s.label} (#${s.id})</option>`).join('')+'</select></label><label>k <select data-key="k" aria-label="Число компонент">'+[1,2,5,10,20,40,64].map(k=>`<option ${k===5?'selected':''}>${k}</option>`).join('')+'</select></label>'+resetButton());
   const digit=root.querySelector('[data-key=digit]'),k=root.querySelector('[data-key=k]');digit.onchange=()=>{root.state.example=+digit.value;render();};k.onchange=()=>{root.state.k=+k.value;render();};root.querySelector('button').onclick=()=>{root.state={example:3,k:5};digit.value=3;k.value=5;render();};
 }
 if(id==='33'){
   root.state={mode:1,step:0};control(root,'<label>Соседей <select aria-label="Число соседей в Isomap"><option value="0">2 — редкий граф</option><option value="1" selected>8 — вдоль поверхности</option><option value="2">50 — между витками</option></select></label>'+button('Следующий шаг','next')+resetButton());
   const select=root.querySelector('select');select.onchange=()=>{root.state.mode=+select.value;render();};root.querySelector('[data-action=next]').onclick=()=>{root.state.step=(root.state.step+1)%4;render();};root.querySelector('[data-action=reset]').onclick=()=>{root.state={mode:1,step:0};select.value=1;render();};
 }
 if(id==='35'){
   root.state={perplexity:30};control(root,'<label>Perplexity <select aria-label="Perplexity t-SNE"><option>5</option><option selected>30</option><option>50</option></select></label>'+resetButton());const select=root.querySelector('select');select.onchange=()=>{root.state.perplexity=+select.value;render();};root.querySelector('button').onclick=()=>{root.state.perplexity=30;select.value=30;render();};
 }
 if(id==='38'){
   root.state={query:G.examples[3],color:false};control(root,button('Показать цифры','color')+`<label>Объект # <input type="number" min="0" max="1796" step="1" value="${root.state.query}" aria-label="Номер объекта Digits"></label>`+resetButton());const input=root.querySelector('input'),color=root.querySelector('[data-action=color]');
   input.oninput=()=>{if(input.value===''||!input.validity.valid)return;root.state.query=+input.value;render();};color.onclick=()=>{root.state.color=!root.state.color;color.textContent=root.state.color?'Скрыть цифры':'Показать цифры';render();};root.querySelector('[data-action=reset]').onclick=()=>{root.state={query:G.examples[3],color:false};input.value=root.state.query;color.textContent='Показать цифры';render();};
   canvas.onclick=e=>{const b=canvas.getBoundingClientRect(),q=[(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height];if(q[1]>350)return;const mapIndex=Math.min(2,Math.floor(q[0]/482)),p=root.hitPlots[mapIndex],points=G.maps[p.name];let best=0,dist=Infinity;points.forEach((v,i)=>{const a=p.plot.P(v),d=(a[0]-q[0])**2+(a[1]-q[1])**2;if(d<dist){dist=d;best=i;}});root.state.query=best;input.value=best;render();};
 }
 if(['18','33','35','38'].includes(id)){
  const prompt=document.createElement('p');prompt.className='prediction';prompt.textContent={'18':'Как повернётся ось после смены единиц?','33':'Как изменится путь, если увеличить число соседей?','35':'Какие группы сохранятся при другой perplexity?','38':'Выберите точку: останутся ли те же соседи на всех трёх картах?'}[id];root.prepend(prompt);
 }
 render();
}
document.querySelectorAll('[data-tex]').forEach(el=>katex.render(el.dataset.tex,el,{throwOnError:true,displayMode:true}));
document.querySelectorAll('[data-scene]').forEach(initialize);
window.DimensionLab={data:D,renderAll:()=>document.querySelectorAll('[data-scene]').forEach(r=>r.render()),helpers:{dotp,norm,sub,neighborsInMap:(name,q)=>G.map_neighbors[name][q]}};
})();
