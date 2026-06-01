# GSSoC PR Tracker 🚀

A Chrome Extension to track your **GSSoC 2026** pull requests, contribution stats, and points — all in one click.

---

## ✨ Features

- 📊 Live count of Open / Merged / Closed PRs
- 🏆 GSSoC points tracker
- 🔗 Direct links to each PR on GitHub
- 🔒 Credentials stored locally in your browser — never sent anywhere except GitHub API
- ⚡ One-click refresh

---

## 🛠 Setup

### Step 1 — Generate a GitHub Token

1. Go to: [https://github.com/settings/tokens/new](https://github.com/settings/tokens/new)
2. Give it a name like `gssoc-tracker`
3. Select **only** these scopes:
   - ✅ `repo`
   - ✅ `read:user`
4. Click **Generate token** and copy it

> ⚠️ Save the token — GitHub shows it only once!

---

### Step 2 — Add your credentials to the extension

When you first open the extension, you'll see a setup screen asking for:

| Field | What to enter |
|-------|--------------|
| GitHub Username | Your GitHub username (e.g. `SANDHIYAPRIYADHARSHINI`) |
| GitHub Token | The token you generated above (starts with `ghp_...`) |

This is the equivalent of a `.env` file — you fill it in yourself, it's never hardcoded.

---

### Step 3 — Install the extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer Mode** (top right toggle)
3. Click **Load unpacked**
4. Select this folder (`gssoc-tracker/`)
5. The extension icon appears in your toolbar — click it!

---

## 📁 Project Structure

```
gssoc-tracker/
├── manifest.json     ← Extension config
├── popup.html        ← UI layout
├── popup.css         ← Styles
├── popup.js          ← All logic + GitHub API calls
├── icons/            ← Extension icons (add your own)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

---

## 🔐 Privacy

- Your token and username are stored in `chrome.storage.local` — only accessible by this extension on your machine
- The extension only calls `https://api.github.com` — no third-party servers
- You can log out anytime to clear all stored credentials

---

## 🎯 Points System

## Scoring Formula

Score = 50 (base) + (difficulty × quality multiplier) + type bonus
---

| What | Points |
|------|--------|
| Base (needs `gssoc:approved`) | +50 |
| `level:beginner` | +10 |
| `level:intermediate` | +25 |
| `level:advanced` | +45 |
| `quality:exceptional` | ×1.5 multiplier |
| `type:bug` / `type:docs` | +5 each |
| `type:feature` / `type:performance` | +10 each |
| `type:security` | +15 |

---

## 🤝 Contributing

Feel free to open issues or PRs to improve this tracker!

---

## 📄 License

MIT
