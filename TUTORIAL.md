SeOtes — Full Tutorial

Purpose
-	This tutorial walks you step-by-step through the SeOtes project so you can study front-end development fundamentals and experiment with improvements. It's written for software engineering students who want a hands-on guided learning path.

Prerequisites
- Basic familiarity with HTML, CSS, and JavaScript (variables, functions, arrays, objects)
- A modern browser (Chrome, Firefox, Edge) with DevTools
- Optional: a simple code editor (VS Code recommended)

Project structure
- `SeOtesv2.html`: single-file app with HTML, CSS, and JavaScript.
- `style.css`: (if present) external stylesheet; in this project styles are embedded.
- `Resources/`: images and assets.
- `README.txt`: short overview and learning outcomes.
- `TUTORIAL.md`: this tutorial.

1) Run the app locally
- Open `SeOtesv2.html` in your browser (double-click or `Open File...`).
- Open DevTools (`F12` or `Ctrl+Shift+I`) then Console and Application → Local Storage.

2) High-level behavior
- Add a note with a title and content.
- Notes are stored in `localStorage` as JSON under the key `seotesNotes`.
- Notes can be edited and deleted. A local draft is auto-saved under `seotesDraft`.

3) Read the code: main sections
Open `SeOtesv2.html` and locate the `<script>` area near the bottom. Key functions:

- `addNote()`
  - Reads values from `#noteTitle` and `#noteContent`.
  - Validates empty inputs and alerts the user if both are empty.
  - Loads `seotesNotes` from localStorage (or an empty array if missing).
  - If `editIndex === -1`, pushes a new note; otherwise replaces an existing note.
  - Writes updated array back to localStorage and clears `seotesDraft`.
  - Calls `renderNotes()` and clears the form fields.

- `editNote(index)`
  - Loads notes, finds the note at `index`, populates the form fields with the note values,
  - Sets `editIndex = index` and changes the button label to "Update Note".

- `deleteNote(index)`
  - Confirms deletion, removes the entry at `index`, writes back to localStorage, calls `renderNotes()`.

- `renderNotes()`
  - Reads `seotesNotes`, clears the `.notes-container`, and iterates the notes to build DOM nodes.
  - IMPORTANT: defensive guard was added to skip invalid values (`null` or non-objects) to avoid runtime errors.

- `saveDraft()` and `loadDraft()`
  - `saveDraft()` stores the user's current form input into `seotesDraft` on every input event.
  - `loadDraft()` restores the draft on page load.

- `window.onload`
  - Calls `renderNotes()` and `loadDraft()` so state is restored automatically when the page loads.

4) Experiment steps (guided exercises)
Do these in sequence. For each, run the app in the browser and use DevTools to observe changes in localStorage.

Exercise A — Inspect localStorage
- Add three notes. Open DevTools → Application → Local Storage. Find `seotesNotes` and expand it.
- Observe the JSON array structure: `[ {"title":"...","content":"..."}, ... ]`.
- Try manually editing the JSON in DevTools: remove an element or change a value. Click elsewhere to persist; then call `renderNotes()` by reloading the page.

Exercise B — Reproduce and fix the original bug
- Open Console and simulate a corrupt entry:

```js
let notes = JSON.parse(localStorage.getItem('seotesNotes')) || [];
notes.push(null);
localStorage.setItem('seotesNotes', JSON.stringify(notes));
location.reload();
```

- Without the guard, `renderNotes()` would throw `Cannot read properties of null (reading 'title')`.
- The guard `if (!note || typeof note !== 'object') return;` prevents this crash. Try removing or modifying the guard to understand the effect.

Exercise C — Add unit-testable functions
- Refactor the script into small functions you can call from the console, e.g. `getNotes()`, `setNotes(notes)`, `createNoteObject(title, content)`.
- In the console, call these functions to add and remove notes programmatically. This helps prepare for unit testing.

Exercise D — Convert storage to IndexedDB (advanced)
- Research `indexedDB` API or use a wrapper like `idb` library.
- Replace `localStorage` calls with asynchronous `indexedDB` operations to support larger data and structured queries.

Exercise E — Add search and tags
- Add a search input, then update `renderNotes()` to filter notes by title/content or tags.

5) Deeper code walkthrough — important patterns to study
- Defensive coding: always validate parsed JSON before accessing nested properties. Use `try/catch` for `JSON.parse` if input could be invalid text.
- Separation of concerns: currently HTML, CSS, and JS are colocated; try moving JS to `app.js` to practice modularization.
- UX flow: the app uses optimistic UI updates — it updates storage then rerenders. Consider adding visual loading states if operations become async.

6) Suggested refactors and improvement tasks
- Move JS to `app.js` and wrap logic in an IIFE or ES module.
- Replace direct DOM queries with a small helper to avoid duplicate `document.getElementById` calls.
- Add form validation with inline messages instead of `alert()`.
- Add timestamps to notes and display them.
- Add sorting and pagination for large note collections.
- Add keyboard shortcuts for saving (Ctrl+Enter) and quick add.

7) Testing ideas
- Unit test pure functions (e.g., `createNoteObject`, `filterNotes`)
- End-to-end test using Playwright or Cypress to simulate adding, editing, deleting notes in the browser.

8) Debugging tips
- When seeing `Cannot read properties of null`, inspect the value right before the failing line via `console.log` or a breakpoint.
- Use `Application → Local Storage` to inspect saved data shapes.
- Add `console.assert` checks to validate assumptions during development.

9) Learning milestones
- Week 1: Understand app flow and DOM manipulation.
- Week 2: Implement search and refactor JS into modules.
- Week 3: Persist data with IndexedDB and write tests.

10) Further reading
- MDN Web Docs: DOM manipulation, `localStorage`, `indexedDB`.
- "Eloquent JavaScript" — chapters on DOM and asynchronous programming.
- Browser DevTools: guides on debugging and performance.

Appendix: key snippets

- Reading and writing notes:

```js
function getNotes() {
  try {
    return JSON.parse(localStorage.getItem('seotesNotes')) || [];
  } catch (e) {
    return [];
  }
}

function setNotes(notes) {
  localStorage.setItem('seotesNotes', JSON.stringify(notes));
}
```

- Defensive render example:

```js
notes.forEach((note, index) => {
  if (!note || typeof note !== 'object') return;
  // ... build DOM for note
});
```

---

If you want, I can:
- Convert this `TUTORIAL.md` into a PDF or `README.md` with badges and quick-run commands.
- Implement one exercise (e.g., search or move JS to `app.js`).
Which would you like next?