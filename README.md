# Job Search Agent

A self-contained browser app that recommends relevant jobs from a resume and estimates match percentage, likely user interest, and hiring chance.

## Run

Open `index.html` in a browser.

Refreshing the page resets the app to a clean state. Resume text, job descriptions, and tailored resume previews are not stored.

## Code Structure

- `app.js` wires the app together and handles user actions.
- `data.js` stores sample jobs and the skill catalog.
- `fileExtractor.js` reads TXT, PDF, and DOCX uploads.
- `analysis.js` parses jobs, builds the resume profile, and scores recommendations.
- `resumeTailor.js` creates job-specific tailored resume drafts.
- `ui.js` updates the page, summary metrics, upload messages, and result cards.

## How it works

- Paste resume text or upload a TXT, MD, CSV, JSON, PDF, or DOCX file.
- Paste or import job descriptions separated by a line containing `---`.
- Add a target role and preferred location.
- Click **Analyze Jobs**.
- Click **Tailor Resume** on any recommended job to generate a job-specific resume draft.
- Download the tailored resume as a formatted Word-compatible `.doc` file or plain text.

Sample jobs are loaded automatically, so uploading a resume can produce recommendations right away.

PDF and DOCX extraction uses browser-side libraries loaded from CDNs. If you are offline, paste the text instead.

Older `.doc` Word files are not supported directly. Save them as `.docx` or paste the text.

The score is a heuristic estimate based on skill overlap, role keywords, location preference, and years of experience. It is useful for prioritizing applications, but it is not a guarantee of getting hired.
