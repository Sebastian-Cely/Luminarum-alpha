// Interacciones mínimas (sin dependencias). El sitio funciona sin JavaScript.
// La demo estática (GitHub Pages) vuelve a llamar a initPage() cada vez que cambia de pantalla.
function initPage() {
  // Menú móvil
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // Confirmación antes de acciones destructivas
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      if (!window.confirm(form.dataset.confirm)) e.preventDefault();
    });
  });

  // Vista previa del nombre de referencia que verá la comunidad.
  // Misma regla que referenceName() en src/anonymize.js: primer nombre + primer apellido.
  const namesInput = document.querySelector('input[name="names"]');
  const surnamesInput = document.querySelector('input[name="surnames"]');
  const preview = document.querySelector('[data-name-preview]');
  if (namesInput && surnamesInput && preview) {
    const PARTICLES = ['de', 'del', 'la', 'las', 'los', 'y', 'da', 'das', 'do', 'dos', 'di', 'van', 'von', 'der', 'den', 'san', 'santa', 'mc', 'mac'];
    const words = (s) => s.trim().split(/\s+/).filter(Boolean);
    const update = () => {
      const surname = [];
      for (const w of words(surnamesInput.value)) {
        surname.push(w);
        if (!PARTICLES.includes(w.toLocaleLowerCase('es'))) break;
      }
      preview.textContent = [words(namesInput.value)[0] || '', surname.join(' ')].filter(Boolean).join(' ') || '—';
    };
    namesInput.addEventListener('input', update);
    surnamesInput.addEventListener('input', update);
    update();
  }

  // Videos de YouTube con carga diferida: el reproductor se carga solo al hacer clic.
  document.querySelectorAll('a.yt-lite[data-yt]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.dataset.yt)}?autoplay=1&rel=0`;
      iframe.title = a.dataset.title || 'Video';
      iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      a.replaceWith(iframe);
    });
  });

  // Testimonio de otra persona: mostrar casilla de autorización
  const third = document.querySelector('[data-third]');
  if (third) {
    document.querySelectorAll('[data-toggle-third]').forEach((r) =>
      r.addEventListener('change', () => { third.hidden = r.value !== 'tercero' || !r.checked; })
    );
  }

  // Modo demo: botones de cuentas de prueba en «Ingresar».
  document.querySelectorAll('[data-demo-login]').forEach((b) =>
    b.addEventListener('click', () => {
      const form = b.closest('form');
      form.elements.email.value = b.dataset.demoLogin;
      form.elements.password.value = b.dataset.demoPassword;
      form.requestSubmit();
    })
  );

  // Envío automático al cambiar el rol (admin)
  document.querySelectorAll('select[data-autosubmit]').forEach((s) =>
    s.addEventListener('change', () => s.form.requestSubmit())
  );
}

window.LuminarumInitPage = initPage;
document.addEventListener('DOMContentLoaded', initPage);
