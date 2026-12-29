// Topics in priority order: what to look for, what to ask, what Assist suggests.
// "exact" means a mention only counts as Confirmed if it contains this detail.
const TOPICS = [
  { id:"purpose", label:"Goal of the project", find:/\b(goal|purpose|so that|in order to|sell|promote|book(ing)?s?|portfolio|showcase)\b/i,
    ask:"What is the main thing this project must achieve?", suggest:"Present the business clearly and help visitors get in touch." },
  { id:"pages", label:"Pages", find:/\b(pages?|home|about|contact|gallery|landing|website|site)\b/i, exact:/\b(\d+|one|two|three|four|five|six|home|about|contact|gallery|landing)\b/i,
    ask:"Which pages do you need?", suggest:"Home, About, Services and Contact (4 pages)." },
  { id:"features", label:"Features", find:/\b(form|login|sign ?up|payment|cart|search|booking|chat|dashboard|admin|upload|features?|gallery|map)\b/i,
    ask:"What must visitors or users be able to do on it?", suggest:"Mobile-friendly layout, contact form and location details. No login or payments." },
  { id:"content", label:"Content", find:/\b(content|text|copy|photos?|images?|logo|videos?)\b/i, exact:/\b(we|i|client|you|they|team)\b/i,
    ask:"Who provides the text, photos and logo, and by when?", suggest:"Client supplies text, logo and photos before building starts." },
  { id:"deadline", label:"Deadline", find:/\b(deadline|by|before|within|days?|weeks?|months?|asap|quick(ly)?|soon|urgent(ly)?|launch)\b/i,
    exact:/\b(\d+\s*(days?|weeks?|months?)|\d{1,2}[\/-]\d{1,2}|(\d{1,2}(st|nd|rd|th)?\s+)?(january|february|march|april|june|july|august|september|october|november|december)|monday|tuesday|wednesday|thursday|friday)\b/i,
    ask:"What exact date should it be live?", suggest:"First draft in 1 week, final version in 2 weeks after content arrives." },
  { id:"budget", label:"Budget", find:/(₹|\$|€|£|\b(budget|price|cost|rs\.?|inr|cheap|affordable)\b)/i, exact:/\d/,
    ask:"What is your budget?", suggest:"Agree a fixed quote before work starts." },
  { id:"design", label:"Design style", find:/\b(design|style|colou?rs?|theme|brand|modern|simple|clean|professional|beautiful|attractive)\b/i, exact:/\b(colou?rs?|blue|red|green|black|white|brand guide|like https?|similar to)\b/i,
    ask:"What colours or example websites do you like?", suggest:"Clean layout using the client’s logo colours." },
  { id:"audience", label:"Target users", find:/\b(users?|customers?|visitors?|students?|audience|clients?|members?)\b/i,
    ask:"Who will use it?", suggest:"Existing and potential customers, mostly on phones." },
  { id:"hosting", label:"Domain and hosting", find:/\b(domain|host(ing)?|server|deploy)\b/i,
    ask:"Do you already have a domain and hosting?", suggest:"Client buys and owns the domain and hosting; builder helps set them up." },
  { id:"done", label:"Definition of done", find:/\b(done|complete when|approval|approve|sign[- ]off|revisions?|accept)\b/i,
    ask:"Who approves the work, and how many rounds of changes are included?", suggest:"Done when all agreed pages work on phone and desktop; 2 rounds of changes." }
];
const VAGUE = /\b(modern|simple|asap|quickly|quick|fast|nice|good|clean|professional|beautiful|attractive|soon|urgent|some|few|etc|easy|cheap|affordable|user[- ]friendly|stylish|cool|best|perfect)\b/gi;

const $ = id => document.getElementById(id);
let state = { request:"", items:[], others:[], edited:false, brief:"", name:"" };

function analyze(text) {
  const sentences = (text.match(/[^.!?\n]+([.!?](?!\s|$)[^.!?\n]*)*[.!?]?/g) || []).map(s => s.trim()).filter(Boolean);
  const used = new Set();
  const items = TOPICS.map(t => {
    const hits = sentences.filter(s => t.find.test(s));
    hits.forEach(s => used.add(s));
    const quote = hits.join(" ");
    const clear = quote && (t.exact ? t.exact.test(quote) : !quote.match(VAGUE));
    return { id:t.id, status: !quote ? "Missing" : clear ? "Confirmed" : "Unclear", quote, answer:"", suggestion:"" };
  });
  return { items, others: sentences.filter(s => !used.has(s)) };
}

