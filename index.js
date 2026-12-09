/**
 * CARTIER LES FLAMANTS - Setup complet serveur Discord FiveM + Bot
 * 
 * Installation:
 *   1. Installer Node.js 20+
 *   2. Ouvrir un terminal dans ce dossier
 *   3. npm install
 *   4. Remplir config.json (token, guildId, clientId, ownerId)
 *   5. npm run setup   -> crÃ©e les rÃ´les/salons/embeds
 *   6. npm start       -> lance le bot (welcome, tickets, commandes)
 *
 * PrÃ©requis bot Discord Developer Portal:
 *   - CrÃ©er une application: https://discord.com/developers/applications
 *   - Bot -> Reset Token -> copier dans config.json
 *   - Bot -> activer MESSAGE CONTENT INTENT + SERVER MEMBERS INTENT
 *   - OAuth2 -> URL Generator -> scopes: bot, applications.commands
 *   - Permissions bot: Administrator (ou gÃ©rer rÃ´les/salons/messages)
 *   - Inviter le bot sur le serveur avec l'URL gÃ©nÃ©rÃ©e
 */

const {
  Client,
  GatewayIntentBits,
  Partials,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder,
  REST,
  Routes,
  OverwriteType,
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, 'config.json');
let config = {};
if (fs.existsSync(configPath)) {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
}
config.fivem = config.fivem || {};

const TOKEN = process.env.DISCORD_TOKEN || config.token;
const GUILD_ID = process.env.GUILD_ID || config.guildId;
const CLIENT_ID = process.env.CLIENT_ID || config.clientId || '';
const OWNER_ID = process.env.OWNER_ID || config.ownerId || '';

const THEME = {
  pink: 0xff4fa3,
  gold: 0xd4af37,
  black: 0x0d0d0d,
  green: 0x2ecc71,
  red: 0xe74c3c,
  blue: 0x3498db,
  white: 0xf5f5f5,
};

const SERVER_NAME = (config.fivem && config.fivem.serverName) || 'Cartier Les Flamants';
const CONNECT_URL = (config.fivem && config.fivem.connectUrl) || 'fivem://connect/cfx.re/TONCODE';
const CFX_CODE = (config.fivem && config.fivem.cfxCode) || 'TONCODE';
const LOGO = (config.fivem && config.fivem.logo) || 'https://i.imgur.com/3ZQ3Z6F.png';
const BANNER = (config.fivem && config.fivem.banner) || LOGO;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function log(msg) {
  const t = new Date().toLocaleTimeString('fr-FR');
  console.log(`[${t}] ${msg}`);
}

function assertConfig() {
  const missing = [];
  if (!TOKEN || TOKEN.includes('MET_TON')) missing.push('token');
  if (missing.length) {
    console.error('Config incomplÃ¨te. Remplis config.json: ' + missing.join(', '));
    process.exit(1);
  }
}

async function resolveGuild(client) {
  let gid = GUILD_ID;
  if (!gid || gid === 'AUTO' || gid.includes('MET_L_ID')) {
    const guilds = [...client.guilds.cache.values()];
    if (guilds.length === 0) {
      throw new Error('Le bot n\'est dans aucun serveur. Invite-le d\'abord avec l\'URL OAuth2 (scope bot+applications.commands, permission Administrator).');
    }
    if (guilds.length === 1) {
      gid = guilds[0].id;
      log(`Guild auto-dÃ©tectÃ©: ${guilds[0].name} (${gid})`);
    } else {
      log('Le bot est sur plusieurs serveurs:');
      guilds.forEach(g => log(` - ${g.name} (${g.id})`));
      gid = guilds[0].id;
      log(`Utilisation du premier: ${gid} (mets le bon ID dans config.json pour cibler un autre).`);
    }
  }
  const guild = await client.guilds.fetch(gid);
  return guild;
}

