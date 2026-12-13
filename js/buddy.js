/* WAVELORD BUDDY BEHAVIOR - BUBBLE_RULE compliant, follows every page */
(function(){
  var justDraggedUntil=0,history=[];
  var fab=document.createElement('button');
  fab.id='buddyFab';
  fab.type='button';
  fab.setAttribute('aria-label','Wave Buddy');
  fab.innerHTML='<span>W</span>';

  var menu=document.createElement('div');
  menu.id='buddyMenu';
  menu.setAttribute('role','menu');
  menu.innerHTML='<h4>Wave Buddy</h4>'
    +'<button type="button" id="bReturn">↩ Return to App</button>'
    +'<button type="button" id="bTalk">💬 Talk to AI</button>'
    +'<button type="button" id="bExit">⏻ Exit App</button>';

  var chat=document.createElement('div');
  chat.id='buddyChat';
  chat.innerHTML='<div id="buddyChatHead"><span>WAVE BUDDY AI</span><button type="button" id="bClose" aria-label="Close">×</button></div>'
    +'<div id="buddyMsgs"></div>'
    +'<form id="buddyForm"><input id="buddyInput" placeholder="Talk to AI..." autocomplete="off"><button id="buddySend" type="submit">Send</button></form>';

  document.body.appendChild(fab);
  document.body.appendChild(menu);
  document.body.appendChild(chat);

  function isCollapsed(){
    var w=document.getElementById('appWrap');
    return !!(w&&w.classList.contains('hidden'));
  }

  function syncCollapsedUI(){
    fab.classList.toggle('collapsed',isCollapsed());
  }

  var msgs=chat.querySelector('#buddyMsgs');
  function addMsg(w,t){
    var d=document.createElement('div');
    d.className='bmsg '+w;
    d.textContent=t;
    msgs.appendChild(d);
    msgs.scrollTop=msgs.scrollHeight;
    return d;
  }

  function openChat(){
    menu.classList.remove('open');
    chat.classList.add('open');
    if(!history.length&&!msgs.children.length){
      addMsg('ai',"Yo, Wavelord. I'm Wave Buddy. Ask me about your 22 Portfolio projects or your Daily Blessings.");
    }
    var inp=document.getElementById('buddyInput');
    if(inp)setTimeout(function(){inp.focus();},20);
  }

  fab.addEventListener('click',function(e){
    e.stopPropagation();
    if(Date.now()<justDraggedUntil)return;
    placeMenu();
    menu.classList.toggle('open');
  });

  menu.querySelector('#bReturn').addEventListener('click',function(){
    restoreApp();
    syncCollapsedUI();
    menu.classList.remove('open');
  });

  menu.querySelector('#bTalk').addEventListener('click',function(){
    openChat();
  });

  menu.querySelector('#bExit').addEventListener('click',function(){
    minimizeApp();
    syncCollapsedUI();
    menu.classList.remove('open');
    chat.classList.remove('open');
  });

  chat.querySelector('#bClose').addEventListener('click',function(){
    chat.classList.remove('open');
  });

  document.addEventListener('click',function(e){
    if(menu.classList.contains('open')&&!menu.contains(e.target)&&e.target!==fab){
      menu.classList.remove('open');
    }
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){
      menu.classList.remove('open');
      chat.classList.remove('open');
    }
  });

  function placeMenu(){
    var rect=fab.getBoundingClientRect();
    var mw=228,mh=200;
    var left=Math.max(8,Math.min(window.innerWidth-mw-8,rect.left+rect.width/2-mw/2));
    var top=rect.top>mh+18?rect.top-mh-10:Math.min(window.innerHeight-mh-8,rect.bottom+10);
    menu.style.left=left+'px';
    menu.style.top=Math.max(8,top)+'px';
    menu.style.right='auto';
    menu.style.bottom='auto';
  }

  function clampBuddyPosition(x,y){
    var maxX=Math.max(8,window.innerWidth-68);
    var maxY=Math.max(8,window.innerHeight-68);
    x=Math.max(8,Math.min(maxX,x));
    y=Math.max(8,Math.min(maxY,y));
    fab.style.left=x+'px';
    fab.style.top=y+'px';
    fab.style.right='auto';
    fab.style.bottom='auto';
    if(menu.classList.contains('open'))placeMenu();
    try{localStorage.setItem('buddyPos',JSON.stringify({x:x,y:y}));}catch(e){}
  }

  try{
    var s=JSON.parse(localStorage.getItem('buddyPos'));
    if(s&&typeof s.x==='number'&&typeof s.y==='number'){
      clampBuddyPosition(s.x,s.y);
    }
  }catch(e){}

  window.addEventListener('resize',function(){
    if(fab.style.left&&fab.style.top){
      clampBuddyPosition(parseFloat(fab.style.left),parseFloat(fab.style.top));
    }
  });

  var drag=null;
  fab.addEventListener('pointerdown',function(e){
    drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:fab.offsetLeft,y:fab.offsetTop,moved:false};
    try{fab.setPointerCapture(e.pointerId);}catch(err){}
  });
  fab.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
    if(Math.hypot(dx,dy)>12)drag.moved=true;
    if(drag.moved)clampBuddyPosition(drag.x+dx,drag.y+dy);
  });
  function endDrag(e){
    if(!drag||e.pointerId!==drag.id)return;
    try{fab.releasePointerCapture(e.pointerId);}catch(err){}
    if(drag.moved){
      justDraggedUntil=Date.now()+250;
      var snapX=fab.offsetLeft+30<window.innerWidth/2?12:window.innerWidth-72;
      clampBuddyPosition(snapX,fab.offsetTop);
    }
    drag=null;
  }
  fab.addEventListener('pointerup',endDrag);
  fab.addEventListener('pointercancel',endDrag);

  function buildPageContext(){
    var base='Wavelord Main Site. Portfolio has 22 projects, Daily Blessings has 205 entries. Never invent projects or blessings.';
    var cards=document.querySelectorAll('#grid .card');
    if(cards.length){
      var titles=[];
      cards.forEach(function(c){
        var h=c.querySelector('h3');
        if(h)titles.push(h.textContent.trim()+' ('+(c.dataset.cat||'')+')');
      });
      return base+' Current page: Portfolio. Projects: '+titles.join('; ');
    }
    var countEl=document.getElementById('count');
    if(countEl){
      return base+' Current page: Daily Blessings. Loaded entries on device: '+countEl.textContent+'.';
    }
    return base+' Current page: Home.';
  }

  function offline(q){
    var lq=q.toLowerCase();
    var cards=document.querySelectorAll('#grid .card');
    if(cards.length){
      var matches=[];
      cards.forEach(function(c){
        var txt=c.textContent.toLowerCase();
        var h=c.querySelector('h3');
        if(h&&lq.split(/\s+/).some(function(w){return w.length>2&&txt.indexOf(w)>-1;})){
          matches.push(h.textContent.trim());
        }
      });
      if(matches.length)return 'Found in your Portfolio: '+matches.slice(0,5).join(', ')+'.';
    }
    try{
      var stored=JSON.parse(localStorage.getItem('daily_blessings_cyber')||'[]');
      if(stored.length&&(lq.indexOf('blessing')>-1||lq.indexOf('random')>-1||lq.indexOf('grateful')>-1)){
        var pick=stored[Math.floor(Math.random()*stored.length)];
        return pick.type+' #'+pick.num+(pick.date?' ('+pick.date+')':'')+': '+String(pick.text||'').slice(0,180);
      }
    }catch(e){}
    if(lq.indexOf('blessing')>-1)return 'Daily Blessings holds your 205 gratitude entries. Open Daily Blessings from Home to search or pull a random memory.';
    if(lq.indexOf('portfolio')>-1||lq.indexOf('project')>-1)return 'Your Portfolio has 22 projects across Games, Apps, Tools, Canva, Research, Collections, Gifts, and Private.';
    if(lq.indexOf('hello')>-1||lq.indexOf('hi')>-1||lq.indexOf('yo')>-1)return "Yo Wavelord, I'm here. Live AI needs GROQ_API_KEY configured on the server; offline search is active.";
    return "Live AI is offline right now (GROQ_API_KEY not configured), and I won't invent facts. Ask about your Portfolio projects or Daily Blessings.";
  }

  chat.querySelector('#buddyForm').addEventListener('submit',async function(e){
    e.preventDefault();
    var input=document.getElementById('buddyInput');
    var text=input.value.trim();
    if(!text)return;
    input.value='';
    addMsg('me',text);
    history.push({role:'user',content:text});
    history=history.slice(-12);
    var wait=addMsg('ai','Thinking...');
    try{
      var ctrl=new AbortController();
      var timer=setTimeout(function(){ctrl.abort();},15000);
      var r=await fetch('/.netlify/functions/groq-chat',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        signal:ctrl.signal,
        body:JSON.stringify({messages:history,context:buildPageContext()})
      });
      clearTimeout(timer);
      if(!r.ok)throw new Error('fn');
      var data=await r.json();
      if(!data.reply)throw new Error('empty');
      wait.textContent=data.reply;
      history.push({role:'assistant',content:data.reply});
    }catch(err){
      wait.textContent=offline(text);
    }
    msgs.scrollTop=msgs.scrollHeight;
  });

  syncCollapsedUI();
})();