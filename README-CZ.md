# THE BLACK LINE — Discord bot

Bot eviduje příchody a odchody členů FiveM frakce. Data ukládá lokálně do SQLite.

## Co umí
- `/panel` — BOSS pošle panel s tlačítky PŘÍCHOD a ODCHOD.
- `/sluzba` — přehled právě přítomných členů.
- `/historie clen:@uživatel` — posledních 10 dokončených služeb.
- `/statistiky` — žebříček podle celkového odslouženého času.
- `/reset clen:@uživatel` — BOSS smaže historii i případnou aktivní službu.
- `/vymazat clen:@uživatel` — BOSS smaže historii i případnou aktivní službu.

Příkazy `/panel`, `/reset` a `/vymazat` jsou omezené na Discord roli s přesným názvem `BOSS` (nezáleží na velikosti písmen). Ostatní příkazy může použít člen serveru.

## Instalace
1. Nainstaluj Node.js 20 nebo novější: https://nodejs.org/
2. V Discord Developer Portal vytvoř aplikaci a bota: https://discord.com/developers/applications
3. V části **Bot** zkopíruj token. Token nikomu neposílej.
4. V části **OAuth2 → URL Generator** vyber scopes `bot` a `applications.commands`. Oprávnění: `Send Messages`, `Embed Links`, `Use Slash Commands`, `Read Message History`. Pozvi bota na svůj server.
5. Zkopíruj `.env.example` na `.env` a vyplň:
   - `DISCORD_TOKEN` — token bota
   - `CLIENT_ID` — Application ID z General Information
   - `GUILD_ID` — ID tvého Discord serveru (zapni Developer Mode, pravým tlačítkem na server → Copy Server ID)
   - `LOG_CHANNEL_ID` — volitelné ID místnosti pro logy příchodů a odchodů
6. Na serveru vytvoř roli přesně `BOSS` a přiděl ji vedení.
7. Otevři terminál ve složce projektu a spusť:

```bash
npm install
npm run deploy
npm start
```

Bot musí zůstat spuštěný, aby tlačítka fungovala. Pro nepřetržitý provoz použij vlastní server/VPS nebo jiný důvěryhodný hosting.

## Důležité
- Nikdy nesdílej token bota ani soubor `.env`.
- SQLite databáze `the-black-line.sqlite` obsahuje evidenci. Pravidelně ji zálohuj.
- Reset a vymazání jsou nevratné; před použitím si ověř vybraného člena.
- Pokud bot nereaguje na tlačítka, ověř, že je online a má na kanálu oprávnění posílat zprávy a vkládat odkazy.
