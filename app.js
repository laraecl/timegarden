const storageKeyProfile = 'tg_profile';
const storageKeySeeds = 'tg_seeds';
const monthsApprox = d => Math.floor(d/30.4375);
const weeksApprox = d => Math.floor(d/7);
const hoursApprox = ms => Math.floor(ms/36e5);
const milestonesDef = [
  { key:'pre-k', label:'Pre-K', years:4 },
  { key:'elementary', label:'Elementary School', years:6 },
  { key:'middle-school', label:'Middle School', years:11 },
  { key:'high-school', label:'High School', years:14 },
  { key:'college', label:'College', years:18 }
];
const qs = id => document.getElementById(id);
const on = (id, type, handler) => { const el = qs(id); if(el){ el.addEventListener(type, handler); return true } return false };
let editingSeedId = null;

function loadProfile(){
  try{ return JSON.parse(localStorage.getItem(storageKeyProfile)||'null'); }catch{ return null }
}
function saveProfile(p){ localStorage.setItem(storageKeyProfile, JSON.stringify(p)); }
function loadSeeds(){
  try{ return JSON.parse(localStorage.getItem(storageKeySeeds)||'[]'); }catch{ return [] }
}
function saveSeeds(arr){ localStorage.setItem(storageKeySeeds, JSON.stringify(arr)); }

function nextMilestone(birthDate){
  const now = new Date();
  const dtBirth = new Date(birthDate);
  const list = milestonesDef.map(m => {
    const target = new Date(dtBirth);
    target.setFullYear(target.getFullYear()+m.years);
    return { ...m, target };
  }).filter(m => m.target>now);
  list.sort((a,b)=>a.target-b.target);
  return list[0]||null;
}

function diffBreakdown(target){
  const now = new Date();
  const ms = target - now;
  const hours = hoursApprox(ms);
  const days = Math.floor(hours/24);
  const weeks = weeksApprox(days);
  const months = monthsApprox(days);
  return { months,weeks,days,hours };
}

function renderMilestone(profile){
  const m = nextMilestone(profile.birthDate);
  if(!m){ qs('milestoneTitle').textContent = 'All milestones passed'; return }
  const d = diffBreakdown(m.target);
  qs('milestoneTitle').textContent = `${profile.name} → ${m.label}`;
  qs('mMonths').textContent = d.months;
  qs('mWeeks').textContent = d.weeks;
  qs('mDays').textContent = d.days;
  qs('mHours').textContent = d.hours;
}

function growthLevel(seed){
  const start = new Date(seed.publishDate || seed.createdAt).getTime();
  const now = Date.now();
  const span = (seed.bloomDays ? Number(seed.bloomDays) : 90) * 24 * 60 * 60 * 1000;
  const lvl = now < start ? 0 : Math.min(1,(now-start)/span);
  return Math.round(lvl*100);
}

function seedColor(level){
  const hue = 140 - Math.round(level*0.9);
  return `hsl(${hue},70%,70%)`;
}

function daysUntil(dateStr){
  const now = new Date();
  const target = new Date(dateStr);
  return Math.max(0, Math.ceil((target - now)/ (1000*60*60*24)));
}

function randomEmoji(){
  const arr = ['🌸','🌺','🌼','🌻','🌷','💐','🪷'];
  return arr[Math.floor(Math.random()*arr.length)];
}
function initPetals(){
  const layer = document.getElementById('petalLayer');
  if(!layer) return;
  const chars = ['❀','✿','❁','❦'];
  const count = 16;
  for(let i=0;i<count;i++){
    const el = document.createElement('div');
    el.className='petal';
    el.textContent = chars[i%chars.length];
    const left = Math.random()*100;
    const duration = 8 + Math.random()*8;
    const delay = Math.random()*6;
    const size = 14 + Math.random()*10;
    const opacity = 0.35 + Math.random()*0.3;
    el.style.left = left+'%';
    el.style.animationDuration = duration+'s';
    el.style.animationDelay = delay+'s';
    el.style.fontSize = size+'px';
    el.style.opacity = String(opacity);
    layer.appendChild(el);
  }
}

