// Client-side search (with `/` shortcut & keyboard nav), copy-code buttons, anchor links, and Back-to-Top.
// Runs only in your browser; nothing is sent anywhere.
(function () {
  var input = document.getElementById("q");
  var list = document.getElementById("results");
  var here = location.pathname.split("/").pop() || "index.html";
  var activeIdx = -1;

  function words(s) { return s.toLowerCase().split(/\s+/).filter(Boolean); }

  function updateActive(links) {
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("r-active", i === activeIdx);
    }
    if (activeIdx >= 0 && links[activeIdx]) {
      links[activeIdx].scrollIntoView({ block: "nearest" });
    }
  }

  function show() {
    if (!input || !list || !window.DOCMAP_FEATURES) return;
    var q = words(input.value);
    list.textContent = "";
    activeIdx = -1;
    if (!q.length) return;
    var hits = window.DOCMAP_FEATURES.map(function (f) {
      var title = f[0].toLowerCase(), all = (f[0] + " " + f[2] + " " + f[3]).toLowerCase();
      var score = 0;
      for (var i = 0; i < q.length; i++) {
        if (all.indexOf(q[i]) < 0) return null;
        score += title.indexOf(q[i]) >= 0 ? 2 : 1;
      }
      return { f: f, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);

    if (!hits.length) {
      var li = document.createElement("li");
      li.className = "none";
      li.textContent = "Nothing found. Try another word, such as “compare”, “plan”, “mcp” or “agent”.";
      list.appendChild(li);
      return;
    }
    hits.forEach(function (h) {
      var f = h.f, page = f[1].split("#")[0];
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = page === here ? "#" + f[1].split("#")[1] : f[1];
      var t = document.createElement("span"); t.className = "r-title"; t.textContent = f[0];
      var s = document.createElement("span"); s.className = "r-sec";
      s.textContent = " · " + window.DOCMAP_SECTIONS[page];
      var d = document.createElement("span"); d.className = "r-line"; d.textContent = f[2];
      a.appendChild(t); a.appendChild(s); a.appendChild(d);
      li.appendChild(a); list.appendChild(li);
    });
  }

  if (input && list && window.DOCMAP_FEATURES) {
    input.addEventListener("input", show);
    input.addEventListener("keydown", function (e) {
      var links = list.querySelectorAll("a");
      if (e.key === "Escape") {
        input.value = "";
        show();
        input.blur();
      } else if (e.key === "ArrowDown" && links.length) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % links.length;
        updateActive(links);
      } else if (e.key === "ArrowUp" && links.length) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + links.length) % links.length;
        updateActive(links);
      } else if (e.key === "Enter" && activeIdx >= 0 && links[activeIdx]) {
        e.preventDefault();
        links[activeIdx].click();
      }
    });

    // Quick-search tag chips (e.g. MCP, Compare, Plans)
    document.querySelectorAll(".search-tag").forEach(function (btn) {
      btn.addEventListener("click", function () {
        input.value = btn.getAttribute("data-q") || btn.textContent || "";
        show();
        input.focus();
      });
    });

    // Press `/` from anywhere to jump to search
    document.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      input.focus();
      input.select();
    });
    show();
  }

  // Copy-to-clipboard button on every <pre> block
  document.querySelectorAll("pre").forEach(function (pre) {
    if (!pre.parentNode || pre.parentNode.classList.contains("pre-wrap")) return;
    var wrap = document.createElement("div");
    wrap.className = "pre-wrap";
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", "Copy command to clipboard");
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code");
      var text = (code ? code.textContent : pre.textContent) || "";
      if (!navigator.clipboard || !navigator.clipboard.writeText) return;
      navigator.clipboard.writeText(text.trim()).then(function () {
        btn.textContent = "Copied ✓";
        btn.classList.add("copied");
        setTimeout(function () {
          btn.textContent = "Copy";
          btn.classList.remove("copied");
        }, 1800);
      });
    });
    wrap.appendChild(btn);
  });

  // Subtle `#` direct-link icon on feature cards with an id
  document.querySelectorAll(".story > li[id]").forEach(function (li) {
    var h = li.querySelector("h2.day");
    if (!h || h.querySelector(".anchor-link")) return;
    var a = document.createElement("a");
    a.className = "anchor-link";
    a.href = "#" + li.id;
    a.textContent = "#";
    a.title = "Link to this feature";
    a.setAttribute("aria-label", "Link to " + (h.textContent || "this feature"));
    h.insertAdjacentElement("afterend", a);
  });

  // Floating Back-to-Top button
  var topBtn = document.createElement("button");
  topBtn.type = "button";
  topBtn.className = "back-top";
  topBtn.textContent = "↑ Top";
  topBtn.setAttribute("aria-label", "Back to top");
  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(topBtn);
  function toggleTop() {
    topBtn.classList.toggle("show", window.scrollY > 420);
  }
  window.addEventListener("scroll", toggleTop, { passive: true });
  toggleTop();

  // Video chapter jump buttons (Start page intro video)
  var video = document.getElementById("intro-video");
  var chapterBtns = document.querySelectorAll(".chapter-btn[data-time]");
  if (video && chapterBtns.length) {
    chapterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var t = Number(btn.getAttribute("data-time") || 0);
        video.currentTime = t;
        video.play().catch(function () {});
        chapterBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      });
    });
    video.addEventListener("timeupdate", function () {
      var cur = video.currentTime;
      var active = chapterBtns[0];
      chapterBtns.forEach(function (btn) {
        if (cur >= Number(btn.getAttribute("data-time") || 0)) active = btn;
      });
      chapterBtns.forEach(function (b) { b.classList.toggle("is-active", b === active); });
    });
  }

  // Quick Start tabs (VS Code / AI & MCP / Chrome)
  var tabBtns = document.querySelectorAll(".tab-btn[data-tab]");
  if (tabBtns.length) {
    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-tab");
        tabBtns.forEach(function (b) { b.setAttribute("aria-selected", b === btn ? "true" : "false"); });
        document.querySelectorAll(".tab-panel[data-panel]").forEach(function (p) {
          p.hidden = p.getAttribute("data-panel") !== id;
        });
      });
    });
  }

  // Features page category filter (All / Read / Trust / Find / Write)
  var filterBtns = document.querySelectorAll(".filter-btn[data-cat]");
  var featCards = document.querySelectorAll(".feat-card[data-cat]");
  if (filterBtns.length && featCards.length) {
    function applyFilter(cat) {
      filterBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-cat") === cat ? "true" : "false");
      });
      featCards.forEach(function (c) {
        c.hidden = cat !== "all" && c.getAttribute("data-cat") !== cat;
      });
    }
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.getAttribute("data-cat") || "all");
      });
    });
    var hash = (location.hash || "").replace(/^#/, "");
    if (hash === "read" || hash === "trust" || hash === "find" || hash === "write") {
      applyFilter(hash);
    }
  }
})();
