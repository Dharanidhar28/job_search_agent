# Job Search Agent

A self-contained browser app that recommends relevant jobs from a resume and estimates match percentage, likely user interest, and hiring chance.

## Run

Open `index.html` in a browser.

## How it works

- Paste resume text or upload a TXT, MD, CSV, JSON, PDF, or DOCX file.
- Paste or import job descriptions separated by a line containing `---`.
- Add a target role and preferred location.
- Click **Analyze Jobs**.

Sample jobs are loaded automatically, so uploading a resume can produce recommendations right away.

PDF and DOCX extraction uses browser-side libraries loaded from CDNs. If you are offline, paste the text instead.

Older `.doc` Word files are not supported directly. Save them as `.docx` or paste the text.

The score is a heuristic estimate based on skill overlap, role keywords, location preference, and years of experience. It is useful for prioritizing applications, but it is not a guarantee of getting hired.
