/* PORTFOLIO BEHAVIOR - domino + filters + search + Codex UI mapping */
let word="WAVELORD",isPlaying=false,activeCat="all",portfolioCodex=null;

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

function projectWhyForCat(cat,badge){
  if(cat==='research')return 'Built to compile deep research and alternative perspectives in one place.';
  if(cat==='game')return 'Built as an interactive browser game to play, learn, or have fun.';
  if(cat==='canva')return 'Crafted visually in Canva to teach, tell stories, or share a creative concept.';
  if(cat==='app')return 'Built as a custom interactive web app tailored to my own workflow.';
  if(cat==='tool')return 'Built as a fast utility tool to generate and download results in seconds.';
  if(cat==='docs')return 'Built as a curated collection worth preserving and sharing in one place.';
  if(cat==='gift')return 'Built personally as a dedicated gift page ('+badge+').';
  if(cat==='private')return 'Built exclusively for my most trusted friends and family.';
  return 'Built to share my work cleanly in one place.';
}

function projectStepsFor(cat,platform){
  let p=platform||'Web';
  if(cat==='research')return ['Collect sources','Organize perspectives','Verify & structure','Publish on '+p,'Share knowledge pool'];
  if(cat==='game')return ['Design rules & theme','Build interactive stages in '+p,'Playtest flow','Publish link','Share & play'];
  if(cat==='gift')return ['Pick person & idea','Design personal page','Build on '+p,'Send surprise link'];
  if(cat==='docs')return ['Gather entries','Curate & format on '+p,'Organize archive','Share link'];
  return ['Define concept','Build on '+p,'Test & refine','Publish live','Add to Wavelord HQ'];
}

function syncPortfolioCodex(visibleCards){
  if(!portfolioCodex)return;
  let mapped=visibleCards.map(function(c,i){
    let title=(c.querySelector('h3')||{}).textContent||'Project';
    let desc=(c.querySelector('p')||{}).textContent||'';
    let badge=((c.querySelector('.badge')||{}).textContent||'').trim();
    let platform=((c.querySelector('.cardFoot small')||{}).textContent||'').trim();
    let cta=((c.querySelector('.cardFoot span')||{}).textContent||'Open Project →').trim();
    let pills=[...c.querySelectorAll('.pill')].map(function(p){return p.textContent.trim();}).filter(Boolean);
    if(platform && pills.indexOf(platform)===-1)pills.push(platform);
    let cat=c.dataset.cat||'work';
    let nextCard=visibleCards[i+1];
    let nextTitle=nextCard?((nextCard.querySelector('h3')||{}).textContent||'').trim():'';
    let links=[];
    if(nextTitle)links.push('→ motivates '+nextTitle);
    links.push('→ hosted on '+(platform||'Web'));
    let shortLine=desc.split('.')[0];
    if(shortLine && desc.indexOf('.')>-1)shortLine+='.';
    return {
      id:'WK-'+String(i+1).padStart(2,'0'),
      category:badge||cat.toUpperCase(),
      title:title.trim(),
      short:shortLine||desc,
      why:projectWhyForCat(cat,badge),
      story:desc.trim(),
      factors:pills,
      links:links,
      steps:projectStepsFor(cat,platform),
      href:c.getAttribute('href'),
      hrefLabel:cta,
      score:c.classList.contains('featured')?0.98:0.86
    };
  });
  portfolioCodex.setItems(mapped);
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

  let cards=[...document.querySelectorAll('#grid .card')];
  let visibleCards=[];
  cards.forEach(function(c){
    let matchCat=activeCat==='all'||c.dataset.cat===activeCat;
    let matchQuery=!q||c.textContent.toLowerCase().indexOf(q)>-1;
    let vis=matchCat&&matchQuery;
    c.style.display=vis?'block':'none';
    if(vis)visibleCards.push(c);
  });

  let countEl=document.getElementById('projCount');
  if(countEl)countEl.textContent='Showing '+visibleCards.length+' of '+cards.length+' projects';
  let emptyEl=document.getElementById('projEmpty');
  if(emptyEl)emptyEl.style.display=visibleCards.length===0?'block':'none';

  syncPortfolioCodex(visibleCards);
}

function clearProjSearch(){
  let searchEl=document.getElementById('projSearch');
  if(searchEl){searchEl.value='';searchEl.focus();}
  filterCards();
}

window.addEventListener('resize',build);
build();
if(window.WavelordCodex){
  portfolioCodex=window.WavelordCodex.create({
    key:'portfolio',
    rootId:'codexRoot',
    title:'CODEX • MY WORK (22 PROJECTS)',
    emptyMessage:'No projects match that filter or search. Tap All or clear search to view all 22 projects.'
  });
}
filterCards('all');
if(portfolioCodex)portfolioCodex.setViewMode(portfolioCodex.getViewMode());
setTimeout(playFall,500);
setInterval(function(){if(!isPlaying&&!document.hidden)playFall();},6000);