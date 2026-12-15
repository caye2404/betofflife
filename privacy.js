'use strict';
(() => {
  const messages = {
    es: {
      title: 'Mi privacidad',
      intro:
        'Podés usar las herramientas sin cuenta. Vos decidís qué guardar y qué compartir.',
      device: 'En este navegador',
      stored:
        'Podés cifrar cada diario desde su sección. Las notas, los ejercicios, el idioma y el progreso siguen sin cifrar. Usá un perfil privado.',
      secure: 'Copia local cifrada',
      protectHint:
        'Guardá una frase única de 12 a 512 caracteres por separado. Sin ella nadie podrá abrir la copia. Si tu diario ya tiene una frase, también vas a necesitarla. Las demás notas se cifran en el archivo y siguen sin cifrar en el dispositivo.',
      protectPhrase: 'Frase de la copia',
      protectRepeat: 'Repetila solo para crear una copia',
      protectExport: 'Descargar copia cifrada',
      protectFile: 'Elegí tu copia cifrada para restaurarla',
      protectRestore: 'Restaurar copia cifrada',
      protectFail:
        'Revisá la frase, el archivo y el espacio disponible. Conservá el original.',
      download: 'Exportar sin cifrar el archivo',
      stepsFile: 'Descargar solo actividades completadas',
      transfer:
        'Para cambiar de dispositivo, usá el archivo de actividades. Al importar solo se agregan marcas. Guardá las descargas en un lugar privado.',
      restoreLocal: 'Restaurar mi copia local completa',
      warning:
        'Elegí solo tu propia copia. Un diario cifrado conserva su frase. Puede incluir diario, contactos y finanzas. Cerrá otras pestañas de la app. Se copiará en este navegador sin enviarla. Conservá el original y verificá el resultado.',
      conflict:
        'Hay progreso distinto. No se escribió nada. Podés sumar solo las actividades con su archivo.',
      restored:
        'La copia está disponible. Revisá cada sección. Se conserva el idioma actual.',
      partial:
        'Copia incompleta. Conservá el original. Revisá el espacio y volvé a elegir el mismo archivo.',
      import: 'Importar actividades desde un archivo',
      eraseLocal: 'Revisar y borrar registros locales en Ayuda',
      alerts: 'Notificaciones',
      push: 'Los avisos son opcionales. La pausa conserva los horarios. Cancelar elimina la suscripción del dispositivo sin borrar tu progreso. Los eventos importados se borran en el calendario.',
      manage: 'Administrar avisos',
      account: 'Cuenta opcional',
      off: 'Las cuentas no están disponibles en este sitio. Podés seguir usando tus herramientas locales.',
      explain:
        'La cuenta gratuita usa Supabase. El registro requiere verificar tu correo. Google comparte tu identidad con el servicio. No se copia tu progreso al entrar. Si compartís el dispositivo, usá un perfil de navegador separado para proteger tus notas locales.',
      email: 'Correo electrónico',
      password: 'Contraseña (mínimo 12 caracteres al registrarte)',
      login: 'Entrar',
      signup: 'Crear cuenta',
      google: 'Continuar con Google',
      codes: 'Verificar correo o recuperar acceso',
      otp: 'Código recibido por correo',
      verify: 'Confirmar registro',
      forgot: 'Solicitar código de recuperación',
      newPass: 'Nueva contraseña de 12 caracteres o más',
      reset: 'Cambiar contraseña y cerrar sesiones',
      syncInfo:
        'La copia es manual. Solo se envían números de actividades completadas. No se incluyen el diario ni las notas. Desactivar impide nuevas copias y conserva las anteriores.',
      yes: 'Sincronización manual habilitada',
      no: 'Sincronización desactivada',
      allow: 'Permitir sincronización manual',
      deny: 'Desactivar sincronización',
      sync: 'Copiar actividades a mi cuenta',
      restore: 'Agregar actividades de mi cuenta al dispositivo',
      cloudExport: 'Exportar datos de mi cuenta',
      sessions: 'Sesiones',
      sessionInfo:
        'La sesión web dura 30 minutos. Al salir, tus registros locales siguen en el dispositivo.',
      logout: 'Salir de este navegador',
      logoutUnknown:
        'No se confirmó el cierre. La sesión podría seguir activa. Reconectate y volvé a salir antes de compartir este dispositivo.',
      others: 'Cerrar las demás sesiones',
      eraseMenu: 'Borrar datos remotos o cuenta',
      eraseInfo:
        'Se borrará la copia remota y se desactivará la sincronización. Se conserva la cuenta.',
      erase: 'Borrar progreso remoto',
      deleteInfo:
        'Eliminar la cuenta borra tu identidad y progreso remoto. Es irreversible. Los avisos y datos locales se gestionan por separado. Los respaldos pueden persistir hasta su rotación.',
      proofLabel: 'Código de eliminación completo, incluido D-',
      challenge: 'Solicitar código de eliminación',
      delete: 'Eliminar cuenta definitivamente',
      retention:
        'Borrar datos no elimina archivos descargados ni copias externas. El plazo de los respaldos del proveedor aún no está confirmado. La apertura pública queda pendiente de esa revisión.',
      mail: 'Si es posible, recibirás un código. Revisá tu correo.',
      check: '¿Confirmás esta acción?',
      private: 'El archivo puede contener información privada sin cifrar.',
      ok: 'Listo.',
      fail: 'No se pudo confirmar la operación. Revisá los datos y la conexión antes de reintentar.',
      merge:
        'Se agregarán las actividades completadas sin borrar otras. Revisá que este dispositivo sea tuyo.',
    },
    en: {
      title: 'My privacy',
      intro:
        'Use the tools without an account. You choose what to save and share.',
      device: 'In this browser',
      stored:
        'You can encrypt each journal in its own section. Notes, exercises, language and progress remain unencrypted. Use a private profile.',
      secure: 'Encrypted local backup',
      protectHint:
        'Keep a unique phrase of 12 to 512 characters separately. Without it nobody can open the backup. If your journal already has a phrase, you still need it too. Other notes are encrypted in the file and remain unencrypted on this device.',
      protectPhrase: 'Backup phrase',
      protectRepeat: 'Repeat only to create a backup',
      protectExport: 'Download encrypted backup',
      protectFile: 'Choose your encrypted backup to restore',
      protectRestore: 'Restore encrypted backup',
      protectFail:
        'Check the phrase, file and available space. Keep the original.',
      download: 'Export without file encryption',
      stepsFile: 'Download completed steps only',
      transfer:
        'To switch devices, use the steps file. Import only adds completions. Keep downloads private.',
      restoreLocal: 'Restore my full local backup',
      warning:
        'Choose only your own backup. An encrypted journal still needs its phrase. It may include journal entries, contacts and finances. Close other app tabs. Data stays in this browser. Keep the original and check the result.',
      conflict:
        'Different progress found. Nothing was written. You can add completed steps using the steps file.',
      restored:
        'Backup available. Check each section. Your current language is preserved.',
      partial:
        'Incomplete copy. Keep the original. Check available storage and retry with the same file.',
      import: 'Import steps from file',
      eraseLocal: 'Review and erase local records in Help',
      alerts: 'Notifications',
      push: 'Alerts are optional. Pausing keeps your schedule. Cancellation removes the device subscription and keeps your progress. Delete imported events in your calendar.',
      manage: 'Manage alerts',
      account: 'Optional account',
      off: 'Accounts are unavailable on this site. You can keep using your local tools.',
      explain:
        'Free accounts use Supabase. Verify your email to register. Google shares your identity with the service. Signing in does not copy progress. On shared devices, use a separate browser profile to protect your local notes.',
      email: 'Email',
      password: 'Password (at least 12 characters for signup)',
      login: 'Sign in',
      signup: 'Create account',
      google: 'Continue with Google',
      codes: 'Verify email or recover access',
      otp: 'Email code',
      verify: 'Verify registration',
      forgot: 'Request recovery code',
      newPass: 'New password of 12 or more characters',
      reset: 'Change password and end sessions',
      syncInfo:
        'Backup is manual. Only completed step numbers are sent. Journal and notes stay here. Turning it off stops new copies and keeps earlier ones.',
      yes: 'Manual sync enabled',
      no: 'Sync off',
      allow: 'Allow manual sync',
      deny: 'Turn off sync',
      sync: 'Copy steps to my account',
      restore: 'Add account steps to this device',
      cloudExport: 'Export account data',
      sessions: 'Sessions',
      sessionInfo:
        'Web sessions last 30 minutes. Signing out leaves local records on this device.',
      logout: 'Sign out here',
      logoutUnknown:
        'Sign-out was not confirmed. Your session may still be active. Reconnect and sign out again before sharing this device.',
      others: 'End other sessions',
      eraseMenu: 'Delete remote data or account',
      eraseInfo:
        'This removes the remote copy and turns off sync. Your account stays open.',
      erase: 'Delete remote progress',
      deleteInfo:
        'Deleting your account permanently removes your identity and remote progress. Manage alerts and local records separately. Backups may persist until rotation.',
      proofLabel: 'Full deletion code, including D-',
      challenge: 'Request deletion code',
      delete: 'Permanently delete account',
      retention:
        'Deletion does not remove downloads or external copies. Provider backup retention is unconfirmed. Public access is pending this review.',
      mail: 'If eligible, you will receive a code. Check your email.',
      check: 'Confirm this action?',
      private: 'The file may contain unencrypted private data.',
      ok: 'Done.',
      fail: 'Could not confirm this action. Check your details and connection before retrying.',
      merge:
        'Completed steps will be added without removing others. Make sure this is your device.',
    },
    pt: {
      title: 'Minha privacidade',
      intro:
        'Use as ferramentas sem conta. Você decide o que guardar e compartilhar.',
      device: 'Neste navegador',
      stored:
        'Você pode criptografar cada diário na própria seção. Notas, exercícios, idioma e progresso continuam sem criptografia. Use um perfil privado.',
      secure: 'Cópia local criptografada',
      protectHint:
        'Guarde uma frase única de 12 a 512 caracteres em separado. Sem ela ninguém poderá abrir a cópia. Se seu diário já tem uma frase, você também precisará dela. As demais notas ficam criptografadas no arquivo e sem criptografia no dispositivo.',
      protectPhrase: 'Frase da cópia',
      protectRepeat: 'Repita apenas para criar uma cópia',
      protectExport: 'Baixar cópia criptografada',
      protectFile: 'Escolha sua cópia criptografada para restaurar',
      protectRestore: 'Restaurar cópia criptografada',
      protectFail:
        'Confira a frase, o arquivo e o espaço disponível. Guarde o original.',
      download: 'Exportar sem criptografar o arquivo',
      stepsFile: 'Baixar apenas atividades concluídas',
      transfer:
        'Para trocar de dispositivo, use o arquivo de atividades. A importação só adiciona conclusões. Guarde os arquivos em local privado.',
      restoreLocal: 'Restaurar minha cópia local completa',
      warning:
        'Escolha apenas sua própria cópia. Um diário criptografado continua exigindo a frase. Ela pode incluir diário, contatos e finanças. Feche outras abas do app. Os dados ficam neste navegador. Guarde o original e confira o resultado.',
      conflict:
        'Há progresso diferente. Nada foi gravado. Você pode adicionar as atividades com o arquivo de atividades.',
      restored:
        'Cópia disponível. Confira cada seção. O idioma atual foi mantido.',
      partial:
        'Cópia incompleta. Guarde o original. Confira o espaço e tente de novo com o mesmo arquivo.',
      import: 'Importar atividades de um arquivo',
      eraseLocal: 'Revisar e apagar registros locais em Ajuda',
      alerts: 'Notificações',
      push: 'Os avisos são opcionais. A pausa mantém os horários. Cancelar remove a assinatura do dispositivo e mantém o progresso. Apague eventos importados no calendário.',
      manage: 'Gerenciar avisos',
      account: 'Conta opcional',
      off: 'Contas indisponíveis neste site. Você pode continuar usando as ferramentas locais.',
      explain:
        'A conta gratuita usa Supabase. Confirme seu e-mail para se cadastrar. O Google compartilha sua identidade com o serviço. Entrar não copia seu progresso. Em aparelhos compartilhados, use outro perfil de navegador para proteger suas notas locais.',
      email: 'E-mail',
      password: 'Senha (mínimo de 12 caracteres no cadastro)',
      login: 'Entrar',
      signup: 'Criar conta',
      google: 'Continuar com o Google',
      codes: 'Confirmar e-mail ou recuperar acesso',
      otp: 'Código por e-mail',
      verify: 'Confirmar cadastro',
      forgot: 'Solicitar código de recuperação',
      newPass: 'Nova senha de pelo menos 12 caracteres',
      reset: 'Alterar senha e encerrar sessões',
      syncInfo:
        'A cópia é manual. Só são enviados números de atividades concluídas. Diário e notas ficam aqui. Desativar impede novas cópias e preserva as anteriores.',
      yes: 'Sincronização manual ativada',
      no: 'Sincronização desativada',
      allow: 'Permitir sincronização manual',
      deny: 'Desativar sincronização',
      sync: 'Copiar atividades para minha conta',
      restore: 'Adicionar atividades da conta ao dispositivo',
      cloudExport: 'Exportar dados da conta',
      sessions: 'Sessões',
      sessionInfo:
        'A sessão web dura 30 minutos. Ao sair, os registros locais ficam no dispositivo.',
      logout: 'Sair deste navegador',
      logoutUnknown:
        'A saída não foi confirmada. A sessão pode continuar ativa. Reconecte e saia novamente antes de compartilhar o dispositivo.',
      others: 'Encerrar outras sessões',
      eraseMenu: 'Apagar dados remotos ou conta',
      eraseInfo:
        'Apaga a cópia remota e desativa a sincronização. A conta permanece.',
      erase: 'Apagar progresso remoto',
      deleteInfo:
        'Excluir a conta apaga sua identidade e progresso remoto de forma irreversível. Gerencie avisos e registros locais separadamente. Backups podem persistir até a rotação.',
      proofLabel: 'Código de exclusão completo, incluindo D-',
      challenge: 'Solicitar código de exclusão',
      delete: 'Excluir conta definitivamente',
      retention:
        'Apagar dados não remove arquivos baixados ou cópias externas. O prazo dos backups do provedor ainda não foi confirmado. O acesso público depende dessa revisão.',
      mail: 'Se possível, você receberá um código. Confira seu e-mail.',
      check: 'Confirma esta ação?',
      private: 'O arquivo pode conter dados privados sem criptografia.',
      ok: 'Pronto.',
      fail: 'Não foi possível confirmar a operação. Confira os dados e a conexão antes de tentar novamente.',
      merge:
        'As atividades concluídas serão adicionadas sem remover outras. Confira se este dispositivo é seu.',
    },
  };
  const $ = (id) => document.getElementById(id);
  const journey = 'betofflife-journey-v1';
  const keys = [
    'volver-v01',
    'volver-global-v1',
    'betofflife-recovery-v1',
    'betofflife-academy-v1',
    'betofflife-ui-lang',
    'betofflife-shield-v1',
    journey,
  ];
  const project = document.documentElement.dataset.accounts;
  const enabled =
    /^[a-z0-9]{20}$/.test(project) &&
    location.protocol === 'https:' &&
    !/(^|\.)github\.io\.?$/.test(location.hostname);
  let account = null,
    expiry,
    busy = false,
    t;
  function draw(lang) {
    if (!Object.prototype.hasOwnProperty.call(messages, lang)) lang = 'es';
    t = messages[lang];
    document.documentElement.lang = lang;
    $('lang').value = lang;
    document.title = t.title + ' · BetOffLife';
    for (const el of document.querySelectorAll('[data-msg]'))
      el.textContent = t[el.dataset.msg];
    $('home').href = 'index.html?lang=' + lang;
    $('alerts').href = 'reminders.html?lang=' + lang;
    $('eraseLocal').href = 'care.html?lang=' + lang + '#privacy';
    $('off').hidden = enabled;
    $('signedOut').hidden = !enabled || !!account;
    $('signedIn').hidden = !account;
    $('identity').textContent = account?.email || '';
    $('consentState').textContent = account?.consent ? t.yes : t.no;
    $('consent').textContent = account?.consent ? t.deny : t.allow;
    $('sync').disabled = !account?.consent || busy;
  }
  function clearSecrets() {
    for (const id of ['password', 'otp', 'newPass', 'proof', 'email'])
      $(id).value = '';
  }
  function setAccount(value) {
    clearTimeout(expiry);
    account = value;
    if (value)
      expiry = setTimeout(
        () => setAccount(null),
        Math.max(0, value.expires - Date.now()),
      );
    clearSecrets();
    draw($('lang').value);
  }
  function report(text) {
    $('result').textContent = text;
    $('result').focus();
  }
  function confirmAction(description) {
    return confirm(description + '\n\n' + t.check);
  }
  function save(data, filename = 'personal.json') {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function read() {
    const raw = localStorage.getItem(journey);
    if (raw === null)
      return { done: Array(90).fill(false), selected: 0, notes: {} };
    const data = JSON.parse(raw);
    if (
      !Array.isArray(data?.done) ||
      data.done.length !== 90 ||
      !data.done.every((v) => typeof v === 'boolean')
    )
      throw Error();
    return data;
  }
  function completed() {
    return read().done.flatMap((v, i) => (v ? [i + 1] : []));
  }
  function merge(steps) {
    if (
      !Array.isArray(steps) ||
      steps.length > 90 ||
      !steps.every((i) => Number.isInteger(i) && i >= 1 && i <= 90)
    )
      throw Error();
    if (!confirmAction(t.merge)) return false;
    window.BetOffLifePrivacy.guard();
    const data = read();
    for (const i of steps) data.done[i - 1] = true;
    if (steps.length) localStorage.setItem(journey, JSON.stringify(data));
    return true;
  }
  function localCopy() {
    return {
      local: Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])),
    };
  }
  $('localExport').onclick = () => {
    try {
      if (!confirmAction(t.private)) return;
      save(localCopy());
    } catch {
      report(t.fail);
    }
  };
  $('stepsExport').onclick = () => {
    try {
      if (confirmAction(t.private))
        save({ format: 'steps-v1', steps: completed() });
    } catch {
      report(t.fail);
    }
  };
  $('import').onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 2048) throw Error();
      const data = JSON.parse(await file.text());
      if (data?.format !== 'steps-v1') throw Error();
      if (merge(data.steps)) report(t.ok);
    } catch {
      report(t.fail);
    } finally {
      e.target.value = '';
    }
  };
  // Validate the exact local backup envelope before touching storage. Never
  // spread file data into application state or restore sessions / push keys.
  function validateBackup(data) {
    const record = (v) =>
      v !== null && typeof v === 'object' && !Array.isArray(v);
    const exact = (v, fields) =>
      record(v) &&
      Object.keys(v).length === fields.length &&
      fields.every((k) => Object.prototype.hasOwnProperty.call(v, k));
    const text = (v) => typeof v === 'string';
    const bool = (v) => typeof v === 'boolean';
    const integer = (v) => Number.isSafeInteger(v) && v >= 0;
    const date = (v) => text(v) && Number.isFinite(Date.parse(v));
    const lang = (v) => ['es', 'en', 'pt'].includes(v);
    const list = (check, length) => (a) =>
      Array.isArray(a) &&
      (length === undefined || a.length === length) &&
      a.every(check);
    const shape = (fields) => (v) =>
      exact(v, Object.keys(fields)) &&
      Object.entries(fields).every(([k, check]) => check(v[k]));
    const journal = (check) => (v) =>
      list(check)(v) || window.BetOffLifeJournal.envelope(v);
    const legacy = {
      last: text,
      daily: text,
      reason: text,
      finance: text,
      contactName: text,
      contactPhone: text,
      safeAction: text,
      light: bool,
      checks: list(integer),
      arsenalDone: list(integer),
      urges: list(
        shape({
          date,
          trigger: text,
          alternative: text,
          intensity: Number.isFinite,
          passed: bool,
        }),
      ),
      journal: journal(shape({ date, mood: text, note: text })),
      done: list(shape({ id: integer, date, note: text })),
      slips: list(shape({ date })),
      thoughtRecords: list(
        shape({
          date,
          situation: text,
          automatic: text,
          response: text,
          nextAction: text,
        }),
      ),
      budget: (v) =>
        v === null ||
        shape({
          income: Number.isFinite,
          essentials: Number.isFinite,
          obligations: Number.isFinite,
        })(v),
      communityDraft: (v) => v === null || shape({ room: text, text })(v),
    };
    const rules = {
      'volver-v01': (v) =>
        record(v) &&
        Object.keys(v).every(
          (k) =>
            Object.prototype.hasOwnProperty.call(legacy, k) && legacy[k](v[k]),
        ),
      'volver-global-v1': shape({
        lang,
        country: text,
        last: text,
        count: integer,
      }),
      'betofflife-recovery-v1': shape({
        checks: list(bool, 4),
        person: text,
        action: text,
        journal: journal(
          shape({ text, date, mood: (v) => integer(v) && v < 6 }),
        ),
      }),
      'betofflife-academy-v1': shape({
        lang,
        done: list(bool, 12),
        notes: list(text, 12),
      }),
      'betofflife-shield-v1': list(bool, 6),
      [journey]: shape({
        done: list(bool, 90),
        selected: (v) => integer(v) && v < 90,
        notes: (v) =>
          record(v) &&
          Object.entries(v).every(
            ([k, n]) => /^[0-9]$|^[1-8][0-9]$/.test(k) && text(n),
          ),
      }),
    };
    if (!exact(data, ['local']) || !exact(data.local, keys)) throw Error();
    const entries = [];
    for (const k of keys) {
      const raw = data.local[k];
      if (raw === null) continue;
      if (
        !text(raw) ||
        !(k === 'betofflife-ui-lang' ? lang(raw) : rules[k](JSON.parse(raw)))
      )
        throw Error();
      entries.push([k, raw]);
    }
    if (!entries.length) throw Error();
    return entries;
  }
  const maxBackup = 12 * 1024 * 1024;
  let generation = 0;
  function clearBackup() {
    generation++;
    for (const id of ['backupPass', 'backupRepeat', 'protectFile'])
      $(id).value = '';
  }
  window.addEventListener('pagehide', clearBackup);
  $('secureBackup').addEventListener('toggle', () => {
    if (!$('secureBackup').open) clearBackup();
  });
  async function protectedCopy(exporting) {
    const pass = $('backupPass').value;
    const repeat = $('backupRepeat').value;
    const file = $('protectFile').files[0];
    clearBackup();
    const current = generation;
    $('protectExport').disabled = $('protectRestore').disabled = true;
    $('result').textContent = '';
    try {
      if (pass.trim().length < 12 || pass.length > 512) throw Error();
      if (exporting) {
        if (pass !== repeat) throw Error();
        if (!confirmAction(t.protectHint)) return;
        const data = localCopy();
        validateBackup(data);
        const sealed = await window.BetOffLifeJournal.sealBackup(data, pass);
        if (new Blob([JSON.stringify(sealed)]).size > maxBackup * 2)
          throw Error();
        if (
          generation === current &&
          JSON.stringify(localCopy()) === JSON.stringify(data)
        )
          save(sealed, 'personal-locked.json');
        else throw Error();
      } else {
        if (!file || file.size > maxBackup * 2) throw Error();
        const data = await window.BetOffLifeJournal.openBackup(
          JSON.parse(await file.text()),
          pass,
        );
        if (current === generation) await restoreCopy(data, current);
      }
    } catch {
      if (current === generation) report(t.protectFail);
    } finally {
      $('protectExport').disabled = $('protectRestore').disabled = false;
    }
  }
  $('protectExport').onclick = () => protectedCopy(true);
  $('protectRestore').onclick = () => protectedCopy(false);
  $('restoreLocal').onchange = async (event) => {
    const input = event.target;
    try {
      const file = input.files[0];
      if (!file) return;
      if (file.size > maxBackup) throw Error();
      await restoreCopy(JSON.parse(await file.text()));
    } catch {
      report(t.fail);
    } finally {
      input.value = '';
    }
  };
  async function restoreCopy(data, current) {
    let written = 0;
    try {
      const entries = validateBackup(data);
      if (!confirmAction(t.warning)) return;
      const restore = () => {
        if (current !== undefined && generation !== current) return;
        window.BetOffLifePrivacy.guard();
        const pending = [];
        for (const [k, raw] of entries) {
          const current = localStorage.getItem(k);
          if (current === null) pending.push([k, raw]);
          else if (current !== raw && k !== 'betofflife-ui-lang')
            return report(t.conflict);
        }
        for (const [k, raw] of pending) {
          window.BetOffLifePrivacy.guard();
          if (localStorage.getItem(k) !== null) throw Error();
          localStorage.setItem(k, raw);
          written++;
        }
        report(t.restored);
      };
      if (navigator.locks)
        await navigator.locks.request('betofflife-restore', restore);
      else restore();
    } catch {
      report(written ? t.partial : t.fail);
    }
  }
  $('lang').onchange = () => {
    $('result').textContent = '';
    draw($('lang').value);
  };
  let preferred;
  try {
    preferred = localStorage.getItem('betofflife-ui-lang');
  } catch {}
  draw(
    new URLSearchParams(location.search).get('lang') ||
      preferred ||
      navigator.language.slice(0, 2),
  );
  if (!enabled) return;
  async function call(action, fields = {}) {
    const res = await fetch('/api/account/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, binding: account?.binding }),
      credentials: 'same-origin',
      mode: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 401 || res.status === 403) setAccount(null);
    if (res.status === 401 && action === 'status') return null;
    if (!res.ok) throw Error();
    const data = await res.json();
    if (!data.ok) throw Error();
    return data;
  }
  async function perform(action) {
    if (busy) return;
    busy = true;
    const buttons = document.querySelectorAll(
      '#signedOut button,#signedIn button',
    );
    for (const b of buttons) b.disabled = true;
    try {
      let result = t.ok;
      const email = $('email').value.trim();
      if (action === 'google') {
        const url = new URL((await call(action)).url);
        if (
          url.origin !== 'https://' + project + '.supabase.co' ||
          url.pathname !== '/auth/v1/authorize' ||
          url.username ||
          url.password ||
          url.hash ||
          [...url.searchParams].length !== 4 ||
          url.searchParams.get('provider') !== 'google' ||
          url.searchParams.get('code_challenge_method')?.toLowerCase() !==
            's256' ||
          !/^[A-Za-z0-9_-]{43}$/.test(
            url.searchParams.get('code_challenge') || '',
          ) ||
          url.searchParams.get('redirect_to') !==
            location.origin + '/api/account/callback'
        )
          throw Error();
        location.assign(url.href);
        return;
      }
      if (action === 'status') {
        setAccount(await call('status'));
        return;
      }
      if (['login', 'signup', 'verify', 'forgot', 'reset'].includes(action)) {
        if (!$('email').checkValidity() || !email) throw Error();
        const fields = { email };
        if (['login', 'signup', 'reset'].includes(action))
          fields.password = $(
            action === 'reset' ? 'newPass' : 'password',
          ).value;
        if (action === 'verify' || action === 'reset')
          fields.code = $('otp').value;
        await call(action, fields);
        if (action === 'signup' || action === 'forgot') {
          $('codes').open = true;
          result = t.mail;
        }
        if (action === 'login' || action === 'verify')
          setAccount(await call('status'));
      } else if (action === 'export' || action === 'restore') {
        if (action === 'export' && !confirmAction(t.private)) return;
        const data = await call('export');
        if (action === 'export')
          save({ email: data.email, consent: data.consent, steps: data.steps });
        else if (!merge(data.steps)) return;
      } else if (action === 'sync') {
        if (
          !account?.consent ||
          !confirmAction(t.sync + ' · ' + account.email + '\n' + t.syncInfo)
        )
          return;
        await call('sync', { steps: completed(), confirm: true });
      } else if (action === 'consent') {
        if (!account.consent && !confirmAction(t.syncInfo)) return;
        await call('consent', { enabled: !account.consent });
        setAccount(await call('status'));
      } else if (action === 'challenge') {
        await call(action, { lang: $('lang').value });
        result = t.mail;
      } else if (action === 'delete' || action === 'erase') {
        if (
          !confirmAction(
            (action === 'delete' ? t.deleteInfo : t.eraseInfo) +
              '\n' +
              account.email,
          )
        )
          return;
        await call(action, {
          confirm: true,
          code: action === 'delete' ? $('proof').value.trim() : undefined,
        });
        setAccount(action === 'delete' ? null : await call('status'));
      } else if (action === 'logout' || action === 'others') {
        if (action === 'logout') clearSecrets();
        await call(action);
        if (action === 'logout') setAccount(null);
      }
      report(result);
    } catch {
      report(action === 'logout' ? t.logoutUnknown : t.fail);
    } finally {
      for (const id of ['password', 'otp', 'newPass', 'proof'])
        $(id).value = '';
      busy = false;
      for (const b of buttons) b.disabled = false;
      draw($('lang').value);
    }
  }
  for (const b of document.querySelectorAll(
    '#signedOut button,#signedIn button',
  ))
    b.onclick = () => perform(b.id);
  window.addEventListener('pagehide', () => setAccount(null));
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) perform('status');
  });
  perform('status');
})();
