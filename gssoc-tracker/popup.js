// GSSoC PR Tracker - popup.js
// Credentials stored in chrome.storage.local — your browser only, never sent elsewhere.

const GSSOC_ORG_KEYWORDS = ["gssoc", "girlscript", "GSSoC"];

// ── Real GSSoC 2026 Points System ──
// Score = 50 (base, requires gssoc:approved) + difficulty points + quality multiplier
const DIFFICULTY_POINTS = {
  "level:beginner":     10,
  "level:intermediate": 25,
  "level:advanced":     45,
  "level:critical":     60,   // not officially listed, safe fallback
};

const QUALITY_MULTIPLIER = {
  "quality:clean":       1.0,
  "quality:exceptional": 1.5,
};

const TYPE_BONUS = {
  "type:bug":           5,
  "type:feature":       10,
  "type:docs":          5,
  "type:testing":       5,
  "type:security":      15,
  "type:performance":   10,
  "type:design":        5,
  "type:refactor":      5,
  "type:devops":        10,
  "type:accessibility": 5,
};

const BASE_POINTS = 50; // requires gssoc:approved label

// Calculate points for a single merged PR from its labels
function calcPoints(labels) {
  const labelNames = labels.map(l => l.name.toLowerCase());

  // Must have gssoc:approved to count
  const isApproved = labelNames.includes("gssoc:approved");
  if (!isApproved) return 0;

  // Difficulty
  let difficulty = 0;
  for (const [label, pts] of Object.entries(DIFFICULTY_POINTS)) {
    if (labelNames.includes(label)) { difficulty = pts; break; }
  }

  // Quality multiplier
  let multiplier = 1.0;
  for (const [label, mult] of Object.entries(QUALITY_MULTIPLIER)) {
    if (labelNames.includes(label)) { multiplier = mult; break; }
  }

  // Type bonus (stackable)
  let typeBonus = 0;
  for (const [label, bonus] of Object.entries(TYPE_BONUS)) {
    if (labelNames.includes(label)) typeBonus += bonus;
  }

  return Math.round(BASE_POINTS + (difficulty * multiplier) + typeBonus);
}

// ── DOM refs ──
const setupScreen   = document.getElementById("setup-screen");
const mainScreen    = document.getElementById("main-screen");
const usernameInput = document.getElementById("username-input");
const tokenInput    = document.getElementById("token-input");
const saveBtn       = document.getElementById("save-btn");
const toggleBtn     = document.getElementById("toggle-token");
const refreshBtn    = document.getElementById("refresh-btn");
const logoutBtn     = document.getElementById("logout-btn");
const avatarEl      = document.getElementById("avatar");
const displayName   = document.getElementById("display-name");
const totalPoints   = document.getElementById("total-points");
const countOpen     = document.getElementById("count-open");
const countMerged   = document.getElementById("count-merged");
const countClosed   = document.getElementById("count-closed");
const countTotal    = document.getElementById("count-total");
const loadingEl     = document.getElementById("loading");
const errorEl       = document.getElementById("error-msg");
const prList        = document.getElementById("pr-list");

// ── Toggle token visibility ──
toggleBtn.addEventListener("click", () => {
  tokenInput.type = tokenInput.type === "password" ? "text" : "password";
});

// ── Save credentials ──
saveBtn.addEventListener("click", () => {
  const username = usernameInput.value.trim();
  const token    = tokenInput.value.trim();
  if (!username || !token) {
    alert("Please enter both your GitHub username and token.");
    return;
  }
  chrome.storage.local.set({ gh_username: username, gh_token: token }, () => {
    showMainScreen(username, token);
  });
});

// ── Logout ──
logoutBtn.addEventListener("click", () => {
  chrome.storage.local.remove(["gh_username", "gh_token"], () => {
    mainScreen.classList.add("hidden");
    setupScreen.classList.remove("hidden");
    usernameInput.value = "";
    tokenInput.value    = "";
  });
});

// ── Refresh ──
refreshBtn.addEventListener("click", () => {
  chrome.storage.local.get(["gh_username", "gh_token"], ({ gh_username, gh_token }) => {
    if (gh_username && gh_token) loadPRs(gh_username, gh_token);
  });
});

// ── On popup open ──
chrome.storage.local.get(["gh_username", "gh_token"], ({ gh_username, gh_token }) => {
  if (gh_username && gh_token) showMainScreen(gh_username, gh_token);
});

function showMainScreen(username, token) {
  setupScreen.classList.add("hidden");
  mainScreen.classList.remove("hidden");
  loadUserProfile(username, token);
  loadPRs(username, token);
}

