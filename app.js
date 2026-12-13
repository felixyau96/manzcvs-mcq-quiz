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

  function weekTitle(weekId) {
    const id = String(weekId || "").toUpperCase();
    return WEEK_TITLES[id] || id || "Unknown week";
  }
  function weekLabel(weekId) { return weekTitle(weekId); }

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
    (_plan.weeks || []).forEach((w) => {
      if (w.id && w.topic) WEEK_TITLES[w.id] = w.topic;
    });
    return _plan;
  }

  async function loadWeek(weekId) {
    const id = String(weekId || "").toUpperCase();
    if (_weekCache[id]) return _weekCache[id];
    const res = await fetch("data/weeks/" + id + ".json", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load " + id);
    _weekCache[id] = await res.json();
    if (_weekCache[id].topic) WEEK_TITLES[id] = _weekCache[id].topic;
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
        "<p>Membership-level study notes, diagrams, practice questions and a shuffled MCQ bank — built for a busy GP week, readable enough to hand to a fresh graduate.</p>" +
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
      ["Open this week", weekTitle("W11"), "weeks", "W11"],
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
      const t = weekTitle(id);
      const b = (t.match(/B\d+/) || ["Other"])[0];
      (byBlock[b] = byBlock[b] || []).push(id);
    });
    Object.keys(byBlock).forEach((b) => {
      const ids = byBlock[b];
      const btn = el(
        '<button type="button" class="card-link ready"><div class="kicker">' + escapeHtml(b) + '</div><strong>' +
        ids.join(' · ') + '</strong><div class="muted" style="margin-top:.35rem">' +
        escapeHtml(weekTitle(ids[0]).replace(/^B\\d+[^·]*·\\s*/, '')) + '</div></button>'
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
    root.appendChild(el('<p class="footer-note">' + escapeHtml(plan.overview.note) + " · Study material mirrored from Notion for reading; Notion itself was not changed.</p>"));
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
      return "<tr class='" + cls + "'><td>" + escapeHtml(w.id) + "</td><td>" + escapeHtml(w.topic || "") +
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
      navHtml += '<div class="block-label">' + escapeHtml(b) + "</div>";
      byBlock[b].forEach((w) => {
        navHtml += '<button type="button" data-week="' + escapeHtml(w.id) + '"' +
          (w.id === weekId ? ' aria-current="true"' : "") + ">" + escapeHtml(w.id) +
          '<div class="muted" style="font-size:.75rem;font-weight:500">' +
          escapeHtml((w.topic || "").replace(/^B\d+[^·]*·\s*/, "").slice(0, 42)) +
          "</div></button>";
      });
    });

    root.innerHTML =
      '<div class="layout-weeks"><aside class="week-nav"><h3>Weeks</h3>' + navHtml +
      '</aside><div><div id="week-main"><p class="muted">Loading…</p></div></div></div>';

    root.querySelectorAll("button[data-week]").forEach((b) => {
      b.onclick = () => setHash({ top: "weeks", week: b.dataset.week, tab: tab || "notes" });
    });

    const data = await loadWeek(weekId);
    const main = root.querySelector("#week-main");
    const tabs = ["notes","diagrams","videos","practice","quiz"];
    const labels = { notes: "Notes", diagrams: "Diagrams", videos: "Videos", practice: "Practice", quiz: "Quiz" };
    let sub = '<div class="week-header"><h1>' + escapeHtml(weekId) + " · " + escapeHtml(data.topic || weekTitle(weekId)) +
      "</h1><div class='meta'>" + escapeHtml((data.start || "") + (data.end ? " → " + data.end : "")) +
      " · " + (data.mcqCount || 0) + " MCQs</div></div><div class='subtabs'>";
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
      body.innerHTML = '<div class="notes">' +
        (data.briefHtml ? '<div class="callout callout-info">' + data.briefHtml + "</div>" : "") +
        (data.notesHtml || '<p class="muted">No notes for this week.</p>') + "</div>";
    } else if (tab === "diagrams") {
      if (!(data.diagrams || []).length) {
        body.innerHTML = '<p class="muted">No diagrams for this week.</p>';
      } else {
        body.innerHTML = data.diagrams.map((d) =>
          '<figure class="figure"><img src="' + escapeHtml(d.src) + '" alt="' + escapeHtml(d.caption || d.name) +
          '" loading="lazy"/><figcaption>' + escapeHtml(d.caption || d.name) + "</figcaption></figure>"
        ).join("");
      }
    } else if (tab === "videos") {
      if (!(data.videos || []).length) {
        body.innerHTML = '<p class="muted">No videos listed for this week.</p>';
      } else {
        body.innerHTML = '<div class="video-list">' + data.videos.map((v) =>
          '<div class="video-card"><div class="video-badge ' + (v.kind === "link" ? "link" : "") + '">' +
          (v.kind === "link" ? "↗" : "▶") + '</div><div><h3>' + escapeHtml(v.title) +
          '</h3><p><a href="' + escapeHtml(v.url) + '" target="_blank" rel="noopener">' +
          escapeHtml(v.url) + "</a></p></div></div>"
        ).join("") + "</div>";
      }
    } else if (tab === "practice") {
      body.innerHTML = '<div class="notes">' + (data.practiceHtml || '<p class="muted">No practice questions for this week (W01 has MCQs only).</p>') + "</div>";
    } else if (tab === "quiz") {
      setHash({ top: "quiz", week: weekId });
    }
  }

  async function renderQuizzes() {
    const bank = await loadBank();
    await loadPlan();
    const root = $("#panel-quizzes");
    root.innerHTML = '<div class="hero"><h1>MCQ quizzes</h1><p>30 single-best-answer questions per week. Question order and option order shuffle every attempt. Instant feedback. Scores stay in this browser only (<code>localStorage</code> key <code>manzcvs-quiz-attempts</code>).</p></div><div class="grid-cards" id="quiz-grid"></div>';
    const grid = root.querySelector("#quiz-grid");
    weekCounts(bank).forEach((w) => {
      const review = /REVIEW/i.test(w.title || "");
      const b = el(
        '<button type="button" class="card-link ' + (review ? "review" : "ready") + '">' +
        '<div class="kicker">' + escapeHtml(w.id) + (review ? " · review" : "") + "</div>" +
        "<strong>" + escapeHtml(w.title) + '</strong><div class="muted" style="margin-top:.35rem">' +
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
    root.innerHTML = '<div class="card" id="quiz-panel"><p class="muted">Starting…</p></div>';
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
      "</span><span>" + escapeHtml(q.options[L]) + "</span></button>"
    ).join("");
    panel.innerHTML =
      '<div class="progress"><span>Question ' + (q.index + 1) + " of " + q.total +
      "</span><span>" + escapeHtml(weekLabel(quizState.week)) + "</span></div>" +
      '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
      '<div class="qid">' + escapeHtml(q.id) + "</div>" +
      '<p class="stem">' + escapeHtml(q.stem) + "</p>" +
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
      "</strong><div style='margin-top:.35rem'>" + escapeHtml(result.explanation || "") + "</div></div>";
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

  global.ManzQuiz = {
    STORAGE_KEY, WEEKS, WEEK_TITLES, weekTitle, weekLabel, escapeHtml,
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
