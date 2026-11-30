/* Got Your 6 Towing & Recovery: small enhancements. The site works without JS. */
(function () {
  "use strict";

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("main-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Open / closed status (shop time: America/New_York) ---------- */
  var HOURS = {"0": [0, 1440], "1": [0, 1440], "2": [0, 1440], "3": [0, 1440], "4": [0, 1440], "5": [0, 1440], "6": [0, 1440]}; // day: [open, close] in minutes after midnight
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function shopNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hour12: false
      }).formatToParts(new Date());
      var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
      var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
      var hour = parseInt(get("hour"), 10) % 24;
      return { day: day, minutes: hour * 60 + parseInt(get("minute"), 10) };
    } catch (err) {
      var d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function fmt(m) { var h = Math.floor(m / 60), mm = m % 60; return (h % 12 || 12) + (mm ? ":" + String(mm).padStart(2, "0") : "") + (h < 12 ? " AM" : " PM"); }

  function nextOpening(day, minutes) {
    for (var i = 0; i < 8; i++) {
      var d = (day + i) % 7;
      var h = HOURS[String(d)];
      if (!h) continue;
      if (i === 0 && minutes >= h[0]) continue;
      var when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[d];
      return "Opens " + when + " at " + fmt(h[0]);
    }
    return "";
  }

  var now = shopNow();
  var today = HOURS[String(now.day)];
  var isOpen = !!today && now.minutes >= today[0] && now.minutes < today[1];
  var allDay = !!today && today[0] === 0 && today[1] >= 1440;
  var message = isOpen ? (allDay ? "Open 24 hours" : "Open now until " + fmt(today[1])) : "Closed now · " + nextOpening(now.day, now.minutes);

  var status = document.querySelector("[data-open-status]");
  if (status) {
    status.innerHTML = "";
    var strong = document.createElement("strong");
    strong.textContent = isOpen ? "Open now" : "Closed now";
    if (!isOpen) strong.className = "closed";
    status.appendChild(strong);
    status.appendChild(document.createTextNode(isOpen
      ? (allDay ? " · 24 hours a day" : " · until " + fmt(today[1]))
      : " · " + nextOpening(now.day, now.minutes).replace("Opens", "opens")));
  }

  var pill = document.querySelector("[data-open-pill]");
  if (pill) {
    pill.textContent = message;
    pill.classList.add(isOpen ? "is-open" : "is-closed");
    pill.hidden = false;
  }

  var row = document.querySelector('.hours-table tr[data-day="' + now.day + '"]');
  if (row) row.classList.add("is-today");

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Appointment form ---------- */
  var form = document.getElementById("appt-form");
  if (!form) return;
  var statusBox = document.getElementById("form-status");
  var required = [
    { id: "f-name", test: function (v) { return v.trim().length > 1; } },
    { id: "f-phone", test: function (v) { return v.replace(/\D/g, "").length >= 10; } },
    { id: "f-issue", test: function (v) { return v.trim().length > 2; } }
  ];

  function showStatus(type, text) {
    statusBox.className = "form-status is-" + type;
    statusBox.textContent = text;
    statusBox.hidden = false;
  }

  function validate() {
    var firstBad = null;
    required.forEach(function (f) {
      var input = document.getElementById(f.id);
      var err = document.getElementById(f.id + "-err");
      var ok = f.test(input.value);
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      if (err) {
        err.hidden = ok;
        if (ok) input.removeAttribute("aria-describedby");
        else input.setAttribute("aria-describedby", err.id);
      }
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;

    var endpoint = form.getAttribute("action") || "";
    // Demo mode: endpoint not configured yet, so nothing is sent.
    if (endpoint.indexOf("YOUR_FORM_ID") !== -1) {
      showStatus("success", "Thanks! This is a demo, so nothing was sent. Once the site is live, requests go straight to the shop. To reach us now, call 336-991-5826.");
      form.reset();
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Sending…";

    fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("Request failed");
        showStatus("success", "Thanks! We got your request and will call you back during business hours.");
        form.reset();
      })
      .catch(function () {
        showStatus("error", "Sorry, that didn't go through. Please call us at 336-991-5826.");
      })
      .then(function () {
        button.disabled = false;
        button.textContent = "Send Request";
      });
  });
})();

/* Netlify free-plan badge (fixed, bottom-right): make room for it under the sticky
   mobile bar so it never covers the call / demo buttons. Harmless when there's no badge. */
(function () {
  "use strict";
  function lift() {
    var badge = document.getElementById("nl-badge-frame");
    if (!badge) return false;
    var h = Math.round(badge.getBoundingClientRect().height) || 64;
    document.documentElement.style.setProperty("--badge-lift", h + "px");
    document.documentElement.classList.add("has-host-badge");
    return true;
  }
  if (lift()) return;
  var mo = new MutationObserver(function () { if (lift()) mo.disconnect(); });
  mo.observe(document.body, { childList: true });
  setTimeout(function () { mo.disconnect(); }, 15000);
})();
