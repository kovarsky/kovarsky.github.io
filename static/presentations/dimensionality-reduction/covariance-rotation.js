(() => {
'use strict';
const T=THREE,S=PCA_MATH_DATA.spatial,H=PCAVariants.draw;
const colors=['#087e88','#7955a1','#c46039'],names=['x','y','z'];
const multiply=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((v,x,k)=>v+x*b[k][j],0)));
const transpose=a=>a[0].map((_,j)=>a.map(row=>row[j]));
const fmt=(x,n=3)=>(Number(x.toFixed(n))||0).toLocaleString('ru-RU',{minimumFractionDigits:n,maximumFractionDigits:n});
const mean=S.points[0].map((_,j)=>S.points.reduce((v,p)=>v+p[j]/S.count,0));
const covariance=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>S.points.reduce((v,p)=>v+(p[i]-mean[i])*(p[j]-mean[j])/S.count,0)));
const axes=S.axes.map(v=>[...v]);
const targetMatrix=new T.Matrix4().makeBasis(...axes.map(v=>new T.Vector3(...v))).transpose();
if(targetMatrix.determinant()<0){axes[2]=axes[2].map(x=>-x);targetMatrix.makeBasis(...axes.map(v=>new T.Vector3(...v))).transpose();}
const target=new T.Quaternion().setFromRotationMatrix(targetMatrix).normalize();
function matrixOf(q){const a=new T.Matrix4().makeRotationFromQuaternion(q).elements;return [[a[0],a[4],a[8]],[a[1],a[5],a[9]],[a[2],a[6],a[10]]];}
for(const root of document.querySelectorAll('[data-covariance-rotation]')){
 const stage=root.querySelector('.covariance-rotation-view'),scene=new T.Scene(),width=830,height=435;
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(width,height);renderer.setPixelRatio(1.5);renderer.setClearColor('#faf9f5');renderer.outputColorSpace=T.SRGBColorSpace;stage.append(renderer.domElement);
 const camera=new T.OrthographicCamera(-4.3*width/height,4.3*width/height,4.3,-4.3,.1,100);camera.position.set(6,4,10);camera.lookAt(0,0,0);
 const fixedAxes=new T.Group();names.forEach((name,j)=>{const a=[0,0,0],b=[0,0,0];a[j]=-3.6;b[j]=3.6;fixedAxes.add(H.segment(a,b,colors[j]));const v=new T.Vector3(...b).normalize();fixedAxes.add(new T.ArrowHelper(v,new T.Vector3(),3.6,colors[j],.18,.09));H.label(fixedAxes,b.map(x=>x*1.1),name,colors[j]);});scene.add(fixedAxes);
 const fish=H.points(S.points,'#526771',2,.6);scene.add(fish);root.view={camera,fish,fixedAxes};
 const state=root.state={angles:[0,0,0],quaternion:new T.Quaternion(),phase:0,animating:false};let raf=0;
 root.querySelector('.rotation-matrix').innerHTML='<span>C′ =</span><table aria-label="Численная ковариационная матрица"><tbody>'+[0,1,2].map(i=>'<tr>'+[0,1,2].map(j=>`<td data-cell="${i}${j}" ${i===j?`style="color:${colors[i]}"`:''}></td>`).join('')+'</tr>').join('')+'</tbody></table>';
 root.querySelector('.rotation-variance-bar').innerHTML=colors.map(color=>`<span style="background:${color}"></span>`).join('');
 function render(){
  const R=matrixOf(state.quaternion),C=multiply(multiply(R,covariance),transpose(R)),points=S.points.map(p=>R.map(row=>row.reduce((v,x,j)=>v+x*p[j],0))),trace=C.reduce((v,row,i)=>v+row[i],0),diag=C.map((row,i)=>row[i]);
  const attribute=fish.geometry.getAttribute('position');points.forEach((p,i)=>attribute.setXYZ(i,...p));attribute.needsUpdate=true;renderer.render(scene,camera);
  C.forEach((row,i)=>row.forEach((v,j)=>{const cell=root.querySelector(`[data-cell="${i}${j}"]`);cell.textContent=fmt(v);if(i!==j){cell.style.color=v<0?'#a34639':'#087e88';cell.style.background=`rgba(${v<0?'196,96,57':'8,126,136'},${Math.min(.25,Math.abs(v)/trace*.65)})`;}}));
  root.querySelectorAll('.rotation-variance-bar span').forEach((el,j)=>el.style.width=100*diag[j]/trace+'%');
  root.querySelector('.rotation-variance-values').innerHTML=diag.map((v,j)=>`<span style="color:${colors[j]}">Varₙ(${names[j]}) = ${fmt(v)}</span>`).join('');
  root.querySelector('.rotation-trace-sum').textContent=(state.phase?'tr(C′) = D':'Сумма диагональных элементов')+' = '+fmt(trace);
  const offDiagonal=Math.hypot(C[0][1],C[0][2],C[1][2]),diagonal=offDiagonal<1e-10*trace;
  root.querySelector('.rotation-numerical-status').textContent=diagonal?'Ковариации между различными координатами равны нулю. Общий разброс сохранился.':'На диагонали — дисперсии; вне диагонали — ковариации.';
  root.querySelector('[data-rotation-intro]').hidden=state.phase!==0;root.querySelector('[data-trace-explanation]').hidden=state.phase!==1;root.querySelector('[data-diagonal-explanation]').hidden=state.phase!==2;
  const next=root.querySelector('[data-reveal]');next.hidden=state.phase===2;next.textContent=state.phase===0?'Что сохраняется?':'Задача: диагонализовать';
  const auto=root.querySelector('[data-diagonalize]');auto.hidden=state.phase!==2;auto.disabled=state.animating||diagonal;auto.textContent=state.animating?'Поворачиваем…':'Диагонализовать';
  const challenge=root.querySelector('.rotation-challenge');challenge.textContent=diagonal?'Мы нашли систему координат, в которой ковариационная матрица диагональна.':'Можно ли повернуть облако так, чтобы все внедиагональные элементы стали равны нулю?';challenge.nextElementSibling.textContent=diagonal?'Как вычислить этот поворот математически?':'Попробуйте подобрать углы вручную, затем нажмите «Диагонализовать».';
  root.querySelectorAll('[data-axis]').forEach((el,i)=>{el.value=state.angles[i];el.nextElementSibling.textContent=fmt(state.angles[i],1)+'°';});
  root.result={points,source:S.points,sourceCovariance:covariance,covariance:C,rotation:R,variances:diag,trace,offDiagonal,diagonal,phase:state.phase,animating:state.animating,quaternion:state.quaternion.toArray(),eigenvectors:axes,eigenvalues:S.values};root.dataset.ready='true';
 }
 function stop(){cancelAnimationFrame(raf);raf=0;state.animating=false;}
 function syncAngles(){const e=new T.Euler().setFromQuaternion(state.quaternion,'XYZ');state.angles=[e.x,e.y,e.z].map(x=>x*180/Math.PI);}
 root.querySelectorAll('[data-axis]').forEach(el=>el.oninput=()=>{const value=+el.value;stop();state.angles[+el.dataset.axis]=value;state.quaternion.setFromEuler(new T.Euler(...state.angles.map(x=>x*Math.PI/180),'XYZ'));render();});
 root.querySelector('[data-reveal]').onclick=()=>{state.phase=Math.min(2,state.phase+1);render();};
 root.querySelector('[data-reset]').onclick=()=>{stop();state.quaternion.identity();state.angles=[0,0,0];state.phase=0;render();};
 root.querySelector('[data-diagonalize]').onclick=()=>{stop();state.phase=2;const from=state.quaternion.clone(),start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1600;state.animating=true;function tick(now){const t=duration?Math.min(1,(now-start)/duration):1;state.quaternion.slerpQuaternions(from,target,t*t*(3-2*t));syncAngles();state.animating=t<1;render();if(state.animating)raf=requestAnimationFrame(tick);}raf=requestAnimationFrame(tick);};
 root.querySelectorAll('.lab-controls').forEach(el=>el.onkeydown=e=>e.stopPropagation());
 Reveal.on('slidechanged',()=>{if(state.animating&&!root.closest('section').classList.contains('present')){stop();render();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.animating){stop();render();}});
 root.render=render;render();
}
window.CovarianceRotation={covariance,eigenvectors:axes,eigenvalues:S.values,targetQuaternion:target.toArray(),multiply,transpose,matrixOf};
})();
