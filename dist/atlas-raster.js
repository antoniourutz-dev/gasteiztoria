// Keep both the local overview and its 5x5 detail tiles inside the same
// footprint. Several scans have opaque painted margins instead of alpha.
function atlasRasterURL(path){
 const year=path.split('/')[0]==='detail'?path.split('/')[1]:path;
 return (coverage[year]?'historic://':'')+'city/'+path+'.webp';
}

maplibregl.addProtocol('historic',async({url},{signal})=>{
 const path=url.slice('historic://'.length);
 const [,year,col,row]=path.match(/^city\/(?:detail\/)?([\d-]+)(?:\/([0-4])-([0-4]))?\.webp$/);
 const response=await fetch(path,{signal});
 if(!response.ok)throw new Error(path+' '+response.status);
 const img=await createImageBitmap(await response.blob());
 const canvas=document.createElement('canvas');
 canvas.width=img.width;canvas.height=img.height;
 const ctx=canvas.getContext('2d'),scale=col===undefined?1:5;
 ctx.beginPath();
 for(const ring of coverage[year]){
  ring.forEach(([x,y],i)=>{
   const u=(x*scale-(col||0))*img.width,v=(y*scale-(row||0))*img.height;
   if(i===0)ctx.moveTo(u,v);else ctx.lineTo(u,v);
  });
  ctx.closePath();
 }
 ctx.clip('evenodd');ctx.drawImage(img,0,0);img.close();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve));
 return {data:await blob.arrayBuffer()};
});
