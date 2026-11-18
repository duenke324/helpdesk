// Aplica o tema guardado antes de a página ser desenhada (evita "piscar").
try {
  var saved = localStorage.getItem('hd-theme');
  if (saved === 'dark' || saved === 'light') document.documentElement.setAttribute('data-theme', saved);
} catch (e) { /* armazenamento indisponível */ }
