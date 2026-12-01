(function () {
  var PHONE_WA = '923394735212';
  var EMAIL = 'ahmadhassan@gmail.com';

  var btn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  var form = document.getElementById('quoteForm');
  var note = document.getElementById('formNote');
  var mode = 'whatsapp';
  form.querySelectorAll('button[type=submit]').forEach(function (b) {
    b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var name = (d.get('name') || '').trim();
    var phone = (d.get('phone') || '').trim();
    var service = d.get('service');
    var message = (d.get('message') || '').trim();
    if (!name || !phone || !message) {
      note.textContent = 'Please fill in your name, phone and a short description of the job.';
      return;
    }
    note.textContent = '';
    var text = 'Hello ZenoClean, I would like a quote.\n\nName: ' + name + '\nPhone: ' + phone +
      '\nService: ' + service + '\nJob details: ' + message;
    if (mode === 'email') {
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Quote request: ' + service) +
        '&body=' + encodeURIComponent(text);
    } else {
      window.open('https://wa.me/' + PHONE_WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
  });

  var tabs=document.querySelectorAll('.tab');
  tabs.forEach(function(t){t.addEventListener('click',function(){
    tabs.forEach(function(x){x.setAttribute('aria-selected','false')});
    document.querySelectorAll('.check-panel').forEach(function(p){p.classList.remove('active')});
    t.setAttribute('aria-selected','true');
    document.getElementById(t.getAttribute('aria-controls')).classList.add('active');
  });});
  // AI chat widget
  var chat = document.createElement('script');
  chat.src = 'chatbot.js';
  document.body.appendChild(chat);
})();
