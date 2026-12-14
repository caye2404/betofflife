'use strict';
(() => {
  const KEY = 'betofflife-push-token-v1',
    url = window.BETOFFLIFE_PUSH_URL,
    $ = (id) => document.getElementById(id);
  const T = {
    es: {
      heading: 'Notificaciones con la app cerrada',
      pending:
        'Servicio en preparación. Aún no se pueden activar avisos automáticos propios.',
      intro:
        'Piloto voluntario: el servidor recibe una suscripción del navegador, zona horaria, idioma y horarios. No recibe tu historia ni datos económicos. Podés cancelar cuando quieras. La pausa conserva los datos y no extiende el plazo.',
      code: 'Código del piloto',
      on: 'Activar o actualizar avisos',
      off: 'Desactivar y borrar suscripción',
      ok: 'Suscripción confirmada. La entrega aún depende del dispositivo y del servicio.',
      offOk: 'Suscripción eliminada.',
      fail: 'No se pudo completar. Revisá conexión, permisos y código. Podés volver a intentar.',
      local:
        'No se pudo confirmar el borrado remoto. Desactivá los avisos en el navegador y volvé a intentar.',
    },
    en: {
      heading: 'Notifications while the app is closed',
      pending:
        'Service under preparation. Automatic app reminders cannot be activated yet.',
      intro:
        'Voluntary pilot: the server receives a browser subscription, time zone, language and reminder times. It receives no personal story or financial information. Cancel anytime. Pausing keeps your settings and does not extend the period.',
      code: 'Pilot code',
      on: 'Enable or update alerts',
      off: 'Disable and delete subscription',
      ok: 'Subscription confirmed. Delivery still depends on the device and service.',
      offOk: 'Subscription deleted.',
      fail: 'Could not complete. Check connection, permission and code. Try again.',
      local:
        'Remote deletion could not be confirmed. Disable browser notifications and try again.',
    },
    pt: {
      heading: 'Notificações com o app fechado',
      pending:
        'Serviço em preparação. Avisos automáticos ainda não podem ser ativados.',
      intro:
        'Piloto voluntário: o servidor recebe a assinatura do navegador, fuso horário, idioma e horários. Não recebe sua história nem dados financeiros. Cancele quando quiser. A pausa mantém os dados e não prolonga o prazo.',
      code: 'Código do piloto',
      on: 'Ativar ou atualizar alertas',
      off: 'Desativar e apagar assinatura',
      ok: 'Assinatura confirmada. A entrega depende do dispositivo e serviço.',
      offOk: 'Assinatura apagada.',
      fail: 'Não foi possível concluir. Verifique conexão, permissões e código.',
      local:
        'Não foi possível confirmar a exclusão remota. Desative notificações no navegador e tente novamente.',
    },
  };
  function t() {
    return T[document.documentElement.lang.slice(0, 2)] || T.es;
  }
  function enabled() {
    try {
      return typeof url === 'string' && new URL(url).protocol === 'https:';
    } catch {
      return false;
    }
  }
  function draw() {
    const l = t();
    $('localPrivacy').href = 'care.html?lang=' + lang() + '#privacy';
    $('pushZone').textContent =
      l.zone + ' ' + Intl.DateTimeFormat().resolvedOptions().timeZone;
    showState();
    document
      .querySelectorAll('[data-push]')
      .forEach((e) => (e.textContent = l[e.dataset.push]));
    $('pushControls').hidden = !enabled();
    $('pushPending').hidden = enabled();
  }
  async function call(path, body) {
    const r = await fetch(url.replace(/\/$/, '') + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    });
    if (!r.ok) throw Error('request');
    return r.json();
  }
  function encode(a) {
    return btoa(String.fromCharCode(...a))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  function decode(s) {
    const b = atob(
      s.replace(/-/g, '+').replace(/_/g, '/') +
        '='.repeat((4 - (s.length % 4)) % 4),
    );
    return Uint8Array.from(b, (c) => c.charCodeAt(0));
  }
  async function reg() {
    return Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) =>
        setTimeout(() => reject(Error('timeout')), 8000),
      ),
    ]);
  }
  Object.assign(T.es, {
    backup: 'Baja si perdés el dispositivo',
    backupInfo:
      'Guardá una clave fuera del dispositivo. Quien la tenga podrá cancelar esos avisos, sin ver tu plan. Generar otra invalida la anterior. No afecta tu cuenta ni tu progreso.',
    issue: 'Descargar nueva clave de baja',
    cancelLabel: 'Clave de baja guardada',
    cancelRemote: 'Cancelar avisos con la clave',
    confirmKey: '¿Cancelar los avisos asociados a esta clave?',
    keySaved:
      'Se solicitó la descarga. Verificá el archivo y guardalo en privado.',
    missingKey:
      'No hay una suscripción con esa clave. Comprobá si ya se canceló o si tenés otra clave.',
    remoteOnly:
      'Avisos remotos cancelados. Los permisos del navegador se administran por separado.',
    resolveDevice:
      'Cancelá primero los avisos anteriores de este navegador para vincular un plan nuevo.',
    recovery:
      'Hay una suscripción en este navegador sin un plan vinculado. Para cancelarla se enviarán su dirección de entrega y una prueba generada en este dispositivo. Se conserva tu progreso.',
    deviceOff: 'Cancelar los avisos de este navegador',
    retryDevice:
      'No pudimos confirmar la baja. Conservá los datos del navegador y volvé a intentar con conexión.',
    plan: 'Avisos diarios',
    times:
      'Usá los horarios marcados arriba. Al guardar, el plazo empieza hoy. El calendario es independiente.',
    period: 'Duración de los avisos en días',
    ongoing: 'Sin fecha de fin',
    consent:
      'Quiero recibir avisos y conservar mi suscripción hasta que la cancele o deje de ser válida.',
    quiet: 'Horario de silencio',
    spacing: 'Dejá al menos 15 minutos entre avisos diferentes.',
    from: 'Desde',
    until: 'Hasta',
    zone: 'Zona del dispositivo',
    pause: 'Pausar',
    resume: 'Reanudar',
    paused: 'En pausa',
    active: 'Avisos activos',
    end: 'Hasta',
    privacy: 'Borrar mis datos locales por separado',
    invalid:
      'Elegí al menos un horario fuera del silencio y confirmá la duración.',
    unknown:
      'No pudimos comprobar el estado. Volvé a abrir la página con conexión.',
    none: 'Sin suscripción activa.',
    saved: 'Plan guardado. La entrega depende del dispositivo y del servicio.',
    localFail:
      'La baja remota se confirmó. Revisá los permisos locales del navegador.',
  });
  Object.assign(T.en, {
    backup: 'Cancel if you lose your device',
    backupInfo:
      'Keep a key off this device. Anyone with it can cancel those alerts without seeing your plan. Generating another invalidates the old key. Your account and progress stay intact.',
    issue: 'Download new cancellation key',
    cancelLabel: 'Saved cancellation key',
    cancelRemote: 'Cancel alerts with key',
    confirmKey: 'Cancel the alerts linked to this key?',
    keySaved: 'Download requested. Check the file and keep it private.',
    missingKey:
      'No matching subscription. Check whether it was cancelled or the key was replaced.',
    remoteOnly:
      'Remote alerts cancelled. Manage browser permissions separately.',
    resolveDevice:
      'Cancel the previous alerts for this browser before linking a new plan.',
    recovery:
      'This browser has a subscription without a linked plan. Cancellation sends its delivery address and a proof generated on this device. Your progress stays intact.',
    deviceOff: 'Cancel alerts for this browser',
    retryDevice:
      'Could not confirm removal. Keep your browser data and try again when online.',
    plan: 'Daily alerts',
    times:
      'Use the times selected above. Saving starts the period today. Calendar alerts are separate.',
    period: 'Alert duration in days',
    ongoing: 'No end date',
    consent:
      'I want alerts and agree to keep my subscription until I cancel or it becomes invalid.',
    quiet: 'Quiet hours',
    spacing: 'Leave at least 15 minutes between different alerts.',
    from: 'From',
    until: 'Until',
    zone: 'Device time zone',
    pause: 'Pause',
    resume: 'Resume',
    paused: 'Paused',
    active: 'Alerts active',
    end: 'Until',
    privacy: 'Delete my local data separately',
    invalid:
      'Choose at least one time outside quiet hours and confirm the duration.',
    unknown: 'Could not check status. Reopen this page when online.',
    none: 'No active subscription.',
    saved: 'Plan saved. Delivery depends on the device and service.',
    localFail: 'Remote deletion confirmed. Check local browser permissions.',
  });
  Object.assign(T.pt, {
    backup: 'Cancelar se perder o dispositivo',
    backupInfo:
      'Guarde uma chave fora do dispositivo. Quem tiver a chave poderá cancelar esses avisos sem ver seu plano. Gerar outra invalida a anterior. A conta e o progresso são mantidos.',
    issue: 'Baixar nova chave de cancelamento',
    cancelLabel: 'Chave de cancelamento guardada',
    cancelRemote: 'Cancelar avisos com a chave',
    confirmKey: 'Cancelar os avisos associados a esta chave?',
    keySaved:
      'Download solicitado. Confira o arquivo e guarde em local privado.',
    missingKey:
      'Nenhuma assinatura com essa chave. Verifique se foi cancelada ou se a chave foi substituída.',
    remoteOnly:
      'Avisos remotos cancelados. Gerencie as permissões do navegador separadamente.',
    resolveDevice:
      'Cancele os avisos anteriores deste navegador antes de vincular um novo plano.',
    recovery:
      'Este navegador tem uma assinatura sem plano vinculado. O cancelamento envia o endereço de entrega e uma prova gerada neste dispositivo. Seu progresso será mantido.',
    deviceOff: 'Cancelar os avisos deste navegador',
    retryDevice:
      'Não foi possível confirmar o cancelamento. Mantenha os dados do navegador e tente novamente com conexão.',
    plan: 'Avisos diários',
    times:
      'Use os horários marcados acima. Ao salvar, o prazo começa hoje. O calendário é independente.',
    period: 'Duração dos avisos em dias',
    ongoing: 'Sem data de término',
    consent:
      'Quero receber avisos e manter minha assinatura até cancelar ou até ela deixar de ser válida.',
    quiet: 'Horário de silêncio',
    spacing: 'Deixe pelo menos 15 minutos entre avisos diferentes.',
    from: 'Das',
    until: 'Até',
    zone: 'Fuso horário do dispositivo',
    pause: 'Pausar',
    resume: 'Retomar',
    paused: 'Em pausa',
    active: 'Avisos ativos',
    end: 'Até',
    privacy: 'Apagar meus dados locais separadamente',
    invalid:
      'Escolha ao menos um horário fora do silêncio e confirme a duração.',
    unknown:
      'Não foi possível verificar o estado. Abra a página novamente quando estiver online.',
    none: 'Nenhuma assinatura ativa.',
    saved: 'Plano salvo. A entrega depende do dispositivo e do serviço.',
    localFail:
      'Exclusão remota confirmada. Verifique as permissões locais do navegador.',
  });
  let orphan = null,
    refreshPending = false,
    channel;
  function changed() {
    channel?.postMessage('refresh');
  }
  let state = null,
    notice = '',
    busy = false;
  function lang() {
    return document.documentElement.lang.slice(0, 2);
  }
  function token() {
    return localStorage.getItem(KEY);
  }
  function showState() {
    const l = t();
    $('pushStatus').textContent = l[notice] || '';
    $('pushState').textContent = state?.active
      ? [
          l[state.paused ? 'paused' : 'active'],
          state.times.join(', '),
          ...(state.quiet ? [l.quiet + ' ' + state.quiet.join('–')] : []),
          state.zone,
          state.lang.toUpperCase(),
          state.expires === null
            ? l.ongoing
            : l.end +
              ' ' +
              new Date(state.expires).toLocaleString(lang(), {
                timeZone: state.zone,
              }),
        ].join(' · ')
      : state
        ? l.none
        : '';
    $('deviceRecovery').hidden = !orphan;
    if (notice === 'resolveDevice') $('deviceOff').focus();
    $('issueKey').hidden = !state?.active;
    $('pushPause').hidden = !state?.active || state.paused;
    $('pushResume').hidden = !state?.paused;
    try {
      $('pushOff').hidden = !!orphan || !token();
    } catch {
      $('pushOff').hidden = true;
    }
  }
  function options() {
    $('consentRow').hidden = $('pushDays').value !== 'ongoing';
    $('ongoingConsent').checked = false;
    $('quietRow').hidden = !$('quiet').checked;
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    notice = '';
    const controls = document.querySelectorAll(
      '#pushControls button,#pushControls input,#pushControls select',
    );
    controls.forEach((e) => (e.disabled = true));
    try {
      await fn();
    } catch {
      notice = notice || 'fail';
    } finally {
      busy = false;
      controls.forEach((e) => (e.disabled = false));
      showState();
      if (refreshPending) {
        refreshPending = false;
        refresh();
      }
    }
  }
  async function manage(path) {
    const result = await call('/' + path, { token: token() });
    if (!result.ok || typeof result.active !== 'boolean') throw Error();
    state = result;
    if (path !== 'status') changed();
  }
  async function findDevice() {
    const registration = await navigator.serviceWorker?.getRegistration?.();
    return (await registration?.pushManager?.getSubscription()) || null;
  }
  async function cancelDevice() {
    const previous = token();
    const current = await findDevice();
    if (!current || !orphan || current.endpoint !== orphan.endpoint)
      throw Error();
    const { endpoint, keys } = current.toJSON();
    const normalized = new URL(endpoint).href;
    const message = JSON.stringify([
      'betofflife-revoke-v1',
      normalized,
      keys.p256dh,
      keys.auth,
    ]);
    const bytes = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(message),
    );
    const proof = Array.from(new Uint8Array(bytes), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    // The browser subscription is the only remaining proof. Keep it on timeout.
    notice = 'retryDevice';
    if (!(await call('/unsubscribe', { endpoint: normalized, proof })).ok)
      throw Error();
    notice = 'localFail';
    if (!(await current.unsubscribe())) throw Error();
    if (previous && token() === previous) localStorage.removeItem(KEY);
    orphan = null;
    state = { active: false };
    notice = 'offOk';
    changed();
  }
  async function disable() {
    const id = token();
    if (!id) throw Error();
    // Either side can fail independently. Keep the capability for retries.
    const [remote, local] = await Promise.allSettled([
      (async () => {
        if (
          id &&
          (!enabled() || !(await call('/unsubscribe', { token: id })).ok)
        )
          throw Error();
      })(),
      (async () => {
        const s = await (await reg()).pushManager.getSubscription();
        if (s && !(await s.unsubscribe())) throw Error();
      })(),
    ]);
    if (remote.status === 'rejected') {
      state = null;
      notice = 'local';
      throw Error();
    }
    state = { active: false };
    if (local.status === 'rejected') {
      notice = 'localFail';
      throw Error();
    }
    if (token() === id) localStorage.removeItem(KEY);
    notice = 'offOk';
    changed();
  }
  window.BetOffLifeDisablePush = disable;
  if (!$('pushControls')) return;
  draw();
  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  if (!enabled()) return;
  options();
  $('pushDays').onchange = options;
  $('quiet').onchange = () => {
    $('quietRow').hidden = !$('quiet').checked;
  };
  $('issueKey').onclick = () =>
    run(async () => {
      if (!state?.active || !confirm(t().backupInfo)) return;
      const result = await call('/cancel-key', { token: token() });
      if (!result.ok || !/^[0-9a-f]{64}$/.test(result.cancelKey)) throw Error();
      const url = URL.createObjectURL(
        new Blob([result.cancelKey], { type: 'text/plain' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cancel.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      notice = 'keySaved';
    });
  $('cancelRemote').onclick = () =>
    run(async () => {
      const cancelKey = $('cancelKey').value.trim();
      $('cancelKey').value = '';
      if (!/^[0-9a-f]{64}$/.test(cancelKey)) throw Error();
      if (!confirm(t().confirmKey)) return;
      const result = await call('/unsubscribe', { cancelKey });
      if (!result.ok) throw Error();
      notice = result.removed ? 'remoteOnly' : 'missingKey';
      if (result.removed) {
        changed();
        if (token())
          try {
            await manage('status');
          } catch {
            state = null;
          }
      }
    });
  window.addEventListener('pagehide', () => {
    $('cancelKey').value = '';
    $('pushCode').value = '';
  });
  $('pushPause').onclick = () => run(() => manage('pause'));
  $('pushResume').onclick = () => run(() => manage('resume'));
  $('deviceOff').onclick = () => run(cancelDevice);
  $('pushOff').onclick = () => run(disable);
  $('pushOn').onclick = () =>
    run(async () => {
      // Avoid replacing the only usable cancellation path with an unrelated token.
      if (orphan && !token()) {
        notice = 'resolveDevice';
        return;
      }
      const times = [0, 1, 2]
        .filter((i) => $('enable' + i).checked)
        .map((i) => $('time' + i).value);
      const ongoing = $('pushDays').value === 'ongoing';
      const days = ongoing ? 'ongoing' : Number($('pushDays').value);
      const quiet = $('quiet').checked
        ? [$('quietFrom').value, $('quietUntil').value]
        : null;
      const [a, b] = quiet || [];
      if (
        !times.length ||
        !times.every(ReminderData.timeValid) ||
        (ongoing && !$('ongoingConsent').checked) ||
        (quiet &&
          (!quiet.every(ReminderData.timeValid) ||
            a === b ||
            times.every((v) => (a < b ? v >= a && v < b : v >= a || v < b))))
      ) {
        notice = 'invalid';
        return;
      }
      const minutes = [...new Set(times)].map(
        (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)),
      );
      if (
        minutes.some((a, i) =>
          minutes.slice(i + 1).some((b) => {
            const gap = Math.abs(a - b);
            return Math.min(gap, 1440 - gap) < 15;
          }),
        )
      ) {
        notice = 'spacing';
        return;
      }
      const pilotCode = $('pushCode').value;
      if (!pilotCode || (await Notification.requestPermission()) !== 'granted')
        throw Error();
      const config = await call('/config'),
        r = await reg();
      let id = token();
      if (!id) {
        id = encode(crypto.getRandomValues(new Uint8Array(32)));
        localStorage.setItem(KEY, id);
      }
      let sub = await r.pushManager.getSubscription();
      if (!sub)
        sub = await r.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decode(config.publicKey),
        });
      const result = await call('/subscribe', {
        token: id,
        subscription: sub.toJSON(),
        times,
        days,
        ongoing,
        quiet,
        lang: lang(),
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        pilotCode,
      });
      if (!result.ok || !result.active) throw Error();
      state = result;
      orphan = null;
      changed();
      notice = 'saved';
      $('pushCode').value = '';
      $('ongoingConsent').checked = false;
    });
  function refresh(initial = false) {
    if (busy) {
      refreshPending = true;
      return;
    }
    run(async () => {
      try {
        orphan = null;
        state = null;
        if (token()) await manage('status');
        if (!state?.active) {
          orphan = await findDevice();
          return;
        }
        if (!initial) return;
        state.times.forEach((v, i) => ($('time' + i).value = v));
        for (let i = 0; i < 3; i++)
          $('enable' + i).checked = i < state.times.length;
        if (state.days) $('pushDays').value = String(state.days);
        $('quiet').checked = !!state.quiet;
        if (state.quiet)
          [$('quietFrom').value, $('quietUntil').value] = state.quiet;
        options();
      } catch {
        notice = 'unknown';
      }
    });
  }
  // Other tabs send no schedule, endpoint or secret. Preserve unsaved form edits.
  try {
    channel = new BroadcastChannel('betofflife-push-state-v1');
    channel.onmessage = () => refresh();
  } catch {}
  window.addEventListener('storage', (e) => {
    if (e.key === null || e.key === KEY) refresh();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh();
  });
  refresh(true);
})();
