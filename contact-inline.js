(() => {
  'use strict';
  const english = document.documentElement.lang === 'en';
  document.querySelectorAll('.syn-callback-form').forEach((form) => {
    const email = form.elements.namedItem('email');
    const phone = form.elements.namedItem('phone');
    const result = form.querySelector('.syn-callback-result');
    const link = result.querySelector('a');
    const clear = () => { result.hidden = true; };
    email.addEventListener('input', clear);
    phone.addEventListener('input', clear);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const address = email.value.trim();
      const number = phone.value.trim();
      const subject = english ? 'Synaptik callback request' : 'Demande de contact Synaptik';
      const body = english
        ? 'Hi Jim,\n\nPlease get back to me.\nEmail: ' + address + (number ? '\nPhone: ' + number : '')
        : 'Bonjour Jim,\n\nJe souhaite être recontacté.\nE-mail : ' + address + (number ? '\nTéléphone : ' + number : '');
      link.href = 'mailto:jim@synaptikstudio.fr?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      result.hidden = false;
      link.click();
    });
  });
})();
