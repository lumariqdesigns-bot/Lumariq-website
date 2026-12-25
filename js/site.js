/* =============================================
   js/site.js — Lumariq Homepage
   Loads ALL content from Supabase:
     - site_settings  → hero, about, contact, footer, SEO
     - services       → services grid
     - testimonials   → testimonials grid
     - projects       → featured project cards
   Depends on: supabase.js loaded before this file.
============================================= */

'use strict';

/* =============================================
   UTILITY
============================================= */
function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function setTextIfSet(id, val) {
  if (!val) return;          // don't wipe if DB has nothing
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setHTMLIfSet(id, html) {
  if (!html) return;
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function setAttr(selector, attr, val) {
  if (!val) return;
  const el = document.querySelector(selector);
  if (el) el[attr] = val;
}

/* =============================================
   1. SITE SETTINGS
   Updates: hero image/title/subtitle, about image/text,
   contact email, footer, social links, SEO meta tags.
============================================= */
async function loadSiteSettings() {
  // .limit(1) instead of .single() — never throws on 0 rows,
  // works with any PK type (UUID or integer)
  const { data: rows, error } = await sb
    .from('site_settings')
    .select('*')
    .limit(1);

  if (error) {
    console.error('[site.js] loadSiteSettings error:', error);
    return;
  }
  // Table is empty — HTML defaults remain, nothing to apply
  if (!rows || rows.length === 0) return;

  const s = rows[0];

  /* ── Hero image ────────────────────────── */
  heroSettings = s;
  /* ── Hero title ────────────────────────── */
  if (s.hero_title) {
    const heroH1 = document.querySelector('.hero h1');
    if (heroH1) {
      const words = s.hero_title.trim().split(' ');
      const last  = words.pop();
      heroH1.innerHTML = s.hero_title.trim() === 'We design what you feel.' ? 'We design<br>what you <em>feel.</em>' : esc(words.join(' ')) + (words.length ? ' ' : '') + `<em>${esc(last)}</em>`;
    }
  }

  /* ── Hero subtitle ─────────────────────── */
  if (s.hero_subtitle) {
    const heroPara = document.querySelector('.hero-para');
    if (heroPara) heroPara.textContent = s.hero_subtitle;
  }

  /* ── About image ───────────────────────── */
  if (s.about_image_url) {
    const aboutInner = document.querySelector('.about-image-inner');
    if (aboutInner) {
      if (aboutInner.tagName === 'IMG') aboutInner.src=s.about_image_url; else aboutInner.style.backgroundImage = 'url(' + JSON.stringify(s.about_image_url) + ')';
      aboutInner.style.backgroundSize     = 'cover';
      aboutInner.style.backgroundPosition = 'center';
    }
  }

  /* ── About text ────────────────────────── */
  if (s.about_text) {
    const aboutPs = document.querySelectorAll('.about-right p');
    if (aboutPs.length) {
      const paras = s.about_text.split(/\n\n+/).filter(Boolean);
      aboutPs.forEach((p, i) => {
        if (paras[i] !== undefined) { p.textContent = paras[i]; p.hidden=false; } else p.hidden=true;
      });
    }
  }

  /* ── Contact email ─────────────────────── */
  if (s.contact_email) {
    document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
      a.href        = 'mailto:' + s.contact_email;
      const textNode=[...a.childNodes].find(n=>n.nodeType===3); if(textNode) textNode.textContent=s.contact_email+' '; else a.prepend(document.createTextNode(s.contact_email+' '));
    });
  }

  if (s.contact_email) document.getElementById('getInTouchBtn')?.setAttribute('data-email', s.contact_email);

  /* ── Footer tagline ────────────────────── */
  if (s.footer_tagline) {
    const footerP = document.querySelector('.footer-brand p');
    if (footerP) footerP.textContent = s.footer_tagline; else { const f=document.querySelector('.footer-brand'); if(f){const p=document.createElement('p');p.textContent=s.footer_tagline;f.append(p);} }
  }

  /* ── Social links ───────────────────────── */
  const socialMap = {
    social_instagram : 'instagram',
    social_linkedin  : 'LinkedIn',
    social_behance   : 'Behance',
  };
  Object.entries(socialMap).forEach(([key, label]) => {
    if (!s[key]) return;
    document.querySelectorAll('.footer-col a, .social-links a').forEach(a => {
      if (a.textContent.trim().toLowerCase() === label.toLowerCase()) {
        a.href = s[key];
      }
    });
  });

  /* ── SEO ───────────────────────────────── */
  if (s.seo_title)       document.title = s.seo_title;
  if (s.seo_description) setAttr('meta[name="description"]', 'content', s.seo_description);
}

