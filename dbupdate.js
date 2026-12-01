const {Pool}=require('pg');
const pool=new Pool({connectionString:'postgresql://postgres:qyclAISLYNyhbjUwdvWkWVSSewwAipij@tramway.proxy.rlwy.net:11607/railway',ssl:{rejectUnauthorized:false}});
(async()=>{
 await pool.query('UPDATE contract_runtime_state SET pause_until = 0 WHERE wallet_id = 2');
 const r=await pool.query('SELECT wallet_id, pause_until FROM contract_runtime_state WHERE wallet_id=2');
 console.log('after update:',JSON.stringify(r.rows));
 await pool.end();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
