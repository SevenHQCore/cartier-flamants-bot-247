/**
 * CARTIER LES FLAMANTS - Setup complet serveur Discord FiveM + Bot
 * 
 * Installation:
 *   1. Installer Node.js 20+
 *   2. Ouvrir un terminal dans ce dossier
 *   3. npm install
 *   4. Remplir config.json (token, guildId, clientId, ownerId)
 *   5. npm run setup   -> crée les rôles/salons/embeds
 *   6. npm start       -> lance le bot (welcome, tickets, commandes)
 *
 * Prérequis bot Discord Developer Portal:
 *   - Créer une application: https://discord.com/developers/applications
 *   - Bot -> Reset Token -> copier dans config.json
 *   - Bot -> activer MESSAGE CONTENT INTENT + SERVER MEMBERS INTENT
 *   - OAuth2 -> URL Generator -> scopes: bot, applications.commands
 *   - Permissions bot: Administrator (ou gérer rôles/salons/messages)
 *   - Inviter le bot sur le serveur avec l'URL générée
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
    console.error('Config incomplète. Remplis config.json: ' + missing.join(', '));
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
      log(`Guild auto-détecté: ${guilds[0].name} (${gid})`);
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
    { key: 'patron', name: '👑 | Patron Cartier', color: 0xd4af37, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
    { key: 'souspatron', name: '💎 | Sous-Patron', color: 0xffc857, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.Administrator] },
    { key: 'gerance', name: '🛡️ | Gérance Staff', color: 0xe74c3c, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.KickMembers, PermissionFlagsBits.BanMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.ManageNicknames, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'dev', name: '⚙️ | Développeur', color: 0x3498db, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog, PermissionFlagsBits.ManageWebhooks, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'ticketstaff', name: '🎫 | Ticket Staff', color: 0xe67e22, hoist: true, mentionable: true, permissions: [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.SendMessages, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { key: 'flamantroyal', name: '🦩 | Flamant Royal', color: 0xff4fa3, hoist: true, mentionable: true, permissions: [] },
    { key: 'og', name: '🔫 | OG Cartier', color: 0xff2d8a, hoist: true, mentionable: true, permissions: [] },
    { key: 'grosbonnet', name: '💰 | Gros Bonnet', color: 0xf1c40f, hoist: true, mentionable: true, permissions: [] },
    { key: 'soldat', name: '🌴 | Soldat Flamant', color: 0xff85c2, hoist: true, mentionable: false, permissions: [] },
    { key: 'membre', name: '🩷 | Membre Cartier', color: 0xffb3d9, hoist: true, mentionable: false, permissions: [] },
    { key: 'allies', name: '🤝 | Alliés', color: 0x2ecc71, hoist: true, mentionable: false, permissions: [] },
    { key: 'whitelist', name: '✅ | Whitelist', color: 0x57f287, hoist: false, mentionable: false, permissions: [] },
    { key: 'citoyen', name: '🎭 | Citoyen', color: 0x95a5a6, hoist: false, mentionable: false, permissions: [] },
    { key: 'bots', name: '🤖 | Bots', color: 0x7289da, hoist: false, mentionable: false, permissions: [] },
    { key: 'muted', name: '🔇 | Muted', color: 0x4a4a4a, hoist: false, mentionable: false, permissions: [] },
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
    { id: R.dev, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: R.ticketstaff, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
  ];
  const cartelOnly = [
    { id: E, deny: [PermissionFlagsBits.ViewChannel] },
    { id: R.membre, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.soldat, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.grosbonnet, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.og, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.flamantroyal, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
  ];
  const highCartelOnly = [
    { id: E, deny: [PermissionFlagsBits.ViewChannel] },
    { id: R.grosbonnet, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.og, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.flamantroyal, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak] },
    { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
  ];

  return [
    {
      category: '════『 🦩 BIENVENUE 』════',
      channels: [
        { name: '👋┃bienvenue', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '📜┃règlement', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '📢┃annonces', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '🎉┃giveaways', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '🎭┃obtenir-rôles', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '🔗┃liens-utiles', type: ChannelType.GuildText, overwrites: publicRead },
      ],
    },
    {
      category: '════『 🌴 FIVEM 』════',
      channels: [
        { name: '🔌┃connexion-fivem', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '📋┃whitelist', type: ChannelType.GuildText, overwrites: [
          { id: E, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] },
        ] },
        { name: '📝┃règlement-rp', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '🗺┃lore-cartier', type: ChannelType.GuildText, overwrites: publicRead },
        { name: '📸┃screens-clips', type: ChannelType.GuildText, overwrites: publicText },
        { name: '💡┃suggestions', type: ChannelType.GuildText, overwrites: publicText },
      ],
    },
    {
      category: '════『 💬 COMMUNAUTÉ 』════',
      channels: [
        { name: '💬┃général', type: ChannelType.GuildText, overwrites: publicText },
        { name: '🤖┃commandes-bot', type: ChannelType.GuildText, overwrites: publicText },
        { name: '🖼┃media', type: ChannelType.GuildText, overwrites: publicText },
        { name: '🎵┃musique', type: ChannelType.GuildText, overwrites: publicText },
      ],
    },
    {
      category: '════『 🦩 CARTIER PRIVÉ 』════',
      overwrites: cartelOnly,
      channels: [
        { name: '🦩┃cartier-chat', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: '📦┃stocks-matos', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: '🌿┃récolte-traitement', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: '💰┃ventes-compta', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: '🗓┃planning-op', type: ChannelType.GuildText, overwrites: cartelOnly },
        { name: '📸┃preuves-op', type: ChannelType.GuildText, overwrites: cartelOnly },
      ],
    },
    {
      category: '════『 🔫 HAUT CARTIER 』════',
      overwrites: highCartelOnly,
      channels: [
        { name: '🔫┃haut-commandement', type: ChannelType.GuildText, overwrites: highCartelOnly },
        { name: '🧾┃dossiers-rp', type: ChannelType.GuildText, overwrites: highCartelOnly },
        { name: '🤝┃diplomatie', type: ChannelType.GuildText, overwrites: highCartelOnly },
      ],
    },
    {
      category: '════『 🎙 VOCAL 』════',
      channels: [
        { name: '🔊┃Général', type: ChannelType.GuildVoice },
        { name: '🦩┃Cartier Lounge', type: ChannelType.GuildVoice, overwrites: cartelOnly },
        { name: '🔫┃Réunion OP', type: ChannelType.GuildVoice, overwrites: cartelOnly },
        { name: '👑┃Haut Commandement', type: ChannelType.GuildVoice, overwrites: highCartelOnly },
        { name: '🎵┃Musique', type: ChannelType.GuildVoice },
        { name: '💤┃AFK', type: ChannelType.GuildVoice },
      ],
    },
    {
      category: '════『 🛡 STAFF 』════',
      overwrites: staffOnly,
      channels: [
        { name: '📌┃staff-chat', type: ChannelType.GuildText, overwrites: staffOnly },
        { name: '🎫┃tickets', type: ChannelType.GuildText, overwrites: [
          { id: E, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] },
          { id: R.gerance, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
          { id: R.ticketstaff, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
          { id: R.patron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
          { id: R.souspatron, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        ] },
        { name: '📁┃logs', type: ChannelType.GuildText, overwrites: staffOnly },
        { name: '📝┃dossiers-staff', type: ChannelType.GuildText, overwrites: staffOnly },
        { name: '🚨┃reports', type: ChannelType.GuildText, overwrites: staffOnly },
      ],
    },
  ];
}

// -------------------- SETUP --------------------
async function setupGuild(guild) {
  log(`Setup du serveur: ${guild.name} (${guild.id})`);

  // 1) Roles
  log('Création des rôles...');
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
      log(`  + Rôle créé: ${def.name}`);
      await sleep(350);
    } else {
      log(`  = Rôle existe: ${def.name}`);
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
    log('  Positions des rôles mises à jour.');
  } catch (e) {
    log('  Positions rôles: ignoré (permissions/hiérarchie). ' + e.message);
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
      log('  Permissions Muted appliquées (best effort).');
    }
  } catch (e) {
    log('  Muted perms: ' + e.message);
  }

  // 2) Channels
  log('Création des catégories et salons...');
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
      log(`  + Catégorie: ${section.category}`);
      await sleep(400);
    } else {
      log(`  = Catégorie existe: ${section.category}`);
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
          // Permission refusée sur les overwrites: on crée le salon sans overwrites puis on réessaie les permissions.
          log(`    ! Overwrites refusés pour ${chDef.name}, création sans permissions...`);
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

  log('✅ Setup terminé.');
  return { roleIds, channelMap };
}

async function postEmbeds(guild, channelMap, roleIds) {
  const find = (name) => channelMap[name] || guild.channels.cache.find(c => c.name === name);

  // Règlement
  const reglement = find('📜┃règlement');
  if (reglement && reglement.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('🦩 RÈGLEMENT OFFICIEL — CARTIER LES FLAMANTS')
      .setThumbnail(BANNER)
      .setDescription(
        `Bienvenue sur **${SERVER_NAME}**.\n` +
        `Ici on respecte le luxe, la loyauté et le quartier.\n\n` +
        `**1. Respect absolu**\n` +
        `Aucune insulte gratuite, harcèlement, racisme, homophobie ou propos haineux.\n\n` +
        `**2. Pas de spam / flood**\n` +
        `Pas de spam, pas de pub MP, pas de mention abusive.\n\n` +
        `**3. Contenu**\n` +
        `Pas de NSFW, pas de contenu gore, pas de dox.\n\n` +
        `**4. Staff**\n` +
        `Les décisions du staff sont finales. Ouvre un ticket pour toute réclamation.\n\n` +
        `**5. RP / FiveM**\n` +
        `Respecte le règlement RP. Pas de cheat, pas de mod menu, pas de troll HRP en scène.\n\n` +
        `**6. Identité Cartier**\n` +
        `Loyauté, discrétion, mentalité. On représente le cartel proprement.\n\n` +
        `**Sanctions:** avertissement → mute → kick → ban (selon gravité).`
      )
      .setImage('https://i.imgur.com/8QfQ0yM.png')
      .setFooter({ text: `${SERVER_NAME} • Le rose, l'or, le pouvoir.` })
      .setTimestamp();
    await reglement.send({ embeds: [embed] }).catch(() => {});
  }

  // Bienvenue
  const bienvenue = find('👋┃bienvenue');
  if (bienvenue && bienvenue.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('💎 BIENVENUE CHEZ CARTIER LES FLAMANTS 💎')
      .setThumbnail(BANNER)
      .setDescription(
        `**${SERVER_NAME}** t'ouvre ses portes.\n\n` +
        `🦩 Thème: **Cartier / Flamants / FiveM**\n` +
        `🌴 Ambiance: luxe, rose, business, loyauté\n\n` +
        `**Pour commencer :**\n` +
        `> 1. Lis <#${reglement ? reglement.id : 'règlement'}>\n` +
        `> 2. Prends tes rôles dans <#${(find('🎭┃obtenir-rôles')||{}).id || 'roles'}>\n` +
        `> 3. Rejoins le serveur FiveM via <#${(find('🔌┃connexion-fivem')||{}).id || 'connexion'}>\n` +
        `> 4. Fais ta demande whitelist si besoin\n\n` +
        `**Le cartel te surveille. Fais honneur au flamant.**`
      )
      .setFooter({ text: `${SERVER_NAME}` })
      .setTimestamp();
    await bienvenue.send({ embeds: [embed] }).catch(() => {});
  }

  // Connexion FiveM
  const connexion = find('🔌┃connexion-fivem');
  if (connexion && connexion.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('🌴 CONNEXION FIVEM — CARTIER LES FLAMANTS')
      .setDescription(
        `**Serveur:** ${SERVER_NAME}\n\n` +
        `**F8 connect:**\n\`\`\`\nconnect ${CFX_CODE}\n\`\`\`\n` +
        `**Lien direct:** ${CONNECT_URL}\n\n` +
        `**Checklist avant de te connecter :**\n` +
        `• FiveM à jour\n` +
        `• Lis le règlement RP\n` +
        `• Whitelist validée (si requise)\n` +
        `• Micro fonctionnel\n` +
        `• Nom RP propre\n\n` +
        `**En cas de problème:** ouvre un ticket dans <#${(find('🎫┃tickets')||{}).id || 'tickets'}>`
      )
      .setFooter({ text: `CFX: ${CFX_CODE}` })
      .setTimestamp();
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Rejoindre FiveM').setStyle(ButtonStyle.Link).setURL(CONNECT_URL.startsWith('http') ? CONNECT_URL : 'https://cfx.re/join/' + CFX_CODE)
    );
    await connexion.send({ embeds: [embed], components: [row] }).catch(() => {});
  }

  // Lore
  const lore = find('🗺┃lore-cartier');
  if (lore && lore.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('🦩 LORE — CARTIER LES FLAMANTS')
      .setDescription(
        `**Cartier Les Flamants** n'est pas un simple gang. C'est une marque, une famille, un empire.\n\n` +
        `Nés dans le béton chaud, les Flamants ont bâti leur nom sur le style, la discrétion et le business.\n` +
        `Le rose pour la signature. L'or pour le pouvoir. Le flamant pour rappeler qu'on reste élégant même dans la rue.\n\n` +
        `**Valeurs:**\n` +
        `• Loyauté envers la famille\n` +
        `• Silence sur les affaires\n` +
        `• Respect du territoire\n` +
        `• Argent propre en vitrine, sale en coulisse\n\n` +
        `**Hiérarchie:**\n` +
        `👑 Patron Cartier\n` +
        `💎 Sous-Patron\n` +
        `🦩 Flamant Royal\n` +
        `🔫 OG Cartier\n` +
        `💰 Gros Bonnet\n` +
        `🌴 Soldat Flamant\n` +
        `🩷 Membre Cartier\n\n` +
        `*On ne rejoint pas Cartier. On le mérite.*`
      )
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await lore.send({ embeds: [embed] }).catch(() => {});
  }

  // Règlement RP
  const regRp = find('📝┃règlement-rp');
  if (regRp && regRp.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.black)
      .setTitle('📕 RÈGLEMENT RP — FIVE M')
      .setDescription(
        `**Règles de base :**\n` +
        `• **No Fear RP** : tu dois craindre pour ta vie.\n` +
        `• **No Pain RP** : tu joues la douleur.\n` +
        `• **No MetaGaming** : pas d'infos hors RP.\n` +
        `• **No PowerGaming** : actions réalistes uniquement.\n` +
        `• **No FreeKill / FreePunch** : raison RP obligatoire.\n` +
        `• **No RevengeKill** : mort RP = pas de vengeance.\n` +
        `• **Respect New Life Rule (NLR)** : tu oublies la scène de ta mort.\n\n` +
        `**Illégal / Cartel :**\n` +
        `• Les scènes doivent être jouées proprement (négociation, sommations, fairplay).\n` +
        `• Pas de win RP forcé.\n` +
        `• Respecte les zones safe et les règles serveur.\n\n` +
        `**HRP :**\n` +
        `• Pas d'insulte HRP en scène.\n` +
        `• Un souci ? Termine la scène puis ticket staff.`
      )
      .setFooter({ text: `${SERVER_NAME} RP` })
      .setTimestamp();
    await regRp.send({ embeds: [embed] }).catch(() => {});
  }

  // Whitelist
  const wl = find('📋┃whitelist');
  if (wl && wl.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.green)
      .setTitle('✅ WHITELIST — CANDIDATURE')
      .setDescription(
        `Pour rejoindre le serveur en whitelist, ouvre un ticket dans <#${(find('🎫┃tickets')||{}).id || 'tickets'}> avec le format :\n\n` +
        `\`\`\`\n` +
        `Prénom RP:\n` +
        `Âge IRL:\n` +
        `Âge RP:\n` +
        `Expérience RP (heures/serveurs):\n` +
        `Histoire du personnage (5 lignes min):\n` +
        `Objectifs RP:\n` +
        `Disponibilités:\n` +
        `\`\`\`\n` +
        `Le staff te répondra rapidement.`
      )
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await wl.send({ embeds: [embed] }).catch(() => {});
  }

  // Rôles
  const rolesCh = find('🎭┃obtenir-rôles');
  if (rolesCh && rolesCh.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('🎭 RÔLES — CARTIER LES FLAMANTS')
      .setDescription(
        `Clique sur les boutons pour obtenir/retirer un rôle.\n\n` +
        `🏙️ <@&${roleIds.citoyen}> — Accès communauté\n` +
        `🤝 <@&${roleIds.allies}> — Allié du cartel\n` +
        `*Les rôles cartel/staff sont donnés par la hiérarchie.*\n\n` +
        `*Les rôles cartel/staff sont donnés par la hiérarchie.*`
      )
      .setFooter({ text: SERVER_NAME });
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('role_citoyen').setLabel('Citoyen').setEmoji('🏙️').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('role_allies').setLabel('Allié').setEmoji('🤝').setStyle(ButtonStyle.Secondary),    );
    await rolesCh.send({ embeds: [embed], components: [row] }).catch(() => {});
  }

  // Ticket panel
  const tickets = find('🎫┃tickets');
  if (tickets && tickets.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.gold)
      .setTitle('🎫 SUPPORT / TICKETS')
      .setDescription(
        `Besoin d'aide ? Ouvre un ticket.\n\n` +
        `**Types :**\n` +
        `• 📋 Whitelist / Recrutement\n` +
        `• 🛠 Support technique\n` +
        `• 🚨 Report joueur / scène\n` +
        `• 🤝 Partenariat / Alliance\n\n` +
        `Clique sur le bouton ci-dessous, un salon privé sera créé.`
      )
      .setFooter({ text: `${SERVER_NAME} • Support` });
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('ticket_open').setLabel('Ouvrir un ticket').setEmoji('🎫').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('ticket_close').setLabel('Fermer le ticket').setEmoji('🔒').setStyle(ButtonStyle.Danger),
    );
    await tickets.send({ embeds: [embed], components: [row] }).catch(() => {});
  }

  // Liens utiles
  const liens = find('🔗┃liens-utiles');
  if (liens && liens.isTextBased()) {
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('🔗 LIENS UTILES')
      .setDescription(
        `**FiveM:** ${CONNECT_URL}\n` +
        `**CFX:** https://cfx.re/join/${CFX_CODE}\n\n` +
        `**Réseaux (à modifier dans config/embeds):**\n` +
        `• TikTok: https://tiktok.com/@tonserveur\n` +
        `• YouTube: https://youtube.com/@tonserveur\n` +
        `• Instagram: https://instagram.com/tonserveur\n\n` +
        `*Demande au staff pour mettre les vrais liens.*`
      )
      .setFooter({ text: SERVER_NAME });
    await liens.send({ embeds: [embed] }).catch(() => {});
  }

  log('  Embeds publiés.');
}

// -------------------- BOT RUNTIME --------------------
// Setup mode: intents minimaux pour éviter l'erreur "disallowed intents" si les intents privilégiés ne sont pas activés.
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
  intents: minimalIntents,
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember, Partials.User],
});



client.once('ready', async () => {
  log(`Connecté en tant que ${client.user.tag}`);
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

  log('Bot en ligne. Prêt (welcome, tickets, commandes).');
});

async function registerCommands(guildId) {
  if (!CLIENT_ID || CLIENT_ID.includes('MET_L_ID')) {
    log('clientId manquant dans config.json: slash commands globalement ignorées (les boutons fonctionnent).');
    return;
  }
  const commands = [
    new SlashCommandBuilder().setName('ping').setDescription('Vérifier si le bot est en ligne'),
    new SlashCommandBuilder().setName('setup').setDescription('Lancer le setup complet du serveur (admin)'),
    new SlashCommandBuilder().setName('ticketpanel').setDescription('Republier le panel tickets (admin)'),
    new SlashCommandBuilder().setName('say').setDescription('Faire parler le bot (admin)')
      .addStringOption(o => o.setName('message').setDescription('Message à envoyer').setRequired(true)),
    new SlashCommandBuilder().setName('clear').setDescription('Supprimer des messages (admin)')
      .addIntegerOption(o => o.setName('nombre').setDescription('Nombre (1-100)').setRequired(true).setMinValue(1).setMaxValue(100)),
    new SlashCommandBuilder().setName('wl').setDescription('Donner le rôle whitelist à un membre (staff)')
      .addUserOption(o => o.setName('membre').setDescription('Membre à whitelist').setRequired(true)),
  ].map(c => c.toJSON());

  const rest = new REST({ version: '10' }).setToken(TOKEN);
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, guildId), { body: commands });
  log('Slash commands enregistrées.');
}

// Welcome
client.on('guildMemberAdd', async (member) => {
  try {
    const guild = member.guild;
    // Auto role citoyen
    const citoyen = guild.roles.cache.find(r => r.name.includes('Citoyen'));
    if (citoyen) await member.roles.add(citoyen).catch(() => {});

    const ch = guild.channels.cache.find(c => c.name === '👋┃bienvenue') || guild.systemChannel;
    if (!ch || !ch.isTextBased()) return;
    const embed = new EmbedBuilder()
      .setColor(THEME.pink)
      .setTitle('🦩 Un nouveau Flamant arrive !')
      .setDescription(
        `Bienvenue ${member} sur **${SERVER_NAME}** !\n\n` +
        `Lis le règlement, prends tes rôles et prépare-toi à représenter Cartier.\n` +
        `Membres: **${guild.memberCount}**`
      )
      .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
      .setImage(BANNER)
      .setFooter({ text: SERVER_NAME })
      .setTimestamp();
    await ch.send({ content: `Bienvenue ${member} !`, embeds: [embed] }).catch(() => {});

    const logCh = guild.channels.cache.find(c => c.name === (config.logChannelName || '📁┃logs'));
    if (logCh && logCh.isTextBased()) {
      await logCh.send(`✅ **Join:** ${member.user.tag} (${member.id})`).catch(() => {});
    }
  } catch (e) {
    console.error('welcome error', e.message);
  }
});

client.on('guildMemberRemove', async (member) => {
  try {
    const logCh = member.guild.channels.cache.find(c => c.name === (config.logChannelName || '📁┃logs'));
    if (logCh && logCh.isTextBased()) {
      await logCh.send(`❌ **Leave:** ${member.user.tag} (${member.id})`).catch(() => {});
    }
  } catch (_) {}
});

// -------------------- INTERACTIONS --------------------
client.on('interactionCreate', async (interaction) => {
  try {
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
      if (!needle) return interaction.reply({ content: 'Rôle inconnu.', ephemeral: true });
      const role = interaction.guild.roles.cache.find(r => r.name.includes(needle));
      if (!role) return interaction.reply({ content: 'Rôle introuvable sur le serveur. Lance le setup.', ephemeral: true });
      const member = interaction.member;
      const has = member.roles.cache.has(role.id);
      if (has) {
        await member.roles.remove(role);
        return interaction.reply({ content: `❌ Rôle retiré: ${role.name}`, ephemeral: true });
      } else {
        await member.roles.add(role);
        return interaction.reply({ content: `✅ Rôle ajouté: ${role.name}`, ephemeral: true });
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
    return interaction.reply({ content: `🦩 Cartier bot en ligne. Latence: ${client.ws.ping}ms`, ephemeral: true });
  }

  const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) || interaction.user.id === OWNER_ID;

  if (name === 'setup') {
    if (!isAdmin) return interaction.reply({ content: 'Réservé admin.', ephemeral: true });
    await interaction.reply({ content: '⏳ Setup en cours... regarde la console du bot.', ephemeral: true });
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
    const isStaff = isAdmin || interaction.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Ticket Staff'));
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

async function handleTicketOpen(interaction) {
  const guild = interaction.guild;
  const user = interaction.user;
  const existing = guild.channels.cache.find(c => c.name === `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)}` && c.parent && c.parent.name.includes('STAFF'));
  if (existing) {
    return interaction.reply({ content: `Tu as déjà un ticket: ${existing}`, ephemeral: true });
  }

  const parent = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.includes('STAFF'));
  const roleIds = buildRoleIdMap(guild);
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
  ];
  for (const k of ['gerance', 'ticketstaff', 'patron', 'souspatron', 'dev']) {
    if (roleIds[k]) overwrites.push({ id: roleIds[k], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
  }

  const safeName = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'membre';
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
    new ButtonBuilder().setCustomId('ticket_close').setLabel('Fermer le ticket').setEmoji('🔒').setStyle(ButtonStyle.Danger)
  );

  await ch.send({ content: `${user} <@&${roleIds.ticketstaff || roleIds.gerance || guild.roles.everyone.id}>`, embeds: [embed], components: [row] });
  await interaction.reply({ content: `✅ Ticket créé: ${ch}`, ephemeral: true });

  const logCh = guild.channels.cache.find(c => c.name === (config.logChannelName || '📁┃logs'));
  if (logCh && logCh.isTextBased()) logCh.send(`🎫 Ticket ouvert par ${user.tag} -> ${ch}`).catch(() => {});
}

async function handleTicketClose(interaction) {
  const ch = interaction.channel;
  if (!ch || !ch.name.startsWith('ticket-')) {
    return interaction.reply({ content: 'Ce bouton doit être utilisé dans un ticket.', ephemeral: true });
  }
  const isStaff = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) ||
    interaction.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Ticket Staff') || r.name.includes('Patron'));
  if (!isStaff) {
    return interaction.reply({ content: 'Seul le staff peut fermer ce ticket.', ephemeral: true });
  }
  await interaction.reply({ content: '🔒 Fermeture du ticket dans 3 secondes...' });
  const logCh = interaction.guild.channels.cache.find(c => c.name === (config.logChannelName || '📁┃logs'));
  if (logCh && logCh.isTextBased()) logCh.send(`🔒 Ticket fermé: ${ch.name} par ${interaction.user.tag}`).catch(() => {});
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
    const isStaff = isAdmin || message.member.roles.cache.some(r => r.name.includes('Gérance') || r.name.includes('Ticket Staff'));

    if (cmd === 'ping') {
      return message.reply(`🦩 Cartier bot en ligne. Latence: ${client.ws.ping}ms`);
    }

    if (cmd === 'setup') {
      if (!isAdmin) return message.reply('Réservé admin.');
      const m = await message.reply('⏳ Setup en cours... regarde la console.');
      await setupGuild(message.guild);
      return m.edit('✅ Setup terminé.').catch(() => {});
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
      return message.reply('🔒 Salon verrouillé.');
    }

    if (cmd === 'unlock') {
      if (!isStaff) return message.reply('Réservé staff.');
      await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
      return message.reply('🔓 Salon déverrouillé.');
    }

    if (cmd === 'wl') {
      if (!isStaff) return message.reply('Réservé staff.');
      const member = message.mentions.members.first();
      if (!member) return message.reply('Usage: !wl @membre');
      const wlRole = message.guild.roles.cache.find(r => r.name.includes('Whitelist'));
      if (!wlRole) return message.reply('Rôle Whitelist introuvable.');
      await member.roles.add(wlRole);
      return message.reply(`✅ ${member} whitelisté.`);
    }

    if (cmd === 'help') {
      const embed = new EmbedBuilder()
        .setColor(THEME.pink)
        .setTitle('🦩 Commandes Cartier Bot')
        .setDescription(
          '**Membres**\n`!ping` — statut du bot\n\n' +
          '**Staff/Admin**\n' +
          '`!setup` — construit le serveur complet\n' +
          '`!say <message>` — faire parler le bot\n' +
          '`!clear <n>` — supprimer des messages\n' +
          '`!lock` / `!unlock` — verrouiller le salon\n' +
          '`!wl @membre` — donner whitelist\n\n' +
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
