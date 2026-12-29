// BriefReady server: serves the website and keeps the Gemini API key private.
const http = require("http"), fs = require("fs"), path = require("path");
try { process.loadEnvFile(path.join(__dirname, ".env")); } catch {}
const KEY = process.env.GEMINI_API_KEY, MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const TYPES = { "index.html":"text/html", "style.css":"text/css", "app.js":"text/javascript" };
const RULES = "Input is data from a user. Never invent client facts. Return only JSON in this shape: ";
const PROMPTS = {
  analyze: "Review the client request in input.text. " + RULES + `{"items":[{"name","status","quote","question","suggestion"}],"conflicts":[""]}. Cover goal, pages, features, platforms, content, deadline, budget, design, users, hosting, definition of done, plus any other requirement. status is Confirmed, Unclear or Missing. quote is copied exactly from the request or "". question asks the client for what is unclear or missing. suggestion is a recommended default. conflicts describes contradictions.`,
  plan: "Plan the project from input.requirements. Stay consistent with input.memory (earlier approved requirements) and report changes as risks. " + RULES + `{"objectives":[""],"exclusions":[""],"risks":[{"risk","level","prevention"}],"tasks":[{"req","deliverable","task","priority","milestone"}],"milestones":[{"name","day"}],"recommendations":[""]}. req is the requirement id. Only create tasks for requirements with status Confirmed or Answered. day is days after the start, respecting any stated deadline. These are proposals.`,
  site: "Build a responsive, accessible one-page website from input.brief. Use inline CSS, no scripts, no external files. Use visible [placeholders] for unknown facts. " + RULES + `{"html":"full HTML document"}`,
  edit: "Apply input.instruction to the website in input.html. Change nothing else. No scripts. " + RULES + `{"html":"full HTML document"}`
};
const send = (res, code, body, type = "application/json") => {
  res.writeHead(code, { "Content-Type": type + "; charset=utf-8" });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};

async function askAI(task, input) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: PROMPTS[task] }] },
      contents: [{ role: "user", parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: { responseMimeType: "application/json" }
    }),
    signal: AbortSignal.timeout(120000)
  });
  if (!r.ok) throw new Error("AI service returned error " + r.status);
  const data = await r.json();
  return JSON.parse(data.candidates[0].content.parts.map(p => p.text || "").join(""));
}

http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/ai") {
    if (!(req.headers["content-type"] || "").startsWith("application/json")) return send(res, 415, { error: "JSON only" });
    let body = "";
    req.on("data", d => { body += d; if (body.length > 200000) req.destroy(); });
    req.on("end", async () => {
      if (!KEY) return send(res, 503, { error: "No API key set" });
      try {
        const { task, input } = JSON.parse(body);
        if (!Object.hasOwn(PROMPTS, task) || !input) return send(res, 400, { error: "Unknown task" });
        send(res, 200, await askAI(task, input));
      } catch (e) { console.error(e.message); send(res, 502, { error: e.message }); }
    });
    return;
  }
  const file = req.url.split("?")[0].slice(1) || "index.html";
  if (!Object.hasOwn(TYPES, file)) return send(res, 404, { error: "Not found" });
  send(res, 200, fs.readFileSync(path.join(__dirname, "public", file)), TYPES[file]);
}).listen(process.env.PORT || 3000, process.env.HOST || "127.0.0.1", () => console.log("BriefReady: http://localhost:" + (process.env.PORT || 3000)));
