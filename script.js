// HubWorks Studio — site interactions
(function () {
  document.documentElement.classList.remove('no-js');

  // Year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Sticky nav border
  var nav = document.querySelector('.nav');
  var onScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var toggle = document.querySelector('.nav__toggle');
  var setOpen = function (open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('is-open')); });
  document.querySelectorAll('.nav__links a').forEach(function (a) {
    a.addEventListener('click', function () { setOpen(false); });
  });

  // Scroll reveal (also triggers progress bars)
  var targets = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 80 + 'ms';
      io.observe(el);
    });
  } else {
    targets.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // Newsletter form → Kit (kit.com)
  // Put your Kit form ID here: Kit → Grow → Landing Pages & Forms → your form → the number in its URL.
  var KIT_FORM_ID = '';

  var form = document.getElementById('signup');
  if (form) {
    var msg = form.querySelector('.contact__msg');
    var button = form.querySelector('button');
    var say = function (text, ok) {
      msg.className = 'contact__msg ' + (ok ? 'is-ok' : 'is-err');
      msg.textContent = text;
    };
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = form.querySelector('input');
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('Please enter a valid email address.', false);
      if (!KIT_FORM_ID) return say('Signups aren’t open yet. Please check back soon.', false);

      var data = new FormData();
      data.append('email_address', email);
      button.disabled = true;
      say('Signing you up…', true);
      fetch('https://app.kit.com/forms/' + KIT_FORM_ID + '/subscriptions', {
        method: 'POST', body: data, headers: { Accept: 'application/json' }
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j.status !== 'failed') {
            say('Almost done: check your inbox to confirm your subscription.', true);
            form.reset();
          } else {
            say('Something went wrong. Please try again.', false);
          }
        })
        .catch(function () { say('Couldn’t reach the signup service. Please try again.', false); })
        .then(function () { button.disabled = false; });
    });
  }

  // YouTube: load the player only when someone clicks play (privacy-enhanced mode)
  document.querySelectorAll('.yt[data-yt]').forEach(function (el) {
    el.addEventListener('click', function (ev) {
      if (el.classList.contains('is-playing')) return;
      ev.preventDefault();
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(el.getAttribute('data-yt')) + '?autoplay=1&rel=0';
      frame.title = el.getAttribute('data-title') || 'YouTube video';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      el.replaceChildren(frame);
      el.classList.add('is-playing');
      el.removeAttribute('href');
    });
  });

  // Latest posts, read from posts.json (newest first)
  var postsList = document.getElementById('posts-list');
  if (postsList) {
    var section = document.getElementById('news');
    var limit = parseInt(postsList.getAttribute('data-limit'), 10) || 3;
    fetch('posts.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (posts) {
        posts = posts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, limit);
        if (!posts.length) throw new Error('empty');
        posts.forEach(function (p) {
          var li = document.createElement('li');
          li.className = 'post';
          if (p.color) li.style.setProperty('--c', 'var(--' + p.color + ')');
          var meta = document.createElement('p');
          meta.className = 'post__meta';
          var time = document.createElement('time');
          time.dateTime = p.date;
          time.textContent = new Date(p.date + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
          meta.appendChild(time);
          if (p.tag) {
            var tag = document.createElement('span');
            tag.className = 'post__tag';
            tag.textContent = p.tag;
            meta.appendChild(tag);
          }
          var h = document.createElement('h3');
          h.textContent = p.title;
          var body = document.createElement('p');
          body.textContent = p.text;
          li.append(meta, h, body);
          if (p.link) {
            var a = document.createElement('a');
            a.className = 'card__link';
            a.href = p.link;
            a.textContent = (p.linkText || 'Read more') + ' →';
            li.appendChild(a);
          }
          postsList.appendChild(li);
        });
      })
      .catch(function () { if (section) section.hidden = true; });
  }
})();
