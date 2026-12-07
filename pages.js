document.addEventListener('DOMContentLoaded', function () {
  // 1. Dynamic Footer Year
  var yearEl = document.getElementById('yearNow');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // 2. Mobile Menu Toggle
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      navLinks.classList.toggle('open');
    });
  }

  // 3. Services Audience Filter Tabs (services.html)
  var serviceTabs = document.querySelectorAll('[data-service-filter]');
  var serviceCards = document.querySelectorAll('[data-service-group]');
  if (serviceTabs.length) {
    serviceTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        serviceTabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        var group = tab.getAttribute('data-service-filter');
        serviceCards.forEach(function (card) {
          var match = group === 'all' || card.getAttribute('data-service-group') === group;
          card.style.display = match ? 'block' : 'none';
        });
      });
    });
  }

  // 4. Live Job Board Search & Filter (jobs.html)
  var jobSearch = document.getElementById('jobSearch');
  var jobCategory = document.getElementById('jobCategory');
  var jobCity = document.getElementById('jobCity');
  var jobCards = document.querySelectorAll('.job-item');
  var jobCount = document.getElementById('jobCount');

  function filterJobs() {
    if (!jobCards.length) return;
    var q = (jobSearch ? jobSearch.value : '').toLowerCase().trim();
    var cat = (jobCategory ? jobCategory.value : 'all').toLowerCase();
    var city = (jobCity ? jobCity.value : 'all').toLowerCase();
    var visible = 0;

    jobCards.forEach(function (card) {
      var title = (card.getAttribute('data-title') || '').toLowerCase();
      var cCat = (card.getAttribute('data-category') || '').toLowerCase();
      var cCity = (card.getAttribute('data-city') || '').toLowerCase();

      var okQ = !q || title.indexOf(q) !== -1 || cCity.indexOf(q) !== -1;
      var okCat = cat === 'all' || cCat === cat;
      var okCity = city === 'all' || cCity === city;

      if (okQ && okCat && okCity) {
        card.style.display = 'flex';
        visible++;
      } else {
        card.style.display = 'none';
      }
    });

    if (jobCount) {
      jobCount.textContent = visible + ' open position' + (visible === 1 ? '' : 's') + ' found';
    }
  }

  if (jobSearch) jobSearch.addEventListener('input', filterJobs);
  if (jobCategory) jobCategory.addEventListener('change', filterJobs);
  if (jobCity) jobCity.addEventListener('change', filterJobs);

  // 5. FAQ Accordion (contact.html)
  document.querySelectorAll('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.parentElement.classList.toggle('open');
    });
  });

  // 6. Contact Form Submission (contact.html)
  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('cName').value.trim();
      var mobile = document.getElementById('cMobile').value.trim();
      var topic = document.getElementById('cTopic').value;
      var msg = document.getElementById('cMessage').value.trim();
      var status = document.getElementById('contactStatus');

      if (!name || mobile.length < 10 || !msg) {
        status.textContent = '⚠️ Please enter your name, 10-digit mobile number, and message.';
        return;
      }

      status.textContent = '✅ Message received! Opening WhatsApp for instant support...';
      var waText = 'Hi Zeebrev Team, I am ' + name + ' (' + mobile + '). Inquiry: ' + topic + ' — ' + msg;
      setTimeout(function () {
        window.open('https://wa.me/918496555787?text=' + encodeURIComponent(waText), '_blank');
        contactForm.reset();
      }, 900);
    });
  }
});