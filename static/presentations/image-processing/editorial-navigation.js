(() => {
 const configure=()=>Reveal.configure({slideNumber:()=>{
  const slides=Reveal.getSlides(),current=Reveal.getCurrentSlide(),appendix=current.classList.contains('appendix'),group=slides.filter(s=>s.classList.contains('appendix')===appendix),n=group.indexOf(current)+1;
  return [appendix?`Приложение ${n}`:n,'/',group.length];
 }});
 if(window.Reveal?.isReady())configure();else if(window.Reveal)Reveal.on('ready',configure);else window.addEventListener('load',configure);
 const initGallery=()=>{
  const gallery=document.querySelector('.prokudin-gallery');if(!gallery)return;
  const photos=[['assets/chat-reference/prokudin-portrait.jpg','Три девушки, 1909'],['assets/prokudin/generations.jpg','Три поколения. Златоуст, 1910'],['assets/prokudin/melons.jpg','Продавец дынь. Самарканд, 1911']];
  const image=gallery.querySelector('img'),caption=gallery.querySelector('figcaption'),count=gallery.querySelector('span');let index=0;
  const show=step=>{index=(index+step+photos.length)%photos.length;[image.src,image.alt]=photos[index];caption.textContent=photos[index][1];count.textContent=`${index+1} / ${photos.length}`;};
  gallery.querySelectorAll('button').forEach((button,i)=>button.addEventListener('click',()=>show(i?1:-1)));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initGallery);else initGallery();
})();
