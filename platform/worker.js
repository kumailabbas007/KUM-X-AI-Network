const ALLOWED_ORIGIN = "https://kumailabbas007.github.io";
const MODEL_MAP = {
  auto: "@cf/zai-org/glm-4.7-flash",
  open: "@cf/zai-org/glm-4.7-flash"
};
const MAX_MESSAGE_CHARS = 16000;
const MAX_HISTORY = 12;
const json = (data, status=200, origin=ALLOWED_ORIGIN) => new Response(JSON.stringify(data), {
  status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
    "Cache-Control": "no-store"
  }
});
function validMessages(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(-MAX_HISTORY).filter(m =>
    m && ["user","assistant"].includes(m.role) &&
    typeof m.content === "string" && m.content.length <= MAX_MESSAGE_CHARS
  ).map(m => ({role:m.role,content:m.content}));
}
async function verifyFirebaseToken(token, projectId) {
  if (!projectId || !token) return null;
  const parts=token.split(".");
  if(parts.length!==3) return null;
  let header,payload;
  try {
    header=JSON.parse(atob(parts[0].replace(/-/g,"+").replace(/_/g,"/")));
    payload=JSON.parse(atob(parts[1].replace(/-/g,"+").replace(/_/g,"/")));
  } catch { return null; }
  if(header.alg!=="RS256" || !header.kid) return null;
  const now=Math.floor(Date.now()/1000);
  if(payload.aud!==projectId || payload.iss!==`https://securetoken.google.com/${projectId}` ||
     !payload.sub || payload.exp<=now || payload.iat>now+60 || payload.auth_time>now+300) return null;
  const keyResponse=await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if(!keyResponse.ok) return null;
  const keySet=await keyResponse.json();
  const jwk=keySet.keys?.find(k=>k.kid===header.kid);
  if(!jwk) return null;
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  const signature=Uint8Array.from(atob(parts[2].replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  const data=new TextEncoder().encode(parts[0]+"."+parts[1]);
  return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,signature,data) ? {uid:payload.sub} : null;
}
export default {
 async fetch(request,env) {
  const origin=request.headers.get("Origin")||"";
  const allowed=env.APP_ORIGIN||ALLOWED_ORIGIN;
  if(origin && origin!==allowed) return new Response("Forbidden",{status:403});
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{
    "Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":"Content-Type, Authorization","Vary":"Origin"
  }});
  const url=new URL(request.url);
  if(url.pathname==="/api/health" && request.method==="GET") {
    return json({ok:true,service:"KUM-X AI API",authConfigured:!!env.FIREBASE_PROJECT_ID,
      modelBindingConfigured:!!env.AI,rateLimitConfigured:!!env.CHAT_LIMITER},200,allowed);
  }
  if(url.pathname!=="/api/chat" || request.method!=="POST") return json({error:"Not found"},404,allowed);
  try {
    if(!env.FIREBASE_PROJECT_ID) return json({error:"Authentication is not configured. Chat is disabled until Firebase sign-in is enabled."},503,allowed);
    if(!env.AI) return json({error:"The free Workers AI binding is not configured yet."},503,allowed);
    if(!env.CHAT_LIMITER) return json({error:"Rate limiting is not configured yet. Chat remains disabled to protect the free service."},503,allowed);
    const auth=request.headers.get("Authorization")||"";
    const user=await verifyFirebaseToken(auth.startsWith("Bearer ")?auth.slice(7):"",env.FIREBASE_PROJECT_ID);
    if(!user) return json({error:"Please sign in again to continue."},401,allowed);
    const decision=await env.CHAT_LIMITER.limit({key:user.uid});
    if(!decision.success) return json({error:"You've reached the short-term message limit. Please wait a minute and try again."},429,allowed);
    const body=await request.json();
    if(typeof body.query!=="string" || !body.query.trim() || body.query.length>MAX_MESSAGE_CHARS)
      return json({error:"Message is empty or too long."},400,allowed);
    const model=MODEL_MAP[body.model]||MODEL_MAP.auto;
    const history=validMessages(body.history);
    const messages=[...history,{role:"user",content:body.query}].slice(-MAX_HISTORY);
    const result=await env.AI.run(model,{messages,max_tokens:1500});
    const answer=result?.response||result?.choices?.[0]?.message?.content||"";
    if(typeof answer!=="string" || !answer.trim()) return json({error:"The model returned an empty response. Try again shortly."},502,allowed);
    return json({answer,model,usage:"Free Workers AI allowance applies; requests may stop when the daily allocation is exhausted."},200,allowed);
  } catch(error) {
    return json({error:"The AI request failed. Please retry shortly."},502,allowed);
  }
 }
};