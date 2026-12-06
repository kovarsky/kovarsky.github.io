(() => {
'use strict';
for(const root of document.querySelectorAll('.cartography-lab')){
const coordinates=root.hasAttribute('data-coordinates');
const T=THREE,PI=Math.PI,rad=PI/180,clamp=x=>Math.max(-1,Math.min(1,x)),wrap=x=>((x+PI)%(2*PI)+2*PI)%(2*PI)-PI;
const titles={eqc:'Равнопромежуточная цилиндрическая',merc:'Проекция Меркатора',cea:'Равновеликая цилиндрическая',aeqd:'Азимутальная равнопромежуточная'};
const properties={eqc:'Расстояния вдоль меридианов сохраняются. Площади растут к полюсам.',merc:'Локальные углы сохраняются. Площади сильно растут к полюсам.',cea:'Площади сохраняются. Формы меняются: круги превращаются в вытянутые фигуры.',aeqd:'Расстояния от центра карты сохраняются. Формы и площади вдали от центра искажаются.'};
function forward(mode,lon,lat,center=0){const l=wrap(lon-center);if(mode==='eqc')return[l,lat];if(mode==='merc')return Math.abs(lat)<=80*rad+1e-10?[l,Math.log(Math.tan(PI/4+lat/2))]:null;if(mode==='cea')return[l,Math.sin(lat)];const c=Math.acos(clamp(Math.cos(lat)*Math.cos(l)));if(c<1e-9)return[0,0];if(PI-c<1e-7)return null;const k=c/Math.sin(c);return[k*Math.cos(lat)*Math.sin(l),k*Math.sin(lat)];}
function inverse(mode,x,y,center=0){if(mode==='aeqd'){const c=Math.hypot(x,y);if(c>PI-1e-8)return null;if(c<1e-9)return[center,0];return[wrap(center+Math.atan2(x*Math.sin(c),c*Math.cos(c))),Math.asin(clamp(y*Math.sin(c)/c))];}if(Math.abs(x)>PI)return null;let lat;if(mode==='eqc'){if(Math.abs(y)>PI/2)return null;lat=y;}else if(mode==='merc'){lat=2*Math.atan(Math.exp(y))-PI/2;if(Math.abs(lat)>80*rad)return null;}else{if(Math.abs(y)>1)return null;lat=Math.asin(y);}return[wrap(center+x),lat];}
function xyz(lon,lat,r=1){return new T.Vector3(r*Math.cos(lat)*Math.sin(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(lon));}
function circle(lon,lat,r=7*rad){return Array.from({length:121},(_,i)=>{const a=i/120*2*PI,p=Math.asin(Math.sin(lat)*Math.cos(r)+Math.cos(lat)*Math.sin(r)*Math.cos(a)),l=lon+Math.atan2(Math.sin(a)*Math.sin(r)*Math.cos(lat),Math.cos(r)-Math.sin(lat)*Math.sin(p));return[wrap(l),p];});}
const state={mode:root.dataset.default||'eqc',center:0,yaw:0,pitch:.1,lon:20*rad,lat:40*rad};root.state=state;
window.Cartography ||= {forward,inverse,circle,state};
(window.Cartography.instances ||= []).push({root,state});
const canvas=root.querySelector('.earth-map'),ctx=canvas.getContext('2d'),stage=root.querySelector('.earth-stage'),image=new Image();
image.onload=()=>{
 const raw=document.createElement('canvas');raw.width=image.width;raw.height=image.height;const rc=raw.getContext('2d');rc.drawImage(image,0,0);const pixels=rc.getImageData(0,0,raw.width,raw.height).data;
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(560,450);renderer.setPixelRatio(1.5);renderer.setClearColor('#faf9f5');renderer.outputColorSpace=T.SRGBColorSpace;stage.append(renderer.domElement);
 const scene=new T.Scene(),group=new T.Group();scene.add(group);const camera=new T.OrthographicCamera(-1.25*560/450,1.25*560/450,1.25,-1.25,.1,10);camera.position.z=4;
 const texture=new T.Texture(image);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;const geometry=new T.SphereGeometry(1,96,64);geometry.rotateY(-PI/2);const earth=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture}));group.add(earth);
 function path3(points,color,opacity=1){const g=new T.BufferGeometry().setFromPoints(points.map(p=>xyz(...p,1.007)));return new T.Line(g,new T.LineBasicMaterial({color,transparent:true,opacity}));}
 const grid=new T.Group();group.add(grid);for(let lon=-180;lon<180;lon+=30)grid.add(path3(Array.from({length:181},(_,i)=>[lon*rad,(i-90)*rad]),'#ffffff',.24));for(let lat=-60;lat<=60;lat+=30)grid.add(path3(Array.from({length:361},(_,i)=>[(i-180)*rad,lat*rad]),'#ffffff',.24));
 const rings=new T.Group();group.add(rings);const marker=new T.Mesh(new T.SphereGeometry(.025,16,12),new T.MeshBasicMaterial({color:'#ff6b45'}));group.add(marker);
 let cachedKey='',mapBase=null,lastCircleCenter=null;
 function mapLayout(){const extent=state.mode==='eqc'?PI/2:state.mode==='merc'?Math.log(Math.tan(PI/4+40*rad)):state.mode==='cea'?1:PI;return{cx:410,cy:238,scale:Math.min(760/(2*PI),360/(2*extent)),extent};}
 function position(lon,lat){const p=forward(state.mode,lon,lat,state.center);if(!p)return null;const L=mapLayout();return[L.cx+p[0]*L.scale,L.cy-p[1]*L.scale];}
 function text(s,x,y,size=22,color='#172c35'){ctx.font=`${size}px "Avenir Next",Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function path2(points,color,width=1){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;let prev=null;for(const p of points){const next=position(...p);if(!next){prev=null;continue;}if(!prev||Math.hypot(next[0]-prev[0],next[1]-prev[1])>120)ctx.moveTo(...next);else ctx.lineTo(...next);prev=next;}ctx.stroke();}
 function map(){const L=mapLayout(),key=state.mode+':'+state.center;if(cachedKey!==key){const out=ctx.createImageData(820,450);for(let y=42;y<430;y++)for(let x=15;x<805;x++){const geo=inverse(state.mode,(x-L.cx)/L.scale,(L.cy-y)/L.scale,state.center);if(!geo)continue;const sx=Math.min(raw.width-1,Math.floor((geo[0]+PI)/(2*PI)*raw.width)),sy=Math.min(raw.height-1,Math.max(0,Math.floor((PI/2-geo[1])/PI*raw.height))),src=(sy*raw.width+sx)*4,dst=(y*820+x)*4;out.data.set(pixels.subarray(src,src+4),dst);}mapBase=out;cachedKey=key;}
  ctx.clearRect(0,0,820,450);ctx.putImageData(mapBase,0,0);text(coordinates?'Широта и долгота':titles[state.mode],410,20,23);
  for(let lon=-180;lon<180;lon+=30)path2(Array.from({length:179},(_,i)=>[lon*rad,(i-89)*rad]),'#ffffff55');for(let lat=-60;lat<=60;lat+=30)path2(Array.from({length:361},(_,i)=>[wrap(state.center+(i-180)*rad),lat*rad]),'#ffffff55');
  for(const lat of (coordinates?[]:[0,60*rad]))path2(circle(state.center,lat),'#ffe44d',2.4);
  const p=position(state.lon,state.lat);if(p){ctx.beginPath();ctx.arc(...p,6,0,2*PI);ctx.fillStyle='#ff6b45';ctx.fill();ctx.strokeStyle='#faf9f5';ctx.lineWidth=2;ctx.stroke();}
  text(coordinates?'Долгота θ → · широта φ ↑':state.mode==='merc'?'Широты от −80° до +80°':state.mode==='aeqd'?'Центр карты — на экваторе':'Жёлтые круги: одинаковая площадь на сфере',410,440,17,'#526771');
 }
 function render(){if(lastCircleCenter!==state.center){while(rings.children.length){const old=rings.children[0];rings.remove(old);old.geometry.dispose();old.material.dispose();}for(const lat of (coordinates?[]:[0,60*rad]))rings.add(path3(circle(state.center,lat),'#ffe44d'));lastCircleCenter=state.center;}
  group.rotation.set(state.pitch,state.yaw,0,'YXZ');marker.position.copy(xyz(state.lon,state.lat,1.015));renderer.render(scene,camera);map();
  root.querySelector('.cartography-property').innerHTML=coordinates?'<span><b>3</b> — размерность окружающего пространства</span><span><b>2</b> — внутренняя размерность поверхности</span>':properties[state.mode];if(!coordinates){root.querySelector('[data-meridian]').value=Math.round(state.center/rad);root.querySelector('.lab-controls output').textContent=Math.round(state.center/rad)+'°';root.querySelector('[data-projection]').value=state.mode;}
  const area=state.mode==='eqc'?2:state.mode==='merc'?4:state.mode==='cea'?1:(PI/3)/Math.sin(PI/3);
  const pos=xyz(state.lon,state.lat);root.querySelector('.cartography-coordinates').textContent=coordinates?`(x, y, z) = (${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}) · (φ, θ) = (${(state.lat/rad).toFixed(1)}°, ${(state.lon/rad).toFixed(1)}°)`:`Выбранная точка: широта ${(state.lat/rad).toFixed(1)}°, долгота ${(state.lon/rad).toFixed(1)}°. Масштаб площади в центре круга на 60°: ×${area.toFixed(2).replace('.',',')}.`;
  root.result={mode:state.mode,center:state.center,selected:[state.lon,state.lat],projected:forward(state.mode,state.lon,state.lat,state.center),area60:area,view:[state.yaw,state.pitch],texture:[raw.width,raw.height],xyz:[pos.x,pos.y,pos.z]};root.dataset.ready='true';
 }
 if(!coordinates)root.querySelector('[data-projection]').onchange=e=>{state.mode=e.target.value;render();};if(!coordinates)root.querySelector('[data-meridian]').oninput=e=>{state.center=+e.target.value*rad;state.yaw=-state.center;render();};root.querySelector('[data-reset]').onclick=()=>{Object.assign(state,{mode:root.dataset.default||'eqc',center:0,yaw:0,pitch:.1,lon:20*rad,lat:40*rad});render();};
 canvas.onclick=e=>{const b=canvas.getBoundingClientRect(),L=mapLayout(),x=(e.clientX-b.left)*820/b.width,y=(e.clientY-b.top)*450/b.height,p=inverse(state.mode,(x-L.cx)/L.scale,(L.cy-y)/L.scale,state.center);if(p){[state.lon,state.lat]=p;render();}};
 const ray=new T.Raycaster();let drag=null;
 stage.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch,moved:false};stage.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();};stage.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved ||=Math.hypot(dx,dy)>4;if(drag.moved){state.yaw=drag.yaw+dx*.008;state.pitch=Math.max(-1.4,Math.min(1.4,drag.pitch+dy*.008));render();}e.preventDefault();e.stopPropagation();};
 stage.onpointerup=e=>{if(drag&&!drag.moved){const b=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);const hit=ray.intersectObject(earth)[0];if(hit){const p=group.worldToLocal(hit.point.clone()).normalize();state.lon=Math.atan2(p.x,p.z);state.lat=Math.asin(clamp(p.y));render();}}drag=null;};stage.onpointercancel=stage.onlostpointercapture=()=>drag=null;
 stage.onkeydown=e=>{const d={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];if(d){state.yaw+=d[0];state.pitch=Math.max(-1.4,Math.min(1.4,state.pitch+d[1]));render();e.preventDefault();e.stopPropagation();}};
 root.querySelector('.lab-controls').onkeydown=e=>e.stopPropagation();root.render=render;render();
};
image.onerror=()=>{throw new Error('Earth texture could not be loaded');};image.src=window.EARTH_TEXTURE;
}
})();
