/* WAVELORD ADMIN - one place, edit here */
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
  if(isAdmin()) return;
  var p=prompt('Enter Passcode'); if(!p) return;
  var h=5381; for(var i=0;i<p.length;i++) h=((h*33)+p.charCodeAt(i))>>>0;
  if(h===2088298265){sessionStorage.setItem('admin','1');syncAdmin();alert('Admin Unlocked');}
  else alert('Incorrect');
}
function adminLock(){sessionStorage.removeItem('admin');syncAdmin();}
function minimizeApp(){var w=document.getElementById('appWrap');if(w)w.classList.add('hidden');}
function restoreApp(){var w=document.getElementById('appWrap');if(w)w.classList.remove('hidden');}
document.addEventListener('DOMContentLoaded',syncAdmin);