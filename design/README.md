# Design snapshot

The screens of the chosen direction, exported from the canvas:
https://claude.ai/artifact/N6eNNsYsNiUxCyWjF556cp

These are plain HTML with inline styles, so measurements, colours and spacing
can be read straight out of the markup instead of guessed from a picture.

| file | screen |
|---|---|
| `lesson-list.html` | the home screen: streak, points, the day's round, the lessons |
| `lesson.html` | one lesson: chapters and practice |
| `exercises.html` | the exercises of a lesson |
| `run.html` | one task inside a round |
| `chapter-sheet.html` | a chapter, opened over the task |
| `round-done.html` | the end of a round |
| `history.html` | the calendar and the recent days |
| `welcome.html` | the welcome screen, shown once before the home screen |

**This is a snapshot, not a source.** Change the canvas, then export again.
The `.dc.html` wrapper and the `<script src="./support.js">` line belong to the
canvas editor and have no place in the app.

Colours, type and spacing belong in `styles/tokens.css`. Take them from there,
never by hand out of one of these files.
