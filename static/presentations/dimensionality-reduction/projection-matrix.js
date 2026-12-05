(()=>{'use strict';
const C={ink:'#172c35',teal:'#087e88',orange:'#c46039',purple:'#7955a1',muted:'#526771',line:'#d7dfdc',paper:'#faf9f5'};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),rad=a=>a*Math.PI/180;
const fmt=x=>(Math.abs(x)<.005?0:x).toFixed(2).replace('.', '{,}');
function text(c,s,x,y,size=23,color=C.ink,align='center'){c.font=`${size}px "Avenir Next",Arial`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function line(c,a,b,color=C.line,width=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function point(c,p,color=C.teal,r=5){c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
function arrow(c,a,b,color=C.muted){line(c,a,b,color,2);const t=Math.atan2(b[1]-a[1],b[0]-a[0]);for(const d of [-.4,.4])line(c,b,[b[0]-12*Math.cos(t+d),b[1]-12*Math.sin(t+d)],color,2);}
function math(el,tex){katex.render(tex,el,{displayMode:true,throwOnError:true});}
const color=i=>i%5===0?C.orange:C.teal;
const slider=(key,label,value,min,max)=>`<label>${label}<input type="range" data-key="${key}" min="${min}" max="${max}" value="${value}" step="1"><output data-value="${key}">${value}°</output></label>`;
function controls(root,initial){const box=root.querySelector('.lab-controls');box.innerHTML=slider('angle',root.dataset.matrixProjection==='plane'?'Поворот α':'Угол α',initial.angle,0,360)+(initial.tilt!==undefined?slider('tilt','Наклон β',initial.tilt,-90,90):'')+'<button data-action="reset">Сброс</button>';box.onkeydown=e=>e.stopPropagation();box.querySelectorAll('input').forEach(el=>el.oninput=()=>{root.state[el.dataset.key]=+el.value;root.render();});box.querySelector('button').onclick=()=>{root.state={...initial};root.render();};}
function sync(root){root.querySelectorAll('input').forEach(el=>{el.value=root.state[el.dataset.key];root.querySelector(`[data-value="${el.dataset.key}"]`).textContent=Math.round(+el.value)+'°';});}
function draggable(el,root,move){let previous;el.tabIndex=0;el.style.touchAction='none';el.onpointerdown=e=>{previous=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId);el.classList.add('dragging');e.preventDefault();e.stopPropagation();};el.onpointermove=e=>{if(!previous)return;move(e,previous);previous=[e.clientX,e.clientY];root.render();e.preventDefault();e.stopPropagation();};el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{previous=null;el.classList.remove('dragging');};el.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;const delta=e.key==='ArrowRight'||e.key==='ArrowUp'?5:-5;if(root.state.tilt!==undefined&&(e.key==='ArrowUp'||e.key==='ArrowDown'))root.state.tilt=Math.max(-90,Math.min(90,root.state.tilt+delta));else root.state.angle=(root.state.angle+delta+360)%360;root.render();e.preventDefault();e.stopPropagation();};}
for(const root of document.querySelectorAll('[data-matrix-projection]')){
 const mode=root.dataset.matrixProjection,eq=root.querySelector('.projection-equation');
 if(mode!=='plane'){
  const P=PROJECTION_DATA.cloud.points,canvas=root.querySelector('canvas'),c=canvas.getContext('2d'),to=p=>[350+p[0]*43,230-p[1]*43];root.state={angle:mode==='static'?0:30};
  root.render=()=>{const a=rad(root.state.angle),w=[Math.cos(a),Math.sin(a)],z=P.map(p=>dot(p,w));c.fillStyle=C.paper;c.fillRect(0,0,1450,430);
   text(c,'Исходные точки (x, y)',350,20,25);text(c,mode==='static'?'Проекция на ось x':'Координата вдоль прямой',1100,20,25);
   for(let i=-5;i<=5;i++){line(c,to([i,-4]),to([i,4]));if(i>=-4&&i<=4)line(c,to([-5,i]),to([5,i]));}
   arrow(c,to([-5.3,0]),to([5.4,0]));arrow(c,to([0,-4]),to([0,4.2]));text(c,'x',599,230,21,C.muted);text(c,'y',370,48,21,C.muted);
   P.forEach((p,i)=>{c.setLineDash([4,5]);line(c,to(p),to(w.map(v=>v*z[i])),'#accac7');c.setLineDash([]);});
   const extent=Math.min(5.3,3.8/Math.max(.001,Math.abs(w[1])));arrow(c,to(w.map(x=>-extent*x)),to(w.map(x=>extent*x)),C.orange);
   if(mode!=='static'){const label=to(w.map(x=>extent*.8*x));text(c,'u',label[0]+16,label[1]-16,25,C.orange);}
   P.forEach((p,i)=>{point(c,to(w.map(v=>v*z[i])),color(i),3);point(c,to(p),color(i),6);});
   arrow(c,[660,230],[760,230],C.teal);arrow(c,[840,230],[1360,230]);
   for(let v=-6;v<=6;v+=2){line(c,[1100+v*40,224],[1100+v*40,236],C.muted);text(c,String(v),1100+v*40,260,18,C.muted);}
   z.forEach((v,i)=>point(c,[1100+v*40,230],color(i),6));text(c,mode==='static'?'x':'z',1385,230,24,C.orange);
   if(mode==='static')math(eq,String.raw`\begin{bmatrix}x\\y\end{bmatrix}\longmapsto z=x`);
   else{eq.innerHTML='<div></div><div></div>';math(eq.children[0],String.raw`z=\langle u,\mathbf x\rangle=u^{\mathsf T}\mathbf x=x\cos\alpha+y\sin\alpha`);math(eq.children[1],String.raw`W=\begin{bmatrix}u^{\mathsf T}\end{bmatrix}=\begin{bmatrix}\cos\alpha&\sin\alpha\end{bmatrix}=\begin{bmatrix}${fmt(w[0])}&\quad ${fmt(w[1])}\end{bmatrix}`);}
   root.result={points:P,W:[w],z,projected:z.map(t=>w.map(v=>v*t))};sync(root);root.dataset.ready='true';
  };
  if(mode==='line'){controls(root,{angle:30});draggable(canvas,root,e=>{const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*1450/b.width-350,y=230-(e.clientY-b.top)*430/b.height;if(x*x+y*y>25)root.state.angle=Math.round((Math.atan2(y,x)*180/Math.PI+360)%360);});canvas.setAttribute('aria-label','Перетаскивайте прямую слева или используйте стрелки клавиатуры');}
  root.render();
 }else{
  root.querySelector('.projection-equation').insertAdjacentHTML('beforebegin','<p class="projection-help">Перетаскивайте плоскость мышью. Облако точек и камера остаются неподвижными.</p>');
  const T=THREE,views=root.querySelector('.projection-views');views.className='matrix-views';const stage=views.querySelector('.projection-world');stage.className='matrix-world';const canvas=views.querySelector('canvas');canvas.className='matrix-plane';const c=canvas.getContext('2d');
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(760,430);renderer.setPixelRatio(1.5);renderer.setClearColor(C.paper);renderer.outputColorSpace=T.SRGBColorSpace;stage.append(renderer.domElement);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-7.954,7.954,4.5,-4.5,.1,100);camera.up.set(0,0,1);camera.position.set(8,6,9);camera.lookAt(0,0,0);
  let seed=42;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const P=Array.from({length:96},()=>{const a=(rand()-.5)*5.8,b=(rand()-.5)*2.8,d=(rand()-.5)*.8;return [.82*a-.57*b,.47*a+.68*b-.56*d,.32*a+.46*b+.83*d];});
  const sphere=new T.SphereGeometry(.055,8,6),materials=[C.teal,C.orange].map(color=>new T.MeshBasicMaterial({color}));P.forEach((p,i)=>{const s=new T.Mesh(sphere,materials[i%5===0?1:0]);s.position.set(...p);scene.add(s);});
  const moving=new T.Group();scene.add(moving);const plane=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:C.teal,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false}));moving.add(plane);
  const lines=(positions,color,opacity=1)=>{const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));return new T.LineSegments(geometry,new T.LineBasicMaterial({color,transparent:true,opacity}));};
  const grid=[];for(let i=-3;i<=3;i++)grid.push(i,-3,0,i,3,0,-3,i,0,3,i,0);moving.add(lines(grid,C.teal,.25));
  function axis(group,dir,color,label){group.add(new T.ArrowHelper(new T.Vector3(...dir),new T.Vector3(),4,color,.2,.1));const cv=document.createElement('canvas');cv.width=128;cv.height=64;const cc=cv.getContext('2d');text(cc,label,64,32,44,color);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthTest:false}));sprite.scale.set(.85,.425,1);sprite.position.set(...dir.map(v=>v*4.35));group.add(sprite);}
  axis(scene,[1,0,0],C.muted,'x₁');axis(scene,[0,1,0],C.muted,'x₂');axis(scene,[0,0,1],C.muted,'x₃');axis(moving,[1,0,0],C.orange,'u');axis(moving,[0,1,0],C.purple,'v');
  const projected=P.map((_,i)=>{const s=new T.Mesh(sphere,materials[i%5===0?1:0]);s.scale.setScalar(.7);scene.add(s);return s;});const drops=lines(new Array(P.length*6).fill(0),C.teal,.22);scene.add(drops);
  root.state={angle:25,tilt:30};
  root.render=()=>{const a=rad(root.state.angle),b=rad(root.state.tilt),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),u=[ca*cb,sa*cb,-sb],v=[-sa,ca,0],normal=[ca*sb,sa*sb,cb],W=[u,v],z=P.map(p=>W.map(row=>dot(row,p))),back=z.map(p=>u.map((x,j)=>x*p[0]+v[j]*p[1]));
   moving.setRotationFromMatrix(new T.Matrix4().makeBasis(new T.Vector3(...u),new T.Vector3(...v),new T.Vector3(...normal)));const arr=drops.geometry.attributes.position.array;P.forEach((p,i)=>{projected[i].position.set(...back[i]);arr.set([...p,...back[i]],i*6);});drops.geometry.attributes.position.needsUpdate=true;drops.geometry.computeBoundingSphere();renderer.render(scene,camera);
   c.fillStyle=C.paper;c.fillRect(0,0,650,430);text(c,'Координаты на плоскости (z₁, z₂)',325,20,25);const to=p=>[325+p[0]*44,230-p[1]*44];for(let i=-4;i<=4;i++){line(c,to([i,-3.5]),to([i,3.5]));if(Math.abs(i)<4)line(c,to([-4.5,i]),to([4.5,i]));if(i!==0){text(c,String(i),...to([i,-.27]),16,C.muted);}}
   arrow(c,to([-4.6,0]),to([4.6,0]),C.orange);arrow(c,to([0,-3.6]),to([0,3.8]),C.purple);text(c,'z₁',545,230,24,C.orange);text(c,'z₂',345,60,24,C.purple);z.forEach((p,i)=>point(c,to(p),color(i),5));
   eq.innerHTML='<div></div><div></div>';math(eq.children[0],String.raw`z_1=\langle u,\mathbf x\rangle=u^{\mathsf T}\mathbf x,\qquad z_2=\langle v,\mathbf x\rangle=v^{\mathsf T}\mathbf x`);math(eq.children[1],String.raw`\mathbf z=W\mathbf x,\qquad W=\begin{bmatrix}u^{\mathsf T}\\v^{\mathsf T}\end{bmatrix}=\begin{bmatrix}${W.map(row=>row.map(fmt).join('&')).join('\\\\')}\end{bmatrix}`);
   root.result={points:P,W,z,projected:back};sync(root);root.dataset.ready='true';
  };
  controls(root,{angle:25,tilt:30});draggable(stage,root,(e,previous)=>{const scale=760/stage.getBoundingClientRect().width;root.state.angle=Math.round((root.state.angle+(e.clientX-previous[0])*.4*scale+360)%360);root.state.tilt=Math.round(Math.max(-90,Math.min(90,root.state.tilt+(e.clientY-previous[1])*.4*scale)));});root.render();
 }
}
})();
