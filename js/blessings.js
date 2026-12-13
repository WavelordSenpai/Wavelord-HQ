/* BLESSINGS BEHAVIOR - edit here */
let entries=[];
try{entries=JSON.parse(localStorage.getItem('daily_blessings_cyber')||'[]');}catch(e){entries=[];}
let newestFirst=true;
function getNextNum(){let m=205;entries.forEach(function(e){if(e.num>m)m=e.num;});return entries.length?m+1:206;}
function saveBlessings(){localStorage.setItem('daily_blessings_cyber',JSON.stringify(entries));renderBlessings();}
function addEntry(){
  if(!isAdmin())return alert('Admin only');
  let text=document.getElementById('newText').value.trim();
  if(!text)return alert('Write a little first');
  let num=getNextNum();
  let date=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  entries.push({num:num,date:date,text:text,type:'Daily Blessings'});
  document.getElementById('newText').value='';saveBlessings();
}
function parseFile(txt){
  let parts=txt.split(/(?=Daily Blessings\s*#\s*\d+|Morning Afformations\s*#\s*\d+)/);let out=[];
  parts.forEach(function(p){p=p.trim();if(!p)return;let m=p.match(/^(Daily Blessings|Morning Afformations)\s*#\s*(\d+)\s*\n?([^\n]*)\n?([\s\S]*)$/);if(!m)return;let type=m[1],num=parseInt(m[2]),date=m[3].trim(),text=m[4].trim();if(date.startsWith('1)')||date.startsWith('Why')){text=(date+'\n'+text).trim();date='';}out.push({num:num,date:date,text:text,type:type});});
  return out;
}
document.addEventListener('DOMContentLoaded',function(){
  let input=document.getElementById('fileInput');
  if(input)input.addEventListener('change',async function(ev){
    if(!isAdmin())return alert('Admin only');
    let file=ev.target.files[0];if(!file)return;let txt='';
    if(file.name.toLowerCase().endsWith('.pdf')){
      let buf=await file.arrayBuffer();
      let pdf=await pdfjsLib.getDocument({data:buf}).promise;
      for(let i=1;i<=pdf.numPages;i++){let page=await pdf.getPage(i);let c=await page.getTextContent();txt+=c.items.map(function(it){return it.str;}).join(' ')+'\n';}
    }else{txt=await file.text();}
    let imported=parseFile(txt);
    if(!imported.length)return alert('Could not find Daily Blessings # in this file.');
    let seen=new Set(entries.map(function(e){return e.type+'#'+e.num;}));
    let fresh=imported.filter(function(e){return !seen.has(e.type+'#'+e.num);});
    entries=entries.concat(fresh);entries.sort(function(a,b){return a.num-b.num;});saveBlessings();
    alert('Imported '+fresh.length+' new entries. Total: '+entries.length);
  });
  renderBlessings();
});
function renderBlessings(){
  let search=document.getElementById('search');if(!search)return;
  let q=search.value.toLowerCase();let list=document.getElementById('list');
  let f=entries.filter(function(e){return (e.type+' '+e.num+' '+e.date+' '+e.text).toLowerCase().includes(q);});
  if(newestFirst)f=[...f].reverse();
  document.getElementById('count').textContent=entries.length;
  let n=getNextNum();document.getElementById('next').textContent=' #'+n;
  document.getElementById('newNum').textContent='DAILY BLESSINGS #'+n+' // NEW ENTRY';
  document.getElementById('sortLabel').textContent=newestFirst?'Newest First':'Oldest First';
  list.innerHTML='';
  if(!f.length){list.innerHTML='<p style="text-align:center;color:#CFCFFF;margin-top:18px">No entries yet. Admin: load your PDF to see your 205 blessings.</p>';return;}
  f.forEach(function(e){
    let d=document.createElement('div');d.className='bcard';
    d.innerHTML='<div><span class="num"></span>'+(e.type!=='Daily Blessings'?'<span class="tag">AFFORMATION</span>':'')+'</div><div class="date"></div><div class="bbody"></div>';
    d.querySelector('.num').textContent=e.type.toUpperCase()+' #'+e.num;
    d.querySelector('.date').textContent=e.date;
    d.querySelector('.bbody').textContent=e.text;
    list.appendChild(d);
  });
}
function sortToggle(){newestFirst=!newestFirst;renderBlessings();}
function randomEntry(){
  if(!entries.length)return alert('Load your PDF first');
  let e=entries[Math.floor(Math.random()*entries.length)];
  document.getElementById('randomCard').style.display='block';
  document.getElementById('randTitle').textContent=e.type+' #'+e.num+' - '+e.date;
  document.getElementById('randBody').textContent=e.text;
  document.getElementById('randomCard').scrollIntoView({behavior:'smooth'});
}
function exportTxt(){
  if(!isAdmin())return alert('Admin only');
  let out=entries.map(function(e){return e.type+' #'+e.num+'\n'+e.date+'\n'+e.text;}).join('\n\n');
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'text/plain'}));a.download='entries.txt';a.click();
}