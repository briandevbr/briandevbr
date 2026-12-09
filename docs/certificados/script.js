// Lightbox for the certificates page: opens the full image of a thumbnail,
// arrows move inside the same card, Esc closes and focus goes back to the
// thumbnail that opened it. No dependencies.
(() => {
  const dialog = document.getElementById('lightbox');
  if (!dialog || typeof dialog.showModal !== 'function') return; // thumbnails stay plain images

  const img = dialog.querySelector('.lb-img');
  const caption = dialog.querySelector('.lb-caption');
  const count = dialog.querySelector('.lb-count');
  const closeButton = dialog.querySelector('.lb-close');
  let items = [];
  let index = 0;
  let opener = null;

  function show(i) {
    index = (i + items.length) % items.length;
    const thumb = items[index];
    const small = thumb.querySelector('img');
    img.src = thumb.dataset.full;
    img.width = Number(thumb.dataset.width);
    img.height = Number(thumb.dataset.height);
    img.alt = small.alt;
    caption.textContent = small.alt;
    count.textContent = items.length > 1 ? `${index + 1} de ${items.length}` : '';
    // Fetch the neighbours so the arrows feel instant.
    for (const step of [1, -1]) {
      const next = items[(index + step + items.length) % items.length];
      if (next !== thumb) new Image().src = next.dataset.full;
    }
  }

  function open(thumb) {
    const card = thumb.closest('[data-gallery]');
    items = [...card.querySelectorAll('.thumb')];
    opener = thumb;
    dialog.classList.toggle('single', items.length < 2);
    dialog.setAttribute('aria-label', card.dataset.gallery);
    show(items.indexOf(thumb));
    dialog.showModal();
    closeButton.focus();
  }

  document.addEventListener('click', (event) => {
    const thumb = event.target.closest('.thumb');
    if (thumb) open(thumb);
  });

  dialog.querySelector('.lb-prev').addEventListener('click', () => show(index - 1));
  dialog.querySelector('.lb-next').addEventListener('click', () => show(index + 1));
  closeButton.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    // Tab and Shift+Tab cycle through the dialog's own buttons.
    if (event.key === 'Tab') {
      const buttons = [...dialog.querySelectorAll('button')].filter((b) => b.offsetParent !== null);
      const at = buttons.indexOf(document.activeElement);
      event.preventDefault();
      buttons[(at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      return;
    }
    if (items.length < 2) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
  });

  // A click on the dark backdrop (outside the frame) closes it too.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    img.removeAttribute('src');
    if (opener) opener.focus();
    opener = null;
  });
})();
