# Bot Discord 24/7 - Cartier Les Flamants

Bot Discord pour le serveur FiveM **Cartier Les Flamants**.

## Fonctionnement cloud

Le bot tourne sur **GitHub Actions**, sans PC allumé. Le workflow se relance automatiquement toutes les ~5 h 40 avant la limite GitHub, avec un cron de secours toutes les 6 h.

Le token Discord n'est **pas** dans le code : il est stocké dans les secrets du dépôt (`DISCORD_TOKEN`, `GUILD_ID`, `CLIENT_ID`, `OWNER_ID`).

## Connexion FiveM

`connect cfx.re/join/6mmrg7d`

## Commandes

- `/ping`
- `/ticketpanel`
- `/say`
- `/clear`
- `/wl`

## Lancer en local (optionnel)

```bash
npm ci
npm start
```

Créer un `config.json` à partir de `config.example.json` avec les vraies valeurs.
