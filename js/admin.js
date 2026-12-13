/* WAVELORD ADMIN - one place, edit here */
(function(){
  var toastTimer=null;
  window.showToast=function(msg){
    var t=document.getElementById('wlToast');
    if(!t){
      t=document.createElement('div');
      t.id='wlToast';
      t.setAttribute('role','status');
      t.setAttribute('aria-live','polite');
      document.body.appendChild(t);
    }
    t.textContent=msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer=setTimeout(function(){t.classList.remove('show');},2600);
  };

  function ensureModal(){
    var ov=document.getElementById('wlModalOverlay');
    if(ov)return ov;
    ov=document.createElement('div');
    ov.id='wlModalOverlay';
    ov.innerHTML='<form id="wlModal" autocomplete="off"><h3>Admin Unlock</h3><p>Enter passcode to enable editing and archive tools.</p><input id="wlPinInput" type="password" inputmode="text" placeholder="Enter passcode..." autocomplete="off"><div id="wlPinErr"></div><div class="wlModalBtns"><button type="button" id="wlPinCancel">Cancel</button><button type="submit" id="wlPinSubmit">Unlock</button></div></form>';
    document.body.appendChild(ov);

    ov.addEventListener('click',function(e){if(e.target===ov)closeModal();});
    ov.querySelector('#wlPinCancel').addEventListener('click',closeModal);
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.classList.contains('open'))closeModal();});

    ov.querySelector('#wlModal').addEventListener('submit',function(e){
      e.preventDefault();
      var inp=document.getElementById('wlPinInput');
      var err=document.getElementById('wlPinErr');
      var p=inp.value;
      if(!p){err.textContent='Enter passcode';inp.focus();return;}
      var h=5381;
      for(var i=0;i<p.length;i++) h=((h*33)+p.charCodeAt(i))>>>0;
      if(h===2088298265){
        sessionStorage.setItem('admin','1');
        closeModal();
        syncAdmin();
        showToast('Admin Unlocked');
      }else{
        err.textContent='Incorrect';
        inp.value='';
        inp.focus();
      }
    });
    return ov;
  }

  function closeModal(){
    var ov=document.getElementById('wlModalOverlay');
    if(ov)ov.classList.remove('open');
  }

  window.openAdminModal=function(){
    var ov=ensureModal();
    var inp=document.getElementById('wlPinInput');
    var err=document.getElementById('wlPinErr');
    inp.value='';
    err.textContent='';
    ov.classList.add('open');
    setTimeout(function(){inp.focus();},30);
  };
})();

function syncAdmin(){
  var a=sessionStorage.getItem('admin')==='1';
  document.body.classList.toggle('is-admin',a);
  var btn=document.getElementById('adminBtn');
  if(btn) btn.textContent=a?'✅ Admin Unlocked':'🔐 Admin Login';
  var guest=document.getElementById('guestCard');
  if(guest) guest.style.display=a?'none':'block';
}
function isAdmin(){return sessionStorage.getItem('admin')==='1';}
function adminLogin(){
  if(isAdmin()){showToast('Admin already unlocked');return;}
  if(typeof window.openAdminModal==='function') window.openAdminModal();
}
function adminLock(){
  sessionStorage.removeItem('admin');
  syncAdmin();
  if(typeof window.showToast==='function') showToast('Admin Locked');
}
function minimizeApp(){
  var w=document.getElementById('appWrap');
  if(w)w.classList.add('hidden');
  var fab=document.getElementById('buddyFab');
  if(fab)fab.classList.add('collapsed');
  if(window.AndroidBridge&&typeof window.AndroidBridge.minimizeToBubble==='function'){
    try{window.AndroidBridge.minimizeToBubble();}catch(e){}
  }
}
function restoreApp(){
  var w=document.getElementById('appWrap');
  if(w)w.classList.remove('hidden');
  var fab=document.getElementById('buddyFab');
  if(fab)fab.classList.remove('collapsed');
  if(window.AndroidBridge&&typeof window.AndroidBridge.returnToApp==='function'){
    try{window.AndroidBridge.returnToApp();}catch(e){}
  }
}
document.addEventListener('DOMContentLoaded',syncAdmin);