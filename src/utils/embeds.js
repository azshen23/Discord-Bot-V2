const { EmbedBuilder } = require("discord.js");

const BrandColors = {
  PRIMARY: 0x5865f2, // Discord Blurple
  SUCCESS: 0x57f287,
  WARNING: 0xfee75c,
  ERROR: 0xed4245,
  INFO: 0x00b0f4,
  FUN: 0xeb459e,
  GOLD: 0xf1c40f,
};

function createEmbed(options = {}) {
  const embed = new EmbedBuilder()
    .setColor(options.color ?? BrandColors.PRIMARY)
    .setTimestamp();

  if (options.title) embed.setTitle(options.title);
  if (options.description) embed.setDescription(options.description);
  if (options.footer) embed.setFooter(typeof options.footer === "string" ? { text: options.footer } : options.footer);
  if (options.thumbnail) embed.setThumbnail(options.thumbnail);
  if (options.fields) embed.addFields(options.fields);

  return embed;
}

function successEmbed(title, description) {
  return createEmbed({ color: BrandColors.SUCCESS, title: `✅ ${title}`, description });
}

function errorEmbed(title, description) {
  return createEmbed({ color: BrandColors.ERROR, title: `❌ ${title}`, description });
}

function warnEmbed(title, description) {
  return createEmbed({ color: BrandColors.WARNING, title: `⚠️ ${title}`, description });
}

function infoEmbed(title, description) {
  return createEmbed({ color: BrandColors.INFO, title, description });
}

module.exports = {
  BrandColors,
  createEmbed,
  successEmbed,
  errorEmbed,
  warnEmbed,
  infoEmbed,
};
