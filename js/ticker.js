/*
 * Live score ticker. Renders into <div id="ticker">.
 * Data: MFL liveScoring + league (names/icons), schedule as a pre-week fallback.
 * Fails silently: if anything goes wrong the ticker just stays hidden.
 */
(function () {
  "use strict";
  function start() {
    var LG = window.LG;
    var host = document.getElementById("ticker");
    if (!LG || !host) return;
    var C = LG.config, arr = LG.arr, esc = LG.esc;
    var POLL = Math.max(60, Number(C.pollSeconds) || 60) * 1000;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    host.className = "lg-ticker";
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "Live scores");
    host.hidden = true;
    host.innerHTML =
      '<div class="lg-ticker__status" aria-live="polite"></div>' +
      '<div class="lg-ticker__viewport"><div class="lg-ticker__track"></div></div>';
    var statusEl = host.querySelector(".lg-ticker__status");
    var track = host.querySelector(".lg-ticker__track");
    var viewport = host.querySelector(".lg-ticker__viewport");

    var lastKey = "", lastScores = {}, timer = null, lastLoad = 0, live = false;

    // ---- Game windows (US Eastern) ----
    function easternNow() {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hour12: false
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
      return { day: day, hour: (Number(o.hour) % 24) + Number(o.minute) / 60 };
    }
    function inGameWindow() {
      var n = easternNow();
      return (C.gameWindows || []).some(function (w) {
        if (n.day === w[0] && n.hour >= w[1] && n.hour < Math.min(24, w[2])) return true;
        // spill past midnight into the next day
        return w[2] > 24 && n.day === (w[0] + 1) % 7 && n.hour < w[2] - 24;
      });
    }

    // ---- Data ----
    function normalizeLive(j) {
      var ls = j && j.liveScoring;
      if (!ls) return null;
      var ms = arr(ls.matchup).map(function (m) {
        return arr(m.franchise).map(function (f) {
          return {
            id: f.id,
            score: Number(f.score || 0),
            home: f.isHome === "1",
            remaining: Number(f.gameSecondsRemaining || 0),
            playing: Number(f.playersCurrentlyPlaying || 0),
            yet: Number(f.playersYetToPlay || 0)
          };
        });
      }).filter(function (m) { return m.length === 2; });
      return { week: ls.week, matchups: ms };
    }
    function fromSchedule(week) {
      return LG.api("schedule", week ? { W: week } : {}, { fresh: true }).then(function (j) {
        var weeks = arr(j && j.schedule && j.schedule.weeklySchedule);
        var wk = weeks.filter(function (w) { return !week || String(w.week) === String(week); })[0] || weeks[0];
        if (!wk) return null;
        return {
          week: wk.week, preview: true,
          matchups: arr(wk.matchup).map(function (m) {
            return arr(m.franchise).map(function (f) { return { id: f.id, score: 0, home: f.isHome === "1", remaining: 1, playing: 0, yet: 1 }; });
          }).filter(function (m) { return m.length === 2; })
        };
      });
    }
    function load() {
      return LG.api("liveScoring", {}, { fresh: true }).then(normalizeLive).then(function (d) {
        if (d && d.matchups.length) return d;
        return fromSchedule(d && d.week);
      });
    }

    // ---- State ----
    function phase(d) {
      if (d.preview) return "pre";
      var all = [].concat.apply([], d.matchups);
      var anyPlaying = all.some(function (f) { return f.playing > 0; });
      var started = all.some(function (f) { return f.score !== 0 || f.playing > 0; });
      var done = started && all.every(function (f) { return f.remaining === 0 && f.playing === 0; });
      if (anyPlaying) return "live";
      if (done) return "final";
      if (!started) return "pre";
      return inGameWindow() ? "live" : "between";
    }

    // ---- Render ----
    function chipHTML(m, fr, d, showScores, idx) {
      // Away team first, home second (TV convention)
      var a = m[0].home && !m[1].home ? m[1] : m[0];
      var b = a === m[0] ? m[1] : m[0];
      var fa = fr[a.id] || { name: "Team " + a.id }, fb = fr[b.id] || { name: "Team " + b.id };
      var href = LG.tpl(C.matchupUrl, { Y: LG.year, L: LG.league, W: d.week, F: a.id });
      var lead = a.score > b.score ? "a" : b.score > a.score ? "b" : "";
      function side(t, f, which) {
        var sc = showScores ? '<span class="lg-score' + (lead === which ? " is-leading" : "") + '" data-fid="' + t.id + '">' + LG.fmtScore(t.score) + "</span>" : "";
        return which === "a" ?
          LG.iconHTML(f) + "<span>" + esc(f.abbrev || f.name) + "</span>" + sc :
          sc + "<span>" + esc(f.abbrev || f.name) + "</span>" + LG.iconHTML(f);
      }
      return '<a class="lg-chip" href="' + esc(href) + '" data-m="' + idx + '">' +
        side(a, fa, "a") + '<span class="lg-chip__sep">' + (showScores ? "—" : "VS") + "</span>" + side(b, fb, "b") + "</a>";
    }

    function render(d, fr) {
      var ph = phase(d);
      live = ph === "live";
      statusEl.className = "lg-ticker__status" + (live ? " is-live" : "");
      statusEl.textContent = live ? "LIVE" : ph === "final" ? "FINAL" : "WEEK " + d.week;

      var showScores = ph !== "pre";
      var key = d.week + "|" + showScores + "|" + d.matchups.map(function (m) { return m[0].id + m[1].id; }).join(",");
      if (key !== lastKey) {
        var chips = d.matchups.map(function (m, i) { return chipHTML(m, fr, d, showScores, i); }).join("");
        // Duplicate the set so the CSS loop (translate -50%) is seamless.
        track.innerHTML = chips + '<span data-dupe style="display:contents" aria-hidden="true">' + chips.replace(/<a /g, '<a tabindex="-1" ') + "</span>";
        lastKey = key;
        lastScores = {};
        host.hidden = false;
        // Keep a constant speed whatever the number of matchups.
        requestAnimationFrame(function () {
          var w = track.scrollWidth / 2;
          track.style.setProperty("--lg-dur", Math.max(15, w / (Number(C.tickerSpeed) || 60)) + "s");
        });
      }
      if (!showScores) return;
      // Update scores in place, flash the ones that changed.
      d.matchups.forEach(function (m) {
        var lead = m[0].score > m[1].score ? m[0].id : m[1].score > m[0].score ? m[1].id : null;
        m.forEach(function (t) {
          track.querySelectorAll('.lg-score[data-fid="' + t.id + '"]').forEach(function (el) {
            var txt = LG.fmtScore(t.score);
            if (el.textContent !== txt) el.textContent = txt;
            el.classList.toggle("is-leading", lead === t.id);
            if (lastScores[t.id] != null && lastScores[t.id] !== t.score) {
              el.classList.remove("is-flash"); void el.offsetWidth; el.classList.add("is-flash");
            }
          });
          lastScores[t.id] = t.score;
        });
      });
    }

    function refresh() {
      lastLoad = Date.now();
      return Promise.all([load(), LG.franchises()]).then(function (r) {
        if (!r[0] || !r[0].matchups.length) throw new Error("no matchups");
        render(r[0], r[1]);
      }).catch(function () {
        // Quietly hide if we never had data; otherwise keep the last good scores.
        if (!lastKey) host.hidden = true;
      }).then(schedule);
    }

    function schedule() {
      clearTimeout(timer);
      // Poll only on game days (or while MFL says players are on the field) and only while visible.
      if ((live || inGameWindow()) && document.visibilityState === "visible") timer = setTimeout(refresh, POLL);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible") { clearTimeout(timer); return; }
      if ((live || inGameWindow()) && Date.now() - lastLoad >= POLL) refresh(); else schedule();
    });

    // ---- Tap to pause on touch screens ----
    // First tap pauses; while paused, tapping a matchup opens it and tapping the bar resumes.
    if (!reduced) {
      host.addEventListener("click", function (e) {
        if (!window.matchMedia("(hover: none)").matches) return;
        var chip = e.target.closest(".lg-chip");
        if (!host.classList.contains("is-paused")) { e.preventDefault(); host.classList.add("is-paused"); return; }
        if (!chip) host.classList.remove("is-paused");
      });
    }

    refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
