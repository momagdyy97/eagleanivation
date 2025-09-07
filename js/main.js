// Highlight active nav link based on current page
(function(){
  var path = location.pathname.replace(/\/+$/, '');
  document.querySelectorAll('.navbar .nav-link').forEach(function(a){
    var href = a.getAttribute('href').replace(/\/+$/, '');
    if (href && (href === path || (href.endsWith('index.html') && (path === '' || path === '/')))) {
      a.parentElement.classList.add('active');
    }
  });
})();

// Contact form handling (stays same, with friendly feedback)
var contactForm = document.getElementById('contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', function(e) {
    e.preventDefault();
    var btn = contactForm.querySelector('button[type="submit"]');
    var status = document.getElementById('contact-status');
    status.className = '';
    status.textContent = '';
    btn.disabled = true;

    var payload = {
      name: contactForm.name.value.trim(),
      email: contactForm.email.value.trim(),
      phone: contactForm.phone.value.trim(),
      message: contactForm.message.value.trim()
    };

    if (!payload.name || !payload.email || !payload.message) {
      status.className = 'alert alert-warning show';
      status.textContent = 'Please fill Name, Email and Message.';
      btn.disabled = false;
      return;
    }

    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(r => r.json())
    .then(data => {
      if (data.ok) {
        status.className = 'alert alert-success show';
        status.textContent = data.sent
          ? 'Thanks! Your message has been sent.'
          : 'Thanks! Message received (email not configured yet).';
        contactForm.reset();
      } else {
        throw new Error(data.error || 'Unknown error');
      }
    })
    .catch(() => {
      status.className = 'alert alert-danger show';
      status.textContent = 'Sorry—something went wrong. Please try again later.';
    })
    .finally(() => { btn.disabled = false; });
  });
}
