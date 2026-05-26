
# 🎵 Discord Spotify Sync Bot

A Discord bot that connects your Spotify account via OAuth and mirrors your currently playing track into a Discord voice channel in real time.

---

## ⚙️ How it works

Spotify does **not allow bots to directly stream audio**.
Instead, this bot:

1. Reads your currently playing Spotify track via Spotify Web API
2. Searches the same song on YouTube
3. Plays the audio in a Discord voice channel using `yt-dlp` + audio streaming

---

## ✨ Features

* 🔗 Spotify OAuth account linking
* 🎧 Real-time “Now Playing” sync
* 🎶 YouTube audio playback in Discord voice channels
* 🌐 Web login system for account linking
* 🧠 Multi-user support (per Discord ID)
* 🔒 Secure token storage system
* ⚡ Slash commands integration

---

## 📦 Requirements

* Node.js **18+**
* Discord Bot → [https://discord.com/developers/applications](https://discord.com/developers/applications)
* Spotify App → [https://developer.spotify.com/dashboard](https://developer.spotify.com/dashboard)
* `yt-dlp` installed and available in PATH

### Install yt-dlp

**macOS (Homebrew):**

```bash
brew install yt-dlp
```

**Windows (recommended):**

```bash
winget install yt-dlp
```

---

## 🚀 Setup

### 1. Install dependencies

```bash
npm install
```

---

### 2. Environment setup

Copy `.env.example` → `.env`

```bash
cp .env.example .env
```

Fill in:

```env
DISCORD_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_GUILD_ID=

SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REDIRECT_URI=

PUBLIC_BASE_URL=
WEBSITE_LOGIN_PASSWORD=
STATE_SECRET=
```

---

### 3. Spotify Redirect URI

Set in Spotify Developer Dashboard:

```
http://localhost:3000/callback
```

Scopes required:

```
user-read-currently-playing user-read-playback-state user-read-email
```

---

### 4. Register Discord commands

```bash
npm run register
```

---

### 5. Start bot

```bash
npm start
```

---

## 💬 Discord Commands

| Command                       | Description                    |
| ----------------------------- | ------------------------------ |
| `/spotify link email:<email>` | Link Spotify account           |
| `/spotify join`               | Join voice channel             |
| `/spotify sync`               | Start syncing Spotify playback |
| `/spotify stop`               | Stop playback                  |
| `/spotify leave`              | Leave voice channel            |
| `/spotify status`             | Show account status            |
| `/spotify unlink`             | Disconnect Spotify account     |

---

## 🌐 Web Login System

Open your:

```
PUBLIC_BASE_URL
```

Users can:

* Enter Discord User ID
* Enter Spotify email
* Enter login password

Then they are redirected to Spotify OAuth login.

After authentication:

* Spotify returns via `SPOTIFY_REDIRECT_URI`
* Tokens are saved securely
* Linked to Discord user ID

### Example login URL:

```
https://your-domain.com/?email=user@example.com&discordUserId=123456789
```

---

## 🔐 Security Notes

* Spotify & Discord passwords are NEVER requested
* Only OAuth tokens are stored
* `.env` must NOT be pushed to GitHub
* Use `STATE_SECRET` for callback validation

---

## ☁️ Deployment

### ⚠️ Important Architecture Note

* Vercel → Web login only
* VPS / Render / Pterodactyl → Bot + Voice system

---

### 🟣 Recommended setup

| Service      | Role                       |
| ------------ | -------------------------- |
| Vercel       | Login website              |
| Render / VPS | Discord bot + Spotify sync |

---

### Vercel env

```env
SPOTIFY_CLIENT_ID=
SPOTIFY_REDIRECT_URI=
STATE_SECRET=
WEBSITE_LOGIN_PASSWORD=
```

---

### Bot server env

```env
DISCORD_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_GUILD_ID=

SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REDIRECT_URI=

PUBLIC_BASE_URL=
STATE_SECRET=
PORT=3000
```

---

## 🧠 Notes

* Spotify must be actively playing music
* If a song fails, YouTube search fallback is used
* `yt-dlp` must be up to date
* Use public URLs in production (not localhost)

---

## ⚠️ Disclaimer

This project is for educational purposes.
It does not stream Spotify audio directly but uses public audio sources (YouTube) as fallback playback.

