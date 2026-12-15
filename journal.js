'use strict';
(() => {
  const words = {
    es: {
      plain:
        'Este diario está sin cifrar. Podés protegerlo sin crear una cuenta.',
      locked: 'Diario bloqueado',
      open: 'Diario cifrado y abierto en esta pestaña',
      offer: 'Proteger este diario',
      enable: 'Cifrar y bloquear',
      cancel: 'Volver',
      unlock: 'Desbloquear',
      lock: 'Bloquear ahora',
      remove: 'Quitar cifrado',
      explain:
        'Solo se cifran las entradas de este diario en este navegador. El otro diario, las notas y las copias anteriores se protegen por separado. Cerrá las demás pestañas antes de cambiar la protección.',
      loss: 'Usá una frase única de al menos 12 caracteres. Si la olvidás, nadie podrá recuperar tus entradas cifradas, ni siquiera con tu cuenta.',
      auto: 'Se bloquea al ocultar la pestaña o salir del diario. Guardá antes de cerrar la página.',
      confirm:
        '¿Dejar todas las entradas de este diario sin cifrar en este navegador?',
      phrase: 'Frase de acceso',
      repeat: 'Repetí la frase',
      mismatch: 'Revisá la longitud y que las dos frases coincidan.',
      failure:
        'No se pudo completar. Revisá la frase, el archivo y el espacio disponible. Conservá tu copia original.',
      stale:
        'El registro cambió. Recargá antes de editar. Conservá tu borrador en privado.',
      unsupported:
        'Para el cifrado usá un navegador actualizado en una conexión segura.',
      wait: 'Procesando en este dispositivo…',
      saved: 'Guardado en este navegador.',
    },
    en: {
      plain:
        'This journal is unencrypted. You can protect it without an account.',
      locked: 'Journal locked',
      open: 'Encrypted journal open in this tab',
      offer: 'Protect this journal',
      enable: 'Encrypt and lock',
      cancel: 'Back',
      unlock: 'Unlock',
      lock: 'Lock now',
      remove: 'Remove encryption',
      explain:
        'Only entries in this journal in this browser are encrypted. Protect the other journal, notes and earlier backups separately. Close other tabs before changing protection.',
      loss: 'Choose a unique phrase of at least 12 characters. If you forget it, nobody can recover your encrypted entries, even with your account.',
      auto: 'Locks when you hide this tab or leave the journal. Save before closing the page.',
      confirm: 'Store all entries of this journal unencrypted in this browser?',
      phrase: 'Passphrase',
      repeat: 'Repeat the phrase',
      mismatch: 'Check the length and make sure both phrases match.',
      failure:
        'Could not complete this action. Check the phrase, file and available space. Keep your original backup.',
      stale:
        'The record changed. Reload before editing. Keep your draft private.',
      unsupported:
        'Encryption requires an up-to-date browser and a secure connection.',
      wait: 'Working on this device…',
      saved: 'Saved in this browser.',
    },
    pt: {
      plain:
        'Este diário está sem criptografia. Você pode protegê-lo sem criar uma conta.',
      locked: 'Diário bloqueado',
      open: 'Diário criptografado aberto nesta aba',
      offer: 'Proteger este diário',
      enable: 'Criptografar e bloquear',
      cancel: 'Voltar',
      unlock: 'Desbloquear',
      lock: 'Bloquear agora',
      remove: 'Remover criptografia',
      explain:
        'Só as entradas deste diário neste navegador são criptografadas. Proteja o outro diário, as notas e as cópias anteriores separadamente. Feche as outras abas antes de mudar a proteção.',
      loss: 'Use uma frase única de pelo menos 12 caracteres. Se esquecer, ninguém poderá recuperar os registros criptografados, mesmo com sua conta.',
      auto: 'Bloqueia ao ocultar a aba ou sair do diário. Salve antes de fechar a página.',
      confirm:
        'Deixar todas as entradas deste diário sem criptografia neste navegador?',
      phrase: 'Frase de acesso',
      repeat: 'Repita a frase',
      mismatch: 'Verifique o tamanho e se as duas frases coincidem.',
      failure:
        'Não foi possível concluir. Confira a frase, o arquivo e o espaço disponível. Guarde sua cópia original.',
      stale:
        'O registro mudou. Recarregue antes de editar. Mantenha seu rascunho em segurança.',
      unsupported:
        'Use um navegador atualizado e uma conexão segura para criptografar.',
      wait: 'Processando neste dispositivo…',
      saved: 'Salvo neste navegador.',
    },
  };
  const encode = (bytes) => {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  };
  const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const format = 'bl-journal-1';
  // Fixed parameters per version. Never accept a work factor from a backup.
  function envelope(v) {
    try {
      return (
        v?.format === format &&
        Object.keys(v).length === 4 &&
        [v.salt, v.iv, v.box].every(
          (s) => typeof s === 'string' && encode(decode(s)) === s,
        ) &&
        decode(v.salt).length === 16 &&
        decode(v.iv).length === 12 &&
        decode(v.box).length >= 18
      );
    } catch {
      return false;
    }
  }
  const bytes = (s) => new TextEncoder().encode(s);
  const random = (n) => encode(crypto.getRandomValues(new Uint8Array(n)));
  const params = (id, iv) => ({
    name: 'AES-GCM',
    iv: decode(iv),
    additionalData: bytes(format + ':' + id),
    tagLength: 128,
  });
  async function derive(pass, salt) {
    const base = await crypto.subtle.importKey(
      'raw',
      bytes(pass),
      'PBKDF2',
      false,
      ['deriveKey'],
    );
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        iterations: 600000,
        salt: decode(salt),
      },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  }
  async function decrypt(id, key, v) {
    const plain = await crypto.subtle.decrypt(
      params(id, v.iv),
      key,
      decode(v.box),
    );
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain));
  }
  async function seal(id, key, salt, entries) {
    const iv = random(12),
      plain = JSON.stringify(entries);
    const box = encode(
      new Uint8Array(
        await crypto.subtle.encrypt(params(id, iv), key, bytes(plain)),
      ),
    );
    const v = { format, salt, iv, box };
    if (JSON.stringify(await decrypt(id, key, v)) !== plain) throw Error();
    return v;
  }
  function mount(id, defaults, draw) {
    const $ = (n) => document.getElementById(n);
    const advanced = id === 'volver-v01';
    const valid = (entries) =>
      Array.isArray(entries) &&
      entries.every(
        (j) =>
          typeof j?.date === 'string' &&
          Number.isFinite(Date.parse(j.date)) &&
          (advanced
            ? typeof j.note === 'string' && typeof j.mood === 'string'
            : typeof j.text === 'string' &&
              Number.isInteger(j.mood) &&
              j.mood >= 0 &&
              j.mood < 6),
      );
    const editor = $('journalEditor'),
      host = $('journalProtection'),
      input = $(advanced ? 'note' : 'reflection');
    input.autocomplete = 'off';
    input.spellcheck = false;
    const available =
      window.isSecureContext &&
      window.crypto?.subtle &&
      window.TextEncoder &&
      window.TextDecoder;
    let draft = null;
    let t = words.es,
      key = null,
      records = [],
      snapshot,
      stored,
      setup = false,
      busy = false,
      stale = false,
      epoch = 0;
    const encrypted = () => !Array.isArray(stored);
    const locked = () => encrypted() && !key;
    function load() {
      snapshot = localStorage.getItem(id);
      const v = snapshot === null ? defaults() : JSON.parse(snapshot);
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error();
      stored = 'journal' in v ? v.journal : [];
      if (!valid(stored) && !envelope(stored)) throw Error();
      records = encrypted() ? [] : stored;
    }
    try {
      load();
    } catch {
      stale = true;
    }
    const node = (tag) => host.appendChild(document.createElement(tag));
    const heading = node('h3'),
      info = node('p'),
      warning = node('p'),
      auto = node('p');
    function field(name) {
      const label = node('label'),
        field = node('input');
      label.htmlFor = field.id = name;
      field.type = 'password';
      field.maxLength = 256;
      field.autocomplete = 'new-password';
      field.spellcheck = false;
      field.autocapitalize = 'none';
      return field;
    }
    const pass = field('journalPass'),
      repeat = field('journalRepeat');
    warning.id = 'journalWarning';
    pass.setAttribute('aria-describedby', warning.id);
    const buttons = {};
    for (const action of [
      'offer',
      'enable',
      'cancel',
      'unlock',
      'lock',
      'remove',
    ]) {
      const b = (buttons[action] = node('button'));
      b.id = 'journal-' + action;
      b.type = 'button';
      if (['cancel', 'remove'].includes(action)) b.className = 'secondary';
      b.onclick = () => act(action);
    }
    const notice = node('p');
    notice.setAttribute('role', 'status');
    notice.id = 'journalNotice';
    function render() {
      heading.textContent = stale
        ? t.stale
        : locked()
          ? t.locked
          : encrypted()
            ? t.open
            : t.plain;
      info.textContent = t.explain;
      warning.textContent = t.loss;
      auto.textContent = t.auto;
      info.hidden = warning.hidden = auto.hidden = !encrypted() && !setup;
      pass.previousElementSibling.textContent = t.phrase;
      repeat.previousElementSibling.textContent = t.repeat;
      pass.previousElementSibling.hidden = pass.hidden =
        stale || !available || !(setup || locked());
      repeat.previousElementSibling.hidden = repeat.hidden = !setup;
      pass.autocomplete = setup ? 'new-password' : 'current-password';
      const actions = setup
        ? ['enable', 'cancel']
        : !encrypted()
          ? ['offer']
          : locked()
            ? ['unlock']
            : ['lock', 'remove'];
      for (const [name, b] of Object.entries(buttons)) {
        b.textContent = t[name];
        b.hidden = stale || !available || !actions.includes(name);
        b.disabled = busy && name !== 'lock';
      }
      editor.hidden = stale || locked() || setup;
      if (!editor.hidden && draft && key) {
        input.value = draft.value;
        $('mood').value = draft.mood;
        draft = null;
      }
      for (const el of editor.querySelectorAll('button,textarea,select'))
        el.disabled = busy;
      notice.textContent = stale
        ? t.stale
        : !available
          ? t.unsupported
          : busy
            ? t.wait
            : '';
      draw();
    }
    function lock() {
      epoch++;
      setup = false;
      pass.value = repeat.value = '';
      key = null;
      if (encrypted() || stale) {
        records = [];
        if (!draft && input.value)
          draft = { value: input.value, mood: $('mood').value };
        input.value = '';
        $('mood').selectedIndex = 0;
        $('journalStatus').textContent = '';
      }
      render();
    }
    function check() {
      window.BetOffLifePrivacy.guard();
      if (stale || localStorage.getItem(id) !== snapshot) {
        stale = true;
        lock();
        throw Error();
      }
    }
    // Keep notes, plans and settings separate from decrypted journal entries.
    function commit(base, value) {
      const raw = JSON.stringify({ ...base, journal: value });
      check();
      localStorage.setItem(id, raw);
      snapshot = raw;
      stored = value;
    }
    async function run(fn) {
      if (busy || stale) return;
      busy = true;
      const generation = epoch;
      const current = () => {
        if (generation !== epoch || document.hidden) throw Error();
        check();
      };
      render();
      let result;
      try {
        current();
        result = await fn(current);
      } catch {
        result = 'failure';
      } finally {
        busy = false;
        render();
        if (!stale && generation === epoch && result)
          notice.textContent = t[result];
      }
    }
    function write(value, current) {
      const save = () => {
        current();
        commit(snapshot === null ? defaults() : JSON.parse(snapshot), value);
      };
      return navigator.locks
        ? navigator.locks.request('betofflife-restore', save)
        : save();
    }
    async function act(action) {
      if (stale || (busy && action !== 'lock')) return;
      if (action === 'offer') {
        setup = true;
        render();
        pass.focus();
        return;
      }
      if (action === 'lock' || action === 'cancel') {
        lock();
        (locked() ? pass : buttons.offer).focus();
        return;
      }
      if (action === 'remove' && !confirm(t.confirm)) return;
      const phrase = pass.value;
      const match = phrase === repeat.value;
      pass.value = repeat.value = '';
      await run(async (current) => {
        if (action === 'enable') {
          if (!match || [...phrase.trim()].length < 12) return 'mismatch';
          const salt = random(16);
          const derived = await derive(phrase, salt);
          const v = await seal(id, derived, salt, records);
          await write(v, current);
          lock();
        } else if (action === 'unlock') {
          const derived = await derive(phrase, stored.salt);
          const entries = await decrypt(id, derived, stored);
          current();
          if (!valid(entries)) throw Error();
          records = entries;
          key = derived;
        } else if (action === 'remove' && key) {
          await write(records, current);
          key = null;
        }
      });
      if (!document.hidden && !stale)
        (pass.hidden ? (key ? buttons.lock : buttons.offer) : pass).focus();
    }
    function edit(change, done) {
      if (locked() || setup || stale || busy) return;
      return run(async (current) => {
        const next = change(records);
        if (!valid(next)) throw Error();
        const value = key ? await seal(id, key, stored.salt, next) : next;
        await write(value, current);
        records = next;
        done?.();
        return 'saved';
      });
    }
    window.addEventListener('storage', (e) => {
      if (e.key === id || e.key === null) {
        try {
          check();
        } catch {}
      }
    });
    window.addEventListener('pagehide', lock);
    window.addEventListener('pageshow', () => {
      try {
        check();
      } catch {}
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) lock();
    });
    return {
      get entries() {
        return records;
      },
      get hidden() {
        return locked() || stale;
      },
      edit,
      lock,
      language(lang) {
        t = words[lang] || words.es;
        render();
      },
      save(base) {
        commit(base, stored);
      },
      export(base) {
        check();
        return { ...base, journal: stored };
      },
      reset() {
        draft = null;
        input.value = '';
        stale = false;
        try {
          load();
        } catch {
          stale = true;
        }
        lock();
      },
    };
  }
  // Separate authenticated context. A journal envelope cannot be replayed
  // as an export or vice versa, even if the same passphrase is used.
  const backup = 'bl-backup-1';
  async function sealBackup(data, pass) {
    const salt = random(16);
    const payload = await seal(backup, await derive(pass, salt), salt, data);
    return { format: backup, payload };
  }
  async function openBackup(data, pass) {
    if (
      data?.format !== backup ||
      Object.keys(data).length !== 2 ||
      !envelope(data.payload)
    )
      throw Error();
    return decrypt(backup, await derive(pass, data.payload.salt), data.payload);
  }
  window.BetOffLifeJournal = Object.freeze({
    mount,
    envelope,
    sealBackup,
    openBackup,
  });
})();