// -------------------- ROLE DEFINITIONS --------------------
function roleDefs() {
  return [
    { key: 'patron', name: 'ðŸ‘‘ | Patron Cartier', color: 0xd4af37, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
    { key: 'souspatron', name: 'ðŸ’Ž | Sous-Patron', color: 0xffc857, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
        { key: 'grandgerant', name: '💎 | Grand Gérant', color: 0xE67E22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'gerant', name: '💼 | Gérant', color: 0xF1C40F, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
{ key: 'gerance', name: 'ðŸ›¡ï¸ | GÃ©rance Staff', color: 0xe74c3c, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'dev', name: 'âš™ï¸ | DÃ©veloppeur', color: 0x3498db, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.ManageWebhooks, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'ticketstaff', name: 'ðŸŽ« | Ticket Staff', color: 0xe67e22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'flamantroyal', name: 'ðŸ¦© | Flamant Royal', color: 0xff4fa3, hoist: true, mentionable: true, permissions: [] },
    { key: 'og', name: 'ðŸ”« | OG Cartier', color: 0xff2d8a, hoist: true, mentionable: true, permissions: [] },
    { key: 'grosbonnet', name: 'ðŸ’° | Gros Bonnet', color: 0xf1c40f, hoist: true, mentionable: true, permissions: [] },
    { key: 'soldat', name: 'ðŸŒ´ | Soldat Flamant', color: 0xff85c2, hoist: true, mentionable: false, permissions: [] },
        { key: 'guetteur', name: '👁️ | Guetteur', color: 0x3498DB, hoist: true, mentionable: false, permissions: [] },
    { key: 'charbonneur', name: '⛏️ | Charbonneur', color: 0x607D8B, hoist: true, mentionable: false, permissions: [] },
    { key: 'jobeur', name: '🔧 | Jobeur', color: 0x95A5A6, hoist: true, mentionable: false, permissions: [] },
{ key: 'membre', name: 'ðŸ©· | Membre Cartier', color: 0xffb3d9, hoist: true, mentionable: false, permissions: [] },
    { key: 'allies', name: 'ðŸ¤ | AlliÃ©s', color: 0x2ecc71, hoist: true, mentionable: false, permissions: [] },
    { key: 'whitelist', name: 'âœ… | Whitelist', color: 0x57f287, hoist: false, mentionable: false, permissions: [] },
    { key: 'citoyen', name: 'ðŸŽ­ | Citoyen', color: 0x95a5a6, hoist: false, mentionable: false, permissions: [] },
    { key: 'bots', name: 'ðŸ¤– | Bots', color: 0x7289da, hoist: false, mentionable: false, permissions: [] },
    { key: 'muted', name: 'ðŸ”‡ | Muted', color: 0x4a4a4a, hoist: false, mentionable: false, permissions: [] },
  ];
}

// -------------------- CHANNEL STRUCTURE --------------------
function channelStructure() {
  return [
    {
      name: '👋┃ACCUEIL',
      kind: 'category',
      children: [
        { name: '👋┃bienvenue', kind: 'text', topic: 'Bienvenue sur Cartier Les Flamants.' },
        { name: '📜┃règlement', kind: 'text', topic: 'Règlement du serveur.' },
        { name: '📢┃annonces', kind: 'text', topic: 'Annonces officielles.' },
        { name: '🎁┃giveaways', kind: 'text', topic: 'Giveaways et événements.' },
        { name: '🎭┃obtenir-rôles', kind: 'text', topic: 'Choisis tes rôles.' },
        { name: '🔗┃liens-utiles', kind: 'text', topic: 'Liens utiles Cartier / FiveM.' },
      ],
    },
    {
      name: '════『 🌴 FIVEM 』════',
      kind: 'category',
      children: [
        { name: '🔌┃connexion-fivem', kind: 'text', topic: 'Comment rejoindre le serveur FiveM.' },
        { name: '📋┃whitelist', kind: 'text', topic: 'Infos whitelist.' },
        { name: '📜┃règlement-rp', kind: 'text', topic: 'Règlement RP.' },
        { name: '🗺┃lore-cartier', kind: 'text', topic: 'Lore Cartier Les Flamants.' },
        { name: '📷┃screens-clips', kind: 'text', topic: 'Screenshots et clips.' },
        { name: '💡┃suggestions', kind: 'text', topic: 'Suggestions de la communauté.' },
      ],
    },
    {
      name: '════『 💬 COMMUNAUTÉ 』════',
      kind: 'category',
      children: [
        { name: '💬┃général', kind: 'text', topic: 'Discussion générale.' },
        { name: '🤖┃commandes-bot', kind: 'text', topic: 'Commandes du bot.' },
        { name: '📸┃media', kind: 'text', topic: 'Photos / médias.' },
        { name: '🎵┃musique', kind: 'text', topic: 'Partage ta musique.' },
      ],
    },
    {
      name: '════『 🦩 CARTIER PRIVÉ 』════',
      kind: 'category',
      children: [
        { name: '🦩┃cartier-chat', kind: 'text', topic: 'Chat privé Cartier.' },
        { name: '📦┃stocks-matos', kind: 'text', topic: 'Stocks et matériel.' },
        { name: '🌿┃récolte-traitement', kind: 'text', topic: 'Récolte et traitement.' },
        { name: '💰┃ventes-compta', kind: 'text', topic: 'Ventes et compta.' },
        { name: '🗓┃planning-op', kind: 'text', topic: 'Planning des opérations.' },
        { name: '📸┃preuves-op', kind: 'text', topic: 'Preuves OP.' },
      ],
    },
    {
      name: '════『 🔫 HAUT CARTIER 』════',
      kind: 'category',
      private: true,
      children: [
        { name: '🔫┃haut-commandement', kind: 'text', topic: 'Haut commandement.' },
        { name: '🧾┃dossiers-rp', kind: 'text', topic: 'Dossiers RP.' },
        { name: '🤝┃diplomatie', kind: 'text', topic: 'Diplomatie.' },
      ],
    },
    {
      name: '════『 🎙 VOCAL 』════',
      kind: 'category',
      children: [
        { name: '🔊┃Général', kind: 'voice' },
        { name: '🦩┃Cartier Lounge', kind: 'voice' },
        { name: '🔫┃Réunion OP', kind: 'voice' },
        { name: '👑┃Haut Commandement', kind: 'voice' },
        { name: '🎵┃Musique', kind: 'voice' },
        { name: '💤┃AFK', kind: 'voice' },
      ],
    },
    {
      name: '════『 🛡️ STAFF 』════',
      kind: 'category',
      children: [
        { name: '💬┃staff-chat', kind: 'text', topic: 'Chat staff.' },
        { name: '🎫┃tickets', kind: 'text', topic: 'Support tickets.' },
        { name: '📥┃logs', kind: 'text', topic: 'Logs du bot.' },
        { name: '📝┃dossiers-staff', kind: 'text', topic: 'Dossiers staff.' },
        { name: '🚨┃reports', kind: 'text', topic: 'Reports.' },
      ],
    },
  ];
}

function roleDefs() {
  return [
    { key: 'patron', name: 'ðŸ‘‘ | Patron Cartier', color: 0xd4af37, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
    { key: 'souspatron', name: 'ðŸ’Ž | Sous-Patron', color: 0xffc857, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
        { key: 'grandgerant', name: '💎 | Grand Gérant', color: 0xE67E22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'gerant', name: '💼 | Gérant', color: 0xF1C40F, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
{ key: 'gerance', name: 'ðŸ›¡ï¸ | GÃ©rance Staff', color: 0xe74c3c, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'dev', name: 'âš™ï¸ | DÃ©veloppeur', color: 0x3498db, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.ManageWebhooks, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'ticketstaff', name: 'ðŸŽ« | Ticket Staff', color: 0xe67e22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'flamantroyal', name: 'ðŸ¦© | Flamant Royal', color: 0xff4fa3, hoist: true, mentionable: true, permissions: [] },
    { key: 'og', name: 'ðŸ”« | OG Cartier', color: 0xff2d8a, hoist: true, mentionable: true, permissions: [] },
    { key: 'grosbonnet', name: 'ðŸ’° | Gros Bonnet', color: 0xf1c40f, hoist: true, mentionable: true, permissions: [] },
    { key: 'soldat', name: 'ðŸŒ´ | Soldat Flamant', color: 0xff85c2, hoist: true, mentionable: false, permissions: [] },
        { key: 'guetteur', name: '👁️ | Guetteur', color: 0x3498DB, hoist: true, mentionable: false, permissions: [] },
    { key: 'charbonneur', name: '⛏️ | Charbonneur', color: 0x607D8B, hoist: true, mentionable: false, permissions: [] },
    { key: 'jobeur', name: '🔧 | Jobeur', color: 0x95A5A6, hoist: true, mentionable: false, permissions: [] },
{ key: 'membre', name: 'ðŸ©· | Membre Cartier', color: 0xffb3d9, hoist: true, mentionable: false, permissions: [] },
    { key: 'allies', name: 'ðŸ¤ | AlliÃ©s', color: 0x2ecc71, hoist: true, mentionable: false, permissions: [] },
    { key: 'whitelist', name: 'âœ… | Whitelist', color: 0x57f287, hoist: false, mentionable: false, permissions: [] },
    { key: 'citoyen', name: 'ðŸŽ­ | Citoyen', color: 0x95a5a6, hoist: false, mentionable: false, permissions: [] },
    { key: 'bots', name: 'ðŸ¤– | Bots', color: 0x7289da, hoist: false, mentionable: false, permissions: [] },
    { key: 'muted', name: 'ðŸ”‡ | Muted', color: 0x4a4a4a, hoist: false, mentionable: false, permissions: [] },
  ];
}

// -------------------- CHANNEL STRUCTURE --------------------
function channelStructure() {
  return [
    {
      name: '📌┃INFORMATIONS',
      kind: 'category',
      children: [
        { name: '📜┃règlement', kind: 'text', topic: 'Règlement officiel du serveur Cartier Les Flamants.' },
        { name: '📢┃annonces', kind: 'text', topic: 'Annonces officielles du serveur.' },
        { name: '📊┃sondages', kind: 'text', topic: 'Sondages et votes de la communauté.' },
        { name: '🎁┃giveaways', kind: 'text', topic: 'Giveaways et événements.' },
        { name: '📸┃médias', kind: 'text', topic: 'Médias et contenus du serveur.' },
        { name: '👋┃bienvenue', kind: 'text', topic: 'Bienvenue aux nouveaux membres.' },
      ],
    },
    {
      name: '💬┃COMMUNAUTÉ',
      kind: 'category',
      children: [
        { name: '💬┃discussion', kind: 'text', topic: 'Discussion générale.' },
        { name: '🤖┃commandes-bot', kind: 'text', topic: 'Commandes bot.' },
        { name: '📷┃screens', kind: 'text', topic: 'Screenshots et clips.' },
        { name: '🔊┃Vocal Général', kind: 'voice' },
      ],
    },
    {
      name: '🌴┃CARTIER CARTEL',
      kind: 'category',
      children: [
        { name: '🌴┃discussion-cartel', kind: 'text', topic: 'Discussion interne cartel.' },
        { name: '📋┃organisation', kind: 'text', topic: 'Organisation du cartel.' },
        { name: '🎯┃missions', kind: 'text', topic: 'Missions et objectifs.' },
        { name: '🔊┃Vocal Cartel', kind: 'voice' },
      ],
    },
    {
      name: '🔒┃CARTIER PRIVÉ',
      kind: 'category',
      private: true,
      children: [
        { name: '🔒┃haut-cartel', kind: 'text', topic: 'Salon privé haut cartel.' },
        { name: '💼┃gérance', kind: 'text', topic: 'Gestion du serveur/cartel.' },
        { name: '🔊┃Vocal Privé', kind: 'voice' },
      ],
    },
    {
      name: '🎫┃STAFF & SUPPORT',
      kind: 'category',
      children: [
        { name: '🎫┃tickets', kind: 'text', topic: 'Ouvre un ticket ici.' },
        { name: '📥┃logs-bot', kind: 'text', topic: 'Logs du bot.' },
        { name: '👮┃staff-chat', kind: 'text', topic: 'Discussion staff.' },
      ],
    },
  ];
}

function roleDefs() {
  return [
    { key: 'patron', name: 'ðŸ‘‘ | Patron Cartier', color: 0xd4af37, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
    { key: 'souspatron', name: 'ðŸ’Ž | Sous-Patron', color: 0xffc857, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
        { key: 'grandgerant', name: '💎 | Grand Gérant', color: 0xE67E22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'gerant', name: '💼 | Gérant', color: 0xF1C40F, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
{ key: 'gerance', name: 'ðŸ›¡ï¸ | GÃ©rance Staff', color: 0xe74c3c, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'dev', name: 'âš™ï¸ | DÃ©veloppeur', color: 0x3498db, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.ManageWebhooks, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'ticketstaff', name: 'ðŸŽ« | Ticket Staff', color: 0xe67e22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'flamantroyal', name: 'ðŸ¦© | Flamant Royal', color: 0xff4fa3, hoist: true, mentionable: true, permissions: [] },
    { key: 'og', name: 'ðŸ”« | OG Cartier', color: 0xff2d8a, hoist: true, mentionable: true, permissions: [] },
    { key: 'grosbonnet', name: 'ðŸ’° | Gros Bonnet', color: 0xf1c40f, hoist: true, mentionable: true, permissions: [] },
    { key: 'soldat', name: 'ðŸŒ´ | Soldat Flamant', color: 0xff85c2, hoist: true, mentionable: false, permissions: [] },
        { key: 'guetteur', name: '👁️ | Guetteur', color: 0x3498DB, hoist: true, mentionable: false, permissions: [] },
    { key: 'charbonneur', name: '⛏️ | Charbonneur', color: 0x607D8B, hoist: true, mentionable: false, permissions: [] },
    { key: 'jobeur', name: '🔧 | Jobeur', color: 0x95A5A6, hoist: true, mentionable: false, permissions: [] },
{ key: 'membre', name: 'ðŸ©· | Membre Cartier', color: 0xffb3d9, hoist: true, mentionable: false, permissions: [] },
    { key: 'allies', name: 'ðŸ¤ | AlliÃ©s', color: 0x2ecc71, hoist: true, mentionable: false, permissions: [] },
    { key: 'whitelist', name: 'âœ… | Whitelist', color: 0x57f287, hoist: false, mentionable: false, permissions: [] },
    { key: 'citoyen', name: 'ðŸŽ­ | Citoyen', color: 0x95a5a6, hoist: false, mentionable: false, permissions: [] },
    { key: 'bots', name: 'ðŸ¤– | Bots', color: 0x7289da, hoist: false, mentionable: false, permissions: [] },
    { key: 'muted', name: 'ðŸ”‡ | Muted', color: 0x4a4a4a, hoist: false, mentionable: false, permissions: [] },
  ];
}

// -------------------- CHANNEL STRUCTURE --------------------
function channelStructure(roleIds, everyoneId) {
  const R = roleIds;
  const E = everyoneId;
  const denyView = [{ id: E, deny: [PermissionFlagsBits.ViewChannel] }];
  const publicRead = [
    { id: E, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] },
  ];
  const publicText = [
    { id: E, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
  ];
  const staffOnly = [
    { id: E, deny: [PermissionFlagsBits.ViewChannel] },
    { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.grandgerant, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.gerant, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.dev, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.ticketstaff, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
  ];
  const cartelOnly = [
    { id: E, deny: [PermissionFlagsBits.ViewChannel] },
    { id: R.guetteur, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.charbonneur, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.jobeur, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.soldat, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.grosbonnet, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.og, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.flamantroyal, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.grandgerant, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.gerant, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
  ];
  const highCartelOnly = [
    { id: E, deny: [PermissionFlagsBits.ViewChannel] },
    { id: R.grosbonnet, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.og, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.flamantroyal, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.grandgerant, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.gerant, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
  ];

  return [
    {
      category: 'â•â•â•â•ã€Ž ðŸ¦© BIENVENUE ã€â•â•â•â•',
      channels: [
        { name: 'ðŸ‘‹â”ƒbienvenue', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸ“œâ”ƒrÃ¨glement', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸ“¢â”ƒannonces', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸŽ‰â”ƒgiveaways', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸŽ­â”ƒobtenir-rÃ´les', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸ”—â”ƒliens-utiles', type: ChannelType.GuildText, overwrites: publicRead },
      ],
    },
    {
      category: 'â•â•â•â•ã€Ž ðŸŒ´ FIVEM ã€â•â•â•â•',
      channels: [
        { name: 'ðŸ”Œâ”ƒconnexion-fivem', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸ“‹â”ƒwhitelist', type: ChannelType.GuildText, overwrites: [
          { id: E, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] },
        ] },
        { name: 'ðŸ“â”ƒrÃ¨glement-rp', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸ—ºâ”ƒlore-cartier', type: ChannelType.GuildText, overwrites: publicRead },
        { name: 'ðŸ“¸â”ƒscreens-clips', type: ChannelType.GuildText, overwrites: publicText },
        { name: 'ðŸ’¡â”ƒsuggestions', type: ChannelType.GuildText, overwrites: publicText },
      ],
    },
    {
      category: 'â•â•â•â•ã€Ž ðŸ’¬ COMMUNAUTÃ‰ ã€â•â•â•â•',
      channels: [
        { name: 'ðŸ’¬â”ƒgÃ©nÃ©ral', type: ChannelType.GuildText, overwrites: publicText },
        { name: 'ðŸ¤–â”ƒcommandes-bot', type: ChannelType.GuildText, overwrites: publicText },
        { name: 'ðŸ–¼â”ƒmedia', type: ChannelType.GuildText, overwrites: publicText },
        { name: 'ðŸŽµâ”ƒmusique', type: ChannelType.GuildText, overwrites: publicText },
      ],
    },
    {
      category: 'â•â•â•â•ã€Ž ðŸ¦© CARTIER PRIVÃ‰ ã€â•â•â•â•',
      overwrites: cartelOnly,
      channels: [
        { name: 'ðŸ¦©â”ƒcartier-chat', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: 'ðŸ“¦â”ƒstocks-matos', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: 'ðŸŒ¿â”ƒrÃ©colte-traitement', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: 'ðŸ’°â”ƒventes-compta', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: 'ðŸ—“â”ƒplanning-op', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: 'ðŸ“¸â”ƒpreuves-op', type: ChannelType.GuildText, overwrites: cartelOnly },
      ],
    },
    {
      category: 'â•â•â•â•ã€Ž ðŸ”« HAUT CARTIER ã€â•â•â•â•',
      overwrites: highCartelOnly,
      channels: [
        { name: 'ðŸ”«â”ƒhaut-commandement', type: ChannelType.GuildText, overwrites: highCartelOnly },
        { name: 'ðŸ§¾â”ƒdossiers-rp', type: ChannelType.GuildText, overwrites: highCartelOnly },
        { name: 'ðŸ¤â”ƒdiplomatie', type: ChannelType.GuildText, overwrites: highCartelOnly },
      ],
    },
    {
      category: 'â•â•â•â•ã€Ž ðŸŽ™ VOCAL ã€â•â•â•â•',
      channels: [
        { name: 'ðŸ”Šâ”ƒGÃ©nÃ©ral', type: ChannelType.GuildVoice },
        { name: 'ðŸ¦©â”ƒCartier Lounge', type: ChannelType.GuildVoice, overwrites: cartelOnly },
        { name: 'ðŸ”«â”ƒRÃ©union OP', type: ChannelType.GuildVoice, overwrites: cartelOnly },
        { name: 'ðŸ‘‘â”ƒHaut Commandement', type: ChannelType.GuildVoice, overwrites: highCartelOnly },
        { name: 'ðŸŽµâ”ƒMusique', type: ChannelType.GuildVoice },
        { name: 'ðŸ’¤â”ƒAFK', type: ChannelType.GuildVoice },
      ],
    },
    {
      category: 'â•â•â•â•ã€Ž ðŸ›¡ STAFF ã€â•â•â•â•',
      overwrites: staffOnly,
      channels: [
        { name: 'ðŸ“Œâ”ƒstaff-chat', type: ChannelType.GuildText, overwrites: staffOnly },
        { name: 'ðŸŽ«â”ƒtickets', type: ChannelType.GuildText, overwrites: [
          { id: E, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] },
          { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
          { id: R.ticketstaff, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
          { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
          { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        ] },
        { name: 'ðŸ“â”ƒlogs', type: ChannelType.GuildText, overwrites: staffOnly },
        { name: 'ðŸ“â”ƒdossiers-staff', type: ChannelType.GuildText, overwrites: staffOnly },
        { name: 'ðŸš¨â”ƒreports', type: ChannelType.GuildText, overwrites: staffOnly },
      ],
    },
  ];
}

// -------------------- SETUP --------------------
async function setupGuild(guild) {
  log(`Setup du serveur: ${guild.name} (${guild.id})`);

  // 1) Roles
  log('CrÃ©ation des rÃ´les...');
  const roleIds = {};
  const defs = roleDefs().reverse(); // create from lowest to highest so position ends up right
  // But Discord positions are tricky; easier create in order then set positions.
  // We'll just create in given order (highest first in list) but create sequentially.
  const defsOrdered = roleDefs();
  // Create lowest first so highest ends up on top? Actually role position: higher = higher.
  // Easiest: create in reverse order.
  for (const def of [...defsOrdered].reverse()) {
    let role = guild.roles.cache.find(r => r.name === def.name);
    if (!role) {
      role = await guild.roles.create({
        name: def.name,
        color: def.color,
        hoist: def.hoist,
        mentionable: def.mentionable,
        permissions: def.permissions,
        reason: 'Setup Cartier Les Flamants',
      });
      log(`  + RÃ´le crÃ©Ã©: ${def.name}`);
      await sleep(350);
    } else {
      log(`  = RÃ´le existe: ${def.name}`);
    }
    roleIds[def.key] = role.id;
  }

  // Try to set positions (highest first)
  try {
    const posUpdates = [];
    let pos = defsOrdered.length + 5;
    for (const def of defsOrdered) {
      const role = guild.roles.cache.get(roleIds[def.key]);
      if (role) posUpdates.push({ role: role.id, position: pos-- });
    }
    await guild.roles.setPositions(posUpdates);
    log('  Positions des rÃ´les mises Ã  jour.');
  } catch (e) {
    log('  Positions rÃ´les: ignorÃ© (permissions/hiÃ©rarchie). ' + e.message);
  }

  // Ensure muted role denies sending
  try {
    const muted = guild.roles.cache.get(roleIds.muted);
    if (muted) {
      const applyMuted = async (ch) => {
        try {
          await ch.permissionOverwrites.edit(muted, {
            SendMessages: false,
            AddReactions: false,
            Speak: false,
            SendMessagesInThreads: false,
            CreatePublicThreads: false,
            CreatePrivateThreads: false,
          });
        } catch (_) {}
      };
      guild.channels.cache.forEach(ch => { if (ch.isTextBased() || ch.isVoiceBased()) applyMuted(ch); });
      log('  Permissions Muted appliquÃ©es (best effort).');
    }
  } catch (e) {
    log('  Muted perms: ' + e.message);
  }

  // 2) Channels
  log('CrÃ©ation des catÃ©gories et salons...');
  const everyoneId = guild.roles.everyone.id;
  const structure = channelStructure(roleIds, everyoneId);
  const channelMap = {};

  for (const section of structure) {
    let category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name === section.category);
    if (!category) {
      category = await guild.channels.create({
        name: section.category,
        type: ChannelType.GuildCategory,
        permissionOverwrites: section.overwrites || [],
        reason: 'Setup Cartier Les Flamants',
      });
      log(`  + CatÃ©gorie: ${section.category}`);
      await sleep(400);
    } else {
      log(`  = CatÃ©gorie existe: ${section.category}`);
    }

    for (const chDef of section.channels) {
      let ch = guild.channels.cache.find(c => c.parentId === category.id && c.name === chDef.name);
      if (!ch) {
        try {
          ch = await guild.channels.create({
            name: chDef.name,
            type: chDef.type,
            parent: category.id,
            permissionOverwrites: chDef.overwrites || [],
            reason: 'Setup Cartier Les Flamants',
          });
        } catch (permErr) {
          // Permission refusÃ©e sur les overwrites: on crÃ©e le salon sans overwrites puis on rÃ©essaie les permissions.
          log(`    ! Overwrites refusÃ©s pour ${chDef.name}, crÃ©ation sans permissions...`);
          ch = await guild.channels.create({
            name: chDef.name,
            type: chDef.type,
            parent: category.id,
            reason: 'Setup Cartier Les Flamants',
          });
          if (chDef.overwrites && chDef.overwrites.length) {
            for (const ow of chDef.overwrites) {
              try {
                const bits = {};
                for (const p of (ow.allow || [])) bits[String(p)] = true;
                for (const p of (ow.deny || [])) bits[String(p)] = false;
                await ch.permissionOverwrites.create(ow.id, bits);
              } catch (_) {}
            }
          }
        }
        log(`    + Salon: ${chDef.name}`);
        await sleep(350);
      } else {
        log(`    = Salon existe: ${chDef.name}`);
      }
      channelMap[chDef.name] = ch;
    }
  }

  // 3) Embeds
  log('Publication des embeds...');
  await postEmbeds(guild, channelMap, roleIds);

  // 4) Server settings
  try {
    await guild.setName(SERVER_NAME).catch(() => {});
  } catch (_) {}

  log('âœ… Setup terminÃ©.');
  return { roleIds, channelMap };
}

async function postEmbeds(guild, channelMap, roleIds) {
  const find = (name) => channelMap[name] || guild.channels.cache.find(c => c.name === name);

  // RÃ¨glement
  const reglement = find('ðŸ“œâ”ƒrÃ¨glement');
  if (reglement && reglement.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('ðŸ¦© RÃˆGLEMENT OFFICIEL â€” CARTIER LES FLAMANTS')
      .setThumbnail(BANNER)
      .setDescription(
        `Bienvenue sur **${SERVER_NAME}**.\n` +
        `Ici on respecte le luxe, la loyautÃ© et le quartier.\n\n` +
        `**1. Respect absolu**\n` +
        `Aucune insulte gratuite, harcÃ¨lement, racisme, homophobie ou propos haineux.\n\n` +
        `**2. Pas de spam / flood**\n` +
        `Pas de spam, pas de pub MP, pas de mention abusive.\n\n` +
        `**3. Contenu**\n` +
        `Pas de NSFW, pas de contenu gore, pas de dox.\n\n` +
        `**4. Staff**\n` +
        `Les dÃ©cisions du staff sont finales. Ouvre un ticket pour toute rÃ©clamation.\n\n` +
        `**5. RP / FiveM**\n` +
        `Respecte le rÃ¨glement RP. Pas de cheat, pas de mod menu, pas de troll HRP en scÃ¨ne.\n\n` +
        `**6. IdentitÃ© Cartier**\n` +
        `LoyautÃ©, discrÃ©tion, mentalitÃ©. On reprÃ©sente le cartel proprement.\n\n` +
        `**Sanctions:** avertissement â†’ mute â†’ kick â†’ ban (selon gravitÃ©).`
      )
      .setImage('https://i.imgur.com/8QfQ0yM.png')
      .setFooter({ text: `${SERVER_NAME} â€¢ Le rose, l'or, le pouvoir.` })
      .setTimestamp();
    await reglement.send({ embeds: [embed] }).catch(() => {});
  }

  // Bienvenue
  const bienvenue = find('ðŸ‘‹â”ƒbienvenue');
  if (bienvenue && bienvenue.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('ðŸ’Ž BIENVENUE CHEZ CARTIER LES FLAMANTS ðŸ’Ž')
      .setThumbnail(BANNER)
      .setDescription(
        `**${SERVER_NAME}** t'ouvre ses portes.\n\n` +
        `ðŸ¦© ThÃ¨me: **Cartier / Flamants / FiveM**\n` +
        `ðŸŒ´ Ambiance: luxe, rose, business, loyautÃ©\n\n` +
        `**Pour commencer :**\n` +
        `> 1. Lis <#${reglement ? reglement.id : 'rÃ¨glement'}>\n` +
        `> 2. Prends tes rÃ´les dans <#${(find('ðŸŽ­â”ƒobtenir-rÃ´les')||{}).id || 'roles'}>\n` +
        `> 3. Rejoins le serveur FiveM via <#${(find('ðŸ”Œâ”ƒconnexion-fivem')||{}).id || 'connexion'}>\n` +
        `> 4. Fais ta demande whitelist si besoin\n\n` +
        `**Le cartel te surveille. Fais honneur au flamant.**`
      )
      .setFooter({ text: `${SERVER_NAME}` })
      .setTimestamp();
    await bienvenue.send({ embeds: [embed] }).catch(() => {});
  }

  // Connexion FiveM
  const connexion = find('ðŸ”Œâ”ƒconnexion-fivem');
  if (connexion && connexion.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('ðŸŒ´ CONNEXION FIVEM â€” CARTIER LES FLAMANTS')
      .setDescription(
        `**Serveur:** ${SERVER_NAME}\n\n` +
        `**F8 connect:**\n\`\`\`\nconnect ${CFX_CODE}\n\`\`\`\n` +
        `**Lien direct:** ${CONNECT_URL}\n\n` +
        `**Checklist avant de te connecter :**\n` +
        `â€¢ FiveM Ã  jour\n` +
        `â€¢ Lis le rÃ¨glement RP\n` +
        `â€¢ Whitelist validÃ©e (si requise)\n` +
        `â€¢ Micro fonctionnel\n` +
        `â€¢ Nom RP propre\n\n` +
        `**En cas de problÃ¨me:** ouvre un ticket dans <#${(find('ðŸŽ«â”ƒtickets')||{}).id || 'tickets'}>`
      )
      .setFooter({ text: `CFX: ${CFX_CODE}` })
      .setTimestamp();
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Rejoindre FiveM').setStyle(ButtonStyle.Link).setURL(CONNECT_URL.startsWith('http') ? CONNECT_URL : 'https://cfx.re/join/' + CFX_CODE)
    );
    await connexion.send({ embeds: [embed], components: [row] }).catch(() => {});
  }

  // Lore
  const lore = find('ðŸ—ºâ”ƒlore-cartier');
  if (lore && lore.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('ðŸ¦© LORE â€” CARTIER LES FLAMANTS')
      .setDescription(
        `**Cartier Les Flamants** n'est pas un simple gang. C'est une marque, une famille, un empire.\n\n` +
        `NÃ©s dans le bÃ©ton chaud, les Flamants ont bÃ¢ti leur nom sur le style, la discrÃ©tion et le business.\n` +
        `Le rose pour la signature. L'or pour le pouvoir. Le flamant pour rappeler qu'on reste Ã©lÃ©gant mÃªme dans la rue.\n\n` +
        `**Valeurs:**\n` +
        `â€¢ LoyautÃ© envers la famille\n` +
        `â€¢ Silence sur les affaires\n` +
        `â€¢ Respect du territoire\n` +
        `â€¢ Argent propre en vitrine, sale en coulisse\n\n` +
        `**HiÃ©rarchie:**\n` +
        `ðŸ‘‘ Patron Cartier\n` +
        `ðŸ’Ž Sous-Patron\n` +
        `ðŸ¦© Flamant Royal\n` +
        `ðŸ”« OG Cartier\n` +
        `ðŸ’° Gros Bonnet\n` +
        `ðŸŒ´ Soldat Flamant\n` +
        `ðŸ©· Membre Cartier\n\n` +
        `*On ne rejoint pas Cartier. On le mÃ©rite.*`
      )
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await lore.send({ embeds: [embed] }).catch(() => {});
  }

  // RÃ¨glement RP
  const regRp = find('ðŸ“â”ƒrÃ¨glement-rp');
  if (regRp && regRp.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.black)
      .setTitle('ðŸ“• RÃˆGLEMENT RP â€” FIVE M')
      .setDescription(
        `**RÃ¨gles de base :**\n` +
        `â€¢ **No Fear RP** : tu dois craindre pour ta vie.\n` +
        `â€¢ **No Pain RP** : tu joues la douleur.\n` +
        `â€¢ **No MetaGaming** : pas d'infos hors RP.\n` +
        `â€¢ **No PowerGaming** : actions rÃ©alistes uniquement.\n` +
        `â€¢ **No FreeKill / FreePunch** : raison RP obligatoire.\n` +
        `â€¢ **No RevengeKill** : mort RP = pas de vengeance.\n` +
        `â€¢ **Respect New Life Rule (NLR)** : tu oublies la scÃ¨ne de ta mort.\n\n` +
        `**IllÃ©gal / Cartel :**\n` +
        `â€¢ Les scÃ¨nes doivent Ãªtre jouÃ©es proprement (nÃ©gociation, sommations, fairplay).\n` +
        `â€¢ Pas de win RP forcÃ©.\n` +
        `â€¢ Respecte les zones safe et les rÃ¨gles serveur.\n\n` +
        `**HRP :**\n` +
        `â€¢ Pas d'insulte HRP en scÃ¨ne.\n` +
        `â€¢ Un souci ? Termine la scÃ¨ne puis ticket staff.`
      )
      .setFooter({ text: `${SERVER_NAME} RP` })
      .setTimestamp();
    await regRp.send({ embeds: [embed] }).catch(() => {});
  }

  // Whitelist
  const wl = find('ðŸ“‹â”ƒwhitelist');
  if (wl && wl.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.green)
      .setTitle('âœ… WHITELIST â€” CANDIDATURE')
      .setDescription(
        `Pour rejoindre le serveur en whitelist, ouvre un ticket dans <#${(find('ðŸŽ«â”ƒtickets')||{}).id || 'tickets'}> avec le format :\n\n` +
        `\`\`\`\n` +
        `PrÃ©nom RP:\n` +
        `Ã‚ge IRL:\n` +
        `Ã‚ge RP:\n` +
        `ExpÃ©rience RP (heures/serveurs):\n` +
        `Histoire du personnage (5 lignes min):\n` +
        `Objectifs RP:\n` +
        `DisponibilitÃ©s:\n` +
        `\`\`\`\n` +
        `Le staff te rÃ©pondra rapidement.`
      )
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await wl.send({ embeds: [embed] }).catch(() => {});
  }

  // RÃ´les
  const rolesCh = find('ðŸŽ­â”ƒobtenir-rÃ´les');
  if (rolesCh && rolesCh.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('ðŸŽ­ RÃ”LES â€” CARTIER LES FLAMANTS')
      .setDescription(
        `Clique sur les boutons pour obtenir/retirer un rÃ´le.\n\n` +
        `ðŸ™ï¸ <@&${roleIds.citoyen}> â€” AccÃ¨s communautÃ©\n` +
        `ðŸ¤ <@&${roleIds.allies}> â€” AlliÃ© du cartel\n` +
        `*Les rÃ´les cartel/staff sont donnÃ©s par la hiÃ©rarchie.*\n\n` +
        `*Les rÃ´les cartel/staff sont donnÃ©s par la hiÃ©rarchie.*`
      )
      .setFooter({ text: SERVER_NAME });
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('role_citoyen').setLabel('Citoyen').setEmoji('ðŸ™ï¸').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('role_allies').setLabel('AlliÃ©').setEmoji('ðŸ¤').setStyle(ButtonStyle.Secondary),    );
    await rolesCh.send({ embeds: [embed], components: [row] }).catch(() => {});
  }

  // Ticket panel
  const tickets = find('ðŸŽ«â”ƒtickets');
  if (tickets && tickets.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('ðŸŽ« SUPPORT / TICKETS')
      .setDescription(
        `Besoin d'aide ? Ouvre un ticket.\n\n` +
        `**Types :**\n` +
        `â€¢ ðŸ“‹ Whitelist / Recrutement\n` +
        `â€¢ ðŸ›  Support technique\n` +
        `â€¢ ðŸš¨ Report joueur / scÃ¨ne\n` +
        `â€¢ ðŸ¤ Partenariat / Alliance\n\n` +
        `Clique sur le bouton ci-dessous, un salon privÃ© sera crÃ©Ã©.`
      )
      .setFooter({ text: `${SERVER_NAME} â€¢ Support` });
    const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_open').setLabel('Ouvrir un ticket').setEmoji('🎫').setStyle(ButtonStyle.Primary)
  );
    await tickets.send({ embeds: [embed], components: [row] }).catch(() => {});
  }

  // Liens utiles
  const liens = find('ðŸ”—â”ƒliens-utiles');
  if (liens && liens.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('ðŸ”— LIENS UTILES')
      .setDescription(
        `**FiveM:** ${CONNECT_URL}\n` +
        `**CFX:** https://cfx.re/join/${CFX_CODE}\n\n` +
        `**RÃ©seaux (Ã  modifier dans config/embeds):**\n` +
        `â€¢ TikTok: https://tiktok.com/@tonserveur\n` +
        `â€¢ YouTube: https://youtube.com/@tonserveur\n` +
        `â€¢ Instagram: https://instagram.com/tonserveur\n\n` +
        `*Demande au staff pour mettre les vrais liens.*`
      )
      .setFooter({ text: SERVER_NAME });
    await liens.send({ embeds: [embed] }).catch(() => {});
  }

  log('  Embeds publiÃ©s.');
}

// -------------------- BOT RUNTIME --------------------
// Setup mode: intents minimaux pour Ã©viter l'erreur "disallowed intents" si les intents privilÃ©giÃ©s ne sont pas activÃ©s.
const MODE = (process.env.MODE || process.argv[2] || 'bot').toLowerCase(); // setup | bot
const minimalIntents = [GatewayIntentBits.Guilds];
const fullIntents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.GuildVoiceStates,
  GatewayIntentBits.GuildModeration,
];

const client = new Client({
  intents: [...minimalIntents, GatewayIntentBits.GuildMessageReactions],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember, Partials.User, Partials.Reaction],
});



const repliedTicketMessages = new Set();

async function pollTicketAutoReplies() {
  try {
    const guild = await resolveGuild(client).catch(() => null);
    if (!guild) return;
    const channels = guild.channels.cache.filter(c => c.isTextBased() && c.name && c.name.startsWith('ticket-') && !c.name.startsWith('pris-'));
    for (const [, ch] of channels) {
      let messages;
      try { messages = await ch.messages.fetch({ limit: 10 }); } catch { continue; }
      const sorted = [...messages.values()].sort((a,b) => a.createdTimestamp - b.createdTimestamp);
      const last = sorted[sorted.length - 1];
      if (!last || last.author.bot) continue;
      if (repliedTicketMessages.has(last.id)) continue;

      const member = last.member || await guild.members.fetch(last.author.id).catch(() => null);
      const isStaffMsg = member && (member.permissions?.has(PermissionFlagsBits.ManageChannels) || member.roles?.cache?.some(r => r.name.includes('Gérance') || r.name.includes('Grand Gérant') || r.name.includes('Gérant') || r.name.includes('Ticket Staff') || r.name.includes('Patron')));
      if (isStaffMsg) { repliedTicketMessages.add(last.id); continue; }

      const roleIds = buildRoleIdMap(guild);
      const staffMention = roleIds.ticketstaff ? `<@&${roleIds.ticketstaff}>` : (roleIds.gerance ? `<@&${roleIds.gerance}>` : 'le staff');
      await last.reply({
        content: `👋 Merci pour ton message. Je suis le bot du support. Un membre du staff va prendre en charge ton ticket dès que possible (${staffMention}).\nEn attendant, donne un maximum de détails (ID, problème, preuves).`
      }).catch(() => {});
      repliedTicketMessages.add(last.id);
    }
  } catch (e) {
    // silencieux
  }
}

client.once('ready', async () => {
  log(`ConnectÃ© en tant que ${client.user.tag}`);
  client.user.setPresence({
    activities: [{ name: `${SERVER_NAME} | FiveM`, type: 3 }], // Watching
    status: 'online',
  });

  let targetGuild = null;
  try {
    targetGuild = await resolveGuild(client);
  } catch (e) {
    console.error('Erreur guild:', e.message);
    if (MODE === 'setup') process.exit(1);
  }

  try {
    if (targetGuild) await registerCommands(targetGuild.id);
  } catch (e) {
    log('Enregistrement commandes slash: ' + e.message);
  }

  setInterval(pollTicketAutoReplies, 15000);
  pollTicketAutoReplies().catch(() => {});

  if (MODE === 'setup') {
    try {
      if (!targetGuild) targetGuild = await resolveGuild(client);
      await setupGuild(targetGuild);
      log('Setup fini. Tu peux maintenant lancer: npm start');
    } catch (e) {
      console.error('Erreur setup:', e);
    } finally {
      setTimeout(() => process.exit(0), 1500);
    }
    return;
  }

  log('Bot en ligne. PrÃªt (welcome, tickets, commandes).');
});

async function registerCommands(guildId) {
  if (!CLIENT_ID || CLIENT_ID.includes('MET_L_ID')) {
    log('clientId manquant dans config.json: slash commands globalement ignorÃ©es (les boutons fonctionnent).');
    return;
  }
  const commands = [
    new SlashCommandBuilder().setName('ping').setDescription('VÃ©rifier si le bot est en ligne'),
    new SlashCommandBuilder().setName('setup').setDescription('Lancer le setup complet du serveur (admin)'),
    new SlashCommandBuilder().setName('ticketpanel').setDescription('Republier le panel tickets (admin)'),
    new SlashCommandBuilder().setName('say').setDescription('Faire parler le bot (admin)')
      .addStringOption(o => o.setName('message').setDescription('Message Ã  envoyer').setRequired(true)),
    new SlashCommandBuilder().setName('clear').setDescription('Supprimer des messages (admin)')
      .addIntegerOption(o => o.setName('nombre').setDescription('Nombre (1-100)').setRequired(true).setMinValue(1).setMaxValue(100)),
    new SlashCommandBuilder().setName('wl').setDescription('Donner le rÃ´le whitelist Ã  un membre (staff)')
      .addUserOption(o => o.setName('membre').setDescription('Membre Ã  whitelist').setRequired(true)),
  ].map(c => c.toJSON());

  const rest = new REST({ version: '10' }).setToken(TOKEN);
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, guildId), { body: commands });
  log('Slash commands enregistrÃ©es.');
}

// Welcome
async function ensureMembreCartier(member) {
  try {
    const role = member.guild.roles.cache.find(r => r.name.includes('Membre Cartier'));
    if (role && !member.roles.cache.has(role.id)) await member.roles.add(role, 'Autorole Membre Cartier').catch(() => {});
  } catch {}
}


// Règlement: réaction ✅ => rôle Membre Cartier
client.on('messageReactionAdd', async (reaction, user) => {
  try {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch().catch(() => null);
    if (reaction.message?.partial) await reaction.message.fetch().catch(() => null);
    const msg = reaction.message;
    if (!msg?.guild) return;
    const chName = (msg.channel?.name || '').toLowerCase();
    if (!chName.includes('règlement') && !chName.includes('reglement')) return;
    const emoji = reaction.emoji.name;
    if (emoji !== '✅' && emoji !== 'white_check_mark') return;
    const member = await msg.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;
    const role = msg.guild.roles.cache.find(r => r.name.includes('Membre Cartier'));
    if (role && !member.roles.cache.has(role.id)) {
      await member.roles.add(role, 'Validation règlement ✅');
      console.log('[reglement] role ajouté à', user.tag);
    }
  } catch (e) {
    console.error('reactionAdd error:', e.message);
  }
});

client.on('guildMemberAdd', async (member) => {
  try {
    const guild = member.guild;
    // Auto role membre cartier
    await ensureMembreCartier(member);
    const citoyen = guild.roles.cache.find(r => r.name.includes('Citoyen'));
    if (citoyen && !member.roles.cache.has(citoyen.id)) await member.roles.add(citoyen).catch(() => {});

    const ch = guild.channels.cache.find(c => c.name === 'ðŸ‘‹â”ƒbienvenue') || guild.systemChannel;
    if (!ch || !ch.isTextBased()) return;
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('ðŸ¦© Un nouveau Flamant arrive !')
      .setDescription(
        `Bienvenue ${member} sur **${SERVER_NAME}** !\n\n` +
        `Lis le rÃ¨glement, prends tes rÃ´les et prÃ©pare-toi Ã  reprÃ©senter Cartier.\n` +
        `Membres: **${guild.memberCount}**`
      )
      .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
      .setImage(BANNER)
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await ch.send({ content: `Bienvenue ${member} !`, embeds: [embed] }).catch(() => {});

    const logCh = guild.channels.cache.find(c => c.name === (config.logChannelName || 'ðŸ“â”ƒlogs'));
    if (logCh && logCh.isTextBased()) {
      await logCh.send(`âœ… **Join:** ${member.user.tag} (${member.id})`).catch(() => {});
    }
  } catch (e) {
    console.error('welcome error', e.message);
  }
});

client.on('guildMemberRemove', async (member) => {
  try {
    const logCh = member.guild.channels.cache.find(c => c.name === (config.logChannelName || 'ðŸ“â”ƒlogs'));
    if (logCh && logCh.isTextBased()) {
      await logCh.send(`âŒ **Leave:** ${member.user.tag} (${member.id})`).catch(() => {});
    }
  } catch (_) {}
});

// -------------------- INTERACTIONS --------------------
client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.member && interaction.guild) await ensureMembreCartier(interaction.member);
    if (interaction.isChatInputCommand()) {
      return handleSlash(interaction);
    }
    if (!interaction.isButton()) return;

    // Role buttons
    if (interaction.customId.startsWith('role_')) {
      const key = interaction.customId.replace('role_', '');
      const map = {
        citoyen: 'Citoyen',
        allies: 'Alliés',
      };
      const needle = map[key];
      if (!needle) return interaction.reply({ content: 'RÃ´le inconnu.', ephemeral: true });
      const role = interaction.guild.roles.cache.find(r => r.name.includes(needle));
      if (!role) return interaction.reply({ content: 'RÃ´le introuvable sur le serveur. Lance le setup.', ephemeral: true });
      const member = interaction.member;
      const has = member.roles.cache.has(role.id);
      if (has) {
        await member.roles.remove(role);
        return interaction.reply({ content: `âŒ RÃ´le retirÃ©: ${role.name}`, ephemeral: true });
      } else {
        await member.roles.add(role);
        return interaction.reply({ content: `âœ… RÃ´le ajoutÃ©: ${role.name}`, ephemeral: true });
      }
    }

    // Ticket open
    if (interaction.customId === 'ticket_open') {
      await handleTicketOpen(interaction);
      return;
    }

    // Ticket close
    if (interaction.customId === 'ticket_close') {
      await handleTicketClose(interaction);
      return;
    }
  } catch (e) {
    console.error('interaction error:', e);
    if (interaction.isRepliable()) {
      const msg = { content: 'Erreur: ' + e.message, ephemeral: true };
      if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
      else await interaction.reply(msg).catch(() => {});
    }
  }
});

async function handleSlash(interaction) {
  const name = interaction.commandName;
  if (name === 'ping') {
    return interaction.reply({ content: `ðŸ¦© Cartier bot en ligne. Latence: ${client.ws.ping}ms`, ephemeral: true });
  }

  const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) || interaction.user.id === OWNER_ID;

  if (name === 'setup') {
    if (!isAdmin) return interaction.reply({ content: 'Réservé admin.', ephemeral: true });
    await interaction.reply({ content: 'â³ Setup en cours... regarde la console du bot.', ephemeral: true });
    await setupGuild(interaction.guild);
    return;
  }

  if (name === 'ticketpanel') {
    if (!isAdmin) return interaction.reply({ content: 'Réservé admin.', ephemeral: true });
    const channelMap = {};
    interaction.guild.channels.cache.forEach(c => { channelMap[c.name] = c; });
    // Build roleIds map by name
    const roleIds = buildRoleIdMap(interaction.guild);
    await postEmbeds(interaction.guild, channelMap, roleIds); // reposts all; simple
    return interaction.reply({ content: '✅ Panels/embeds republiés.', ephemeral: true });
  }

  if (name === 'say') {
    if (!isAdmin) return interaction.reply({ content: 'Réservé admin.', ephemeral: true });
    const msg = interaction.options.getString('message', true);
    await interaction.channel.send({ content: msg });
    return interaction.reply({ content: '✅ Envoyé.', ephemeral: true });
  }

  if (name === 'clear') {
    if (!isAdmin) return interaction.reply({ content: 'Réservé admin.', ephemeral: true });
    const n = interaction.options.getInteger('nombre', true);
    await interaction.channel.bulkDelete(n, true);
    return interaction.reply({ content: `🧹 ${n} messages supprimés.`, ephemeral: true });
  }

  if (name === 'wl') {
    const isStaff = isAdmin || interaction.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Grand Gérant') || r.name.includes('Gérant') || r.name.includes('Ticket Staff'));
    if (!isStaff) return interaction.reply({ content: 'Réservé staff.', ephemeral: true });
    const user = interaction.options.getUser('membre', true);
    const member = await interaction.guild.members.fetch(user.id);
    const wlRole = interaction.guild.roles.cache.find(r => r.name.includes('Whitelist'));
    if (!wlRole) return interaction.reply({ content: 'Rôle Whitelist introuvable.', ephemeral: true });
    await member.roles.add(wlRole);
    return interaction.reply({ content: `✅ ${user} est maintenant whitelist (${wlRole}).` });
  }
}

