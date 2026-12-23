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
 if (s.hero_image_url) {
    const heroImg = document.querySelector('.hero-section img.hero-image');
    if (heroImg) {
      heroImg.src = s.hero_image_url;
      heroImg.onload = () => { heroImg.style.opacity = '1'; };
    }
  }
  /* ── Hero title ────────────────────────── */
  if (s.hero_title) {
    const heroH1 = document.querySelector('.hero h1');
    if (heroH1) {
      const words = s.hero_title.trim().split(' ');
      const last  = words.pop();
      heroH1.innerHTML = words.join(' ') + (words.length ? '<br>' : '') + `<em>${esc(last)}</em>`;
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
      aboutInner.style.backgroundImage    = `url('${s.about_image_url}')`;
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
        if (paras[i] !== undefined) p.textContent = paras[i];
      });
    }
  }

  /* ── Contact email ─────────────────────── */
  if (s.contact_email) {
    document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
      a.href        = 'mailto:' + s.contact_email;
      a.textContent = s.contact_email;
    });
  }

  /* ── Footer tagline ────────────────────── */
  if (s.footer_tagline) {
    const footerP = document.querySelector('.footer-brand p');
    if (footerP) footerP.textContent = s.footer_tagline;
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
    <div class="service-row reveal">
      <span class="service-row-num">${String(i + 1).padStart(2, '0')}</span>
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
async function loadFeaturedProjects() {
  const grid = document.getElementById('projectsGrid');
  const moreGrid = document.getElementById('projectsMoreGrid');
  const moreAction = document.getElementById('projectsMoreAction');
  const moreButton = document.getElementById('projectsMoreButton');
  const moreLabel = document.getElementById('projectsMoreLabel');
  if (!grid) return;
  grid.innerHTML = '';
  if (moreAction) moreAction.hidden = true;
  if (moreGrid) { moreGrid.hidden = true; moreGrid.innerHTML = ''; }
  if (moreButton) { moreButton.setAttribute('aria-expanded', 'false'); moreButton.onclick = null; }
  if (moreLabel) moreLabel.textContent = 'View all projects';

  const { data, error } = await sb
    .from('projects')
    .select('id,title,category,location,year,cover_image_url,slug,featured,status,sort_order')
    .eq('status', 'published')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('[site.js] loadFeaturedProjects:', error);
    return;
  }

  // Guard the public boundary and preserve the editorial three-card layout.
  const published = (data || []).filter(project => project.status === 'published');
  const featured = published.filter(project => project.featured === true).slice(0, 3);
  const featuredIds = new Set(featured.map(project => project.id));
  const additional = published.filter(project => !featuredIds.has(project.id));

  if (!featured.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;padding:80px 0;text-align:center;font-style:italic;color:rgba(31,15,8,0.25);">No featured projects yet.</div>';
  } else {
    featured.forEach((project, index) => renderProjectCard(grid, project, index));
  }

  if (!additional.length || !moreAction || !moreGrid || !moreButton || !moreLabel) return;
  moreAction.hidden = false;
  let rendered = false;
  moreButton.onclick = () => {
    const expanded = moreButton.getAttribute('aria-expanded') === 'true';
    moreGrid.hidden = expanded;
    moreButton.setAttribute('aria-expanded', String(!expanded));
    moreLabel.textContent = expanded ? 'View all projects' : 'Show fewer projects';
    if (!expanded && !rendered) {
      additional.forEach((project, index) => renderProjectCard(moreGrid, project, index));
      rendered = true;
    }
  };
}

