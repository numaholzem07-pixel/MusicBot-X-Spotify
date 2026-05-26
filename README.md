# Discord Spotify Sync Bot

Dieser Bot verlinkt deinen Spotify-Account per OAuth und spielt im Discord-Voice-Channel den Track ab, der gerade bei dir in Spotify läuft.

Wichtig: Spotify erlaubt Bots keinen direkten Zugriff auf den echten Spotify-Audio-Stream. Der Bot liest deshalb nur deinen aktuell laufenden Track aus Spotify und sucht denselben Song mit `yt-dlp` auf YouTube, um ihn in Discord abzuspielen.

## Voraussetzungen

- Node.js 18 oder neuer
- Ein Discord Bot im [Discord Developer Portal](https://discord.com/developers/applications)
- Eine Spotify App im [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
- `yt-dlp` installiert und im Terminal verfügbar

Auf macOS kannst du `yt-dlp` zum Beispiel mit Homebrew installieren:

```bash
brew install yt-dlp
```

## Setup

1. Abhängigkeiten installieren:

```bash
npm install
```

2. `.env.example` zu `.env` kopieren und ausfüllen:

```bash
cp .env.example .env
```

3. In deiner Spotify App diese Redirect URI eintragen:

```text
http://localhost:3000/callback
```

Die Spotify App braucht diese Scopes:

```text
user-read-currently-playing user-read-playback-state user-read-email
```

4. Discord Slash Commands registrieren:

```bash
npm run register
```

5. Bot starten:

```bash
npm start
```

## Wispbyte / Pterodactyl Startup

Trage **nicht** alle Setup-Befehle in das Startup-Feld ein. Das Startup-Feld ist nur fuer den Befehl gedacht, der den Bot startet.

Richtiges Startup Command:

```bash
/usr/local/bin/node /home/container/index.js
```

Wenn dein Panel automatisch `npm install` ausfuehrt, musst du nichts Weiteres in das Startup-Feld schreiben. Die Slash Commands werden beim Start automatisch registriert.

Diese Befehle gehoeren nicht zusammen in eine Zeile im Startup-Feld:

```bash
npm install
cp .env.example .env
npm run register
npm start
brew install yt-dlp
```

## Discord Commands

- `/spotify link email:<deine-email>` gibt dir einen Link, um deinen Spotify Account zu verbinden.
- `/spotify join` lässt den Bot deinem aktuellen Voice-Channel beitreten.
- `/spotify sync` startet das Spiegeln deines aktuell laufenden Spotify-Tracks.
- `/spotify stop` stoppt die Wiedergabe.
- `/spotify leave` verlässt den Voice-Channel.
- `/spotify status` zeigt den Link-Status.
- `/spotify unlink` entfernt deine gespeicherten Spotify Tokens.

## Website Login

Wenn der Bot laeuft, oeffne deine `PUBLIC_BASE_URL` im Browser. Dort gibt es eine Login-Seite, auf der ein Nutzer diese Werte eintraegt:

- Discord User ID
- Spotify E-Mail
- Website-Passwort aus `WEBSITE_LOGIN_PASSWORD`

Danach wird der Nutzer zum offiziellen Spotify Login weitergeleitet. Die Website fragt niemals nach deinem Discord- oder Spotify-Passwort.
Nach erfolgreichem Spotify Login ruft Spotify deine `SPOTIFY_REDIRECT_URI` auf. Dort speichert der Bot die Spotify Tokens und verknuepft sie mit der Discord User ID.

Beispiel:

```text
http://deine-domain-oder-ip:3000/
```

Der direkte Login-Link mit vorausgefuellten Feldern funktioniert weiterhin:

```text
http://deine-domain-oder-ip:3000/?email=name@example.com&discordUserId=123456789012345678
```

Wenn der Link direkt aus Discord mit `/spotify link email:<deine-email>` erzeugt wird, wird dein Discord Account automatisch mit dieser E-Mail verknuepft.

Gespeichert werden:

- Spotify OAuth Tokens
- Spotify E-Mail
- Discord User ID
- Spotify Profil-ID und Anzeigename, falls Spotify diese liefert

Das Website-Passwort wird nur geprueft und nicht gespeichert.

Setze fuer den Login ausserdem einen langen geheimen Wert:

```env
STATE_SECRET=ein_sehr_langer_zufaelliger_text
```

Damit wird der Spotify Callback signiert, sodass der Bot sicher erkennt, fuer welche Discord User ID der offizielle Spotify Login gestartet wurde.

## Vercel Deployment

Vercel ist fuer die Login-Website geeignet, aber nicht fuer den dauerhaft laufenden Discord Voice Bot. Der Bot braucht einen persistenten Node-Prozess, Discord Gateway-Verbindungen, Voice-Verbindungen, `yt-dlp`, `ffmpeg` und dauerhaften Speicher fuer die Spotify Tokens. Vercel Functions starten nur fuer HTTP Requests und koennen diese Bot-Aufgaben nicht zuverlaessig dauerhaft ausfuehren.

Dieses Repository enthaelt deshalb eine eigene Vercel-Website unter `api/index.js`. Sie startet keinen Discord Bot und importiert keine Discord-Token-Konfiguration. Dadurch crasht die Website nicht wegen fehlender Bot-Variablen.

Empfohlenes Setup:

```text
Vercel = Login-Website
VPS / Wispbyte / Pterodactyl / anderer Node-Host = Callback-Server + Discord Bot
```

Vercel Environment Variablen:

```env
SPOTIFY_CLIENT_ID=deine_spotify_client_id
SPOTIFY_REDIRECT_URI=https://dein-bot-server.example.com/callback
STATE_SECRET=derselbe_lange_geheime_text_wie_auf_dem_bot_server
WEBSITE_LOGIN_PASSWORD=dein_website_passwort
```

Bot-Server Environment Variablen:

```env
DISCORD_TOKEN=dein_discord_bot_token
DISCORD_CLIENT_ID=deine_discord_application_id
DISCORD_GUILD_ID=deine_discord_server_id
SPOTIFY_CLIENT_ID=deine_spotify_client_id
SPOTIFY_CLIENT_SECRET=dein_spotify_client_secret
SPOTIFY_REDIRECT_URI=https://dein-bot-server.example.com/callback
PUBLIC_BASE_URL=https://deine-vercel-domain.vercel.app
STATE_SECRET=derselbe_lange_geheime_text_wie_auf_vercel
PORT=3000
DATA_DIR=data
```

Auf dem Bot-Server starte dann:

```bash
npm run bot-and-callback
```

In der Spotify Developer App muss exakt diese Redirect URI eingetragen sein:

```text
https://dein-bot-server.example.com/callback
```

Wenn du `/callback` direkt auf Vercel aufrufst, zeigt die Website absichtlich einen Hinweis. Vercel soll die Tokens nicht speichern, weil dieser Speicher nicht dauerhaft ist und dein Discord Bot sie dort nicht zuverlaessig lesen kann.

## Login und Result auf zwei Webservern

Du kannst die Login-Seite und die Spotify-Callback-/Result-Seite getrennt hosten.

### Webserver 1: Login-Seite

Startbefehl:

```bash
npm run login-site
```

Environment Variablen auf Webserver 1:

```env
SPOTIFY_CLIENT_ID=deine_spotify_client_id
SPOTIFY_REDIRECT_URI=https://callback-server.example.com/callback
STATE_SECRET=derselbe_lange_geheime_text_auf_beiden_servern
WEBSITE_LOGIN_PASSWORD=dein_website_passwort
PORT=3000
```

Dieser Server zeigt nur das Formular und leitet danach auf die offizielle Spotify Login Website weiter.

### Webserver 2: Callback und Result

Startbefehl:

```bash
npm run callback-site
```

Environment Variablen auf Webserver 2:

```env
SPOTIFY_CLIENT_ID=deine_spotify_client_id
SPOTIFY_CLIENT_SECRET=dein_spotify_client_secret
SPOTIFY_REDIRECT_URI=https://callback-server.example.com/callback
STATE_SECRET=derselbe_lange_geheime_text_auf_beiden_servern
PORT=3000
DATA_DIR=data
```

Dieser Server nimmt den Spotify Callback an, speichert die Spotify Tokens und zeigt die Erfolgs- oder Fehlerseite.

In der Spotify Developer App muss exakt diese Redirect URI eingetragen sein:

```text
https://callback-server.example.com/callback
```

Wichtig: Der Discord Bot muss die gespeicherten Dateien aus `DATA_DIR` lesen koennen. Wenn der Callback-Server nicht derselbe Server wie der Bot ist, brauchst du gemeinsamen Speicher oder eine Datenbank. Fuer einfache Setups ist am besten:

```text
Webserver 1 = Login-Seite
Webserver 2 = Callback-Seite und Discord Bot
```

Wenn dein Hoster nur einen Node-Prozess pro Server starten kann, nutze auf Webserver 2 das kombinierte Skript:

```bash
npm run bot-and-callback
```

Direkter Wispbyte Startup Command:

```bash
/usr/local/bin/node /home/container/src/bot-and-callback.js;
```

Environment Variablen fuer Webserver 2 mit Bot und Callback:

```env
DISCORD_TOKEN=dein_discord_bot_token
DISCORD_CLIENT_ID=deine_discord_application_id
DISCORD_GUILD_ID=deine_discord_server_id
SPOTIFY_CLIENT_ID=deine_spotify_client_id
SPOTIFY_CLIENT_SECRET=dein_spotify_client_secret
SPOTIFY_REDIRECT_URI=https://callback-server.example.com/callback
STATE_SECRET=derselbe_lange_geheime_text_auf_beiden_servern
PORT=3000
DATA_DIR=data
```

## Hinweise

## Bot und Login-Seite auf einem Server

Wenn Login-Seite, Spotify Callback und Discord Bot auf demselben Server laufen sollen, nutze dieses kombinierte Skript:

```bash
npm run bot-and-login-site
```

Direkter Wispbyte Startup Command:

```bash
/usr/local/bin/node /home/container/src/bot-and-login-site.js;
```

Environment Variablen dafuer:

```env
DISCORD_TOKEN=dein_discord_bot_token
DISCORD_CLIENT_ID=deine_discord_application_id
DISCORD_GUILD_ID=deine_discord_server_id
SPOTIFY_CLIENT_ID=deine_spotify_client_id
SPOTIFY_CLIENT_SECRET=dein_spotify_client_secret
SPOTIFY_REDIRECT_URI=https://deine-server-domain.example.com/callback
PUBLIC_BASE_URL=https://deine-server-domain.example.com
STATE_SECRET=ein_langer_geheimer_text
WEBSITE_LOGIN_PASSWORD=dein_website_passwort
PORT=3000
DATA_DIR=data
```

In der Spotify Developer App muss dieselbe Redirect URI stehen:

```text
https://deine-server-domain.example.com/callback
```

- Spotify muss bei dir aktiv ein Lied abspielen, sonst hat die API keinen Track zum Spiegeln.
- Wenn ein Song nicht gefunden wird, probiere einen eindeutigeren Track oder prüfe, ob `yt-dlp` aktuell ist.
- Für einen Bot auf einem Server brauchst du statt `localhost` eine öffentliche URL, z. B. über einen VPS oder Tunnel, und musst `PUBLIC_BASE_URL` sowie `SPOTIFY_REDIRECT_URI` entsprechend setzen.
#   M u s i c B o t - X - S p o t i f y  
 #   M u s i c B o t - X - S p o t i f y  
 #   M u s i c B o t - X - S p o t i f y  
 