function buildRoleIdMap(guild) {
  const map = {};
  const pairs = {
    patron: 'Patron Cartier',
    souspatron: 'Sous-Patron',
    gerance: 'Gérance Staff',
    dev: 'Développeur',
    ticketstaff: 'Ticket Staff',
    flamantroyal: 'Flamant Royal',
    og: 'OG Cartier',
    grosbonnet: 'Gros Bonnet',
    soldat: 'Soldat Flamant',
    membre: 'Membre Cartier',
    allies: 'Alliés',
    whitelist: 'Whitelist',
    citoyen: 'Citoyen',
    bots: 'Bots',
    muted: 'Muted',
  };
  for (const [k, needle] of Object.entries(pairs)) {
    const r = guild.roles.cache.find(x => x.name.includes(needle));
    if (r) map[k] = r.id;
  }
  return map;
}

async function handleWelcome(member) {
  try {
    const guild = member.guild;
    const ch = guild.channels.cache.find(c => c.name.includes('bienvenue'));
    if (!ch || !ch.isTextBased()) return;
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('👋 Bienvenue sur Cartier Les Flamants')
      .setDescription(
        `Bienvenue ${member} sur **${SERVER_NAME}** !\n\n` +
        `🌴 Passe lire le règlement et prends tes rôles.\n` +
        `🎮 Connecte-toi au serveur FiveM : **${FIVEM_URL}**\n\n` +
        `Bon jeu parmi nous.`
      )
      .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await ch.send({ content: `${member}`, embeds: [embed] });
  } catch (e) {
    console.error('Welcome error:', e.message);
  }
}

