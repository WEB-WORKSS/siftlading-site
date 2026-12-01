# Siftlanding website

Public marketing site, interactive demo at `/demo`, legal pages and contact form for Siftlanding. It has no dependencies and needs Node 20 or later.

```
node build.mjs     # writes dist/
node server.mjs    # local preview at http://localhost:4173 (also handles POST /api/contact)
```

## Structure
- `site.config.json`: name, domain, email, linkedin, stage, team and contact endpoint. Set these values once and they flow to every page, the footer, the legal pages and the metadata.
- `src/pages/*.html`: page content. The first line holds the page's route, title and description.
- `src/assets/`: CSS, JS (`site.js` for shared behaviour, `demo.js` for the demo), logo and favicon.
- `aws/contact-handler/`: a Lambda handler for the contact form (API Gateway → Lambda → DynamoDB). It is not deployed.
- `dist/`: the build output. Every route is `<route>/index.html`, plus `404.html` and `robots.txt`, and `sitemap.xml` once a domain is set.

## Before publishing
1. **Domain and email:** set `domain` (e.g. `siftlading.com`) and `email` (an address on that domain) in `site.config.json`, then rebuild. This adds canonical URLs, `sitemap.xml`, and the email in the footer, contact page and legal pages.
2. **Team:** add founders to `team` as `{ "name", "title", "linkedin", "photo" }`. `/about#team` only renders once someone is listed.
3. **Legal entity:** set `legalName` once the company is registered. Have the Privacy Policy and Terms reviewed by counsel.
4. **Contact form in production:** deploy `aws/contact-handler` behind an API Gateway route, or any endpoint that accepts the same JSON, and set `contactEndpoint`. On a static host without it, the form shows an error.
5. **Pricing:** all prices are labelled "Proposed". Update `src/pages/pricing.html` when they're confirmed.
6. **AWS status:** every service is marked "Proposed" on `/technology`. Change a tag to deployed only once that component actually runs.

## Hosting
Any static host works: S3 + CloudFront (set the error document to `404.html`), Amplify Hosting, Netlify or Vercel. Upload the contents of `dist/`.

## Sources used on the site
ATRI, *New Research Documents Substantial Financial and Safety Impacts from Truck Driver Detention* (Sept 2024): https://truckingresearch.org/2024/09/new-research-documents-substantial-financial-and-safety-impacts-from-truck-driver-detention/
