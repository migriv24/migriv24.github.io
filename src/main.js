import './style.css';
import { jsPDF } from 'jspdf';

// ── State ──────────────────────────────────────────
let allProjects = [];
let siteContent = {};
let activeFilter = 'all';

// ── Filter tag map ─────────────────────────────────
const FILTER_TAGS = {
  web:           ['web', 'javascript'],
  game:          ['game', 'godot', 'unity'],
  '3d':          ['3d', 'blender', 'animation'],
  communication: ['communication', 'bilingual', 'design'],
  tool:          ['tool', 'desktop', 'python', 'data'],
};

const TAG_COLORS = {
  game:          'linear-gradient(135deg,#f59e0b,#d97706)',
  web:           'linear-gradient(135deg,#10b981,#059669)',
  '3d':          'linear-gradient(135deg,#8b5cf6,#7c3aed)',
  blender:       'linear-gradient(135deg,#8b5cf6,#7c3aed)',
  animation:     'linear-gradient(135deg,#8b5cf6,#7c3aed)',
  python:        'linear-gradient(135deg,#ec4899,#db2777)',
  tool:          'linear-gradient(135deg,#0ea5e9,#0284c7)',
  communication: 'linear-gradient(135deg,#eab308,#ca8a04)',
  bilingual:     'linear-gradient(135deg,#eab308,#ca8a04)',
  design:        'linear-gradient(135deg,#a855f7,#9333ea)',
  academic:      'linear-gradient(135deg,#22c55e,#16a34a)',
};

function cardColor(project) {
  for (const tag of project.tags) {
    if (TAG_COLORS[tag]) return TAG_COLORS[tag];
  }
  return 'linear-gradient(135deg,#64748b,#475569)';
}

// ── Render hero from content ───────────────────────
function renderHero(c) {
  const eyebrow = document.getElementById('heroEyebrow');
  const bio     = document.getElementById('heroBio');
  const photo   = document.getElementById('heroPhoto');
  if (eyebrow) eyebrow.textContent = c.hero?.eyebrow || '';
  if (bio)     bio.textContent     = c.hero?.bio || '';
  if (photo && c.profilePhoto) photo.src = '/' + c.profilePhoto;
}

// ── Render experience timeline ─────────────────────
function renderExperience(c) {
  const tl = document.getElementById('timeline');
  if (!tl || !c.experience) return;
  tl.innerHTML = c.experience.map(job => `
    <div class="tl-item">
      <div class="tl-date">${job.date}</div>
      <div class="tl-body">
        <h3 class="tl-title">${job.title}</h3>
        <p class="tl-org">${job.org}</p>
        <ul class="tl-bullets">
          ${(job.bullets || []).map(b => `<li>${b}</li>`).join('')}
        </ul>
      </div>
    </div>
  `).join('');
}

// ── Render about section ───────────────────────────
function renderAbout(c) {
  const aboutText  = document.getElementById('aboutText');
  const skillPanel = document.getElementById('skillsPanel');

  if (aboutText) {
    const paras = (c.about || []).map(p => `<p>${p}</p>`).join('');
    const certs  = c.certs ? `<p class="about-certs"><strong>Certifications:</strong> ${c.certs}</p>` : '';
    aboutText.innerHTML = `<h2 class="section-title">About</h2>${paras}${certs}`;
  }

  if (skillPanel && c.skills) {
    const groups = c.skills.map(g => `
      <div class="skill-group">
        <p class="skill-label">${g.label}</p>
        <div class="skill-chips">
          ${g.items.map(i => `<span class="chip">${i}</span>`).join('')}
        </div>
      </div>
    `).join('');
    skillPanel.innerHTML = `<h3 class="skills-heading">Skills</h3>${groups}`;
  }
}

// ── Render contact section ─────────────────────────
function renderContact(c) {
  const sub   = document.getElementById('contactSub');
  const links = document.getElementById('contactLinks');
  const foot  = document.getElementById('footerArchive');

  if (sub && c.contact?.locationNote) sub.textContent = c.contact.locationNote;

  if (links && c.contact) {
    const { email, phone, linkedin, github } = c.contact;
    links.innerHTML = [
      email    ? `<a href="mailto:${email}" class="contact-item"><span class="ci-icon">&#9993;</span><span>${email}</span></a>` : '',
      phone    ? `<a href="tel:${phone.replace(/\D/g,'')}" class="contact-item"><span class="ci-icon">&#128222;</span><span>${phone}</span></a>` : '',
      linkedin ? `<a href="${linkedin}" target="_blank" rel="noopener" class="contact-item"><span class="ci-icon">in</span><span>LinkedIn</span></a>` : '',
      github   ? `<a href="${github}" target="_blank" rel="noopener" class="contact-item"><span class="ci-icon">gh</span><span>${github.replace('https://','')}</span></a>` : '',
    ].join('');
  }

  if (foot && c.footer) {
    foot.href        = c.footer.archiveUrl || '';
    foot.textContent = (c.footer.archiveLabel || '') + ' ↗';
  }
}

