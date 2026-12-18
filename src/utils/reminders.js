const { BrandColors, createEmbed } = require("./embeds");

function startReminderScheduler(client, store, intervalMs = 15_000) {
  let running = false;

  const tick = async () => {
    if (running || !client.isReady()) return;
    running = true;
    try {
      const now = Date.now();
      const reminders = store.getReminders();
      const due = reminders.filter((r) => r.dueAt <= now);
      if (due.length === 0) return;

      const remaining = reminders.filter((r) => r.dueAt > now);
      store.saveReminders(remaining);

      for (const reminder of due) {
        try {
          const embed = createEmbed({
            color: BrandColors.GOLD,
            title: "⏰ Reminder!",
            description: reminder.message,
            footer: `Set ${new Date(reminder.createdAt).toLocaleString()}`,
          });

          const channel = await client.channels.fetch(reminder.channelId).catch(() => null);
          if (channel && channel.isTextBased()) {
            await channel.send({
              content: `<@${reminder.userId}>`,
              embeds: [embed],
            });
          } else {
            const user = await client.users.fetch(reminder.userId).catch(() => null);
            if (user) {
              await user.send({ embeds: [embed] }).catch(() => null);
            }
          }
        } catch (err) {
          console.error(`[Reminders] Failed to deliver reminder ${reminder.id}:`, err.message);
        }
      }
    } finally {
      running = false;
    }
  };

  const timer = setInterval(tick, intervalMs);
  timer.unref?.();
  return {
    stop: () => clearInterval(timer),
    tick,
  };
}

module.exports = { startReminderScheduler };
