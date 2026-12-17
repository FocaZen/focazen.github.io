(function () {
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Nav border once the page scrolls.
  var nav = document.querySelector(".nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Scroll reveal.
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Accordions: one open at a time; open the one named in the URL hash.
  document.querySelectorAll("[data-accordion]").forEach(function (root) {
    var list = Array.prototype.slice.call(root.querySelectorAll("details"));
    list.forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        list.forEach(function (other) { if (other !== item) other.open = false; });
      });
    });
  });
  function openFromHash() {
    var id = (location.hash || "").replace(/^#/, "");
    if (!id) return;
    var el = document.getElementById(id);
    var details = el && (el.tagName.toLowerCase() === "details" ? el : el.closest("details"));
    if (details) details.open = true;
  }
  openFromHash();
  window.addEventListener("hashchange", openFromHash);

  // Reviews carousel arrows.
  var track = document.querySelector("[data-carousel]");
  if (track) {
    document.querySelectorAll("[data-scroll]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = track.querySelector(".card");
        var step = card ? card.getBoundingClientRect().width + 18 : 318;
        track.scrollBy({ left: step * Number(btn.getAttribute("data-scroll")), behavior: reduce ? "auto" : "smooth" });
      });
    });
  }

  // Cookie consent: Google Analytics only runs after the visitor accepts (see the head of each page).
  var CONSENT_KEY = "focazen-consent";
  function readConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function saveConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {} }
  function deleteAnalyticsCookies() {
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (!/^_ga/.test(name)) return;
      [location.hostname, "." + location.hostname, ""].forEach(function (d) {
        document.cookie = name + "=; Max-Age=0; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }
  var banner = document.createElement("div");
  banner.className = "consent";
  banner.setAttribute("role", "region");
  banner.setAttribute("aria-label", "Cookie consent");
  banner.hidden = true;
  banner.innerHTML =
    '<p><strong>Can we count your visit?</strong> We\'d like to use Google Analytics to see which pages people read. ' +
    'It sets cookies and only runs if you say yes. <a href="/privacy-policy.html#analytics">Privacy policy</a></p>' +
    '<div class="consent-actions">' +
    '<button type="button" class="btn btn-ghost btn-sm" data-consent="denied">Decline</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-consent="granted">Accept</button>' +
    "</div>";
  document.body.appendChild(banner);
  banner.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-consent]");
    if (!btn) return;
    var choice = btn.getAttribute("data-consent");
    var wasOn = !!window.focaGA;
    saveConsent(choice);
    banner.hidden = true;
    if (choice === "granted") {
      if (window.focaLoadGA) window.focaLoadGA();
    } else if (wasOn) {
      window["ga-disable-G-LXV2P92JJ3"] = true; // Google's opt-out switch: stop sending right away
      deleteAnalyticsCookies();
      location.reload();
    } else {
      deleteAnalyticsCookies();
    }
  });
  if (!readConsent()) banner.hidden = false;
  document.querySelectorAll("[data-cookie-settings]").forEach(function (b) {
    b.addEventListener("click", function () { banner.hidden = false; banner.querySelector("button").focus(); });
  });

  // Status-bar clock on the timer card.
  var clock = document.querySelector("[data-clock]");
  if (clock) {
    var showTime = function () {
      var d = new Date();
      clock.textContent = d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes();
    };
    showTime();
    setInterval(showTime, 15000);
  }

  // A small working Pomodoro timer, drawn like Foca's timer screen.
  var card = document.querySelector("[data-timer]");
  if (card) {
    var FOCUS = 25 * 60, BREAK = 5 * 60, ROUNDS = 4;
    var timeEl = card.querySelector("[data-time]");
    var labelEl = card.querySelector("[data-label]");
    var tagEl = card.querySelector("[data-tag]");
    var arc = card.querySelector(".arc");
    var toggle = card.querySelector("[data-toggle]");
    var r = Number(arc.getAttribute("r"));
    var C = 2 * Math.PI * r;
    arc.style.strokeDasharray = C;

    var mode = "focus", round = 0, total = FOCUS, left = FOCUS, endAt = 0, tick = null;

    function fmt(s) {
      var m = Math.floor(s / 60), x = s % 60;
      return (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x;
    }
    function render() {
      timeEl.textContent = fmt(left);
      arc.style.strokeDashoffset = C * (left / total);
      var running = !!tick;
      if (mode === "focus") {
        labelEl.textContent = running ? "Stay focused" : (left === total ? round + "/" + ROUNDS + " · Start to focus" : "Paused");
        tagEl.hidden = false;
      } else {
        labelEl.textContent = running ? "Take a break" : "Break · paused";
        tagEl.hidden = true;
      }
      card.classList.toggle("is-break", mode === "break");
      toggle.setAttribute("aria-label", running ? "Pause" : "Start");
      toggle.innerHTML = running
        ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
      document.title = running ? fmt(left) + " · " + (mode === "focus" ? "Focus" : "Break") + " · Foca" : baseTitle;
    }
    function step() {
      left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      if (left === 0) {
        stop();
        if (mode === "focus") { round = Math.min(ROUNDS, round + 1); mode = "break"; total = left = BREAK; }
        else { mode = "focus"; total = left = FOCUS; if (round >= ROUNDS) round = 0; }
      }
      render();
    }
    function start() { endAt = Date.now() + left * 1000; tick = setInterval(step, 250); render(); }
    function stop() { clearInterval(tick); tick = null; }
    var baseTitle = document.title;
    toggle.addEventListener("click", function () { if (tick) { stop(); render(); } else { start(); } });
    render();
  }
})();
