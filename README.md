# lntrl.dev portfolio

Single-page portfolio built with Astro, GSAP, Lenis, and modular HUD-anime scroll choreography.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
```

## Deployment

1. Build the site with `npm run build`
2. Copy the generated `dist/` directory to `/var/www/lntrl.dev/dist`
3. Use the example server block in `nginx/lntrl.dev.conf`
4. Install a Cloudflare Origin CA certificate on Nginx for `lntrl.dev`
5. Set Cloudflare SSL/TLS mode to `Full (strict)`
6. Reload Nginx after certificate paths and root paths match your server

## Cloudflare and SSL

If Cloudflare shows `525 SSL handshake failed`, the problem is between Cloudflare and your origin server, not between the browser and Cloudflare.

Use this checklist:

1. Make sure Nginx serves `lntrl.dev` on port `443`
2. Install a valid Cloudflare Origin CA certificate on the origin
3. Put the certificate and key on the paths used by `nginx/lntrl.dev.conf`
4. Keep Cloudflare SSL/TLS mode on `Full (strict)` once the origin certificate is installed
5. Verify that `www.lntrl.dev` redirects to `https://lntrl.dev`

The example Nginx config in `nginx/lntrl.dev.conf` is written for that flow.
