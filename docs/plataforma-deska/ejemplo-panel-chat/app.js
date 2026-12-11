(() => {
  const $ = (id) => document.getElementById(id);
  const MAX_MENSAJES = 100;
  let chat = [];

  function estado(texto) {
    $('estado').textContent = texto;
  }

  async function guardar() {
    try {
      await deska.storage.set('chat', chat.slice(-MAX_MENSAJES));
    } catch (err) {
      estado('No se pudo guardar el chat: ' + err.code);
    }
  }

  function pintar() {
    const lista = $('chat');
    lista.replaceChildren();
    for (const m of chat) {
      const li = document.createElement('li');
      li.className = m.role;
      const autor = document.createElement('strong');
      autor.textContent = m.role === 'user' ? 'Tú' : 'Agente';
      const cuerpo = document.createElement('span');
      cuerpo.textContent = m.text;
      li.append(autor, ' ', cuerpo);
      lista.append(li);
    }
    lista.scrollTop = lista.scrollHeight;
  }

  // Acciones que los agentes de Deska pueden llamar. Se registran antes de ready().
  const acciones = {
    // write: el agente deja una respuesta en el chat.
    async add_reply(input) {
      if (!input || typeof input.text !== 'string' || !input.text.trim()) {
        return { ok: false, error: 'invalid' };
      }
      chat.push({ role: 'agent', text: input.text.slice(0, 4000), at: Date.now() });
      chat = chat.slice(-MAX_MENSAJES);
      await guardar();
      pintar();
      return { ok: true };
    },
    // read: el agente lee el historial reciente.
    async read_chat() {
      return {
        messages: chat.slice(-50).map((m) => ({ role: m.role, text: m.text })),
      };
    },
  };

  deska.on('agent.action', async ({ callId, action, input }) => {
    const accion = acciones[action];
    try {
      if (!accion) {
        await deska.agent.respond(callId, { ok: false, error: 'invalid' });
        return;
      }
      const resultado = await accion(input);
      await deska.agent.respond(callId, resultado);
    } catch (err) {
      await deska.agent.respond(callId, { ok: false, error: 'failed' });
    }
  });

  (async () => {
    try {
      const init = await deska.ready();
      $('titulo').textContent = init.panel.name;
    } catch (err) {
      estado('No se pudo conectar con Deska: ' + err.message);
      return;
    }

    chat = (await deska.storage.get('chat')) ?? [];
    pintar();

    $('formulario').addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const texto = $('texto').value.trim();
      if (!texto) {
        estado('Escribe un mensaje primero.');
        return;
      }
      chat.push({ role: 'user', text: texto, at: Date.now() });
      chat = chat.slice(-MAX_MENSAJES);
      await guardar();
      pintar();
      $('texto').value = '';

      try {
        // Deska pide confirmar el envío a una tarea (Send to task).
        await deska.agent.offer({ text: texto });
        estado('Enviado. Confírmalo en Deska para que una tarea lo tome.');
      } catch (err) {
        estado('No se envió a la tarea: ' + err.code);
      }
    });
  })();
})();
