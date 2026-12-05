// Each explicit playtest has its own storage. Fresh-start tests have no seed.
// Normal game links never enter this path or change their saves.
(()=>{
 const id=new URLSearchParams(location.search).get('playtest');
 if(!['systems110','firstlook111','depot111'].includes(id))return;
 const real=window.localStorage,prefix='exo-playtest-'+id+':';
 const store={getItem:k=>real.getItem(prefix+k),setItem:(k,v)=>real.setItem(prefix+k,String(v)),removeItem:k=>real.removeItem(prefix+k)};
 Object.defineProperty(window,'localStorage',{value:store});window.ExoPlaytestMode=id==='firstlook111'?'firstlook':'depot';window.ExoSystemsPlaytest=id!=='firstlook111';
 if(id==='firstlook111')return;
 if(!store.getItem('exo-campaign-v1')){
  store.setItem('exo-opening-v1','{"stage":"done"}');
  store.setItem('exo-lamps-v1',JSON.stringify({cells:2,fixed:[],caches:[],drawn:{}}));
  store.setItem('exo-campaign-v1',JSON.stringify({version:1,started:true,done:['crash','route','lamps','mother','captain','refuge','model','defense','stabilizer'],routeIndex:4,scanned:[],refugeReached:true,checkpoint:{x:5980,y:7460,angle:0}}));
 }
})();
