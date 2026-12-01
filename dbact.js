const {Pool}=require('pg');
const pool=new Pool({connectionString:'postgresql://postgres:qyclAISLYNyhbjUwdvWkWVSSewwAipij@tramway.proxy.rlwy.net:11607/railway',ssl:{rejectUnauthorized:false}});
(async()=>{
 const r=await pool.query("SELECT id, action, asset, reason, estimated_value, invested, tx_hash, timestamp FROM stockwallet_activity WHERE wallet_id=2 AND action ILIKE '%sell%' ORDER BY timestamp DESC");
 console.log(JSON.stringify(r.rows,null,1));
 await pool.end();
})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