/* =============================================
   2. SERVICES
   Replaces the entire .services-grid with DB data.
============================================= */
async function loadServices() {
  const { data, error } = await sb
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data || !data.length) return;

  const grid = document.querySelector('.services-list');
  if (!grid) return;

  grid.innerHTML = data.map((svc, i) => `
    <div class="service service-row">
      <span class="number service-row-num">${String(i + 1).padStart(2, '0')}</span>
      <h3 class="service-row-title">${esc(svc.title)}</h3>
      <p class="service-row-desc">${esc(svc.description || '')}</p>
    </div>`).join('');

  grid.querySelectorAll('.reveal').forEach(el => {
    if (window._revealObserver) window._revealObserver.observe(el);
  });
}

async function loadTestimonials() {
  const { data, error } = await sb
    .from('testimonials')
    .select('*')
    .order('id', { ascending: true });

  if (error || !data || !data.length) return;

  const grid = document.querySelector('.testimonials-grid');
  if (!grid) return;

  const delays = ['', 'reveal-delay-1', 'reveal-delay-2'];

  grid.innerHTML = data.map((t, i) => `
    <div class="testimonial-card reveal ${delays[i] || ''}">
      <blockquote>"${esc(t.quote)}"</blockquote>
      <div class="testimonial-author">
        <p class="author-name">${esc(t.client_name)}</p>
        <p class="author-role">${esc(t.client_role || '')}</p>
      </div>
    </div>`).join('');

  grid.querySelectorAll('.reveal').forEach(el => {
    if (window._revealObserver) window._revealObserver.observe(el);
  });
}

