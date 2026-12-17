/* ==========================================================================
   VANTAGE Investor Brief & Living Wave Simulator — Pure Vanilla JavaScript
   ========================================================================== */

(function () {
  'use strict';

  var PLACEHOLDERS = {
    dennisContactEmail: '{{dennisContactEmail}}',
    privacyPolicyUrl: '{{privacyPolicyUrl}}',
    termsUrl: '{{termsUrl}}',
  };

  var BASE_PATH = 'M 20,160 Q 150,110 270,160 T 520,160 T 770,160 T 980,160';
  var COMMIT_PATH = 'M 20,160 Q 150,110 270,160 T 520,160 Q 640,60 760,110 T 980,90';

  var PHASE_NAMES = {
    all: 'All milestones',
    pre: 'Prelaunch',
    p1: 'Phase 1',
    p2: 'Phase 2',
    p3: 'Phase 3',
  };

  var MILESTONES = [
    {
      id: 0,
      title: 'Legal & CAC Registration',
      shortTitle: 'Legal & CAC',
      status: 'Done (Week 0)',
      badge: 'Done',
      progress: 100,
      confidence: 99,
      notes: 'CAC registration completed in Port Harcourt, Nigeria.',
      phase: 'pre',
      timing: 'Week 0',
      tone: 'done',
    },
    {
      id: 1,
      title: 'Brand Identity & Architecture',
      shortTitle: 'Brand Identity',
      status: 'Done (Week 2)',
      badge: 'Done',
      progress: 100,
      confidence: 98,
      notes: 'Core visual system and frontend architecture established.',
      phase: 'pre',
      timing: 'Week 2',
      tone: 'done',
    },
    {
      id: 2,
      title: 'Wave MVP',
      shortTitle: 'App Dev & Build',
      status: 'Live (Week 8)',
      badge: 'Live',
      progress: 75,
      confidence: 87,
      notes: 'Proof of concept deployed and password protected with access on request.',
      phase: 'p1',
      timing: 'Week 8',
      tone: 'live',
    },
    {
      id: 3,
      title: 'Global Beta Launch',
      shortTitle: 'Beta Outreach',
      status: 'Planned (Q3)',
      badge: 'Next',
      progress: 25,
      confidence: 67,
      notes: 'Original target. High engineering contention flagged in sample model.',
      phase: 'p2',
      timing: 'Week 12',
      tone: 'next',
    },
    {
      id: 5,
      title: 'RAG Knowledge Layer',
      shortTitle: 'RAG Knowledge',
      status: 'Next (Week 14)',
      badge: 'Next',
      progress: 10,
      confidence: 58,
      notes: 'Domain knowledge base scoped and scheduled after the beta feedback loop.',
      phase: 'p3',
      timing: 'Week 14',
      tone: 'next',
    },
    {
      id: 4,
      title: 'Funding Round',
      shortTitle: 'Funding Pitch',
      status: 'Horizon (Q4)',
      badge: 'Horizon',
      progress: 5,
      confidence: 41,
      notes: 'Pitch materials queued and gated on Phase 2 traction milestones.',
      phase: 'p3',
      timing: 'Q4',
      tone: 'horizon',
    },
  ];

  var SVG_NODES = [
    { index: 0, x: 120, y: 135, label: 'Legal & CAC', sub: 'Done · Week 0', labelY: -24, subY: -11, state: 'done' },
    { index: 1, x: 320, y: 175, label: 'Brand Identity', sub: 'Done · Week 2', labelY: 32, subY: 45, state: 'done' },
    { index: 2, x: 520, y: 160, label: 'Wave MVP', sub: 'Live · Week 8', labelY: -28, subY: -14, state: 'live' },
    { index: 3, x: 740, y: 160, label: 'Global Beta', sub: 'Planned · Q3', labelY: 30, subY: 43, state: 'next' },
    { index: 4, x: 930, y: 160, label: 'Funding Round', sub: 'Horizon · Q4', labelY: -24, subY: -11, state: 'horizon' },
  ];

  var state = {
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    menuOpen: false,
    isNotFound: (window.location.pathname !== '/' && window.location.pathname !== '/index.html') || window.location.hash === '#404',
    activeSection: 'vision',
    activeNodeIndex: 2,
    phaseFilter: 'all',
    scrubberValue: 45,
    isBranched: false,
    isCommitted: false,
    isAutoFlowing: false,
    autoFlowTimer: null,
    aiMessage: 'AI copilot concept: select a node or sprout a branch to inspect sample changes.',
    openFaqIndex: 0,
    investorStatus: 'idle',
    previousFocus: null,
  };

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function toneColorFor(tone) {
    if (tone === 'done') return 'var(--vx-wave-emerald)';
    if (tone === 'live') return 'var(--vx-wave-amber)';
    if (tone === 'next') return 'var(--vx-wave-cyan)';
    return 'var(--vx-muted)';
  }

  function svgColorForNode(nodeState) {
    if (nodeState === 'done') return 'var(--vx-wave-emerald)';
    if (nodeState === 'horizon') return 'var(--vx-muted)';
    return 'var(--vx-wave-cyan)';
  }

  function getSelectedMilestone() {
    for (var i = 0; i < MILESTONES.length; i += 1) {
      if (MILESTONES[i].id === state.activeNodeIndex) {
        return MILESTONES[i];
      }
    }
    return MILESTONES[2];
  }

  /* ========================================================================
     Theme Synchronization
     ======================================================================== */
  function applyTheme(nextTheme) {
    state.theme = nextTheme;
    var root = document.documentElement;
    if (nextTheme === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    try {
      localStorage.setItem('vantage-theme', nextTheme);
    } catch (_err) {
      /* ignore storage errors */
    }

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', nextTheme === 'dark' ? '#000000' : '#ffffff');
    }

    var logo = document.getElementById('brand-logo-img');
    if (logo) {
      logo.setAttribute(
        'src',
        nextTheme === 'dark'
          ? '/assets/aistudio/logo-header_23013f84.png'
          : '/assets/aistudio/logo-header-light_8336d669.png',
      );
    }

    var themeBtn = document.getElementById('btn-theme-toggle');
    var sunIcon = document.getElementById('icon-sun');
    var moonIcon = document.getElementById('icon-moon');
    if (themeBtn) {
      var label = nextTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      themeBtn.setAttribute('aria-label', label);
      themeBtn.setAttribute('title', label);
    }
    if (sunIcon && moonIcon) {
      if (nextTheme === 'dark') {
        sunIcon.classList.remove('is-hidden');
        moonIcon.classList.add('is-hidden');
      } else {
        sunIcon.classList.add('is-hidden');
        moonIcon.classList.remove('is-hidden');
      }
    }
  }

  /* ========================================================================
     Mobile Navigation Drawer & Scrollspy
     ======================================================================== */
  function setMenuOpen(open) {
    state.menuOpen = open;
    var drawer = document.getElementById('mobile-navigation-panel');
    var trigger = document.getElementById('btn-mobile-menu');
    var iconWrap = document.getElementById('mobile-menu-icon-wrap');
    var iconOpen = document.getElementById('icon-menu-open');
    var iconClose = document.getElementById('icon-menu-close');

    if (drawer) {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    if (trigger) {
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      trigger.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }
    if (iconWrap) {
      iconWrap.classList.toggle('is-open', open);
    }
    if (iconOpen && iconClose) {
      iconOpen.classList.toggle('is-hidden', open);
      iconClose.classList.toggle('is-hidden', !open);
    }
    document.body.style.overflow = open ? 'hidden' : '';
  }

  function updateActiveNavLinks() {
    var desktopLinks = document.querySelectorAll('.desktop-nav-link');
    var mobileTiles = document.querySelectorAll('.mobile-nav-tile');

    desktopLinks.forEach(function (link) {
      var targetId = (link.getAttribute('href') || '').slice(1);
      var active = !state.isNotFound && state.activeSection === targetId;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    mobileTiles.forEach(function (tile) {
      var targetId = (tile.getAttribute('href') || '').slice(1);
      var active = !state.isNotFound && state.activeSection === targetId;
      tile.classList.toggle('is-active', active);
      if (active) {
        tile.setAttribute('aria-current', 'location');
      } else {
        tile.removeAttribute('aria-current');
      }
    });
  }

  function initScrollspy() {
    if (!('IntersectionObserver' in window)) return;
    var sections = document.querySelectorAll('#landing-views section[id]');
    if (!sections.length) return;

    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i += 1) {
          if (entries[i].isIntersecting) {
            state.activeSection = entries[i].target.id;
            updateActiveNavLinks();
          }
        }
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 },
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  function initScrollReveals() {
    var sections = document.querySelectorAll('.reveal-section');
    if (!sections.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      sections.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        for (var i = 0; i < entries.length; i += 1) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add('is-visible');
            obs.unobserve(entries[i].target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    );

    sections.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ========================================================================
     Word-by-Word Scroll Tagline Reveal
     ======================================================================== */
  function initTaglineReveal() {
    var container = document.getElementById('tagline-container');
    var words = document.querySelectorAll('.tagline-word');
    if (!container || !words.length) return;

    var totalWords = words.length;
    var highestRevealed = 0;
    var rafId = 0;

    function lightWords(count) {
      if (count <= highestRevealed) return;
      highestRevealed = count;
      for (var i = 0; i < totalWords; i += 1) {
        if (i < highestRevealed) {
          words[i].classList.add('is-lit');
        }
      }
    }

    if (prefersReducedMotion()) {
      lightWords(totalWords);
      return;
    }

    function updateProgress() {
      var rect = container.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      var start = vh * 0.85;
      var end = vh * 0.28;
      var progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      var nextCount = Math.round(progress * totalWords);
      lightWords(nextCount);
    }

    function onScroll() {
      if (rafId) return;
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        updateProgress();
      });
    }

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  /* ========================================================================
     Living Wave Simulator Rendering & State Controls
     ======================================================================== */
  function createSvgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    var keys = Object.keys(attrs);
    for (var i = 0; i < keys.length; i += 1) {
      el.setAttribute(keys[i], String(attrs[keys[i]]));
    }
    return el;
  }

  function renderWaveSvg() {
    var svg = document.getElementById('waveSvg');
    if (!svg) return;

    var waveOffset = Math.sin(state.scrubberValue / 10) * 18;
    var primaryWavePath = state.isCommitted
      ? COMMIT_PATH
      : state.scrubberValue === 45
        ? BASE_PATH
        : 'M 20,160 Q 150,' + Math.round(110 + waveOffset) + ' 270,160 T ' + Math.round(500 + state.scrubberValue * 0.4) + ',160 T 770,160 T 980,160';

    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    /* Center reference dashed axis */
    svg.appendChild(
      createSvgEl('line', {
        x1: 20,
        y1: 160,
        x2: 980,
        y2: 160,
        stroke: 'var(--vx-border)',
        'stroke-dasharray': '4 4',
        'stroke-width': 1,
      }),
    );

    /* Primary Wave */
    svg.appendChild(
      createSvgEl('path', {
        d: primaryWavePath,
        fill: 'none',
        stroke: state.isCommitted ? 'var(--vx-wave-emerald)' : 'var(--vx-wave-cyan)',
        'stroke-width': 3.5,
        'stroke-linecap': 'round',
      }),
    );

    /* Secondary Branch Wave */
    svg.appendChild(
      createSvgEl('path', {
        d: 'M 520,160 Q 640,60 760,110 T 980,90',
        fill: 'none',
        stroke: 'var(--vx-wave-amber)',
        'stroke-width': 3,
        'stroke-dasharray': '7 5',
        'stroke-linecap': 'round',
        style: 'opacity:' + (state.isBranched && !state.isCommitted ? '1' : '0') + ';transition:opacity 500ms var(--ease-vantage)',
      }),
    );

    /* Interactive Baseline Nodes */
    SVG_NODES.forEach(function (node) {
      var milestone = null;
      for (var m = 0; m < MILESTONES.length; m += 1) {
        if (MILESTONES[m].id === node.index) {
          milestone = MILESTONES[m];
          break;
        }
      }
      var dimmed = state.phaseFilter !== 'all' && milestone && milestone.phase !== state.phaseFilter;
      var focused = state.activeNodeIndex === node.index;
      var strokeColor = svgColorForNode(node.state);

      var group = createSvgEl('g', {
        'data-svg-node': node.index,
        tabindex: '0',
        role: 'button',
        'aria-label': node.label + ' · ' + node.sub,
        transform: 'translate(' + node.x + ', ' + node.y + ')',
        class: 'sim-svg-node',
        style: 'opacity:' + (dimmed ? '0.28' : '1'),
      });

      group.addEventListener('click', function () {
        selectNode(node.index);
      });
      group.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectNode(node.index);
        }
      });

      if (focused) {
        group.appendChild(
          createSvgEl('circle', {
            r: node.state === 'live' ? 24 : 21,
            fill: 'none',
            stroke: 'var(--vx-text)',
            'stroke-width': 1.5,
            'stroke-dasharray': '3 3',
          }),
        );
      }

      group.appendChild(
        createSvgEl('circle', {
          r: node.state === 'live' ? 17 : 14,
          fill: 'var(--vx-bg)',
          stroke: strokeColor,
          'stroke-width': 2.5,
        }),
      );
      group.appendChild(
        createSvgEl('circle', {
          r: node.state === 'live' ? 6 : 5,
          fill: strokeColor,
        }),
      );

      var titleEl = createSvgEl('text', {
        x: 0,
        y: node.labelY,
        'text-anchor': 'middle',
        fill: 'var(--vx-text)',
        'font-size': 12,
        'font-weight': 600,
        'font-family': 'var(--font-sans)',
      });
      titleEl.textContent = node.label;
      group.appendChild(titleEl);

      var subEl = createSvgEl('text', {
        x: 0,
        y: node.subY,
        'text-anchor': 'middle',
        fill: strokeColor,
        'font-size': 10,
        'font-family': 'var(--font-mono)',
      });
      subEl.textContent = node.sub;
      group.appendChild(subEl);

      svg.appendChild(group);
    });

    /* Sprouted Branch Nodes */
    if (state.isBranched && !state.isCommitted) {
      var b1 = createSvgEl('g', { transform: 'translate(720, 95)' });
      b1.appendChild(createSvgEl('circle', { r: 15, fill: 'var(--vx-bg)', stroke: 'var(--vx-wave-amber)', 'stroke-width': 2.5 }));
      b1.appendChild(createSvgEl('circle', { r: 5, fill: 'var(--vx-wave-amber)' }));
      var b1t1 = createSvgEl('text', { x: 0, y: -24, 'text-anchor': 'middle', fill: 'var(--vx-text)', 'font-size': 12, 'font-weight': 600, 'font-family': 'var(--font-sans)' });
      b1t1.textContent = '+3 mo Deep R&D';
      var b1t2 = createSvgEl('text', { x: 0, y: -10, 'text-anchor': 'middle', fill: 'var(--vx-wave-amber)', 'font-size': 10, 'font-family': 'var(--font-mono)' });
      b1t2.textContent = 'Sample: 92%';
      b1.appendChild(b1t1);
      b1.appendChild(b1t2);
      svg.appendChild(b1);

      var b2 = createSvgEl('g', { transform: 'translate(920, 85)' });
      b2.appendChild(createSvgEl('circle', { r: 14, fill: 'var(--vx-bg)', stroke: 'var(--vx-wave-amber)', 'stroke-width': 2.5 }));
      b2.appendChild(createSvgEl('circle', { r: 5, fill: 'var(--vx-wave-amber)' }));
      var b2t1 = createSvgEl('text', { x: 0, y: -22, 'text-anchor': 'middle', fill: 'var(--vx-text)', 'font-size': 12, 'font-weight': 600, 'font-family': 'var(--font-sans)' });
      b2t1.textContent = 'Scaled Launch';
      var b2t2 = createSvgEl('text', { x: 0, y: -9, 'text-anchor': 'middle', fill: 'var(--vx-wave-emerald)', 'font-size': 10, 'font-family': 'var(--font-mono)' });
      b2t2.textContent = 'Lower risk';
      b2.appendChild(b2t1);
      b2.appendChild(b2t2);
      svg.appendChild(b2);
    }

    centerActiveSvgNode();
  }

  function centerActiveSvgNode() {
    var track = document.getElementById('wave-scroll-track');
    if (!track || track.scrollWidth <= track.clientWidth) return;
    var node = track.querySelector('[data-svg-node="' + state.activeNodeIndex + '"]');
    if (!node) return;
    var boxRect = track.getBoundingClientRect();
    var nodeRect = node.getBoundingClientRect();
    track.scrollTo({
      left: track.scrollLeft + (nodeRect.left + nodeRect.width / 2) - (boxRect.left + boxRect.width / 2),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  function renderMilestoneCards() {
    var grid = document.getElementById('milestones-grid');
    if (!grid) return;

    while (grid.firstChild) {
      grid.removeChild(grid.firstChild);
    }

    MILESTONES.forEach(function (milestone) {
      var isSelected = state.activeNodeIndex === milestone.id;
      var isDimmed = state.phaseFilter !== 'all' && milestone.phase !== state.phaseFilter;
      var toneColor = toneColorFor(milestone.tone);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'milestone-card' + (isSelected ? ' is-selected' : '') + (isDimmed ? ' is-dimmed' : '');
      btn.addEventListener('click', function () {
        selectNode(milestone.id);
      });

      var head = document.createElement('div');
      head.className = 'milestone-card-head';

      var titleSpan = document.createElement('span');
      titleSpan.className = 'title-4 text-primary';
      titleSpan.textContent = milestone.shortTitle;

      var badgeSpan = document.createElement('span');
      badgeSpan.className = 'caption-5 font-mono-data';
      badgeSpan.style.color = toneColor;
      badgeSpan.style.flexShrink = '0';
      badgeSpan.textContent = milestone.badge;

      head.appendChild(titleSpan);
      head.appendChild(badgeSpan);

      var track = document.createElement('div');
      track.className = 'progress-track';
      var fill = document.createElement('div');
      fill.className = 'progress-fill';
      fill.style.width = milestone.progress + '%';
      fill.style.backgroundColor = toneColor;
      track.appendChild(fill);

      var meta = document.createElement('div');
      meta.className = 'milestone-meta caption-5 font-mono-data text-muted';
      var tSpan = document.createElement('span');
      tSpan.textContent = milestone.timing;
      var dot = document.createElement('span');
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = '·';
      var pSpan = document.createElement('span');
      pSpan.textContent = milestone.progress + '%';
      meta.appendChild(tSpan);
      meta.appendChild(dot);
      meta.appendChild(pSpan);

      btn.appendChild(head);
      btn.appendChild(track);
      btn.appendChild(meta);
      grid.appendChild(btn);
    });
  }

  function renderSimulatorUI() {
    var selected = getSelectedMilestone();

    var branchBtn = document.getElementById('btn-sprout-branch');
    var branchLabel = document.getElementById('sprout-branch-label');
    var commitBtn = document.getElementById('btn-commit-primary');
    var resetBtn = document.getElementById('btn-reset-sim');
    var activeStat = document.getElementById('stat-active-count');
    var confStat = document.getElementById('stat-confidence');
    var aiEl = document.getElementById('sim-ai-message');
    var focusedEl = document.getElementById('sim-focused-label');
    var statusEl = document.getElementById('sim-status-summary');
    var confSummaryEl = document.getElementById('sim-confidence-summary');
    var scrubberEl = document.getElementById('wave-scrubber');
    var legendBranch = document.getElementById('legend-branch-tag');
    var phaseStatus = document.getElementById('phase-status-text');
    var autoBtn = document.getElementById('btn-auto-flow');
    var autoLabel = document.getElementById('auto-flow-label');
    var iconPlay = document.getElementById('icon-auto-play');
    var iconPause = document.getElementById('icon-auto-pause');

    if (branchBtn && branchLabel) {
      branchBtn.disabled = state.isCommitted;
      branchBtn.setAttribute('aria-pressed', state.isBranched ? 'true' : 'false');
      branchBtn.style.backgroundColor = state.isBranched ? 'var(--vx-surface-hover)' : 'var(--vx-panel)';
      branchBtn.style.borderColor = state.isBranched ? 'var(--vx-wave-amber)' : 'var(--vx-border)';
      branchLabel.textContent = state.isCommitted
        ? 'Branch committed'
        : state.isBranched
          ? 'Collapse branch'
          : 'Sprout branch (+3 mo R&D)';
    }

    var showCommit = state.isBranched && !state.isCommitted;
    if (commitBtn) {
      commitBtn.classList.toggle('is-hidden', !showCommit);
    }
    if (resetBtn) {
      resetBtn.classList.toggle('sim-btn-span', !showCommit);
    }

    if (activeStat) {
      activeStat.textContent = state.isBranched ? '5' : '4';
    }
    if (confStat) {
      confStat.textContent = state.isBranched ? '92%' : '87%';
      confStat.style.color = state.isBranched ? 'var(--vx-wave-emerald)' : 'var(--vx-wave-cyan)';
    }

    if (aiEl) aiEl.textContent = state.aiMessage;
    if (focusedEl) {
      focusedEl.textContent = 'Focused: ' + (state.isCommitted ? 'Committed +3 mo path' : selected.title);
    }
    if (statusEl) {
      statusEl.textContent = 'Status: ' + selected.status + ' · Progress: ' + selected.progress + '%';
    }
    if (confSummaryEl) {
      confSummaryEl.textContent = 'Sample confidence: ' + selected.confidence + '%';
    }
    if (scrubberEl && scrubberEl.value !== String(state.scrubberValue)) {
      scrubberEl.value = String(state.scrubberValue);
    }

    if (legendBranch) {
      legendBranch.classList.toggle('is-hidden', !(state.isBranched && !state.isCommitted));
    }

    /* Phase Filter Pills & Status */
    var filterButtons = document.querySelectorAll('.sim-filter-btn');
    filterButtons.forEach(function (btn) {
      var phaseKey = btn.getAttribute('data-phase');
      var active = state.phaseFilter === phaseKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (phaseStatus) {
      if (state.phaseFilter === 'all') {
        phaseStatus.textContent = 'Showing all milestones.';
      } else {
        var count = 0;
        for (var i = 0; i < MILESTONES.length; i += 1) {
          if (MILESTONES[i].phase === state.phaseFilter) count += 1;
        }
        phaseStatus.textContent =
          'Highlighting ' + count + ' milestone' + (count === 1 ? '' : 's') + ' in ' + (PHASE_NAMES[state.phaseFilter] || '') + '.';
      }
    }

    /* Auto Flow Button */
    if (autoBtn && autoLabel && iconPlay && iconPause) {
      autoBtn.setAttribute('aria-pressed', state.isAutoFlowing ? 'true' : 'false');
      autoBtn.style.backgroundColor = state.isAutoFlowing ? 'var(--vx-btn-bg)' : 'var(--vx-surface)';
      autoBtn.style.color = state.isAutoFlowing ? 'var(--vx-btn-text)' : 'var(--vx-text)';
      autoLabel.textContent = state.isAutoFlowing ? 'Pause' : 'Auto flow';
      iconPlay.classList.toggle('is-hidden', state.isAutoFlowing);
      iconPause.classList.toggle('is-hidden', !state.isAutoFlowing);
    }

    renderWaveSvg();
    renderMilestoneCards();
  }

  function selectNode(index) {
    state.activeNodeIndex = index;
    var milestone = getSelectedMilestone();
    state.aiMessage = 'Inspecting ' + milestone.title + ': ' + milestone.notes;
    renderSimulatorUI();
  }

  function scrubTo(value) {
    var clamped = Math.max(0, Math.min(100, value));
    state.scrubberValue = clamped;
    var nodeIdx = Math.min(3, Math.floor((clamped / 100) * 4));
    selectNode(nodeIdx);
  }

  function stopAutoFlow() {
    state.isAutoFlowing = false;
    if (state.autoFlowTimer) {
      window.clearInterval(state.autoFlowTimer);
      state.autoFlowTimer = null;
    }
  }

  function toggleAutoFlow() {
    if (state.isAutoFlowing) {
      stopAutoFlow();
      renderSimulatorUI();
      return;
    }

    if (prefersReducedMotion()) {
      state.isAutoFlowing = false;
      state.aiMessage = 'Auto flow disabled when reduced motion is active. Use Previous or Next.';
      renderSimulatorUI();
      return;
    }

    state.isAutoFlowing = true;
    state.autoFlowTimer = window.setInterval(function () {
      state.scrubberValue = (state.scrubberValue + 4) % 100;
      state.activeNodeIndex = Math.min(3, Math.floor((state.scrubberValue / 100) * 4));
      renderSimulatorUI();
    }, 180);
    renderSimulatorUI();
  }

  function toggleBranch() {
    if (state.isCommitted) return;
    state.isBranched = !state.isBranched;
    state.aiMessage = state.isBranched
      ? 'Scenario B (+3 mo R&D) active. Illustrative confidence increases from 67% to 92%.'
      : 'Baseline roadmap restored with zero branch divergence.';
    renderSimulatorUI();
  }

  function commitBranch() {
    state.isBranched = true;
    state.isCommitted = true;
    state.aiMessage = 'Scenario B committed as primary path (illustrative demo). Reset to revert.';
    renderSimulatorUI();
    var sim = document.getElementById('simulation');
    if (sim) {
      sim.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function resetSimulator() {
    stopAutoFlow();
    state.isBranched = false;
    state.isCommitted = false;
    state.phaseFilter = 'all';
    state.scrubberValue = 45;
    state.activeNodeIndex = 2;
    state.aiMessage = 'Simulation reset to baseline roadmap.';
    renderSimulatorUI();
  }

  function playBoardroomPreview() {
    var sim = document.getElementById('simulation');
    if (sim) {
      sim.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    state.aiMessage = 'Boardroom query: Delay Global Beta three months to expand R&D.';
    renderSimulatorUI();

    var delay = prefersReducedMotion() ? 0 : 600;
    window.setTimeout(function () {
      state.isCommitted = false;
      state.isBranched = true;
      state.aiMessage = 'Scenario B (+3 mo R&D) sprouted beside baseline. Sample confidence: 92%.';
      renderSimulatorUI();
    }, delay);
  }

  /* ========================================================================
     FAQ Accordion
     ======================================================================== */
  function initFaqAccordion() {
    var items = document.querySelectorAll('.faq-item');
    items.forEach(function (item, idx) {
      var btn = item.querySelector('.faq-trigger');
      var body = item.querySelector('.faq-body');
      if (!btn || !body) return;

      btn.addEventListener('click', function () {
        state.openFaqIndex = state.openFaqIndex === idx ? -1 : idx;
        items.forEach(function (other, j) {
          var isOpen = j === state.openFaqIndex;
          other.classList.toggle('is-open', isOpen);
          var otherBtn = other.querySelector('.faq-trigger');
          var otherBody = other.querySelector('.faq-body');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (otherBody) otherBody.classList.toggle('is-hidden', !isOpen);
        });
      });
    });
  }

  /* ========================================================================
     Investor Access Modal & Form Submission
     ======================================================================== */
  function setInvestorFormState(status, message) {
    state.investorStatus = status;
    var form = document.getElementById('investor-access-form');
    var successBox = document.getElementById('investor-success-panel');
    var errorBanner = document.getElementById('investor-error-banner');
    var errorText = document.getElementById('investor-error-text');
    var submitBtn = document.getElementById('btn-investor-submit');
    var skeleton = document.getElementById('investor-submit-skeleton');

    if (form && successBox) {
      form.classList.toggle('is-hidden', status === 'success');
      successBox.classList.toggle('is-hidden', status !== 'success');
    }
    if (errorBanner && errorText) {
      var showError = status === 'error' && Boolean(message);
      errorBanner.classList.toggle('is-hidden', !showError);
      errorText.textContent = message || '';
    }
    if (submitBtn && skeleton) {
      submitBtn.classList.toggle('is-hidden', status === 'loading');
      skeleton.classList.toggle('is-hidden', status !== 'loading');
    }
  }

  function openInvestorModal() {
    var modal = document.getElementById('investor-modal');
    if (!modal) return;
    state.previousFocus = document.activeElement;
    modal.classList.remove('is-hidden');
    document.body.style.overflow = 'hidden';
    setInvestorFormState('idle', '');

    window.setTimeout(function () {
      var firstInput = document.getElementById('investor-name');
      if (firstInput) firstInput.focus();
    }, 30);
  }

  function closeInvestorModal() {
    var modal = document.getElementById('investor-modal');
    if (!modal || modal.classList.contains('is-hidden')) return;
    modal.classList.add('is-hidden');
    setInvestorFormState('idle', '');
    if (!state.menuOpen) {
      document.body.style.overflow = '';
    }
    if (state.previousFocus && typeof state.previousFocus.focus === 'function') {
      state.previousFocus.focus();
    }
    state.previousFocus = null;
  }

  function handleInvestorSubmit(e) {
    e.preventDefault();
    var nameInput = document.getElementById('investor-name');
    var emailInput = document.getElementById('investor-email');
    var roleSelect = document.getElementById('investor-role');
    var noteInput = document.getElementById('investor-note');
    var consentInput = document.getElementById('investor-consent');
    var honeypotInput = document.getElementById('investor-website');
    var successEmailEl = document.getElementById('investor-success-email');

    var name = nameInput ? nameInput.value.trim() : '';
    var email = emailInput ? emailInput.value.trim() : '';
    var role = roleSelect ? roleSelect.value : 'Investor, angel, or venture fund';
    var note = noteInput ? noteInput.value.trim() : '';
    var consent = consentInput ? consentInput.checked : false;
    var honeypot = honeypotInput ? honeypotInput.value.trim() : '';

    if (honeypot.length > 0) {
      if (successEmailEl) successEmailEl.textContent = email || 'your email';
      setInvestorFormState('success', '');
      return;
    }

    if (!name) {
      setInvestorFormState('error', 'Enter your full name so Dennis knows who is reaching out.');
      return;
    }

    if (!EMAIL_PATTERN.test(email)) {
      setInvestorFormState('error', 'Enter a valid email address such as name@fund.com.');
      return;
    }

    if (!consent) {
      setInvestorFormState('error', 'Confirm consent so VANTAGE can store your request and reply.');
      return;
    }

    setInvestorFormState('loading', '');

    if (!EMAIL_PATTERN.test(PLACEHOLDERS.dennisContactEmail)) {
      window.setTimeout(function () {
        setInvestorFormState(
          'error',
          'Direct form delivery requires replacing ' + PLACEHOLDERS.dennisContactEmail + ' in the site configuration before deployment.',
        );
      }, 450);
      return;
    }

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeoutId = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, 12000)
      : null;

    fetch('https://formsubmit.co/ajax/' + PLACEHOLDERS.dennisContactEmail, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: name,
        email: email,
        role: role,
        message: note || 'Requesting POC credentials and investor walkthrough.',
        consent: 'yes',
        _replyto: email,
        _subject: 'VANTAGE POC access request from ' + name,
        _template: 'table',
      }),
      signal: controller ? controller.signal : undefined,
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            if (!response.ok || String(data.success) !== 'true') {
              throw new Error('Submission failed');
            }
            if (successEmailEl) successEmailEl.textContent = email;
            setInvestorFormState('success', '');
          });
      })
      .catch(function () {
        setInvestorFormState('error', 'Delivery failed over the network. Try again in a moment.');
      })
      .finally(function () {
        if (timeoutId) window.clearTimeout(timeoutId);
      });
  }

  /* ========================================================================
     Legal Modal & Custom 404 Route View
     ======================================================================== */
  function openLegalModal(docType) {
    var modal = document.getElementById('legal-modal');
    var titleEl = document.getElementById('legal-modal-title');
    var privacyBody = document.getElementById('legal-privacy-body');
    var termsBody = document.getElementById('legal-terms-body');
    if (!modal || !titleEl || !privacyBody || !termsBody) return;

    var isPrivacy = docType === 'privacy';
    titleEl.textContent = isPrivacy ? 'Privacy policy' : 'Terms of use';
    privacyBody.classList.toggle('is-hidden', !isPrivacy);
    termsBody.classList.toggle('is-hidden', isPrivacy);
    modal.classList.remove('is-hidden');
  }

  function closeLegalModal() {
    var modal = document.getElementById('legal-modal');
    if (modal) modal.classList.add('is-hidden');
  }

  function renderViewRoute() {
    var landing = document.getElementById('landing-views');
    var notFound = document.getElementById('not-found-view');
    if (landing && notFound) {
      landing.classList.toggle('is-hidden', state.isNotFound);
      notFound.classList.toggle('is-hidden', !state.isNotFound);
    }
    updateActiveNavLinks();
  }

  function returnHome(scrollTargetSelector) {
    state.isNotFound = false;
    if (window.location.pathname !== '/' || window.location.hash === '#404') {
      window.history.replaceState(null, '', '/');
    }
    renderViewRoute();

    if (scrollTargetSelector) {
      window.setTimeout(function () {
        var target = document.querySelector(scrollTargetSelector);
        if (target) {
          target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function trigger404() {
    state.isNotFound = true;
    window.history.pushState(null, '', '#404');
    renderViewRoute();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ========================================================================
     Initialization & Event Wiring
     ======================================================================== */
  function init() {
    applyTheme(state.theme);
    renderViewRoute();
    renderSimulatorUI();
    initScrollspy();
    initScrollReveals();
    initTaglineReveal();
    initFaqAccordion();

    /* Theme Toggle */
    var themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      });
    }

    /* Mobile Menu Trigger & Links */
    var mobileMenuBtn = document.getElementById('btn-mobile-menu');
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', function () {
        setMenuOpen(!state.menuOpen);
      });
    }

    var allNavLinks = document.querySelectorAll('.desktop-nav-link, .mobile-nav-tile');
    allNavLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var href = link.getAttribute('href') || '#vision';
        setMenuOpen(false);
        if (state.isNotFound) {
          e.preventDefault();
          returnHome(href);
        }
      });
    });

    var brandLink = document.getElementById('brand-home-link');
    if (brandLink) {
      brandLink.addEventListener('click', function (e) {
        if (state.isNotFound) {
          e.preventDefault();
          returnHome(null);
        }
      });
    }

    /* Open Investor Modal Triggers */
    var modalTriggers = document.querySelectorAll('[data-open-investor-modal]');
    modalTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setMenuOpen(false);
        openInvestorModal();
      });
    });

    var investorModal = document.getElementById('investor-modal');
    var investorCloseBtn = document.getElementById('btn-investor-close');
    var investorDoneBtn = document.getElementById('btn-investor-done');
    var investorForm = document.getElementById('investor-access-form');

    if (investorModal) {
      investorModal.addEventListener('click', function (e) {
        if (e.target === investorModal) closeInvestorModal();
      });
    }
    if (investorCloseBtn) investorCloseBtn.addEventListener('click', closeInvestorModal);
    if (investorDoneBtn) investorDoneBtn.addEventListener('click', closeInvestorModal);
    if (investorForm) investorForm.addEventListener('submit', handleInvestorSubmit);

    /* Simulator Controls */
    var branchBtn = document.getElementById('btn-sprout-branch');
    var commitBtn = document.getElementById('btn-commit-primary');
    var resetBtn = document.getElementById('btn-reset-sim');
    var scrubberEl = document.getElementById('wave-scrubber');
    var prevBtn = document.getElementById('btn-prev-step');
    var nextBtn = document.getElementById('btn-next-step');
    var autoBtn = document.getElementById('btn-auto-flow');
    var pillarCommitBtn = document.getElementById('btn-pillar-commit');
    var boardroomBtn = document.getElementById('btn-boardroom-preview');

    if (branchBtn) branchBtn.addEventListener('click', toggleBranch);
    if (commitBtn) commitBtn.addEventListener('click', commitBranch);
    if (resetBtn) resetBtn.addEventListener('click', resetSimulator);
    if (scrubberEl) {
      scrubberEl.addEventListener('input', function (e) {
        scrubTo(Number(e.target.value));
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        scrubTo(state.scrubberValue - 25);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        scrubTo(state.scrubberValue + 25);
      });
    }
    if (autoBtn) autoBtn.addEventListener('click', toggleAutoFlow);
    if (pillarCommitBtn) pillarCommitBtn.addEventListener('click', commitBranch);
    if (boardroomBtn) boardroomBtn.addEventListener('click', playBoardroomPreview);

    var filterButtons = document.querySelectorAll('.sim-filter-btn');
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.phaseFilter = btn.getAttribute('data-phase') || 'all';
        renderSimulatorUI();
      });
    });

    /* Footer Legal & 404 */
    var privacyBtn = document.getElementById('btn-footer-privacy');
    var termsBtn = document.getElementById('btn-footer-terms');
    var trigger404Btn = document.getElementById('btn-trigger-404');
    var returnHomeBtn = document.getElementById('btn-return-home');
    var legalModal = document.getElementById('legal-modal');
    var legalCloseBtn = document.getElementById('btn-legal-close');
    var legalCloseNoticeBtn = document.getElementById('btn-legal-close-notice');

    if (privacyBtn) {
      privacyBtn.addEventListener('click', function () {
        openLegalModal('privacy');
      });
    }
    if (termsBtn) {
      termsBtn.addEventListener('click', function () {
        openLegalModal('terms');
      });
    }
    if (trigger404Btn) trigger404Btn.addEventListener('click', trigger404);
    if (returnHomeBtn) {
      returnHomeBtn.addEventListener('click', function () {
        returnHome(null);
      });
    }
    if (legalModal) {
      legalModal.addEventListener('click', function (e) {
        if (e.target === legalModal) closeLegalModal();
      });
    }
    if (legalCloseBtn) legalCloseBtn.addEventListener('click', closeLegalModal);
    if (legalCloseNoticeBtn) legalCloseNoticeBtn.addEventListener('click', closeLegalModal);

    /* Global Escape Key Handling */
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (state.menuOpen) setMenuOpen(false);
      closeInvestorModal();
      closeLegalModal();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
