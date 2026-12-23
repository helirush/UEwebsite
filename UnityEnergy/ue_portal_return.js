/**
 * ue_portal_return.js
 * Fixes Customer / Partner / Investor "return" links that 404 when
 * UnityEnergy is served as HTTP document root (Founder :8801).
 *
 * passwords + customer pages often use ../../UnityEnergy/customer-portals.html
 * which resolves to /UnityEnergy/... — missing on UE-as-root servers.
 * On production/eWebmaster root (path contains /UnityEnergy/), links stay as-is.
 */
(function () {
  'use strict';

  function pagePath() {
    return String(window.location.pathname || '');
  }

  /** True when site is served with UnityEnergy folder in the URL path. */
  function underUnityEnergyFolder() {
    return /\/UnityEnergy\//i.test(pagePath());
  }

  /**
   * Rewrite a resolved URL pathname for the active server layout.
   * UE-as-root: strip /UnityEnergy/ prefix so /UnityEnergy/foo → /foo
   * Nested: ensure UnityEnergy pages stay under /UnityEnergy/
   */
  function rewritePathname(pathname) {
    var p = String(pathname || '');
    if (!p) return p;
    if (underUnityEnergyFolder()) {
      // Partner/investor pages sometimes climb one level too far (../../../customer-portals)
      // and land on /customer-portals.html instead of /UnityEnergy/customer-portals.html
      if (/^\/(customer-portals\.html)(\/|$)/i.test(p)) {
        return '/UnityEnergy' + p;
      }
      return p;
    }
    // UE document root (e.g. :8801) — UnityEnergy folder does not exist as a path segment
    if (/\/UnityEnergy\//i.test(p)) {
      p = p.replace(/\/UnityEnergy\//i, '/');
    }
    return p;
  }

  function fixAnchor(a) {
    if (!a || !a.getAttribute) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || /^javascript:/i.test(raw) || /^mailto:/i.test(raw)) return;
    if (raw.indexOf('UnityEnergy') < 0 && raw.indexOf('customer-portals') < 0) return;
    try {
      var abs = new URL(raw, window.location.href);
      // Only same-origin rewrites
      if (abs.origin !== window.location.origin) return;
      var nextPath = rewritePathname(abs.pathname);
      if (nextPath === abs.pathname) return;
      a.setAttribute('href', nextPath + abs.search + abs.hash);
    } catch (_e) {}
  }

  function fixAll() {
    var list = document.querySelectorAll('a[href]');
    for (var i = 0; i < list.length; i++) fixAnchor(list[i]);
  }

  // Expose for portal pages that navigate via JS
  window.ueResolveReturnHref = function (href) {
    try {
      var abs = new URL(String(href || ''), window.location.href);
      if (abs.origin !== window.location.origin) return String(href || '');
      return rewritePathname(abs.pathname) + abs.search + abs.hash;
    } catch (_e) {
      return String(href || '');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixAll);
  } else {
    fixAll();
  }
  // Catch late-injected nav
  window.setTimeout(fixAll, 0);
  window.setTimeout(fixAll, 250);
})();
