# NiemandWeet

## Cloudflare

```powershell
npm install
npm run dev
npm run build
npm run typecheck
cf d1 migrations apply eb41a40f-ba7e-4d55-b101-7827e20af4f9 --dir migrations
cf deploy
```

The app uses the `kok` D1 database for slide settings and uploaded-slide metadata.
Uploaded images are temporarily stored as data URLs in D1 and are limited to 900 KB.
R2 is not yet enabled for the Cloudflare account.

