# BriefReady

BriefReady turns a client's project request into a clear, editable project brief, so freelancers and small teams don't have to guess.

## Problem
Requests sent by chat or email often leave out pages, features, content, deadlines or the definition of done. Guessing leads to mismatched expectations.

## Features
- AI analysis that marks requirements Confirmed, Unclear or Missing, with quotes and reasons
- Conflict detection and questions for the client
- Brief and completeness score that update from the client's answers
- Objectives, deliverables, exclusions and risks with prevention steps
- Prioritised tasks, milestones, timeline, traceability and progress tracking
- Editable brief with copy and Save as PDF

## Technology
- Front end: HTML, CSS, JavaScript
- Backend: Node.js (built-in modules only)
- Storage: browser localStorage

## How to use
Paste a request, analyse it, answer the questions, generate the plan, then review and approve the brief.

## Project structure
```
server.js
public/
  index.html
  style.css
  app.js
```

## Privacy and responsible design
- The API key stays on the server. Keep `.env` out of the repository.
- Request text and project details are sent to Google Gemini. Do not enter private data.
- AI output can be wrong. Users should check and correct it.

## Known limitations
- Needs an internet connection and a Gemini API key.
- No login, database or rate limiting.
- Changing a client answer clears the plan.

## Future improvements
Rate limiting, user accounts, a shared database and client reply links.

## AI disclosure
Code was written with help from Claude (Anthropic). The app uses Google Gemini for analysis and planning.

## Team
- [Name]: [contribution]
- [Name]: [contribution]
