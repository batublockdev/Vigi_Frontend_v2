const {Pool}=require('pg');
const p=new Pool({connectionString:'postgresql://postgres:qyclAISLYNyhbjUwdvWkWVSSewwAipij@tramway.proxy.rlwy.net:11607/railway',ssl:{rejectUnauthorized:false}});
(async()=>{const r=await p.query('SELECT id, contract_address FROM wallets ORDER BY id');console.log(JSON.stringify(r.rows));await p.end();})().catch(e=>{console.error(e.message);process.exit(1)});
