const {Pool}=require('pg');
const pool=new Pool({connectionString:'postgresql://postgres:qyclAISLYNyhbjUwdvWkWVSSewwAipij@tramway.proxy.rlwy.net:11607/railway',ssl:{rejectUnauthorized:false}});
(async()=>{
 const r=await pool.query('SELECT * FROM contract_runtime_state WHERE wallet_id=2');
 console.log('runtime_state:',JSON.stringify(r.rows,null,1));
 await pool.end();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
