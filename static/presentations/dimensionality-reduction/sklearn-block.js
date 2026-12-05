(()=>{'use strict';
const D=SKLEARN_DATA,C={paper:'#faf9f5',ink:'#172c35',muted:'#526771',line:'#d7dfdc',teal:'#087e88',orange:'#c46039'};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),fmt=x=>Math.abs(x)<1e-8?'0':x.toLocaleString('ru-RU',{maximumFractionDigits:2});
function text(c,s,x,y,size=23,col=C.ink,align='center'){c.font=`${size}px "Avenir Next",Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y);}
function line(c,a,b,col=C.line,w=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function arrow(c,a,b,col=C.teal){line(c,a,b,col,2);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);line(c,b,[b[0]-12*Math.cos(t-.4),b[1]-12*Math.sin(t-.4)],col,2);line(c,b,[b[0]-12*Math.cos(t+.4),b[1]-12*Math.sin(t+.4)],col,2);}
function point(c,p,col,r=5){c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fillStyle=col;c.fill();}
function math(r,tex){katex.render(tex,r.querySelector('.sklearn-formula'),{displayMode:true,throwOnError:true});}
function eigen(ps){let a=0,b=0,d=0;for(const [x,y] of ps){a+=x*x;b+=x*y;d+=y*y;}const theta=.5*Math.atan2(2*b,a-d);return [Math.cos(theta),Math.sin(theta)];}
function model(points){const mean=[0,1].map(j=>points.reduce((s,p)=>s+p[j],0)/points.length),centered=points.map(p=>p.map((x,j)=>x-mean[j]));return {mean,pca:eigen(centered),svd:eigen(points),points};}
window.SklearnBlock={data:D,model};
for(const r of document.querySelectorAll('[data-sklearn]')){
 const id=+r.dataset.sklearn,c=r.querySelector('canvas').getContext('2d',{willReadFrequently:true}),ctl=r.querySelector('.lab-controls');r.state={x:0,y:0,criteria:false,col:0,progress:0,animating:false,examples:false};let token=0;
 if(id===402)ctl.innerHTML='<label>Сдвиг X <input data-key="x" type="range" min="-3" max="3" step="0.1" value="0"><output data-value="x">0</output></label><label>Сдвиг Y <input data-key="y" type="range" min="-3" max="3" step="0.1" value="0"><output data-value="y">0</output></label><button data-action="center">Центрировать</button><button data-action="shift">Сдвинуть облако</button><button data-action="criteria">Критерии</button><button data-action="reset">Сброс</button>';
 if(id===403)ctl.innerHTML='<button data-action="column">Вычесть среднее столбца</button><button data-action="reset">Сброс</button>';
 if(id===29)ctl.innerHTML='<button data-action="examples">Примеры пайплайнов</button>';
 function render(){c.fillStyle=C.paper;c.fillRect(0,0,1450,470);const s=r.state;let out='';
 if(id===401){
  function matrix(x,y,w,h,rows,cols,name,shape,accent=false){for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){c.fillStyle=name==='Σₖ'&&i!==j?'#e9ece8':accent?'#e4b7a4':'#c3deda';c.fillRect(x+j*w/cols+2,y+i*h/rows+2,w/cols-4,h/rows-4);}text(c,name,x+w/2,y-25,30,accent?C.orange:C.teal);text(c,shape,x+w/2,235,25,C.muted);}
  matrix(90,60,260,150,6,10,'X','n × d');text(c,'≈',465,135,45,C.teal);matrix(590,60,78,150,6,3,'Uₖ','n × k',true);text(c,'×',725,130,35,C.muted);matrix(780,60,78,75,3,3,'Σₖ','k × k',true);text(c,'×',920,130,35,C.muted);matrix(980,60,260,75,3,10,'Vₖᵀ','k × d',true);text(c,'Внутренняя размерность k < d',1070,190,23,C.orange);
  text(c,'TruncatedSVD',185,315,27,C.teal);text(c,'X',430,315,30);arrow(c,[470,315],[650,315]);text(c,'SVD',740,315,28);arrow(c,[820,315],[1030,315]);text(c,'Z = XVₖ',1170,315,28,C.teal);
  text(c,'PCA',185,420,27,C.teal);text(c,'X',430,420,30);arrow(c,[470,420],[540,420]);text(c,'Центрирование',670,420,27,C.orange);arrow(c,[800,420],[880,420]);text(c,'SVD',940,420,28);arrow(c,[995,420],[1050,420]);text(c,'Z = X',1140,420,28,C.teal);text(c,'c',1180,429,18,C.teal);text(c,'Vₖ',1215,420,28,C.teal);
  math(r,String.raw`X\approx U_k\Sigma_k V_k^{\mathsf T},\quad Z=XV_k;\qquad X_c=X-\mathbf1\mu^{\mathsf T}`);out='PCA = центрирование + усечённое SVD (без whitening).';
 }
 if(id===402){const ps=D.cloud.map(p=>[p[0]+s.x,p[1]+s.y]),m=model(ps),sc=30;
  [0,1].forEach(j=>{const cx=j?1080:360,cy=245,to=p=>[cx+sc*p[0],cy-sc*p[1]],origin=j?[0,0]:m.mean,v=j?m.svd:m.pca;
   text(c,j?'TruncatedSVD':'PCA',cx,20,29,C.teal);for(let n=-7;n<=7;n++){line(c,to([-7,n]),to([7,n]));line(c,to([n,-7]),to([n,7]));if(n%2===0&&n!==0){text(c,n,...[to([n,0])[0],to([n,0])[1]+17],15,C.muted);text(c,n,to([0,n])[0]-15,to([0,n])[1],15,C.muted);}}
   line(c,to([-7,0]),to([7,0]),C.muted,2);line(c,to([0,-7]),to([0,7]),C.muted,2);text(c,'0',cx-11,cy+18,18,C.muted);text(c,'x',cx+222,cy,20,C.muted);text(c,'y',cx+16,cy-195,20,C.muted);
   c.save();c.beginPath();c.rect(cx-210,cy-210,420,420);c.clip();line(c,to(origin.map((x,i)=>x-15*v[i])),to(origin.map((x,i)=>x+15*v[i])),j?C.orange:C.teal,3);ps.forEach((p,i)=>{if(i%4===0){const z=dot(p.map((x,k)=>x-origin[k]),v),q=origin.map((x,k)=>x+z*v[k]);line(c,to(p),to(q),'#a2b7b2',1.5);}point(c,to(p),C.teal,4);});c.restore();point(c,to(m.mean),C.orange,7);text(c,'μ',to(m.mean)[0]+16,to(m.mean)[1]-17,24,C.orange);
  });
  math(r,s.criteria?String.raw`\text{PCA: }\operatorname{Var}(v^{\mathsf T}x)\to\max\qquad\text{TruncatedSVD: }\sum_i(v^{\mathsf T}x_i)^2\to\max\quad\|v\|=1`:String.raw`\text{PCA: разброс относительно среднего}\qquad\text{TruncatedSVD: относительно начала}`);
  const angle=Math.acos(Math.min(1,Math.abs(dot(m.pca,m.svd))))*180/Math.PI;out=`Сдвиг (${fmt(s.x)}; ${fmt(s.y)}) · Угол между направлениями: ${fmt(angle)}°`;r.result={...m,angle};
 }
 if(id===403){const centered=D.sparse.map(row=>row.map((v,j)=>v-(j<s.col?1:j===s.col?s.progress:0))),nz=a=>a.flat().filter(x=>Math.abs(x)>1e-8).length;
  function matrix(a,x,y,name,columns){text(c,name,x+135,y-57,24,C.teal);a.forEach((row,i)=>row.forEach((v,j)=>{c.fillStyle=Math.abs(v)<1e-8?'#e9ece8':v>0?'#b8d9d4':'#ebc8ba';c.fillRect(x+j*65,y+i*48,62,45);text(c,fmt(v),x+j*65+31,y+i*48+22,25,v< -1e-8?C.orange:C.ink);}));columns.forEach((v,j)=>text(c,v,x+j*65+31,y-20,17,C.muted));}
  matrix(D.sparse,75,90,'Исходная X',['слово 1','слово 2','слово 3','слово 4']);matrix(centered,580,90,'Центрирование X',['слово 1','слово 2','слово 3','слово 4']);matrix(D.compact,1130,90,'TruncatedSVD исходной X',['z₁','z₂']);
  ['текст 1','текст 2','текст 3'].forEach((t,i)=>text(c,t,65,112+i*48,16,C.muted,'right'));arrow(c,[360,155],[530,155],C.orange);text(c,'− μ',445,123,26,C.orange);text(c,'μ = (1, 1, 1, 1)',205,260,23,C.orange);text(c,`Ненулевых: ${nz(D.sparse)} из 12`,205,295,23);text(c,`Ненулевых: ${nz(centered)} из 12`,710,295,23);text(c,'k = 2',1260,260,23,C.muted);
  line(c,[205,320],[205,355],C.teal,2);arrow(c,[205,355],[1200,355]);line(c,[1200,355],[1200,320],C.teal,2);c.fillStyle=C.paper;c.fillRect(520,336,370,38);text(c,'TruncatedSVD: без центрирования',705,355,23,C.teal);
  text(c,'Условный пример масштаба',725,382,17,C.muted);text(c,'100 000 документов × 50 000 слов',350,410,25,C.ink);arrow(c,[680,410],[770,410]);text(c,'100 000 документов × 100 признаков',1110,410,25,C.ink);text(c,'Разреженное представление',350,448,22,C.muted);text(c,'Компактные плотные векторы',1110,448,22,C.muted);
  math(r,String.raw`X_c=X-\mathbf1\mu^{\mathsf T}\qquad Z=XV_k`);out='Без предварительного центрирования. Для текстов: Latent Semantic Analysis (LSA).';r.result={centered,before:nz(D.sparse),after:nz(centered),col:s.col,compact:D.compact};
 }
 if(id===29){const a=170,b=590,d=1130;
  for(const [j,y] of [85,255].entries()){text(c,j?'validation':'train',a,y,28,j?C.orange:C.teal);text(c,j?'transform':'fit_transform',b,y-17,28,C.teal);text(c,'PCA / TruncatedSVD',b,y+22,24);text(c,j?'предсказание':'обучение модели',d,y,28);arrow(c,[280,y],[410,y]);arrow(c,[790,y],[970,y]);}
  arrow(c,[590,125],[590,210]);text(c,'Найденные направления',615,157,21,C.teal,'left');text(c,'и параметры преобразования',615,185,21,C.teal,'left');arrow(c,[1130,125],[1130,210]);text(c,'Обученная модель',1150,172,21,C.teal,'left');
  line(c,[60,320],[1390,320]);text(c,'test',170,365,28,C.orange);text(c,'transform',590,350,28,C.teal);text(c,'PCA / TruncatedSVD',590,386,23);text(c,'предсказание',1000,365,27);text(c,'финальная оценка',1270,365,25,C.orange);arrow(c,[280,365],[410,365]);arrow(c,[790,365],[895,365]);arrow(c,[1090,365],[1150,365]);text(c,'Гиперпараметры выбраны на validation; test используем для финальной оценки.',725,445,23,C.muted);
  math(r,String.raw`\text{fit — только на train}\qquad\text{transform — на любых новых данных}`);out='';
 }
 r.querySelector(':scope > output').textContent=out;r.dataset.ready='true';}
 function sliders(){for(const key of ['x','y']){ctl.querySelector(`[data-key=${key}]`).value=r.state[key];ctl.querySelector(`[data-value=${key}]`).textContent=fmt(r.state[key]);}}
 if(id===402){ctl.querySelectorAll('input').forEach(e=>e.oninput=()=>{r.state[e.dataset.key]=+e.value;sliders();render();});ctl.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.action==='criteria'){r.state.criteria=!r.state.criteria;b.textContent=r.state.criteria?'Скрыть критерии':'Критерии';}else{r.state.x=0;r.state.y=b.dataset.action==='shift'?3:0;if(b.dataset.action==='reset'){r.state.criteria=false;ctl.querySelector('[data-action=criteria]').textContent='Критерии';}sliders();}render();});}
 if(id===403){ctl.querySelector('[data-action=column]').onclick=()=>{const s=r.state;if(s.animating||s.col>=4)return;s.animating=true;const own=++token,start=performance.now();function tick(now){if(token!==own)return;s.progress=Math.min(1,(now-start)/650);render();if(s.progress<1)requestAnimationFrame(tick);else{s.col++;s.progress=0;s.animating=false;ctl.querySelector('[data-action=column]').disabled=s.col===4;render();}}requestAnimationFrame(tick);};ctl.querySelector('[data-action=reset]').onclick=()=>{token++;r.state.col=0;r.state.progress=0;r.state.animating=false;ctl.querySelector('[data-action=column]').disabled=false;render();};}
 if(id===29)ctl.querySelector('button').onclick=e=>{r.state.examples=!r.state.examples;r.closest('.visual').querySelector('.pipeline-examples').hidden=!r.state.examples;e.target.textContent=r.state.examples?'Скрыть примеры':'Примеры пайплайнов';};r.render=render;ctl.onkeydown=e=>e.stopPropagation();render();
}
})();
