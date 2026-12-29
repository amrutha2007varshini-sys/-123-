// Improvements 2 and 3: review, open-question tracker, scope, risks and tasks.
const NEGATIVE = /\b(no|not|without|don['’]?t|exclude)\b/i;
const WORK = { pages:["Build pages","High","Build"], features:["Build features","High","Build"], content:["Collect content","High","Content and design"],
  design:["Design layout","Medium","Content and design"], platforms:["Set up for platforms","Medium","Build"], hosting:["Domain and hosting","Medium","Test and launch"] };
const STAGES = ["Content and design","Build","Test and launch"];

function reviewButtons(i, box) {
  if (i.reason) box.append(el("p", "Why: " + i.reason, "hint"));
  if (!i.quote || i.answer) return;
  const set = (label, change) => { const b = el("button", label); b.onclick = () => { Object.assign(i, change); state.edited = false; render(); }; box.append(b, " "); };
  if (i.status === "Unclear") set("Confirm as written", { status:"Confirmed" });
  set("Reading is wrong", { status:"Missing", quote:"", reason:"" });
}

function plan() {
  const included = [], tasks = [], excluded = [], risks = [...(state.conflicts || []).map(c => ["High", "Conflict: " + c])];
  const sentences = state.request.split(/(?<=[.!?])\s+|\n+/);
  excluded.push(...sentences.filter(s => NEGATIVE.test(s)), ...(state.excluded || "").split("\n").filter(Boolean));
  state.items.forEach(i => {
    const c = current(i), label = topic(i.id).label;
    if (["Missing","Unclear"].includes(c.status)) risks.push([["pages","features","deadline","budget"].includes(i.id) ? "High" : "Medium", `${label} is ${c.status.toLowerCase()}: work may not match expectations.`]);
    if (c.status === "Suggested") risks.push(["Medium", `${label} is only a suggestion until the client approves it.`]);
    if (!WORK[i.id] || !["Confirmed","Answered"].includes(c.status)) return;
    const parts = (c.status === "Answered" ? i.answer.split(/[,;\n]+/) : i.quote.split(/(?<=[.!?])\s+/))
      .map(s => s.trim()).filter(s => s && !NEGATIVE.test(s));
    parts.forEach(p => { included.push(`${label}: ${p}`); tasks.push({ name:`${WORK[i.id][0]}: ${p}`, priority:WORK[i.id][1], stage:WORK[i.id][2] }); });
  });
  if (tasks.length) tasks.push({ name:"Test on phone and desktop, then get client sign-off", priority:"High", stage:"Test and launch" });
  return { included, excluded, risks, tasks };
}

function planText() {
  const p = plan(), list = a => a.length ? a.map(x => "- " + x) : ["- None yet"];
  return ["", "SCOPE: INCLUDED", ...list(p.included), "", "SCOPE: EXCLUDED", ...list(p.excluded),
    "", "RISKS", ...list(p.risks.map(r => `[${r[0]}] ${r[1]}`)),
    "", "MILESTONES AND TASKS", ...STAGES.flatMap(s => [s + ":", ...list(p.tasks.filter(t => t.stage === s).map(t => `${state.done?.[t.name] ? "[x]" : "[ ]"} ${t.name} (${t.priority})`))])].join("\n");
}

function renderPlan() {
  const p = plan(), done = state.done ||= {};
  const list = (id, rows) => $(id).replaceChildren(...(rows.length ? rows : ["None yet"]).map(r => el("li", r)));
  list("included", p.included); list("excluded", p.excluded); list("risks", p.risks.map(r => `${r[0]}: ${r[1]}`));
  $("unresolved").textContent = open().length ? `${open().length} unresolved: ${open().map(i => topic(i.id).label).join(", ")}` : "No missing or unclear points left.";
  $("tasks").replaceChildren(...STAGES.flatMap(s => {
    const rows = p.tasks.filter(t => t.stage === s).map(t => {
      const label = el("label"), box = el("input"); box.type = "checkbox"; box.style.width = "auto"; box.checked = !!done[t.name];
      box.onchange = () => { done[t.name] = box.checked; update(); };
      label.append(box, ` ${t.name} `, el("span", t.priority, "tag " + (t.priority === "High" ? "Missing" : "Unclear")));
      const row = el("p"); row.append(label); return row;
    });
    return rows.length ? [el("h3", "Milestone: " + s), ...rows] : [];
  }));
  const n = p.tasks.filter(t => done[t.name]).length, pct = p.tasks.length ? Math.round(n / p.tasks.length * 100) : 0;
  $("progressText").textContent = p.tasks.length ? `${n} of ${p.tasks.length} tasks done (${pct}%)` : "Confirm deliverables to create tasks.";
  $("taskBar").value = pct;
}