import {guard} from '../account.mjs';
async function models(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'||req.headers['sec-fetch-site']==='cross-site')return res.status(405).json({error:'Use Settings to list models.'});
 let data;try{data=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{}
 const key=data?.key||process.env.CLOIAI_CRAX_KEY;
 if(typeof key!=='string'||!/^crk_live_[\w-]{1,480}$/.test(key))return res.status(400).json({error:'Enter a valid CraxGPT API key.'});
 try{const upstream=await fetch('https://gpt.crax.lol/v1/models',{headers:{Authorization:`Bearer ${key}`},redirect:'error',signal:AbortSignal.timeout(15000)});if(!upstream.ok)return res.status(502).json({error:'CraxGPT could not list models for this key.'});const body=await upstream.json();if(!Array.isArray(body.data))throw Error();return res.json({ids:[...new Set(body.data.map(m=>m?.id).filter(id=>typeof id==='string'&&/^[\w.:/@-]{1,120}$/.test(id)))].sort()})}catch{return res.status(502).json({error:'Could not reach the model catalog.'})}
}

export default guard(models);
