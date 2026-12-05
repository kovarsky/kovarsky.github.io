(()=>{'use strict';
const T=THREE,F=PROJECTION_DATA.fish,M=PCA3D_DATA.fish,N=F.points.length,paper='#faf9f5',teal='#087e88',orange='#c46039',muted='#526771';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2}),vec=p=>new T.Vector3(...p);
const loader=new T.TextureLoader(),textures=Promise.all([loader.loadAsync(FISH_TEXTURES.diffuse),loader.loadAsync(FISH_TEXTURES.occlusion)]);
const original=new T.Quaternion().setFromEuler(new T.Euler(-19*Math.PI/180,37*Math.PI/180,24*Math.PI/180,'ZYX')),side=original.clone().invert();
const preset=name=>{const q=side.clone();if(name==='front')q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2));if(name==='top')q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));return q;};
const start=()=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.2).multiply(side);
let shared=start();
const matrix=new T.Matrix4().set(...F.axes[0],0,...F.axes[1],0,...F.axes[2],0,0,0,0,1),pcaRotation=new T.Quaternion().setFromRotationMatrix(matrix);
function geometry(points,faces=null){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));if(faces)g.setIndex(faces.flat());return g;}
function label(s,color){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle=color;x.font='30px Arial';x.textAlign='center';x.fillText(s,64,43);const o=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));o.scale.set(.9,.45,1);return o;}
function addLight(scene){const a=new T.HemisphereLight('#ffffff','#7f8985',1.35);scene.add(a);const b=new T.DirectionalLight('#fff4df',1.65);b.position.set(-5,7,9);scene.add(b);const c=new T.DirectionalLight('#aed9e2',.75);c.position.set(6,-2,-4);scene.add(c);}
const button=(text,action)=>`<button data-action="${action}">${text}</button>`;
async function init(root){const mode=root.dataset.fishStage,world=root.querySelector('.fish-world'),canvas=root.querySelector('.fish-projection'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(850,430);renderer.setPixelRatio(1.25);renderer.setClearColor(paper);renderer.outputColorSpace=T.SRGBColorSpace;world.append(renderer.domElement);
 const right=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});right.setSize(560,430);right.setClearColor(0,0);right.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),rightScene=new T.Scene();addLight(scene);addLight(rightScene);
 const camera=new T.OrthographicCamera(-7.12,7.12,3.6,-3.6,.1,100),rightCamera=new T.OrthographicCamera(-280/46,280/46,215/46,-215/46,.1,100);rightCamera.position.set(0,0,14);rightCamera.lookAt(0,0,0);
 const object=new T.Group(),rightObject=new T.Group();scene.add(object);rightScene.add(rightObject);
 const [map,aoMap]=await textures;map.colorSpace=T.SRGBColorSpace;map.flipY=aoMap.flipY=false;
 const g=geometry(F.meshPoints,M.faces);g.setAttribute('normal',new T.Float32BufferAttribute(M.normals.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(M.uv.flat(),2));
 const mat=new T.MeshStandardMaterial({map,aoMap,aoMapIntensity:.65,side:T.DoubleSide,roughness:.5,metalness:.08,transparent:true,alphaTest:.08});
 const mesh=new T.Group();for(const part of M.parts){const partG=g.clone();partG.setDrawRange(part.start,part.count);mesh.add(new T.Mesh(partG,mat));}object.add(mesh);const rightMesh=mesh.clone();rightObject.add(rightMesh);
 const dots=new T.Points(geometry(F.points),new T.PointsMaterial({color:teal,size:3,sizeAttenuation:false}));object.add(dots);
 const rightDots=new T.Points(geometry(F.points),new T.PointsMaterial({color:teal,size:2.4,sizeAttenuation:false}));rightScene.add(rightDots);
 const plane=new T.Mesh(new T.PlaneGeometry(10,6),new T.MeshBasicMaterial({color:'#cfab75',side:T.DoubleSide,transparent:true,opacity:.10,depthWrite:false}));scene.add(plane);
 const grid=new T.GridHelper(10,10,'#b49970','#ddd5c5');grid.rotation.x=Math.PI/2;grid.material.transparent=true;grid.material.opacity=.3;scene.add(grid);
 const sample=Array.from({length:40},(_,i)=>Math.floor(i*(N-1)/39)),rays=new T.LineSegments(geometry(Array(80).fill([0,0,0])),new T.LineBasicMaterial({color:orange,transparent:true,opacity:.65}));scene.add(rays);
 const rebuilt=new T.Points(geometry(Array(40).fill([0,0,0])),new T.PointsMaterial({color:orange,size:5,sizeAttenuation:false}));scene.add(rebuilt);
 const meanMarker=new T.Mesh(new T.SphereGeometry(.09),new T.MeshBasicMaterial({color:orange}));object.add(meanMarker);
 const pcAxes=F.axes.map((a,i)=>{const group=new T.Group(),length=2.2*Math.sqrt(F.variance[i]),color=[orange,teal,'#896ca0'][i];group.add(new T.ArrowHelper(vec(a),new T.Vector3(),length,color,.15,.08));group.add(new T.ArrowHelper(vec(a).negate(),new T.Vector3(),length,color,.15,.08));const t=label('PC'+(i+1),color);t.position.copy(vec(a).multiplyScalar(length+.2));group.add(t);object.add(group);return group;});
 const ellipsoid=new T.Mesh(new T.SphereGeometry(1,32,20),new T.MeshBasicMaterial({color:orange,wireframe:true,transparent:true,opacity:.18}));ellipsoid.quaternion.copy(pcaRotation.clone().invert());ellipsoid.scale.set(...F.variance.map(v=>2*Math.sqrt(v)));object.add(ellipsoid);
 const initial=()=>({q:start(),cameraYaw:.8,cameraPitch:.4,points:mode!=='explore',lines:mode==='error',axes:0,mean:false,pca:false,k:2,ellipsoid:false,model:mode==='explore',mouse:'object',animating:false});root.state=initial();let token=0,displayPositions=null;
 const controls=root.querySelector('.lab-controls');controls.innerHTML=button('Вид спереди','front')+button('Вид сбоку','side')+button('Вид сверху','top')+button('Случайный поворот','random')+button('Сброс','reset')+'<label>Мышь: <select data-key="mouse"><option value="object">вращать рыбу</option><option value="camera">вращать камеру</option></select></label>'+(mode==='explore'?button('Показать точки','points'):mode==='error'?'<label><input type="checkbox" data-key="lines" checked> Перпендикуляры</label>':button('Выполнить PCA','pca')+'<label>Размерность <select data-key="k" disabled><option value="3">3D</option><option value="2" selected>2D</option><option value="1">1D</option></select></label>'+button('Показать эллипсоид рассеяния','ellipsoid')+'<label><input type="checkbox" data-key="model"> Модель рыбы</label>');
 function text(s,x,y,size=19,color=muted,align='left'){ctx.font=`${size}px "Avenir Next",Arial`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);}
 const scores=F.points.map(p=>F.axes.map(a=>dot(p,a))),total=F.points.reduce((s,p)=>s+dot(p,p),0);
 function drawCamera(){const s=root.state;camera.position.set(14*Math.cos(s.cameraPitch)*Math.sin(s.cameraYaw),14*Math.sin(s.cameraPitch),14*Math.cos(s.cameraPitch)*Math.cos(s.cameraYaw));camera.lookAt(0,0,0);renderer.render(scene,camera);}
 function render(){const s=root.state;object.quaternion.copy(s.q);rightObject.quaternion.copy(s.q);mesh.visible=s.model;dots.visible=s.points;rightMesh.visible=s.model&&!s.pca;ellipsoid.visible=s.ellipsoid;meanMarker.visible=s.mean;pcAxes.forEach((g,i)=>g.visible=i<s.axes);
  const rotated=F.points.map(p=>vec(p).applyQuaternion(s.q).toArray());const target=s.pca?scores.map(p=>p.map((v,j)=>j<s.k?v:0)):rotated.map(p=>[p[0],p[1],0]);const shown=displayPositions||target;rightDots.geometry.setAttribute('position',new T.Float32BufferAttribute(shown.flat(),3));rightDots.geometry.computeBoundingSphere();rightDots.visible=s.points||s.pca;
  let error=s.pca?scores.reduce((sum,p)=>sum+p.slice(s.k).reduce((a,v)=>a+v*v,0),0):rotated.reduce((sum,p)=>sum+p[2]**2,0),ratio=1-error/total;
  const segments=sample.flatMap(i=>[rotated[i],[rotated[i][0],rotated[i][1],0]]);rays.geometry.setAttribute('position',new T.Float32BufferAttribute(segments.flat(),3));rays.geometry.computeBoundingSphere();rebuilt.geometry.setAttribute('position',new T.Float32BufferAttribute(sample.flatMap(i=>[rotated[i][0],rotated[i][1],0]),3));rebuilt.geometry.computeBoundingSphere();rays.visible=rebuilt.visible=mode==='error'&&s.lines;
  if(s.pca&&s.k===3){rightCamera.position.set(8,5,12);rightCamera.up.set(0,1,0);}else{rightCamera.position.set(0,0,14);rightCamera.up.set(0,1,0);}rightCamera.lookAt(0,0,0);
  ctx.clearRect(0,0,560,430);ctx.fillStyle=paper;ctx.fillRect(0,0,560,430);ctx.strokeStyle='#d7dfdc';ctx.lineWidth=1;
  const is3D=s.pca&&s.k===3,is1D=s.pca&&s.k===1;
  if(!is3D&&!is1D)for(let i=-4;i<=4;i+=2){ctx.beginPath();ctx.moveTo(96,215-i*46);ctx.lineTo(464,215-i*46);ctx.moveTo(280+i*46,31);ctx.lineTo(280+i*46,399);ctx.stroke();text(i,280+i*46,415,16,muted,'center');}
  rightCamera.updateMatrixWorld();
  const axisLabels=[];
  if(is3D){
   const screen=p=>{const v=vec(p).project(rightCamera);return [280*(1+v.x),215*(1-v.y)];};
   for(let j=0;j<3;j++){const a=[0,0,0],b=[0,0,0];a[j]=-4.3;b[j]=4.3;const u=screen(a),v=screen(b),angle=Math.atan2(v[1]-u[1],v[0]-u[0]),color=[orange,teal,'#896ca0'][j];ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(...u);ctx.lineTo(...v);ctx.moveTo(v[0]-10*Math.cos(angle-.4),v[1]-10*Math.sin(angle-.4));ctx.lineTo(...v);ctx.lineTo(v[0]-10*Math.cos(angle+.4),v[1]-10*Math.sin(angle+.4));ctx.stroke();axisLabels.push(['PC'+(j+1),v[0]+16*Math.cos(angle),v[1]+16*Math.sin(angle),color]);}
  }
  if(is1D){ctx.strokeStyle=muted;ctx.beginPath();ctx.moveTo(55,215);ctx.lineTo(505,215);ctx.stroke();for(let i=-4;i<=4;i+=2){ctx.beginPath();ctx.moveTo(280+i*46,210);ctx.lineTo(280+i*46,220);ctx.stroke();text(i,280+i*46,240,16,muted,'center');}}
  right.render(rightScene,rightCamera);ctx.drawImage(right.domElement,0,0);
  if(is3D)axisLabels.forEach(([s,x,y,color])=>text(s,x,y,18,color,'center'));
  else{text(s.pca?'PC1':'u',540,is1D?215:415,18,muted,'right');if(!is1D)text(s.pca?'PC2':'v',85,16,18);}
  if(is1D)text('Остаётся только PC1',280,280,21,teal,'center');
  if(mode==='pca'&&s.axes===3){F.ratio.forEach((v,i)=>{const y=328+i*25;ctx.fillStyle=i<s.k?teal:'#bdc6c2';ctx.fillRect(140,y,240*v,13);text('PC'+(i+1),90,y+7,17);text(fmt(v*100)+'%',400,y+7,17,i<s.k?teal:muted);});}
  drawCamera();const info=root.querySelector('.fish-info');
  if(mode==='explore'){info.innerHTML=s.points?'<span>Каждая точка — объект с тремя признаками; после проекции остаётся два.</span><table><tr><th>Точка</th><th>x</th><th>y</th><th>z</th></tr>'+rotated.slice(0,3).map((p,i)=>'<tr><td>'+(i+1)+'</td>'+p.map(v=>'<td>'+fmt(v)+'</td>').join('')+'</tr>').join('')+'</table>':'Мышь вращает объект относительно плоскости. Режим камеры меняет только точку наблюдения.';}
  if(mode==='error')info.innerHTML=`<span>Ошибка восстановления: <b>E = ${fmt(error)}</b><br>Σ‖xᵢ − x̂ᵢ‖² · ${N} точек</span><span>Восстановленные точки лежат на плоскости.<br>Отрезки показаны для 40 точек.</span>`;
  if(mode==='pca'){root.querySelector('.fish-head span:last-child').textContent=s.pca?'Координаты главных компонент':'Ортогональная проекция';info.innerHTML=s.pca?`<span>Сохранено <b>${fmt(ratio*100)}%</b> дисперсии · <b>E = ${fmt(error)}</b><br>R = (λ₁ + … + λₖ) / (λ₁ + λ₂ + λ₃) · ${N} точек</span><span>${s.k===3?'Все три компоненты: исходная геометрия сохранена.':s.k===2?'PC1 и PC2 сохранены, PC3 отброшена.':'Сохранена PC1; PC2 и PC3 отброшены.'}<br>Оси эллипсоида — собственные векторы C; λ задают дисперсии.</span>`:'Нажмите «Выполнить PCA»: средняя точка → PC1 → PC2 → PC3 → проекция.';}
  root.result={count:N,error,ratio,total,rotated,projected:target,displayed:shown,pca:s.pca,k:s.k,variance:F.variance,axes:s.axes};root.dataset.ready='true';
 }
 function update(){shared=root.state.q.clone();render();}
 function animateRotation(q,after=()=>{}){const own=++token,old=root.state.q.clone(),begin=performance.now();root.state.animating=true;function tick(now){if(token!==own)return;const t=Math.min(1,(now-begin)/650);root.state.q.copy(old).slerp(q,t*t*(3-2*t));update();if(t<1)requestAnimationFrame(tick);else{root.state.animating=false;after();}}requestAnimationFrame(tick);}
 function cancel(){token++;displayPositions=null;root.state.animating=false;root.state.pca=false;root.state.axes=0;root.state.mean=false;const k=controls.querySelector('[data-key=k]');if(k)k.disabled=true;}
 controls.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action,s=root.state;
  if(['front','side','top'].includes(a)){cancel();animateRotation(preset(a));}
  if(a==='random'){cancel();animateRotation(new T.Quaternion().random());}
  if(a==='reset'){token++;displayPositions=null;root.state=initial();controls.querySelector('[data-key=mouse]').value='object';const k=controls.querySelector('[data-key=k]');if(k){k.value=2;k.disabled=true;}for(const key of ['lines','model']){const el=controls.querySelector(`[data-key=${key}]`);if(el)el.checked=root.state[key];}const points=controls.querySelector('[data-action=points]');if(points)points.textContent='Показать точки';update();}
  if(a==='points'){s.points=!s.points;s.model=!s.points;b.textContent=s.points?'Показать модель':'Показать точки';render();}
  if(a==='ellipsoid'){s.ellipsoid=!s.ellipsoid;b.textContent=s.ellipsoid?'Скрыть эллипсоид':'Показать эллипсоид рассеяния';render();}
  if(a==='pca'){cancel();const own=++token;s.mean=true;s.points=true;s.model=false;s.axes=0;s.k=2;controls.querySelector('[data-key=model]').checked=false;controls.querySelector('[data-key=k]').value='2';render();let i=0;function step(){if(token!==own)return;if(i<3){s.axes=++i;render();setTimeout(step,380);}else animateRotation(pcaRotation,()=>{s.pca=true;s.axes=3;controls.querySelector('[data-key=k]').disabled=false;render();});}setTimeout(step,380);}
 });
 controls.querySelector('[data-key=mouse]').onchange=e=>root.state.mouse=e.target.value;
 controls.querySelector('[data-key=lines]')?.addEventListener('change',e=>{root.state.lines=e.target.checked;render();});controls.querySelector('[data-key=model]')?.addEventListener('change',e=>{root.state.model=e.target.checked;render();});
 controls.querySelector('[data-key=k]')?.addEventListener('change',e=>{if(!root.state.pca)return;const from=root.result.displayed.map(p=>p.slice()),k=+e.target.value,target=scores.map(p=>p.map((v,j)=>j<k?v:0)),own=++token,begin=performance.now();root.state.k=k;root.state.animating=true;function tick(now){if(token!==own)return;const t=Math.min(1,(now-begin)/650);displayPositions=from.map((p,i)=>p.map((v,j)=>v+(target[i][j]-v)*t));render();if(t<1)requestAnimationFrame(tick);else{displayPositions=null;root.state.animating=false;render();}}requestAnimationFrame(tick);});
 let drag;world.style.touchAction='none';world.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,q:root.state.q.clone(),yaw:root.state.cameraYaw,pitch:root.state.cameraPitch};world.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();};world.onpointermove=e=>{if(!drag)return;const scale=850/world.getBoundingClientRect().width,dx=(e.clientX-drag.x)*.008*scale,dy=(e.clientY-drag.y)*.008*scale;if(root.state.mouse==='camera'){root.state.cameraYaw=drag.yaw-dx;root.state.cameraPitch=Math.max(-1.3,Math.min(1.3,drag.pitch+dy));drawCamera();}else{cancel();root.state.q.copy(new T.Quaternion().setFromEuler(new T.Euler(dy,dx,0))).multiply(drag.q);update();}e.preventDefault();e.stopPropagation();};world.onpointerup=world.onpointercancel=world.onlostpointercapture=()=>drag=null;controls.onkeydown=e=>e.stopPropagation();root.render=render;root.renderCamera=drawCamera;root.sync=()=>{if(mode!=='explore'&&!root.state.pca){root.state.q.copy(shared);render();}};render();render();
}
Promise.all([...document.querySelectorAll('[data-fish-stage]')].map(init)).then(()=>{window.FishBlock={data:F};if(window.Reveal)Reveal.on('slidechanged',e=>e.currentSlide.querySelector('[data-fish-stage]')?.sync());});
})();
