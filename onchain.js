const { createPublicClient, http, formatUnits } = require('viem');
const { bsc } = require('viem/chains');
const { parseAbi } = require('viem');
const artifact = require('./src/contracts/StockWallet.json');
const abi = (artifact.abi||artifact).filter(f=>f.type==='function');
const VAULT='0x1aac5985d7eb3d154bac17553e366ecc2b1d66c3';
(async()=>{
 const c=createPublicClient({chain:bsc,transport:http('https://bsc-dataseed.binance.org')});
 const count=await c.readContract({address:VAULT,abi,functionName:'TOTAL_PERCENTAGE'});
 console.log('TOTAL_PERCENTAGE',count.toString());
 let i=0;
 const assets=[];
 while(true){
  try{ const a=await c.readContract({address:VAULT,abi,functionName:'assets',args:[i]}); assets.push(a); i++; }catch(e){break;}
 }
 console.log('assets count:',assets.length);
 for(const a of assets){
  const cfg=await c.readContract({address:VAULT,abi,functionName:'assetConfig',args:[a]});
  console.log(a, 'allocBps:',cfg[0].toString(),'slBps:',cfg[1].toString(),'tpBps:',cfg[2].toString());
 }
})().catch(e=>console.error('ERR',e.message.slice(0,300)));