// ── Load GitHub profile ──
async function loadUserProfile(username, token) {
  try {
    const res = await ghFetch(`https://api.github.com/users/${username}`, token);
    if (res.ok) {
      const user = await res.json();
      avatarEl.src = user.avatar_url;
      displayName.textContent = user.login;
    }
  } catch (e) {
    displayName.textContent = username;
  }
}

// ── Load PRs ──
async function loadPRs(username, token) {
  showLoading(true);
  hideError();
  prList.innerHTML = "";

  try {
    const query = `type:pr author:${username}`;
    const url   = `https://api.github.com/search/issues?q=${encodeURIComponent(query)}&per_page=50&sort=updated&order=desc`;
    const res   = await ghFetch(url, token);

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || `GitHub API error ${res.status}`);
    }

    const data = await res.json();
    const prs  = data.items || [];

    // Filter for GSSoC repos; fall back to all if none match
    const gssocPRs   = prs.filter(pr =>
      GSSOC_ORG_KEYWORDS.some(kw =>
        pr.repository_url?.toLowerCase().includes(kw.toLowerCase()) ||
        pr.html_url?.toLowerCase().includes(kw.toLowerCase())
      )
    );
    const displayPRs = gssocPRs.length > 0 ? gssocPRs : prs;

    // ── Stats ──
    const open   = displayPRs.filter(p => p.state === "open").length;
    const merged = displayPRs.filter(p => p.pull_request?.merged_at).length;
    const closed = displayPRs.filter(p => p.state === "closed" && !p.pull_request?.merged_at).length;
    const total  = displayPRs.length;

    // ── Points: only count merged PRs with gssoc:approved label ──
    let points = 0;
    displayPRs.forEach(pr => {
      if (pr.pull_request?.merged_at && pr.labels) {
        points += calcPoints(pr.labels);
      }
    });

    countOpen.textContent   = open;
    countMerged.textContent = merged;
    countClosed.textContent = closed;
    countTotal.textContent  = total;
    animateNumber(totalPoints, points);

    // ── Render PR list ──
    if (displayPRs.length === 0) {
      prList.innerHTML = `<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">No pull requests found.<br>Make sure your username is correct.</div>`;
    } else {
      displayPRs.slice(0, 20).forEach(pr => {
        const isMerged  = !!pr.pull_request?.merged_at;
        const status    = isMerged ? "merged" : pr.state;
        const repoName  = pr.repository_url?.split("/").slice(-2).join("/") || "";
        const prPoints  = isMerged && pr.labels ? calcPoints(pr.labels) : 0;
        const hasApproved = pr.labels?.some(l => l.name.toLowerCase() === "gssoc:approved");

        // Difficulty label display
        const diffLabel = pr.labels?.find(l => l.name.toLowerCase().startsWith("level:"));
        const diffText  = diffLabel ? diffLabel.name.split(":")[1] : null;

        const item = document.createElement("a");
        item.className = "pr-item";
        item.href      = pr.html_url;
        item.target    = "_blank";
        item.rel       = "noopener noreferrer";

        item.innerHTML = `
          <div class="pr-dot dot-${status}"></div>
          <div class="pr-info">
            <div class="pr-title">${escapeHtml(pr.title)}</div>
            <div class="pr-meta">
              <span class="pr-repo">${escapeHtml(repoName)}</span> · #${pr.number} · ${timeAgo(pr.updated_at)}
              ${diffText ? `<span class="pr-level">${diffText}</span>` : ""}
              ${!hasApproved && isMerged ? `<span class="pr-no-approve">no gssoc:approved</span>` : ""}
            </div>
          </div>
          <div class="pr-right">
            <span class="pr-badge badge-${status}">${status}</span>
            ${prPoints > 0 ? `<span class="pr-pts">+${prPoints}pts</span>` : ""}
          </div>
        `;

        prList.appendChild(item);
      });
    }

  } catch (err) {
    showError(`Error: ${err.message}\n\nCheck your token has "repo" and "read:user" scope.`);
  } finally {
    showLoading(false);
  }
}

// ── GitHub fetch helper ──
function ghFetch(url, token) {
  return fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    }
  });
}

function animateNumber(el, target) {
  let current = 0;
  const step  = Math.max(1, Math.ceil(target / 40));
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 25);
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60)    return "just now";
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showLoading(show) { loadingEl.classList.toggle("hidden", !show); }
function showError(msg)    { errorEl.textContent = msg; errorEl.classList.remove("hidden"); }
function hideError()       { errorEl.classList.add("hidden"); }
