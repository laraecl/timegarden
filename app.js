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
  const span = 1000*60*60*24*90;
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

function renderSeeds(){
  const grid = qs('seedsGrid');
  grid.innerHTML='';
  const seeds = loadSeeds();
  seeds.forEach(s=>{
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
    top.appendChild(badge);
    top.appendChild(txt);
    const meta = document.createElement('div');
    meta.className='seed-meta';
    const start = new Date(s.publishDate || s.createdAt);
    if(Date.now() < start.getTime()){
      const days = daysUntil(start.toISOString());
      meta.textContent = `Sprouting in ${days} days`;
      card.classList.add('seed-upcoming');
    } else {
      meta.textContent = `Blooming: ${lvl}%`;
    }
    card.appendChild(top);
    card.appendChild(meta);
    grid.appendChild(card);
  });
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
  qs('saveProfile').onclick = ()=>{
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
  };
  qs('addSeed').onclick = ()=>{ 
    const d = new Date();
    const yyyyMmDd = new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0,10);
    if(qs('seedPublishDate')) qs('seedPublishDate').value = yyyyMmDd;
    showModal(true);
  };
  qs('cancelSeed').onclick = ()=>{ showModal(false) };
  qs('saveSeed').onclick = ()=>{
    const text = qs('seedText').value.trim();
    if(!text) return;
    const pd = qs('seedPublishDate').value;
    const seeds = loadSeeds();
    const seed = { id: String(Date.now()), childId: 'profile', content: text, createdAt: new Date().toISOString() };
    if(pd) seed.publishDate = new Date(pd).toISOString();
    seeds.unshift(seed);
    saveSeeds(seeds);
    qs('seedText').value='';
    if(qs('seedPublishDate')) qs('seedPublishDate').value='';
    showModal(false);
    renderSeeds();
  };
  qs('seedModal').addEventListener('click',(e)=>{
    if(e.target.id==='seedModal') showModal(false);
  });
  document.addEventListener('keydown',(e)=>{ if(e.key==='Escape') showModal(false) });
  qs('openSettings').onclick=()=>{ alert('Settings coming soon') };
  qs('shareBtn').onclick=()=>{ alert('Share coming soon') };
  qs('timelineBtn').onclick=()=>{ alert('Timeline coming soon') };
  setInterval(()=>{
    const p2 = loadProfile();
    if(p2) renderMilestone(p2);
    renderSeeds();
  }, 60*60*1000);
}

window.addEventListener('load',()=>{
  init();
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('/sw.js').catch(()=>{}); }
});