function renderSeeds(){
  const grid = qs('seedsGrid');
  grid.innerHTML='';
  const seeds = loadSeeds();
  let changed=false;
  seeds.forEach((s,i)=>{
    const card = document.createElement('div');
    card.className='seed-card';
    const top = document.createElement('div');
    top.className='seed-top';
    const badge = document.createElement('div');
    badge.className='seed-badge';
    const lvl = growthLevel(s);
    badge.style.background = seedColor(lvl);
    const txt = document.createElement('div');
    txt.className='seed-text';
    txt.textContent = s.content;
    const edit = document.createElement('button');
    edit.className='seed-edit';
    edit.textContent='Edit';
    edit.onclick = ()=>{
      editingSeedId = s.id;
      const startISO = (s.publishDate || s.createdAt);
      const yyyyMmDd = new Date(startISO).toISOString().slice(0,10);
      if(qs('seedPublishDate')) qs('seedPublishDate').value = yyyyMmDd;
      if(qs('seedBloomDays')) qs('seedBloomDays').value = String(s.bloomDays||90);
      if(qs('seedText')) qs('seedText').value = s.content;
      showModal(true);
    };
    top.appendChild(badge);
    top.appendChild(txt);
    top.appendChild(edit);
    const meta = document.createElement('div');
    meta.className='seed-meta';
    const start = new Date(s.publishDate || s.createdAt);
    const spanMs = (s.bloomDays ? Number(s.bloomDays) : 90) * 24 * 60 * 60 * 1000;
    const endMs = start.getTime() + spanMs;
    if(Date.now() < start.getTime()){
      const days = daysUntil(start.toISOString());
      meta.textContent = `Sprouting in ${days} days`;
      card.classList.add('seed-upcoming');
    } else if(Date.now() >= endMs){
      if(!s.flowerEmoji){ s.flowerEmoji = randomEmoji(); seeds[i]=s; changed=true; }
      badge.textContent = s.flowerEmoji;
      meta.textContent = `Fully Bloomed`;
      card.classList.add('seed-complete');
    } else {
      meta.textContent = `Blooming: ${lvl}%`;
    }
    card.appendChild(top);
    card.appendChild(meta);
    grid.appendChild(card);
  });
  if(changed) saveSeeds(seeds);
}

function showModal(show){ qs('seedModal').hidden = !show }

function init(){
  const p = loadProfile();
  if(p){
    qs('profileCard').hidden = true;
    qs('milestoneCard').hidden = false;
    qs('seedsCard').hidden = false;
    renderMilestone(p);
    renderSeeds();
  }
  on('saveProfile','click',()=>{
    const name = qs('childName').value.trim();
    const birthDate = qs('birthDate').value;
    if(!name||!birthDate) return;
    const profile = { id: 'profile', name, birthDate, createdAt: new Date().toISOString() };
    saveProfile(profile);
    qs('profileCard').hidden = true;
    qs('milestoneCard').hidden = false;
    qs('seedsCard').hidden = false;
    renderMilestone(profile);
    renderSeeds();
  });
  on('addSeed','click',()=>{ 
    const d = new Date();
    const yyyyMmDd = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0,10);
    if(qs('seedPublishDate')) qs('seedPublishDate').value = yyyyMmDd;
    if(qs('seedBloomDays')) qs('seedBloomDays').value = '90';
    showModal(true);
  });
  on('cancelSeed','click',()=>{ showModal(false) });
  on('saveSeed','click',()=>{
    const text = qs('seedText').value.trim();
    const pd = qs('seedPublishDate').value;
    const bdRaw = qs('seedBloomDays') ? qs('seedBloomDays').value : '';
    const bd = bdRaw ? parseInt(bdRaw,10) : 0;
    const seeds = loadSeeds();
    if(editingSeedId){
      const idx = seeds.findIndex(x=>x.id===editingSeedId);
      if(idx>=0){
        const s = seeds[idx];
        if(pd) s.publishDate = new Date(pd).toISOString();
        if(bd && bd>0) s.bloomDays = bd;
        // 不改变内容，保持最小改动
        seeds[idx] = s;
        saveSeeds(seeds);
      }
      editingSeedId = null;
    } else {
      if(!text) return;
      const seed = { id: String(Date.now()), childId: 'profile', content: text, createdAt: new Date().toISOString() };
      if(pd) seed.publishDate = new Date(pd).toISOString();
      if(bd && bd>0) seed.bloomDays = bd;
      seeds.unshift(seed);
      saveSeeds(seeds);
    }
    qs('seedText').value='';
    if(qs('seedPublishDate')) qs('seedPublishDate').value='';
    if(qs('seedBloomDays')) qs('seedBloomDays').value='';
    showModal(false);
    renderSeeds();
  });
  on('editChildBtn','click',()=>{
    const prof = loadProfile();
    if(prof){
      qs('childName').value = prof.name || '';
      qs('birthDate').value = prof.birthDate || '';
    }
    qs('profileCard').hidden = false;
  });
  on('seedModal','click',(e)=>{
    if(e.target.id==='seedModal') showModal(false);
  });
  document.addEventListener('keydown',(e)=>{ if(e.key==='Escape') showModal(false) });
  on('openSettings','click',()=>{ alert('Settings coming soon') });
  on('shareBtn','click',()=>{ alert('Share coming soon') });
  on('timelineBtn','click',()=>{ alert('Timeline coming soon') });
  setInterval(()=>{
    const p2 = loadProfile();
    if(p2) renderMilestone(p2);
    renderSeeds();
  }, 60*60*1000);
}

window.addEventListener('load',()=>{
  init();
  initPetals();
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('/sw.js').catch(()=>{}); }
});

