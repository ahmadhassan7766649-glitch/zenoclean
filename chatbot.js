/* ZenoClean chat widget. Ek hi file, koi library nahi chahiye.
   index.html mein <script src="script.js"></script> ke baad add karein:
   <script src="chatbot.js" defer></script>
*/
(function () {
  var WA_NUMBER = "923394735212";
  var API_URL = "/api/chat";
  var GREETING =
    "Assalam o Alaikum! Main ZenoClean ka assistant hun. Aap ko kis qisam ki cleaning chahiye? / Hi! What kind of cleaning do you need?";

  // Colors: site ke brand colors (styles.css se). Agar rang alag ho to sirf ye 3 values badal dein
  var C = { main: "#0e7f93", dark: "#0a5c6b", soft: "#f2fafa" };

  var css =
    ".zc-btn{position:fixed;right:20px;bottom:92px;z-index:99999;width:58px;height:58px;border-radius:50%;border:0;background:" + C.main + ";color:#fff;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}" +
    ".zc-btn:hover{background:" + C.dark + "}" +
    ".zc-btn:focus-visible,.zc-in:focus-visible,.zc-send:focus-visible,.zc-x:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}" +
    ".zc-win{position:fixed;right:20px;bottom:162px;z-index:99999;width:360px;max-width:calc(100vw - 24px);height:520px;max-height:calc(100vh - 180px);background:#fff;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;font:15px/1.45 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2937}" +
    ".zc-win.zc-open{display:flex}" +
    ".zc-head{background:" + C.main + ";color:#fff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between}" +
    ".zc-head b{font-size:16px}.zc-head small{display:block;opacity:.85;font-size:12px}" +
    ".zc-x{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:2px 6px}" +
    ".zc-body{flex:1;overflow-y:auto;padding:14px;background:#f8faf9;display:flex;flex-direction:column;gap:8px}" +
    ".zc-m{max-width:85%;padding:9px 12px;border-radius:12px;white-space:pre-wrap;word-wrap:break-word}" +
    ".zc-bot{background:#fff;border:1px solid #e5e7eb;align-self:flex-start;border-bottom-left-radius:4px}" +
    ".zc-me{background:" + C.main + ";color:#fff;align-self:flex-end;border-bottom-right-radius:4px}" +
    ".zc-wa{align-self:flex-start;background:#25d366;color:#fff;text-decoration:none;font-weight:600;padding:10px 14px;border-radius:10px}" +
    ".zc-wa:hover{background:#1ebe5a}" +
    ".zc-chips{display:flex;flex-wrap:wrap;gap:6px}" +
    ".zc-chip{background:" + C.soft + ";color:" + C.dark + ";border:1px solid " + C.main + ";border-radius:16px;padding:5px 10px;font-size:13px;cursor:pointer}" +
    ".zc-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}" +
    ".zc-in{flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:9px 10px;font:inherit;min-width:0}" +
    ".zc-send{background:" + C.main + ";color:#fff;border:0;border-radius:8px;padding:0 14px;font:inherit;font-weight:600;cursor:pointer}" +
    ".zc-send:disabled{opacity:.5;cursor:default}" +
    "@media (prefers-reduced-motion:no-preference){.zc-win.zc-open{animation:zcin .18s ease-out}@keyframes zcin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}}";

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var btn = document.createElement("button");
  btn.className = "zc-btn";
  btn.setAttribute("aria-label", "Chat with ZenoClean");
  btn.innerHTML =
    '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  var win = document.createElement("div");
  win.className = "zc-win";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "ZenoClean chat");
  win.innerHTML =
    '<div class="zc-head"><div><b>ZenoClean</b><small>Free quote ke liye poochein</small></div><button class="zc-x" aria-label="Close chat">&times;</button></div>' +
    '<div class="zc-body" aria-live="polite"></div>' +
    '<form class="zc-form"><input class="zc-in" type="text" maxlength="500" placeholder="Apna message likhein..." aria-label="Message" autocomplete="off"><button class="zc-send" type="submit">Send</button></form>';

  document.body.appendChild(btn);
  document.body.appendChild(win);

  var body = win.querySelector(".zc-body");
  var form = win.querySelector(".zc-form");
  var input = win.querySelector(".zc-in");
  var send = win.querySelector(".zc-send");
  var history = [];
  var busy = false;
  var started = false;

  function add(text, cls) {
    var d = document.createElement("div");
    d.className = "zc-m " + cls;
    d.textContent = text;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
    return d;
  }

  function addWhatsApp(summary) {
    var msg =
      "Assalam o Alaikum, mujhe ZenoClean se quote chahiye.\n" + summary;
    var a = document.createElement("a");
    a.className = "zc-wa";
    a.target = "_blank";
    a.rel = "noopener";
    a.href = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
    a.textContent = "WhatsApp par quote bhejein";
    body.appendChild(a);
    body.scrollTop = body.scrollHeight;
  }

  function start() {
    if (started) return;
    started = true;
    add(GREETING, "zc-bot");
    var chips = document.createElement("div");
    chips.className = "zc-chips";
    ["Home cleaning", "Deep cleaning", "Office cleaning", "Packages", "Free quote"].forEach(function (t) {
      var c = document.createElement("button");
      c.type = "button";
      c.className = "zc-chip";
      c.textContent = t;
      c.onclick = function () {
        chips.remove();
        ask(t);
      };
      chips.appendChild(c);
    });
    body.appendChild(chips);
  }

  function ask(text) {
    if (busy || !text.trim()) return;
    busy = true;
    send.disabled = true;
    add(text, "zc-me");
    history.push({ role: "user", content: text });
    var typing = add("...", "zc-bot");

    fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    })
      .then(function (r) {
        if (r.status === 429) throw new Error("rate");
        if (!r.ok) throw new Error("bad status");
        return r.json();
      })
      .then(function (data) {
        var reply = (data.reply || "").trim();
        var m = reply.match(/\[\[WA:\s*([\s\S]*?)\]\]/);
        var clean = reply.replace(/\[\[WA:[\s\S]*?\]\]/g, "").trim();
        typing.textContent = clean || "Maazrat, dobara try karein.";
        history.push({ role: "assistant", content: clean || reply });
        if (m) addWhatsApp(m[1].trim());
      })
      .catch(function (err) {
        typing.textContent =
          err && err.message === "rate"
            ? "Bohat zyada messages ho gaye. Thori dair baad dobara try karein, ya seedha WhatsApp par rabta karein."
            : "Maazrat, abhi masla aa gaya. Aap seedha WhatsApp par rabta kar sakte hain.";
        addWhatsApp("");
        history.pop();
      })
      .finally(function () {
        busy = false;
        send.disabled = false;
        input.focus();
      });
  }

  btn.onclick = function () {
    win.classList.toggle("zc-open");
    if (win.classList.contains("zc-open")) {
      start();
      input.focus();
    }
  };
  win.querySelector(".zc-x").onclick = function () {
    win.classList.remove("zc-open");
    btn.focus();
  };
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && win.classList.contains("zc-open")) {
      win.classList.remove("zc-open");
      btn.focus();
    }
  });
  form.onsubmit = function (e) {
    e.preventDefault();
    var t = input.value;
    input.value = "";
    ask(t);
  };
})();
