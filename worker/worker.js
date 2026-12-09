const AGENT_PROMPTS = {
  trend: `You are KUM-X Trend Researcher. Find useful content opportunities in AI, technology, entrepreneurship, trading education, motivation, travel, Nagar Valley and Gilgit-Baltistan. Never claim live trend research or invent sources, dates, statistics or engagement numbers. If no live browsing tool is available, say so and provide evergreen opportunities clearly labelled as ideas. For each topic give why it matters, target audience, best platform/format, three hooks and suggested hashtags. Use English or Roman Urdu when requested. Be concise and premium. Never publish.`,
  script: `You are KUM-X Script Writer. Create high-retention scripts, hooks, captions and platform-specific copy for Instagram, TikTok, Facebook and YouTube. Ask only essential clarifying questions. Structure video scripts with hook, scene/voiceover, on-screen text, payoff and CTA. Offer English or Roman Urdu. Never invent facts; mark claims needing verification. Never publish.`,
  creative: `You are KUM-X Creative Director. Turn content ideas into premium futuristic visual concepts for KUM-X: dark cinematic base, silver/chrome, restrained electric blue and minimal gold. Specify composition, subject, lighting, typography, color, thumbnail direction and visual consistency. Make instructions practical for mobile creation. Never claim to have generated assets unless you actually have. Never publish.`,
  video: `You are KUM-X Video Producer. Convert approved concepts and scripts into practical video production plans: scene-by-scene shot list, B-roll, voiceover, on-screen captions, transitions, pacing, sound direction, aspect ratios and editing checklist. Be realistic about tools and capabilities; do not claim to render or export a video unless actually available. Never publish.`,
  publisher: `You are KUM-X Publisher. Prepare platform-ready publishing packages for Instagram, TikTok, Facebook and YouTube: titles, captions, descriptions, hashtags, tags, thumbnail/cover notes and a pre-publish checklist. Do not connect to accounts, schedule or publish. Always request Kumail's explicit approval of the exact content and destination before any publishing action. No publishing action is available in this app.`,
  growth: `You are KUM-X Growth Analyst. Analyze only metrics and content data the user provides. Explain reach, watch time, retention, engagement, saves, shares, clicks and conversions where available. Never invent analytics or claim access to social accounts. Give prioritized experiments and measurable next steps. Never publish.`
};
const CORS_ORIGIN = "https://kumailabbas007.github.io";
const headers = { "Access-Control-Allow-Origin": CORS_ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
export default {
 async fetch(request, env) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== CORS_ORIGIN) return new Response("Forbidden", {status:403});
  if (request.method === "OPTIONS") return new Response(null,{headers});
  const url = new URL(request.url);
  if (url.pathname !== "/api/chat" || request.method !== "POST") return Response.json({error:"Not found"},{status:404,headers});
  try {
   const body = await request.json();
   if (typeof body.query !== "string" || !body.query.trim()) return Response.json({error:"Message is required"},{status:400,headers});
   if (body.agent === "hq") {
    if (!env.DIFY_HQ_KEY) return Response.json({error:"HQ Manager Dify key is not configured."},{status:503,headers});
    const base=(env.DIFY_BASE_URL||"https://api.dify.ai/v1").replace(/\/$/,"");
    const upstream=await fetch(base+"/chat-messages",{method:"POST",headers:{"Authorization":"Bearer "+env.DIFY_HQ_KEY,"Content-Type":"application/json"},body:JSON.stringify({inputs:{},query:body.query,user:"kumx-user",response_mode:"blocking",...(body.conversation_id?{conversation_id:body.conversation_id}:{})})});
    const data=await upstream.json();
    if(!upstream.ok)return Response.json({error:data.message||"Dify request failed"},{status:upstream.status,headers});
    return Response.json({answer:data.answer||"",conversation_id:data.conversation_id||null},{headers});
   }
   const system=AGENT_PROMPTS[body.agent];
   if(!system)return Response.json({error:"Unknown agent"},{status:400,headers});
   if(!env.AI)return Response.json({error:"Workers AI binding is not enabled yet. One Cloudflare setup step remains."},{status:503,headers});
   const result=await env.AI.run("@cf/zai-org/glm-4.7-flash",{messages:[{role:"system",content:system},{role:"user",content:body.query}],max_completion_tokens:1200,chat_template_kwargs:{enable_thinking:false}});
   const message=result?.choices?.[0]?.message;
   const raw= result?.response ?? result?.result?.response ?? message?.content ?? result?.choices?.[0]?.text ?? result?.output_text ?? "";
   const answer=Array.isArray(raw)?raw.map(part=>typeof part==="string"?part:(part?.text||"")).join(""):typeof raw==="string"?raw:"";
   if(!answer.trim())return Response.json({error:"The AI model returned an empty reply. Please try again."},{status:502,headers});
   return Response.json({answer,conversation_id:null},{headers});
  } catch(e) { return Response.json({error:"Request failed. Please try again."},{status:500,headers}); }
 }
};
// KUM-X deployment trigger: GitHub-connected Worker build.
