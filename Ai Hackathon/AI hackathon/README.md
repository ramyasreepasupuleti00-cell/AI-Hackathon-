# Launchpad — AI Hackathon Assistant

A beginner-friendly hackathon planning dashboard built with Flask, HTML, CSS, and vanilla JavaScript.

## Features

- Search and filter a curated set of illustrative hackathon listings.
- Get transparent recommendations using either balanced tag matching or TF-IDF, which gives rarer topics and skills more weight.
- Generate project idea starting points with a suggested stack and first step.
- Ask for quick, built-in guidance on eligibility, project scope, technology choices, deadlines, and pitches.
- Save and remove deadlines in browser local storage.
- Browse links to learning resources.

The sample hackathon listings are demo data, not live opportunities. Confirm event dates, eligibility, and details with each official organizer. The assistant uses built-in rule-based guidance; it does not call an external AI service.

## Run locally

Requires Python 3.10 or later.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open <http://127.0.0.1:5000>.

## Run tests

```powershell
python -m unittest discover -s tests -v
```
