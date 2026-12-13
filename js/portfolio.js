/* PORTFOLIO BEHAVIOR - domino + filters + search */
let word="WAVELORD",isPlaying=false,activeCat="all";
function fit(){
  let w=document.getElementById('dominoWrap');if(!w)return;
  let avail=Math.min(window.innerWidth-28,520);
  let gap=6;
  let lw=Math.min(56,Math.max(30,(avail-gap*(word.length-1))/word.length));
  w.style.setProperty('--lw',lw+'px');
  w.style.setProperty('--lh',lw*1.75+'px');
  w.style.setProperty('--fs',lw*0.78+'px');
}
function build(){
  fit();
  let wrap=document.getElementById('dominoWrap');if(!wrap)return;
  wrap.innerHTML='';
  [...word].forEach(function(ch){
    let d=document.createElement('div');
    d.className='letter';
    d.innerHTML='<span>'+ch+'</span>';
    wrap.appendChild(d);
  });
}
function playFall(){
  if(isPlaying)return;
  isPlaying=true;
  let letters=[...document.querySelectorAll('.letter')];
  letters.forEach(function(l){l.classList.remove('falling');});
  letters.forEach(function(l,i){setTimeout(function(){l.classList.add('falling');},i*160);});
  setTimeout(function(){
    [...letters].reverse().forEach(function(l,ri){setTimeout(function(){l.classList.remove('falling');},ri*120);});
    setTimeout(function(){isPlaying=false;},letters.length*120+700);
  },letters.length*160+600);
}
function filterCards(cat,btn){
  if(typeof cat==='string')activeCat=cat;
  if(btn){
    document.querySelectorAll('.filter').forEach(function(b){b.classList.remove('active');});
    btn.classList.add('active');
  }
  let searchEl=document.getElementById('projSearch');
  let clearEl=document.getElementById('projClear');
  let q=searchEl?searchEl.value.trim().toLowerCase():'';
  if(clearEl)clearEl.classList.toggle('show',q.length>0);

  let cards=document.querySelectorAll('#grid .card');
  let shown=0;
  cards.forEach(function(c){
    let matchCat=activeCat==='all'||c.dataset.cat===activeCat;
    let matchQuery=!q||c.textContent.toLowerCase().indexOf(q)>-1;
    let vis=matchCat&&matchQuery;
    c.style.display=vis?'block':'none';
    if(vis)shown++;
  });

  let countEl=document.getElementById('projCount');
  if(countEl)countEl.textContent='Showing '+shown+' of '+cards.length+' projects';
  let emptyEl=document.getElementById('projEmpty');
  if(emptyEl)emptyEl.style.display=shown===0?'block':'none';
}
function clearProjSearch(){
  let searchEl=document.getElementById('projSearch');
  if(searchEl){searchEl.value='';searchEl.focus();}
  filterCards();
}
window.addEventListener('resize',build);
build();
filterCards('all');
setTimeout(playFall,500);
setInterval(function(){if(!isPlaying&&!document.hidden)playFall();},6000);