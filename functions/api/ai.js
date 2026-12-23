const out=(o,status=200)=>Response.json(o,{status});
export async function onRequestPost({request,env}){
  if(!env.GEMINI_API_KEY||!env.APP_PASSCODE)return out({error:'Set GEMINI_API_KEY and APP_PASSCODE in Cloudflare, then redeploy.'},503);
  if(request.headers.get('x-passcode')!==encodeURIComponent(env.APP_PASSCODE))return out({error:'Enter your AI passcode under System.'},401);
  try{
    const raw=await request.text();
    if(raw.length>600000)return out({error:'Message too long.'},413);
    const contents=JSON.parse(raw).messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:String(m.content)},...(m.images||[]).slice(0,3).map(data=>({inlineData:{mimeType:'image/jpeg',data}}))]}));
    const model=env.GEMINI_MODEL||'gemini-flash-latest';
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents})});
    if(!r.ok)return out({error:r.status===429?'AI limit reached. Try again later.':`Gemini error ${r.status}.`},502);
    const d=await r.json();
    const text=(d.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');
    return text?out({text}):out({error:'Gemini returned no answer.'},502);
  }catch{return out({error:'AI request failed.'},500)}
}
