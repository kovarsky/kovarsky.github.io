(() => {
'use strict';
const D=window.DIGITS_LAB_DATA, ink='#172c35', muted='#526771', teal='#087e88', orange='#c46039', paper='#faf9f5';
const colors=['#087e88','#c46039','#7960ae','#4d8548','#c14369','#346eb0','#a08324','#96462c','#5c7078','#b355a2'];
const pct=(v,d=2)=>(100*v).toFixed(d).replace('.',',')+'%', num=(v,d=2)=>v.toFixed(d).replace('.',',');
const clamp=v=>Math.max(0,Math.min(1,v));
function gray(v){const c=Math.round(clamp(v/16)*255);return `rgb(${c},${c},${c})`;}
function diverge(v,limit){let t=clamp(Math.abs(v)/limit),a=[247,247,241],b=v<0?[196,96,57]:[8,126,136];return `rgb(${a.map((x,i)=>Math.round(x+(b[i]-x)*t)).join(',')})`;}
function txt(c,s,x,y,size=23,color=ink,align='left'){c.fillStyle=color;c.font=`${size}px "Avenir Next",Arial,sans-serif`;c.textAlign=align;c.fillText(s,x,y);}
function clean(c){c.clearRect(0,0,c.canvas.width,c.canvas.height);c.fillStyle=paper;c.fillRect(0,0,c.canvas.width,c.canvas.height);}
function line(c,x,y,u,v,color='#d7dfdc',width=1){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(u,v);c.stroke();}
function raster(c,values,x,y,size,limit=null){let cell=size/8;values.forEach((v,i)=>{c.fillStyle=limit?diverge(v,limit):gray(v);c.fillRect(x+(i%8)*cell,y+Math.floor(i/8)*cell,cell+.15,cell+.15);});}
function outline(c,i,x,y,size,color=orange){let cell=size/8;c.strokeStyle=color;c.lineWidth=3;c.strokeRect(x+(i%8)*cell+1.5,y+Math.floor(i/8)*cell+1.5,cell-3,cell-3);}
function ramp(c,x,y,w,label,limit,signed=false){for(let i=0;i<w;i++){c.fillStyle=signed?diverge((i/(w-1)*2-1)*limit,limit):gray(i/(w-1)*16);c.fillRect(x+i,y,1,13);}txt(c,signed?num(-limit,1):'0',x,y+38,18);txt(c,num(limit,1),x+w,y+38,18,ink,'right');txt(c,label,x+w/2,y+67,20,muted,'center');}
function restore(label,k,coeff=null){const z=coeff||D.selected_scores[label];return D.mean.map((m,j)=>m+z.slice(0,k).reduce((sum,a,i)=>sum+a*D.components[i][j],0));}
function location(e,canvas){const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height];}
function chart(c,values,x,y,w,h,title,k,{baseline=null,ymin=0,ymax=1,marks=[]}={}){
 const px=i=>x+i/64*w,py=v=>y+h-(v-ymin)/(ymax-ymin)*h;
 txt(c,title,x,y-18,23);[0,.25,.5,.75,1].forEach(t=>{const v=ymin+t*(ymax-ymin),yy=py(v);line(c,x,yy,x+w,yy);txt(c,pct(v,0),x-10,yy+6,17,muted,'right');});
 [0,10,20,30,40,50,64].forEach(i=>{txt(c,''+i,px(i),y+h+26,18,muted,'center');});
 if(baseline!==null){c.setLineDash([8,6]);line(c,x,py(baseline),x+w,py(baseline),orange,2);c.setLineDash([]);}
 c.strokeStyle=teal;c.lineWidth=3;c.beginPath();let started=false;values.forEach((v,i)=>{if(v===null)return;if(!started){c.moveTo(px(i),py(v));started=true;}else c.lineTo(px(i),py(v));});c.stroke();
 marks.forEach(i=>{c.beginPath();c.arc(px(i),py(values[i]),3.5,0,Math.PI*2);c.fillStyle=teal;c.fill();});
 line(c,px(k),y,px(k),y+h,orange,2);c.beginPath();c.arc(px(k),py(values[k]),6,0,Math.PI*2);c.fillStyle=orange;c.fill();
}
const componentLimit=Math.max(...D.components.slice(0,16).flat().map(Math.abs));
window.DigitsLab={data:D,restore,draw:{txt,clean,line,raster},format:{pct,num}};
for(const root of document.querySelectorAll('[data-digits-lab]')){
 const mode=root.dataset.digitsLab,canvas=root.querySelector('canvas'),c=canvas?.getContext('2d');
 const state={k:mode==='results'?20:10,label:3,coeff:Array(5).fill(0),pixel:0,pair:[18,19],x:0,y:1,colored:false,visible:Array(10).fill(true),hover:-1};
 root.state=state;
 const output=root.querySelector('output');
 function gallery(){clean(c);for(let label=0;label<10;label++){let x=100+label*128;txt(c,''+label,x+44,27,26,teal,'center');for(let row=0;row<5;row++)raster(c,D.images[D.examples[label][row]],x,45+row*100,88);} }
 function vector(){clean(c);const a=D.images[0];['Изображение 8 × 8','Яркости 8 × 8','Вектор: 64 координаты','Все 1797 × 64'].forEach((t,i)=>txt(c,t,[5,340,700,1100][i],35,24));
 raster(c,a,10,100,256);outline(c,state.pixel,10,100,256);
 for(let i=0;i<64;i++){let x=340+i%8*38,y=100+Math.floor(i/8)*32; c.fillStyle=i===state.pixel?'#f3d9c8':'#edf0e9';c.fillRect(x,y,36,30);txt(c,''+a[i],x+18,y+22,19,ink,'center');
 }
 const start=Math.max(0,Math.min(56,state.pixel-3));
 txt(c,'x =',725,234,28,teal);line(c,795,85,795,384,teal,2);line(c,795,85,810,85,teal,2);line(c,795,384,810,384,teal,2);line(c,890,85,890,384,teal,2);line(c,875,85,890,85,teal,2);line(c,875,384,890,384,teal,2);
 txt(c,start?'⋮':'',842,105,24,muted,'center');
 for(let j=0;j<8;j++){const i=start+j,vy=111+j*31;c.fillStyle=i===state.pixel?'#f3d9c8':'#e5eeea';c.fillRect(810,vy,65,29);txt(c,''+a[i],842,vy+21,21,ink,'center');txt(c,`x[${i}]`,915,vy+21,19,muted);}
 txt(c,start<56?'⋮':'',842,378,24,muted,'center');
 txt(c,'→',300,235,32,teal,'center');txt(c,'→',675,235,32,teal,'center');txt(c,'→',1070,235,32,teal,'center');
 const heat=document.createElement('canvas');heat.width=64;heat.height=1797;let ctx=heat.getContext('2d'),img=ctx.createImageData(64,1797);D.images.forEach((row,i)=>row.forEach((v,j)=>{let o=(i*64+j)*4,q=Math.round(v/16*255);img.data.set([q,q,q,255],o);}));ctx.putImageData(img,0,0);c.imageSmoothingEnabled=false;c.drawImage(heat,1110,85,300,340);
 txt(c,'Строки: изображения',1110,456,20,muted);txt(c,'64 координаты · показан фрагмент',705,420,19,muted);txt(c,'Пиксели: слева направо, сверху вниз',340,430,21,muted);
 output.textContent=`Строка ${Math.floor(state.pixel/8)+1}, столбец ${state.pixel%8+1} → x[${state.pixel}] = ${a[state.pixel]}`;
 root.result={pixel:state.pixel,value:a[state.pixel]};}
 function redundancy(){clean(c);txt(c,'Средняя яркость',15,30,25);raster(c,D.mean,20,85,232);ramp(c,20,340,232,'Яркость',16);
 let vmax=Math.max(...D.pixel_variances);txt(c,'Изменчивость пикселей',325,30,25);raster(c,D.pixel_variances.map(v=>v/vmax*16),350,85,232);ramp(c,350,340,232,'Дисперсия',vmax);
 txt(c,'Ковариационная матрица',690,30,25);let m=Math.max(...D.covariance.flat().map(Math.abs));D.covariance.forEach((row,i)=>row.forEach((v,j)=>{c.fillStyle=diverge(v,m);c.fillRect(710+j*5.5,72+i*5.5,5.6,5.6);}));txt(c,'0',703,450,18);txt(c,'63 · индекс пикселя',1070,450,18,muted,'right');txt(c,'0',685,86,18);txt(c,'63',677,420,18);
 c.strokeStyle=orange;c.lineWidth=2;c.strokeRect(710+state.pair[1]*5.5,72+state.pair[0]*5.5,5.5,5.5);
 txt(c,'Пара пикселей',1180,45,24);raster(c,D.mean,1195,95,192);state.pair.forEach(i=>outline(c,i,1195,95,192));ramp(c,1170,340,240,'Ковариация',m,true);
 output.textContent=`Пиксели ${state.pair[0]} и ${state.pair[1]}: ковариация ${num(D.covariance[state.pair[0]][state.pair[1]])}`;root.result={pair:state.pair,covariance:D.covariance[state.pair[0]][state.pair[1]]};}
 function components(){clean(c);for(let i=0;i<16;i++){let x=25+i%4*190,y=5+Math.floor(i/4)*137;raster(c,D.components[i],x,y,96,componentLimit);txt(c,`PC${i+1} · ${pct(D.variance[i],1)}`,x+48,y+123,21,ink,'center');}
 txt(c,'Среднее изображение',920,30,25);raster(c,D.mean,1010,55,144);ramp(c,990,215,184,'Яркость',16);ramp(c,925,335,330,'Коэффициент компоненты',componentLimit,true);
 txt(c,'Дисперсия первых 16 компонент',1100,450,22,ink,'center');D.variance.slice(0,16).forEach((v,i)=>{c.fillStyle=teal;c.fillRect(900+i*29,550-v*520,20,v*520);txt(c,''+(i+1),910+i*29,575,15,muted,'center');});}
 function constructor(){clean(c);txt(c,'Среднее',56,30,23,ink,'center');raster(c,D.mean,8,90,96);
 for(let i=0;i<5;i++){let x=170+i*174;txt(c,'+',x-32,148,30,teal,'center');txt(c,`PC${i+1}`,x+48,30,23,ink,'center');raster(c,D.components[i],x,65,96,componentLimit);txt(c,`× ${num(state.coeff[i])}`,x+48,202,23,teal,'center');}
 txt(c,'=',1047,148,32,teal,'center');const result=restore(state.label,5,state.coeff);raster(c,result,1090,65,144);raster(c,D.images[D.selected_indices[state.label]],1280,65,144);txt(c,'Восстановление',1162,245,21,ink,'center');txt(c,'Оригинал',1352,245,21,ink,'center');root.result={coefficients:[...state.coeff],reconstructed:result,label:state.label};}
 function reconstruction(){clean(c);const ks=[null,1,2,5,10,20,40,64,state.k];ks.forEach((k,j)=>{let x=30+j*105;txt(c,k===null?'Оригинал':j===8?`k = ${k}`:''+k,x+26,25,20,j===8?orange:ink,'center');if(k!==null)txt(c,pct(D.cumulative[k],1),x+26,50,17,muted,'center');for(let label=0;label<10;label++)raster(c,k===null?D.images[D.selected_indices[label]]:restore(label,k),x,65+label*49,43);});
 chart(c,D.cumulative,1035,100,370,270,'Сохранённая дисперсия',state.k);txt(c,'Количество компонент k',1220,420,22,muted,'center');txt(c,`k = ${state.k}: ${pct(D.cumulative[state.k])}`,1220,485,26,teal,'center');
 root.querySelector('.lab-controls output').textContent=state.k;root.querySelector('.digits-stat').textContent=`MSE на пиксель (test): ${num(D.reconstruction_error[state.k])} · сохранено ${pct(D.cumulative[state.k])} дисперсии`;
 root.result={k:state.k,error:D.reconstruction_error[state.k],variance:D.cumulative[state.k],reconstructed:restore(3,state.k)};}
 let points=[];
 function scatter(){clean(c);const a=state.x,b=state.y,xs=D.coordinates.map(p=>p[a]),ys=D.coordinates.map(p=>p[b]);let lowX=Math.min(...xs)-3,highX=Math.max(...xs)+3,lowY=Math.min(...ys)-3,highY=Math.max(...ys)+3,scale=Math.min(980/(highX-lowX),365/(highY-lowY));let centerX=(lowX+highX)/2,centerY=(lowY+highY)/2;const px=v=>570+(v-centerX)*scale,py=v=>220-(v-centerY)*scale;
 line(c,60,420,1080,420,ink);line(c,60,20,60,420,ink);txt(c,`PC${a+1} · ${pct(D.variance[a])}`,570,462,22,teal,'center');txt(c,`PC${b+1} · ${pct(D.variance[b])}`,70,24,22,teal);for(let v=Math.ceil(lowX/10)*10;v<=highX;v+=10)txt(c,''+v,px(v),442,16,muted,'center');for(let v=Math.ceil(lowY/10)*10;v<=highY;v+=10)txt(c,''+v,50,py(v)+5,16,muted,'right');
 points=[];D.coordinates.forEach((p,i)=>{if(state.colored&&!state.visible[D.labels[i]])return;let x=px(p[a]),y=py(p[b]);points.push({x,y,i});c.beginPath();c.arc(x,y,3.3,0,Math.PI*2);c.fillStyle=state.colored?colors[D.labels[i]]:'#627984';c.globalAlpha=.65;c.fill();});c.globalAlpha=1;
 if(state.hover>=0){let i=state.hover,p=points.find(p=>p.i===i);if(p){c.strokeStyle=orange;c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,8,0,Math.PI*2);c.stroke();raster(c,D.images[i],1180,75,192);txt(c,`Цифра ${D.labels[i]}`,1276,315,26,ink,'center');txt(c,`PC${a+1}: ${num(D.coordinates[i][a])}`,1276,355,22,muted,'center');txt(c,`PC${b+1}: ${num(D.coordinates[i][b])}`,1276,390,22,muted,'center');}}else{txt(c,'Наведите на точку',1276,180,23,muted,'center');txt(c,'для просмотра цифры',1276,214,21,muted,'center');}
 root.result={axes:[a,b],colored:state.colored,count:points.length,hover:state.hover};}
 function results(){clean(c);const k=state.k,r=D.results[k-1];chart(c,[null,...D.results.map(r=>r.accuracy)],90,45,850,120,'Accuracy на test',k,{baseline:D.baseline_accuracy,marks:[2,5,10,20,64]});chart(c,D.cumulative,90,260,850,120,'Сохранённая дисперсия на train',k);txt(c,'kNN без PCA',940,215,19,orange,'right');txt(c,'Число компонент',510,417,20,muted,'center');
 txt(c,`Восстановление · ${k} компонент`,1200,35,23,ink,'center');[0,3,7].forEach((label,i)=>{let y=65+i*110;raster(c,D.images[D.selected_indices[label]],1060,y,80);raster(c,restore(label,k),1245,y,80);txt(c,'→',1190,y+48,29,teal,'center');});txt(c,'Оригинал',1100,410,19,muted,'center');txt(c,'PCA',1285,410,19,muted,'center');
 root.querySelector('.lab-controls output').textContent=k;root.querySelector('.digits-stat').textContent=`${k} признаков · дисперсия ${pct(r.explained_variance)} · Accuracy ${pct(r.accuracy)} · размерность меньше в ${num(r.compression_ratio,1)} раза`;
 root.result={...r,reconstructed:restore(3,k)};}
 const draw={gallery,vector,redundancy,components,constructor,reconstruction,scatter,results,pipeline:()=>{}}[mode];
 if(mode==='vector'||mode==='redundancy')canvas.addEventListener('pointermove',e=>{const [x,y]=location(e,canvas);if(mode==='vector'&&x>=10&&x<266&&y>=100&&y<356){state.pixel=Math.floor((y-100)/32)*8+Math.floor((x-10)/32);draw();}if(mode==='redundancy'&&x>=710&&x<1062&&y>=72&&y<424){state.pair=[Math.floor((y-72)/5.5),Math.floor((x-710)/5.5)];draw();}});
 if(mode==='constructor'){
 const select=root.querySelector('[data-digit]');for(let label=0;label<10;label++)select.add(new Option(''+label,''+label));select.value='3';
 const box=root.querySelector('.digits-coefficients');for(let i=0;i<5;i++){const label=document.createElement('label');label.innerHTML=`PC${i+1}<input type="range" step="0.01" data-coeff="${i}" aria-label="Коэффициент PC${i+1}"><output></output>`;box.append(label);label.querySelector('input').addEventListener('input',e=>{state.coeff[i]=+e.target.value;sync(false);draw();});}
 function sync(resetRanges=true){box.querySelectorAll('input').forEach((input,i)=>{if(resetRanges){input.min=Math.floor(Math.min(-3*D.slider_scales[i],D.selected_scores[state.label][i])*100)/100;input.max=Math.ceil(Math.max(3*D.slider_scales[i],D.selected_scores[state.label][i])*100)/100;}input.value=state.coeff[i];input.nextElementSibling.textContent=num(state.coeff[i]);});}
 select.addEventListener('change',()=>{state.label=+select.value;state.coeff=D.selected_scores[state.label].slice(0,5);sync();draw();});root.querySelector('[data-action=mean]').onclick=()=>{state.coeff=Array(5).fill(0);sync();draw();};root.querySelector('[data-action=restore]').onclick=()=>{state.coeff=D.selected_scores[state.label].slice(0,5);sync();draw();};sync();
 }
 if(mode==='reconstruction'||mode==='results')root.querySelector('[data-k]').addEventListener('input',e=>{state.k=+e.target.value;draw();});
 if(mode==='scatter'){
 const selects=[...root.querySelectorAll('[data-axis]')];selects.forEach((select,j)=>{for(let i=0;i<6;i++)select.add(new Option('PC'+(i+1),''+i));select.value=j;select.onchange=()=>{let axis=select.dataset.axis,other=axis==='x'?'y':'x';state[axis]=+select.value;if(state[axis]===state[other]){state[other]=(state[axis]+1)%6;root.querySelector(`[data-axis=${other}]`).value=state[other];}state.hover=-1;draw();};});
 const legend=root.querySelector('.digits-legend');for(let i=0;i<10;i++){let b=document.createElement('button');b.textContent=i;b.style.color=colors[i];b.disabled=true;b.setAttribute('aria-pressed','true');b.onclick=()=>{state.visible[i]=!state.visible[i];b.setAttribute('aria-pressed',state.visible[i]);state.hover=-1;draw();};legend.append(b);}
 root.querySelector('[data-action=classes]').onclick=e=>{state.colored=!state.colored;e.target.textContent=state.colored?'Скрыть классы':'Показать классы';legend.querySelectorAll('button').forEach(b=>b.disabled=!state.colored);draw();};
 canvas.addEventListener('pointermove',e=>{const [x,y]=location(e,canvas);let closest=null,distance=100;points.forEach(p=>{let d=(x-p.x)**2+(y-p.y)**2;if(d<distance){distance=d;closest=p;}});state.hover=closest?.i??-1;draw();});
 }
 if(mode==='results'){const five=D.results[4];root.querySelector('.digits-five-components').textContent=`5 компонент: ${pct(five.explained_variance)} дисперсии и ${pct(five.accuracy)} Accuracy.`;const a=D.baseline_accuracy,b=D.results[19].accuracy;root.closest('section').querySelector('.digits-headline').innerHTML=`<strong>64 пикселя — ${pct(a)}</strong><strong>20 компонент — ${pct(b)}</strong><span>В 3,2 раза меньше признаков · разница ${num((a-b)*100)} п. п.</span>`;}
 draw();root.dataset.ready='true';
}
})();
