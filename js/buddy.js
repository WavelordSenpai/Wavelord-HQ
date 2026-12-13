/* WAVELORD BUDDY BEHAVIOR - edit here once, follows every page */
(function(){
var justDraggedUntil=0,history=[];
var fab=document.createElement('button');fab.id='buddyFab';fab.setAttribute('aria-label','Wave Buddy');fab.innerHTML='<span>W</span>';
var menu=document.createElement('div');menu.id='buddyMenu';
menu.innerHTML='<h4>Wave Buddy</h4><button id="bTalk">💬 Talk to AI</button><button id="bMin">— Minimize App</button><button id="bReturn">↩ Return to App</button>';
var chat=document.createElement('div');chat.id='buddyChat';
chat.innerHTML='<div id="buddyChatHead"><span>WAVE BUDDY AI</span><button id="bClose" aria-label="Close">×</button></div><div id="buddyMsgs"></div><form id="buddyForm"><input id="buddyInput" placeholder="Talk to AI..." autocomplete="off"><button id="buddySend" type="submit">Send</button></form>';
document.body.appendChild(fab);document.body.appendChild(menu);document.body.appendChild(chat);

fab.onclick=function(){if(Date.now()<justDraggedUntil)return;menu.classList.toggle('open');};
menu.querySelector('#bReturn').onclick=function(){restoreApp();menu.classList.remove('open');};
menu.querySelector('#bMin').onclick=function(){minimizeApp();menu.classList.remove('open');chat.classList.remove('open');};

var msgs=chat.querySelector('#buddyMsgs');
function addMsg(w,t){var d=document.createElement('div');d.className='bmsg '+w;d.textContent=t;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d;}
menu.querySelector('#bTalk').onclick=function(){restoreApp();menu.classList.remove('open');chat.classList.add('open');if(!history.length)addMsg('ai',"Yo, Wavelord. I'm Wave Buddy. Ask me about your Portfolio or your 205 Blessings.");document.getElementById('buddyInput').focus();};
chat.querySelector('#bClose').onclick=function(){chat.classList.remove('open');};

var drag=null;
function place(x,y){x=Math.max(8,Math.min(innerWidth-68,x));y=Math.max(8,Math.min(innerHeight-68,y));fab.style.left=x+'px';fab.style.top=y+'px';fab.style.right='auto';fab.style.bottom='auto';menu.style.left=Math.max(8,Math.min(innerWidth-238,x-170))+'px';menu.style.top=Math.max(8,y-220)+'px';menu.style.right='auto';menu.style.bottom='auto';try{localStorage.setItem('buddyPos',JSON.stringify({x:x,y:y}));}catch(e){}}
try{var s=JSON.parse(localStorage.getItem('buddyPos'));if(s&&s.x<innerWidth&&s.y<innerHeight)place(s.x,s.y);}catch(e){}
fab.addEventListener('pointerdown',function(e){drag={sx:e.clientX,sy:e.clientY,x:fab.offsetLeft,y:fab.offsetTop,moved:false};});
fab.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(Math.hypot(dx,dy)>12)drag.moved=true;if(drag.moved)place(drag.x+dx,drag.y+dy);});
fab.addEventListener('pointerup',function(){if(drag&&drag.moved){justDraggedUntil=Date.now()+250;place(fab.offsetLeft<innerWidth/2?12:innerWidth-72,fab.offsetTop);}drag=null;});

function offline(q){q=q.toLowerCase();if(q.indexOf('blessing')>-1)return 'You have 205 Daily Blessings. Enter Daily Blessings from Home.';if(q.indexOf('portfolio')>-1||q.indexOf('project')>-1)return 'Your Portfolio has 22 projects. Enter My Projects from Home.';if(q.indexOf('hello')>-1||q.indexOf('hi')>-1)return "Yo Wavelord, I'm here. AI is offline in preview, live on Netlify.";return "I'm offline in preview right now, and I won't invent facts. On Netlify with Groq key, I answer live.";}

chat.querySelector('#buddyForm').onsubmit=async function(e){
  e.preventDefault();
  var input=document.getElementById('buddyInput');var text=input.value.trim();if(!text)return;
  input.value='';addMsg('me',text);history.push({role:'user',content:text});history=history.slice(-12);
  var wait=addMsg('ai','Thinking...');
  try{
    var ctrl=new AbortController();setTimeout(function(){ctrl.abort();},15000);
    var r=await fetch('/.netlify/functions/groq-chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:ctrl.signal,body:JSON.stringify({messages:history,context:'Wavelord Main Site. Portfolio 22 projects, Daily Blessings 205 entries. Never invent projects or blessings.'})});
    if(!r.ok)throw new Error('fn');
    var data=await r.json();if(!data.reply)throw new Error('empty');
    wait.textContent=data.reply;history.push({role:'assistant',content:data.reply});
  }catch(err){wait.textContent=offline(text);}
  msgs.scrollTop=msgs.scrollHeight;
};
})();