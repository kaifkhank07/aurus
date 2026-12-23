/*!
 * Aurus Concierge \u2014 website chatbot widget
 *
 * Self-hosted on auruslife.com, leads into the admin panel:
 *   <script src="/aurus-chat.js" data-leads="/api/chatbot-leads" data-ai="off" defer></script>
 *
 * Hosted on Netlify (with AI):
 *   <script src="https://aurus-chatbot.netlify.app/aurus-chat.js" defer></script>
 *
 * Attributes:
 *   data-leads      Backend endpoint for leads, e.g. "/api/chatbot-leads" (admin panel \u2192 Chatbot Leads)
 *   data-sheet      Google Apps Script web-app URL \u2014 leads go straight to the Google Sheet
 *   data-ai         "off" = no AI calls (built-in smart answers only)
 *   data-api        base URL of the Netlify functions (default: where this file is served from)
 *   data-residences URL of the residences JSON (default: /api/residences?limit=100 on the same site)
 *   data-open       "true" = open the chat on page load
 *   data-right / data-bottom   fixed button offset in px (default: auto \u2014 sits left of the site's own
 *                              floating Call / WhatsApp / scroll-top buttons so nothing overlaps)
 */
(function () {
  if (window.__aurusChat) return;
  window.__aurusChat = true;

  var script = document.currentScript || document.querySelector('script[src*="aurus-chat.js"]');
  var API = (script && script.getAttribute("data-api")) || (script && script.src ? new URL(script.src).origin : "");
  var AUTO_OPEN = script && script.getAttribute("data-open") === "true";
  var DEMO = window.AURUS_DEMO || null; // standalone preview: embedded data, no server
  var SHEET = script && script.getAttribute("data-sheet");
  var LEADS = script && script.getAttribute("data-leads");
  var SID = (function () { // one id per chat session \u2192 one lead record per visitor session
    try { var v = sessionStorage.getItem("aurus_chat_sid"); if (v) return v; v = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); sessionStorage.setItem("aurus_chat_sid", v); return v; }
    catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  })();
  var EVENT = { "Chat started": "chat_started", "Callback": "callback", "Callback details": "callback_details", "Visit": "visit", "Chat log": "chat_log", "Enquiry": "enquiry" };
  var AI_ON = !(script && script.getAttribute("data-ai") === "off");
  var RES_URL = (script && script.getAttribute("data-residences")) || "/api/residences?limit=100";

  var PHONE = "8238482384";
  var PHONE_LABEL = "82384 82384";
  var WA = "https://wa.me/91" + PHONE + "?text=" + encodeURIComponent("Hi Aurus, I'd like to know more about your residences.");
  var CITIES = ["Mumbai", "Pune", "Noida", "Ahmedabad", "Jalandhar"];

  // ---------- scripted answers ----------
  var A = {
    amenities:
      "Every Aurus residence is designed around ease:\n\u2022 Ensuite, smart rooms\n\u2022 Chef-prepared meals & our caf\u00e9, Origins by Aurus\n\u2022 High-speed fibre Wi-Fi\n\u2022 24/7 security and on-site wardens\n\u2022 Butler service, in-house salon, pickleball court\n\u2022 Airport transfers",
    community:
      "Life at Aurus goes beyond the room \u2014 resident events, rooftop gatherings, house parties, game nights, and The Aurus Year: a calendar of flagship experiences.",
    rent:
      "Rent depends on the city, residence and room type, so our team shares exact options personally. Leave your details and we'll call you with availability.",
    contact:
      "You can reach us on " + PHONE_LABEL + " (call or WhatsApp) or info@auruslife.com.\nConcierge desk: 10 AM \u2013 7 PM, every day.\nHQ: Sapphire Plaza, Vile Parle West, Mumbai.",
    managed:
      "AURUS Managed Residences are for working professionals \u2014 currently one residence in GIFT City, Gandhinagar. Want our team to share details?",
    safety:
      "Safety is built in: 24/7 security, on-site resident wardens round the clock, and residences located close to campuses.",
    food:
      "Meals are chef-prepared, and there's Origins by Aurus \u2014 our in-house caf\u00e9 \u2014 for everything in between.",
    fallback:
      "I don't have that detail right here, but our team will. Call or WhatsApp " + PHONE_LABEL + ", or leave your number and we'll reach you.",
  };

  var KEYWORDS = [
    [/rent|price|fee|cost|charges|kitna|kitne|budget|paisa/i, "rent"],
    [/amenit|facilit|wifi|wi-fi|gym|salon|pickleball|butler|laundry|room/i, "amenities"],
    [/food|meal|mess|khana|cafe|caf\u00e9|breakfast|dinner/i, "food"],
    [/safe|secur|warden|cctv|girls safe/i, "safety"],
    [/event|party|community|friends|life at/i, "community"],
    [/contact|call|number|phone|email|whatsapp|address|office/i, "contact"],
    [/working|professional|gift city|gandhinagar|managed/i, "managed"],
    [/visit|book|tour|dekhna|enquir|callback|call back/i, "LEAD"],
  ];

  // ---------- styles ----------
  var CSS = `
  :host{all:initial}
  *{box-sizing:border-box;font-family:Manrope,system-ui,-apple-system,Segoe UI,sans-serif}
  .fab{position:fixed;right:22px;bottom:22px;z-index:2147483000;display:flex;align-items:center;gap:10px;
    background:#20211E;color:#F5F3EE;border:0;border-radius:999px;padding:14px 20px 14px 16px;cursor:pointer;
    box-shadow:0 12px 32px rgba(0,0,0,.22);font-size:14px;font-weight:600;letter-spacing:.02em;transition:transform .2s}
  .fab:hover{transform:translateY(-2px)}
  .fab .dot{width:9px;height:9px;border-radius:50%;background:#7fb397;box-shadow:0 0 0 4px rgba(127,179,151,.25)}
  .fab.hide{display:none}
  .panel{position:fixed;right:22px;bottom:22px;z-index:2147483001;width:380px;max-width:calc(100vw - 24px);
    height:600px;max-height:calc(100vh - 44px);background:#F5F3EE;color:#20211E;border-radius:18px;overflow:hidden;
    display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.28);
    opacity:0;transform:translateY(16px) scale(.98);pointer-events:none;transition:opacity .22s,transform .22s}
  .panel.open{opacity:1;transform:none;pointer-events:auto}
  .hd{background:#20211E;color:#F5F3EE;padding:18px 18px 16px;display:flex;align-items:center;gap:12px}
  .logo{width:40px;height:40px;border-radius:50%;border:1px solid rgba(245,243,238,.35);display:grid;place-items:center;
    font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-size:22px}
  .ttl{flex:1;line-height:1.25}
  .ttl b{display:block;font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:21px;letter-spacing:.01em}
  .ttl span{font-family:"Space Mono",ui-monospace,monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
  .x{background:none;border:0;color:#F5F3EE;font-size:22px;cursor:pointer;opacity:.75;padding:4px 6px;line-height:1}
  .x:hover{opacity:1}
  .body{flex:1;overflow-y:auto;padding:18px 16px 8px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}
  .m{max-width:86%;padding:11px 14px;border-radius:14px;font-size:14px;line-height:1.5;white-space:pre-line;
    animation:in .25s ease}
  .bot{background:#fff;border:1px solid #E4E0D6;border-bottom-left-radius:4px;align-self:flex-start}
  .me{background:#527463;color:#fff;border-bottom-right-radius:4px;align-self:flex-end}
  .m a{color:#527463;font-weight:600}
  @keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  .chips{display:flex;flex-wrap:wrap;gap:7px;margin:2px 0 4px}
  .chip{background:transparent;border:1px solid #527463;color:#2f4a3d;border-radius:999px;padding:8px 13px;
    font-size:13px;font-weight:600;cursor:pointer;transition:background .15s,color .15s;text-decoration:none}
  .chip:hover{background:#527463;color:#fff}
  .chip.solid{background:#20211E;border-color:#20211E;color:#F5F3EE}
  .typing{display:flex;gap:4px;padding:14px}
  .typing i{width:6px;height:6px;border-radius:50%;background:#9a9a90;animation:b 1s infinite}
  .typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
  @keyframes b{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
  .ft{border-top:1px solid #E4E0D6;padding:10px 12px;display:flex;gap:8px;background:#F5F3EE}
  .ft input{flex:1;border:1px solid #D9D4C7;background:#fff;border-radius:999px;padding:11px 16px;font-size:14px;
    color:#20211E;outline:none}
  .ft input:focus{border-color:#527463}
  .ft button{width:42px;height:42px;border-radius:50%;border:0;background:#20211E;color:#F5F3EE;cursor:pointer;
    display:grid;place-items:center;flex:none}
  .ft button:disabled{opacity:.4;cursor:default}
  .note{text-align:center;font-family:"Space Mono",ui-monospace,monospace;font-size:9.5px;letter-spacing:.12em;
    text-transform:uppercase;color:#8b897f;padding:0 0 8px;background:#F5F3EE}
  .hp{position:absolute;left:-9999px}
  .gate{display:none;flex:1;overflow-y:auto;padding:26px 22px}
  .gated .gate{display:block}.gated .body,.gated .ft{display:none}
  .gate h3{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:28px;line-height:1.1;margin:0 0 8px}
  .gate p{font-size:14px;line-height:1.55;color:#5d5f57;margin:0 0 20px}
  .gate label{display:block;font-size:12.5px;font-weight:700;margin:0 0 14px;color:#20211E}
  .gate input{display:block;width:100%;margin-top:6px;border:1px solid #D9D4C7;background:#fff;border-radius:12px;padding:13px 14px;font-size:16px;color:#20211E;outline:none}
  .gate input:focus{border-color:#527463;box-shadow:0 0 0 3px rgba(82,116,99,.18)}
  .ph{display:flex;align-items:stretch;margin-top:6px}
  .ph span{display:grid;place-items:center;padding:0 12px;border:1px solid #D9D4C7;border-right:0;border-radius:12px 0 0 12px;background:#EEEBE3;font-size:15px;font-weight:600}
  .ph input{margin-top:0;border-radius:0 12px 12px 0}
  .gerr{min-height:18px;font-size:13px;color:#a2402e;margin:-4px 0 10px}
  .gate button{width:100%;border:0;border-radius:999px;background:#20211E;color:#F5F3EE;font-size:15px;font-weight:700;padding:14px;cursor:pointer}
  .gate button:disabled{opacity:.5}
  .gate small{display:block;margin-top:12px;font-size:11.5px;line-height:1.45;color:#8b897f;text-align:center}
  @media (max-width:480px){.panel{right:0;bottom:0;width:100vw;max-width:100vw;height:100%;max-height:100%;border-radius:0}
    .fab{right:14px;bottom:14px}}
  `;

  // fonts (shadow DOM can use fonts loaded on the page)
  if (!document.querySelector('link[data-aurus-fonts]')) {
    var lf = document.createElement("link");
    lf.rel = "stylesheet";
    lf.setAttribute("data-aurus-fonts", "");
    lf.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;600;700&family=Space+Mono&display=swap";
    document.head.appendChild(lf);
  }

  var host = document.createElement("div");
  host.id = "aurus-chat";
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    "<style>" + CSS + "</style>" +
    // '<button class="fab" aria-label="Chat with Aurus"><span class="dot"></span>Ask Aurus</button>' +
    '<button class="fab" aria-label="Chat with Aurus"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6V2H8"/><path d="M15 11v2"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M20 16a2 2 0 0 1-2 2H8.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 4 20.286V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/><path d="M9 11v2"/></svg>Ask Aurus</button>' +
    '<div class="panel" role="dialog" aria-label="Aurus Concierge">' +
    '<div class="hd"><div class="logo">A</div><div class="ttl"><b>Aurus Concierge</b><span>Usually replies instantly</span></div>' +
    '<button class="x" aria-label="Close">\u00d7</button></div>' +
    '<div class="gate"><h3>Before we begin</h3><p>Share your name and mobile number so our concierge can help you \u2014 and follow up if you need anything later.</p>' +
    '<form class="gf" novalidate><label>Your name<input class="gn" name="name" autocomplete="name" maxlength="80" placeholder="e.g. Priya Shah"></label>' +
    '<label>Mobile number<div class="ph"><span>+91</span><input class="gp" name="tel" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" placeholder="10-digit number"></div></label>' +
    '<div class="gerr" role="alert"></div><button type="submit">Start chat</button>' +
    '<small>By continuing, you agree that Aurus may contact you about your enquiry.</small></form></div>' +
    '<div class="body" aria-live="polite"></div>' +
    '<form class="ft"><input class="hp" name="website" tabindex="-1" autocomplete="off">' +
    '<input class="in" placeholder="Ask anything, in any language\u2026" maxlength="500" autocomplete="off">' +
    '<button type="submit" aria-label="Send"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
    '<div class="note">Aurus \u00b7 Luxury Student Residences</div></div>';

  var $ = function (s) { return root.querySelector(s); };
  var fab = $(".fab"), panel = $(".panel"), body = $(".body"), form = $(".ft"), input = $(".in"), hp = $(".hp");

  var KEY = "aurus_visitor";
  function store(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  var convo = [];     // structured transcript for the backend
  var history = [];   // for AI
  var transcript = []; // for sheet
  var mode = null;    // lead-form step
  var lead = {};
  var started = false, busy = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function linkify(s) {
    return esc(s)
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, function (u) {
        var label = /maps\/dir/.test(u) ? "Route & distance on Google Maps \u2192" : /hostel-details/.test(u) ? "View residence \u2192" : /maps\.|goo\.gl/.test(u) ? "Open map \u2192" : /\.pdf$/i.test(u) ? "Brochure (PDF) \u2192"
          : u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40);
        return '<a href="' + u + '" target="_blank" rel="noopener">' + label + "</a>";
      })
      .replace(/info@auruslife\.com/g, '<a href="mailto:info@auruslife.com">info@auruslife.com</a>')
      .replace(/82384 ?82384/g, '<a href="tel:+91' + PHONE + '">82384 82384</a>');
  }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function say(text, who, typed) {
    var d = document.createElement("div");
    d.className = "m " + (who === "me" ? "me" : "bot");
    d.innerHTML = who === "me" ? esc(text) : linkify(text);
    body.appendChild(d);
    transcript.push((who === "me" ? "U: " : "B: ") + text);
    convo.push({ from: who === "me" ? "visitor" : "bot", text: String(text).slice(0, 1500), at: new Date().toISOString(), typed: !!typed });
    scroll();
  }
  function chips(list) {
    clearChips();
    var w = document.createElement("div");
    w.className = "chips";
    list.forEach(function (c) {
      var el;
      if (c.href) { el = document.createElement("a"); el.href = c.href; el.target = "_blank"; el.rel = "noopener"; }
      else { el = document.createElement("button"); el.type = "button"; el.onclick = function () { clearChips(); c.fn(); }; }
      el.className = "chip" + (c.solid ? " solid" : "");
      el.textContent = c.label;
      w.appendChild(el);
    });
    body.appendChild(w);
    scroll();
  }
  function clearChips() { root.querySelectorAll(".chips").forEach(function (c) { c.remove(); }); }
  function typing(on) {
    var t = $(".typing");
    if (on && !t) { t = document.createElement("div"); t.className = "m bot typing"; t.innerHTML = "<i></i><i></i><i></i>"; body.appendChild(t); scroll(); }
    if (!on && t) t.remove();
  }
  function botSay(text, then) {
    typing(true);
    setTimeout(function () { typing(false); say(text); if (then) then(); }, 450 + Math.min(text.length * 6, 700));
  }

  // ---------- menus ----------
  function menu() {
    chips([
      { label: "Book a visit", fn: function () { user("Book a visit"); startLead("Visit"); }, solid: true },
      { label: "Cities", fn: function () { user("Cities"); cities(); } },
      { label: "Amenities", fn: function () { user("Amenities"); botSay(A.amenities, more); } },
      {
        label: "Rent & availability", fn: function () {
          user("Rent & availability"); loadRes().then(function (list) {
            var a = list.length ? "Listed starting rents on our website:\n" + list.map(resLine).join("\n") + "\n\nFinal rent depends on room and occupancy \u2014 our team confirms availability." : A.rent;
            botSay(a, leadOffer);
          });
        }
      },
      { label: "Life at Aurus", fn: function () { user("Life at Aurus"); botSay(A.community, more); } },
      { label: "Contact", fn: function () { user("Contact"); botSay(A.contact, contactChips); } },
    ]);
  }
  function more() {
    chips([
      { label: "Book a visit", fn: function () { user("Book a visit"); startLead("Visit"); }, solid: true },
      { label: "Main menu", fn: function () { user("Main menu"); botSay("Of course \u2014 what would you like to know?", menu); } },
    ]);
  }
  function leadOffer() {
    chips([
      { label: "Get a callback", fn: function () { user("Get a callback"); if (lead.name && lead.phone) quickCallback(); else startLead("Callback"); }, solid: true },
      { label: "WhatsApp us", href: WA },
      { label: "Main menu", fn: function () { botSay("What else can I help with?", menu); } },
    ]);
  }
  function contactChips() {
    chips([
      { label: "Call 82384 82384", href: "tel:+91" + PHONE, solid: true },
      { label: "WhatsApp", href: WA },
      { label: "Main menu", fn: function () { botSay("What else can I help with?", menu); } },
    ]);
  }
  function cities() {
    botSay("Aurus residences are in Mumbai, Pune, Noida, Ahmedabad and Jalandhar \u2014 plus Managed Residences for working professionals in GIFT City. Which city are you looking at?", function () {
      chips(CITIES.map(function (c) {
        return {
          label: c, fn: function () {
            user(c); lead.city = c; loadRes().then(function (list) {
              var a = smartAnswer(c, list); botSay((a || "Lovely \u2014 " + c + " it is.") + "\n\nShall we set up a visit or a callback?", function () {
                chips([
                  { label: "Book a visit", fn: function () { user("Book a visit"); startLead("Visit"); }, solid: true },
                  { label: "Get a callback", fn: function () { user("Get a callback"); if (lead.name && lead.phone) quickCallback(); else startLead("Callback"); } },
                  { label: "Main menu", fn: function () { botSay("What else can I help with?", menu); } },
                ]);
              });
            });
          }
        };
      }).concat([{ label: "GIFT City (professionals)", fn: function () { user("GIFT City"); lead.city = "GIFT City (Managed)"; botSay(A.managed, leadOffer); } }]));
    });
  }
  function user(t) { say(t, "me"); }

  // ---------- lead form ----------
  function startLead(type) {
    lead.type = type;
    if (lead.name && lead.phone) {
      botSay(T("Happy to arrange that, " + lead.name.split(" ")[0] + ".", "Zaroor, " + lead.name.split(" ")[0] + ".", "\u091c\u093c\u0930\u0942\u0930, " + lead.name.split(" ")[0] + "\u0964"), afterPhone);
      return;
    }
    mode = "name";
    botSay("Happy to arrange that. May I have your name?", function () { input.placeholder = "Your name"; input.focus(); });
  }
  function afterPhone() {
    if (lead.city) return askCollege();
    mode = "city";
    input.placeholder = "Type your question\u2026";
    botSay("Which city are you looking at?", function () {
      chips(CITIES.concat(["GIFT City (professionals)"]).map(function (c) {
        return { label: c, fn: function () { user(c); lead.city = c; askCollege(); } };
      }));
    });
  }
  function leadStep(text) {
    if (/^(cancel|stop|back|menu)$/i.test(text.trim())) { mode = null; input.placeholder = "Type your question\u2026"; botSay("No problem. What else can I help with?", menu); return; }
    if (mode === "name") {
      lead.name = text.trim();
      mode = "phone";
      botSay("Thank you, " + lead.name.split(" ")[0] + ". Your 10-digit mobile number?", function () { input.placeholder = "Mobile number"; input.type = "tel"; });
    } else if (mode === "phone") {
      var p = text.replace(/\D/g, "").slice(-10);
      if (p.length !== 10 || !/^[6-9]/.test(p)) { botSay("That doesn't look like a valid mobile number \u2014 could you check it once?"); return; }
      lead.phone = p;
      input.type = "text";
      afterPhone();
    } else if (mode === "city") {
      lead.city = text.trim(); askCollege();
    } else if (mode === "college") {
      lead.college = text.trim();
      checkCollege(lead.college, askMove);
    } else if (mode === "move") {
      lead.movein = text.trim(); submitLead();
    }
  }
  function askCollege() {
    if (lead.college) return askMove();
    mode = "college";
    var pro = /gift/i.test(lead.city || "");
    botSay(pro ? "And your company / workplace?" : "Which college or university will you be attending?", function () { input.placeholder = pro ? "Company name" : "College name"; input.focus(); });
  }
  // match the typed college to a residence; fix the city if it was wrong
  function checkCollege(typed, next) {
    loadRes().then(function (list) {
      var qq = typed.toLowerCase().replace(/[^a-z0-9]/g, "");
      var key = function (c) { return c.toLowerCase().replace(/\b(college|university|institute)\b/g, "").replace(/[^a-z0-9]/g, ""); };
      var hits = list.filter(function (r) { return r.colleges.some(function (c) { var w = key(c); return w.length > 2 && (qq.indexOf(w) > -1 || (qq.length > 3 && w.indexOf(qq) > -1)); }); });
      if (!hits.length) return next();
      var official = hits[0].colleges.filter(function (c) { var w = key(c); return w.length > 2 && (qq.indexOf(w) > -1 || w.indexOf(qq) > -1); })[0] || typed;
      lead.college = official;
      var city = hits[0].city, cityChanged = lead.city && !/gift/i.test(lead.city) && lead.city.toLowerCase() !== city.toLowerCase();
      var old = lead.city;
      lead.city = city;
      if (hits.length === 1) { CTX.chapter = hits[0].num; CTX.city = city.toLowerCase(); lead.residence = hits[0].title; }
      else { var cur = hits.filter(function (r) { return r.num === CTX.chapter; })[0]; lead.residence = cur ? cur.title : hits.map(function (r) { return r.title.replace("AURUS ", ""); }).join(" / "); }
      var names = hits.map(function (r) { return "**" + r.title + "** (" + (r.areas[0] || r.city) + ")"; }).join(", ");
      var msg = cityChanged
        ? T(official + " is in " + city + ", so I've updated your request from " + old + " to " + city + ". The Aurus residence near it: " + names + ".",
          official + " " + city + " mein hai, isliye maine aapki request " + old + " se " + city + " kar di hai. Iske paas Aurus residence: " + names + ".",
          official + " " + city + " \u092e\u0947\u0902 \u0939\u0948, \u0907\u0938\u0932\u093f\u090f \u0930\u093f\u0915\u094d\u0935\u0947\u0938\u094d\u091f " + city + " \u0915\u0930 \u0926\u0940 \u0939\u0948\u0964 \u092a\u093e\u0938 \u092e\u0947\u0902: " + names + "\u0964")
        : T("Great \u2014 " + names + (hits.length > 1 ? " are" : " is") + " close to " + official + ".",
          "Badhiya \u2014 " + official + " ke paas " + names + (hits.length > 1 ? " hain." : " hai."),
          "\u092c\u0922\u093c\u093f\u092f\u093e \u2014 " + official + " \u0915\u0947 \u092a\u093e\u0938 " + names + " \u0939\u0948\u0964");
      botSay(msg, next);
    });
  }
  function askMove() {
    if (lead.movein) return submitLead();
    mode = "move";
    input.placeholder = "Type your question\u2026";
    botSay("When are you planning to move in?", function () {
      chips(["This month", "In 1\u20133 months", "Later this year", "Not sure yet"].map(function (c) {
        return { label: c, fn: function () { user(c); lead.movein = c; submitLead(); } };
      }));
    });
  }
  function leadResidence() {
    if (lead.residence) return lead.residence;
    var r = CTX.chapter && RES ? RES.filter(function (x) { return x.num === CTX.chapter; })[0] : null;
    return r ? r.title : "";
  }
  function submitLead() {
    mode = null;
    input.placeholder = "Type your question\u2026";
    typing(true);
    var payload = {
      name: lead.name, phone: lead.phone, city: lead.city, college: lead.college, movein: lead.movein, residence: leadResidence(),
      type: lead.type || "Enquiry", page: location.href, chat: transcript.slice(-14).join(" | "), website: hp.value,
    };
    (DEMO
      ? new Promise(function (ok) { setTimeout(ok, 500); if (DEMO.onLead) DEMO.onLead(payload); })
      : LEADS
        ? fetch(LEADS, { method: "POST", headers: { "Content-Type": "application/json" }, body: backendBody(payload) }).then(function (r) { if (!r.ok) throw 0; })
        : SHEET
          ? fetch(SHEET, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(payload) })
          : fetch(API + "/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
            .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw 0; }); }))
      .then(function () {
        typing(false);
        var first = lead.name.split(" ")[0], ph = fmtPhone(lead.phone);
        var res = leadResidence() ? { title: leadResidence() } : null;
        var about = [lead.college, lead.movein && T("move-in " + lead.movein.toLowerCase(), "move-in " + lead.movein.toLowerCase(), "\u092e\u0942\u0935-\u0907\u0928 " + lead.movein)].filter(Boolean).join(", ");
        if (lead.type === "Callback details")
          say(T("Thanks, " + first + " \u2014 I've added " + about + " to your callback request. Our team will be in touch on " + ph + ".",
            "Thanks, " + first + " \u2014 " + about + " aapki callback request mein add kar diya. Team " + ph + " par call karegi.",
            "\u0927\u0928\u094d\u092f\u0935\u093e\u0926, " + first + " \u2014 " + about + " \u0906\u092a\u0915\u0940 \u0915\u0949\u0932\u092c\u0948\u0915 \u0930\u093f\u0915\u094d\u0935\u0947\u0938\u094d\u091f \u092e\u0947\u0902 \u091c\u094b\u0921\u093c \u0926\u093f\u092f\u093e\u0964"));
        else if (lead.type === "Visit")
          say(T("Your visit request" + (res ? " for **" + res.title + "**" : "") + " is in, " + first + ". Our team will call you on " + ph + " to fix a time that suits you (concierge hours 10 AM \u2013 7 PM).",
            "Aapki visit request ho gayi, " + first + (res ? " \u2014 **" + res.title + "**" : "") + ". Team " + ph + " par call karke aapke hisaab se time fix karegi (10 AM \u2013 7 PM).",
            "\u0906\u092a\u0915\u0940 \u0935\u093f\u091c\u093c\u093f\u091f \u0930\u093f\u0915\u094d\u0935\u0947\u0938\u094d\u091f \u0939\u094b \u0917\u0908, " + first + "\u0964 \u091f\u0940\u092e " + ph + " \u092a\u0930 \u0915\u0949\u0932 \u0915\u0930\u0915\u0947 \u0938\u092e\u092f \u0924\u092f \u0915\u0930\u0947\u0917\u0940\u0964"));
        else
          say(T("Thank you, " + first + ". Our team will call you on " + ph + " shortly (concierge hours 10 AM \u2013 7 PM). For anything urgent, call or WhatsApp 82384 82384.",
            "Shukriya, " + first + ". Team jaldi hi " + ph + " par call karegi (10 AM \u2013 7 PM). Urgent ho to 82384 82384 par call/WhatsApp karein.",
            "\u0927\u0928\u094d\u092f\u0935\u093e\u0926, " + first + "\u0964 \u091f\u0940\u092e \u091c\u0932\u094d\u0926 " + ph + " \u092a\u0930 \u0915\u0949\u0932 \u0915\u0930\u0947\u0917\u0940\u0964"));
        more();
      })
      .catch(function () {
        typing(false);
        say("Sorry \u2014 I couldn't save your details just now. Please WhatsApp or call us on 82384 82384 and we'll take it from there.");
        contactChips();
      });
  }

  // ---------- free text (AI, with keyword fallback) ----------
  function localAnswer(t) {
    for (var i = 0; i < KEYWORDS.length; i++) if (KEYWORDS[i][0].test(t)) return KEYWORDS[i][1];
    for (var j = 0; j < CITIES.length; j++) if (new RegExp(CITIES[j], "i").test(t)) return "CITY:" + CITIES[j];
    return null;
  }
  // ================= SMART OFFLINE ANSWERS (live website data, no AI needed) =================
  var RES = null;
  function loadRes() {
    if (RES) return Promise.resolve(RES);
    if (DEMO) {
      RES = DEMO.residences.map(function (r) { r.num = romanNum((r.title.match(/chapter\s+([ivxlc]+|\d+)/i) || [])[1]); return r; });
      return Promise.resolve(RES);
    }
    var withNum = function (arr) { return arr.map(function (r) { r.num = romanNum((r.title.match(/chapter\s+([ivxlc]+|\d+)/i) || [])[1]); return r; }); };
    var nm = function (a) { return Array.isArray(a) ? a.map(function (x) { return x && (x.name || x); }).filter(Boolean) : []; };
    var fromSite = function () { // auruslife.com's own residences API (same site)
      return fetch(RES_URL).then(function (r) { return r.json(); }).then(function (j) {
        var items = (j && j.data && j.data.items) || [];
        return items.filter(function (x) { return x.isActive !== false; }).map(function (x) {
          var L = x.location || {};
          return {
            title: /^aurus\b/i.test(x.title || "") ? x.title : "AURUS " + x.title, city: (L.city && L.city.city) || "", areas: nm(L.locality), gender: x.tenantType,
            rent: (x.rent && x.rent.amount) || null, freq: (x.rent && x.rent.frequency && x.rent.frequency.name) || "",
            colleges: nm(x.institute), rooms: nm(x.occupancy), roomTypes: nm(x.room), amenities: nm(x.amenities), services: nm(x.services),
            address: L.address || "", map: L.mapUrl || "", lat: L.latitude != null ? L.latitude : null, lng: L.longitude != null ? L.longitude : null,
            brochure: (x.brochure && x.brochure.url) || "", url: location.origin + "/hostel-details/" + x.slug,
          };
        });
      });
    };
    var fromInfo = function () { return fetch(API + "/api/info").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (!j.residences || !j.residences.length) throw 0; return j.residences; }); };
    return (SHEET || LEADS ? fromSite().catch(fromInfo) : fromInfo().catch(fromSite))
      .then(function (arr) { RES = withNum(arr || []); return RES; })
      .catch(function () { return []; });
  }
  function romanNum(s) {
    if (!s) return 0;
    if (/^\d+$/.test(s)) return +s;
    var v = { i: 1, v: 5, x: 10, l: 50, c: 100 }, n = 0; s = s.toLowerCase();
    for (var i = 0; i < s.length; i++) { var a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; }
    return n;
  }
  var ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];

  // language: hi = Devanagari, hn = Hinglish, en = English
  function langOf(t) {
    if (/[\u0900-\u097F]/.test(t)) return "hi";
    if (/\bme\b/i.test(t) && !/\b(tell|show|give|send|help|let|for|call|email|mail|text|contact|please|can|could)\s+me\b/i.test(t)) return "hn";
    if (/\b(hai|hain|kya|kitn[aie]|main|mein|ke|ki|ka|kaun|kaunsa|kahan|kaha|kaise|chahiye|batao|bata|bataiye|wala|wali|ladk[aeiy]+|aur|nahi|nhi|kiraya|bhi|mujhe|hamko|hume|kuch|sab|liye|paas|pas)\b/i.test(t)) return "hn";
    return "en";
  }
  var L = "en";
  function pickLang(t) {
    var l = langOf(t);
    if (l === "en" && L !== "en" && !/\b(the|a|an|i|my|is|are|what|how|where|which|do|does|can|could|would|want|need|have|has|for|in|of|to|please|tell|about|any|arrange|book|send|get)\b/i.test(t)) return L; // "amenities?" keeps the chat's language
    return l;
  }
  function T(en, hn, hi) { return L === "hi" ? (hi != null ? hi : hn != null ? hn : en) : L === "hn" ? (hn != null ? hn : en) : en; }

  var CITY_ALIASES = { mumbai: /mumbai|bombay|\u092e\u0941\u0902\u092c\u0908/, pune: /pune|poona|\u092a\u0941\u0923\u0947/, noida: /noida|\u0928\u094b\u090f\u0921\u093e/, ahmedabad: /ahmedabad|amdavad|ahemdabad|\u0905\u0939\u092e\u0926\u093e\u092c\u093e\u0926/, jalandhar: /jalandhar|jalndhar|phagwara|\u091c\u093e\u0932\u0902\u0927\u0930/ };
  var TOPIC = {
    amen: /amen|amin|amni|amen[iy]t|facilit|fasilit|faciliti|suvidh|sahuli|feature|\u0938\u0941\u0935\u093f\u0927\u093e|gym|steam|butler|kya kya (hai|h)|kya milega/,
    serv: /servic|include|housekeep|laundry|wi-?fi|internet|cleaning|safai|\u0938\u0930\u094d\u0935\u093f\u0938/,
    food: /food|meal|khana|khaana|mess|breakfast|lunch|dinner|nashta|cafe|\u0916\u093e\u0928\u093e/,
    rent: /rent|price|pric|fee|cost|charge|kiray|kiraa|paisa|budget|kitne ka|kitna|kharcha|\u0915\u093f\u0930\u093e\u092f\u093e|\u092b\u0940\u0938|\u0926\u093e\u092e/,
    addr: /address|adress|kahan|kaha\b|where|locat|map|pata\b|direction|\u092a\u0924\u093e|\u0915\u0939\u093e\u0901|\u0915\u0939\u093e\u0902/,
    coll: /college|colg|universit|campus|\u0915\u0949\u0932\u0947\u091c/,
    room: /room|sharing|occupan|single|double|triple|quad|\bbed|\u0915\u092e\u0930\u093e/,
    who: /kis ke liye|kiske liye|for whom|boys or girls|co-?ed/,
    broch: /brochure|pdf|photo|pic|image|gallery|video/,
    dist: /\bdur\b|\bdoor\b|\bduri\b|distance|how far|how close|\bfar\b|\bkm\b|kilomet|walk|minute|kitni der|kitna time|travel|commute|route|kitn[aie] (pass|paas|pas|nazdeek|najdik|kareeb|karib|qareeb)|\u0926\u0942\u0930|\u0926\u0942\u0930\u0940|\u0915\u093f\u0924\u0928\u093e \u092a\u093e\u0938/,
  };
  var COUNT = /kitn[ie]|kitne|how many|number of|count|\u0915\u093f\u0924\u0928/;
  var LISTQ = /propert|properly|residen|hostel|hostal|\bpg\b|chapter|list|kaun|kaunsi|options?|available|\u0915\u094c\u0928/;
  var G = { boys: ["Boys", "boys ke liye", "\u0932\u0921\u093c\u0915\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f"], girls: ["Girls", "girls ke liye", "\u0932\u0921\u093c\u0915\u093f\u092f\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f"], "co-ed": ["Boys & Girls (separate)", "boys & girls dono ke liye", "\u0932\u0921\u093c\u0915\u0947 \u0914\u0930 \u0932\u0921\u093c\u0915\u093f\u092f\u094b\u0902 \u0926\u094b\u0928\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f"] };
  function gtxt(g) { var x = G[g] || [g, g, g]; return T(x[0], x[1], x[2]); }
  function money(r) { return r.rent ? "\u20b9" + Number(r.rent).toLocaleString("en-IN") + " " + T(r.freq.toLowerCase(), r.freq === "Monthly" ? "per month" : r.freq === "Annually" ? "per year" : r.freq, r.freq === "Monthly" ? "\u092a\u094d\u0930\u0924\u093f \u092e\u093e\u0939" : "\u092a\u094d\u0930\u0924\u093f \u0935\u0930\u094d\u0937") : T("on request", "team batayegi", "\u091f\u0940\u092e \u092c\u0924\u093e\u090f\u0917\u0940"); }
  function name(r) { return "**" + r.title + "**"; }

  function resLine(r) {
    return "\u2022 " + name(r) + " \u2014 " + r.city + (r.areas[0] ? " (" + r.areas.slice(0, 2).join(", ") + ")" : "") + ", " + gtxt(r.gender) + ", " + T("from ", "", "") + money(r) + T("", " se", " \u0938\u0947") + "\n  " + r.url;
  }
  function card(r) {
    return [
      name(r) + " \u2014 " + r.city + (r.areas[0] ? ", " + r.areas[0] : "") + " \u00b7 " + gtxt(r.gender),
      T("Rent: ", "Rent: ", "\u0915\u093f\u0930\u093e\u092f\u093e: ") + money(r) + T(" (listed starting rent)", " (website par listed starting rent)", " (\u0935\u0947\u092c\u0938\u093e\u0907\u091f \u092a\u0930 \u0936\u0941\u0930\u0941\u0906\u0924\u0940 \u0915\u093f\u0930\u093e\u092f\u093e)"),
      T("Sharing: ", "Sharing: ", "\u0936\u0947\u092f\u0930\u093f\u0902\u0917: ") + r.rooms.join(", "),
      r.colleges.length ? T("Nearby colleges: ", "Paas ke colleges: ", "\u0928\u091c\u093c\u0926\u0940\u0915\u0940 \u0915\u0949\u0932\u0947\u091c: ") + r.colleges.join(", ") : "",
      T("Amenities: ", "Amenities: ", "\u0938\u0941\u0935\u093f\u0927\u093e\u090f\u0901: ") + r.amenities.join(", "),
      r.services.length ? T("Included: ", "Rent mein included: ", "\u0936\u093e\u092e\u093f\u0932: ") + r.services.join(", ") : "",
      r.url,
    ].filter(Boolean).join("\n");
  }
  var ITEMS = [
    [/wi-?fi|internet/, /wi-?fi|internet/i, "Wi-Fi"], [/laundry|kapde|washing/, /laundry/i, "Laundry"], [/housekeep|cleaning|safai/, /housekeep/i, "Housekeeping"],
    [/\bgym\b|fitness/, /gym/i, "Gym"], [/pool|swimming/, /pool/i, "Swimming pool"], [/steam|sauna/, /steam|sauna/i, "Steam room"],
    [/butler/, /butler/i, "Butler"], [/airport|pick ?up/, /airport/i, "Airport pick-up & drop"], [/meal|khana|food|breakfast|dinner/, /meal|dining/i, "Meals"],
    [/\bac\b|air ?condition/, /\bac\b|air ?condition/i, "AC"], [/parking/, /parking/i, "Parking"], [/salon/, /salon/i, "Salon"], [/rfid|biometric/, /rfid|biometric/i, "RFID access"],
  ];
  function itemCheck(r, q) {
    var has = r.amenities.concat(r.services), out = [];
    var inRent = /includ|rent m(ai|e)i?n|rent me\b|kiraye|\u0915\u093f\u0930\u093e\u092f\u0947|in the rent|with rent/.test(q);
    if (/\b(how|kaisa|kaisi|kaise|kya hota|quality)\b/.test(q)) return out; // "how is the food?" is not a yes/no question
    ITEMS.forEach(function (it) {
      if (!it[0].test(q)) return;
      var hit = has.filter(function (h) { return it[1].test(h); });
      if (inRent && hit.length) {
        var incl = r.services.filter(function (h) { return it[1].test(h); });
        if (incl.length) { out.push(T("Yes \u2014 " + incl.join(", ") + " is included in the rent at " + name(r) + ".", "Haan \u2014 " + name(r) + " mein " + incl.join(", ") + " rent mein included hai.", "\u0939\u093e\u0901 \u2014 " + name(r) + " \u092e\u0947\u0902 " + incl.join(", ") + " \u0915\u093f\u0930\u093e\u092f\u0947 \u092e\u0947\u0902 \u0936\u093e\u092e\u093f\u0932 \u0939\u0948\u0964")); return; }
      }
      out.push(hit.length
        ? T("Yes \u2014 " + hit.join(", ") + " at ", "Haan \u2014 " + name(r) + " mein " + hit.join(", ") + " hai", "\u0939\u093e\u0901 \u2014 " + name(r) + " \u092e\u0947\u0902 " + hit.join(", ") + " \u0939\u0948") + T(name(r) + ".", ".", "\u0964")
        : T(it[2] + " isn't listed for " + name(r) + " on our website \u2014 our team can confirm.", name(r) + " ke liye website par " + it[2] + " listed nahi hai \u2014 team confirm kar degi.", name(r) + " \u0915\u0947 \u0932\u093f\u090f " + it[2] + " \u0938\u0942\u091a\u0940\u092c\u0926\u094d\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948 \u2014 \u091f\u0940\u092e \u092a\u0941\u0937\u094d\u091f\u093f \u0915\u0930\u0947\u0917\u0940\u0964"));
    });
    return out;
  }
  function dirLink(r, place) {
    var origin = r.lat != null ? r.lat + "," + r.lng : r.address;
    return "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(origin) + "&destination=" + encodeURIComponent(place + ", " + r.city);
  }
  function findCollege(r, q) {
    var qq = q.replace(/[^a-z0-9]/g, "");
    return r.colleges.filter(function (c) { var w = c.toLowerCase().replace(/\b(college|university)\b/g, "").replace(/[^a-z0-9]/g, ""); return w.length > 2 && qq.indexOf(w) > -1; })[0];
  }
  function distAnswer(r, q) {
    var cl = findCollege(r, q);
    var head = cl
      ? T(cl + " is listed as a nearby college for " + name(r) + ".", cl + " " + name(r) + " ke paas wale colleges mein listed hai.", cl + " " + name(r) + " \u0915\u0947 \u0928\u091c\u093c\u0926\u0940\u0915\u0940 \u0915\u0949\u0932\u0947\u091c\u094b\u0902 \u092e\u0947\u0902 \u0939\u0948\u0964")
      : (r.colleges.length ? T("Nearby colleges for " + name(r) + ": ", name(r) + " ke paas ke colleges: ", name(r) + " \u0915\u0947 \u0928\u091c\u093c\u0926\u0940\u0915\u0940 \u0915\u0949\u0932\u0947\u091c: ") + r.colleges.join(", ") + "." : name(r));
    var target = cl || r.colleges[0];
    return head + "\n" + T("Exact distance & travel time (live route from the residence):", "Exact distance aur time yahan dekhein (residence se live route):", "\u0938\u091f\u0940\u0915 \u0926\u0942\u0930\u0940 \u0914\u0930 \u0938\u092e\u092f (residence \u0938\u0947 \u0932\u093e\u0907\u0935 \u0930\u0942\u091f):") +
      "\n" + (target ? dirLink(r, target) : (r.map || r.url));
  }
  function topicAnswer(r, tp, q) {
    if (tp.dist) return distAnswer(r, q);
    var yn = q ? itemCheck(r, q) : [];
    if (yn.length) return yn.join("\n") + "\n" + r.url;
    var out = [];
    if (tp.amen) out.push(T("Amenities at ", "", "") + name(r) + T(":", " ki amenities:", " \u0915\u0940 \u0938\u0941\u0935\u093f\u0927\u093e\u090f\u0901:") + "\n" + r.amenities.map(function (a) { return "\u2022 " + a; }).join("\n"));
    if (tp.serv || (tp.amen && r.services.length)) out.push(T("Included in your stay:", "Rent mein ye sab included hai:", "\u0915\u093f\u0930\u093e\u092f\u0947 \u092e\u0947\u0902 \u0936\u093e\u092e\u093f\u0932:") + "\n" + r.services.map(function (a) { return "\u2022 " + a; }).join("\n"));
    if (tp.food && !tp.serv && !tp.amen) {
      var f = r.services.concat(r.amenities).filter(function (x) { return /meal|food|dining|cafe|kitchen/i.test(x); });
      out.push(name(r) + T(" \u2014 food: ", " mein khana: ", " \u092e\u0947\u0902 \u0916\u093e\u0928\u093e: ") + (f.length ? f.join(", ") : T("chef-prepared meals", "chef-prepared meals", "\u0936\u0947\u092b \u0926\u094d\u0935\u093e\u0930\u093e \u0924\u0948\u092f\u093e\u0930 \u092d\u094b\u091c\u0928")));
    }
    if (tp.rent) out.push(name(r) + T(" rent: ", " ka rent ", " \u0915\u093e \u0915\u093f\u0930\u093e\u092f\u093e ") + money(r) + T(" (listed starting rent; final depends on room & sharing).", " se shuru (final rent room aur sharing par depend karta hai).", " \u0938\u0947 \u0936\u0941\u0930\u0942 (\u0905\u0902\u0924\u093f\u092e \u0915\u093f\u0930\u093e\u092f\u093e \u0915\u092e\u0930\u0947 \u0914\u0930 \u0936\u0947\u092f\u0930\u093f\u0902\u0917 \u092a\u0930 \u0928\u093f\u0930\u094d\u092d\u0930)\u0964"));
    if (tp.addr) out.push(name(r) + T(" address: ", " ka address: ", " \u0915\u093e \u092a\u0924\u093e: ") + r.address + (r.map ? "\n" + r.map : ""));
    if (tp.coll) out.push(r.colleges.length ? name(r) + T(" is close to: ", " ke paas ye colleges hain: ", " \u0915\u0947 \u092a\u093e\u0938: ") + r.colleges.join(", ") : T("Nearby colleges aren't listed for ", "Website par ", "") + name(r) + T(" yet.", " ke paas ke colleges listed nahi hain.", " \u0915\u0947 \u0928\u091c\u093c\u0926\u0940\u0915\u0940 \u0915\u0949\u0932\u0947\u091c \u0938\u0942\u091a\u0940\u092c\u0926\u094d\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0902\u0964"));
    if (tp.room) out.push(name(r) + T(" sharing options: ", " mein sharing options: ", " \u092e\u0947\u0902 \u0936\u0947\u092f\u0930\u093f\u0902\u0917: ") + r.rooms.join(", "));
    if (tp.who) out.push(name(r) + T(" is for ", " ", " ") + gtxt(r.gender) + T(".", " hai.", " \u0939\u0948\u0964"));
    if (tp.broch) out.push(r.brochure ? T("Brochure: ", "Brochure yahan dekhein: ", "\u092c\u094d\u0930\u094b\u0936\u0930: ") + r.brochure : T("Photos & details: ", "Photos aur details: ", "\u092b\u093c\u094b\u091f\u094b \u0914\u0930 \u091c\u093e\u0928\u0915\u093e\u0930\u0940: ") + r.url);
    if (!out.length) return card(r);
    return out.join("\n\n") + (tp.addr || tp.broch || tp.dist ? "" : "\n" + r.url);
  }

  var CTX = { city: null, chapter: null, tp: null };
  var NEXT = null; // optional follow-up chips for the next answer
  function norm(t) {
    return (" " + t.toLowerCase() + " ")
      .replace(/\b(gils|grils|girl?s?z|gurls?|grls?|garls?|gril)\b/g, " girls ")
      .replace(/\b(boyz|bois|boyes|ladko|ladke|ladka)\b/g, " boys ")
      .replace(/\b(rend|rant|rnt|rentt|rate|rates|kiraya|kiraaya|fess|fees)\b/g, " rent ")
      .replace(/\b(amin\w*|amen\w*|facilit\w*|fasilit\w*|suvidha\w*)\b/g, " amenities ")
      .replace(/\b(chaptr|chepter|chapetr|chaper|chpter|chp|chap|ch)\s*[-.#]?\s*(?=\d|[ivx]+\b)/g, " chapter ")
      .replace(/\b(hostal|hostle|hostels?|pgs?|residenc\w*|propert\w*|properly)\b/g, " hostel ")
      .replace(/\s+/g, " ");
  }
  function smartAnswer(t, list) {
    if (!list.length) return null;
    var q = norm(t);
    if (/safe|secur|warden|cctv|suraksh|\u0938\u0941\u0930\u0915\u094d\u0937/.test(q) && !/chapter/.test(q)) return null; // general safety answer
    var tp = {}, anyTopic = false;
    for (var k in TOPIC) if (TOPIC[k].test(q)) { tp[k] = true; anyTopic = true; }
    if (tp.rent && !/rent|price|pric|cost|charge|paisa|budget|kharcha|\u0915\u093f\u0930\u093e\u092f\u093e|\u092b\u0940\u0938|\u0926\u093e\u092e|kitne ka/.test(q)) tp.rent = false; // bare "kitna" \u2260 rent
    if (tp.dist) { tp.coll = false; tp.rent = false; }
    anyTopic = Object.keys(tp).some(function (k) { return tp[k]; });

    // 1) a specific Chapter
    var m = q.match(/(?:chapter|\u091a\u0948\u092a\u094d\u091f\u0930)\s*[-.#]?\s*(\d{1,2}|[ivx]{1,5})\b/i);
    // "aur chapter 5 ka?" \u2192 same question as before, for the new Chapter
    if (m && !anyTopic && CTX.tp && /^\s*(aur|and|or|what about|how about|uska|iska|wahan|aur bhi)\b|\bka\s*\??\s*$|\bki\s*\??\s*$|\bke\s*\??\s*$/.test(q)) { tp = CTX.tp; anyTopic = true; }
    if (anyTopic) CTX.tp = tp;
    // follow-up like "uska rent?" / "address?" \u2192 last Chapter talked about
    var qq0 = q.replace(/[^a-z0-9]/g, "");
    var namesPlace = list.some(function (r) { return r.colleges.concat(r.areas).some(function (c) { var w = c.toLowerCase().replace(/\b(college|university)\b/g, "").replace(/[^a-z0-9]/g, ""); return w.length > 2 && qq0.indexOf(w) > -1; }); });
    var placeIn = function (r) { return r.colleges.concat(r.areas).some(function (c) { var w = c.toLowerCase().replace(/\b(college|university)\b/g, "").replace(/[^a-z0-9]/g, ""); return w.length > 2 && qq0.indexOf(w) > -1; }); };
    var cur = CTX.chapter ? list.filter(function (r) { return r.num === CTX.chapter; })[0] : null;
    var newCity = /(mumbai|pune|noida|ahmedabad|jalandhar)/.test(q), newGender = /girls|boys/.test(q);
    if (!m && cur && anyTopic && !(COUNT.test(q) && /hostel|residen|propert|\bpg\b/.test(q)) && !newCity && !newGender) {
      // keep talking about the same Chapter \u2014 unless the place they name belongs to a different residence
      if (!namesPlace ? !/(college|universit)/.test(q) : placeIn(cur)) m = [null, String(CTX.chapter)];
    }
    if (m) {
      var n = romanNum(m[1]);
      var r = list.filter(function (x) { return x.num === n; })[0];
      if (!r) return T("There's no Chapter " + (ROMAN[n] || n) + " listed on our website right now. Current residences: ",
        "Website par abhi Chapter " + (ROMAN[n] || n) + " listed nahi hai. Abhi ye residences hain: ",
        "\u0935\u0947\u092c\u0938\u093e\u0907\u091f \u092a\u0930 \u0905\u092d\u0940 Chapter " + (ROMAN[n] || n) + " \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u092e\u094c\u091c\u0942\u0926\u093e: ") + list.map(function (x) { return x.title.replace("AURUS ", ""); }).join(", ") + ".";
      lead.city = r.city; CTX.chapter = n; CTX.city = r.city.toLowerCase();
      var gq = /girl|ladki|ladkiy|female|women|\u0932\u0921\u093c\u0915\u0940/.test(q) ? "girls" : /\bboys?\b|ladk[eoa]\b|male\b|\bmen\b|\u0932\u0921\u093c\u0915\u0947|\u0932\u0921\u093c\u0915\u094b\u0902/.test(q) ? "boys" : null;
      if (gq && (!anyTopic || tp.who)) {
        if (r.gender === gq || r.gender === "co-ed")
          return T("Yes \u2014 " + name(r) + " is " + (r.gender === "co-ed" ? "for boys & girls (separate)." : "for " + gq + "."), "Haan \u2014 " + name(r) + " " + gtxt(r.gender) + " hai.", "\u0939\u093e\u0901 \u2014 " + name(r) + " " + gtxt(r.gender) + " \u0939\u0948\u0964") + "\n" + r.url;
        var alt = list.filter(function (x) { return x.city === r.city && (x.gender === gq || x.gender === "co-ed"); });
        var gl = T("for " + gq, gq + " ke liye", gq === "girls" ? "\u0932\u0921\u093c\u0915\u093f\u092f\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f" : "\u0932\u0921\u093c\u0915\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f");
        return T("No \u2014 " + name(r) + " is for " + r.gender + " only.", "Nahi \u2014 " + name(r) + " sirf " + gtxt(r.gender) + " hai.", "\u0928\u0939\u0940\u0902 \u2014 " + name(r) + " \u0938\u093f\u0930\u094d\u092b\u093c " + gtxt(r.gender) + " \u0939\u0948\u0964") +
          (alt.length ? "\n" + T("In " + r.city + ", " + gl + ":", r.city + " mein " + gl + ":", r.city + " \u092e\u0947\u0902 " + gl + ":") + "\n" + alt.map(resLine).join("\n")
            : "\n" + T("There's no residence " + gl + " in " + r.city + " right now.", r.city + " mein abhi " + gl + " residence nahi hai.", r.city + " \u092e\u0947\u0902 \u0905\u092d\u0940 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964"));
      }
      return topicAnswer(r, tp, q);
    }

    // 2) filters: city / gender / college-area
    var pick = list, city = null, gender = null, col = null;
    for (var c in CITY_ALIASES) if (CITY_ALIASES[c].test(q)) { city = c; break; }
    var hasGender = /girl|ladki|ladkiy|female|women|\u0932\u0921\u093c\u0915\u0940|\u0932\u0921\u093c\u0915\u093f\u092f\u094b\u0902|\bboy|male\b|\bmen\b|\u0932\u0921\u093c\u0915[\u0947\u094b]/.test(q);
    // follow-up like "aur girls ke liye?" \u2192 keep the last city
    if (!city && CTX.city && hasGender && q.length < 45 && !namesPlace) city = CTX.city;
    if (city) { CTX.city = city; CTX.chapter = null; }
    if (city) pick = pick.filter(function (r) { return r.city.toLowerCase() === city; });
    if (/girl|ladki|ladkiy|female|women|\u0932\u0921\u093c\u0915\u0940|\u0932\u0921\u093c\u0915\u093f\u092f\u094b\u0902/.test(q)) gender = "girls";
    else if (/\bboy|ladk[eoa]\b|ladko|male\b|\bmen\b|\u0932\u0921\u093c\u0915[\u0947\u094b]/.test(q)) gender = "boys";
    var byCity = pick;
    if (gender) pick = pick.filter(function (r) { return r.gender === gender || r.gender === "co-ed"; });
    var cols = list.reduce(function (a, r) { return a.concat(r.colleges, r.areas); }, []);
    col = cols.filter(function (c) {
      var w = c.toLowerCase().replace(/\b(college|university)\b/g, "").replace(/[^a-z0-9 ]/g, "").trim();
      return w.length > 2 && q.replace(/[^a-z0-9 ]/g, "").indexOf(w) > -1;
    })[0];
    if (col) pick = pick.filter(function (r) { return r.colleges.concat(r.areas).indexOf(col) > -1; });

    var filtered = city || gender || col;
    if (!filtered && !COUNT.test(q) && !LISTQ.test(q) && !anyTopic) return null;
    if (!filtered && anyTopic && !COUNT.test(q) && !LISTQ.test(q)) {
      if (tp.rent) return T("Listed starting rents:", "Website par listed starting rent:", "\u0935\u0947\u092c\u0938\u093e\u0907\u091f \u092a\u0930 \u0936\u0941\u0930\u0941\u0906\u0924\u0940 \u0915\u093f\u0930\u093e\u092f\u093e:") + "\n" + list.map(resLine).join("\n") + "\n\n" + T("Final rent depends on room & sharing \u2014 our team confirms.", "Final rent room aur sharing par depend karta hai \u2014 team confirm karegi.", "\u0905\u0902\u0924\u093f\u092e \u0915\u093f\u0930\u093e\u092f\u093e \u091f\u0940\u092e \u092a\u0941\u0937\u094d\u091f\u093f \u0915\u0930\u0947\u0917\u0940\u0964");
      if (tp.food && !tp.amen && !tp.serv) {
        return T("Food at Aurus is chef-prepared: four meals a day and a 5-star dining experience, plus our in-house caf\u00e9, Origins by Aurus. Meals are included in your stay.",
          "Aurus mein khana chef-prepared hota hai \u2014 din mein 4 meals, 5-star dining experience, aur in-house caf\u00e9 Origins by Aurus bhi hai. Meals rent mein included hain.",
          "Aurus \u092e\u0947\u0902 \u0936\u0947\u092b \u0926\u094d\u0935\u093e\u0930\u093e \u0924\u0948\u092f\u093e\u0930 \u0916\u093e\u0928\u093e \u2014 \u0926\u093f\u0928 \u092e\u0947\u0902 4 meals, 5-star dining, \u0914\u0930 in-house caf\u00e9 Origins by Aurus\u0964 Meals \u0915\u093f\u0930\u093e\u092f\u0947 \u092e\u0947\u0902 \u0936\u093e\u092e\u093f\u0932 \u0939\u0948\u0902\u0964");
      }
      if (tp.amen || tp.serv) {
        var all = {}; (CTX.city ? list.filter(function (r) { return r.city.toLowerCase() === CTX.city; }) : list).forEach(function (r) { r.amenities.concat(r.services).forEach(function (a) { all[a] = (all[a] || 0) + 1; }); });
        var common = Object.keys(all).sort(function (a, b) { return all[b] - all[a]; }).slice(0, 12);
        var inCity = CTX.city ? list.filter(function (r) { return r.city.toLowerCase() === CTX.city; }) : list;
        NEXT = inCity.map(function (r) {
          var c = r.title.replace("AURUS ", "");
          return { label: c, fn: function () { var qq = c + " amenities"; user(qq); handleLocal(qq); } };
        });
        return T("Common across Aurus residences:", "Aurus residences mein ye common hai:", "Aurus \u092e\u0947\u0902 \u092f\u0947 \u0938\u0941\u0935\u093f\u0927\u093e\u090f\u0901 \u0906\u092e \u0939\u0948\u0902:") + "\n" + common.map(function (a) { return "\u2022 " + a; }).join("\n") +
          "\n\n" + T("Which Chapter's full list would you like?", "Kis Chapter ki poori list chahiye? Neeche se chuniye:", "\u0915\u093f\u0938 Chapter \u0915\u0940 \u092a\u0942\u0930\u0940 \u0938\u0942\u091a\u0940 \u091a\u093e\u0939\u093f\u090f?");
      }
      return null; // addr/coll/room without a residence \u2192 general answers
    }

    var cityName = city ? city.charAt(0).toUpperCase() + city.slice(1) : "";
    var where = [cityName && T("in " + cityName, cityName + " mein", cityName + " \u092e\u0947\u0902"), gender && T("for " + gender, gtxt(gender), gtxt(gender)), col && T("near " + col, col + " ke paas", col + " \u0915\u0947 \u092a\u093e\u0938")].filter(Boolean).join(" ");

    if (!pick.length) {
      var msg = T("We don't have an Aurus residence " + where + " right now.", where + " abhi koi Aurus residence nahi hai.", where + " \u0905\u092d\u0940 \u0915\u094b\u0908 Aurus residence \u0928\u0939\u0940\u0902 \u0939\u0948\u0964");
      if (gender && byCity.length && city) msg += "\n" + T("In " + cityName + " we have:", cityName + " mein ye hai:", cityName + " \u092e\u0947\u0902 \u092f\u0947 \u0939\u0948:") + "\n" + byCity.map(resLine).join("\n");
      else if (gender) {
        var g2 = list.filter(function (r) { return r.gender === gender || r.gender === "co-ed"; });
        if (g2.length) msg += "\n" + T("Options " + gtxt(gender).toLowerCase() + " in other cities:", "Dusre shehron mein " + gtxt(gender) + " options:", "\u0905\u0928\u094d\u092f \u0936\u0939\u0930\u094b\u0902 \u092e\u0947\u0902 \u0935\u093f\u0915\u0932\u094d\u092a:") + "\n" + g2.map(resLine).join("\n");
      }
      return msg + "\n\n" + T("Our team can suggest the closest option \u2014 call or WhatsApp 82384 82384.", "Team aapko best option suggest karegi \u2014 call/WhatsApp 82384 82384.", "\u091f\u0940\u092e \u0938\u092c\u0938\u0947 \u0905\u091a\u094d\u091b\u093e \u0935\u093f\u0915\u0932\u094d\u092a \u092c\u0924\u093e\u090f\u0917\u0940 \u2014 82384 82384\u0964");
    }
    // remember the residence being discussed, so "amenities kya hai?" next works
    if (pick.length === 1) { CTX.chapter = pick[0].num; CTX.city = pick[0].city.toLowerCase(); lead.city = pick[0].city; }
    else if (pick.length > 1) CTX.chapter = null;
    if (tp.dist && pick.length > 1) {
      var place = col || T("there", "wahan", "\u0935\u0939\u093e\u0901");
      return T(pick.length + " Aurus residences are close to " + place + ". Tap a route for exact distance & time:", place + " ke paas " + pick.length + " Aurus residences hain. Exact distance aur time ke liye route dekhein:", place + " \u0915\u0947 \u092a\u093e\u0938 " + pick.length + " residences \u0939\u0948\u0902:") + "\n" +
        pick.map(function (r) { return "\u2022 " + name(r) + " \u2014 " + (r.areas[0] || r.city) + ", " + gtxt(r.gender) + "\n  " + dirLink(r, col || r.colleges[0] || r.city); }).join("\n") +
        "\n\n" + T("Ask about one Chapter (e.g. \"Chapter 3\") for more.", "Kisi ek Chapter ke baare mein poochiye, jaise \"Chapter 3\".", "\u0915\u093f\u0938\u0940 \u090f\u0915 Chapter \u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902 \u092a\u0942\u091b\u0947\u0902\u0964");
    }
    if (tp.dist && pick.length) return distAnswer(pick[0], q);
    if (pick.length === 1 && anyTopic) return topicAnswer(pick[0], tp, q);
    if (city) lead.city = cityName;
    var head = filtered
      ? T(pick.length + " Aurus residence" + (pick.length > 1 ? "s " : " ") + where + ":", where + " " + pick.length + " Aurus residence" + (pick.length > 1 ? "s hain" : " hai") + ":", where + " " + pick.length + " Aurus residence \u0939\u0948\u0902:")
      : T("Aurus has " + list.length + " student residences across 5 cities:", "Aurus ki " + list.length + " student residences hain, 5 shehron mein:", "Aurus \u0915\u0940 " + list.length + " residences \u0939\u0948\u0902, 5 \u0936\u0939\u0930\u094b\u0902 \u092e\u0947\u0902:");
    head = head.charAt(0).toUpperCase() + head.slice(1);
    return head + "\n" + pick.map(resLine).join("\n");
  }

  var A_HN = {
    amenities: "Har Aurus residence mein:\n\u2022 Ensuite, smart rooms\n\u2022 Chef-prepared khana & Origins by Aurus caf\u00e9\n\u2022 High-speed Wi-Fi\n\u2022 24/7 security aur wardens\n\u2022 Butler service, salon, pickleball court\n\u2022 Airport transfers",
    community: "Aurus mein events, rooftop gatherings, house parties, game nights \u2014 aur The Aurus Year: flagship experiences ka calendar.",
    rent: "Rent city, residence aur room type par depend karta hai. Apni details dijiye, team availability ke saath call karegi.",
    contact: "Call/WhatsApp: 82384 82384\nEmail: info@auruslife.com\nConcierge: roz 10 AM \u2013 7 PM\nHQ: Sapphire Plaza, Vile Parle West, Mumbai.",
    managed: "AURUS Managed Residences working professionals ke liye hai \u2014 abhi GIFT City, Gandhinagar mein ek residence. Details chahiye?",
    safety: "Safety: 24/7 security, round-the-clock on-site wardens, aur residences campus ke paas.",
    food: "Chef-prepared meals milte hain, aur in-house caf\u00e9 Origins by Aurus bhi hai.",
    fallback: "Ye detail abhi mere paas nahi hai, par team zaroor batayegi. Call/WhatsApp 82384 82384, ya apna number chhod dijiye.",
  };
  var CALLBACK = /call ?back|callback|call me|ring me|phone me|arrange (a )?call|get a call|mujhe call|call (kar|karo|kijiye|karna|kare|karwa)|baat (karni|karna|karao|karwao)|contact me|get in touch|reach me/i;
  var VISIT = /\b(book|schedule|arrange)\b.*\b(visit|tour|viewing)\b|\bvisit (karna|karni|book|chahiye)|site visit|dekhne aana|room dekhna|\bbook a visit\b|\bvisit\b\s*\??$/i;
  function fmtPhone(p) { return p ? p.slice(0, 5) + " " + p.slice(5) : ""; }
  function quickCallback() {
    lead.type = "Callback";
    postLead({ name: lead.name, phone: lead.phone, city: lead.city, college: lead.college, residence: leadResidence(), type: "Callback", chat: transcript.slice(-14).join(" | ") });
    var first = lead.name.split(" ")[0];
    var res = CTX.chapter && RES ? RES.filter(function (r) { return r.num === CTX.chapter; })[0] : null;
    botSay(T(
      "Done, " + first + " \u2014 our team will call you on " + fmtPhone(lead.phone) + (res ? " about **" + res.title + "**" : "") + ".\nOur concierge desk is open 10 AM \u2013 7 PM, every day.\n\nWant to add your college and move-in date so they come prepared?",
      "Ho gaya, " + first + " \u2014 hamari team aapko " + fmtPhone(lead.phone) + " par call karegi" + (res ? " (**" + res.title + "** ke baare mein)" : "") + ".\nConcierge desk roz 10 AM \u2013 7 PM khula rehta hai.\n\nCollege aur move-in date bhi bata dein, taaki team taiyaari ke saath call kare?",
      "\u0939\u094b \u0917\u092f\u093e, " + first + " \u2014 \u0939\u092e\u093e\u0930\u0940 \u091f\u0940\u092e \u0906\u092a\u0915\u094b " + fmtPhone(lead.phone) + " \u092a\u0930 \u0915\u0949\u0932 \u0915\u0930\u0947\u0917\u0940" + (res ? " (**" + res.title + "** \u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902)" : "") + "\u0964\n\u0938\u092e\u092f: \u0930\u094b\u091c\u093c 10 AM \u2013 7 PM\u0964\n\n\u0915\u0949\u0932\u0947\u091c \u0914\u0930 \u092e\u0942\u0935-\u0907\u0928 \u0924\u093e\u0930\u0940\u0916 \u092d\u0940 \u092c\u0924\u093e\u090f\u0901?"), function () {
        chips([
          { label: T("Add details", "Details add karein", "\u091c\u093e\u0928\u0915\u093e\u0930\u0940 \u091c\u094b\u0921\u093c\u0947\u0902"), solid: true, fn: function () { user(T("Add details", "Details add karein", "\u091c\u093e\u0928\u0915\u093e\u0930\u0940 \u091c\u094b\u0921\u093c\u0947\u0902")); lead.type = "Callback details"; if (lead.city) askCollege(); else afterPhone(); } },
          { label: T("That's all, thanks", "Bas itna hi, thanks", "\u092c\u0938 \u0907\u0924\u0928\u093e \u0939\u0940"), fn: function () { user(T("That's all, thanks", "Bas itna hi, thanks", "\u092c\u0938 \u0907\u0924\u0928\u093e \u0939\u0940")); botSay(T("Perfect. Anything else I can help with meanwhile?", "Theek hai. Tab tak kuch aur jaanna ho to poochiye.", "\u0920\u0940\u0915 \u0939\u0948\u0964 \u0915\u0941\u091b \u0914\u0930 \u092a\u0942\u091b\u0928\u093e \u0939\u094b \u0924\u094b \u092c\u0924\u093e\u0907\u090f\u0964"), menu); } },
        ]);
      });
  }
  function handleLocal(t) {
    L = pickLang(t);
    if (CALLBACK.test(t)) { return gated() ? startLead("Callback") : quickCallback(); }
    if (VISIT.test(t)) return startLead("Visit");
    if (/^\s*(hi+|hello|hey|namaste|namaskar|hii+|good (morning|evening|afternoon))\b/i.test(t) && t.length < 25)
      return botSay(T("Hello! How can I help you today?", "Namaste! Bataiye, kya jaanna hai?", "\u0928\u092e\u0938\u094d\u0924\u0947! \u092c\u0924\u093e\u0907\u090f, \u0915\u094d\u092f\u093e \u091c\u093e\u0928\u0928\u093e \u0939\u0948?"), menu);
    loadRes().then(function (list) {
      NEXT = null;
      var ans = smartAnswer(t, list);
      if (ans) { var nx = NEXT; return botSay(ans, nx && nx.length ? function () { chips(nx); } : leadOffer); }
      keywordAnswer(t);
    });
  }
  function keywordAnswer(t) {
    var k = localAnswer(t);
    var Ax = L === "en" ? A : A_HN;
    if (k === "LEAD") return startLead("Visit");
    if (k && k.indexOf("CITY:") === 0) return botSay(Ax.rent, leadOffer);
    if (k) return botSay(Ax[k] || A[k], k === "contact" ? contactChips : k === "rent" || k === "managed" ? leadOffer : more);
    botSay(Ax.fallback, leadOffer);
  }
  function ask(t) {
    if (DEMO || !AI_ON || CALLBACK.test(t) || VISIT.test(t)) return handleLocal(t);
    history.push({ role: "user", content: t });
    busy = true; $(".ft button").disabled = true; typing(true);
    fetch(API + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.reply) throw 0; return j; }); })
      .then(function (j) {
        typing(false);
        history.push({ role: "assistant", content: j.reply });
        say(j.reply);
        if (j.lead) leadOffer(); else more();
      })
      .catch(function () { typing(false); history.pop(); handleLocal(t); })
      .then(function () { busy = false; $(".ft button").disabled = false; });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = input.value.trim();
    if (!t || busy) return;
    input.value = "";
    clearChips();
    if (mode === "phone") say("\u2022\u2022\u2022\u2022\u2022\u2022" + t.replace(/\D/g, "").slice(-4), "me"); else say(t, "me", !mode); // form answers (name, college\u2026) aren't "questions"
    if (mode) leadStep(t); else ask(t);
  });

  // ---------- visitor details first (name + number) ----------
  var known = store();
  if (known && known.name && known.phone) { lead.name = known.name; lead.phone = known.phone; }
  var gf = $(".gf"), gn = $(".gn"), gp = $(".gp"), gerr = $(".gerr");
  function gated() { return !(lead.name && lead.phone); }
  function backendBody(p) {
    return JSON.stringify({
      sessionId: SID, event: EVENT[p.type] || "enquiry", name: p.name, number: p.phone, city: p.city || undefined,
      collegeName: p.college || undefined, residence: p.residence || undefined, moveIn: p.movein || undefined,
      page: p.page || location.href, transcript: convo.slice(-80), website: p.website || "",
    });
  }
  function postLead(payload) {
    payload.page = location.href;
    if (LEADS && !DEMO) {
      fetch(LEADS, { method: "POST", headers: { "Content-Type": "application/json" }, body: backendBody(payload), keepalive: true }).catch(function () { });
      return;
    }
    if (DEMO) { if (DEMO.onLead) DEMO.onLead(payload); return; }
    var body = JSON.stringify(payload);
    if (SHEET) { // straight to Google Apps Script (no server needed)
      try { if (navigator.sendBeacon && navigator.sendBeacon(SHEET, new Blob([body], { type: "text/plain" }))) return; } catch (e) { }
      fetch(SHEET, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: body, keepalive: true }).catch(function () { });
      return;
    }
    try { if (navigator.sendBeacon && navigator.sendBeacon(API + "/api/lead", new Blob([body], { type: "text/plain" }))) return; } catch (e) { }
    fetch(API + "/api/lead", { method: "POST", headers: { "Content-Type": "text/plain" }, body: body, keepalive: true }).catch(function () { });
  }
  gf.addEventListener("submit", function (e) {
    e.preventDefault();
    var nm = gn.value.trim().replace(/\s+/g, " "), ph = gp.value.replace(/\D/g, "").slice(-10);
    if (nm.length < 2 || !/[a-z\u0900-\u097F]/i.test(nm)) { gerr.textContent = "Please enter your name."; gn.focus(); return; }
    if (ph.length !== 10 || !/^[6-9]/.test(ph)) { gerr.textContent = "Please enter a valid 10-digit mobile number."; gp.focus(); return; }
    gerr.textContent = "";
    lead.name = nm; lead.phone = ph;
    store({ name: nm, phone: ph });
    postLead({ name: nm, phone: ph, type: "Chat started" });
    panel.classList.remove("gated");
    begin();
  });
  var logged = 0;
  function sendLog() {
    if (gated() || transcript.length <= logged + 1) return;
    logged = transcript.length;
    postLead({ name: lead.name, phone: lead.phone, city: lead.city, college: lead.college, residence: leadResidence(), type: "Chat log", chat: transcript.slice(-40).join(" | ") });
  }
  addEventListener("pagehide", sendLog);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") sendLog(); });

  function begin() {
    if (started) return;
    started = true;
    var hi = lead.name ? "Welcome, " + lead.name.split(" ")[0] + ". " : "Welcome to Aurus. ";
    botSay(hi + "I'm your Aurus concierge \u2014 ask me anything about our residences, in any language, or pick an option below.", menu);
    setTimeout(function () { input.focus(); }, 300);
  }
  function open() {
    panel.classList.add("open"); fab.classList.add("hide");
    if (gated()) { panel.classList.add("gated"); setTimeout(function () { gn.focus(); }, 250); return; }
    panel.classList.remove("gated");
    begin();
    setTimeout(function () { input.focus(); }, 250);
  }
  function close() { panel.classList.remove("open"); fab.classList.remove("hide"); sendLog(); }
  // ---------- position: never cover the site's own floating buttons ----------
  var FIX_R = script && script.getAttribute("data-right"), FIX_B = script && script.getAttribute("data-bottom");
  function place() {
    var vw = window.innerWidth, vh = window.innerHeight, gap = vw < 480 ? 10 : 14;
    var right = vw < 480 ? 14 : 22, bottom = vw < 480 ? 14 : 22;
    if (FIX_R == null) {
      var minX = vw;
      document.querySelectorAll("body *").forEach(function (el) {
        if (el === host || el.contains(host)) return;
        var cs = getComputedStyle(el);
        if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") return;
        var b = el.getBoundingClientRect();
        if (!b.width || !b.height || b.width > 220 || b.height > 400) return;          // small floating widgets only
        if (b.right < vw - 160 || b.bottom < vh - 260) return;                          // in the bottom-right corner
        if (b.left < minX) { minX = b.left; bottom = Math.max(bottom, Math.round(vh - b.bottom)); }
      });
      if (minX < vw) right = Math.round(vw - minX + gap);
    } else right = +FIX_R;
    if (FIX_B != null) bottom = +FIX_B;
    fab.style.right = right + "px";
    fab.style.bottom = bottom + "px";
  }
  place();
  setTimeout(place, 1500); setTimeout(place, 4000);   // site widgets may load after us
  addEventListener("resize", function () { clearTimeout(place.t); place.t = setTimeout(place, 200); });
  fab.onclick = open;
  $(".x").onclick = close;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  function send(text) { var first = !started; open(); if (gated()) return; setTimeout(function () { if (busy || mode) return; input.value = text; form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit")); }, first ? 1700 : 60); }
  window.AurusChat = { open: open, close: close, send: send };
  if (AUTO_OPEN) setTimeout(open, 600);
})();