const ticketOpenLocks = new Set();

async function handleTicketOpen(interaction) {
  const guild = interaction.guild;
  const user = interaction.user;
  const lockKey = guild.id + ':' + user.id;
  if (ticketOpenLocks.has(lockKey)) {
    return interaction.reply({ content: '⏳ Ticket déjà en cours de création...', ephemeral: true }).catch(() => {});
  }
  ticketOpenLocks.add(lockKey);
  try {
  const safeName = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'membre';
  const existing = guild.channels.cache.find(c => c.name === `ticket-${safeName}` && c.parent && c.parent.name.includes('STAFF'));
  if (existing) {
    return interaction.reply({ content: `Tu as déjà un ticket : ${existing}`, ephemeral: true });
  }

  const parent = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.includes('STAFF'));
  const roleIds = buildRoleIdMap(guild);
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
  ];
  for (const k of ['grandgerant', 'gerant', 'gerance', 'ticketstaff', 'patron', 'souspatron', 'dev']) {
    if (roleIds[k]) overwrites.push({ id: roleIds[k], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
  }

  const ch = await guild.channels.create({
    name: `ticket-${safeName}`,
    type: ChannelType.GuildText,
    parent: parent ? parent.id : null,
    permissionOverwrites: overwrites,
    reason: `Ticket de ${user.tag}`,
  });

  const embed = new EmbedBuilder()
    .setColor(THEME.gold)
    .setTitle('🎫 Ticket ouvert')
    .setDescription(
      `Salut ${user}, explique ton besoin clairement.\n\n` +
      `**Merci d'indiquer :**\n` +
      `• Type de demande (whitelist / support / report / partenariat)\n` +
      `• Détails précis\n` +
      `• Preuves si besoin\n\n` +
      `Un membre du staff va te répondre.`
    )
    .setFooter({ text: SERVER_NAME })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_claim').setLabel('Prendre en charge').setEmoji('🛠️').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('ticket_close').setLabel('Fermer le ticket').setEmoji('🔒').setStyle(ButtonStyle.Danger)
  );

  await ch.send({ content: `👋 Salut ${user}, bienvenue dans ton ticket. Décris ton problème ici, un membre du staff va te répondre.` });
  await ch.send({ content: `<@&${roleIds.ticketstaff || roleIds.gerance || guild.roles.everyone.id}>`, embeds: [embed], components: [row] });
  await interaction.reply({ content: `✅ Ticket créé : ${ch}`, ephemeral: true });

  const logCh = guild.channels.cache.find(c => c.name.includes('logs'));
  if (logCh && logCh.isTextBased()) logCh.send(`🎫 Ticket ouvert par ${user.tag} -> ${ch}`).catch(() => {});
  } finally {
    ticketOpenLocks.delete(lockKey);
  }
}

