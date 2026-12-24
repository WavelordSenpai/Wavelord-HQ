/* MILESTONES / ACCOMPLISHMENTS / PRODIES BEHAVIOR
   Zero fabricated entries — loads/saves only the user's real entries in localStorage */
const MILESTONES_KEY = 'wavelord_milestones_v1';
let milestones = [];
try{
  const parsed = JSON.parse(localStorage.getItem(MILESTONES_KEY) || '[]');
  milestones = Array.isArray(parsed) ? parsed : [];
}catch(e){
  milestones = [];
}
let activeMilestoneCat = 'all';
let milestonesCodex = null;

function mNotify(msg){
  if(typeof window.showToast === 'function') window.showToast(msg);
  else alert(msg);
}

function saveMilestones(){
  try{ localStorage.setItem(MILESTONES_KEY, JSON.stringify(milestones)); }catch(e){}
  renderMilestones();
}

function splitList(str){
  return String(str || '')
    .split(/[\n,;•]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

function addMilestone(){
  if(!isAdmin()) return mNotify('Admin only');
  const title = document.getElementById('mTitle').value.trim();
  if(!title) return mNotify('Enter a milestone name first');
  const type = document.getElementById('mType').value || 'Milestone';
  const date = document.getElementById('mDate').value.trim();
  const short = document.getElementById('mShort').value.trim();
  const why = document.getElementById('mWhy').value.trim();
  const story = document.getElementById('mStory').value.trim();
  const factors = splitList(document.getElementById('mFactors').value);
  const links = document.getElementById('mLinks').value.trim();
  const steps = splitList(document.getElementById('mSteps').value);

  milestones.push({
    id: 'MS-' + String(milestones.length + 1).padStart(2, '0'),
    title,
    type,
    date,
    short: short || story.slice(0, 90),
    why,
    story,
    factors,
    links: links ? [links] : [],
    steps,
    createdAt: Date.now()
  });

  ['mTitle','mDate','mShort','mWhy','mStory','mFactors','mLinks','mSteps'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value = '';
  });

  saveMilestones();
  mNotify('Saved ' + type + ': ' + title);
}

function deleteMilestone(idx){
  if(!isAdmin()) return mNotify('Admin only');
  const target = milestones[idx];
  if(!target) return;
  milestones.splice(idx, 1);
  saveMilestones();
  mNotify('Removed: ' + target.title);
}

function setMilestoneCat(cat, btn){
  activeMilestoneCat = cat;
  document.querySelectorAll('.mFilter').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  renderMilestones();
}

function clearMilestoneSearch(){
  const s = document.getElementById('mSearch');
  if(s){ s.value = ''; s.focus(); }
  renderMilestones();
}

function getFilteredMilestones(){
  const search = document.getElementById('mSearch');
  const clearBtn = document.getElementById('mClear');
  const q = search ? search.value.trim().toLowerCase() : '';
  if(clearBtn) clearBtn.classList.toggle('show', q.length > 0);

  return milestones
    .map((m, idx) => ({ m, idx }))
    .filter(({ m }) => {
      const catOk = activeMilestoneCat === 'all' || m.type === activeMilestoneCat;
      if(!catOk) return false;
      if(!q) return true;
      const hay = [m.title, m.type, m.date, m.short, m.why, m.story, (m.factors || []).join(' '), (m.steps || []).join(' ')].join(' ').toLowerCase();
      return hay.includes(q);
    });
}

function mapMilestoneToCodex(filtered){
  return filtered.map(({ m, idx }, i) => {
    const next = filtered[i + 1] ? filtered[i + 1].m : null;
    const links = Array.isArray(m.links) && m.links.length ? m.links.map(l => l.startsWith('→') ? l : '→ ' + l) : [];
    if(next) links.push('→ motivates ' + next.title);
    return {
      id: m.id || ('MS-' + String(idx + 1).padStart(2, '0')),
      category: (m.type || 'Milestone') + (m.date ? ' • ' + m.date : ''),
      title: m.title,
      short: m.short || m.story || 'Tap or pinch vertically to expand',
      why: m.why || 'Recorded as a personal ' + String(m.type || 'milestone').toLowerCase() + '.',
      story: m.story || m.short || m.title,
      factors: Array.isArray(m.factors) && m.factors.length ? m.factors : [m.type || 'Milestone'],
      links: links.length ? links : ['→ anchor for the next milestone'],
      steps: Array.isArray(m.steps) && m.steps.length ? m.steps : [],
      score: 0.9,
      onDelete: isAdmin() ? () => deleteMilestone(idx) : null
    };
  });
}

function renderMilestones(){
  const countEl = document.getElementById('mCount');
  const topEl = document.getElementById('mTopCount');
  const msEl = document.getElementById('mCatMilestone');
  const prEl = document.getElementById('mCatProdie');
  if(countEl) countEl.textContent = milestones.length;
  if(topEl) topEl.textContent = milestones.length + (milestones.length === 1 ? ' Entry' : ' Entries');
  if(msEl) msEl.textContent = milestones.filter(m => m.type === 'Milestone').length;
  if(prEl) prEl.textContent = milestones.filter(m => m.type === 'Prodie').length;

  const filtered = getFilteredMilestones();
  const list = document.getElementById('mList');
  if(list){
    list.innerHTML = '';
    if(!filtered.length){
      list.innerHTML = `<div class="mEmpty">${
        milestones.length
          ? 'No milestones match that search or filter.'
          : 'No milestones added yet. Log in as Admin to add your real accomplishments, milestones, or prodies — or import a .json / .txt file.'
      }</div>`;
    } else {
      const frag = document.createDocumentFragment();
      filtered.forEach(({ m, idx }, i) => {
        const next = filtered[i + 1] ? filtered[i + 1].m : null;
        const card = document.createElement('div');
        card.className = 'mcard' + (i === 0 ? ' glow' : '');

        const top = document.createElement('div');
        top.className = 'mTop';
        const badge = document.createElement('span');
        badge.className = m.type === 'Prodie' ? 'badge pink' : 'badge';
        badge.textContent = m.type || 'Milestone';
        const date = document.createElement('span');
        date.className = 'mDate';
        date.textContent = m.date || m.id || '';
        top.appendChild(badge);
        top.appendChild(date);
        card.appendChild(top);

        const h3 = document.createElement('h3');
        h3.textContent = m.title;
        card.appendChild(h3);

        if(m.short){
          const sh = document.createElement('div');
          sh.className = 'mShort';
          sh.textContent = m.short;
          card.appendChild(sh);
        }

        if(m.why){
          const why = document.createElement('div');
          why.className = 'mSteps';
          const b = document.createElement('b');
          b.textContent = 'WHY: ';
          why.appendChild(b);
          why.appendChild(document.createTextNode(m.why));
          card.appendChild(why);
        }

        if(m.story){
          const st = document.createElement('div');
          st.className = 'mStory';
          st.textContent = m.story;
          card.appendChild(st);
        }

        if(Array.isArray(m.factors) && m.factors.length){
          const meta = document.createElement('div');
          meta.className = 'mMeta';
          m.factors.forEach(f => {
            const p = document.createElement('span');
            p.className = 'pill';
            p.textContent = f;
            meta.appendChild(p);
          });
          card.appendChild(meta);
        }

        if(Array.isArray(m.steps) && m.steps.length){
          const sp = document.createElement('div');
          sp.className = 'mSteps';
          const b = document.createElement('b');
          b.textContent = 'STEPS: ';
          sp.appendChild(b);
          sp.appendChild(document.createTextNode(m.steps.join(' • ')));
          card.appendChild(sp);
        }

        const foot = document.createElement('div');
        foot.className = 'mFoot';
        const linkText = document.createElement('span');
        linkText.textContent = next ? '→ motivates ' + next.title : (m.links && m.links[0] ? '→ ' + m.links[0] : 'Recorded win');
        foot.appendChild(linkText);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btnDanger';
        delBtn.setAttribute('data-admin-only', '');
        delBtn.textContent = 'Delete';
        delBtn.onclick = () => deleteMilestone(idx);
        foot.appendChild(delBtn);

        card.appendChild(foot);
        frag.appendChild(card);
      });
      list.appendChild(frag);
    }
  }

  if(milestonesCodex){
    milestonesCodex.setItems(mapMilestoneToCodex(filtered));
  }
}

function exportMilestones(){
  if(!isAdmin()) return mNotify('Admin only');
  const blob = new Blob([JSON.stringify(milestones, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'wavelord-milestones.json';
  a.click();
}

document.addEventListener('DOMContentLoaded', () => {
  milestonesCodex = window.WavelordCodex.create({
    key: 'milestones',
    rootId: 'codexRoot',
    title: 'CODEX • MILESTONES & PRODIES',
    emptyMessage: 'No milestones loaded yet. Switch to Static Cards as Admin to add or import your real milestones, accomplishments, and prodies.'
  });

  const input = document.getElementById('mFileInput');
  if(input){
    input.addEventListener('change', async ev => {
      if(!isAdmin()) return mNotify('Admin only');
      const file = ev.target.files[0];
      if(!file) return;
      try{
        const raw = await file.text();
        let imported = [];
        if(file.name.toLowerCase().endsWith('.json')){
          const data = JSON.parse(raw);
          imported = Array.isArray(data) ? data : (Array.isArray(data.milestones) ? data.milestones : []);
        } else {
          imported = raw.split(/\n{2,}/).map(block => {
            const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
            if(!lines.length) return null;
            return {
              title: lines[0],
              type: 'Milestone',
              date: '',
              short: lines[1] || lines[0],
              why: '',
              story: lines.slice(1).join('\n'),
              factors: [],
              links: [],
              steps: []
            };
          }).filter(Boolean);
        }
        const clean = imported.filter(it => it && it.title).map((it, i) => ({
          id: it.id || ('MS-' + String(milestones.length + i + 1).padStart(2, '0')),
          title: String(it.title).trim(),
          type: ['Milestone','Accomplishment','Prodie'].includes(it.type) ? it.type : 'Milestone',
          date: String(it.date || '').trim(),
          short: String(it.short || '').trim(),
          why: String(it.why || '').trim(),
          story: String(it.story || '').trim(),
          factors: Array.isArray(it.factors) ? it.factors.map(String) : splitList(it.factors),
          links: Array.isArray(it.links) ? it.links.map(String) : (it.links ? [String(it.links)] : []),
          steps: Array.isArray(it.steps) ? it.steps.map(String) : splitList(it.steps)
        }));
        if(!clean.length) return mNotify('No valid milestones found in file');
        milestones = milestones.concat(clean);
        saveMilestones();
        mNotify('Imported ' + clean.length + ' milestones');
      }catch(e){
        mNotify('Could not import file');
      }finally{
        ev.target.value = '';
      }
    });
  }

  renderMilestones();
  milestonesCodex.setViewMode(milestonesCodex.getViewMode());
});
