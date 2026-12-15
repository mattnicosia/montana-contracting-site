/* Google Analytics 4 and Google Tag Manager for montanacontracting.com.
   Every page loads this file and nothing else from Google.
   GA4 is set up here, once. The Tag Manager container (GTM-M8DZTNN6) must not add
   its own GA4 tag for G-1YKLCTB80N, or every visit is counted twice.
   gtag.js and gtm.js load after the page finishes, so they never compete with the hero image.
   Calls made before it arrives wait in dataLayer and are sent once it loads.
   Only the production host reports, so local builds, previews and tests stay out of the data. */
(function () {
  'use strict';
  var ID = 'G-1YKLCTB80N';
  var GTM = 'GTM-M8DZTNN6';
  if (location.hostname !== 'montanacontracting.com') return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });

  function add(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }
  function load() {
    add('https://www.googletagmanager.com/gtag/js?id=' + ID);
    add('https://www.googletagmanager.com/gtm.js?id=' + GTM);
  }
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load, { once: true });

  // Lead signals: taps on the phone number and email links, anywhere on the site.
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href^="tel:"], a[href^="mailto:"]');
    if (!link) return;
    var phone = link.getAttribute('href').indexOf('tel:') === 0;
    window.gtag('event', phone ? 'phone_click' : 'email_click', {
      link_location: location.pathname,
      link_text: (link.textContent || '').trim().slice(0, 60)
    });
  }, true);
})();
