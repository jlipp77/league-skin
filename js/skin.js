/*
 * League skin: header, mobile nav, footer, table fixes, franchise icons,
 * plus shared MFL API helpers (window.LG) used by ticker.js and history.js.
 * Restyle only: nothing native is removed or rebuilt.
 */
(function () {
  "use strict";
  var C = window.LEAGUE_SKIN || {};

  // ---------- Asset base (folder this script was loaded from, minus /js/) ----------
  var me = document.currentScript || (function () {
    var s = document.getElementsByTagName("script");
    for (var i = s.length - 1; i >= 0; i--) if (/\/skin(\.[\w-]+)?\.js/.test(s[i].src)) return s[i];
  })();
  var BASE = C.assetBase || (me && me.src ? me.src.replace(/js\/[^\/]*$/, "") : "./");

  // ---------- League id / year / franchise detection ----------
  function detectYear() {
    if (C.year) return String(C.year);
    var m = location.pathname.match(/^\/(\d{4})\//);
    if (m) return m[1];
    if (typeof window.year !== "undefined") return String(window.year);
    return String(new Date().getFullYear());
  }
  function detectLeague() {
    if (C.leagueId) return String(C.leagueId);
    var q = new URLSearchParams(location.search).get("L");
    if (q) return q;
    var m = location.pathname.match(/\/(?:home|options|standings|[a-z_]+)\/(\d{3,})/);
    if (m) return m[1];
    if (typeof window.league_id !== "undefined") return String(window.league_id);
    return null;
  }
  var YEAR = detectYear();
  var LEAGUE = detectLeague();
  // Signed-in owner's team. The commissioner account shows up as "0000": use commissionerTeam for it.
  var MY_FID = (typeof window.franchise_id === "string" && /^\d{4}$/.test(window.franchise_id)) ? window.franchise_id : null;
  if (MY_FID === "0000") MY_FID = C.commissionerTeam || null;

  // ---------- API ----------
  function arr(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }
  var cache = {};
  function api(type, params, opts) {
    params = params || {};
    opts = opts || {};
    var key = type + JSON.stringify(params);
    if (!opts.fresh && cache[key]) return cache[key];
    var p;
    if (typeof window.LG_MOCK === "function") {                // demo/testing hook
      p = Promise.resolve().then(function () { return window.LG_MOCK(type, params); });
    } else {
      if (!LEAGUE) return Promise.reject(new Error("No league id"));
      var qs = new URLSearchParams(Object.assign({ TYPE: type, L: LEAGUE, JSON: 1 }, params));
      // Relative, same-origin URL: uses the visitor's own MFL session. No API key.
      p = fetch("/" + YEAR + "/export?" + qs.toString(), { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (j) { if (j && j.error) throw new Error(j.error.$t || "MFL error"); return j; });
    }
    p = p.catch(function (e) { delete cache[key]; throw e; });
    cache[key] = p;
    return p;
  }

  var franchisesP = null;
  function franchises() {
    if (!franchisesP) {
      franchisesP = api("league").then(function (j) {
        var map = {};
        arr(j && j.league && j.league.franchises && j.league.franchises.franchise).forEach(function (f) {
          map[f.id] = { id: f.id, name: f.name || ("Team " + f.id), icon: f.icon || f.logo || "", abbrev: f.abbrev || "" };
        });
        return map;
      }).catch(function () { franchisesP = null; return {}; });
    }
    return franchisesP;
  }

  function initials(name) {
    var w = String(name || "?").replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!w.length) return "?";
    if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
    return (w[0][0] + w[1][0]).toUpperCase();
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Franchise icon HTML: MFL icon, or initials in a navy circle.
  function iconHTML(f, name) {
    var nm = (f && f.name) || name || "";
    if (f && f.icon) {
      return '<img class="lg-ficon" src="' + esc(f.icon) + '" alt="" loading="lazy" ' +
        'onerror="this.outerHTML=\'<span class=&quot;lg-ficon&quot; aria-hidden=&quot;true&quot;>' + esc(initials(nm)) + '</span>\'">';
    }
    return '<span class="lg-ficon" aria-hidden="true">' + esc(initials(nm)) + "</span>";
  }
  function fmtScore(n) {
    var v = Number(n);
    if (!isFinite(v)) return "0.0";
    return v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  }
  function tpl(s, vars) { return String(s).replace(/\{(\w)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ""; }); }

  // Logged-in franchise: page global first, else the myleagues export.
  var myFidP = MY_FID ? Promise.resolve(MY_FID) :
    (typeof window.LG_MOCK === "function" ? api("myleagues") : (LEAGUE ? api("myleagues", { YEAR: YEAR }) : Promise.reject()))
      .then(function (j) {
        var hit = arr(j && j.leagues && j.leagues.league).filter(function (l) {
          if (String(l.league_id || l.id || "") === String(LEAGUE)) return true;
          return new RegExp("(/home/|[?&]L=)" + LEAGUE + "(\\D|$)").test(l.url || "");
        })[0];
        return hit && hit.franchise_id ? hit.franchise_id : null;
      }).catch(function () { return null; });

  window.LG = {
    config: C, base: BASE, year: YEAR, league: LEAGUE,
    api: api, arr: arr, franchises: franchises, myFranchise: function () { return myFidP; },
    iconHTML: iconHTML, initials: initials, esc: esc, fmtScore: fmtScore, tpl: tpl
  };

  // ---------- Header ----------
  function buildHeader() {
    var host = document.getElementById("lg-header");
    if (!host) {
      host = document.createElement("div");
      host.id = "lg-header";
      var t = document.getElementById("ticker");
      if (t && t.parentNode) t.parentNode.insertBefore(host, t.nextSibling);
      else document.body.insertBefore(host, document.body.firstChild);
    }
    var home = LEAGUE ? "/" + YEAR + "/home/" + LEAGUE : "/";
    var meta =
        '<div class="lg-header__meta">' +
          '<span class="lg-header__week" hidden></span>' +
          '<div class="lg-header__team" hidden><span class="lg-header__team-name"></span><span class="lg-header__team-rec"></span></div>' +
          '<button class="lg-burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>' +
        "</div>";
    var brand = C.bannerImage ?
        '<a href="' + home + '"><img class="lg-header__banner" src="' + esc(asset(C.bannerImage)) + '" alt="' + esc(C.leagueName) + '"></a>' :
        '<a class="lg-header__brand" href="' + home + '">' +
          '<img class="lg-header__logo" src="' + BASE + 'img/logo.svg" alt="" width="128" height="128" ' +
            'onerror="this.onerror=null;this.src=\'' + BASE + 'img/logo.png\'">' +
          '<span class="lg-header__words">' +
            '<span class="lg-header__name">' + esc(C.leagueName) + "</span>" +
            '<span class="lg-header__tag">' + esc(C.tagline || ("Est. " + C.founded)) + "</span>" +
          "</span>" +
        "</a>";
    host.innerHTML =
      '<header class="lg-header' + (C.bannerImage ? " lg-header--image" : "") + '">' + brand + meta + "</header>" +
      buildIcons();
    markActive(host.querySelector(".lg-icons"));

    // Week
    api("liveScoring").then(function (j) {
      var w = j && j.liveScoring && j.liveScoring.week;
      if (w) { var el = host.querySelector(".lg-header__week"); el.textContent = "WEEK " + w; el.hidden = false; }
    }).catch(function () {});

    // Team name + record
    Promise.all([myFidP, franchises()]).then(function (r) {
      var fid = r[0], fr = r[1];
      if (!fid || !fr[fid]) return;
      var box = host.querySelector(".lg-header__team");
      box.querySelector(".lg-header__team-name").textContent = fr[fid].name;
      box.hidden = false;
      return api("leagueStandings").then(function (j) {
        var row = arr(j && j.leagueStandings && j.leagueStandings.franchise).filter(function (f) { return f.id === fid; })[0];
        if (!row) return;
        var w = row.h2hw || 0, l = row.h2hl || 0, t = Number(row.h2ht || 0);
        box.querySelector(".lg-header__team-rec").textContent = w + "–" + l + (t ? "–" + t : "");
      });
    }).catch(function () {});

    // Burger toggles MFL's own menu on mobile
    var burger = host.querySelector(".lg-burger");
    burger.addEventListener("click", function () {
      var open = document.documentElement.classList.toggle("lg-nav-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    return host;
  }

  // Asset path: absolute URLs as-is, otherwise relative to the skin's folder.
  function asset(p) { return /^(https?:)?\/\//.test(p) ? p : BASE + String(p).replace(/^\//, ""); }
  // Link: "history" means the History page; {Y}/{L} filled in.
  // {F} = the signed-in owner's franchise id. Visitors who aren't signed in (or before it is known)
  // get the link without it, e.g. all rosters instead of one.
  var F_TPLS = [];
  function stripF(h) { return h.replace(/[?&]F=\{F\}/, function (m) { return m.charAt(0) === "?" ? "?" : ""; }).replace("?&", "?"); }
  function link(h) {
    if (h === "history") return C.historyPageUrl ? tpl(C.historyPageUrl, { Y: YEAR, L: LEAGUE }) : null;
    if (/\{F\}/.test(h)) {
      if (F_TPLS.indexOf(h) < 0) F_TPLS.push(h);
      if (!MY_FID) return tpl(stripF(h), { Y: YEAR, L: LEAGUE });
    }
    return tpl(h, { Y: YEAR, L: LEAGUE, F: MY_FID });
  }
  function fillMyFranchiseLinks() {
    if (MY_FID || !F_TPLS.length) return;
    myFidP.then(function (fid) {
      if (!fid) return;
      F_TPLS.forEach(function (h) {
        var from = tpl(stripF(h), { Y: YEAR, L: LEAGUE }), to = tpl(h, { Y: YEAR, L: LEAGUE, F: fid });
        document.querySelectorAll(".lg-header a, .lg-icons a, .lg-footer a").forEach(function (a) {
          if (a.getAttribute("href") === from) a.setAttribute("href", to);
        });
      });
    });
  }

  // ---------- Icon button row ----------
  // Simple line icons (24x24, stroked), drawn for this skin.
  var ICONS = {
    myteam:    '<path d="M8 3 4 5.5 2.5 10l3 1.3V21h13v-9.7l3-1.3L20 5.5 16 3c-.6 1.7-2.2 3-4 3s-3.4-1.3-4-3Z"/><path d="M10 13h4M12 13v4"/>',
    lineup:    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m8.5 10 1.5 1.5L13 8.5M8.5 16l1.5 1.5 3-3M15 10.5h1.5M15 16.5h1.5"/>',
    scores:    '<rect x="2.5" y="5" width="19" height="13" rx="2"/><path d="M8 21h8M12 18v3"/><path d="M6 14l2.5-3 2.5 2 3-4 4 5"/>',
    standings: '<path d="M4 20h16"/><rect x="5" y="11" width="3.5" height="9"/><rect x="10.25" y="6" width="3.5" height="14"/><rect x="15.5" y="14" width="3.5" height="6"/>',
    trades:    '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
    adddrop:   '<circle cx="9" cy="8" r="4"/><path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M19 7v6M16 10h6"/>',
    rosters:   '<circle cx="8" cy="8.5" r="3.2"/><circle cx="16.5" cy="9.5" r="2.6"/><path d="M2.5 19.5c.5-3 2.8-5 5.5-5s5 2 5.5 5M14 14.6c.8-.4 1.6-.6 2.5-.6 2.4 0 4.3 1.7 4.8 4.5"/>',
    schedule:  '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>',
    players:   '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>',
    draft:     '<path d="M5 20V4h10l4 4v12Z"/><path d="M15 4v4h4M8.5 12h7M8.5 16h5"/>',
    ir:        '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 8v8M8 12h8"/>',
    history:   '<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 6H4c0 3 1.3 5 3.5 5.5M17 6h3c0 3-1.3 5-3.5 5.5M12 14v3.5M8.5 21h7l-.8-3.5H9.3Z"/>',
    news:      '<rect x="3" y="4.5" width="15" height="15" rx="1.5"/><path d="M18 8h3v9.5a2 2 0 0 1-4 0M6.5 8.5h8M6.5 12h8M6.5 15.5h5"/>'
  };
  function buildIcons() {
    var items = (C.iconButtons || []).map(function (b) {
      var href = link(b.href);
      if (!href) return "";
      return '<a href="' + esc(href) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[b.icon] || ICONS.news) + "</svg><span>" + esc(b.label) + "</span></a>";
    }).join("");
    return items ? '<nav class="lg-icons" aria-label="Shortcuts">' + items + "</nav>" : "";
  }

  // ---------- MFL nav ----------
  function findNav() {
    var sels = C.navSelectors || [];
    for (var i = 0; i < sels.length; i++) {
      var el = document.querySelector(sels[i]);
      if (el && !el.closest(".lg-header, .lg-icons, #ticker") && el.querySelector("a")) return el;
    }
    return null;
  }
  function markActive(root) {
    if (!root) return;
    var here = location.pathname + location.search;
    root.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (!h || h.charAt(0) === "#" || /^javascript:/i.test(h)) return;
      try {
        var u = new URL(a.href, location.href);
        if (u.pathname + u.search === here) a.classList.add("is-active");
      } catch (e) {}
    });
  }
  // MFL prints its menu above the custom header. Move it under the banner + icon row
  // so the order is: ticker, banner, icons, menu. Nothing is removed.
  function placeNav(nav, host) {
    if (!nav || !host || !host.parentNode) return;
    if (nav.compareDocumentPosition(host) & Node.DOCUMENT_POSITION_FOLLOWING) host.parentNode.insertBefore(nav, host.nextSibling);
    var t = document.getElementById("ticker");
    if (t && t.parentNode === host.parentNode && (host.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) host.parentNode.insertBefore(t, host);
  }
  function addHistoryLink(nav) {
    var href = link("history");
    if (!href || !nav) return;
    var ul = nav.matches("ul") ? nav : nav.querySelector("ul");
    if (!ul) return;
    var li = document.createElement("li");
    li.innerHTML = '<a class="no-sub" href="' + esc(href) + '">History</a>';
    ul.appendChild(li);
  }

  // ---------- Sitemap footer ----------
  function buildFooter() {
    if (document.querySelector(".lg-footer")) return;
    var f = document.createElement("footer");
    f.className = "lg-footer";
    var cols = (C.footerLinks || []).map(function (col) {
      var lis = (col.links || []).map(function (l) {
        var h = link(l[1]);
        return h ? '<li><a href="' + esc(h) + '">' + esc(l[0]) + "</a></li>" : "";
      }).join("");
      return lis ? '<div><h4 class="lg-footer__h">' + esc(col.title) + "</h4><ul>" + lis + "</ul></div>" : "";
    }).join("");
    f.innerHTML =
      '<div class="lg-footer__inner">' +
        '<div class="lg-footer__champbox"></div>' +
        '<div class="lg-footer__cols">' + cols + "</div>" +
      "</div>" +
      '<div class="lg-footer__bar">' + esc(C.leagueName) + " · Est. " + esc(C.founded) + "</div>";
    document.body.appendChild(f);
    if (C.footerChampion === false) return;

    var box = f.querySelector(".lg-footer__champbox");
    var src = C.historyJson ? asset(C.historyJson) : BASE + "data/history.json";
    Promise.all([
      fetch(src, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
      franchises()
    ]).then(function (r) {
      var H = r[0], fr = r[1], owners = H.owners || {};
      var s = arr(H.seasons).filter(function (x) { return x.champion; }).sort(function (a, b) { return b.year - a.year; })[0];
      if (!s) return;
      var o = owners[s.champion.owner] || {};
      var fobj = (o.franchiseId && fr[o.franchiseId]) || { name: s.champion.team };
      var hist = link("history");
      var tag = hist ? "a" : "div";
      box.innerHTML = '<h4 class="lg-footer__h">Defending Champion</h4>' +
        "<" + tag + ' class="lg-footer__champ"' + (hist ? ' href="' + esc(hist) + '"' : "") + ">" + iconHTML(fobj, s.champion.team) +
          '<span><span class="lg-footer__champ-year">' + esc(s.year) + " Champion</span>" +
          '<span class="lg-footer__champ-team">' + esc(s.champion.team) + "</span>" +
          (o.name ? '<span class="lg-footer__champ-owner">' + esc(o.name) + "</span>" : "") + "</span>" +
        "</" + tag + ">" +
        (hist ? '<a class="lg-footer__more" href="' + esc(hist) + '">Hall of Champions →</a>' : "");
    }).catch(function () {});
  }

  // ---------- Tables ----------
  // Add-on areas that draw their own layout (MFLScripts scoreboard / lineup page): leave them alone.
  var ADDON = "#LSscoringBox, .lg-addon";
  function inAddon(el) { return !!(el.closest && el.closest(ADDON)); }
  function wrapTables(root) {
    (root || document).querySelectorAll("table.report, table.homepagemodule, table.lg-table").forEach(function (t) {
      if (t.parentElement && t.parentElement.classList.contains("lg-scroll")) return;
      if (t.closest(".lg-scroll, .lg-ticker") || inAddon(t)) return;
      // Live Scoring (ajax_ls) is one big layout table that MFL reflows for phones itself: leave it alone.
      if (t.closest("#ajax_ls")) return;
      // Only wrap top-level data tables (not tables nested inside layout tables' cells that are themselves wrapped).
      // Tables with column headers are data (keep rows on one line, scroll sideways on phones);
      // tables without are text boxes (let them wrap).
      var hasHead = Array.prototype.some.call(t.rows, function (r) { return r.parentNode.closest("table") === t && r.querySelector(":scope > th"); });
      if (hasHead) {
        t.classList.add("lg-data");
        // Short values (scores, records, ranks) stay on one line on phones; longer text may wrap.
        Array.prototype.forEach.call(t.querySelectorAll("td"), function (td) {
          if (td.closest("table") === t && td.textContent.trim().length <= 10 && !td.querySelector("table")) td.classList.add("lg-num");
        });
      }
      var w = document.createElement("div");
      w.className = "lg-scroll";
      t.parentNode.insertBefore(w, t);
      w.appendChild(t);
    });
  }
  var FID_RE = /(?:[?&]F=|franchise_)(\d{4})\b/;
  function fidOf(a) {
    var m = (a.getAttribute("href") || "").match(FID_RE) || (a.getAttribute("class") || "").match(FID_RE);
    return m ? m[1] : null;
  }
  function highlightMine(root) {
    myFidP.then(function (fid) {
      if (!fid) return;
      (root || document).querySelectorAll("table.report tr, table.homepagemodule tr, table.lg-table tr").forEach(function (tr) {
        if (tr.classList.contains("lg-mine") || inAddon(tr)) return;
        var links = tr.querySelectorAll("a[href], a[class]");
        for (var i = 0; i < links.length; i++) if (fidOf(links[i]) === fid) { tr.classList.add("lg-mine"); break; }
        if (tr.classList.contains("myfranchise")) tr.classList.add("lg-mine");
      });
    });
  }
  function addIcons(root) {
    if (C.franchiseIcons === false) return;
    franchises().then(function (fr) {
      (root || document).querySelectorAll("table.report td a, table.homepagemodule td a").forEach(function (a) {
        if (a.dataset.lgIcon || inAddon(a)) return;
        a.dataset.lgIcon = "1";
        var fid = fidOf(a);
        if (!fid || !fr[fid]) return;
        var cell = a.closest("td");
        if (a.querySelector("img") || (cell && cell.querySelector("img, .lg-ficon"))) return;
        var txt = a.textContent.trim();
        if (!txt || txt.length < 2) return;
        a.insertAdjacentHTML("afterbegin", iconHTML(fr[fid], txt));
      });
    });
  }
  // ---------- Player photos ----------
  var ROSTER_PAGE = /[?&]O=(07|01)(&|$)/.test(location.search) || /\/roster/.test(location.pathname);
  var TEAM_POS = /position_(coach|def|off|st|tmdl|tmlb|tmdb|tmqb|tmrb|tmwr|tmte|tmpk|tmpn)\b/i;
  function addPhotos(root) {
    var mode = C.playerPhotos;
    if (!mode || (mode === "rosters" && !ROSTER_PAGE)) return;
    (root || document).querySelectorAll('table.report td a[href*="P="], table.report td a[href*="launch_player_modal"]').forEach(function (a) {
      if (a.dataset.lgPhoto) return;
      a.dataset.lgPhoto = "1";
      var href = a.getAttribute("href") || "";
      // Player page links (player?L=..&P=123) or MFL's pop-up player card (javascript:launch_player_modal('L','123'))
      var m = /(^|\/)player\?/.test(href) ? href.match(/[?&]P=(\d+)/) : href.match(/launch_player_modal\(\s*'[^']*'\s*,\s*'(\d+)'/);
      if (!m) return;
      var cell = a.closest("td");
      if (!cell || cell.querySelector(".lg-pphoto, img.playerPhoto")) return;
      var txt = a.textContent.trim();
      // MFL link text: "Last, First TEAM POS"
      var tm = txt.match(/\s([A-Z]{2,3})\s+\S+\s*$/);
      var isTeam = TEAM_POS.test(a.getAttribute("class") || "");
      var src = isTeam ? (tm && C.teamPhotoUrl ? tpl(C.teamPhotoUrl, { T: tm[1] }) : "") : tpl(C.playerPhotoUrl || "", { P: m[1] });
      var parts = txt.replace(/\s+[A-Z]{2,3}\s+\S+\s*$/, "").split(",");
      var ini = ((parts[1] || "").trim().charAt(0) + (parts[0] || "").trim().charAt(0)).toUpperCase() || "?";
      var wrap = document.createElement("span");
      wrap.className = "lg-pphoto" + (isTeam ? " lg-pphoto--team" : "");
      wrap.setAttribute("aria-hidden", "true");
      if (src) {
        var img = new Image();
        img.loading = "lazy"; img.decoding = "async"; img.alt = ""; img.width = 40; img.height = 40;
        img.onerror = function () { wrap.textContent = ini; wrap.classList.add("lg-pphoto--ini"); };
        img.src = src;
        wrap.appendChild(img);
      } else { wrap.textContent = ini; wrap.classList.add("lg-pphoto--ini"); }
      // Photo + name side by side (a flex span, so the table cell itself stays a normal cell)
      // The name keeps whatever MFL prints after it (injury tag, news icon…) on the same line.
      var row = document.createElement("span");
      row.className = "lg-pcell";
      var name = document.createElement("span");
      name.className = "lg-pname";
      a.parentNode.insertBefore(row, a);
      while (row.nextSibling) name.appendChild(row.nextSibling);
      row.appendChild(wrap);
      row.appendChild(name);
    });
  }

  // Phones: a table that is only a little too wide is scaled down to fit the screen (like a printed page),
  // so nothing needs sideways scrolling. Very wide tables (e.g. 20+ stat columns) would become unreadable,
  // so below MIN_FIT they keep sideways scrolling instead.
  var MIN_FIT = 0.66, PHONE = window.matchMedia ? window.matchMedia("(max-width: 768px)") : { matches: false };
  function fitTables() {
    document.querySelectorAll(".lg-scroll > table").forEach(function (t) {
      t.style.zoom = "";
      if (!PHONE.matches) return;
      var box = t.parentElement, avail = box.clientWidth, need = t.scrollWidth;
      if (!avail || need <= avail + 1) return;
      var z = Math.floor((avail / need) * 100) / 100;
      if (z >= MIN_FIT) t.style.zoom = z;
    });
  }
  var fitTimer;
  function fitSoon() { clearTimeout(fitTimer); fitTimer = setTimeout(fitTables, 120); }
  window.addEventListener("resize", fitSoon);
  window.addEventListener("load", fitSoon);
  document.addEventListener("click", fitSoon);   // e.g. switching home-page tabs reveals hidden tables

  // Live Scoring on phones: MFL stacks the two teams (team 1 + lineup, then team 2 + lineup far below).
  // Put both teams' scoreboards side by side at the top, then label each lineup. Only existing MFL
  // elements are moved (same ids), so MFL's live updates keep working.
  function liveDuel() {
    var ma = document.getElementById("marquee_away"), mh = document.getElementById("marquee_home");
    var ra = document.getElementById("roster_away"), rh = document.getElementById("roster_home");
    if (!ma || !mh || !ra || !rh) return;
    var cellA = ra.closest("td.mobile-view") || ra.parentNode, cellH = rh.closest("td.mobile-view") || rh.parentNode;
    var duel = document.querySelector(".lg-duel");
    var stacked = cellA !== cellH && getComputedStyle(cellA).display === "block";
    if (!stacked) {   // wide screen: put MFL's layout back the way it was
      if (duel) { cellA.insertBefore(ma, ra); cellH.insertBefore(mh, rh); duel.remove(); }
      document.querySelectorAll(".lg-duel-label").forEach(function (l) { l.remove(); });
      return;
    }
    if (!duel) {
      duel = document.createElement("div");
      duel.className = "lg-duel";
      cellA.insertBefore(duel, cellA.firstChild);
    }
    if (ma.parentNode !== duel) duel.appendChild(ma);
    if (mh.parentNode !== duel) duel.appendChild(mh);
    [[ra, "fname_away"], [rh, "fname_home"]].forEach(function (x) {
      var lab = x[0].previousElementSibling;
      if (!lab || !lab.classList.contains("lg-duel-label")) {
        lab = document.createElement("div");
        lab.className = "lg-duel-label";
        x[0].parentNode.insertBefore(lab, x[0]);
      }
      var src = document.getElementById(x[1]);
      var txt = src ? src.textContent.trim() : "";
      if (lab.textContent !== txt) lab.textContent = txt;
    });
  }
  window.addEventListener("resize", function () { clearTimeout(liveDuel.t); liveDuel.t = setTimeout(liveDuel, 150); });

  // Send Live Scoring links (ours and MFL's own menus) to the scoreboard page, when one is configured.
  function retargetLiveScoring() {
    if (!C.liveScoringUrl) return;
    var to = tpl(C.liveScoringUrl, { Y: YEAR, L: LEAGUE });
    document.querySelectorAll('a[href*="ajax_ls?L="], a[href*="ajax_ls?L%3D"]').forEach(function (a) {
      if (a.dataset.lgLs) return;
      a.dataset.lgLs = "1";
      a.setAttribute("href", to);
    });
  }

  // ---------- Win probability on the MFLScripts scoreboard ----------
  // Built from the add-on's own numbers (its "Current Projection", live score and minutes left),
  // so the % always agrees with the projections shown everywhere else on the site.
  // Model: each team's final score ~ Normal(projection, variance), where the variance shrinks as
  // game minutes run out (about 25 pts std. dev. for a full ~110-pt week). Win % = P(away > home).
  var WP_VAR_PER_PT = 5.7;
  function num(el) { var v = el ? parseFloat(String(el.textContent).replace(/[^\d.\-]/g, "")) : NaN; return isFinite(v) ? v : NaN; }
  function wpSide(box) {
    var starters = box;   // starters come first in the box, so querySelector finds their totals before the bench's
    var proj = num(starters.querySelector(".lsPPTotalsPts"));
    var score = num(box.querySelector(".franchise-score"));
    if (!isFinite(score)) score = num(starters.querySelector(".lsTotalsDivPts"));
    if (!isFinite(score)) score = 0;
    if (!isFinite(proj)) {   // fallback: add up the starters' projections
      var sum = 0, any = false;
      box.querySelectorAll(".player-row").forEach(function (r) {
        if (r.closest(".players-bench")) return;
        var v = num(r.querySelector(".player-projected-score")); if (isFinite(v)) { sum += v; any = true; }
      });
      proj = any ? sum : NaN;
    }
    var pmr = num(box.querySelector(".players-playingMin-val"));
    var n = [].filter.call(box.querySelectorAll(".player-row"), function (r) { return !r.closest(".players-bench"); }).length;
    var frac = (isFinite(pmr) && n) ? Math.max(0, Math.min(1, pmr / (60 * n))) : 1;
    return { proj: proj, score: score, frac: frac };
  }
  function normCdf(z) {   // Abramowitz-Stegun approximation
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  function winProb() {
    var box = document.getElementById("LSscoringBox");
    if (!box) return;
    var ea = box.querySelector(".franchise-box.teamAway"), eh = box.querySelector(".franchise-box.teamHome");
    if (!ea || !eh) return;
    var A = wpSide(ea), H = wpSide(eh);
    if (!isFinite(A.proj) || !isFinite(H.proj)) return;
    var v = WP_VAR_PER_PT * (Math.max(A.proj, 0) * A.frac + Math.max(H.proj, 0) * H.frac);
    var diff = A.proj - H.proj, pa;
    if (v < 0.01) pa = diff > 0 ? 1 : diff < 0 ? 0 : 0.5;
    else pa = normCdf(diff / Math.sqrt(v));
    var ra = Math.round(pa * 1000) / 10, rh = Math.round((100 - ra) * 10) / 10;   // one decimal: close games still show a leader
    [[ea, ra.toFixed(1) + "%"], [eh, rh.toFixed(1) + "%"]].forEach(function (p) {
      var host = p[0].querySelector(".scoresContainer") || p[0];
      var el = host.querySelector(".lg-winprob");
      if (!el) {
        el = document.createElement("div");
        el.className = "lg-winprob";
        el.innerHTML = '<span class="lg-winprob-label">Win Probability</span> <b></b>';
        var sc = host.querySelector(".franchise-score");
        if (sc && sc.nextSibling) host.insertBefore(el, sc.nextSibling); else host.appendChild(el);
      }
      var b = el.querySelector("b");
      if (b.textContent !== p[1]) b.textContent = p[1];
    });
  }
  setInterval(function () { if (!document.hidden) winProb(); }, 15000);

  // ---------- Injury badges on Submit Lineup ----------
  // The MFLScripts lineup add-on only shows injuries when another site-wide add-on is installed.
  // Read MFL's official injury list instead and put a small badge (Q, O, D, I, S) on each player's photo.
  var INJ_CODE = { QUESTIONABLE: "Q", DOUBTFUL: "D", OUT: "O", SUSPENDED: "S", PROBABLE: "P", HOLDOUT: "H",
                   IR: "I", "IR-R": "I", "IR-PUP": "I", "IR-NFI": "I", "COVID-IR": "C" };
  var injP = null;
  function isLineupPage() {
    return window.thisProgram === "lineup" || /\/lineup\b/.test(location.pathname) ||
           (/\/options\b/.test(location.pathname) && /[?&]O=02\b/.test(location.search));
  }
  function loadInjuries() {
    if (injP) return injP;
    var key = "lg-inj-" + YEAR;
    try {
      var c = JSON.parse(sessionStorage.getItem(key) || "null");
      if (c && Date.now() - c.t < 10 * 60000) return (injP = Promise.resolve(c.m));
    } catch (e) {}
    injP = fetch("https://api.myfantasyleague.com/" + YEAR + "/export?TYPE=injuries&JSON=1", { credentials: "omit" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var list = (d && d.injuries && d.injuries.injury) || [], m = {};
        if (!Array.isArray(list)) list = [list];
        list.forEach(function (i) {
          var st = String(i.status || "").toUpperCase(), code = INJ_CODE[st];
          if (code) m[i.id] = { c: code, s: i.status, d: i.details || "" };
        });
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), m: m })); } catch (e) {}
        return m;
      })
      .catch(function () { injP = null; return {}; });
    return injP;
  }
  function playerIdFromLink(a) {
    var h = a.getAttribute("href") || "", m = h.match(/launch_player_modal\(\s*'?\d+'?\s*,\s*'?(\d+)/) || h.match(/[?&]P=(\d+)/);
    return m ? m[1] : null;
  }
  function injuryBadges() {
    if (!isLineupPage()) return;
    var links = document.querySelectorAll('td.player a[href*="launch_player_modal"], td.player a[href*="P="]');
    if (!links.length) return;
    loadInjuries().then(function (m) {
      links.forEach(function (a) {
        var pid = playerIdFromLink(a), inj = pid && m[pid];
        var row = a.closest("tr");
        if (!row || !inj || row.querySelector(".lg-inj")) return;
        var b = document.createElement("span");
        b.className = "warning moved-warning lg-inj lg-inj-" + inj.c;   // same markup the add-on uses, so it gets the add-on's badge style
        b.textContent = inj.c;
        b.title = inj.s + (inj.d ? " (" + inj.d + ")" : "");
        var photo = row.querySelector("td.pphoto");
        if (photo) {
          photo.classList.add("lg-inj-host"); photo.appendChild(b);
          // Pin to the photo's bottom-right corner, however wide the cell is.
          var img = photo.querySelector("img");
          if (img) {
            var place = function () {
              if (!img.offsetWidth) return;
              b.style.right = "auto"; b.style.bottom = "auto";
              b.style.left = (img.offsetLeft + img.offsetWidth - b.offsetWidth - 2) + "px";
              b.style.top = (img.offsetTop + img.offsetHeight - b.offsetHeight - 2) + "px";
            };
            b._lgPlace = place;
            place();
            if (!img.complete) img.addEventListener("load", place, { once: true });
          }
        }
        else { b.classList.remove("moved-warning"); b.classList.add("lg-inj-inline"); a.parentNode.insertBefore(b, a.nextSibling); }
      });
    });
  }

  window.addEventListener("resize", function () {
    document.querySelectorAll(".lg-inj").forEach(function (b) { if (b._lgPlace) b._lgPlace(); });
  });

  function enhance(root) { wrapTables(root); highlightMine(root); addIcons(root); addPhotos(root); liveDuel(); retargetLiveScoring(); winProb(); injuryBadges(); fitSoon(); }

  // ---------- Boot ----------
  function boot() {
    document.documentElement.classList.add("lg-skin");
    // MFL prints a header message inside .pagebody, below its own page title. Lift the ticker and
    // banner to the very top of the page so they run full width on every screen size.
    ["lg-header", "ticker"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode !== document.body) document.body.insertBefore(el, document.body.firstChild);
    });
    var host = buildHeader();
    var nav = findNav();
    if (nav) { nav.classList.add("lg-nav"); markActive(nav); addHistoryLink(nav); placeNav(nav, host); }
    buildFooter();
    fillMyFranchiseLinks();
    enhance(document);
    // MFL loads some content after page load (tabs, modules): enhance that too.
    if ("MutationObserver" in window) {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return;
        pending = true;
        setTimeout(function () { pending = false; enhance(document); }, 250);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
