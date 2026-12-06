(()=>{'use strict';
const D=PCA_MATH_DATA,P=D.points,N=P.length,C={paper:'#faf9f5',ink:'#172c35',data:'#526771',teal:'#087e88',orange:'#c46039',purple:'#7955a1',red:'#bd403b',grid:'#d7dfdc'};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),fmt=(x,d=3)=>x.toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d}),texnum=x=>x.toFixed(3).replace('.', '{,}');
const best=Math.atan2(D.axes[0][1],D.axes[0][0])*180/Math.PI;
function projection(angle){const a=angle*Math.PI/180,v=[Math.cos(a),Math.sin(a)],z=P.map(p=>dot(p,v)),restored=z.map(t=>v.map(x=>x*t)),kept=z.reduce((s,x)=>s+x*x,0)/N,error=P.reduce((s,p,i)=>s+p.reduce((t,x,j)=>t+(x-restored[i][j])**2,0),0)/N;return {v,z,restored,kept,error,total:D.total,points:P};}
function text(c,s,x,y,size=23,color=C.ink,align='center'){c.fillStyle=color;c.font=`${size}px "Avenir Next",Arial`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function line(c,a,b,color=C.grid,width=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function arrow(c,a,b,color=C.teal,width=3){line(c,a,b,color,width);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);for(const d of [-.4,.4])line(c,b,[b[0]-12*Math.cos(t+d),b[1]-12*Math.sin(t+d)],color,width);}
function point(c,p,color=C.data,r=2){c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
function clear(c,w,h){c.fillStyle=C.paper;c.fillRect(0,0,w,h);}
function math(el,s){katex.render(s,el,{displayMode:true,throwOnError:true});}
const formula=s=>katex.renderToString(s,{displayMode:true,throwOnError:true});
function grid(c,cx,cy,scale,xrange=4.5,yrange=3){const to=p=>[cx+p[0]*scale,cy-p[1]*scale];for(let i=-Math.floor(xrange);i<=xrange;i++)line(c,to([i,-yrange]),to([i,yrange]));for(let i=-Math.floor(yrange);i<=yrange;i++)line(c,to([-xrange,i]),to([xrange,i]));line(c,to([-xrange,0]),to([xrange,0]),'#a9b8b9');line(c,to([0,-yrange]),to([0,yrange]),'#a9b8b9');return to;}
function cloud(c,to,points=P){c.globalAlpha=.38;for(const p of points)point(c,to(p),C.data,1.7);c.globalAlpha=1;}
function axis(c,to,v,color,extent=4){arrow(c,to(v.map(x=>-x*extent)),to(v.map(x=>x*extent)),color,2.4);}
function strip(c,z,cx,y,scale,color){arrow(c,[cx-4.3*scale,y],[cx+4.3*scale,y],C.data,1.2);for(let t=-4;t<=4;t+=2){line(c,[cx+t*scale,y-5],[cx+t*scale,y+5],C.data);text(c,String(t),cx+t*scale,y+25,17,C.data);}c.globalAlpha=.2;for(const t of z)point(c,[cx+t*scale,y],color,2.4);c.globalAlpha=1;text(c,'z',cx+4.55*scale,y,19,C.data);}
for(const root of document.querySelectorAll('[data-pca-math]')){
 const mode=root.dataset.pcaMath,canvas=root.querySelector('canvas'),c=canvas.getContext('2d');
 if(mode==='variance'){
  clear(c,1450,450);const runs=[projection(best+90),projection(best)];runs.forEach((r,j)=>{const cx=360+j*730,to=grid(c,cx,185,49,4.7,2.8);text(c,j?'Вдоль рыбы':'Поперёк рыбы',cx,20,25,j?C.teal:C.orange);const color=j?C.teal:C.orange;
   c.globalAlpha=.32;for(let i=0;i<N;i+=75)line(c,to(P[i]),to(r.restored[i]),color);c.globalAlpha=1;axis(c,to,r.v,color,j?3.8:3.0);cloud(c,to);strip(c,r.z,cx,385,49,color);});
  root.querySelector('.pca-variance-values').innerHTML=runs.map((r,j)=>`<span style="color:${j?C.teal:C.orange}">Дисперсия проекций: <strong>${fmt(r.kept)}</strong></span>`).join('');
  math(root.querySelector('.pca-math-formula'),String.raw`z_i=\mathbf x_i^{\mathsf T}\mathbf v,\quad\|\mathbf v\|=1,\qquad\operatorname{Var}(z)=\frac1n\sum_i z_i^2\longrightarrow\max`);root.result={runs,points:P};
 }else if(mode==='components'){
  clear(c,790,380);const to=grid(c,395,190,57,4.7,2.8);cloud(c,to);D.axes.forEach((v,j)=>{const color=j?C.purple:C.teal;axis(c,to,v,color,j?2.45:3.85);const q=to(v.map(x=>x*(j?2.65:4.15)));text(c,'PC'+(j?'₂':'₁'),q[0],q[1]-8,25,color);});
  math(root.querySelector('.pca-cov-symbolic'),String.raw`C=\begin{pmatrix}\operatorname{Var}(x)&\operatorname{Cov}(x,y)\\\operatorname{Cov}(x,y)&\operatorname{Var}(y)\end{pmatrix}`);
  math(root.querySelector('.pca-cov-numeric'),String.raw`C=\begin{pmatrix}${D.covariance.map(r=>r.map(texnum).join('&')).join('\\\\')}\end{pmatrix}`);
  root.querySelector('.pca-eigen-values').innerHTML=D.values.map((v,j)=>`<p style="color:${j?C.purple:C.teal}"><strong>PC${j?'₂':'₁'}</strong> — ${j?'максимальная оставшаяся дисперсия':'максимальная дисперсия'}<br>λ${j?'₂':'₁'} = ${fmt(v)} · ${fmt(100*D.ratio[j],1)}% общей дисперсии</p>`).join('');root.result={covariance:D.covariance,axes:D.axes,values:D.values,ratio:D.ratio,points:P};
 }else if(mode==='proof'){
  const maxStep=root.closest('.combined-proof')?4:6;root.state={step:0,angle:best+45};const control=root.querySelector('.lab-controls');control.innerHTML='<button data-action="next">Следующий шаг</button><button data-action="reset">Сначала</button><label>Угол оси <input data-key="angle" type="range" min="0" max="180" step="1" value="75"><output></output></label>';control.onkeydown=e=>e.stopPropagation();
  function render(){const s=root.state,r=projection(s.angle),p=P[D.example],z=dot(p,r.v),q=r.v.map(x=>x*z),e=p.map((x,j)=>x-q[j]),to=p=>[300+p[0]*55,220-p[1]*55];clear(c,650,360);
   if(s.step>=1){line(c,to(r.v.map(x=>-x*3.5)),to(r.v.map(x=>x*4.1)),C.grid,2);arrow(c,to([0,0]),to(q),C.teal,4);point(c,to(q),C.teal,5);const v=to(q);text(c,'x̂',v[0]-17,v[1]+24,26,C.teal);}
   arrow(c,to([0,0]),to(p),C.ink,3);point(c,to(p),C.ink,6);text(c,'O',284,240,23,C.data);const pp=to(p);text(c,'x',pp[0]+18,pp[1]-10,26,C.ink);
   if(s.step>=2){arrow(c,to(q),to(p),C.red,4);const mid=to(p.map((x,j)=>(x+q[j])/2));text(c,'x − x̂',mid[0]+42,mid[1],23,C.red);}
   if(s.step>=3&&Math.abs(z)>.01&&Math.hypot(...e)>.01){const u=r.v.map(x=>-.25*Math.sign(z)*x),w=e.map(x=>.25*x/Math.hypot(...e)),a=q.map((x,j)=>x+u[j]),b=a.map((x,j)=>x+w[j]),d=q.map((x,j)=>x+w[j]);line(c,to(a),to(b),C.ink,1.6);line(c,to(b),to(d),C.ink,1.6);}
   const pane=root.querySelector('.pca-proof-math');
   if(s.step===0)pane.innerHTML='<p>Точка отсчитана от среднего облака.<br>Её положение задаёт вектор x.</p>';
   else if(s.step===1)pane.innerHTML='<p>Сохраняем одну координату и возвращаем точку на выбранную ось.</p>'+formula(String.raw`z=\langle\mathbf x,\mathbf v\rangle,\qquad\hat{\mathbf x}=z\mathbf v`);
   else if(s.step===2)pane.innerHTML='<p>Красный вектор показывает ошибку восстановления.</p>'+formula(String.raw`\mathbf e=\mathbf x-\hat{\mathbf x}`);
   else if(s.step===3)pane.innerHTML='<p>Проекция и ошибка перпендикулярны.<br>Получился прямоугольный треугольник.</p>'+formula(String.raw`\langle\hat{\mathbf x},\mathbf x-\hat{\mathbf x}\rangle=0`);
   else{pane.innerHTML='<p>По теореме Пифагора:</p>'+formula(String.raw`\underbrace{\|\mathbf x\|^2}_{\text{исходный разброс}}=\underbrace{\|\hat{\mathbf x}\|^2}_{\text{сохранённый}}+\underbrace{\|\mathbf x-\hat{\mathbf x}\|^2}_{\text{потерянный}}`)+(s.step>=5?'<p>Суммируем по центрированному облаку и делим на n:</p><div class="pca-sum-identity">'+formula(String.raw`\frac1n\sum_i\|\mathbf x_i\|^2=\frac1n\sum_i\|\hat{\mathbf x}_i\|^2+\frac1n\sum_i\|\mathbf x_i-\hat{\mathbf x}_i\|^2`)+'</div>':'');}
   root.querySelector('.pca-proof-total').innerHTML=s.step>=5?'Общая дисперсия = <span>сохранённая дисперсия</span> + <em>средняя квадратичная ошибка восстановления</em>':'';
   root.querySelector('.pca-proof-bar').innerHTML=s.step>=5?`<div class="pca-bar-track"><span style="width:${100*r.kept/r.total}%"></span><em style="width:${100*r.error/r.total}%"></em></div><div class="pca-bar-values"><span>Сохранено ${fmt(r.kept)}</span><b>Всего ${fmt(r.total)}</b><em>MSE ${fmt(r.error)}</em></div>`:'';
   root.querySelector('.pca-proof-conclusion').textContent=s.step===6?'Чем больше дисперсии мы сохраняем, тем меньше ошибка восстановления.':'';
   control.querySelector('[data-action=next]').disabled=s.step===maxStep;const input=control.querySelector('input');input.disabled=s.step<1;input.value=s.angle;control.querySelector('output').textContent=fmt(s.angle,0)+'°';root.result={...r,step:s.step,example:{point:p,projection:q,error:e}};
  }
  control.querySelector('[data-action=next]').onclick=()=>{root.state.step=Math.min(maxStep,root.state.step+1);render();};control.querySelector('[data-action=reset]').onclick=()=>{root.state={step:0,angle:best+45};render();};control.querySelector('input').oninput=e=>{root.state.angle=+e.target.value;render();};root.render=render;render();
 }else{
  clear(c,1450,290);const labels=['Исходное облако','Центрирование','Главные оси','Проекция: k = 1'];
  labels.forEach((label,j)=>{const cx=175+j*365,to=grid(c,cx,145,30,4.8,3.2);text(c,label,cx,18,23);if(j<3){const data=j===0?P.map(p=>p.map((x,i)=>x+D.shift[i])):P;cloud(c,to,data);if(j===0){point(c,to(D.shift),C.orange,5);const q=to(D.shift);text(c,'x̄',q[0]+12,q[1]-12,21,C.orange);}if(j===2)D.axes.forEach((v,i)=>axis(c,to,v,i?C.purple:C.teal,i?2.1:4.0));}else{c.globalAlpha=.25;P.forEach(p=>point(c,to([dot(p,D.axes[0]),0]),C.teal,2.3));c.globalAlpha=1;text(c,'z',cx+145,145,20,C.teal);}if(j<3)arrow(c,[cx+155,145],[cx+199,145],C.teal,2);});
  root.result={points:P,raw:P.map(p=>p.map((x,i)=>x+D.shift[i])),centered:P,axes:D.axes,projection:P.map(p=>dot(p,D.axes[0]))};
 }
 root.dataset.ready='true';
}
window.PCAMath={data:D,projection};
})();