async function handleTicketClaim(interaction) {
  const ch = interaction.channel;
  if (!ch || !ch.name.startsWith('ticket-')) {
    return interaction.reply({ content: 'Ce bouton doit être utilisé dans un ticket.', ephemeral: true });
  }
  const isStaff = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) ||
    interaction.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Grand Gérant') || r.name.includes('Gérant') || r.name.includes('Ticket Staff') || r.name.includes('Patron'));
  if (!isStaff) {
    return interaction.reply({ content: 'Seul le staff peut prendre en charge ce ticket.', ephemeral: true });
  }

  const claimedBy = interaction.user;
  const embed = new EmbedBuilder()
    .setColor(THEME.green)
    .setTitle('🛠️ Ticket pris en charge')
    .setDescription(`Ce ticket est pris en charge par ${claimedBy}.`)
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_claim').setLabel(`Pris en charge par ${claimedBy.username}`).setEmoji('✅').setStyle(ButtonStyle.Secondary).setDisabled(true),
    new ButtonBuilder().setCustomId('ticket_close').setLabel('Fermer le ticket').setEmoji('🔒').setStyle(ButtonStyle.Danger)
  );

  try {
    await interaction.update({ components: [row] });
    await ch.send({ embeds: [embed] });
  } catch {
    await interaction.reply({ embeds: [embed] }).catch(() => {});
  }

  try {
    const base = ch.name.replace(/^ticket-/, '').replace(/^pris-/, '').slice(0, 20);
    if (!ch.name.startsWith('pris-')) await ch.setName(`pris-${base}`).catch(() => {});
  } catch {}

  const logCh = interaction.guild.channels.cache.find(c => c.name.includes('logs'));
  if (logCh && logCh.isTextBased()) logCh.send(`🛠️ Ticket ${ch.name} pris en charge par ${claimedBy.tag}`).catch(() => {});
}

