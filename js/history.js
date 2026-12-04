/*
 * History & Trophies. Renders into <div id="history"> entirely from data/history.json.
 * Updating each season = one edit to history.json. No code changes.
 *
 * Optional: data-src="https://.../history.json" on the div overrides the file location.
 */
(function () {
  "use strict";
  function start() {
    var LG = window.LG;
    var host = document.getElementById("history");
    if (!LG || !host || host.getAttribute("data-lg-done")) return;
    host.setAttribute("data-lg-done", "1");
    var esc = LG.esc, arr = LG.arr;
    var src = host.getAttribute("data-src") || (LG.base + "data/history.json");
    host.classList.add("lg-history");

    fetch(src + (src.indexOf("?") > -1 ? "&" : "?") + "t=" + Math.floor(Date.now() / 3600000), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        return LG.franchises().catch(function () { return {}; }).then(function (fr) { render(data, fr); });
      })
      .catch(function () { host.innerHTML = '<p class="lg-empty">History is unavailable right now.</p>'; });

    function render(H, fr) {
      var C = LG.config;
      var name = H.leagueName || C.leagueName;
      var owners = H.owners || {};
      var seasons = arr(H.seasons).slice().sort(function (a, b) { return b.year - a.year; });

      function ownerName(key) { return owners[key] ? (owners[key].name || "") : (key || ""); }
      function franchiseFor(key, team) {
        var fid = owners[key] && owners[key].franchiseId;
        var f = fid && fr[fid] ? fr[fid] : null;
        return f || { name: team || ownerName(key) };
      }
      function shortOwner(key) { var n = ownerName(key); return (n.split(" ").slice(-1)[0] || n).toUpperCase(); }

      var html = "";

      // 1. Hero
      var defending = seasons.filter(function (s) { return s.champion; })[0];
      html += '<section class="lg-hero">' +
        '<img class="lg-hero__trophy" src="' + LG.base + 'img/trophy.svg" alt="">' +
        "<h1>" + esc(name) + "<br>Hall of Champions</h1>";
      if (defending) {
        var dc = defending.champion;
        html += '<div class="lg-hero__champ">' + LG.iconHTML(franchiseFor(dc.owner, dc.team), dc.team) +
          '<span><span class="lg-hero__champ-label">Defending champion · ' + esc(defending.year) + "</span>" +
          '<span class="lg-hero__champ-name">' + esc(dc.team) + "</span></span></div>";
      }
      html += "</section>";

      // 2. Champions wall
      html += '<section><h2 class="lg-h-title">Champions</h2>';
      var champSeasons = seasons.filter(function (s) { return s.champion; });
      html += champSeasons.length ? '<div class="lg-champs">' + champSeasons.map(function (s) {
        return '<article class="lg-champ">' +
          '<div class="lg-champ__top"><div class="lg-champ__year">' + esc(s.year) + "</div>" + LG.iconHTML(franchiseFor(s.champion.owner, s.champion.team), s.champion.team) + "</div>" +
          '<div class="lg-champ__team">' + esc(s.champion.team) + "</div>" +
          (ownerName(s.champion.owner) ? '<div class="lg-champ__owner">' + esc(ownerName(s.champion.owner)) + "</div>" : "") +
          ((s.runnerUp || s.finalScore) ? '<div class="lg-champ__meta">' +
            (s.runnerUp ? "<div>Runner-up: <b>" + esc(s.runnerUp.team) + "</b></div>" : "") +
            (s.finalScore ? '<div class="lg-champ__score">Final: <b>' + esc(s.finalScore) + "</b></div>" : "") +
          "</div>" : "") + "</article>";
      }).join("") + "</div>" : '<p class="lg-empty">No champions recorded yet.</p>';
      html += "</section>";

      // 3. Owner leaderboard
      var board = {};
      function row(k) { return board[k] || (board[k] = { owner: k, titles: 0, finals: 0, playoffs: 0, w: 0, l: 0, t: 0 }); }
      Object.keys(owners).forEach(row);
      seasons.forEach(function (s) {
        var inPO = {};
        arr(s.standings).forEach(function (r) {
          var o = row(r.owner);
          o.w += Number(r.w || 0); o.l += Number(r.l || 0); o.t += Number(r.t || 0);
          if (r.playoffs) inPO[r.owner] = 1;
        });
        if (s.champion) { row(s.champion.owner).titles++; row(s.champion.owner).finals++; inPO[s.champion.owner] = 1; }
        if (s.runnerUp) { row(s.runnerUp.owner).finals++; inPO[s.runnerUp.owner] = 1; }
        Object.keys(inPO).forEach(function (k) { row(k).playoffs++; });
      });
      var rows = Object.keys(board).map(function (k) {
        var o = board[k], g = o.w + o.l + o.t;
        o.pct = g ? (o.w + o.t / 2) / g : 0;
        o.games = g;
        return o;
      }).filter(function (o) { return o.games || o.finals || o.playoffs; })
        .sort(function (a, b) { return b.titles - a.titles || b.pct - a.pct || b.w - a.w; });
      // Leaderboard only when season standings are recorded (otherwise it would just repeat the champions).
      var hasStandings = seasons.some(function (x) { return arr(x.standings).length; });
      if (hasStandings) {
      html += '<section><h2 class="lg-h-title">Owner Leaderboard</h2>';
      html += rows.length ? '<div class="lg-scroll"><table class="lg-table lg-board"><thead><tr>' +
        "<th>Owner</th><th>Titles</th><th>Finals</th><th>Playoffs</th><th>W–L" + (rows.some(function (r) { return r.t; }) ? "–T" : "") + "</th><th>Win %</th>" +
        "</tr></thead><tbody>" + rows.map(function (o, i) {
          return '<tr class="' + (i === 0 && o.titles ? "lg-top" : "") + '">' +
            "<td><b>" + esc(ownerName(o.owner)) + "</b></td>" +
            '<td class="' + (o.titles ? "lg-gold" : "") + '">' + o.titles + (o.titles ? ' <span class="lg-trophies" aria-hidden="true">' + new Array(Math.min(o.titles, 6) + 1).join("★") + "</span>" : "") + "</td>" +
            "<td>" + o.finals + "</td><td>" + o.playoffs + "</td>" +
            "<td>" + o.w + "–" + o.l + (o.t ? "–" + o.t : "") + "</td>" +
            "<td>" + (o.games ? o.pct.toFixed(3).replace(/^0/, "") : "—") + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="lg-empty">Add season standings to history.json to build the leaderboard.</p>';
      html += "</section>";
      }

      // 4. Records
      var recs = arr(H.records);
      if (recs.length) {
        html += '<section><h2 class="lg-h-title">League Records</h2><div class="lg-records">' + recs.map(function (r) {
          var when = [r.season, r.week ? "Week " + r.week : ""].filter(Boolean).join(" · ");
          return '<article class="lg-record">' +
            '<div class="lg-record__label">' + esc(r.title) + "</div>" +
            '<div class="lg-record__value">' + esc(r.value) + "</div>" +
            '<div class="lg-record__holder">' + esc(r.team || "") + (r.owner ? " <span>(" + esc(ownerName(r.owner)) + ")</span>" : "") + "</div>" +
            (when ? '<div class="lg-record__when">' + esc(when) + "</div>" : "") +
            "</article>";
        }).join("") + "</div></section>";
      }

      // 5. Rivalries
      var rivals = arr(H.rivalries);
      if (rivals.length) {
        html += '<section><h2 class="lg-h-title">Rivalries</h2><div class="lg-rivals">' + rivals.map(function (rv) {
          var games = arr(rv.games).slice().sort(function (x, y) { return (x.season - y.season) || ((x.week || 0) - (y.week || 0)); });
          var wa = 0, wb = 0, ties = 0;
          games.forEach(function (g) { if (g.winner === rv.a) wa++; else if (g.winner === rv.b) wb++; else ties++; });
          var head = wa === wb ? "Series tied " + wa + "–" + wb :
            (wa > wb ? shortOwner(rv.a) + " leads " + wa + "–" + wb : shortOwner(rv.b) + " leads " + wb + "–" + wa);
          var last = games[games.length - 1];
          var streak = "—";
          if (last && last.winner) {
            var n = 0;
            for (var i = games.length - 1; i >= 0 && games[i].winner === last.winner; i--) n++;
            streak = shortOwner(last.winner) + " W" + n;
          }
          var lastTxt = last ? esc(last.season) + (last.week ? " Wk " + esc(last.week) : "") + ": " + (last.winner ? esc(shortOwner(last.winner)) + " " : "Tie ") + esc(last.score || "") : "No games yet";
          return '<article class="lg-rival">' +
            '<div class="lg-rival__name">' + esc(rv.name || "Rivalry") + "</div>" +
            '<div class="lg-rival__vs">' +
              '<div class="lg-rival__side' + (wa > wb ? " is-ahead" : "") + '">' + esc(ownerName(rv.a)) + '<span class="lg-rival__wins">' + wa + "</span></div>" +
              '<div class="lg-rival__x">VS</div>' +
              '<div class="lg-rival__side' + (wb > wa ? " is-ahead" : "") + '">' + esc(ownerName(rv.b)) + '<span class="lg-rival__wins">' + wb + "</span></div>" +
            "</div>" +
            '<div class="lg-rival__headline">' + esc(head) + (ties ? " (" + ties + " tie" + (ties > 1 ? "s" : "") + ")" : "") + "</div>" +
            '<div class="lg-rival__foot"><div><span>Last meeting</span>' + lastTxt + "</div><div><span>Streak</span>" + esc(streak) + "</div></div>" +
            "</article>";
        }).join("") + "</div></section>";
      }

      // 6. Wall of shame
      var sackos = seasons.filter(function (s) { return s.lastPlace; });
      if (sackos.length) {
        html += '<section><h2 class="lg-h-title">Wall of Shame</h2><p class="lg-h-note">Last-place finishers. Never forget.</p><div class="lg-shame">' +
          sackos.map(function (s) {
            return '<div class="lg-shame__card"><div class="lg-shame__year">' + esc(s.year) + '</div><div class="lg-shame__team">' +
              esc(s.lastPlace.team) + '</div><div class="lg-shame__owner">' + esc(ownerName(s.lastPlace.owner)) + "</div></div>";
          }).join("") + "</div></section>";
      }

      host.innerHTML = html;
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
