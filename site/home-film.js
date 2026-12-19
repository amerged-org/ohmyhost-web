(() => {
  const film = document.getElementById('ship-it');
  const dialog = document.getElementById('tour');
  const portrait = matchMedia(film.querySelector('source').media);
  let tall;
  document.querySelector('[data-film]').addEventListener('click', () => {
    dialog.showModal();
    if (tall !== portrait.matches) {
      tall = portrait.matches;
      film.load();
    } else {
      film.currentTime = 0;
    }
    // A browser may require a second tap on the native controls.
    film.play().catch(() => {});
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => film.pause());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  // The chosen agent only changes the confirmation. The shared site prompt is identical.
  const row = document.querySelector('.harnesses');
  const note = row.querySelector('.copy-note');
  let dismiss;
  row.addEventListener('click', async event => {
    const button = event.target.closest('[data-harness]');
    if (!button) return;
    globalThis.clearTimeout(dismiss);
    note.textContent = '';
    try {
      await navigator.clipboard.writeText(document.querySelector('#start-prompt textarea').value);
      note.textContent = 'Copied. Paste into ' + button.dataset.harness + '.';
      dismiss = setTimeout(() => { note.textContent = ''; }, 2400);
    } catch {
      // The standard dialog retries the copy and offers a selectable text field.
      document.getElementById('navcopy').click();
    }
  });
})();
