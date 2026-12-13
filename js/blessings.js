/* BLESSINGS BEHAVIOR - PDF line extraction, auto-load archive, search, random memory */
let entries=[];
try{entries=JSON.parse(localStorage.getItem('daily_blessings_cyber')||'[]');}catch(e){entries=[];}
let newestFirst=true;
let isLoadingArchive=false;

function notify(msg){
  if(typeof window.showToast==='function')window.showToast(msg);
  else alert(msg);
}

function getNextNum(){
  let m=205;
  entries.forEach(function(e){if(e.num>m)m=e.num;});
  return entries.length?m+1:206;
}

function saveBlessings(){
  try{localStorage.setItem('daily_blessings_cyber',JSON.stringify(entries));}catch(e){}
  renderBlessings();
}

function addEntry(){
  if(!isAdmin())return notify('Admin only');
  let text=document.getElementById('newText').value.trim();
  if(!text)return notify('Write a little first');
  let num=getNextNum();
  let date=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  entries.push({num:num,date:date,text:text,type:'Daily Blessings'});
  document.getElementById('newText').value='';
  saveBlessings();
  notify('Saved Daily Blessings #'+num);
}

function parseFile(txt){
  let norm=String(txt||'').replace(/\r\n?/g,'\n');
  let parts=norm.split(/(?=(?:Daily Blessings|Morning Afformations)\s*#\s*\d+)/i);
  let out=[];
  parts.forEach(function(p){
    p=p.trim();if(!p)return;
    let m=p.match(/^(Daily Blessings|Morning Afformations)\s*#\s*(\d+)\s*([^\n]*)\n?([\s\S]*)$/i);
    if(!m)return;
    let type=m[1].toLowerCase().startsWith('morning')?'Morning Afformations':'Daily Blessings';
    let num=parseInt(m[2],10);
    let inlineRest=(m[3]||'').trim();
    let rest=(m[4]||'').trim();
    let lines=(inlineRest?[inlineRest]:[]).concat(rest?rest.split('\n'):[]);
    let date='';
    if(lines.length){
      let first=lines[0].trim();
      let looksLikeBody=/^(1\)|1\.|Why\b|I am\b|Today\b|-|\*)/i.test(first);
      if(!looksLikeBody&&first.length<=65){
        date=first;
        lines.shift();
      }
    }
    let text=lines.join('\n').trim();
    out.push({num:num,date:date,text:text,type:type});
  });
  return out;
}

async function extractPdfText(buf){
  if(typeof pdfjsLib==='undefined')throw new Error('PDF.js not loaded');
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  let pdf=await pdfjsLib.getDocument({data:buf}).promise;
  let txt='';
  for(let i=1;i<=pdf.numPages;i++){
    let page=await pdf.getPage(i);
    let c=await page.getTextContent();
    let lastY=null;
    let line='';
    for(let j=0;j<c.items.length;j++){
      let it=c.items[j];
      let y=it.transform?it.transform[5]:null;
      if(lastY!==null&&y!==null&&Math.abs(y-lastY)>2){
        txt+=line.trim()+'\n';
        line='';
      }
      if(it.str){
        line+=(line&&!line.endsWith(' ')&&!it.str.startsWith(' ')?' ':'')+it.str;
      }
      if(it.hasEOL){
        txt+=line.trim()+'\n';
        line='';
        lastY=null;
      }else if(y!==null){
        lastY=y;
      }
    }
    if(line.trim())txt+=line.trim()+'\n';
    txt+='\n';
  }
  return txt;
}

async function importTextEntries(txt){
  let imported=parseFile(txt);
  if(!imported.length)return 0;
  let seen=new Set(entries.map(function(e){return e.type+'#'+e.num;}));
  let fresh=imported.filter(function(e){return !seen.has(e.type+'#'+e.num);});
  entries=entries.concat(fresh);
  entries.sort(function(a,b){return a.num-b.num;});
  saveBlessings();
  return fresh.length;
}

async function autoLoadBundledPdf(){
  if(entries.length>0||isLoadingArchive)return;
  isLoadingArchive=true;
  renderBlessings();
  try{
    let resp=await fetch('./Daily_Blessings.pdf');
    if(!resp.ok)throw new Error('Fetch failed');
    let buf=await resp.arrayBuffer();
    let txt=await extractPdfText(buf);
    await importTextEntries(txt);
  }catch(e){
    // Leave manual Admin upload fallback intact if bundled PDF fails
  }finally{
    isLoadingArchive=false;
    renderBlessings();
  }
}

document.addEventListener('DOMContentLoaded',function(){
  let input=document.getElementById('fileInput');
  if(input)input.addEventListener('change',async function(ev){
    if(!isAdmin())return notify('Admin only');
    let file=ev.target.files[0];if(!file)return;
    try{
      let txt='';
      if(file.name.toLowerCase().endsWith('.pdf')){
        let buf=await file.arrayBuffer();
        txt=await extractPdfText(buf);
      }else{
        txt=await file.text();
      }
      let added=await importTextEntries(txt);
      if(!added&&!entries.length)return notify('Could not find Daily Blessings # in this file.');
      notify('Imported '+added+' new entries. Total: '+entries.length);
    }catch(err){
      notify('Could not read file');
    }finally{
      ev.target.value='';
    }
  });
  renderBlessings();
  autoLoadBundledPdf();
});

function renderBlessings(){
  let search=document.getElementById('search');if(!search)return;
  let q=search.value.trim().toLowerCase();
  let clearBtn=document.getElementById('clearSearch');
  if(clearBtn)clearBtn.classList.toggle('show',q.length>0);
  let list=document.getElementById('list');
  let f=entries.filter(function(e){return (e.type+' '+e.num+' '+e.date+' '+e.text).toLowerCase().includes(q);});
  if(newestFirst)f=[...f].reverse();
  document.getElementById('count').textContent=entries.length;
  let n=getNextNum();document.getElementById('next').textContent=' #'+n;
  document.getElementById('newNum').textContent='DAILY BLESSINGS #'+n+' // NEW ENTRY';
  document.getElementById('sortLabel').textContent=newestFirst?'Newest First':'Oldest First';
  list.innerHTML='';
  if(isLoadingArchive&&!entries.length){
    list.innerHTML='<div class="blessStatus">&gt; DECRYPTING ARCHIVE PDF... LOADING 205 MEMORIES</div>';
    return;
  }
  if(!f.length){
    list.innerHTML='<p style="text-align:center;color:#CFCFFF;margin-top:18px">'+(entries.length?'No blessings match your search.':'No entries yet. Admin: load your PDF to see your 205 blessings.')+'</p>';
    return;
  }
  let frag=document.createDocumentFragment();
  f.forEach(function(e){
    let d=document.createElement('div');d.className='bcard';
    d.innerHTML='<div><span class="num"></span>'+(e.type!=='Daily Blessings'?'<span class="tag">AFFORMATION</span>':'')+'</div><div class="date"></div><div class="bbody"></div>';
    d.querySelector('.num').textContent=e.type.toUpperCase()+' #'+e.num;
    d.querySelector('.date').textContent=e.date;
    d.querySelector('.bbody').textContent=e.text;
    frag.appendChild(d);
  });
  list.appendChild(frag);
}

function clearBlessingsSearch(){
  let s=document.getElementById('search');
  if(s){s.value='';s.focus();}
  renderBlessings();
}

function sortToggle(){newestFirst=!newestFirst;renderBlessings();}

function randomEntry(){
  if(!entries.length)return notify('Archive is still loading or empty');
  let e=entries[Math.floor(Math.random()*entries.length)];
  document.getElementById('randomCard').style.display='block';
  document.getElementById('randTitle').textContent=e.type+' #'+e.num+(e.date?' - '+e.date:'');
  document.getElementById('randBody').textContent=e.text;
  document.getElementById('randomCard').scrollIntoView({behavior:'smooth'});
}

function exportTxt(){
  if(!isAdmin())return notify('Admin only');
  let out=entries.map(function(e){return e.type+' #'+e.num+'\n'+e.date+'\n'+e.text;}).join('\n\n');
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'text/plain'}));a.download='entries.txt';a.click();
}