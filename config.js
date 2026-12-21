/* Pak Digi Empire: public site API location.
   Set this to the HTTPS address of the payment server when it is hosted on a
   different domain. Leave it empty when the same server serves this site.
   If the payment server is on another domain, also add that HTTPS origin to
   the connect-src part of the Content-Security-Policy meta tag in each HTML
   page. Set SITE_URL on the payment server to this site origin for CORS.
   Never put secret keys in this file. */
window.PDE_API_BASE = window.PDE_API_BASE || '';
