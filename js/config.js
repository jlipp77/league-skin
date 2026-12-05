/*
 * League skin configuration: the only JS file the commissioner should need to edit.
 * Everything else reads from window.LEAGUE_SKIN.
 */
window.LEAGUE_SKIN = Object.assign({
  // ---- Branding ---------------------------------------------------------
  leagueName: "PDA Dynasty",       // wordmark in the header + footer
  founded: "2025",                 // footer: "LEAGUE NAME · Est. YEAR"

  // ---- MFL ---------------------------------------------------------------
  // Leave null: both are read from the page URL (e.g. /2026/home/12345).
  // Set them only if auto-detection fails.
  leagueId: null,
  // Team number of the commissioner's own team (Targaryen Dynasty), used when signed in as commissioner.
  commissionerTeam: "0001",
  year: null,

  // The page that holds <div id="history"> (the History & Trophies page).
  // MFL shows one home-page message on its own page at /{Y}/options?L={L}&O=247&SEQNO=n.
  // Used by the History icon button and the footer link. null hides those links.
  historyPageUrl: "/{Y}/options?L={L}&O=247&SEQNO=1",

  // Page with the MFLScripts scoreboard (home-page message #2), used instead of MFL's own Live Scoring
  // page everywhere (icon row, footer, MFL menu, ticker). null = keep MFL's Live Scoring page.
  liveScoringUrl: "/{Y}/options?L={L}&O=247&SEQNO=2",

  // ---- Ticker ------------------------------------------------------------
  pollSeconds: 60,                 // never set below 60
  tickerSpeed: 60,                 // scroll speed in pixels per second
  // Where tapping a matchup goes. {Y}=year {L}=league id {W}=week {F}=first franchise id
  matchupUrl: "/{Y}/ajax_ls?L={L}&W={W}",

  // NFL game windows in US Eastern time: [weekday 0=Sun..6=Sat, startHour, endHour].
  // endHour above 24 runs past midnight. Ticker polls every pollSeconds inside these,
  // and also whenever MFL reports players currently playing.
  gameWindows: [
    [4, 19, 25.5],   // Thursday night
    [6, 12, 25.5],   // Saturday (late season only; harmless otherwise)
    [0, 9, 25.5],    // Sunday (incl. London games), into Monday 1:30am
    [1, 19, 25.5]    // Monday night
  ],

  // ---- Banner header -----------------------------------------------------
  // Leave null for the built-in navy banner (logo + league name).
  // For custom artwork, upload it (e.g. img/banner.jpg, ~1600x300) and set "img/banner.jpg".
  bannerImage: null,
  tagline: null,                   // line under the name; null = "EST. <founded>"

  // ---- Icon button row ---------------------------------------------------
  // Big shortcuts under the banner (swipe sideways on phones). Reorder, remove or add.
  // icon: one of myteam lineup scores standings trades adddrop rosters schedule
  //       players draft ir history news
  // href: {Y}=year {L}=league id {F}=the signed-in owner's team. These are MFL's standard page addresses.
  iconButtons: [
    { label: "My Team",          icon: "myteam",    href: "/{Y}/options?L={L}&O=07&F={F}" },   // {F} = your own team
    { label: "Submit Lineup",    icon: "lineup",    href: "/{Y}/lineup?L={L}" },
    { label: "Live Scoring",     icon: "scores",    href: "/{Y}/ajax_ls?L={L}" },   // sent to liveScoringUrl when set
    { label: "Standings",        icon: "standings", href: "/{Y}/standings?L={L}" },
    { label: "Trades",           icon: "trades",    href: "/{Y}/options?L={L}&O=05" },
    { label: "Add / Drop",       icon: "adddrop",   href: "/{Y}/add_drop?L={L}" },
    { label: "Rosters",          icon: "rosters",   href: "/{Y}/options?L={L}&O=07" },
    { label: "Schedule",         icon: "schedule",  href: "/{Y}/options?L={L}&O=15" },
    { label: "History",          icon: "history",   href: "history" }   // "history" = historyPageUrl
  ],

  // ---- Footer ------------------------------------------------------------
  footerChampion: true,            // show the defending champ (from data/history.json)
  footerLinks: [
    { title: "Manage", links: [
      ["Submit Lineup", "/{Y}/lineup?L={L}"],
      ["Add / Drop", "/{Y}/add_drop?L={L}"],
      ["Trades", "/{Y}/options?L={L}&O=05"],
      ["Injured Reserve", "/{Y}/options?L={L}&O=18"] ] },
    { title: "League", links: [
      ["Standings", "/{Y}/standings?L={L}"],
      ["Rosters", "/{Y}/options?L={L}&O=07"],
      ["Schedule", "/{Y}/options?L={L}&O=15"],
      ["Live Scoring", "/{Y}/ajax_ls?L={L}"] ] },
    { title: "Players", links: [
      ["Player Stats", "/{Y}/options?L={L}&O=08"],
      ["Transactions", "/{Y}/options?L={L}&O=03"],
      ["Draft Results", "/{Y}/options?L={L}&O=17"],
      ["News", "/{Y}/news_articles?L={L}"] ] },
    { title: "Clubhouse", links: [
      ["Home", "/{Y}/home/{L}"],
      ["History & Trophies", "history"],
      ["Message Board", "/{Y}/options?L={L}&O=28"],
      ["League Rules", "/{Y}/options?L={L}&O=26"] ] }
  ],

  // CSS selectors tried, in order, to find MFL's main menu. If MFL renames its
  // menu, put the new selector first.
  navSelectors: [".myfantasyleague_menu", "#myfantasyleague_menu", "#menus", ".mainmenu"],

  // Add franchise icons (or initials) next to team names in tables.
  franchiseIcons: true,

  // ---- Player photos -----------------------------------------------------
  // Headshots next to player names. "rosters" = roster + franchise pages only,
  // "all" = every player table (lineups, free agents, box scores…), false = off.
  playerPhotos: "rosters",
  // Image sources ({P} = MFL player id, {T} = NFL team code). These are the free
  // MFL headshot library at mflscripts.com, which many MFL leagues use.
  // If a photo is missing, the player's initials show instead.
  playerPhotoUrl: "https://www.mflscripts.com/playerImages_96x96/mfl_{P}.png",
  teamPhotoUrl: "https://www.mflscripts.com/playerImages_96x96/mfl_{T}.svg"   // coaches + team defenses
}, window.LEAGUE_SKIN || {});
