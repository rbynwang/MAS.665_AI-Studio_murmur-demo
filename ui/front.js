/* The site's bare address opens the front page (pitch/). An address that names one of the demo's views (#split, #data,
   #user), or carries a live network's address (?live=), was made for the demo page and is taken there whole. */
(function () {
  'use strict';
  const view = ['#split', '#data', '#user'].includes(location.hash), live = new URLSearchParams(location.search).has('live');
  location.replace(view || live ? 'demo.html' + location.search + location.hash : 'pitch/');
})();
