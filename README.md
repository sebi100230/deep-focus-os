# Deep Focus OS

A static website version of the Deep Focus OS prototype.

## Run it locally

You can open `index.html` in a browser. For a local development server, use VS Code's Live Server extension or run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy it

This is a static website and can be hosted on GitHub Pages, Vercel, or Netlify. Upload all three files (`index.html`, `style.css`, and `script.js`) together.

## Current functionality

- Desktop-style home screen and app windows
- 40-minute focus timer
- Notes and study-material library
- TXT, MD, and CSV import
- Browser-local persistence using `localStorage`
- Reaction Rush and Memory Grid mini-games
- AI desk interface with local demo replies

## Important notes

- Saved materials are stored in the current browser on the current device. They are not synced between devices or users.
- AI desk is a front-end demo. It does not call an AI model. To add real AI, create a server-side API endpoint and keep your provider API key on the server. Never put a secret API key in `script.js`.
- Imported files are read in the browser and are not uploaded to a server.