// The client's answer always wins over a suggestion.
function current(i) {
  if (i.answer.trim()) return { status:"Answered", value:i.answer.trim() };
  if (i.suggestion) return { status:"Suggested", value:i.suggestion + " (suggested, needs client approval)" };
  if (i.status === "Confirmed") return { status:"Confirmed", value:`“${i.quote}”` };
  return { status:i.status, value:"To be confirmed" };
}
const topic = id => TOPICS.find(t => t.id === id);
const open = () => state.items.filter(i => ["Missing","Unclear"].includes(current(i).status));

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function render() {
  $("results").hidden = false;
  const safe = state.request.replace(/&/g,"&amp;").replace(/</g,"&lt;");
  $("original").innerHTML = safe.replace(VAGUE, "<mark>$&</mark>");
  $("items").replaceChildren(...state.items.map(i => {
    const box = el("div", "", "item"), head = el("p"), tag = el("span");
    head.append(el("strong", topic(i.id).label), tag);
    box.append(head);
    if (i.quote) box.append(el("p", `Request says: “${i.quote}”`, "hint"));
    const label = el("label", i.status === "Confirmed" ? "Client change (optional)" : topic(i.id).ask);
    const input = el("input"); input.value = i.answer; input.placeholder = "Client’s answer";
    const note = el("p", "", "hint");
    const paint = () => {
      const c = current(i);
      tag.textContent = c.status; tag.className = "tag " + c.status;
      note.textContent = c.status === "Suggested" ? "Suggestion: " + i.suggestion : "";
    };
    input.oninput = () => { i.answer = input.value; paint(); update(); };
    paint(); label.append(input); box.append(label, note);
    return box;
  }));
  $("name").value = state.name;
  update();
}

function update() {
  const done = state.items.filter(i => ["Confirmed","Answered"].includes(current(i).status)).length;
  const pct = Math.round(done / state.items.length * 100);
  $("score").textContent = `${pct}% ready: ${done} of ${state.items.length} points confirmed`;
  $("bar").value = pct;
  $("checklist").replaceChildren(...["pages","features","content"].map(id => {
    const li = el("li"), label = el("label"), box = el("input");
    box.type = "checkbox"; box.style.width = "auto";
    label.append(box, ` ${topic(id).label}: ${current(state.items.find(i => i.id === id)).value}`);
    li.append(label); return li;
  }));
  if (!state.edited) state.brief = buildBrief();
  $("brief").value = state.brief;
  save();
}

function buildBrief() {
  const lines = [`PROJECT BRIEF: ${state.name || "To be confirmed"}`, `Date: ${new Date().toLocaleDateString()}`, "",
    "ORIGINAL REQUEST", state.request, "", "DETAILS"];
  state.items.forEach(i => { const c = current(i); lines.push(`${topic(i.id).label} [${c.status}]: ${c.value}`); });
  if (state.others.length) lines.push("", "OTHER WORDING FROM THE REQUEST (please check)", ...state.others.map(s => "- " + s));
  if (open().length) lines.push("", "OPEN QUESTIONS", ...open().map((i,n) => `${n+1}. ${topic(i.id).ask}`));
  return lines.join("\n");
}

function toast(msg) {
  $("toast").textContent = msg; $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2000);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied"); }
  catch { toast("Copy blocked. Select the text and press Ctrl+C"); }
}
function save() { try { localStorage.setItem("briefready", JSON.stringify(state)); } catch {} }

$("analyze").onclick = () => {
  const text = $("request").value.trim();
  $("error").textContent = text.length < 10 ? "Paste a request of at least 10 characters." : "";
  if (text.length < 10) return;
  if (state.items.length && !confirm("Replace the current answers and brief?")) return;
  state = { ...state, ...analyze(text), request:text, edited:false, name:"" };
  render();
};
$("sample").onclick = () => $("request").value = "Build a modern website quickly for our bakery. It needs a contact form and photos of our cakes.";
$("clear").onclick = () => {
  if (!confirm("Clear everything?")) return;
  try { localStorage.removeItem("briefready"); } catch {}
  location.reload();
};
$("assist").onclick = () => {
  open().forEach(i => i.suggestion = topic(i.id).suggest);
  state.edited = false; render(); toast("Suggestions added");
};
$("undoAssist").onclick = () => { state.items.forEach(i => i.suggestion = ""); state.edited = false; render(); };
$("name").oninput = e => { state.name = e.target.value; update(); };
$("brief").oninput = e => { state.brief = e.target.value; state.edited = true; save(); };
$("rebuild").onclick = () => {
  if (state.edited && !confirm("This replaces your manual edits. Continue?")) return;
  state.edited = false; update();
};
$("copyQuestions").onclick = () => open().length
  ? copy("Hello, could you help us confirm these points?\n\n" + open().map((i,n) => `${n+1}. ${topic(i.id).ask}`).join("\n"))
  : toast("No open questions");
$("copyBrief").onclick = () => copy(state.brief);
$("pdf").onclick = () => { $("printArea").textContent = state.brief; window.print(); };
$("txt").onclick = () => {
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([state.brief], { type:"text/plain" }));
  a.download = "BriefReady-brief.txt"; a.click();
  URL.revokeObjectURL(a.href);
};

try {
  const saved = JSON.parse(localStorage.getItem("briefready"));
  if (saved?.items?.length) { state = saved; $("request").value = state.request; render(); }
} catch {}