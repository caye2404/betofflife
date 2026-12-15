'use strict';
const crypto = require('node:crypto');
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
function endpointOK(s) {
  try {
    const u = new URL(s);
    return (
      typeof s === 'string' &&
      s.length <= 2048 &&
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.hash &&
      [
        'fcm.googleapis.com',
        'updates.push.services.mozilla.com',
        'web.push.apple.com',
      ].some(
        (h) =>
          u.hostname === h ||
          (h === 'web.push.apple.com' && u.hostname.endsWith('.' + h)),
      )
    );
  } catch {
    return false;
  }
}
function validate(x) {
  if (
    !x ||
    typeof x !== 'object' ||
    !Array.isArray(x.times) ||
    x.times.length < 1 ||
    x.times.length > 3 ||
    x.times.some(
      (t) => typeof t !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t),
    ) ||
    !spaced(x.times) ||
    !validPeriod(x) ||
    !validQuiet(x.quiet, x.times) ||
    !['es', 'en', 'pt'].includes(x.lang) ||
    typeof x.zone !== 'string' ||
    x.zone.length > 80 ||
    typeof x.token !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(x.token)
  )
    return null;
  try {
    new Intl.DateTimeFormat('en', { timeZone: x.zone });
  } catch {
    return null;
  }
  const s = x.subscription;
  if (
    !s ||
    !endpointOK(s.endpoint) ||
    !s.keys ||
    typeof s.keys.p256dh !== 'string' ||
    !/^[A-Za-z0-9_-]{87}$/.test(s.keys.p256dh) ||
    typeof s.keys.auth !== 'string' ||
    !/^[A-Za-z0-9_-]{22}$/.test(s.keys.auth)
  )
    return null;
  return {
    tokenHash: hash(x.token),
    subscription: {
      endpoint: s.endpoint,
      keys: { p256dh: s.keys.p256dh, auth: s.keys.auth },
    },
    times: [...new Set(x.times)].sort(),
    days: x.days,
    quiet: x.quiet ?? null,
    lang: x.lang,
    zone: x.zone,
  };
}
function slot(date, zone) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  return {
    date: p.year + '-' + p.month + '-' + p.day,
    time: p.hour + ':' + p.minute,
  };
}
// A local slot must advance monotonically, including during DST fall-back.
function nextSlot(date, zone, times, last) {
  const s = slot(date, zone),
    key = s.date + 'T' + s.time;
  return times.includes(s.time) && key > last ? key : null;
}
// -1 is reserved for explicit ongoing consent in both NOT NULL schemas.
function validPeriod({ days, ongoing }) {
  return days === 'ongoing'
    ? ongoing === true
    : [7, 30, 90].includes(days) &&
        (ongoing === undefined || ongoing === false);
}
function silent(t, q) {
  if (!q) return false;
  const [start, end] = q;
  return start < end ? t >= start && t < end : t >= start || t < end;
}
function validQuiet(q, times) {
  return (
    q == null ||
    (Array.isArray(q) &&
      q.length === 2 &&
      q.every(
        (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t),
      ) &&
      q[0] !== q[1] &&
      times.some((t) => !silent(t, q)))
  );
}
// Exact duplicates still collapse into a single slot. Existing plans remain valid.
function spaced(times) {
  const values = [...new Set(times)].map(
    (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)),
  );
  return values.every((a, i) =>
    values.slice(i + 1).every((b) => {
      const distance = Math.abs(a - b);
      return Math.min(distance, 1440 - distance) >= 15;
    }),
  );
}
// Bound provider retries before quiet hours. Check actual local minutes so a
// daylight-saving jump cannot extend the delivery window. Reserve 5s for I/O.
function deliveryTTL(now, plan) {
  if (!plan.quiet) return 300;
  if (silent(slot(new Date(now), plan.zone).time, plan.quiet)) return 0;
  const minute = now - (now % 60000);
  for (let n = 1; n <= 6; n++) {
    const next = minute + n * 60000;
    if (silent(slot(new Date(next), plan.zone).time, plan.quiet))
      return Math.max(0, Math.min(300, Math.floor((next - now) / 1000) - 5));
  }
  return 300;
}
function due(now, d, last) {
  if (d.paused) return null;
  return nextSlot(
    now,
    d.zone,
    d.times.filter((t) => !silent(t, d.quiet)),
    last,
  );
}
function record(v, now) {
  const { subscription, times, zone, lang, quiet, days } = v;
  return {
    expires: days === 'ongoing' ? -1 : now + days * 86400000,
    data: JSON.stringify({ subscription, times, zone, lang, quiet, days }),
  };
}
function summary(row) {
  if (!row) return { ok: true, active: false };
  const { times, zone, lang, quiet, days, paused } = JSON.parse(row.data);
  return {
    ok: true,
    active: true,
    paused: !!paused,
    times,
    zone,
    lang,
    quiet,
    days,
    expires: row.expires === -1 ? null : row.expires,
  };
}
// A domain-separated, deletion-only capability for the current browser.
// Do not return it in status or persist it separately.
function recoveryEndpoint(body) {
  if (
    body?.token !== undefined ||
    !endpointOK(body?.endpoint) ||
    typeof body?.proof !== 'string' ||
    !/^[a-f0-9]{64}$/.test(body.proof)
  )
    return null;
  return new URL(body.endpoint).href;
}
function matchesDevice(row, proof) {
  const { endpoint, keys } = JSON.parse(row.data).subscription;
  const expected = hash(
    JSON.stringify(['betofflife-revoke-v1', endpoint, keys.p256dh, keys.auth]),
  );
  return crypto.timingSafeEqual(
    Buffer.from(expected, 'hex'),
    Buffer.from(proof, 'hex'),
  );
}
function issueKey() {
  return crypto.randomBytes(32).toString('hex');
}
function validCancel(x) {
  return (
    typeof x?.cancelKey === 'string' &&
    /^[0-9a-f]{64}$/.test(x.cancelKey) &&
    Object.keys(x).length === 1
  );
}
const sql = {
  issue:
    "UPDATE subscriptions SET data=json_set(data,'$.cancelHash',?) WHERE id=? AND (expires=-1 OR expires>?)",
  cancel: "DELETE FROM subscriptions WHERE json_extract(data,'$.cancelHash')=?",
  device: 'SELECT id,data,expires FROM subscriptions WHERE endpoint=?',
  cleanup: 'DELETE FROM subscriptions WHERE expires<>-1 AND expires<=?',
  status:
    'SELECT data,expires FROM subscriptions WHERE id=? AND (expires=-1 OR expires>?)',
  pause:
    "UPDATE subscriptions SET data=json_set(data,'$.paused',?) WHERE id=? AND (expires=-1 OR expires>?) RETURNING data,expires",
  claim:
    'UPDATE subscriptions SET last_slot=? WHERE id=? AND data=? AND expires=? AND (expires=-1 OR expires>?) AND last_slot<?',
  revoke: 'DELETE FROM subscriptions WHERE id=? AND data=? AND expires=?',
  save: `INSERT INTO subscriptions(id,endpoint,data,expires)
 SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM subscriptions WHERE endpoint=? AND id<>?)
 AND ((SELECT count(*) FROM subscriptions) < ? OR EXISTS (SELECT 1 FROM subscriptions WHERE id=?))
 ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint,
 data=json_set(excluded.data,'$.paused',coalesce(json_extract(subscriptions.data,'$.paused'),0),
 '$.cancelHash',case when subscriptions.endpoint=excluded.endpoint then json_extract(subscriptions.data,'$.cancelHash') end),
 expires=excluded.expires RETURNING data,expires`,
};
module.exports = {
  issueKey,
  validCancel,
  recoveryEndpoint,
  matchesDevice,
  record,
  summary,
  sql,
  due,
  deliveryTTL,
  hash,
  endpointOK,
  validate,
  slot,
  nextSlot,
};
