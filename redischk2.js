const { createClient } = require('redis');
(async()=>{
 const c = createClient({url:'redis://default:hLQMTdnkTMiqohKkGCNzLLPqIusQCURS@acela.proxy.rlwy.net:27835'});
 await c.connect();
 // scan all bull execution-queue keys including completed/wait lists
 const keys = (await c.keys('bull:execution-queue:*')).sort();
 for (const k of keys){
   const t = await c.type(k);
   let info='';
   if (t==='hash'){ const h=await c.hGetAll(k); const d=h.data?JSON.parse(h.data):{}; info=`name=${h.name} source=${d.source||'-'} ret=${(h.returnvalue||'').slice(0,100)} ts=${h.timestamp}`; }
   else if (t==='list'){ info=(await c.lRange(k,0,-1)).join(',').slice(0,200); }
   else if (t==='string'){ info=(await c.get(k)||'').slice(0,200); }
   else if (t==='zset'){ info=(await c.zRange(k,0,-1)).join(',').slice(0,200); }
   console.log(t.padEnd(6), k.replace('bull:execution-queue:',''), '::', info);
 }
 await c.quit();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
