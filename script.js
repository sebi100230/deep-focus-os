(() => {
  "use strict";
  const root = document.getElementById("app");
  const $ = (selector) => root.querySelector(selector);
  const $$ = (selector) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = "deep-focus-os-materials-v1";

  let activeWindow = null;
  let remaining = 40 * 60;
  let timerRunning = false;
  let timerInterval = null;
  let materials = loadMaterials();
  let selectedGame = "reaction";
  let gameTimeout = null;
  let memorySequence = [];
  let memoryIndex = 0;

  function loadMaterials() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function persistMaterials() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(materials));
    } catch {
      showToast("Storage is full. Try removing a large file.");
    }
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 2300);
  }

  function updateClock() {
    const now = new Date();
    const hour = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const time = `${hour % 12 || 12}:${minutes}`;
    const fullTime = `${time} ${hour >= 12 ? "PM" : "AM"}`;
    $("#bigclock").textContent = time;
    $("#topclock").textContent = fullTime;
    $("#longdate").textContent = now.toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric"
    }).toUpperCase();
    $("#tasktime").innerHTML = `${fullTime}<br><span>${now.toLocaleDateString()}</span>`;
  }

  function openWindow(id) {
    $$(".window").forEach((win) => {
      win.classList.remove("open");
      win.classList.add("min");
      win.setAttribute("aria-hidden", "true");
    });
    const win = $("#" + id);
    if (!win) return;
    win.classList.remove("min");
    win.classList.add("open");
    win.setAttribute("aria-hidden", "false");
    activeWindow = id;
    $$("[data-open]").forEach((button) => {
      button.classList.toggle("active", button.dataset.open === id);
    });
  }

  function closeWindow(win) {
    if (!win) return;
    win.classList.remove("open");
    win.classList.add("min");
    win.setAttribute("aria-hidden", "true");
    activeWindow = null;
    $$("[data-open]").forEach((button) => button.classList.remove("active"));
  }

  $$("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openWindow(button.dataset.open));
  });
  $$("[data-close], [data-min]").forEach((button) => {
    button.addEventListener("click", () => closeWindow(button.closest(".window")));
  });
  $("#home").addEventListener("click", () => {
    if (activeWindow) closeWindow($("#" + activeWindow));
    else showToast("You're back at your desktop.");
  });
  $("#toFiles").addEventListener("click", () => openWindow("files"));

  // Focus timer
  function renderTimer() {
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    $("#timer").textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    $("#progress").style.width = `${((2400 - remaining) / 2400) * 100}%`;
  }

  function pauseTimer() {
    timerRunning = false;
    window.clearInterval(timerInterval);
    timerInterval = null;
  }

  $("#startTimer").addEventListener("click", () => {
    if (timerRunning) {
      pauseTimer();
      $("#startTimer").textContent = "Resume";
      $("#timerstatus").textContent = "Paused. Pick it up when you're ready.";
      return;
    }
    if (remaining <= 0) remaining = 2400;
    timerRunning = true;
    $("#startTimer").textContent = "Pause";
    $("#timerstatus").textContent = "One thing at a time.";
    timerInterval = window.setInterval(() => {
      remaining -= 1;
      renderTimer();
      if (remaining <= 0) {
        pauseTimer();
        $("#startTimer").textContent = "Start again";
        $("#timerstatus").textContent = "Session complete. Nicely done.";
        showToast("You finished your focus session.");
      }
    }, 1000);
  });

  $("#resetTimer").addEventListener("click", () => {
    pauseTimer();
    remaining = 2400;
    renderTimer();
    $("#startTimer").textContent = "Start session";
    $("#timerstatus").textContent = "Timer reset.";
  });

  $("#endTimer").addEventListener("click", () => {
    pauseTimer();
    remaining = 2400;
    renderTimer();
    $("#startTimer").textContent = "Start session";
    $("#timerstatus").textContent = "Session finished.";
  });

  // Saved materials
  function renderMaterials(filter = "") {
    const list = $("#materiallist");
    list.replaceChildren();
    const normalized = filter.toLowerCase();
    const matches = materials.filter((item) =>
      `${item.title} ${item.text}`.toLowerCase().includes(normalized)
    );

    if (!matches.length) {
      const empty = document.createElement("div");
      empty.className = "sub";
      empty.textContent = filter
        ? "No matching materials found."
        : "Nothing here just yet. Save some notes from the Study room.";
      list.append(empty);
      return;
    }

    matches.forEach((item) => {
      const row = document.createElement("div");
      row.className = "material";
      const title = document.createElement("span");
      title.textContent = `▤  ${item.title}`;
      const actions = document.createElement("span");
      const open = document.createElement("button");
      open.textContent = "Open";
      open.addEventListener("click", () => {
        $("#studytitle").value = item.title;
        $("#studyinput").value = item.text;
        openWindow("study");
      });
      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        materials = materials.filter((candidate) => candidate.id !== item.id);
        persistMaterials();
        renderMaterials($("#fileSearch").value);
        showToast("Material removed.");
      });
      actions.append(open, remove);
      row.append(title, actions);
      list.append(row);
    });
  }

  $("#saveStudy").addEventListener("click", () => {
    const title = $("#studytitle").value.trim() || "Untitled notes";
    const text = $("#studyinput").value.trim();
    if (!text) {
      showToast("Write or paste something first.");
      return;
    }
    materials.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title, text });
    persistMaterials();
    renderMaterials($("#fileSearch").value);
    showToast("Notes saved to your library.");
  });

  $("#fileSearch").addEventListener("input", (event) => renderMaterials(event.target.value));
  $("#fileupload").addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const text = await file.text();
    materials.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: file.name,
      text
    });
    persistMaterials();
    renderMaterials($("#fileSearch").value);
    event.target.value = "";
    showToast("File added to your library.");
  });

  // AI interface demo. Replace this local responder with a secure backend for real AI.
  function addMessage(text, fromUser = false) {
    const bubble = document.createElement("div");
    bubble.className = fromUser ? "bubble me" : "bubble";
    bubble.textContent = text;
    $("#chat").append(bubble);
    $("#chat").scrollTop = $("#chat").scrollHeight;
  }

  function localReply(question) {
    const q = question.toLowerCase();
    if (/quiz|test|practice/.test(q)) {
      return "Here's a quick way to check your understanding: explain the main idea without looking at your notes, give an example, and identify one thing you still find confusing. Tell me the subject and I can make the questions more specific.";
    }
    if (/explain|what is|how does|help/.test(q)) {
      return "Let's take it one step at a time. Start with the main idea, then look at how each part connects. Share the exact question or paste your notes and I can walk through it with you.";
    }
    if (/study|plan|organize/.test(q)) {
      return "Try a simple routine: spend 10 minutes reviewing, 15 minutes practicing from memory, and 10 minutes checking your mistakes. Leave a few minutes to write down what you want to revisit.";
    }
    return "Tell me a little more about what you're trying to figure out. A question, a paragraph from your notes, or even a rough idea is a good place to start.";
  }

  function sendMessage() {
    const input = $("#prompt");
    const question = input.value.trim();
    if (!question) return;
    input.value = "";
    addMessage(question, true);
    window.setTimeout(() => addMessage(localReply(question)), 300);
  }

  $("#send").addEventListener("click", sendMessage);
  $("#prompt").addEventListener("keydown", (event) => {
    if (event.key === "Enter") sendMessage();
  });
  $$(".suggestion").forEach((button) => {
    button.addEventListener("click", () => {
      $("#prompt").value = button.textContent;
      sendMessage();
    });
  });

  // Mini-games
  $("#reaction").addEventListener("click", () => {
    selectedGame = "reaction";
    $("#gameheading").textContent = "Reaction Rush";
    $("#gamedesc").textContent = "Wait for the target to appear, then click it as quickly as you can.";
    $("#gameoverlay").textContent = "Press Play when you're ready.";
    $("#target").style.display = "none";
  });

  $("#memory").addEventListener("click", () => {
    selectedGame = "memory";
    $("#gameheading").textContent = "Memory Grid";
    $("#gamedesc").textContent = "Watch the sequence, then repeat it by clicking the tiles.";
    $("#gameoverlay").textContent = "Press Play when you're ready.";
    $("#target").style.display = "none";
  });

  $("#gameStart").addEventListener("click", () => {
    window.clearTimeout(gameTimeout);
    $("#gamescore").textContent = "";

    if (selectedGame === "reaction") {
      const target = $("#target");
      const area = $("#gamearea");
      $("#gameoverlay").textContent = "Wait for it...";
      target.style.display = "none";
      gameTimeout = window.setTimeout(() => {
        target.style.left = `${Math.random() * Math.max(0, area.clientWidth - 48)}px`;
        target.style.top = `${Math.random() * Math.max(0, area.clientHeight - 48)}px`;
        target.style.display = "block";
        $("#gameoverlay").textContent = "";
        const startedAt = performance.now();
        target.onclick = () => {
          const elapsed = Math.round(performance.now() - startedAt);
          target.style.display = "none";
          $("#gameoverlay").textContent = `You reacted in ${elapsed} milliseconds.`;
          $("#gamescore").textContent = `${elapsed} ms`;
          showToast("Nice reflexes.");
        };
      }, 1000 + Math.random() * 2200);
      return;
    }

    memorySequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
    memoryIndex = 0;
    const colors = ["#c49a75", "#799b9d", "#aa8c9d", "#9eae8c"];
    const overlay = $("#gameoverlay");
    overlay.replaceChildren();
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(2,75px);gap:9px;justify-content:center;align-content:center;height:100%;width:100%";
    colors.forEach((color, index) => {
      const tile = document.createElement("button");
      tile.style.cssText = `background:${color};border:0;border-radius:9px;opacity:.65;cursor:pointer`;
      tile.setAttribute("aria-label", `Memory tile ${index + 1}`);
      tile.addEventListener("click", () => {
        if (index === memorySequence[memoryIndex]) {
          memoryIndex += 1;
          if (memoryIndex === memorySequence.length) {
            overlay.textContent = "Pattern remembered. Well done!";
            $("#gamescore").textContent = "Completed";
            showToast("You got the whole pattern.");
          }
        } else {
          overlay.textContent = "Not quite. Start again!";
          memoryIndex = 0;
        }
      });
      grid.append(tile);
    });
    overlay.append(grid);
    memorySequence.forEach((tileIndex, index) => {
      window.setTimeout(() => {
        const tile = grid.children[tileIndex];
        if (!tile) return;
        tile.style.opacity = "1";
        window.setTimeout(() => { tile.style.opacity = ".55"; }, 330);
      }, 600 + index * 650);
    });
  });

  updateClock();
  window.setInterval(updateClock, 10000);
  renderTimer();
  renderMaterials();
})();
