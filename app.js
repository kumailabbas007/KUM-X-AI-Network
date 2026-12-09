// Set this to your deployed Cloudflare Worker URL, including /api. Leave blank until deployed.
const API_BASE_URL = "https://kum-x-api.kumail551255.workers.dev/api";
const agents = [
{id:"hq",name:"HQ Manager",icon:"🎛️",desc:"Coordinates the KUM-X operation."},
{id:"trend",name:"Trend Researcher",icon:"🔎",desc:"Finds topics, signals and evidence."},
{id:"script",name:"Script Writer",icon:"✍️",desc:"Creates hooks, scripts and captions."},
{id:"creative",name:"Creative Director",icon:"🎨",desc:"Builds concepts and storyboards."},
{id:"video",name:"Video Producer",icon:"🎬",desc:"Plans and produces video assets."},
{id:"publisher",name:"Publisher",icon:"🚀",desc:"Prepares approved publishing packages."},
{id:"growth",name:"Growth Analyst",icon:"📈",desc:"Studies real metrics and growth."}
];
const grid=document.querySelector("#agents"),panel=document.querySelector("#chatPanel"),title=document.querySelector("#agentTitle"),messages=document.querySelector("#messages"),form=document.querySelector("#chatForm"),promptBox=document.querySelector("#prompt"),sendBtn=document.querySelector("#sendBtn");
let active=null,conversationId=null;
agents.forEach(a=>{const b=document.createElement("button");b.className="agent";b.type="button";b.innerHTML=`<span class="ico">${a.icon}</span><h3>${a.name}</h3><p>${a.desc}</p>`;b.addEventListener("click",()=>selectAgent(a));grid.appendChild(b)});
function selectAgent(a){active=a;conversationId=null;title.textContent=a.name;messages.innerHTML='<div class="empty">Start a new conversation with '+a.name+'.</div>';panel.scrollIntoView({behavior:"smooth",block:"start"});promptBox.focus()}
function addMessage(text,role){const d=document.createElement("div");d.className="bubble "+role;d.textContent=text;messages.appendChild(d);messages.scrollTop=messages.scrollHeight}
document.querySelector("#backBtn").addEventListener("click",()=>{active=null;title.textContent="Select an agent";messages.innerHTML='<div class="empty">Choose an agent above to start a conversation.</div>'});
form.addEventListener("submit",async e=>{e.preventDefault();const query=promptBox.value.trim();if(!query||!active)return;if(!API_BASE_URL){addMessage("The dashboard interface is ready. AI connection is not configured yet. The Cloudflare Worker and this agent's Dify app key must be configured before live chat is available.","assistant");return}addMessage(query,"user");promptBox.value="";sendBtn.disabled=true;sendBtn.textContent="…";try{const res=await fetch(API_BASE_URL.replace(/\/$/,"")+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({agent:active.id,query,conversation_id:conversationId})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Request failed");conversationId=data.conversation_id||conversationId;addMessage(data.answer||"No response returned.","assistant")}catch(err){addMessage("Connection error: "+err.message,"assistant")}finally{sendBtn.disabled=false;sendBtn.textContent="Send ↗"}});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});