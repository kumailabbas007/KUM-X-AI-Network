const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const views={chat:$("#chatView"),artifacts:$("#artifactsView"),studio:$("#studioView"),projects:$("#projectsView"),settings:$("#settingsView")};
let files=[],messages=[];
const toast=(s)=>{const t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300)};
function setView(name){Object.entries(views).forEach(([k,v])=>v.classList.toggle("active",k===name));$$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#viewTitle").textContent=name[0].toUpperCase()+name.slice(1);$("#sidebar").classList.remove("open")}
$$(".nav-item").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("#settingsBtn").addEventListener("click",()=>setView("settings"));
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#newChat").addEventListener("click",()=>{messages=[];$("#conversation").innerHTML="";$("#welcome").hidden=false;setView("chat");$("#prompt").focus()});
function renderMessage(text,role){const el=document.createElement("article");el.className="message "+role;const tag=document.createElement("div");tag.className="role";tag.textContent=role==="user"?"YOU":"KUM-X AI";const body=document.createElement("div");body.textContent=text;el.append(tag,body);$("#conversation").append(el);el.scrollIntoView({block:"end",behavior:"smooth"})}
function addMessage(text,role){messages.push({text,role});renderMessage(text,role);$("#welcome").hidden=true}
function apiBase(){return (localStorage.getItem("kumx_api_base")||"").replace(/\/$/,"")}
$("#saveSettings").addEventListener("click",()=>{const v=$("#apiBase").value.trim();if(v&&!/^https:\/\//i.test(v)){toast("Use a valid HTTPS backend URL.");return}localStorage.setItem("kumx_api_base",v);$("#settingsStatus").textContent=v?"Backend endpoint saved in this browser. Connection still needs testing.":"No backend endpoint saved.";toast("Settings saved.")});
$("#apiBase").value=apiBase();$("#settingsStatus").textContent=apiBase()?"A backend endpoint is saved. Not yet verified.":"No backend endpoint saved in this browser.";

$("#testConnection").addEventListener("click",async()=>{
 const endpoint=apiBase();
 if(!endpoint){toast("Save the Worker endpoint first.");return}
 const b=$("#testConnection");b.disabled=true;b.textContent="Testing…";
 try{
  const r=await fetch(endpoint+"/health");
  const d=await r.json();
  if(!r.ok)throw Error(d.error||"Health check failed");
  $("#settingsStatus").textContent="API reachable. Auth: "+(d.authConfigured?"configured":"missing")+" · AI: "+(d.modelBindingConfigured?"configured":"missing")+" · Rate limit: "+(d.rateLimitConfigured?"configured":"missing")+".";
  toast("API health check completed.");
 }catch(e){$("#settingsStatus").textContent="Connection test failed: "+e.message;toast("Could not reach the API.");}
 finally{b.disabled=false;b.textContent="Test connection";}
});

$("#chatForm").addEventListener("submit",async e=>{e.preventDefault();const q=$("#prompt").value.trim();if(!q)return;addMessage(q,"user");$("#prompt").value="";const endpoint=apiBase();if(!endpoint){addMessage("The KUM-X workspace shell is ready, but its AI backend is not connected yet. Open Settings to add the HTTPS Worker endpoint after the server-side provider adapter has been deployed. No provider credentials should be placed in this browser.","assistant");return}const btn=$("#sendBtn");btn.disabled=true;try{const res=await fetch(endpoint+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:q,model:$("#modelSelect").value,history:messages.slice(0,-1).slice(-12).map(m=>({role:m.role,content:m.text})),files:files.map(f=>({name:f.name,type:f.type,size:f.size}))})});const data=await res.json();if(!res.ok)throw Error(data.error||"Backend request failed");addMessage(data.answer||"No answer returned.","assistant")}catch(err){addMessage("Backend connection failed: "+err.message,"assistant")}finally{btn.disabled=false}});
$("#fileInput").addEventListener("change",e=>{files=[...e.target.files];$("#fileNames").textContent=files.length?files.map(f=>f.name).join(", "):"";if(files.length)toast("Files selected. Upload processing will be added with the secure file API.")});
$$(".suggestion").forEach(b=>b.addEventListener("click",()=>{$("#prompt").value=b.dataset.prompt;$("#prompt").focus()}));
const templates={document:"# Untitled document\n\nStart drafting here. You can edit this content directly.",code:"// KUM-X AI code artifact\n\nfunction main() {\n  // Your code here\n}\n\nmain();",plan:"# Project plan\n\n## Objective\n\n## Milestones\n1. Discovery\n2. Implementation\n3. Testing\n4. Launch\n\n## Open questions\n",blank:""};
$$(".tool").forEach(b=>b.addEventListener("click",()=>{$$(".tool").forEach(x=>x.classList.toggle("active",x===b));const t=b.dataset.template;$("#artifactTitle").value=t==="document"?"Untitled document":t==="code"?"Untitled code":t==="plan"?"Project plan":"Untitled artifact";$("#artifactBody").value=templates[t];$("#artifactType").textContent=$("#artifactTitle").value}));
$("#artifactTitle").addEventListener("input",()=>$("#artifactType").textContent=$("#artifactTitle").value);
$("#copyArtifact").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#artifactBody").value);toast("Artifact copied.")}catch{toast("Clipboard permission unavailable.")}});
$("#downloadArtifact").addEventListener("click",()=>{const blob=new Blob([$("#artifactBody").value],{type:"text/plain;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=($("#artifactTitle").value||"artifact").replace(/[^a-z0-9-_]/gi,"-")+".txt";a.click();URL.revokeObjectURL(a.href)});
$$("[data-studio]").forEach(b=>b.addEventListener("click",()=>{const kind=b.dataset.studio;$("#creativeType").value=kind==="video"?"Realistic AI video":kind==="motion"?"Animated explainer":kind==="audio"?"Voiceover":"AI image";$("#creativePrompt").focus();toast("Describe your "+kind+" brief below. Generation provider is not connected yet.")}));
$("#sendCreative").addEventListener("click",()=>{const q=$("#creativePrompt").value.trim();if(!q){toast("Add a creative brief first.");return}setView("chat");$("#prompt").value="Help me prepare this "+$("#creativeType").value+" brief: "+q;$("#prompt").focus()});
$("#projectChat").addEventListener("click",()=>{setView("chat");$("#prompt").focus()});
$("#prompt").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#chatForm").requestSubmit()}});

if("serviceWorker" in navigator && location.protocol==="https:"){navigator.serviceWorker.register("./sw.js").catch(()=>{});}
