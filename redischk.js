const { createClient } = require('redis');
(async()=>{
 const c = createClient({url:'redis://default:hLQMTdnkTMiqohKkGCNzLLPqIusQCURS@acela.proxy.rlwy.net:27835'});
 await c.connect();
 const keys = await c.keys('bull:*stop*');
 console.log('stoploss keys:', keys.length);
 for (const k of keys.slice(0,30)) console.log(k, await c.type(k));
 // also execution-queue keys
 const exec = (await c.keys('bull:execution-queue:*')).filter(k=>!/(:meta|:id|:events|:completed)$/.test(k));
 console.log('\nexecution jobs:', exec.length);
 for (const k of exec){
   const h = await c.hGetAll(k);
   const d = h.data? JSON.parse(h.data):{};
   if ((d.source||h.name||'').toLowerCase().includes('stop') || (d.detectedAt&&h.name==='')){
   }
   console.log(k, '| name:', h.name, '| source:', d.source || '-', '| ret:', (h.returnvalue||'').slice(0,120), '| ts:', h.timestamp);
 }
 // failed jobs
 const failed = await c.keys('bull:*:failed');
 for (const f of failed){ console.log('\nFAILED list', f, await c.type(f), (await c.lRange(f,0,-1)).slice(0,20)); }
 await c.quit();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
