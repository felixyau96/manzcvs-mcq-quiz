/* MANZCVS Study + Quiz — client-side GitHub Pages */
(function (global) {
  "use strict";

  const STORAGE_KEY = "manzcvs-quiz-attempts";
  const WEEKS = ["W01","W02","W03","W04","W05","W06","W07","W08","W09","W10","W11"];
  const WEEK_TITLES = {
    W01: "B1 wk1/4 · Fluids, electrolytes, acid–base & clinical pathology",
    W02: "B1 wk2/4 · Fluids, electrolytes, acid–base & clinical pathology",
    W03: "B1 wk3/4 · Fluids, electrolytes, acid–base & clinical pathology",
    W04: "B1 wk4/4 · REVIEW · Fluids, electrolytes, acid–base & clinical pathology",
    W05: "B2 wk1/4 · Renal & urinary",
    W06: "B2 wk2/4 · Renal & urinary",
    W07: "B2 wk3/4 · Renal & urinary",
    W08: "B2 wk4/4 · REVIEW · Renal & urinary",
    W09: "B3 wk1/4 · Endocrine",
    W10: "B3 wk2/4 · Endocrine",
    W11: "B3 wk3/4 · Endocrine"
  };

  // Specific per-week topics for reader-facing titles (internal ids stay W01…)
  const WEEK_SPECIFIC = {
    W01: "Fluid compartments, sodium, potassium, calcium & acid–base",
    W02: "Potassium, calcium–phosphate–magnesium, metabolic alkalosis & mixed disorders",
    W03: "Chemistry panel, anaemia, leukogram, proteins, liver enzymes & urinalysis",
    W04: "REVIEW · Fluids, electrolytes, acid–base & clinical pathology",
    W05: "Azotaemia, AKI vs CKD, IRIS staging & proteinuria",
    W06: "CKD management, hypertension & glomerular disease",
    W07: "Uroliths, feline lower urinary tract disease & canine incontinence",
    W08: "REVIEW · Renal & urinary",
    W09: "Diabetes mellitus in dogs and cats",
    W10: "Hyperadrenocorticism & hypoadrenocorticism",
    W11: "Thyroid, calcium & PTH, and feline hypersomatotropism"
  };

  // One theme hue per study block; shades used inside the block (CSS .theme-B*)
  const BLOCK_THEMES = {
    B1:  { name: "Fluids, electrolytes, acid–base & clinical pathology", hue: "465 C gold" },
    B2:  { name: "Renal & urinary", hue: "Copen Blue" },
    B3:  { name: "Endocrine", hue: "Baked Clay" },
    B4:  { name: "GI & pancreas", hue: "Sycamore" },
    B5:  { name: "Liver & biliary", hue: "Purple Rose" },
    B6:  { name: "Haematology, haemostasis & transfusion", hue: "Spectra Yellow" },
    B7:  { name: "Immune-mediated disease", hue: "7520 C peach" },
    B8:  { name: "Cardiovascular", hue: "7530 C taupe" },
    B9:  { name: "Respiratory", hue: "Slate Gray" },
    B10: { name: "Infectious disease & vaccines", hue: "Black Iris" },
    B11: { name: "Neurology", hue: "465 C gold" },
    B12: { name: "Nutrition, feeding tubes & joint disease", hue: "Copen Blue" },
    B13: { name: "Oncology & reproduction", hue: "Baked Clay" },
    Other: { name: "Light final review", hue: "7530 C taupe" }
  };
  const BLOCK_SHADE_KEYS = ["s1", "s2", "s3", "s4", "s5", "s6"];

  function weekBlockId(weekId) {
    const id = String(weekId || "").toUpperCase();
    const fromPlan = (PLAN_TOPICS.__blocks && PLAN_TOPICS.__blocks[id]) || null;
    if (fromPlan) return fromPlan;
    const topic = planTopic(id);
    const m = String(topic || "").match(/\bB(\d+)\b/i);
    if (m) return "B" + Number(m[1]);
    // Fallbacks by week number while plan loads
    const n = weekNum(id);
    if (n == null) return "Other";
    if (n <= 4) return "B1";
    if (n <= 8) return "B2";
    if (n <= 12) return "B3";
    if (n <= 16) return "B4";
    if (n <= 20) return "B5";
    if (n <= 24) return "B6";
    if (n <= 28) return "B7";
    if (n <= 32) return "B8";
    if (n <= 36) return "B9";
    if (n <= 40) return "B10";
    if (n <= 44) return "B11";
    if (n <= 48) return "B12";
    if (n <= 52) return "B13";
    return "Other";
  }

  function weekTitle(weekId) {
    const id = String(weekId || "").toUpperCase();
    return WEEK_TITLES[id] || id || "Unknown week";
  }
  function weekLabel(weekId) { return weekName(weekId); }

  /* ---------- Display clean-up (presentation only; source data unchanged) ---------- */
  const PLAN_TOPICS = {};
    function rememberPlanTopics(plan) {
    PLAN_TOPICS.__blocks = PLAN_TOPICS.__blocks || {};
    ((plan && plan.weeks) || []).forEach((w) => {
      if (!w || !w.id) return;
      const id = String(w.id).toUpperCase();
      if (w.topic) PLAN_TOPICS[id] = w.topic;
      const bm = String(w.block || w.topic || "").match(/\bB(\d+)\b/i);
      PLAN_TOPICS.__blocks[id] = bm ? ("B" + Number(bm[1])) : "Other";
    });
  }
  function weekNum(weekId) {
    const m = String(weekId || "").match(/W0*(\d+)/i);
    return m ? Number(m[1]) : null;
  }
  function cleanTopic(topic) {
    return String(topic || "")
      .replace(/^B\d+\s+wk\d+\/\d+\s*·\s*/i, "")
      .replace(/^P\d+\s*·\s*/i, "")
      .trim();
  }
  function planTopic(weekId) {
    const id = String(weekId || "").toUpperCase();
    return PLAN_TOPICS[id] || WEEK_TITLES[id] || "";
  }
  // "Week 1 - Fluid compartments, sodium, potassium, calcium & acid–base"
  function weekName(weekId) {
    const id = String(weekId || "").toUpperCase();
    const n = weekNum(id);
    if (n == null) return id || "Unknown week";
    const specific = WEEK_SPECIFIC[id];
    if (specific) return "Week " + n + " - " + specific;
    const t = cleanTopic(planTopic(id));
    return "Week " + n + (t && t !== id ? " - " + t : "");
  }
  function weekShort(weekId) {
    const n = weekNum(weekId);
    return n == null ? String(weekId || "") : "Week " + n;
  }
  function blockName(blockId) {
    const m = String(blockId || "").match(/^B0*(\d+)$/i);
    return m ? "Block " + Number(m[1]) : String(blockId || "");
  }

  // Leftover markdown escapes and the one raw LaTeX formula, fixed for display only.
  function unescapeText(s) {
    let t = String(s == null ? "" : s);
    t = t.replace(/\$\\text\{FW deficit\} = \\text\{TBW\} \\times \\left\(\\frac\{\[\\mathrm\{Na\}\]_\{patient\}\}\{\[\\mathrm\{Na\}\]_\{desired\}\} - 1\\right\)\$/g,
      "FW deficit = TBW × ([Na]patient / [Na]desired − 1)");
    t = t.replace(/\$\\text\{FW deficit\} = \\text\{TBW\} \\times \\left\(\\frac\{\[\\mathrm\{Na\}\]_\{\\text\{patient\}\}\}\{\[\\mathrm\{Na\}\]_\{\\text\{desired\}\}\} - 1\\right\)\$/g,
      "FW deficit = TBW × ([Na]patient / [Na]desired − 1)");
    return t.replace(/\\([[\]<>()_*#])/g, "$1");
  }
  function cleanHtml(html) { return unescapeText(html); }

  // Inline week codes in the published notes ("W05") shown as "Week 5".
  function renameWeekCodesHtml(html) {
    return String(html || "")
      .replace(/\bW(\d\d)\s*([–-])\s*W(\d\d)\b/g, (m, a, dash, b) => "Weeks " + Number(a) + dash + Number(b))
      .replace(/\bW(\d\d)\b(?!-Q\d)/g, (m, d) => "Week " + Number(d));
  }
  function displayHtml(html) { return renameWeekCodesHtml(cleanHtml(html)); }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])
    );
  }

  function fisherYates(seq) {
    const a = seq.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function shuffleOptions(options) {
    const letters = "ABCDE".split("").filter((L) => L in options);
    const items = fisherYates(letters.map((L) => ({ orig: L, text: options[L] })));
    const display = {}; const mapping = {};
    items.forEach((item, i) => {
      const d = "ABCDE"[i];
      display[d] = item.text;
      mapping[d] = item.orig;
    });
    return { display, mapping };
  }

  function nowHktIso() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Hong_Kong",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return get("year")+"-"+get("month")+"-"+get("day")+" "+get("hour")+":"+get("minute")+":"+get("second")+" HKT";
  }

  function loadAttempts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) { return []; }
  }
  function saveAttempts(attempts) { localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts)); }
  function appendAttempt(record) {
    const attempts = loadAttempts();
    attempts.push(record);
    saveAttempts(attempts);
  }

  let _bank = null;
  let _plan = null;
  const _weekCache = {};

  async function loadBank() {
    if (_bank) return _bank;
    const res = await fetch("data/questions.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load questions.json (" + res.status + ")");
    _bank = await res.json();
    // refresh titles from bank weeks if plan later
    return _bank;
  }

  async function loadPlan() {
    if (_plan) return _plan;
    const res = await fetch("data/plan.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load plan.json");
    _plan = await res.json();
    rememberPlanTopics(_plan);
    return _plan;
  }

  async function loadWeek(weekId) {
    const id = String(weekId || "").toUpperCase();
    if (_weekCache[id]) return _weekCache[id];
    const res = await fetch("data/weeks/" + id + ".json", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load " + id);
    _weekCache[id] = await res.json();
    if (_weekCache[id].topic && !PLAN_TOPICS[id]) PLAN_TOPICS[id] = _weekCache[id].topic;
    return _weekCache[id];
  }

  function weekCounts(bank) {
    return WEEKS.map((id) => ({
      id,
      title: weekTitle(id),
      count: Array.isArray(bank[id]) ? bank[id].length : 0,
    }));
  }

  function createAttempt(bank, week) {
    week = String(week || "").toUpperCase();
    const list = bank[week];
    if (!list || !list.length) throw new Error("Unknown week: " + week);
    const byId = {};
    list.forEach((q) => { byId[q.id] = q; });
    const order = fisherYates(list.map((q) => q.id));
    const displayOpts = {}; const optMaps = {};
    order.forEach((qid) => {
      const { display, mapping } = shuffleOptions(byId[qid].options);
      displayOpts[qid] = display; optMaps[qid] = mapping;
    });
    return {
      attemptId: Math.random().toString(16).slice(2, 14),
      week, order, byId, displayOpts, optMaps,
      index: 0, answers: {}, startedAtHKT: nowHktIso(), finished: false,
    };
  }

  function publicQuestion(st) {
    const qid = st.order[st.index];
    const q = st.byId[qid];
    return { id: qid, index: st.index, total: st.order.length, stem: q.stem, options: st.displayOpts[qid] };
  }

  function gradeAnswer(st, choice) {
    choice = String(choice || "").toUpperCase().trim();
    const qid = st.order[st.index];
    if (qid in st.answers) throw new Error("already answered");
    if (!(choice in st.displayOpts[qid])) throw new Error("invalid choice");
    const orig = st.optMaps[qid][choice];
    const correctLetter = st.byId[qid].answer;
    const isCorrect = orig === correctLetter;
    const rev = {};
    Object.keys(st.optMaps[qid]).forEach((d) => { rev[st.optMaps[qid][d]] = d; });
    const correctDisplay = rev[correctLetter];
    st.answers[qid] = { displayChoice: choice, origChoice: orig, correct: isCorrect };
    return {
      questionId: qid, correct: isCorrect, yourChoice: choice, correctChoice: correctDisplay,
      explanation: st.byId[qid].explanation, index: st.index, total: st.order.length,
    };
  }

  function finishAttempt(st) {
    if (st.finished) return null;
    if (Object.keys(st.answers).length < st.order.length) throw new Error("not all questions answered");
    const wrongIds = st.order.filter((qid) => !st.answers[qid].correct);
    const score = st.order.length - wrongIds.length;
    const finishedAtHKT = nowHktIso();
    const record = {
      attemptId: st.attemptId, week: st.week, score, total: st.order.length,
      wrongIds, startedAtHKT: st.startedAtHKT, finishedAtHKT,
    };
    st.finished = true;
    appendAttempt(record);
    return record;
  }

  /* ---------- SPA routing ---------- */
  function parseHash() {
    const raw = (location.hash || "#overview").replace(/^#/, "");
    const parts = raw.split("/").filter(Boolean);
    const top = parts[0] || "overview";
    if (top === "week") {
      return { top: "weeks", week: (parts[1] || "W01").toUpperCase(), tab: parts[2] || "notes" };
    }
    if (top === "quiz" && parts[1]) {
      return { top: "quiz", week: parts[1].toUpperCase(), tab: "quiz" };
    }
    return { top, week: null, tab: null };
  }

  function setHash(route) {
    let h = "#" + route.top;
    if (route.top === "weeks" && route.week) {
      h = "#week/" + route.week + "/" + (route.tab || "notes");
    } else if (route.top === "quiz" && route.week) {
      h = "#quiz/" + route.week;
    }
    if (location.hash !== h) location.hash = h;
    else renderApp();
  }

  let quizState = null;
  let awaitingNext = false;

  function $(sel) { return document.querySelector(sel); }
  function el(html) {
    const d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }

  async function renderApp() {
    const route = parseHash();
    document.querySelectorAll(".tab").forEach((t) => {
      t.setAttribute("aria-selected", t.dataset.route === route.top || (route.top === "quiz" && t.dataset.route === "quizzes") ? "true" : "false");
    });
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    const map = { overview: "panel-overview", plan: "panel-plan", weeks: "panel-weeks", quizzes: "panel-quizzes", history: "panel-history", quiz: "panel-quiz" };
    const panel = document.getElementById(map[route.top] || "panel-overview");
    if (panel) panel.classList.add("active");

    try {
      if (route.top === "overview") await renderOverview();
      else if (route.top === "plan") await renderPlan();
      else if (route.top === "weeks") await renderWeeks(route.week || "W01", route.tab || "notes");
      else if (route.top === "quizzes") await renderQuizzes();
      else if (route.top === "history") renderHistory();
      else if (route.top === "quiz") await renderQuiz(route.week || "W01");
    } catch (err) {
      if (panel) panel.innerHTML = '<div class="card"><p class="muted">Failed to load: ' + escapeHtml(String(err)) + "</p></div>";
    }
  }

  async function renderOverview() {
    const plan = await loadPlan();
    const bank = await loadBank();
    const ready = WEEKS.length;
    const totalQ = WEEKS.reduce((n, w) => n + ((bank[w] || []).length), 0);
    const root = $("#panel-overview");
    root.innerHTML = "";
    root.appendChild(el(
      '<section class="hero">' +
        "<h1>MANZCVS Small Animal Medicine</h1>" +
        "<p>Membership-level study notes with inline diagrams and videos, practice questions and shuffled MCQ quizzes, organised by week.</p>" +
        '<div class="hero-meta">' +
          '<span class="chip accent">' + escapeHtml(plan.overview.sitting) + "</span>" +
          '<span class="chip teal">' + ready + " weeks ready</span>" +
          '<span class="chip violet">' + totalQ + " MCQs</span>" +
          '<span class="chip amber">' + escapeHtml(plan.overview.hoursPerWeek) + " h / week</span>" +
        "</div>" +
      "</section>"
    ));
    const cards = el('<div class="grid-cards"></div>');
    [
      ["Open this week", weekName("W11"), "weeks", "W11"],
      ["Study plan", "All " + (plan.weeks || []).length + " weeks mapped to 2028", "plan", null],
      ["Quiz bank", "Shuffle questions & options · history in this browser", "quizzes", null],
      ["Attempt history", "Scores with Asia/Hong_Kong timestamps", "history", null],
    ].forEach(([kicker, title, top, week]) => {
      const b = el('<button type="button" class="card-link"><div class="kicker">' + escapeHtml(kicker) + "</div><strong>" + escapeHtml(title) + "</strong></button>");
      b.onclick = () => setHash(week ? { top: "weeks", week, tab: "notes" } : { top });
      cards.appendChild(b);
    });
    root.appendChild(cards);

    const blocks = el('<div class="card" style="margin-top:1rem"><h2>Blocks with material</h2><div class="grid-cards" id="ov-blocks"></div></div>');
    root.appendChild(blocks);
    const ov = blocks.querySelector("#ov-blocks");
    const byBlock = {};
    WEEKS.forEach((id) => {
      const pw = (plan.weeks || []).find((w) => w.id === id);
      const b = (pw && pw.block) || ((planTopic(id).match(/B\d+/) || ["Other"])[0]);
      (byBlock[b] = byBlock[b] || []).push(id);
    });
    Object.keys(byBlock).forEach((b) => {
      const ids = byBlock[b];
      const btn = el(
        '<button type="button" class="card-link ready theme-' + escapeHtml(b) + '" data-block="' + escapeHtml(b) + '"><div class="kicker">' + escapeHtml(blockName(b)) + '</div>' +
        '<ul class="block-weeks">' + ids.map((id) => '<li>' + escapeHtml(weekName(id)) + '</li>').join('') + '</ul></button>'
      );
      btn.onclick = () => setHash({ top: "weeks", week: ids[0], tab: "notes" });
      ov.appendChild(btn);
    });

    if (plan.overview.weakTopics && plan.overview.weakTopics.length) {
      root.appendChild(el('<div class="card" style="margin-top:1rem"><h2>Weak topics</h2><ul>' +
        plan.overview.weakTopics.map((t) => "<li>" + escapeHtml(t) + "</li>").join("") + "</ul></div>"));
    } else {
      root.appendChild(el('<div class="card" style="margin-top:1rem"><h2>Weak topics</h2><p class="muted">None tracked yet — misses from quizzes can feed spaced review later.</p></div>'));
    }
    root.appendChild(el('<p class="footer-note">' + escapeHtml(plan.overview.note) + "</p>"));
  }

  async function renderPlan() {
    const plan = await loadPlan();
    const root = $("#panel-plan");
    const rows = (plan.weeks || []).map((w) => {
      const ready = w.hasMaterial;
      const cls = ready ? "has-material" : "";
      const badge = ready ? '<span class="badge badge-ready">Material</span>' : '<span class="badge badge-soon">Planned</span>';
      const open = ready
        ? '<button type="button" class="btn secondary" data-week="' + escapeHtml(w.id) + '" style="padding:.35rem .7rem;font-size:.8rem">Open</button>'
        : "—";
      const planLabel = WEEK_SPECIFIC[String(w.id || "").toUpperCase()] || cleanTopic(w.topic || "");
      const bId = weekBlockId(w.id);
      return "<tr class='" + cls + " theme-" + bId + "' data-block='" + bId + "'><td class='plan-week'>" + escapeHtml(weekShort(w.id)) + "</td><td>" + escapeHtml(planLabel) +
        "</td><td>" + escapeHtml((w.start || "") + (w.end ? " → " + w.end : "")) + "</td><td>" + badge + "</td><td>" + open + "</td></tr>";
    }).join("");
    root.innerHTML =
      '<div class="hero"><h1>Study plan</h1><p>' + escapeHtml(plan.overview.phase1) +
      ". Then " + escapeHtml(plan.overview.phase2) + ". Then " + escapeHtml(plan.overview.phase3) +
      ".</p><p class='muted' style='margin-top:.6rem'>" + escapeHtml(plan.overview.note) + "</p></div>" +
      '<div class="plan-table-wrap"><table class="plan-table"><thead><tr><th>Week</th><th>Topic</th><th>Dates</th><th>Status</th><th></th></tr></thead><tbody>' +
      rows + "</tbody></table></div>";
    root.querySelectorAll("button[data-week]").forEach((b) => {
      b.onclick = () => setHash({ top: "weeks", week: b.dataset.week, tab: "notes" });
    });
  }

  async function renderWeeks(weekId, tab) {
    const plan = await loadPlan();
    const root = $("#panel-weeks");
    const material = (plan.weeks || []).filter((w) => w.hasMaterial);
    const byBlock = {};
    material.forEach((w) => {
      const b = w.block || ((w.topic || "").match(/B\d+/) || ["Other"])[0];
      (byBlock[b] = byBlock[b] || []).push(w);
    });

    let navHtml = "";
    Object.keys(byBlock).forEach((b) => {
      navHtml += '<div class="block-label theme-' + escapeHtml(b) + '" data-block="' + escapeHtml(b) + '">' + escapeHtml(blockName(b)) + "</div>";
      byBlock[b].forEach((w) => {
        navHtml += '<button type="button" class="theme-' + escapeHtml(b) + '" data-block="' + escapeHtml(b) + '" data-week="' + escapeHtml(w.id) + '"' +
          (w.id === weekId ? ' aria-current="true"' : "") + ' title="' + escapeHtml(weekName(w.id)) + '"><span class="nav-week">' + escapeHtml(weekShort(w.id)) + "</span>" +
          (/REVIEW/i.test(w.topic || "") ? '<span class="nav-review">REVIEW</span>' : "") +
          '<div class="muted nav-topic">' +
          escapeHtml((WEEK_SPECIFIC[w.id] || cleanTopic(w.topic || "")).replace(/^REVIEW\s*·\s*/i, "")) +
          "</div></button>";
      });
    });

    const activeBlock = weekBlockId(weekId);
    root.innerHTML =
      '<div class="layout-weeks theme-' + escapeHtml(activeBlock) + '" data-block="' + escapeHtml(activeBlock) + '"><aside class="week-nav"><h3>Weeks</h3>' + navHtml +
      '</aside><div><div id="week-main"><p class="muted">Loading…</p></div></div></div>';

    root.querySelectorAll("button[data-week]").forEach((b) => {
      b.onclick = () => setHash({ top: "weeks", week: b.dataset.week, tab: tab || "notes" });
    });

    const data = await loadWeek(weekId);
    const main = root.querySelector("#week-main");
    const tabs = ["notes","practice","quiz"];
    const labels = { notes: "Notes", practice: "Practice", quiz: "Quiz" };
    // Legacy hashes #…/diagrams and #…/videos open Notes
    if (tab === "diagrams" || tab === "videos") tab = "notes";
    const bId = weekBlockId(weekId);
    let sub = '<div class="week-header theme-' + escapeHtml(bId) + '" data-block="' + escapeHtml(bId) + '"><h1>' + escapeHtml(weekName(weekId)) +
      "</h1><div class='meta'>" + escapeHtml((data.start || "") + (data.end ? " → " + data.end : "")) +
      " · " + (data.mcqCount || 0) + " MCQs</div></div><div class='subtabs theme-" + escapeHtml(bId) + "'>";
    tabs.forEach((t) => {
      sub += '<button type="button" class="subtab" data-tab="' + t + '" aria-selected="' + (t === tab) + '">' + labels[t] + "</button>";
    });
    sub += '</div><div id="week-tab-body"></div>';
    main.innerHTML = sub;
    main.querySelectorAll(".subtab").forEach((b) => {
      b.onclick = () => {
        if (b.dataset.tab === "quiz") setHash({ top: "quiz", week: weekId });
        else setHash({ top: "weeks", week: weekId, tab: b.dataset.tab });
      };
    });

    const body = main.querySelector("#week-tab-body");
    if (tab === "notes") {
      body.innerHTML = "";
      body.appendChild(buildNotes(weekId, data));
    } else if (tab === "practice") {
      if (data.practiceHtml) {
        const pc = el('<div class="notes practice-notes">' + displayHtml(data.practiceHtml) + "</div>");
        foldInlineAnswers(pc);
        body.innerHTML = "";
        body.appendChild(pc);
      } else {
        body.innerHTML = '<div class="notes"><p class="muted">No practice questions for ' + escapeHtml(weekShort(weekId)) + (weekId === "W01" ? " (MCQs only)" : "") + ".</p></div>";
      }
    } else if (tab === "quiz") {
      setHash({ top: "quiz", week: weekId });
    }
  }

  async function renderQuizzes() {
    const bank = await loadBank();
    await loadPlan();
    const root = $("#panel-quizzes");
    root.innerHTML = '<div class="hero"><h1>MCQ quizzes</h1><p>30 single-best-answer questions per week. Question order and option order shuffle every attempt. Instant feedback. Scores stay in this browser only.</p></div><div class="grid-cards" id="quiz-grid"></div>';
    const grid = root.querySelector("#quiz-grid");
    weekCounts(bank).forEach((w) => {
      const review = /REVIEW/i.test(w.title || "");
      const bId = weekBlockId(w.id);
      const b = el(
        '<button type="button" class="card-link ' + (review ? "review" : "ready") + ' theme-' + bId + '" data-block="' + bId + '">' +
        '<div class="kicker">' + escapeHtml(weekShort(w.id)) + (review ? " · review" : "") + "</div>" +
        "<strong>" + escapeHtml(weekName(w.id)) + '</strong><div class="muted" style="margin-top:.35rem">' +
        w.count + " questions</div></button>"
      );
      b.onclick = () => setHash({ top: "quiz", week: w.id });
      grid.appendChild(b);
    });
  }

  function renderHistory() {
    const root = $("#panel-history");
    const attempts = loadAttempts().slice().sort((a, b) =>
      String(b.finishedAtHKT || "").localeCompare(String(a.finishedAtHKT || ""))
    );
    if (!attempts.length) {
      root.innerHTML = '<div class="card"><h2>Attempt history</h2><p class="empty">No attempts yet. <a href="#quizzes">Start a quiz</a>.</p><p class="muted">Times shown in Asia/Hong_Kong. Clearing site data removes history.</p></div>';
      return;
    }
    const rows = attempts.map((a) => {
      const wrong = (a.wrongIds || []).join(", ") || "—";
      return "<tr><td>" + escapeHtml(a.finishedAtHKT || "") + "</td><td>" + escapeHtml(weekLabel(a.week)) +
        "</td><td><strong>" + a.score + "/" + a.total + '</strong></td><td class="muted" style="max-width:260px;word-break:break-word">' +
        escapeHtml(wrong) + '</td><td><button type="button" class="btn secondary" data-week="' +
        escapeHtml(a.week) + '" style="padding:.35rem .7rem;font-size:.8rem">Redo</button></td></tr>';
    }).join("");
    root.innerHTML = '<div class="card"><h2>Attempt history</h2><p class="muted">Times shown in Asia/Hong_Kong. History is stored in this browser only.</p>' +
      '<div style="overflow-x:auto"><table class="hist-table"><thead><tr><th>Finished</th><th>Week</th><th>Score</th><th>Missed</th><th></th></tr></thead><tbody>' +
      rows + "</tbody></table></div></div>";
    root.querySelectorAll("button[data-week]").forEach((b) => {
      b.onclick = () => setHash({ top: "quiz", week: b.dataset.week });
    });
  }

  async function renderQuiz(week) {
    const root = $("#panel-quiz");
    const qb = weekBlockId(week);
    root.innerHTML = '<div class="card theme-' + qb + '" data-block="' + qb + '" id="quiz-panel"><p class="muted">Starting…</p></div>';
    const bank = await loadBank();
    await loadPlan();
    quizState = createAttempt(bank, week);
    awaitingNext = false;
    paintQuestion();
  }

  function paintQuestion() {
    const panel = $("#quiz-panel");
    if (!panel || !quizState) return;
    const q = publicQuestion(quizState);
    const pct = (q.index / q.total) * 100;
    const opts = Object.keys(q.options).sort().map((L) =>
      '<button type="button" class="opt" data-choice="' + L + '"><span class="letter">' + L +
      "</span><span>" + escapeHtml(unescapeText(q.options[L])) + "</span></button>"
    ).join("");
    panel.innerHTML =
      '<div class="progress"><span>Question ' + (q.index + 1) + " of " + q.total +
      "</span><span>" + escapeHtml(weekLabel(quizState.week)) + "</span></div>" +
      '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
      '<div class="qid">' + escapeHtml(q.id) + "</div>" +
      '<p class="stem">' + escapeHtml(unescapeText(q.stem)) + "</p>" +
      '<div class="options" id="opts">' + opts + '</div><div id="fb"></div>' +
      '<div class="actions" id="actions" hidden><button type="button" class="btn" id="nextBtn">Next</button></div>' +
      '<p class="muted" style="margin-top:1rem"><a href="#week/' + quizState.week + '/notes">← Back to notes</a> · <a href="#quizzes">All quizzes</a></p>';

    panel.querySelectorAll(".opt").forEach((btn) => {
      btn.onclick = () => onChoose(btn.dataset.choice);
    });
  }

  function onChoose(choice) {
    if (awaitingNext || !quizState) return;
    let result;
    try { result = gradeAnswer(quizState, choice); }
    catch (_) { return; }
    awaitingNext = true;
    const panel = $("#quiz-panel");
    panel.querySelectorAll(".opt").forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.choice === result.correctChoice) btn.classList.add("correct");
      if (btn.dataset.choice === result.yourChoice && !result.correct) btn.classList.add("wrong");
    });
    const fb = panel.querySelector("#fb");
    fb.innerHTML = '<div class="feedback ' + (result.correct ? "ok" : "bad") + '"><strong>' +
      (result.correct ? "Correct" : "Not quite — answer " + result.correctChoice) +
      "</strong><div style='margin-top:.35rem'>" + escapeHtml(unescapeText(result.explanation || "")) + "</div></div>";
    const actions = panel.querySelector("#actions");
    actions.hidden = false;
    const nextBtn = panel.querySelector("#nextBtn");
    const last = result.index + 1 >= result.total;
    nextBtn.textContent = last ? "See score" : "Next";
    nextBtn.onclick = () => {
      if (last) {
        const record = finishAttempt(quizState);
        showScore(record);
      } else {
        quizState.index += 1;
        awaitingNext = false;
        paintQuestion();
      }
    };
  }

  function showScore(record) {
    const panel = $("#quiz-panel");
    const pct = Math.round((record.score / record.total) * 100);
    panel.innerHTML =
      '<h2 style="margin-top:0">Score · ' + escapeHtml(weekLabel(record.week)) + "</h2>" +
      "<p style='font-size:1.6rem;font-weight:800;margin:.3rem 0'>" + record.score + " / " + record.total +
      " <span class='muted' style='font-size:1rem'>(" + pct + "%)</span></p>" +
      "<p class='muted'>Finished " + escapeHtml(record.finishedAtHKT) + "</p>" +
      (record.wrongIds && record.wrongIds.length
        ? "<p><strong>Missed:</strong> " + escapeHtml(record.wrongIds.join(", ")) + "</p>"
        : "<p class='muted'>No misses — nice.</p>") +
      '<div class="actions">' +
        '<button type="button" class="btn" id="redo">Redo week</button>' +
        '<button type="button" class="btn secondary" id="toHist">History</button>' +
        '<button type="button" class="btn secondary" id="toNotes">Notes</button>' +
      "</div>";
    panel.querySelector("#redo").onclick = () => setHash({ top: "quiz", week: record.week });
    panel.querySelector("#toHist").onclick = () => setHash({ top: "history" });
    panel.querySelector("#toNotes").onclick = () => setHash({ top: "weeks", week: record.week, tab: "notes" });
  }

  function bindChrome() {
    document.querySelectorAll(".tab").forEach((t) => {
      t.onclick = () => setHash({ top: t.dataset.route });
    });
    window.addEventListener("hashchange", () => { renderApp(); });
  }


  /* ---------- Interactive notes ---------- */
  const READ_KEY = "manzcvs-notes-read";
  const NOTE_COLOURS = BLOCK_SHADE_KEYS.slice(); // shades of the active block theme

  function loadRead() {
    try {
      const p = JSON.parse(localStorage.getItem(READ_KEY) || "{}");
      return p && typeof p === "object" && !Array.isArray(p) ? p : {};
    } catch (_) { return {}; }
  }
  function readSet(weekId) {
    const all = loadRead();
    return new Set(Array.isArray(all[weekId]) ? all[weekId] : []);
  }
  function saveReadSet(weekId, set) {
    const all = loadRead();
    all[weekId] = Array.from(set);
    try { localStorage.setItem(READ_KEY, JSON.stringify(all)); } catch (_) {}
  }

  function headingText(h) { return (h.textContent || "").replace(/\s+/g, " ").trim(); }
  function isTrapTitle(t) { return /exam traps/i.test(t); }
  function isSourcesTitle(t) { return /^sources\b/i.test(t) || /sources (lean|to lean)/i.test(t); }
  function isHowToTitle(t) { return /^how to use/i.test(t); }

  function chipLabel(title, idx) {
    const t = title.replace(/\s+/g, " ").trim();
    if (isTrapTitle(t)) return "Exam traps";
    if (isSourcesTitle(t)) return "Sources";
    if (isHowToTitle(t)) return "How to use";
    const m = t.match(/^(?:Section\s+)?([A-L]|\d{1,2})\s*[.·:—-]\s*/);
    if (m) return m[1];
    return String(idx + 1);
  }

  // Split traps into cards without changing any words.
  function trapCardsFrom(sectionBody) {
    const cards = [];
    const numbered = Array.from(sectionBody.querySelectorAll(":scope > .callout")).find((c) => /<b>\s*\d+\.\s*<\/b>/.test(c.innerHTML));
    const lists = numbered ? [] : sectionBody.querySelectorAll(":scope > ol, :scope > ul");
    if (lists.length) {
      lists.forEach((l) => Array.from(l.children).forEach((li) => { if (li.tagName === "LI") cards.push(li.innerHTML); }));
      return { cards, source: Array.from(lists) };
    }
    const callouts = Array.from(sectionBody.querySelectorAll(":scope > .callout"));
    for (const c of callouts) {
      const html = c.innerHTML;
      if (/<b>\s*\d+\.\s*<\/b>/.test(html)) {
        html.split(/<br\s*\/?>\s*<br\s*\/?>/i).forEach((part) => {
          const p = part.replace(/^\s*<b>\s*\d+\.\s*<\/b>\s*/i, "").trim();
          if (p) cards.push(p);
        });
        return { cards, source: [c] };
      }
    }
    return { cards: [], source: [] };
  }

  function trapCalloutToCards(callout) {
    // W02/W03 end with a callout "<b>Exam traps:</b> a · b · c"
    const html = callout.innerHTML;
    const m = html.match(/^\s*<b>\s*Exam traps:\s*<\/b>\s*/i);
    if (!m) return null;
    const rest = html.slice(m[0].length);
    const parts = rest.split(/\s+·\s+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length < 2) return null;
    return parts;
  }

  function buildTrapGrid(items, numbered) {
    const grid = document.createElement("div");
    grid.className = "trap-grid";
    items.forEach((html, i) => {
      const card = document.createElement("div");
      card.className = "trap-card";
      card.innerHTML = '<span class="trap-num">' + (i + 1) + '</span><div class="trap-text">' + html + "</div>";
      grid.appendChild(card);
    });
    return grid;
  }


  /* Map each diagram to the note section title it illustrates (regex on heading text). */
  const DIAGRAM_PLACEMENT = {
    W01: [
      { src: "assets/W01/01-fluid-compartments.png", match: /body-fluid compartments|matching the fluid/i },
      { src: "assets/W01/02-hyponatraemia.png", match: /hyponatraemia/i },
      { src: "assets/W01/water-balance.png", match: /hypernatraemia|free-water/i },
      { src: "assets/W01/03-acid-base.png", match: /acid.?base.*simple read|^acid.?base/i },
      { src: "assets/W01/anion-gap.png", match: /anion gap/i },
      { src: "assets/W01/04-azotaemia-usg.png", match: /azotaemia|usg/i }
    ],
    W02: [
      { src: "assets/W02/01-hyperkalemia-priorities.png", match: /potassium/i },
      { src: "assets/W02/02-hypercalcemia-workup.png", match: /calcium|phosphate|magnesium/i },
      { src: "assets/W02/03-metabolic-alkalosis.png", match: /metabolic alkalosis|mixed disorder/i }
    ],
    W03: [
      { src: "assets/W03/02-chem-panel-map.png", match: /chemistry panel|systematic approach/i },
      { src: "assets/W03/01-anaemia-regen-vs-nonregen.png", match: /anaemia/i },
      { src: "assets/W03/03-protein-ag-grid.png", match: /protein|a:g|a\/g/i },
      { src: "assets/W03/04-leukogram-patterns.png", match: /leukogram/i }
    ],
    W04: [
      { src: "assets/W04/01-block1-integration.jpg", match: /how to use this review/i },
      { src: "assets/W04/02-sodium-framework.jpg", match: /sodium|free water/i },
      { src: "assets/W04/04-darrow-yannet.png", match: /fluids|volume/i },
      { src: "assets/W04/03-acidbase-steps.jpg", match: /acid.?base/i },
      { src: "assets/W04/05-acidbase-nomogram.png", match: /acid.?base/i }
    ],
    W05: [
      { src: "assets/W05/04-nephron-wikimedia.png", match: /functional anatomy/i },
      { src: "assets/W05/01-azotaemia-fork.jpg", match: /azotaemia fork/i },
      { src: "assets/W05/02-aki-vs-ckd.jpg", match: /aki vs ckd/i },
      { src: "assets/W05/03-iris-axes.jpg", match: /iris ckd staging|iris/i }
    ],
    W06: [
      { src: "assets/W06/01-ckd-management.jpg", match: /ckd management/i },
      { src: "assets/W06/03-hypertension.jpg", match: /hypertension/i },
      { src: "assets/W06/02-pln-workup.jpg", match: /glomerular|pln|nephrotic/i }
    ],
    W07: [
      { src: "assets/W07/01-urolith-decision.jpg", match: /urolith/i },
      { src: "assets/W07/02-feline-luts.jpg", match: /feline lut|fic|urethral obstruction/i },
      { src: "assets/W07/03-incontinence-storage-voiding.jpg", match: /incontinence/i }
    ],
    W08: [
      { src: "assets/W08/01-block2-map.jpg", match: /how to use this review/i },
      { src: "assets/W08/02-emergencies.jpg", match: /aki vs ckd|azotaemia fork/i },
      { src: "assets/W08/03-exam-traps.jpg", match: /exam traps/i }
    ],
    W09: [
      { src: "assets/W09/01-dog-vs-cat-fork.jpg", match: /pathophysiology|do not treat the cat/i },
      { src: "assets/W09/03-insulin-start.jpg", match: /insulin/i },
      { src: "assets/W09/02-sglt2-edka.jpg", match: /treatment fork|sglt2|dka/i }
    ],
    W10: [
      { src: "assets/W10/01-hac-testing.jpg", match: /screening|lddst|when to test/i },
      { src: "assets/W10/02-trilostane.jpg", match: /treatment of canine hac/i },
      { src: "assets/W10/03-addison.jpg", match: /hypoadrenocorticism|addison/i }
    ],
    W11: [
      { src: "assets/W11/01-thyroid.png", match: /hypothyroid|hyperthyroid/i },
      { src: "assets/W11/02-calcium-pth.png", match: /calcium and pth/i },
      { src: "assets/W11/03-hst-pituitary.png", match: /hypersomatotropism|pituitary/i }
    ]
  };


  const VIDEO_PLACEMENT = {
    W01: [
      { match: /acid.?base|anion gap/i, pick: /acid-base|stewart|quantitative/i },
      { match: /hypernatraemia|free-water/i, pick: /hypernatrem/i },
      { match: /hypokalaemia|hyperkalaemia|potassium/i, pick: /potassium/i }
    ],
    W02: [
      { match: /potassium/i, pick: /potassium|congestive/i },
      { match: /calcium|phosphate|magnesium/i, pick: /hypercalcaem|hypercalcem/i },
      { match: /metabolic alkalosis|mixed|clin path/i, pick: /insulin CRI|ketoacidosis|dka/i }
    ],
    W03: [
      { match: /chemistry panel|systematic approach/i, pick: /biochemical|chemistry/i },
      { match: /anaemia|leukogram/i, pick: /hemogram|haemogram|hematology|haematology/i },
      { match: /anaemia|rbc|morpholog/i, pick: /rbc|morpholog/i }
    ],
    W04: [
      { match: /acid.?base/i, pick: /acid-base|acid base/i },
      { match: /how to use this review|fluids|volume/i, pick: /principles/i },
      { match: /clin path|integration/i, pick: /disturbance|diagnosis/i }
    ],
    W05: [
      { match: /ua for kidney|urinalysis/i, pick: /urinalysis|urine/i },
      { match: /iris|ckd staging/i, pick: /iris|ckd/i },
      { match: /aki vs ckd|aki recognition/i, pick: /iris staging|grading of aki/i }
    ],
    W06: [
      { match: /hypertension/i, pick: /hypertension|blood pressure/i }
    ],
    W07: [
      { match: /feline lut|fic|urethral/i, pick: /fic|flutd|cats with fic/i },
      { match: /urolith/i, pick: /urolith/i },
      { match: /incontinence/i, pick: /incontinence/i }
    ],
    W08: [
      { match: /aki vs ckd|azotaemia/i, pick: /acute kidney|aki/i },
      { match: /proteinuria|pln|glomerular/i, pick: /proteinuria/i },
      { match: /hypertension/i, pick: /hypertension|treatment of hypertension/i }
    ],
    W09: [
      { match: /pathophysiology|treatment fork|insulin|sglt2|dka|remission/i, pick: /feline diabetes|diabetes/i }
    ],
    W10: [
      { match: /hac|cushing|screening|trilostane|when to test/i, pick: /cushing|hac|trilostane|hypercortisol/i }
    ],
    W11: [
      { match: /hypothyroid|hyperthyroid|thyroid/i, pick: /thyroid|hypothyroid|hyperthyroid/i },
      { match: /hypersomatotropism|pituitary|acromegaly/i, pick: /acromegaly|hst|hypersomat/i }
    ]
  };

  function isRealYoutubeId(id) {
    return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);
  }

  function videosForSection(weekId, title, data, used) {
    const rules = VIDEO_PLACEMENT[weekId] || [];
    const vids = data.videos || [];
    const out = [];
    rules.forEach((rule) => {
      if (!rule.match.test(title)) return;
      vids.forEach((v, idx) => {
        const key = "v:" + (v.id || v.url || idx);
        if (used.has(key)) return;
        const blob = ((v.title || "") + " " + (v.url || "")).toLowerCase();
        if (rule.pick.test(blob)) {
          used.add(key);
          out.push(v);
        }
      });
    });
    return out;
  }

  function appendInlineVideos(bodyEl, weekId, title, data, used) {
    const vids = videosForSection(weekId, title, data, used);
    if (!vids.length) return;
    const foot = bodyEl.querySelector(".note-card-foot");
    vids.forEach((v) => {
      const wrap = document.createElement("div");
      wrap.className = "media-embed";
      const titleHtml = escapeHtml(displayHtml(v.title || "Video"));
      if (v.kind !== "link" && isRealYoutubeId(v.id)) {
        wrap.innerHTML =
          '<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/' + escapeHtml(v.id) +
          '" title="' + titleHtml + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>' +
          '<p class="media-caption">' + titleHtml + "</p>";
      } else {
        const badge = v.kind === "link" ? "Resource" : "Video link";
        wrap.innerHTML =
          '<div class="media-link-card"><span class="media-badge">' + badge + "</span><div><strong>" + titleHtml +
          '</strong><p><a href="' + escapeHtml(v.url || "#") + '" target="_blank" rel="noopener">' +
          escapeHtml(v.url || "") + "</a></p></div></div>";
      }
      if (foot) bodyEl.insertBefore(wrap, foot);
      else bodyEl.appendChild(wrap);
    });
  }

  function figuresForSection(weekId, title, used) {
    const rules = DIAGRAM_PLACEMENT[weekId] || [];
    const out = [];
    rules.forEach((rule, idx) => {
      const key = rule.src;
      if (used.has(key)) return;
      if (rule.match.test(title)) {
        used.add(key);
        out.push(rule.src);
      }
    });
    return out;
  }

  function appendInlineFigures(bodyEl, weekId, title, data, used) {
    const srcs = figuresForSection(weekId, title, used);
    if (!srcs.length) return;
    const bySrc = {};
    (data.diagrams || []).forEach((d) => { bySrc[d.src] = d; });
    srcs.forEach((src) => {
      const d = bySrc[src];
      if (!d) return;
      const fig = document.createElement("figure");
      fig.className = "figure figure-inline";
      fig.innerHTML = '<img src="' + escapeHtml(d.src) + '" alt="' + escapeHtml(displayHtml(d.caption || d.name || "")) +
        '" loading="lazy"/><figcaption>' + escapeHtml(displayHtml(d.caption || d.name || "")) + "</figcaption>";
      // insert after any leading intro paragraph, before the foot
      const foot = bodyEl.querySelector(".note-card-foot");
      if (foot) bodyEl.insertBefore(fig, foot);
      else bodyEl.appendChild(fig);
    });
  }

  function buildNotes(weekId, data) {
    const wrap = document.createElement("div");
    const notesBlock = weekBlockId(weekId);
    wrap.className = "notes notes-interactive theme-" + notesBlock;
    wrap.dataset.block = notesBlock;
    const brief = document.createElement("div");
    if (data.briefHtml) {
      brief.className = "brief-block";
      brief.innerHTML = '<div class="callout callout-info">' + displayHtml(data.briefHtml) + "</div>";
      // briefHtml may already contain its own callout wrapper; avoid nested duplicate styling issues
      const inner = brief.querySelector(".callout.callout-info > .callout");
      if (inner && brief.querySelectorAll(".callout.callout-info > *").length === 1) brief.innerHTML = displayHtml(data.briefHtml);
      const bd = document.createElement("details");
      bd.className = "brief-details";
      bd.innerHTML = '<summary><span class="brief-kicker">Week brief</span><span class="brief-hint">foci, reading, workload, units</span></summary>';
      while (brief.firstChild) bd.appendChild(brief.firstChild);
      wrap.appendChild(bd);
    }
    const src = document.createElement("div");
    src.innerHTML = displayHtml(data.notesHtml || "");
    if (!data.notesHtml) {
      wrap.appendChild(el('<p class="muted">No notes for this week.</p>'));
      return wrap;
    }

    const kids = Array.from(src.childNodes);
    const hasH2 = kids.some((n) => n.nodeType === 1 && n.tagName === "H2");
    const level = hasH2 ? "H2" : "H3";
    const intro = [];
    const sections = [];
    kids.forEach((n) => {
      if (n.nodeType === 1 && n.tagName === level) {
        sections.push({ title: headingText(n), heading: n, nodes: [] });
      } else if (sections.length) {
        sections[sections.length - 1].nodes.push(n);
      } else {
        intro.push(n);
      }
    });

    if (intro.length) {
      const introBox = document.createElement("div");
      introBox.className = "notes-intro";
      intro.forEach((n) => introBox.appendChild(n));
      // drop a trailing <hr> separator
      while (introBox.lastElementChild && (introBox.lastElementChild.tagName === "HR" || !(introBox.lastElementChild.textContent || "").trim() && !introBox.lastElementChild.querySelector("img"))) {
        if (introBox.lastElementChild.tagName !== "HR") break;
        introBox.removeChild(introBox.lastElementChild);
      }
      wrap.appendChild(introBox);
    }

    if (!sections.length) {
      wrap.appendChild(src);
      return wrap;
    }

    // Toolbar: chips + progress + open/close all
    const toolbar = document.createElement("div");
    toolbar.className = "notes-toolbar";
    const chips = document.createElement("div");
    chips.className = "section-chips";
    chips.setAttribute("aria-label", "Note sections");
    const meta = document.createElement("div");
    meta.className = "notes-progress";
    toolbar.appendChild(chips);
    toolbar.appendChild(meta);
    wrap.appendChild(toolbar);

    const read = readSet(weekId);
    const cards = [];
    const usedFigures = new Set();
    const usedVideos = new Set();
    let teachingOpened = false;
    let colourIdx = 0;

    sections.forEach((s, i) => {
      const trap = isTrapTitle(s.title);
      const sources = isSourcesTitle(s.title);
      const howto = isHowToTitle(s.title);
      const kind = trap ? "traps" : sources ? "sources" : howto ? "howto" : "teach";
      const det = document.createElement("details");
      det.className = "note-card kind-" + kind + (kind === "teach" ? " c-" + NOTE_COLOURS[colourIdx++ % NOTE_COLOURS.length] : "");
      det.id = "sec-" + weekId + "-" + i;
      det.dataset.sec = String(i);
      if (kind === "teach" && !teachingOpened) { det.open = true; teachingOpened = true; }

      const sum = document.createElement("summary");
      const badge = chipLabel(s.title, i);
      sum.innerHTML = '<span class="sec-badge">' + escapeHtml(kind === "teach" || /^\d+$/.test(badge) || /^[A-L]$/.test(badge) ? badge : (trap ? "!" : sources ? "§" : "i")) + "</span>" +
        '<span class="sec-title">' + escapeHtml(s.title) + "</span>" +
        '<span class="sec-chev" aria-hidden="true"></span>';
      det.appendChild(sum);

      const bodyEl = document.createElement("div");
      bodyEl.className = "note-card-body";
      s.nodes.forEach((n) => bodyEl.appendChild(n));
      // remove leading/trailing hr
      while (bodyEl.firstElementChild && bodyEl.firstElementChild.tagName === "HR") bodyEl.removeChild(bodyEl.firstElementChild);
      while (bodyEl.lastElementChild && bodyEl.lastElementChild.tagName === "HR") bodyEl.removeChild(bodyEl.lastElementChild);

      if (trap) {
        const { cards: items, source } = trapCardsFrom(bodyEl);
        if (items.length) {
          const grid = buildTrapGrid(items);
          source[0].replaceWith(grid);
          source.slice(1).forEach((x) => x.remove());
        }
      }
      // trailing exam-traps callout inside last teaching section (W02, W03)
      Array.from(bodyEl.querySelectorAll(".callout")).forEach((c) => {
        const parts = trapCalloutToCards(c);
        if (!parts) return;
        const box = document.createElement("div");
        box.className = "trap-inline";
        box.innerHTML = '<div class="trap-inline-title">Exam traps</div>';
        box.appendChild(buildTrapGrid(parts));
        c.replaceWith(box);
      });

      appendInlineFigures(bodyEl, weekId, s.title, data, usedFigures);
      appendInlineVideos(bodyEl, weekId, s.title, data, usedVideos);

      const foot = document.createElement("div");
      foot.className = "note-card-foot";
      const key = weekId + ":" + i + ":" + s.title.slice(0, 60);
      det.dataset.key = key;
      foot.innerHTML = '<label class="read-toggle"><input type="checkbox"' + (read.has(key) ? " checked" : "") + ' /> <span>Mark section read</span></label>' +
        (i < sections.length - 1 ? '<button type="button" class="next-sec">Next section ↓</button>' : "");
      bodyEl.appendChild(foot);
      det.appendChild(bodyEl);
      if (read.has(key)) det.classList.add("is-read");
      wrap.appendChild(det);
      cards.push(det);

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "section-chip kind-" + kind;
      chip.textContent = badge;
      chip.title = s.title;
      chip.setAttribute("aria-label", s.title);
      chip.dataset.target = det.id;
      chips.appendChild(chip);
    });

    meta.innerHTML =
      '<div class="progress-line"><span class="read-count"></span>' +
      '<span class="notes-actions"><button type="button" class="mini-btn" data-act="open">Open all</button>' +
      '<button type="button" class="mini-btn" data-act="close">Close all</button></span></div>' +
      '<div class="bar read-bar"><span></span></div>';

    function refreshProgress() {
      const r = readSet(weekId);
      let n = 0;
      cards.forEach((d, i) => {
        const done = r.has(d.dataset.key);
        d.classList.toggle("is-read", done);
        chips.children[i].classList.toggle("is-read", done);
        if (done) n++;
      });
      meta.querySelector(".read-count").textContent = "Sections read: " + n + " / " + cards.length;
      meta.querySelector(".read-bar > span").style.width = (cards.length ? (n / cards.length) * 100 : 0) + "%";
    }

    function stickyOffset() {
      const tb = document.querySelector(".topbar");
      return (tb ? tb.getBoundingClientRect().height : 0) + 8;
    }
    function scrollToCard(d) {
      const y = d.getBoundingClientRect().top + window.scrollY - stickyOffset();
      window.scrollTo({ top: y, behavior: "smooth" });
    }

    chips.addEventListener("click", (e) => {
      const b = e.target.closest(".section-chip");
      if (!b) return;
      const d = document.getElementById(b.dataset.target);
      if (!d) return;
      d.open = true;
      scrollToCard(d);
    });
    meta.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      cards.forEach((d) => { d.open = b.dataset.act === "open"; });
    });
    wrap.addEventListener("change", (e) => {
      const inp = e.target;
      if (!(inp instanceof HTMLInputElement) || !inp.closest(".read-toggle")) return;
      const d = inp.closest(".note-card");
      const r = readSet(weekId);
      if (inp.checked) r.add(d.dataset.key); else r.delete(d.dataset.key);
      saveReadSet(weekId, r);
      refreshProgress();
    });
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest(".next-sec");
      if (!b) return;
      const d = b.closest(".note-card");
      const idx = cards.indexOf(d);
      const nx = cards[idx + 1];
      if (nx) { nx.open = true; scrollToCard(nx); }
    });
    // Leftover videos not matched to a section — still show in Notes
    const leftoverVids = (data.videos || []).filter((v, idx) => !usedVideos.has("v:" + (v.id || v.url || idx)));
    if (leftoverVids.length) {
      const box = document.createElement("details");
      box.className = "note-card kind-howto";
      box.open = false;
      box.innerHTML = '<summary><span class="sec-badge">▶</span><span class="sec-title">More videos & links</span><span class="sec-chev" aria-hidden="true"></span></summary>';
      const bodyEl = document.createElement("div");
      bodyEl.className = "note-card-body";
      leftoverVids.forEach((v) => {
        usedVideos.add("v:" + (v.id || v.url));
        const tmp = document.createElement("div");
        appendInlineVideos(tmp, weekId, "__leftover__", { videos: [v] }, new Set());
        // force-add by direct render
        const titleHtml = escapeHtml(displayHtml(v.title || "Video"));
        const wrap = document.createElement("div");
        wrap.className = "media-embed";
        if (v.kind !== "link" && isRealYoutubeId(v.id)) {
          wrap.innerHTML = '<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/' + escapeHtml(v.id) +
            '" title="' + titleHtml + '" loading="lazy" allowfullscreen></iframe></div><p class="media-caption">' + titleHtml + "</p>";
        } else {
          wrap.innerHTML = '<div class="media-link-card"><span class="media-badge">' + (v.kind === "link" ? "Resource" : "Video link") +
            '</span><div><strong>' + titleHtml + '</strong><p><a href="' + escapeHtml(v.url || "#") + '" target="_blank" rel="noopener">' +
            escapeHtml(v.url || "") + "</a></p></div></div>";
        }
        bodyEl.appendChild(wrap);
      });
      box.appendChild(bodyEl);
      wrap.appendChild(box);
    }
    /* leftover media */
    refreshProgress();
    return wrap;
  }

  // Practice answers written inline ("Answer:") become tap-to-reveal toggles, same words.
  function foldInlineAnswers(container) {
    if (container.querySelector("details")) return;
    const ps = Array.from(container.querySelectorAll("p"));
    ps.forEach((p) => {
      const first = p.firstElementChild;
      if (!first || first.tagName !== "B" || !/^Answer:?$/i.test((first.textContent || "").trim())) return;
      const det = document.createElement("details");
      det.className = "reveal";
      const sum = document.createElement("summary");
      sum.textContent = "Model answer";
      const bodyEl = document.createElement("div");
      bodyEl.className = "reveal-body";
      const clone = p.cloneNode(true);
      clone.removeChild(clone.firstElementChild);
      if (clone.firstChild && clone.firstChild.nodeType === 3) clone.firstChild.nodeValue = clone.firstChild.nodeValue.replace(/^\s+/, "");
      bodyEl.appendChild(clone);
      det.appendChild(sum);
      det.appendChild(bodyEl);
      p.replaceWith(det);
    });
  }

  global.ManzQuiz = {
    STORAGE_KEY, WEEKS, WEEK_TITLES, WEEK_SPECIFIC, BLOCK_THEMES, weekBlockId, weekTitle, weekLabel, weekName, weekShort, escapeHtml,
    fisherYates, shuffleOptions, nowHktIso, loadAttempts, saveAttempts, appendAttempt,
    loadBank, loadPlan, loadWeek, weekCounts, createAttempt, publicQuestion, gradeAnswer, finishAttempt,
    renderApp, bindChrome, setHash, parseHash,
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("panel-overview")) return; // standalone quiz/history pages
    bindChrome();
    if (!location.hash) location.hash = "#overview";
    else renderApp();
  });
})(typeof window !== "undefined" ? window : globalThis);
