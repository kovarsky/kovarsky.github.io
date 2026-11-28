(() => {
'use strict';
const D=window.EDA,scenes=new Set(['eda-view','eda-measure','eda-table','eda-ranked','eda-classes','eda-spurious','eda-spatial','eda-annotations','eda-duplicates']);
const cache=new Map();
function load(src){if(!cache.has(src))cache.set(src,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error(src));im.src=src;}));return cache.get(src);}
function backgroundExperiment(q){
 const make=(agreement)=>[0,1].flatMap(label=>Array.from({length:100},(_,i)=>({label,bg:i<agreement?label:1-label})));
 const train=make(q),test=make(50),prediction=[0,1].map(bg=>{const a=train.filter(r=>r.bg===bg);return a.filter(r=>r.label===1).length>a.length/2?1:0;});
 const accuracy=rows=>rows.filter(r=>prediction[r.bg]===r.label).length/rows.length;
 return {train,test,prediction,trainAccuracy:accuracy(train),testAccuracy:accuracy(test)};
}
async function init(root){
 const scene=root.dataset.scene,c=root.querySelector('canvas'),g=c.getContext('2d'),controls=root.querySelector('.lab-controls'),out=root.querySelector('output');
 const ink='#172c35',teal='#087e88',orange='#c46039',muted='#526771',paper='#faf9f5',colors=[teal,orange,'#77669d'];
 c.width=['eda-view','eda-ranked'].includes(scene)?1500:900;c.height=scene==='eda-view'?455:scene==='eda-ranked'?510:700;
 const sprite=await load('assets/eda/amcd-sprite.jpg'),pictures={};
 if(scene==='eda-annotations')await Promise.all(D.packed.flatMap(r=>['','-mask','-overlay'].map(async suffix=>{pictures[r.id+suffix]=await load(`assets/eda/packed/${r.id}${suffix}${suffix==='-mask'?'.png':'.jpg'}`);} )));
 if(scene==='eda-duplicates')pictures.jpeg=await load('assets/eda/dhash-jpeg.jpg');
 const text=(s,x,y,size=23,color=ink,align='center')=>{g.fillStyle=color;g.font=`${size}px "Avenir Next",Arial,sans-serif`;g.textAlign=align;g.fillText(String(s),x,y);};
 const line=(x,y,u,v,color=muted,width=1)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();};
 const num=(v,d=1)=>Number(v).toFixed(d).replace('.',',');
 const clear=()=>{g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);};
 const photo=(id,x,y,w,h=w)=>{const t=D.tile,q=Math.min(w,h);g.drawImage(sprite,(id%D.columns)*t,Math.floor(id/D.columns)*t,t,t,x+(w-q)/2,y+(h-q)/2,q,q);};
 const fit=(im,x,y,w,h)=>{const q=Math.min(w/im.width,h/im.height);g.drawImage(im,x+(w-im.width*q)/2,y+(h-im.height*q)/2,im.width*q,im.height*q);};
 const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
 const state={feature:'brightness',photo:0,q:90,annotation:8479};let draw=()=>{};
 function select(key,label,items){const lab=document.createElement('label');lab.append(label+' ');const el=document.createElement('select');el.dataset.key=key;for(const [v,s] of items){const opt=document.createElement('option');opt.value=v;opt.textContent=s;el.append(opt);}el.value=state[key];el.onchange=()=>{state[key]=el.value;draw();};lab.append(el);controls.append(lab);}
 const fields={brightness:'Средняя интенсивность',contrast:'Контраст',dark_fraction:'Доля тёмных пикселей',width:'Ширина изображения',r_mean:'Средний красный канал'};
 const value=(r,key)=>key==='dark_fraction'?num(r[key]*100)+'%':num(r[key],key==='width'?0:1);
 function grid(ids,x,y,size,cols=4,gap=8,caption=null){ids.forEach((id,k)=>{const xx=x+k%cols*(size+gap),yy=y+Math.floor(k/cols)*(size+(caption?24:0)+gap);photo(id,xx,yy,size);if(caption)text(caption(D.rows[id]),xx+size/2,yy+size+19,16,muted);});}
 function axes(x,y,w,h,xmax,ymax,xlabel,ylabel){line(x,y,x,y+h);line(x,y+h,x+w,y+h);[0,.5,1].forEach(t=>{text(num(t*xmax,xmax<=1?1:0),x+t*w,y+h+23,18,muted);text(num(t*ymax,ymax<1?3:0),x-10,y+h-t*h+6,18,muted,'right');});text(xlabel,x+w/2,y+h+53,21,muted);text(ylabel,x,y-13,21,muted,'left');}
 if(scene==='eda-view')draw=()=>{
  clear();text('Случайная выборка',400,28,27,teal);text('Выборка по классам',1090,28,27,teal);
  grid(D.random_ids,205,48,89);Object.entries(D.class_ids).forEach(([label,ids],j)=>{text(D.rows[ids[0]].label_ru,1090,58+j*128,19,muted);grid(ids,890,68+j*128,90);});
  text('16 из 700 файлов',400,448,20,muted);text('4 снимка из каждого из 3 классов',1090,448,20,muted);root.result={random:D.random_ids};
 };
 else if(scene==='eda-measure'){
  select('photo','Фотография',[[0,'Яблоко'],[140,'Морковь'],[280,'Кокос'],[490,'Гибискус']]);
  draw=()=>{clear();const r=D.rows[+state.photo];photo(r.id,25,35,375);text(r.label_ru,210,445,29,teal);text(`ID ${r.id} · ${r.filename}`,210,478,19,muted);const rows=[['Размер',`${r.width} × ${r.height} × 3`],['Соотношение сторон',num(r.aspect,2)],['Средняя интенсивность',value(r,'brightness')],['Контраст',value(r,'contrast')],['Тёмные пиксели',value(r,'dark_fraction')],['Средние R / G / B',[r.r_mean,r.g_mean,r.b_mean].map(v=>num(v)).join(' / ')]];rows.forEach(([k,v],i)=>{text(k,460,70+i*70,21,muted,'left');text(v,460,101+i*70,25,teal,'left');});text('Размеры измерены до любых преобразований',450,565,24);text('512 × 512: 548 файлов     556 × 556: 152 файла',450,609,24,teal);text('700 файлов · 10 классов · по 70 файлов каждого класса',450,660,22,muted);root.result=r;};
 }else if(scene==='eda-table'){
  select('photo','Строка таблицы',D.random_ids.slice(0,8).map(id=>[id,`ID ${id} · ${D.rows[id].label_ru}`]));state.photo=D.random_ids[0];controls.querySelector('select').value=state.photo;
  draw=()=>{clear();const rows=D.random_ids.slice(0,8).map(id=>D.rows[id]);['ID','Класс','Яркость','Контраст','Ширина'].forEach((v,i)=>text(v,[25,125,475,620,775][i],35,22,teal,'left'));rows.forEach((r,i)=>{const y=77+i*40;if(r.id===+state.photo){g.fillStyle='#e0eeeb';g.fillRect(10,y-28,875,39);} [r.id,r.label_ru,num(r.brightness),num(r.contrast),r.width].forEach((v,k)=>text(v,[25,125,475,620,775][k],y,21,ink,'left'));});const r=D.rows[+state.photo];photo(r.id,75,420,230);text(`ID ${r.id}: ${r.label_ru}`,570,475,28,teal);text(`Яркость ${num(r.brightness)} · контраст ${num(r.contrast)}`,570,522,25);text('Одна строка — одно изображение',570,585,23,muted);root.result=r;};
 }else if(scene==='eda-ranked'){
  select('feature','Характеристика',Object.entries(fields));
  draw=()=>{clear();const k=state.feature,sorted=[...D.rows].sort((a,b)=>a[k]-b[k]||a.id-b.id),max=Math.max(...sorted.map(r=>r[k]))||1,min=0,bins=Array(30).fill(0);sorted.forEach(r=>bins[Math.min(29,Math.floor(r[k]/max*30))]++);const top=Math.max(...bins);bins.forEach((v,i)=>{g.fillStyle=teal;g.fillRect(65+i*45,125-v/top*85,42,v/top*85);});text('Число изображений',65,25,19,muted,'left');text(top,52,48,18,muted,'right');text('0',65,149,18,muted);text(value(sorted.at(-1),k),1415,149,18,muted);text(fields[k],750,149,21,muted);const groups=[sorted.slice(0,8),sorted.slice(346,354),sorted.slice(-8).reverse()];groups.forEach((rs,j)=>{text(['Минимальные значения','Середина распределения','Максимальные значения'][j],250+j*500,196,26,teal);grid(rs.map(r=>r.id),30+j*500,215,104,4,8,r=>`#${r.id}: ${value(r,k)}`);});root.result={feature:k,groups:groups.map(a=>a.map(r=>r.id)),hist:bins};};
 }else if(scene==='eda-classes')draw=()=>{
  clear();const groups=D.compare_labels.map(l=>D.rows.filter(r=>r.label===l)),hist=groups.map(rs=>{const a=Array(30).fill(0);rs.forEach(r=>a[Math.min(29,Math.floor(r.brightness/255*30))]+=1/(rs.length*8.5));return a;}),top=Math.max(...hist.flat())*1.15;
  axes(90,70,730,190,255,top,'Средняя интенсивность','Плотность');hist.forEach((a,j)=>{g.strokeStyle=colors[j];g.lineWidth=3;g.beginPath();a.forEach((v,i)=>{const x=90+i*730/30,y=260-v/top*190;if(i===0)g.moveTo(x,y);else g.lineTo(x,y);g.lineTo(x+730/30,y);});g.stroke();});
  groups.forEach((rs,j)=>text(`${rs[0].label_ru} · n = ${rs.length}`,160+j*290,340,22,colors[j]));
  axes(90,400,730,205,255,100,'Средняя интенсивность','Контраст (std)');groups.forEach((rs,j)=>rs.forEach(r=>dot(90+r.brightness/255*730,605-r.contrast/100*205,4,colors[j])));text('Различия распределений есть, но классы перекрываются',450,695,23,teal);root.result={groups:groups.map(a=>a.map(r=>r.id)),hist};
 };
 else if(scene==='eda-spurious'){
  const lab=document.createElement('label');lab.textContent='Связь фона и класса';const el=document.createElement('input');el.type='range';el.min=50;el.max=100;el.value=state.q;el.dataset.key='q';el.oninput=()=>{state.q=+el.value;draw();};lab.append(el);controls.append(lab);
  draw=()=>{clear();const r=backgroundExperiment(state.q);text('Форма — класс; цвет фона — подсказка',450,30,27,teal);for(let k=0;k<24;k++){const label=k<12?0:1,idx=Math.round(k%12*99/11),row=r.train[label*100+idx],x=22+k%12*73,y=65+label*95;g.fillStyle=row.bg===0?'#b6d5e3':'#e5d4b5';g.fillRect(x,y,64,77);g.fillStyle=ink;g.beginPath();if(!label)g.arc(x+32,y+38,21,0,7);else{g.moveTo(x+32,y+14);g.lineTo(x+9,y+59);g.lineTo(x+55,y+59);g.closePath();}g.fill();}text('Обучение: 200 примеров · по 100 каждого класса',450,290,25);text('Голубой фон',525,345,22,muted);text('Бежевый фон',735,345,22,muted);[0,1].forEach(label=>{text(label?'Треугольники':'Круги',125,390+label*42,25,ink,'left');[0,1].forEach(bg=>text(r.train.filter(a=>a.label===label&&a.bg===bg).length,525+bg*210,390+label*42,28,teal));});text('Классификатор видит только фон',450,489,28,teal);text(`Точность на обучении: ${num(r.trainAccuracy*100,0)}%`,450,541,35);text(`Контроль без связи фона и класса: ${num(r.testAccuracy*100,0)}%`,450,595,30,orange);text(`Связь в обучении: ${state.q}% · контроль: 200 примеров`,450,665,22,muted);root.result=r;};
 }else if(scene==='eda-spatial'){
  function raster(a,x,y,size,max=255,heat=false){const t=document.createElement('canvas');t.width=t.height=28;const ctx=t.getContext('2d'),im=ctx.createImageData(28,28);a.forEach((v,i)=>{const p=Math.min(1,v/max);im.data.set(heat?[Math.round(250-242*p),Math.round(249-123*p),Math.round(245-109*p),255]:[v,v,v,255],i*4);});ctx.putImageData(im,0,0);g.imageSmoothingEnabled=false;g.drawImage(t,x,y,size,size);g.imageSmoothingEnabled=true;}
  draw=()=>{clear();text('Примеры',235,28,24,teal);text('Среднее',570,28,24,teal);text('Std',765,28,24,teal);D.mnist.forEach((r,j)=>{const y=60+j*190;text(`${r.label} · n = ${r.count}`,20,y+22,23,ink,'left');r.examples.forEach((a,k)=>raster(a,155+k%3*87,y+Math.floor(k/3)*80,72));raster(r.mean,495,y,150);raster(r.std,690,y,150,128,true);});text('Среднее: шкала 0–255',250,660,23,muted);for(let x=0;x<180;x++){const p=x/179;g.fillStyle=`rgb(${250-242*p},${249-123*p},${245-109*p})`;g.fillRect(570+x,638,1,20);}text('0',555,657,20,muted,'right');text('128',765,657,20,muted,'left');text('Стандартное отклонение: единая шкала для трёх классов',450,695,21,muted);root.result=D.mnist;};
 }else if(scene==='eda-annotations'){
  select('annotation','Фотография',D.packed.map(r=>[r.id,`${r.id} · ${r.label}`]));
  draw=()=>{clear();const r=D.packed.find(r=>r.id===+state.annotation);text('Фотография + полигоны',225,27,24,teal);text('Пиксельная маска',675,27,24,teal);fit(pictures[r.id+'-overlay'],5,45,435,260);fit(pictures[r.id+'-mask'],460,45,435,260);const p=r.object_fraction;g.fillStyle='#d6ded9';g.fillRect(80,345,740,30);g.fillStyle=teal;g.fillRect(80,345,740*p,30);text(`Объекты: ${num(p*100)}%`,80,328,25,teal,'left');text(`Фон: ${num((1-p)*100)}%`,820,328,25,muted,'right');text(`1 изображение · ${r.objects} объектов · ${r.width} × ${r.height} пикселей`,450,416,24);const labels=[23,37,59];labels.forEach((id,j)=>{const rs=D.packed.filter(a=>a.original_annotation_classes[0]===id),y=476+j*58;text(rs[0].label,20,y+6,22,ink,'left');rs.forEach((a,k)=>{const x=360+a.object_fraction*480;dot(x,y+(k-(rs.length-1)/2)*5,a.id===r.id?8:5,colors[j]);});text(`n = ${rs.length}`,860,y+6,21,muted);});line(360,620,840,620);[0,.5,1].forEach(v=>text(`${v*100}%`,360+v*480,648,20,muted));text('Доля пикселей объектов · точка = фотография',540,680,23,teal);root.result=r;};
 }else if(scene==='eda-duplicates')draw=()=>{
  clear();const h=D.hash_example;photo(h.i,50,35,190);fit(pictures.jpeg,280,35,190,190);text('Оригинал',145,255,22,teal);text('180 × 180 · JPEG 35',375,255,22,teal);text(`dHash: расстояние ${h.distance}`,680,120,28,teal);text('Размер и сжатие изменены',680,163,22,muted);text('Близкие пары из AMCD',450,305,26,teal);D.pairs.forEach((p,j)=>{const x=25+(j%2)*450,y=330+Math.floor(j/2)*155;photo(p.i,x,y,120);photo(p.j,x+135,y,120);text(`#${p.i} / #${p.j}`,x+338,y+45,22);text(`d = ${p.distance}`,x+338,y+83,25,teal);});text('Учебное разбиение: один снимок → train, похожий → validation',450,667,22,orange);text('Проверяем пары до разбиения: похожие сцены могут дать утечку',450,698,22,muted);root.result={pairs:D.pairs,jpeg:h};
 };
 root.state=state;root.draw=draw;draw();root.dataset.ready='true';
}
window.ImageEDA={scenes,init,backgroundExperiment};
})();