/* =============================================
   4. FEATURED PROJECTS
   Fills #projectsGrid with clickable cards.
============================================= */
let heroSettings = {};
let publicProjects = [];
const FILTERS = ['All','Commercial','Residential','Workplace','Cafés & restaurants','Retail','Bedrooms','Kitchens','Living spaces','Bathrooms'];
function projectCategory(project) {
  const c = String(project.category || '').toLowerCase();
  if (/bath|toilet|\bwc\b/.test(c)) return 'Bathroom';
  if (/bedroom/.test(c)) return 'Bedroom';
  if (/kitchen/.test(c)) return 'Kitchen';
  if (/living|dining/.test(c)) return 'Living & dining';
  if (/residence|residential/.test(c)) return 'Residential';
  if (/office|workplace/.test(c)) return 'Workplace';
  if (/hospitality|cafe|café|restaurant/.test(c)) return 'Café & restaurant';
  if (/retail/.test(c)) return 'Retail';
  if (/commercial|exhibition/.test(c)) return 'Commercial';
  return project.category || 'Design visualization';
}
function categoryMatches(p, filter) {
  if (filter === 'All') return true;
  const c = String(p.category || ''), label = projectCategory(p);
  if (filter === 'Commercial') return /commercial|hospitality|cafe|café|restaurant|office|workplace|retail|exhibition/i.test(c);
  if (filter === 'Residential') return /residential|residence|bedroom|bathroom|kitchen|living|dining|\bwc\b/i.test(c);
  if (filter === 'Living spaces') return /living|dining/i.test(c) && !/bedroom|bathroom/i.test(c);
  if (filter === 'Bedrooms') return /bedroom/i.test(c) && !/bathroom|kitchen|living/i.test(c);
  if (filter === 'Bathrooms') return /bathroom|toilet|\bwc\b/i.test(c) && !/bedroom|kitchen|living/i.test(c);
  if (filter === 'Kitchens') return /kitchen/i.test(c) && !/bedroom|bathroom|living/i.test(c);
  return ({'Cafés & restaurants':'Café & restaurant',Bedrooms:'Bedroom',Bathrooms:'Bathroom',Kitchens:'Kitchen'}[filter] || filter) === label;
}
async function loadFeaturedProjects() {
  const grid = document.getElementById('projectsGrid');
  const controls = document.getElementById('portfolioFilters');
  const moreAction = document.getElementById('projectsMoreAction');
  const moreButton = document.getElementById('projectsMoreButton');
  const moreLabel = document.getElementById('projectsMoreLabel');
  if (!grid || !controls) return;
  const {data,error} = await sb.from('projects').select('id,title,category,location,year,cover_image_url,slug,featured,status,sort_order').eq('status','published').order('sort_order',{ascending:true});
  if(error){grid.textContent='Projects are temporarily unavailable.';return;}
  publicProjects=(data||[]).filter(p=>p.status==='published'&&p.cover_image_url);
  publicProjects.sort((a,b)=>Number(b.featured===true)-Number(a.featured===true)||(a.sort_order??0)-(b.sort_order??0));
  let filter='All',expanded=false;
  const render=()=>{
    const items=publicProjects.filter(p=>categoryMatches(p,filter));
    grid.replaceChildren();
    (expanded?items:items.slice(0,4)).forEach(p=>renderProjectCard(grid,p));
    if(!items.length)grid.textContent='No projects in this category yet.';
    moreAction.hidden=items.length<=4;
    moreLabel.textContent=expanded?'Show fewer projects':'View all projects';
    moreButton.setAttribute('aria-expanded',String(expanded));
  };
  controls.replaceChildren();
  for(const f of FILTERS.filter(f=>f==='All'||publicProjects.some(p=>categoryMatches(p,f)))){
    const b=document.createElement('button');b.type='button';b.className='filter';b.textContent=f;b.setAttribute('aria-pressed',String(f===filter));
    b.addEventListener('click',()=>{filter=f;expanded=false;[...controls.children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();});
    controls.append(b);
  }
  moreButton.onclick=()=>{expanded=!expanded;render();if(!expanded)document.getElementById('projects').scrollIntoView({block:'start'});};
  render();
}
function renderProjectCard(grid,p){
  const card=document.createElement('a');card.className='card project-card';card.href='project.html?id='+encodeURIComponent(p.id);
  card.setAttribute('aria-label','Open '+projectCategory(p)+' gallery');card.style.cssText='text-decoration:none;color:inherit;display:block;';
  const cover=document.createElement('div');cover.className='cover project-image';
  const img=document.createElement('img');img.src=p.cover_image_url;img.alt=projectCategory(p)+' interior design visualization';img.loading='lazy';img.decoding='async';cover.append(img);
  const info=document.createElement('div');info.className='cardline project-info';
  const category=document.createElement('p');category.className='label project-category';category.textContent=projectCategory(p);
  const arrow=document.createElement('span');arrow.className='arrow';arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L19 5M8 5h11v11"/></svg>';arrow.setAttribute('aria-hidden','true');info.append(category,arrow);card.append(cover,info);
  card.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();openProjectGallery(p.id,p.title);});
  grid.append(card);if(window._revealObserver)window._revealObserver.observe(card);else card.classList.add('visible');addCursorHover(card);
}
async function initHero(){
  const host=document.getElementById('heroFrames'), controls=document.getElementById('heroSlideControls');
  if(!host||!controls)return;
  const urls=[];
  const append=u=>{if(u&&!urls.includes(u))urls.push(u);};
  append(heroSettings.hero_image_url);
  // Additional slides are linked through existing published projects; curated cover/hero
  // URLs can be updated via the familiar project and settings admin.
  for(const slug of ['portfolio-2026-14-miral-kitchen','portfolio-2026-21-umang-bedroom']) append(publicProjects.find(p=>p.slug===slug)?.cover_image_url);
  for(const p of publicProjects.slice(0,3))append(p.cover_image_url);
  const selected=urls.slice(0,3);
  if(!selected.length)return;
  host.replaceChildren();controls.replaceChildren();
  const frames=[],dots=[];
  let index=0,timer=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const [i,url] of selected.entries()){
    const img=document.createElement('img');img.src=url;img.alt='';img.className='hero-frame'+(i===0?' shown':'');if(i===0)img.fetchPriority='high';host.append(img);frames.push(img);
    const b=document.createElement('button');b.type='button';b.textContent=String(i+1).padStart(2,'0');b.setAttribute('aria-label','Show hero image '+(i+1));b.setAttribute('aria-pressed',String(i===0));controls.append(b);dots.push(b);
    b.onclick=()=>{show(i);start();};
  }
  const pause=document.createElement('button');pause.type='button';controls.append(pause);
  const show=n=>{index=(n+frames.length)%frames.length;frames.forEach((img,i)=>img.classList.toggle('shown',i===index));dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));};
  const stop=()=>{clearInterval(timer);timer=null;};
  const start=()=>{stop();if(!paused&&!document.hidden&&frames.length>1)timer=setInterval(()=>show(index+1),18000);};
  const update=()=>{pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');};
  pause.onclick=()=>{paused=!paused;update();start();};controls.hidden=frames.length<2;
  controls.addEventListener('focusin',stop);controls.addEventListener('focusout',start);
  document.addEventListener('visibilitychange',start);update();start();
}
/* =============================================
   CURSOR HOVER HELPER
============================================= */
function addCursorHover(el) {
  const cur = document.getElementById('cursor');
  const fol = document.getElementById('cursorFollower');
  el.addEventListener('mouseenter', () => { cur?.classList.add('hover'); fol?.classList.add('hover'); });
  el.addEventListener('mouseleave', () => { cur?.classList.remove('hover'); fol?.classList.remove('hover'); });
}