// ── Project card HTML ──────────────────────────────
function renderCard(p) {
  const thumb = p.thumb
    ? `<img class="pc-thumb" src="/${p.thumb}" alt="${p.title}" loading="lazy" />`
    : `<div class="pc-thumb-placeholder" style="background:${cardColor(p)}">${p.title.split(' ').map(w=>w[0]).join('').slice(0,3)}</div>`;

  const tags = p.tags.slice(0, 4).map(t => `<span class="pc-tag tag-${t}">${t}</span>`).join('');

  const links = [
    p.url    ? `<a class="pc-link" href="${p.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Visit &#8599;</a>` : '',
    p.github ? `<a class="pc-link" href="${p.github}" target="_blank" rel="noopener" onclick="event.stopPropagation()">GitHub &#8599;</a>` : '',
  ].join('');

  return `
    <div class="project-card" data-id="${p.id}" role="button" tabindex="0" aria-label="${p.title}">
      ${thumb}
      <div class="pc-body">
        <div class="pc-title">${p.title}</div>
        <div class="pc-sub">${p.subtitle}</div>
        <div class="pc-tags">${tags}</div>
        <div class="pc-links">${links}</div>
      </div>
    </div>`;
}

// ── Render grid ────────────────────────────────────
function renderGrid() {
  const grid = document.getElementById('projectGrid');
  const filtered = activeFilter === 'all'
    ? allProjects
    : allProjects.filter(p =>
        (FILTER_TAGS[activeFilter] || [activeFilter]).some(t => p.tags.includes(t))
      );

  if (!filtered.length) {
    grid.innerHTML = '<div class="grid-loading">No projects for this filter yet.</div>';
    return;
  }
  grid.innerHTML = filtered.map(renderCard).join('');
  grid.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('click', () => openOverlay(card.dataset.id));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openOverlay(card.dataset.id); });
  });
}

// ── Filter chips ───────────────────────────────────
function initFilters() {
  document.getElementById('filterRow').addEventListener('click', e => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeFilter = chip.dataset.filter;
    renderGrid();
  });
}

// ── Project overlay ────────────────────────────────
function openOverlay(id) {
  const p = allProjects.find(x => x.id === id);
  if (!p) return;

  const gallery = p.images?.length
    ? `<div class="ov-gallery">${p.images.map(src => `<img src="/${src}" alt="${p.title}" />`).join('')}</div>`
    : '';

  const tags  = p.tags.map(t => `<span class="ov-tag">${t}</span>`).join('');
  const links = [
    p.url    ? `<a class="ov-btn ov-btn-primary" href="${p.url}" target="_blank" rel="noopener">Visit Site &#8599;</a>` : '',
    p.github ? `<a class="ov-btn ov-btn-secondary" href="${p.github}" target="_blank" rel="noopener">GitHub &#8599;</a>` : '',
  ].join('');

  document.getElementById('overlayContent').innerHTML = `
    ${gallery}
    <div class="ov-tags">${tags}</div>
    <h2 class="ov-title">${p.title}</h2>
    <p class="ov-sub">${p.subtitle}</p>
    <p class="ov-meta">${p.year}${p.status === 'active' ? ' · Active' : ''}</p>
    <p class="ov-desc">${p.description}</p>
    <div class="ov-links">${links}</div>
  `;

  const overlay = document.getElementById('projectOverlay');
  overlay.classList.add('open');
  overlay.removeAttribute('aria-hidden');
  document.body.style.overflow = 'hidden';
}

function closeOverlay() {
  const overlay = document.getElementById('projectOverlay');
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function initOverlay() {
  document.getElementById('overlayClose').addEventListener('click', closeOverlay);
  document.getElementById('projectOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeOverlay(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeOverlay(); closeResumeModal(); } });
}

// ── Resume modal ───────────────────────────────────
function openResumeModal() {
  document.getElementById('resumeModal').classList.add('open');
  document.getElementById('resumeModal').removeAttribute('aria-hidden');
}
function closeResumeModal() {
  document.getElementById('resumeModal').classList.remove('open');
  document.getElementById('resumeModal').setAttribute('aria-hidden', 'true');
}

function initResumeModal() {
  ['resumeBtn', 'heroResumeBtn', 'mobileResumeBtn'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', openResumeModal);
  });
  document.getElementById('resumeModalClose').addEventListener('click', closeResumeModal);
  document.getElementById('resumeModal').addEventListener('click', e => { if (e.target === e.currentTarget) closeResumeModal(); });
  document.getElementById('generateResumeBtn').addEventListener('click', generateResume);
}

// ── Nav hamburger ──────────────────────────────────
function initNav() {
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  hamburger.addEventListener('click', () => mobileNav.classList.toggle('open'));
  mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileNav.classList.remove('open')));
  document.getElementById('mobileResumeBtn').addEventListener('click', () => mobileNav.classList.remove('open'));
}

