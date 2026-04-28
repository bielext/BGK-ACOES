const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder
} = require('discord.js');

require('dotenv').config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

// 🔥 CONFIG
const CANAL_STAFF = '1498465789408317580';

// 🔥 CARGOS DISPONÍVEIS
const CARGOS_PERMITIDOS = [
  { label: 'Morador', value: '1498173549939130515' },
  { label: 'Membro', value: '1498173549939130516' },
  { label: 'Elite', value: '1498506801405100186' },
  { label: 'Gerente', value: '1498173549939130517' },
  { label: 'Vice', value: '1498173549939130518' },
  { label: 'Líder', value: '1498173549939130519' }
];

const solicitacoesAtivas = new Set();

client.once('ready', () => {
  console.log(`✅ Logado como ${client.user.tag}`);
});

// ========================
client.on('interactionCreate', async (interaction) => {
  try {

    // ========================
    // 🔥 /painel-set
    // ========================
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'painel-set') {

        const embed = new EmbedBuilder()
          .setTitle('📋 Solicitar Set')
          .setDescription('Clique no botão abaixo para iniciar seu cadastro.')
          .setColor('#f1c40f')
          .setImage('https://media.discordapp.net/attachments/1498441095560823034/1498453509304225893/banner.png')
          .setFooter({ text: 'Sistema de Registro • BGK' })
          .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('abrir_form')
            .setLabel('Registrar-se')
            .setStyle(ButtonStyle.Primary)
        );

        return interaction.reply({
          embeds: [embed],
          components: [row]
        });
      }
    }

    // ========================
    // 🔥 ABRIR FORM
    // ========================
    if (interaction.isButton() && interaction.customId === 'abrir_form') {

      if (solicitacoesAtivas.has(interaction.user.id)) {
        return interaction.reply({
          content: '⚠️ Você já tem uma solicitação em andamento.',
          ephemeral: true
        });
      }

      const modal = new ModalBuilder()
        .setCustomId('formulario_set')
        .setTitle('Solicitar Set');

      const nome = new TextInputBuilder()
        .setCustomId('nome')
        .setLabel('Nome do Personagem')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const passaporte = new TextInputBuilder()
        .setCustomId('passaporte')
        .setLabel('Passaporte')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const telefone = new TextInputBuilder()
        .setCustomId('telefone')
        .setLabel('Telefone In Game')
        .setStyle(TextInputStyle.Short);

      modal.addComponents(
        new ActionRowBuilder().addComponents(nome),
        new ActionRowBuilder().addComponents(passaporte),
        new ActionRowBuilder().addComponents(telefone)
      );

      return interaction.showModal(modal);
    }

    // ========================
    // 🔥 ENVIO FORM
    // ========================
    if (interaction.isModalSubmit() && interaction.customId === 'formulario_set') {

      await interaction.deferReply({ ephemeral: true });

      solicitacoesAtivas.add(interaction.user.id);

      const nome = interaction.fields.getTextInputValue('nome');
      const passaporte = interaction.fields.getTextInputValue('passaporte');
      const telefone = interaction.fields.getTextInputValue('telefone') || 'Não informado';

      const embed = new EmbedBuilder()
        .setTitle('📥 Nova Solicitação')
        .setColor('#f1c40f')
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name: '👤 Usuário', value: `${interaction.user}`, inline: false },
          { name: '📛 Nome', value: nome, inline: true },
          { name: '🪪 Passaporte', value: passaporte, inline: true },
          { name: '📱 Telefone', value: telefone, inline: true }
        )
        .setTimestamp();

      const botoes = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`aprovar_${interaction.user.id}`)
          .setLabel('Aprovar')
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId(`reprovar_${interaction.user.id}`)
          .setLabel('Reprovar')
          .setStyle(ButtonStyle.Danger)
      );

      const canal = await client.channels.fetch(CANAL_STAFF);

      await canal.send({
        embeds: [embed],
        components: [botoes]
      });

      await interaction.editReply({
        content: '✅ Sua solicitação foi enviada para análise!'
      });
    }

    // ========================
    // 🔥 APROVAR → ABRE MENU
    // ========================
    if (interaction.isButton() && interaction.customId.startsWith('aprovar_')) {

      const userId = interaction.customId.split('_')[1];

      const menu = new StringSelectMenuBuilder()
        .setCustomId(`selectcargo_${userId}`)
        .setPlaceholder('Escolha o cargo')
        .addOptions(CARGOS_PERMITIDOS);

      const row = new ActionRowBuilder().addComponents(menu);

      return interaction.reply({
        content: '🎯 Selecione o cargo para o membro:',
        components: [row],
        ephemeral: true
      });
    }

    // ========================
    // 🔥 ESCOLHER CARGO
    // ========================
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('selectcargo_')) {

      await interaction.deferUpdate();

      const userId = interaction.customId.split('_')[1];
      const cargoId = interaction.values[0];

      const membro = await interaction.guild.members.fetch(userId);

      await membro.roles.add(cargoId);

      solicitacoesAtivas.delete(userId);

      try {
        await membro.send('✅ Você foi aprovado na facção!');
      } catch {}

      await interaction.editReply({
        content: '✅ Cargo aplicado com sucesso!',
        components: []
      });

      await interaction.message.edit({ components: [] });
    }

    // ========================
    // 🔥 REPROVAR
    // ========================
    if (interaction.isButton() && interaction.customId.startsWith('reprovar_')) {

      const userId = interaction.customId.split('_')[1];

      const modal = new ModalBuilder()
        .setCustomId(`modal_reprovar_${userId}`)
        .setTitle('Motivo da reprovação');

      const motivo = new TextInputBuilder()
        .setCustomId('motivo')
        .setLabel('Digite o motivo')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(motivo)
      );

      return interaction.showModal(modal);
    }

    // ========================
    // 🔥 CONFIRMAR REPROVAÇÃO
    // ========================
    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_reprovar_')) {

      await interaction.deferReply({ ephemeral: true });

      const userId = interaction.customId.split('_')[2];
      const motivo = interaction.fields.getTextInputValue('motivo');

      solicitacoesAtivas.delete(userId);

      const membro = await interaction.guild.members.fetch(userId);

      try {
        await membro.send(`❌ Sua solicitação foi recusada.\n\nMotivo: ${motivo}`);
      } catch {}

      await interaction.editReply({
        content: '❌ Usuário reprovado com sucesso!'
      });

      await interaction.message.edit({ components: [] });
    }

  } catch (err) {
    console.error('ERRO GERAL:', err);

    if (interaction && !interaction.replied && !interaction.deferred) {
      interaction.reply({
        content: '❌ Ocorreu um erro inesperado.',
        ephemeral: true
      }).catch(() => {});
    }
  }
});

const express = require("express");
const app = express();

app.get("/", (req, res) => {
  res.send("Bot está online!");
});

app.listen(3000, () => {
  console.log("Servidor web ativo!");
});

// 🔥 ANTI-CRASH
process.on('unhandledRejection', console.error);
process.on('uncaughtException', console.error);

// 🔥 LOGIN
client.login(process.env.TOKEN);