// Improvement 1: AI analysis, with the rule-based review as a backup.
$("analyze").onclick = async () => {
  const text = $("request").value.trim();
  if (text.length < 10) return $("error").textContent = "Paste a request of at least 10 characters.";
  if (state.items.length && !confirm("Replace the current answers, brief and tasks?")) return;
  const rules = analyze(text);
  let result = { ...rules, conflicts: [] }, note = "Reviewed with built-in rules.";
  if ($("useAI").checked) {
    $("analyze").disabled = true; $("error").textContent = "AI is reading the request…";
    try {
      const r = await fetch("/api/analyze", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ text }) });
      const ai = await r.json();
      if (!r.ok) throw new Error(ai.error);
      result.items = rules.items.map(base => {
        const found = ai.items.find(x => x.id === base.id);
        if (!found) return base;
        // Evidence check: a quote that is not in the request is rejected.
        const real = typeof found.quote === "string" && found.quote && text.includes(found.quote);
        const status = real && ["Confirmed","Unclear"].includes(found.status) ? found.status : "Missing";
        return { ...base, status, quote: real ? found.quote : "", reason: String(found.reason || ""), source:"ai" };
      });
      result.conflicts = (ai.conflicts || []).map(c => String(c.reason));
      result.others = [];
      note = "Reviewed with AI. Please check each reading.";
    } catch (e) { note = `AI unavailable (${e.message}). Used built-in rules instead.`; }
    $("analyze").disabled = false;
  }
  state = { ...state, ...result, request:text, edited:false, name:"", done:{}, excluded:"" };
  $("error").textContent = note;
  render();
};