// ── Resume PDF generation ──────────────────────────
const RESUME_FILTER_MAP = {
  all:           null,
  tech:          ['web', 'game', 'godot', 'unity', 'javascript', '3d', 'blender', 'python', 'tool', 'desktop', 'data', 'animation'],
  communication: ['communication', 'bilingual', 'design', 'tool'],
  game:          ['game', 'godot', 'unity', '3d', 'blender', 'animation', 'creative', 'brand'],
};

function generateResume() {
  const filter  = document.querySelector('input[name="resumeFilter"]:checked')?.value || 'all';
  const tagSet  = RESUME_FILTER_MAP[filter];
  const projects = tagSet ? allProjects.filter(p => p.tags.some(t => tagSet.includes(t))) : allProjects;
  const c       = siteContent;
  const contact = c.contact || {};
  const edu     = c.education || {};

  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const margin = 54;
  const cW = W - margin * 2;
  let y = margin;

  function line(n = 12) { y += n; }
  function hr(color = '#e5e7eb') {
    doc.setDrawColor(color);
    doc.setLineWidth(0.5);
    doc.line(margin, y, W - margin, y);
    y += 10;
  }
  function secHead(text) {
    line(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor('#2563eb');
    doc.text(text.toUpperCase(), margin, y);
    y += 3;
    hr('#2563eb');
    doc.setTextColor('#111827');
  }
  function checkPage(n = 60) {
    if (y + n > doc.internal.pageSize.getHeight() - margin) { doc.addPage(); y = margin; }
  }

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor('#111827');
  doc.text('Miguel Rivas', margin, y);
  y += 22;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor('#6b7280');
  const ctLine = [
    contact.address || '',
    contact.phone || '',
    contact.email || '',
    (contact.linkedin || '').replace('https://',''),
    (contact.github || '').replace('https://',''),
  ].filter(Boolean).join('  |  ');
  const ctWrapped = doc.splitTextToSize(ctLine, cW);
  doc.text(ctWrapped, margin, y);
  y += ctWrapped.length * 11;
  hr();

  // Education
  secHead('Education');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor('#111827');
  doc.text(edu.degree || '', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor('#6b7280');
  doc.text(edu.graduated || '', W - margin, y, { align: 'right' });
  line(13);
  doc.text(`${edu.minor || ''}  ·  ${edu.school || ''}`, margin, y);
  line(18);

  // Experience
  secHead('Experience');
  (c.experience || []).forEach(job => {
    checkPage(70);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor('#111827');
    doc.text(job.title, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor('#6b7280');
    doc.text(job.date, W - margin, y, { align: 'right' });
    line(12);
    doc.text(job.org, margin, y);
    line(12);
    (job.bullets || []).forEach(b => {
      const w = doc.splitTextToSize('- ' + b, cW - 12);
      doc.text(w, margin + 8, y);
      y += w.length * 11;
    });
    line(6);
  });

  // Projects
  if (projects.length) {
    checkPage(60);
    secHead('Projects');
    projects.forEach(p => {
      checkPage(50);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor('#111827');
      doc.text(p.title, margin, y);
      if (p.url || p.github) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor('#2563eb');
        doc.text((p.url || p.github || '').replace('https://',''), W - margin, y, { align: 'right' });
      }
      line(12);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor('#6b7280');
      doc.text(p.subtitle, margin, y);
      line(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor('#374151');
      const desc = doc.splitTextToSize(p.description.slice(0, 260), cW - 8);
      doc.text(desc, margin + 8, y);
      y += desc.length * 11;
      line(6);
    });
  }

  // Skills
  checkPage(80);
  secHead('Skills');
  (c.skills || []).forEach(g => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor('#111827');
    doc.text(g.label + ': ', margin, y);
    const lw = doc.getTextWidth(g.label + ': ');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#6b7280');
    const w = doc.splitTextToSize(g.items.join(', '), cW - lw);
    doc.text(w, margin + lw, y);
    y += Math.max(13, w.length * 12);
  });
  if (c.certs) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor('#111827');
    doc.text('Certifications: ', margin, y);
    const lw = doc.getTextWidth('Certifications: ');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#6b7280');
    doc.text(c.certs, margin + lw, y);
  }

  const suffix = filter !== 'all' ? `_${filter}` : '';
  doc.save(`MiguelRivas_Resume${suffix}.pdf`);
  closeResumeModal();
}

// ── Init ───────────────────────────────────────────
async function init() {
  try {
    const [projRes, contentRes] = await Promise.all([
      fetch('/projects.json'),
      fetch('/content.json'),
    ]);
    allProjects  = (await projRes.json()).projects || [];
    siteContent  = await contentRes.json();
  } catch (e) {
    allProjects = [];
    siteContent = {};
  }

  renderHero(siteContent);
  renderExperience(siteContent);
  renderAbout(siteContent);
  renderContact(siteContent);
  renderGrid();
  initFilters();
  initOverlay();
  initResumeModal();
  initNav();
}

init();
