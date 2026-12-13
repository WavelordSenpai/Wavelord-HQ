/* WAVELORD groq-chat - Groq only, never Llama, key in env only */
exports.handler = async (event) => {
  const headers = { 'Content-Type':'application/json', 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'Content-Type' };
  if (event.httpMethod === 'OPTIONS') return { statusCode:200, headers, body:'' };
  if (event.httpMethod !== 'POST') return { statusCode:405, headers, body:JSON.stringify({error:'POST only'}) };

  const key = process.env.GROQ_API_KEY;
  if (!key) return { statusCode:500, headers, body:JSON.stringify({error:'GROQ_API_KEY missing in Netlify env'}) };

  let body; try { body = JSON.parse(event.body || '{}'); } catch(e){ return {statusCode:400,headers,body:JSON.stringify({error:'Bad JSON'})}; }

  // Accept BOTH {messages, context} and legacy {message}
  let messages = body.messages;
  if (!messages && body.message) messages = [{role:'user', content:String(body.message)}];
  if (!messages || !messages.length) return {statusCode:400,headers,body:JSON.stringify({error:'No messages'})};

  const extraCtx = typeof body.context === 'string' ? body.context : (body.spots ? JSON.stringify(body.spots).slice(0, 2000) : '');
  const system = 'You are Wave Buddy for Wavelord Main Site. Be helpful, short, real. Never invent facts, projects, blessings, prices, or relatives. If you do not have it, say you do not have it. ' + extraCtx;

  const models = ['openai/gpt-oss-120b','openai/gpt-oss-20b'];
  for (const model of models) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', 'Authorization':'Bearer '+key },
        body: JSON.stringify({ model, messages:[{role:'system',content:system}, ...messages.slice(-12)], temperature:0.7, max_tokens:500 })
      });
      const data = await r.json();
      const reply = data.choices?.[0]?.message?.content;
      if (r.ok && reply) return { statusCode:200, headers, body:JSON.stringify({reply, model}) };
      if (r.status===401 || r.status===403) break; // auth error, do not fallback loop
    } catch(e) { /* try next model */ }
  }
  return { statusCode:502, headers, body:JSON.stringify({error:'Groq unavailable'}) };
};