/* =============================================
   BOOT — run all loaders in parallel
============================================= */
/* =============================================
   PROJECT GALLERY POPUP
   Opened from a Work card — shows that project's
   photos in a grid, right here on the homepage.
============================================= */
let galleryPrevOverflow='',galleryPreviousFocus=null,galleryRequestSequence=0;
let galleryIndex=0,galleryMoving=false,gallerySlides=[];
const galleryModalEl=()=>document.getElementById('galleryModal');
function showGalleryImage(n){
  const len=gallerySlides.length;if(!len)return;galleryIndex=Math.max(0,Math.min(len-1,n));
  gallerySlides.forEach((slide,i)=>{slide.dataset.depth=i===galleryIndex?'0':'1';slide.setAttribute('aria-hidden',String(i!==galleryIndex));});
  document.getElementById('galleryCount').textContent=(galleryIndex+1)+' / '+len;
  document.getElementById('galleryPrev').disabled=galleryIndex===0;document.getElementById('galleryNext').disabled=galleryIndex===len-1;
}
// Native, finite scroll-snap gallery. The browser handles touch and trackpad momentum.
function createGalleryScroll(grid,getSlides,getIndex,setIndex) {
  let desired=null, wheelAt=0, wheelTotal=0, wheelDone=false, drag=null, scrollTimer=null, raf=0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clampIndex=n=>Math.max(0,Math.min(getSlides().length-1,n));
  const offset=i=>getSlides()[i].offsetLeft-getSlides()[0].offsetLeft;
  function nearest(){
    const list=getSlides();if(!list.length)return 0;
    let best=0,distance=Infinity;list.forEach((_,i)=>{const d=Math.abs(grid.scrollLeft-offset(i));if(d<distance){distance=d;best=i;}});
    return best;
  }
  function update(){if(getSlides().length){const i=nearest();if(i!==getIndex())setIndex(i);}}
  function select(i,instant=false){
    if(!getSlides().length)return;
    i=clampIndex(i);desired=i;
    if(typeof grid.scrollTo!=='function'){setIndex(i);desired=null;return;}
    if(instant||reduced()){grid.scrollTo({left:offset(i),behavior:'instant'});setIndex(i);desired=null;return;}
    grid.scrollTo({left:offset(i),behavior:'smooth'});
  }
  function go(dir){if(getSlides().length>1)select((desired??getIndex())+dir);}
  function reset(){desired=null;wheelAt=0;wheelTotal=0;wheelDone=false;drag=null;clearTimeout(scrollTimer);if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);raf=0;grid.classList?.remove?.('dragging');if(typeof grid.scrollTo==='function')grid.scrollTo({left:0,behavior:'instant'});}
  function sync(){select(0,true);}
  grid.addEventListener('scroll',()=>{
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;update();});
    clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{desired=null;update();},150);
  },{passive:true});
  grid.addEventListener('wheel',e=>{
    // Horizontal trackpad scrolling is already native; convert ordinary vertical wheel gestures.
    if(e.ctrlKey||getSlides().length<2)return;
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){desired=null;return;}
    if(!e.deltaY)return;e.preventDefault();
    const now=performance.now();if(now-wheelAt>160){wheelTotal=0;wheelDone=false;}wheelAt=now;
    if(wheelDone)return;
    wheelTotal+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
    if(Math.abs(wheelTotal)>=22){wheelDone=true;go(wheelTotal>0?1:-1);}
  },{passive:false});
  // A mouse drag offers the equivalent of native finger swiping on desktops.
  // Touch and trackpad input remain native, so there is no double animation.
  grid.addEventListener('pointerdown',e=>{
    if(!['mouse','touch','pen'].includes(e.pointerType)||e.isPrimary===false||e.button!==0||getSlides().length<2)return;
    desired=null;drag={id:e.pointerId,x:e.clientX,left:grid.scrollLeft,i:getIndex(),moved:false};
    try{grid.setPointerCapture(e.pointerId);}catch(_){}
  });
  grid.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;if(!drag.moved&&Math.abs(dx)<7)return;
    if(!drag.moved){drag.moved=true;grid.classList?.add('dragging');}
    grid.scrollLeft=drag.left-dx;
  });
  function release(e,cancel=false){
    if(!drag||drag.id!==e.pointerId)return;
    const d=drag;drag=null;grid.classList?.remove('dragging');
    try{grid.releasePointerCapture(e.pointerId);}catch(_){}
    if(d.moved){const dx=e.clientX-d.x;select(cancel?nearest():Math.abs(dx)>45?d.i+(dx<0?1:-1):d.i);}
  }
  grid.addEventListener('pointerup',e=>release(e));
  grid.addEventListener('pointercancel',e=>release(e,true));
  grid.addEventListener('lostpointercapture',e=>release(e,true));
  grid.addEventListener('dragstart',e=>e.preventDefault());
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(getSlides().length)select(getIndex(),true);}).observe(grid);
  return {go,reset,sync};
}

