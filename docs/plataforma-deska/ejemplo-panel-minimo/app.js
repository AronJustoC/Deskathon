(async () => {
  const $ = (id) => document.getElementById(id);

  let init;
  try {
    init = await deska.ready();
  } catch (err) {
    $('estado').textContent = 'No se pudo conectar con Deska: ' + err.message;
    return;
  }
  $('titulo').textContent = init.panel.name;

  let cuenta = (await deska.storage.get('cuenta')) ?? 0;
  const previo = await deska.storage.get('ultimo');
  if (previo) $('salida').textContent = previo;

  const pintarContador = () => { $('contador').textContent = cuenta; };
  pintarContador();

  $('sumar').addEventListener('click', async () => {
    cuenta += 1;
    await deska.storage.set('cuenta', cuenta);
    pintarContador();
  });

  $('guardar').addEventListener('click', async () => {
    const valor = $('texto').value.trim();
    if (!valor) {
      $('estado').textContent = 'Escribe algo primero.';
      return;
    }
    await deska.storage.set('ultimo', valor);
    $('salida').textContent = valor;
    $('estado').textContent = 'Guardado.';
  });
})();
