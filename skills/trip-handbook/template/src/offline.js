// 在 app.js 完成第一輪掛載後內嵌。更新和回退交給 sw.js，下次開啟才換版。
(function offline(){
 async function cacheWebp(file){
  if(!self.caches)return;
  // 舊手機共用這個快取。新圖存好後才清舊圖，名稱不跟著手冊版本換。
  const cache=await caches.open('old-phone');
  if(await cache.match(file))return;
  await cache.add(file);
  for(const request of await cache.keys())if(!request.url.endsWith(file))cache.delete(request);
 }

 async function useWebp(){
  try{
   const images=await(await fetch(DATA.webp)).json();
   const urls=new Map(Object.entries(DATA.img).map(([name,src])=>[src,images[name]]));
   DATA.img=images;
   AURL={};
   for(let i=0;i<=ND;i++)rebuild(i);
   // 重建內頁後，已掛載的場景仍持有舊圖，只換手冊本身的圖片。
   for(const image of document.images)if(urls.has(image.src))image.src=urls.get(image.src);
   await cacheWebp(DATA.webp);
  }catch{}
 }

 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))
  navigator.serviceWorker.register('sw.js').catch(()=>{});
 if(!DATA.webp)return;
 const probe=new Image;
 probe.src=DATA.img.t1;
 probe.decode().catch(useWebp);
})();
