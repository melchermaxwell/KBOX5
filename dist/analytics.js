(() => {
  'use strict';
  // Keep double-click/offline use independent of session recording.
  if (!/^https?:$/.test(window.location.protocol)) return;

  const script = document.createElement('script');
  script.src = 'https://cdn.logr-in.com/LogRocket.min.js';
  script.crossOrigin = 'anonymous';
  script.async = true;
  script.onload = () => {
    if (window.LogRocket) window.LogRocket.init('jj0bj9/kbox5');
  };
  document.head.appendChild(script);
})();
