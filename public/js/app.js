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

  // Vista previa de iniciales (lo que verá la comunidad)
  const nameInput = document.querySelector('input[name="full_name"]');
  const preview = document.querySelector('[data-initials-preview]');
  if (nameInput && preview) {
    const update = () => {
      const ini = nameInput.value.trim().split(/\s+/).filter(Boolean).slice(0, 3)
        .map((w) => w[0].toLocaleUpperCase('es') + '.').join(' ');
      preview.textContent = ini || 'iniciales';
    };
    nameInput.addEventListener('input', update);
    update();
  }

  // Testimonio de otra persona: mostrar casilla de autorización
  const third = document.querySelector('[data-third]');
  if (third) {
    document.querySelectorAll('[data-toggle-third]').forEach((r) =>
      r.addEventListener('change', () => { third.hidden = r.value !== 'tercero' || !r.checked; })
    );
  }

  // Envío automático al cambiar el rol (admin)
  document.querySelectorAll('select[data-autosubmit]').forEach((s) =>
    s.addEventListener('change', () => s.form.requestSubmit())
  );
}

window.LuminarumInitPage = initPage;
document.addEventListener('DOMContentLoaded', initPage);
