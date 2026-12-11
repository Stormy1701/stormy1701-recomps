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

  // Latest posts, read from posts.json (newest first).
  // A post opens here on the site in a dialog. Its full text comes from "body" (Markdown) in
  // posts.json, or, when "link" is a GitHub release, from that release's notes.
  var postsList = document.getElementById('posts-list');
  if (postsList) {
    var section = document.getElementById('news');
    var limit = parseInt(postsList.getAttribute('data-limit'), 10) || 3;
    var dlg = document.getElementById('news-dlg');
    var dlgMeta = document.getElementById('news-dlg-meta');
    var dlgTitle = document.getElementById('news-dlg-title');
    var dlgBody = document.getElementById('news-dlg-body');
    var releaseCache = {};

    var esc = function (t) {
      return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    var safeUrl = function (u) { return /^(https?:\/\/|#|\/|[\w.-]+(\/|$))/i.test(u) && !/^\s*javascript:/i.test(u) ? u : ''; };

    // Small Markdown renderer: headings, lists, images, links, bold, italic, code. Text is escaped first.
    var inline = function (t) {
      var codes = [];
      t = esc(t).replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
      t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, u) {
        u = safeUrl(u); return u ? '<img src="' + u + '" alt="' + alt + '" loading="lazy">' : '';
      });
      t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, txt, u) {
        u = safeUrl(u); if (!u) return txt;
        var ext = /^https?:/i.test(u);
        return '<a href="' + u + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + txt + '</a>';
      });
      t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
      t = t.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>').replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
      return t.replace(/\u0000(\d+)\u0000/g, function (_, i) { return '<code>' + codes[i] + '</code>'; });
    };
    var markdown = function (md) {
      var out = [], para = [], list = null;
      var flushPara = function () { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
      var flushList = function () { if (list) { out.push('<' + list.tag + '>' + list.items.join('') + '</' + list.tag + '>'); list = null; } };
      String(md).replace(/\r/g, '').split('\n').forEach(function (line) {
        var m;
        if (!line.trim()) { flushPara(); flushList(); }
        else if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
          flushPara(); flushList();
          var lvl = Math.min(6, m[1].length + 2);
          out.push('<h' + lvl + '>' + inline(m[2]) + '</h' + lvl + '>');
        }
        else if ((m = line.match(/^\s*([-*+]|\d+\.)\s+(.*)$/))) {
          flushPara();
          var tag = /\d/.test(m[1]) ? 'ol' : 'ul';
          if (list && list.tag !== tag) flushList();
          if (!list) list = { tag: tag, items: [] };
          list.items.push('<li>' + inline(m[2]) + '</li>');
        }
        else if (list && /^\s+\S/.test(line)) { list.items[list.items.length - 1] = list.items[list.items.length - 1].replace(/<\/li>$/, ' ' + inline(line.trim()) + '</li>'); }
        else { flushList(); para.push(line.trim()); }
      });
      flushPara(); flushList();
      return out.join('\n');
    };

    var ghRelease = function (link) {
      var m = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/releases\/tag\/([^/?#]+)/.exec(link || '');
      return m ? { api: 'https://api.github.com/repos/' + m[1] + '/' + m[2] + '/releases/tags/' + m[3], url: link } : null;
    };
    var hasFullText = function (p) { return !!(p.body || ghRelease(p.link)); };

    var fillMeta = function (el, p) {
      el.textContent = '';
      var time = document.createElement('time');
      time.dateTime = p.date;
      time.textContent = new Date(p.date + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      el.appendChild(time);
      if (p.tag) {
        var tag = document.createElement('span');
        tag.className = 'post__tag';
        tag.textContent = p.tag;
        el.appendChild(tag);
      }
    };

    var openPost = function (p) {
      if (p.color) dlg.style.setProperty('--c', 'var(--' + p.color + ')'); else dlg.style.removeProperty('--c');
      fillMeta(dlgMeta, p);
      dlgTitle.textContent = p.title;
      var gh = ghRelease(p.link);
      var footer = gh ? '<p class="news-dlg__src"><a href="' + esc(gh.url) + '" target="_blank" rel="noopener">View this release and its downloads on GitHub →</a></p>' : '';
      if (p.body) {
        dlgBody.innerHTML = markdown(Array.isArray(p.body) ? p.body.join('\n') : p.body) + footer;
      } else if (gh) {
        dlgBody.innerHTML = '<p class="news-dlg__loading">Loading…</p>';
        var got = releaseCache[gh.api] || (releaseCache[gh.api] = fetch(gh.api, { headers: { Accept: 'application/vnd.github+json' } })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }));
        got.then(function (rel) {
          if (dlgTitle.textContent !== p.title) return;
          dlgBody.innerHTML = markdown(rel.body || '') + footer;
        }).catch(function () {
          delete releaseCache[gh.api];
          if (dlgTitle.textContent !== p.title) return;
          dlgBody.innerHTML = '<p>' + esc(p.text) + '</p>' + footer;
        });
      }
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      dlg.scrollTop = 0;
    };

    if (dlg) {
      var closeDlg = function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
      dlg.querySelector('.news-dlg__close').addEventListener('click', closeDlg);
      dlg.addEventListener('click', function (ev) { if (ev.target === dlg) closeDlg(); });
    }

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
          fillMeta(meta, p);
          var h = document.createElement('h3');
          h.textContent = p.title;
          var body = document.createElement('p');
          body.textContent = p.text;
          li.append(meta, h, body);
          if (dlg && hasFullText(p)) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'card__link post__open';
            btn.textContent = (p.linkText || 'Read more') + ' →';
            btn.addEventListener('click', function () { openPost(p); });
            li.appendChild(btn);
          } else if (p.link) {
            var a = document.createElement('a');
            a.className = 'card__link';
            a.href = p.link;
            if (/^https?:/i.test(p.link)) { a.target = '_blank'; a.rel = 'noopener'; }
            a.textContent = (p.linkText || 'Read more') + ' →';
            li.appendChild(a);
          }
          postsList.appendChild(li);
        });
      })
      .catch(function () { if (section) section.hidden = true; });
  }
})();
