const ALLOWED_ORIGIN = "https://kumailabbas007.github.io";
const MODEL_MAP = { auto: "@cf/zai-org/glm-4.7-flash", open: "@cf/zai-org/glm-4.7-flash" };
const MAX_MESSAGE_CHARS = 16000, MAX_HISTORY = 12;
const json=(data,status=200,origin=ALLOWED_ORIGIN)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Vary":"Origin","Cache-Control":"no-store"}});
function validMessages(input){if(!Array.isArray(input))return[];return input.slice(-MAX_HISTORY).filter(m=>m&&["user","assistant"].includes(m.role)&&typeof m.content==="string"&&m.content.length<=MAX_MESSAGE_CHARS).map(m=>({role:m.role,content:m.content}));}
function decodePart(s){return JSON.parse(atob(s.replace(/-/g,"+").replace(/_/g,"/")));}
async function verifyFirebaseToken(token,projectId){
 if(!projectId||!token)return null;const p=token.split(".");if(p.length!==3)return null;let h,b;
 try{h=decodePart(p[0]);b=decodePart(p[1]);}catch{return null;}
 const now=Math.floor(Date.now()/1000);
 if(h.alg!=="RS256"||!h.kid||b.aud!==projectId||b.iss!==`https://securetoken.google.com/${projectId}`||!b.sub||b.exp<=now||b.iat>now+60||b.auth_time>now+300)return null;
 const kr=await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");if(!kr.ok)return null;
 const jwks=await kr.json(),jwk=jwks.keys?.find(k=>k.kid===h.kid);if(!jwk)return null;
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 const sig=Uint8Array.from(atob(p[2].replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
 const ok=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,sig,new TextEncoder().encode(p[0]+"."+p[1]));
 return ok?{uid:b.sub}:null;
}
async function authenticate(request,env){if(!env.FIREBASE_PROJECT_ID)return null;const a=request.headers.get("Authorization")||"";return verifyFirebaseToken(a.startsWith("Bearer ")?a.slice(7):"",env.FIREBASE_PROJECT_ID);}
export default {async fetch(request,env){
 const origin=request.headers.get("Origin")||"",allowed=env.APP_ORIGIN||ALLOWED_ORIGIN;
 if(origin&&origin!==allowed)return new Response("Forbidden",{status:403});
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Vary":"Origin"}});
 const url=new URL(request.url),path=url.pathname;
 if(path==="/api/health"&&request.method==="GET")return json({ok:true,service:"KUM-X AI API",authConfigured:!!env.FIREBASE_PROJECT_ID,modelBindingConfigured:!!env.AI,rateLimitConfigured:!!env.CHAT_LIMITER,databaseConfigured:!!env.DB},200,allowed);
 if(!path.startsWith("/api/"))return json({error:"Not found"},404,allowed);
 if(!env.FIREBASE_PROJECT_ID||!env.DB)return json({error:"Secure authentication and the D1 database must be configured before private workspace data is enabled."},503,allowed);
 const user=await authenticate(request,env);if(!user)return json({error:"Please sign in again to continue."},401,allowed);
 try{
  if(path==="/api/conversations"&&request.method==="GET"){
   const rows=await env.DB.prepare("SELECT id,title,updated_at FROM conversations WHERE owner_uid=? ORDER BY updated_at DESC LIMIT 50").bind(user.uid).all();
   return json({conversations:rows.results||[]},200,allowed);
  }
  const convoMatch=path.match(/^\/api\/conversations\/([a-f0-9-]{36})$/i);
  if(convoMatch&&request.method==="GET"){
   const id=convoMatch[1],row=await env.DB.prepare("SELECT id,title,created_at,updated_at FROM conversations WHERE id=? AND owner_uid=?").bind(id,user.uid).first();
   if(!row)return json({error:"Conversation not found."},404,allowed);
   const msgs=await env.DB.prepare("SELECT role,content,created_at FROM messages WHERE conversation_id=? ORDER BY created_at ASC LIMIT 200").bind(id).all();
   return json({conversation:row,messages:msgs.results||[]},200,allowed);
  }
  if(path!=="/api/chat"||request.method!=="POST")return json({error:"Not found"},404,allowed);
  if(!env.AI||!env.CHAT_LIMITER)return json({error:"AI or rate limiting is not configured. Chat remains disabled to protect the free service."},503,allowed);
  const decision=await env.CHAT_LIMITER.limit({key:user.uid});if(!decision.success)return json({error:"You've reached the short-term message limit. Please wait a minute and try again."},429,allowed);
  const body=await request.json();
  if(typeof body.query!=="string"||!body.query.trim()||body.query.length>MAX_MESSAGE_CHARS)return json({error:"Message is empty or too long."},400,allowed);
  const history=validMessages(body.history),model=MODEL_MAP[body.model]||MODEL_MAP.auto;
  let chatId=typeof body.chatId==="string"&&/^[a-f0-9-]{36}$/i.test(body.chatId)?body.chatId:crypto.randomUUID();
  let convo=await env.DB.prepare("SELECT id FROM conversations WHERE id=? AND owner_uid=?").bind(chatId,user.uid).first();
  if(!convo){
   chatId=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO conversations(id,owner_uid,title,created_at,updated_at) VALUES(?,?,?,?,?)").bind(chatId,user.uid,body.query.trim().slice(0,90),Date.now(),Date.now()).run();
  }
  const result=await env.AI.run(model,{messages:[...history,{role:"user",content:body.query}].slice(-MAX_HISTORY),max_tokens:1500});
  const answer=result?.response||result?.choices?.[0]?.message?.content||"";
  if(typeof answer!=="string"||!answer.trim())return json({error:"The model returned an empty response. Try again shortly."},502,allowed);
  const now=Date.now();
  await env.DB.batch([
   env.DB.prepare("INSERT INTO messages(id,conversation_id,owner_uid,role,content,created_at) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),chatId,user.uid,"user",body.query,now),
   env.DB.prepare("INSERT INTO messages(id,conversation_id,owner_uid,role,content,created_at) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),chatId,user.uid,"assistant",answer,now+1),
   env.DB.prepare("UPDATE conversations SET updated_at=? WHERE id=? AND owner_uid=?").bind(now+1,chatId,user.uid)
  ]);
  return json({answer,chatId,model},200,allowed);
 }catch(error){return json({error:"The request could not be completed. Please retry shortly."},502,allowed);}
}};
