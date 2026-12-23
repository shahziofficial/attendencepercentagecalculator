/**
 * UI & Interaction Controller
 * Handles theme switching, accessible navigation, calculator UI bindings,
 * and blog filtering/search.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Theme Management (Light / Dark Mode)
     ------------------------------------------------------------------------ */
  function initTheme() {
    var saved = localStorage.getItem('apc_theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);

    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        localStorage.setItem('apc_theme', next);
      });
    }
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.innerHTML = theme === 'dark'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
  }

  /* ------------------------------------------------------------------------
     Accessible Navigation (Mobile Drawer & Desktop Dropdown)
     ------------------------------------------------------------------------ */
  function initNavigation() {
    var menuBtn = document.getElementById('mobile-menu-toggle');
    var mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', function () {
        var expanded = menuBtn.getAttribute('aria-expanded') === 'true';
        menuBtn.setAttribute('aria-expanded', String(!expanded));
        mobileNav.classList.toggle('open', !expanded);
      });
    }

    var dropdowns = document.querySelectorAll('.nav-dropdown');
    dropdowns.forEach(function (dd) {
      var btn = dd.querySelector('.nav-dropdown-btn');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = dd.classList.contains('open');
        dropdowns.forEach(function (other) {
          other.classList.remove('open');
          var ob = other.querySelector('.nav-dropdown-btn');
          if (ob) ob.setAttribute('aria-expanded', 'false');
        });
        dd.classList.toggle('open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
      });
    });

    document.addEventListener('click', function () {
      dropdowns.forEach(function (dd) {
        dd.classList.remove('open');
        var btn = dd.querySelector('.nav-dropdown-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        dropdowns.forEach(function (dd) {
          dd.classList.remove('open');
          var btn = dd.querySelector('.nav-dropdown-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
        if (mobileNav && mobileNav.classList.contains('open')) {
          mobileNav.classList.remove('open');
          if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Standard Single-Course Calculator Binding
     Works on: Homepage, Main Calculator, Required Attendance, Shortage,
     Maximum Bunk, and Attendance Needed calculators.
     ------------------------------------------------------------------------ */
  function initStandardCalculator() {
    var form = document.getElementById('attendance-calc-form');
    if (!form || !window.AttendanceCalculator || !window.AttendanceValidator) return;

    var mode = form.getAttribute('data-calc-mode') || 'standard';
    var conductedInput = document.getElementById('total-classes');
    var attendedInput = document.getElementById('attended-classes');
    var targetInput = document.getElementById('target-percentage');
    var remainingInput = document.getElementById('remaining-classes');
    var resetBtn = document.getElementById('calc-reset');
    var errorEl = document.getElementById('calc-error');

    var pctEl = document.getElementById('result-percentage');
    var statusEl = document.getElementById('result-status');
    var progressEl = document.getElementById('result-progress');
    var attendedStatEl = document.getElementById('stat-attended');
    var missedStatEl = document.getElementById('stat-missed');
    var secondaryStatLabelEl = document.getElementById('stat-secondary-label');
    var secondaryStatValueEl = document.getElementById('stat-secondary-value');
    var insightEl = document.getElementById('result-insight');
    var presetBtns = document.querySelectorAll('.preset-btn[data-target]');

    function showError(msg) {
      if (!errorEl) return;
      if (msg) {
        errorEl.textContent = msg;
        errorEl.classList.add('visible');
      } else {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
      }
    }

    function setInvalid(el, isInvalid) {
      if (!el) return;
      el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
    }

    function syncPresetButtons(val) {
      presetBtns.forEach(function (btn) {
        var bVal = Number(btn.getAttribute('data-target'));
        btn.classList.toggle('active', bVal === val);
      });
    }

    function renderNeutral() {
      if (pctEl) pctEl.textContent = '0.00%';
      if (statusEl) {
        statusEl.textContent = 'Enter values';
        statusEl.className = 'status-pill neutral';
      }
      if (progressEl) {
        progressEl.style.width = '0%';
        progressEl.className = 'progress-fill';
      }
      if (attendedStatEl) attendedStatEl.textContent = '0';
      if (missedStatEl) missedStatEl.textContent = '0';
      if (secondaryStatValueEl) secondaryStatValueEl.textContent = '—';
      if (insightEl) {
        insightEl.className = 'result-insight';
        insightEl.innerHTML = 'Enter your total classes conducted and classes attended to see your live attendance percentage and personalized insights.';
      }
    }

    function update() {
      var targetVal = targetInput ? targetInput.value : '75';
      var validation = mode === 'semester' && remainingInput
        ? window.AttendanceValidator.validateSemesterRemaining(conductedInput.value, attendedInput.value, remainingInput.value, targetVal)
        : window.AttendanceValidator.validateAttendanceInputs(conductedInput.value, attendedInput.value, targetVal);

      setInvalid(conductedInput, false);
      setInvalid(attendedInput, false);
      setInvalid(targetInput, false);
      if (remainingInput) setInvalid(remainingInput, false);

      if (!validation.valid) {
        if (validation.empty) {
          showError('');
          renderNeutral();
        } else {
          showError(validation.error);
          if (validation.error.indexOf('Target') !== -1) setInvalid(targetInput, true);
          else if (validation.error.indexOf('Remaining') !== -1) setInvalid(remainingInput, true);
          else {
            setInvalid(conductedInput, true);
            setInvalid(attendedInput, true);
          }
        }
        return;
      }

      showError('');
      var v = validation.values;
      syncPresetButtons(v.target);

      if (mode === 'semester' && remainingInput) {
        var sem = window.AttendanceCalculator.calculateSemesterProjection(v.conducted, v.attended, v.remaining, v.target);
        renderResult(sem.base, sem);
      } else {
        var res = window.AttendanceCalculator.calculateAttendance(v.conducted, v.attended, v.target);
        renderResult(res, null);
      }
    }

    function renderResult(res, sem) {
      if (pctEl) pctEl.textContent = res.percentageFormatted;
      if (statusEl) {
        statusEl.textContent = res.statusLabel;
        statusEl.className = 'status-pill ' + res.status;
      }
      if (progressEl) {
        progressEl.style.width = Math.min(100, Math.max(0, res.percentage)) + '%';
        progressEl.className = 'progress-fill ' + res.status;
      }
      if (attendedStatEl) attendedStatEl.textContent = String(res.attended);
      if (missedStatEl) missedStatEl.textContent = String(res.missed);

      if (mode === 'required') {
        if (secondaryStatLabelEl) secondaryStatLabelEl.textContent = 'Classes Needed';
        if (secondaryStatValueEl) secondaryStatValueEl.textContent = res.impossibleTarget ? 'Impossible' : String(res.classesNeeded);
      } else if (mode === 'shortage') {
        if (secondaryStatLabelEl) secondaryStatLabelEl.textContent = 'Class Shortage';
        if (secondaryStatValueEl) secondaryStatValueEl.textContent = String(res.shortageClasses);
      } else if (mode === 'bunk') {
        if (secondaryStatLabelEl) secondaryStatLabelEl.textContent = 'Can Miss';
        if (secondaryStatValueEl) secondaryStatValueEl.textContent = String(res.canMiss);
      } else if (mode === 'semester' && sem) {
        if (secondaryStatLabelEl) secondaryStatLabelEl.textContent = 'Max Sem. Miss';
        if (secondaryStatValueEl) secondaryStatValueEl.textContent = sem.achievable ? String(sem.maxCanMissInRemaining) : '0';
      } else {
        if (secondaryStatLabelEl) secondaryStatLabelEl.textContent = res.status === 'below' ? 'Classes Needed' : 'Can Miss';
        if (secondaryStatValueEl) {
          secondaryStatValueEl.textContent = res.status === 'below'
            ? (res.impossibleTarget ? 'Impossible' : String(res.classesNeeded))
            : String(res.canMiss);
        }
      }

      if (!insightEl) return;
      insightEl.className = 'result-insight ' + res.status;

      if (res.conducted === 0) {
        insightEl.innerHTML = 'No classes have been conducted yet. Once classes begin, enter your numbers to track your progress toward <strong>' + res.target + '%</strong>.';
        return;
      }

      if (mode === 'semester' && sem && sem.remaining > 0) {
        if (sem.achievable) {
          insightEl.innerHTML = 'Out of <strong>' + sem.remaining + '</strong> remaining classes (total <strong>' + sem.totalSemester + '</strong>), you must attend at least <strong>' + sem.minNeededFromRemaining + '</strong> more classes to finish the semester at <strong>' + res.target + '%</strong>. You can miss up to <strong>' + sem.maxCanMissInRemaining + '</strong> of the remaining classes.';
        } else {
          insightEl.innerHTML = 'Even if you attend all <strong>' + sem.remaining + '</strong> remaining classes, your maximum possible semester attendance will be <strong>' + sem.maxPossiblePct.toFixed(2) + '%</strong>, which is below your <strong>' + res.target + '%</strong> target.';
        }
        return;
      }

      if (res.status === 'above') {
        insightEl.innerHTML = 'You are <strong>above</strong> your <strong>' + res.target + '%</strong> target. You can safely miss up to <strong>' + res.canMiss + '</strong> upcoming ' + (res.canMiss === 1 ? 'class' : 'classes') + ' and still stay at or above ' + res.target + '%.';
      } else if (res.status === 'at') {
        insightEl.innerHTML = 'You are <strong>right on target</strong> at <strong>' + res.target + '%</strong>. Attending your next class will build a buffer; missing the next class will drop you below ' + res.target + '%.';
      } else if (res.impossibleTarget) {
        insightEl.innerHTML = 'Because you have missed <strong>' + res.missed + '</strong> ' + (res.missed === 1 ? 'class' : 'classes') + ', reaching 100% attendance is no longer mathematically possible. Try setting a realistic target like 75%, 80%, or 85%.';
      } else if (mode === 'shortage') {
        insightEl.innerHTML = 'You are short by <strong>' + res.shortagePct.toFixed(2) + ' percentage points</strong> (<strong>' + res.shortageClasses + '</strong> ' + (res.shortageClasses === 1 ? 'class' : 'classes') + ' behind the current ' + res.target + '% mark of ' + res.requiredForCurrent + '/' + res.conducted + '). Attend <strong>' + res.classesNeeded + '</strong> consecutive ' + (res.classesNeeded === 1 ? 'class' : 'classes') + ' to reach ' + res.target + '%.';
      } else {
        insightEl.innerHTML = 'You are <strong>' + res.shortagePct.toFixed(2) + '% below</strong> your <strong>' + res.target + '%</strong> target. Attend the next <strong>' + res.classesNeeded + '</strong> consecutive ' + (res.classesNeeded === 1 ? 'class' : 'classes') + ' without missing any to reach ' + res.target + '%.';
      }
    }

    [conductedInput, attendedInput, targetInput, remainingInput].forEach(function (input) {
      if (input) {
        input.addEventListener('input', update);
      }
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (targetInput) {
          targetInput.value = btn.getAttribute('data-target');
          update();
        }
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (conductedInput) conductedInput.value = '';
        if (attendedInput) attendedInput.value = '';
        if (remainingInput) remainingInput.value = '';
        if (targetInput) targetInput.value = '75';
        syncPresetButtons(75);
        showError('');
        setInvalid(conductedInput, false);
        setInvalid(attendedInput, false);
        setInvalid(targetInput, false);
        if (remainingInput) setInvalid(remainingInput, false);
        renderNeutral();
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      update();
    });

    update();
  }

  /* ------------------------------------------------------------------------
     Multi-Subject Class Attendance Calculator
     ------------------------------------------------------------------------ */
  function initMultiSubjectCalculator() {
    var container = document.getElementById('subject-rows');
    if (!container || !window.AttendanceCalculator || !window.AttendanceValidator) return;

    var addBtn = document.getElementById('add-subject-btn');
    var resetBtn = document.getElementById('multi-reset-btn');
    var targetInput = document.getElementById('multi-target');
    var errorEl = document.getElementById('multi-error');

    var overallPctEl = document.getElementById('multi-overall-pct');
    var overallStatusEl = document.getElementById('multi-overall-status');
    var overallProgressEl = document.getElementById('multi-overall-progress');
    var totalConductedEl = document.getElementById('multi-total-conducted');
    var totalAttendedEl = document.getElementById('multi-total-attended');
    var totalMissedEl = document.getElementById('multi-total-missed');
    var overallInsightEl = document.getElementById('multi-insight');

    function createRow(name, conducted, attended) {
      var row = document.createElement('div');
      row.className = 'subject-row';
      row.innerHTML =
        '<div class="subject-name-wrap">' +
        '<label class="sr-only">Subject Name</label>' +
        '<input type="text" class="form-input sub-name" placeholder="Subject name (e.g. Math)" value="' + (name || '') + '">' +
        '</div>' +
        '<div>' +
        '<label class="sr-only">Total Classes</label>' +
        '<input type="number" min="0" step="1" class="form-input sub-conducted" placeholder="Total" value="' + (conducted !== undefined ? conducted : '') + '">' +
        '</div>' +
        '<div>' +
        '<label class="sr-only">Attended Classes</label>' +
        '<input type="number" min="0" step="1" class="form-input sub-attended" placeholder="Attended" value="' + (attended !== undefined ? attended : '') + '">' +
        '</div>' +
        '<div class="subject-pct" aria-live="polite">0.00%</div>' +
        '<button type="button" class="icon-btn remove-subject-btn" aria-label="Remove subject" title="Remove subject">&times;</button>';

      row.querySelectorAll('input').forEach(function (inp) {
        inp.addEventListener('input', recalculate);
      });
      row.querySelector('.remove-subject-btn').addEventListener('click', function () {
        if (container.children.length > 1) {
          row.remove();
          recalculate();
        }
      });

      container.appendChild(row);
    }

    function recalculate() {
      var target = window.AttendanceValidator.parseNumber(targetInput ? targetInput.value : '75');
      if (target === null || Number.isNaN(target) || target <= 0 || target > 100) {
        errorEl.textContent = 'Target attendance percentage must be between 1 and 100.';
        errorEl.classList.add('visible');
        return;
      }

      var rows = Array.prototype.slice.call(container.querySelectorAll('.subject-row'));
      var subjects = [];
      var hasError = '';

      rows.forEach(function (row, idx) {
        var nameVal = row.querySelector('.sub-name').value.trim() || ('Subject ' + (idx + 1));
        var cRaw = row.querySelector('.sub-conducted').value;
        var aRaw = row.querySelector('.sub-attended').value;
        var pctBadge = row.querySelector('.subject-pct');

        if (cRaw === '' && aRaw === '') {
          pctBadge.textContent = '—';
          return;
        }

        var v = window.AttendanceValidator.validateAttendanceInputs(cRaw, aRaw, target);
        if (!v.valid) {
          hasError = nameVal + ': ' + (v.error || 'Enter both total and attended classes.');
          pctBadge.textContent = 'Err';
          return;
        }

        var subRes = window.AttendanceCalculator.calculateAttendance(v.values.conducted, v.values.attended, target);
        pctBadge.textContent = subRes.percentageFormatted;
        subjects.push({
          name: nameVal,
          conducted: v.values.conducted,
          attended: v.values.attended
        });
      });

      if (hasError) {
        errorEl.textContent = hasError;
        errorEl.classList.add('visible');
        return;
      }

      errorEl.textContent = '';
      errorEl.classList.remove('visible');

      var agg = window.AttendanceCalculator.calculateMultiSubject(subjects, target);
      var o = agg.overall;

      overallPctEl.textContent = o.percentageFormatted;
      overallStatusEl.textContent = o.statusLabel;
      overallStatusEl.className = 'status-pill ' + o.status;
      overallProgressEl.style.width = Math.min(100, o.percentage) + '%';
      overallProgressEl.className = 'progress-fill ' + o.status;
      totalConductedEl.textContent = String(o.conducted);
      totalAttendedEl.textContent = String(o.attended);
      totalMissedEl.textContent = String(o.missed);

      if (o.conducted === 0) {
        overallInsightEl.className = 'result-insight';
        overallInsightEl.textContent = 'Enter class counts for your subjects to compute your combined attendance.';
      } else if (o.status === 'below') {
        overallInsightEl.className = 'result-insight below';
        overallInsightEl.innerHTML = 'Combined attendance is <strong>' + o.percentageFormatted + '</strong>. You need <strong>' + (o.impossibleTarget ? 'more' : o.classesNeeded) + '</strong> consecutive classes across your schedule to reach <strong>' + target + '%</strong>.';
      } else {
        overallInsightEl.className = 'result-insight above';
        overallInsightEl.innerHTML = 'Combined attendance is <strong>' + o.percentageFormatted + '</strong>. You can miss up to <strong>' + o.canMiss + '</strong> classes overall while staying at or above <strong>' + target + '%</strong>.';
      }
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        createRow('', '', '');
      });
    }

    if (targetInput) {
      targetInput.addEventListener('input', recalculate);
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        container.innerHTML = '';
        createRow('Mathematics', 30, 25);
        createRow('Computer Science', 28, 24);
        createRow('Physics', 24, 17);
        if (targetInput) targetInput.value = '75';
        recalculate();
      });
    }

    createRow('Mathematics', 30, 25);
    createRow('Computer Science', 28, 24);
    createRow('Physics', 24, 17);
    recalculate();
  }

  /* ------------------------------------------------------------------------
     Blog Filtering & Search
     ------------------------------------------------------------------------ */
  function initBlogFilters() {
    var grid = document.getElementById('blog-grid');
    if (!grid) return;

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.blog-card'));
    var pills = document.querySelectorAll('.pill-btn[data-category]');
    var searchInput = document.getElementById('blog-search');
    var emptyState = document.getElementById('blog-empty');
    var activeCategory = 'all';

    function filterCards() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var visibleCount = 0;

      cards.forEach(function (card) {
        var cat = card.getAttribute('data-category') || '';
        var text = card.textContent.toLowerCase();
        var matchesCat = activeCategory === 'all' || cat === activeCategory;
        var matchesSearch = !query || text.indexOf(query) !== -1;
        var show = matchesCat && matchesSearch;
        card.style.display = show ? '' : 'none';
        if (show) visibleCount++;
      });

      if (emptyState) {
        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
      }
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeCategory = pill.getAttribute('data-category') || 'all';
        pills.forEach(function (p) { p.classList.remove('active'); });
        pill.classList.add('active');
        filterCards();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', filterCards);
    }
  }

  /* ------------------------------------------------------------------------
     Ensure Google Site Verification Meta Tag on All Pages
     ------------------------------------------------------------------------ */
  function ensureGoogleSiteVerification() {
    if (!document.querySelector('meta[name="google-site-verification"]')) {
      var meta = document.createElement('meta');
      meta.name = 'google-site-verification';
      meta.content = 'n2corRv-g0RD38RV5uMsISOjdjYQF37K0ZfsZ6PvRIM';
      document.head.appendChild(meta);
    }
  }

  /* ------------------------------------------------------------------------
     Initialize on DOMContentLoaded
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', function () {
    ensureGoogleSiteVerification();
    initTheme();
    initNavigation();
    initStandardCalculator();
    initMultiSubjectCalculator();
    initBlogFilters();
  });
})();

