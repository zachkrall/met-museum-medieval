# The Medieval Department

An interactive image map of 4,389 objects from The Met's medieval collection. The Vite app is deployed as a Cloudflare Worker with static assets at [medieval.zachkrall.com](https://medieval.zachkrall.com/).

## Local development

Use Node 24 and pnpm 9. The old `canvas` dependency is only used by the atlas generation script; its native install step is not needed to build or run the site.

```sh
npx pnpm@9.1.4 install --frozen-lockfile --ignore-scripts
npx pnpm@9.1.4 dev
```

`public/` holds the original image sources and atlas generation inputs. Vite serves only `site-assets/`, which contains the assets used by the app.

## Deploy

```sh
npx pnpm@9.1.4 build
npx cf@1.2.0 deploy ./dist
```

The Worker is named `met-museum-medieval` from `package.json`, and its custom domain is configured in Cloudflare. Pushes to `main` build and deploy through Cloudflare Workers Builds.
