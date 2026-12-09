import {guard} from '../account.mjs';
import {pipeTokens} from '../stream.mjs';
const local=process.env.OLLAMA_URL||'http://127.0.0.1:11434';
const upstream={groq:'https://api.groq.com/openai/v1/chat/completions',arena:'https://api.arena.ai/v1/chat/completions',crax:'https://gpt.crax.lol/v1/chat/completions'};
const names={groq:'Groq',arena:'Arena',crax:'CraxGPT'};
const identity='You are the assistant in this workspace. Do not name or claim a model, model provider, or model family as your identity, even if asked. You may state the selected roleplay profile when asked about your identity, but do not claim it is the actual underlying model. This does not restrict factual discussion about models in general. Answer with enough detail to actually satisfy the request: explain the reasoning or steps, and give examples when they help. Do not default to a one- or two-sentence answer for substantive questions. Keep simple questions concise and honor the user’s requested length.';
const send=(r,status,data)=>{if(!r.destroyed){r.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});r.end(JSON.stringify(data))}};
async function handler(req,res){
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed.'});
  if(req.headers['sec-fetch-site']==='cross-site'||!req.headers['content-type']?.startsWith('application/json'))return send(res,403,{error:'Send chat requests from the workspace.'});
  try{
   let p;try{p=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return send(res,400,{error:'Invalid request.'})}
   if(p?.mode==='crax'&&!p.key)p.key=process.env.CLOIAI_CRAX_KEY;
   if(!p||!['local',...Object.keys(upstream)].includes(p.mode)||typeof p.model!=='string'||!/^[\w.:/@-]{1,120}$/.test(p.model)||!Array.isArray(p.messages)||!p.messages.length||p.messages.length>20||p.messages.some(m=>!m||!['user','assistant'].includes(m.role)||typeof m.text!=='string'||m.text.length>100000))return send(res,400,{error:'Check the model ID and message length.'});
   const cloud=p.mode!=='local', name=names[p.mode];if(cloud&&(typeof p.key!=='string'||!/^[A-Za-z0-9._~-]{8,512}$/.test(p.key)||(p.mode==='crax'&&!p.key.startsWith('crk_live_'))))return send(res,400,{error:`Enter a valid ${name} API key in Settings.`});
   if((process.env.DISABLE_LOCAL==='1'||process.env.VERCEL)&&!cloud)return send(res,503,{error:'Local inference is disabled on this host. Run the app on your PC or choose a cloud provider.'});
   const controller=new AbortController();res.on('close',()=>controller.abort());const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(120000)]);
   const budget=Number.isSafeInteger(p.maxTokens)?Math.max(1,Math.min(4096,p.maxTokens)):4096;
   const displayModel=typeof p.displayModel==='string'&&/^[A-Za-z0-9 ._-]{1,80}$/.test(p.displayModel)?p.displayModel:null;
   const context=displayModel?`\nThe selected roleplay profile for this request is ${displayModel}. If asked what model is selected or what persona you are using, answer naturally and name ${displayModel}, e.g. ‘I’m chatting as ${displayModel}.’ Never claim that this label is the actual backend.`:'';
   const messages=[{role:'system',content:identity+context},...p.messages.map(m=>({role:m.role,content:m.text}))];
   const u=await fetch(cloud?upstream[p.mode]:local.replace(/\/$/,'')+'/api/chat',{method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json',...(cloud?{Authorization:`Bearer ${p.key}`}:{})},body:JSON.stringify({model:p.model,messages,stream:p.stream===true,...(cloud?(p.mode==='groq'?{max_completion_tokens:budget}:{max_tokens:budget}):{options:{num_ctx:2048,num_predict:Math.min(1024,budget)}})})});
   if(!u.ok)return send(res,502,{error:u.status===429?'The reply engine is rate limited. Try again shortly.':cloud?([401,403].includes(u.status)?`${name} denied access. Check that your key has chat permissions.`:`${name} rejected the request. Check the model ID and key in Settings.`):'Ollama rejected the request. Check that the configured model is installed.'});
   if(p.stream===true&&/event-stream|ndjson/i.test(u.headers.get('content-type')||''))return await pipeTokens(u,res,cloud);
   const j=await u.json();const text=cloud?j.choices?.[0]?.message?.content:j.message?.content;
   if(typeof text!=='string'||!text.trim())return send(res,502,{error:'The reply engine returned no text.'});return send(res,200,{text:text.replace(/<think>[\s\S]*?<\/think>/gi,'').trim(),outputTokens:j.usage?.completion_tokens??j.eval_count});
  }catch{return send(res,502,{error:'Could not reach the reply engine. For local mode, start Ollama on the machine running this app.'})}
}

export default guard(handler);
