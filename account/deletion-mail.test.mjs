import test from 'node:test';
import assert from 'node:assert/strict';
import { configuredMail, deletionMail } from './deletion-mail.mjs';
test('SMTP requires explicit settings and sends a single plain-text notice in ES, EN or PT', async () => {
  assert.throws(() => configuredMail({}));
  const sent = [];
  const transport = {
    sendMail: async (options) => {
      sent.push(options);
      return { accepted: [options.to.address] };
    },
  };
  const notify = deletionMail(transport, 'from@example.test');
  for (const [locale, expected] of [
    ['es', 'eliminar tu cuenta'],
    ['en', 'delete your'],
    ['pt', 'excluir sua conta'],
  ]) {
    await notify('owner@example.test', 'D-fixture', locale);
    const message = sent.at(-1);
    assert.ok(message.text.includes(expected));
    assert.ok(message.text.includes('D-fixture'));
    assert.ok(!message.subject.includes('D-fixture'));
    assert.doesNotMatch(message.text, /https?:|owner@|journal/i);
    assert.equal(message.to.address, 'owner@example.test');
    assert.ok(message.disableUrlAccess && message.disableFileAccess);
  }
  await assert.rejects(
    deletionMail(
      { sendMail: async () => ({ accepted: [] }) },
      'from@example.test',
    )('owner@example.test', 'D-fixture', 'es'),
  );
});