async function handleTicketClose(interaction) {
  const ch = interaction.channel;
  if (!ch || !ch.name.startsWith('ticket-')) {
    return interaction.reply({ content: 'Ce bouton doit être utilisé dans un ticket.', ephemeral: true });
  }
  const isStaff = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) ||
    interaction.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Grand Gérant') || r.name.includes('Gérant') || r.name.includes('Ticket Staff') || r.name.includes('Patron'));
  if (!isStaff) {
    return interaction.reply({ content: 'Seul le staff peut fermer ce ticket.', ephemeral: true });
  }
  await interaction.reply({ content: '🔒 Fermeture du ticket dans 3 secondes...' });
  const logCh = interaction.guild.channels.cache.find(c => c.name.includes('logs'));
  if (logCh && logCh.isTextBased()) logCh.send(`🔒 Ticket fermé : ${ch.name} par ${interaction.user.tag}`).catch(() => {});
  setTimeout(() => ch.delete('Ticket fermé').catch(() => {}), 3000);
}

// -------------------- PREFIX COMMANDS --------------------
client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot || !message.guild) return;


    const content = message.content.trim();
    if (!content.startsWith('!')) return;

    const args = content.slice(1).split(/\s+/);
    const cmd = (args.shift() || '').toLowerCase();
    const isAdmin = message.member.permissions.has(PermissionFlagsBits.Administrator) || message.author.id === OWNER_ID;
    const isStaff = isAdmin || message.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Grand Gérant') || r.name.includes('Gérant') || r.name.includes('Ticket Staff'));

    if (cmd === 'ping') {
      return message.reply(`ðŸ¦© Cartier bot en ligne. Latence: ${client.ws.ping}ms`);
    }

    if (cmd === 'setup') {
      if (!isAdmin) return message.reply('Réservé admin.');
      const m = await message.reply('â³ Setup en cours... regarde la console.');
      await setupGuild(message.guild);
      return m.edit('âœ… Setup terminÃ©.').catch(() => {});
    }

    if (cmd === 'say') {
      if (!isAdmin) return message.reply('Réservé admin.');
      const text = args.join(' ');
      if (!text) return message.reply('Usage: !say <message>');
      await message.channel.send(text);
      return message.delete().catch(() => {});
    }

    if (cmd === 'clear') {
      if (!isStaff) return message.reply('Réservé staff.');
      const n = parseInt(args[0], 10);
      if (!n || n < 1 || n > 100) return message.reply('Usage: !clear <1-100>');
      await message.channel.bulkDelete(n, true);
      const m = await message.channel.send(`🧹 ${n} messages supprimés.`);
      setTimeout(() => m.delete().catch(() => {}), 3000);
      return;
    }

    if (cmd === 'lock') {
      if (!isStaff) return message.reply('Réservé staff.');
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
      return message.reply('ðŸ”’ Salon verrouillÃ©.');
    }

    if (cmd === 'unlock') {
      if (!isStaff) return message.reply('Réservé staff.');
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
      return message.reply('ðŸ”“ Salon dÃ©verrouillÃ©.');
    }

    if (cmd === 'wl') {
      if (!isStaff) return message.reply('Réservé staff.');
      const member = message.mentions.members.first();
      if (!member) return message.reply('Usage: !wl @membre');
      const wlRole = message.guild.roles.cache.find(r => r.name.includes('Whitelist'));
      if (!wlRole) return message.reply('Rôle Whitelist introuvable.');
      await member.roles.add(wlRole);
      return message.reply(`âœ… ${member} whitelistÃ©.`);
    }

    if (cmd === 'help') {
      const embed = new EmbedBuilder()
        .setColor(THEME.pink)
        .setTitle('ðŸ¦© Commandes Cartier Bot')
        .setDescription(
          '**Membres**\n`!ping` â€” statut du bot\n\n' +
          '**Staff/Admin**\n' +
          '`!setup` â€” construit le serveur complet\n' +
          '`!say <message>` â€” faire parler le bot\n' +
          '`!clear <n>` â€” supprimer des messages\n' +
          '`!lock` / `!unlock` â€” verrouiller le salon\n' +
          '`!wl @membre` â€” donner whitelist\n\n' +
          '**Slash**\n`/ping` `/setup` `/ticketpanel` `/say` `/clear` `/wl`'
        )
        .setFooter({ text: SERVER_NAME });
      return message.reply({ embeds: [embed] });
    }
  } catch (e) {
    console.error('messageCreate error:', e);
  }
});

// -------------------- START --------------------
async function main() {
  assertConfig();
  log(`Mode: ${MODE}`);
  log('Connexion au bot...');
  await client.login(TOKEN);
}

main().catch((e) => {
  console.error('Erreur fatale:', e);
  process.exit(1);
});