function renderProjectCard(grid, project, index) {
  const delayClasses = ['', 'reveal-delay-1', 'reveal-delay-2', 'reveal-delay-3'];
  const delay = delayClasses[index % delayClasses.length];
  const meta = [project.category, project.location, project.year].filter(Boolean).join(' · ');
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'project-card reveal ' + delay;
  card.style.cssText = 'text-decoration:none;color:inherit;display:block;width:100%;text-align:left;background:none;border:none;padding:0;font:inherit;';
  card.innerHTML = `
    <div class="project-image">
      <div class="project-bg"></div>
    </div>
    <div class="project-info">
      <p class="project-category">${esc(meta)}</p>
      <h3 class="project-title">${esc(project.title)}</h3>
    </div>`;
  const background = card.querySelector('.project-bg');
  if (project.cover_image_url) {
    background.style.backgroundImage = 'url(' + JSON.stringify(project.cover_image_url) + ')';
    background.style.backgroundSize = 'cover';
    background.style.backgroundPosition = 'center';
  } else {
    background.style.background = 'linear-gradient(135deg,#cfc6b4 0%,#d9d2c4 100%)';
  }
  card.addEventListener('click', () => openProjectGallery(project.id, project.title));
  grid.appendChild(card);
  if (window._revealObserver) window._revealObserver.observe(card);
  addCursorHover(card);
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
let galleryPrevOverflow = '';
let galleryPreviousFocus = null;
let galleryRequestSequence = 0;

async function openProjectGallery(projectId, title) {
  const modal = document.getElementById('galleryModal');
  const grid = document.getElementById('galleryModalGrid');
  const titleEl = document.getElementById('galleryModalTitle');
  const closeButton = document.getElementById('galleryModalClose');
  if (!modal || !grid || !titleEl) return;
  const sequence = ++galleryRequestSequence;
  titleEl.textContent = title || '';
  grid.innerHTML = '<div class="gallery-modal-empty">Loading.</div>';
  if (!modal.classList.contains('open')) {
    galleryPreviousFocus = document.activeElement;
    galleryPrevOverflow = document.body.style.overflow;
  }
  document.body.style.overflow = 'hidden';
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  closeButton?.focus();
  try {
    // Do not fetch gallery images for a draft or inaccessible project.
    const { data: project, error: projectError } = await sb.from('projects')
      .select('cover_image_url,status').eq('id', projectId).eq('status', 'published').single();
    if (sequence !== galleryRequestSequence) return;
    if (projectError || project?.status !== 'published') throw projectError || new Error('Project unavailable');
    const { data: images, error: imageError } = await sb.from('project_images')
      .select('image_url').eq('project_id', projectId).order('sort_order', { ascending: true });
    if (sequence !== galleryRequestSequence) return;
    if (imageError) throw imageError;
    const urls = [];
    if (project.cover_image_url) urls.push(project.cover_image_url);
    (images || []).forEach(img => {
      if (img.image_url && !urls.includes(img.image_url)) urls.push(img.image_url);
    });
    grid.innerHTML = urls.length
      ? urls.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')
      : '<div class="gallery-modal-empty">No images yet for this project.</div>';
  } catch (e) {
    if (sequence !== galleryRequestSequence) return;
    console.error('[site.js] openProjectGallery:', e);
    grid.innerHTML = '<div class="gallery-modal-empty">Could not load images.</div>';
  }
}

function closeProjectGallery() {
  const modal = document.getElementById('galleryModal');
  if (!modal || !modal.classList.contains('open')) return;
  galleryRequestSequence++;
  modal.classList.remove('open');
  document.body.style.overflow = galleryPrevOverflow;
  galleryPreviousFocus?.focus();
  modal.setAttribute('aria-hidden', 'true');
}
window.openProjectGallery  = openProjectGallery;
window.closeProjectGallery = closeProjectGallery;

async function bootSite() {
  // Expose the IntersectionObserver so dynamic content can use it
  window._revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  // Observe existing static .reveal elements
  document.querySelectorAll('.reveal').forEach(el => window._revealObserver.observe(el));

  // Load everything in parallel — fastest possible paint
  await Promise.allSettled([
    loadSiteSettings(),
    loadServices(),
    loadTestimonials(),
    loadFeaturedProjects(),
  ]);
}

bootSite();