let galleryMotion;
function moveGallery(dir){return galleryMotion?.go(dir);}
async function openProjectGallery(projectId,title){
  const modal=galleryModalEl(),grid=document.getElementById('galleryModalGrid'),titleEl=document.getElementById('galleryModalTitle'), close=document.getElementById('galleryModalClose'),controls=document.getElementById('galleryControls');
  if(!modal||!grid||!titleEl)return;
  galleryMotion?.reset();const seq=++galleryRequestSequence;gallerySlides=[];galleryMoving=false;galleryIndex=0;controls.hidden=true;grid.textContent='Loading images…';titleEl.textContent=title||'';
  document.getElementById('galleryModalCategory').textContent='';document.getElementById('galleryModalMeta').textContent='';
  if(!modal.open){galleryPreviousFocus=document.activeElement;galleryPrevOverflow=document.body.style.overflow;modal.showModal();}
  document.body.style.overflow='hidden';close?.focus();
  try{
    const {data:p,error:e}=await sb.from('projects').select('title,category,location,year,cover_image_url,status').eq('id',projectId).eq('status','published').single();
    if(seq!==galleryRequestSequence)return;if(e||p?.status!=='published')throw e||new Error('Project unavailable');
    const {data:imgs,error:ie}=await sb.from('project_images').select('image_url').eq('project_id',projectId).order('sort_order',{ascending:true});
    if(seq!==galleryRequestSequence)return;if(ie)throw ie;
    titleEl.textContent=p.title;document.getElementById('galleryModalCategory').textContent=projectCategory(p);
    document.getElementById('galleryModalMeta').textContent=[p.location,p.year].filter(Boolean).join(' · ')||'Design visualization';
    const urls=[...new Set([p.cover_image_url,...(imgs||[]).map(i=>i.image_url)].filter(Boolean))];grid.replaceChildren();
    if(!urls.length){grid.textContent='No images available.';return;}
    urls.forEach((url,i)=>{const slide=document.createElement('div');slide.className='slide gallery-slide';const img=document.createElement('img');img.src=url;img.alt=projectCategory(p)+' — image '+(i+1);img.decoding='async';img.draggable=false;slide.append(img);gallerySlides.push(slide);grid.append(slide);});
    controls.hidden=false;document.getElementById('galleryPrev').disabled=urls.length<2;document.getElementById('galleryNext').disabled=urls.length<2;showGalleryImage(0);galleryMotion?.sync();
  }catch(e){if(seq===galleryRequestSequence){grid.textContent='Could not load images.';console.error('[site.js] Gallery', e);}}
}
function closeProjectGallery(){const modal=galleryModalEl();if(modal?.open)modal.close();}
function initGalleryControls(){
  const modal=galleryModalEl(),grid=document.getElementById('galleryModalGrid');
  galleryMotion=createGalleryScroll(grid,()=>gallerySlides,()=>galleryIndex,showGalleryImage);
  modal?.addEventListener('close',()=>{galleryMotion?.reset();galleryRequestSequence++;gallerySlides=[];galleryMoving=false;grid.replaceChildren();document.body.style.overflow=galleryPrevOverflow;galleryPreviousFocus?.focus();});
  document.getElementById('galleryPrev').onclick=()=>moveGallery(-1);document.getElementById('galleryNext').onclick=()=>moveGallery(1);
  modal?.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveGallery(e.key==='ArrowRight'?1:-1);}});

}
window.openProjectGallery=openProjectGallery;window.closeProjectGallery=closeProjectGallery;
async function bootSite() {
  // Expose the IntersectionObserver so dynamic content can use it
  window._revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  // Observe existing static .reveal elements
  document.querySelectorAll('.reveal').forEach(el => window._revealObserver.observe(el));

  // Load everything in parallel — fastest possible paint
  initGalleryControls();
  await Promise.allSettled([
    loadSiteSettings(),
    loadServices(),
    loadTestimonials(),
    loadFeaturedProjects(),
  ]);
  await initHero();
}

bootSite();