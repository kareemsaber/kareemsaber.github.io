# Karim Saber · Professional portfolio

A static Next.js portfolio with five software case studies, an experience page and a downloadable professional CV. The intended GitHub Pages host is `https://kareemsaber.github.io/`.

## Local startup

Use Node.js 24 or a compatible newer version and npm.

```sh
npm ci
npm run build
npm run preview
```

Open `http://127.0.0.1:4173/`. The preview serves the static `out/` directory. Use `npm run dev` for development.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
npm run verify:export
npx playwright install chromium
npm test
```

The Playwright suite serves the output on port 4174. In PowerShell, set `$env:PLAYWRIGHT_CHANNEL='msedge'` to use an installed Microsoft Edge browser. The private review mode uses port 4173 and requires its locally prepared review assets.

## Maintenance

### Local owner editor

From the review preview, open **Edit portfolio** in the footer or visit
`http://127.0.0.1:4173/__owner/`. Restart the server with `npm run preview -- --review`
if the standard release preview is running. The review build is available from
`.\.private\build-review.ps1` on the portfolio workstation.

- **Photo.** Choose a JPEG, PNG, or WebP and select **Save photo**. Home and About use
  the new local photo on reload. The editor stores an optimized WebP in
  `.private/owner/portrait.webp`. After approval, that WebP can replace
  `public/images/karim-saber.webp` in the existing asset inventory.
- **Projects.** Add a draft or choose **Edit** beside an existing project. Edit its
  summary, case-study text, capabilities, architecture and technologies. Save to
  rebuild the static review. Use **Rebuild preview** if saved changes need a new build.
- **Project media.** Upload JPEG, PNG, or WebP photos up to 12 MB each and MP4 or
  WebM videos up to 250 MB each. Add titles and descriptions, choose the first
  uploaded photo as a cover, and remove uploaded items or hide individual original
  assets from the case study. Uploaded files are stored in `.private/owner/media/`.
- **Remove and restore.** **Remove** takes a project and its media off the local
  gallery and case route. **Restore** brings back the saved project. The local
  record and original files are kept for restoration.
- **Release.** The editor saves local additions and changes in
  `.private/owner/projects.json`. Once you approve them, apply reviewed edits to
  the matching entry in `src/content/base-projects.json`, or put a new project
  in `src/content/additional-projects.json`. Use an approved public path and
  asset inventory entry for any cleared media, then run the release checks.

The editor is served by the loopback review process. The GitHub Pages build
contains the portfolio and its persistent browser theme preference.

### Source maintenance

- Edit professional details in `src/content/profile.ts` and built-in project content in `src/content/base-projects.json`. A project slug defines its permanent URL. New projects use a default cover and sharing image until you supply a cover photo, `illustration`, or `socialImage` and register the corresponding public assets.
- Keep the CV at `public/cv/karim-saber-cv.pdf`. When there is a verified live portfolio address, add it to the PDF and recheck the download and its links.
- Update `scripts/public-assets.json` for additions and replacements. Keep application originals and internal material outside `public/`. Test optimized media on demand and retain applicable third-party credits.
- Shared UI is in `src/components/`. Design tokens and layout are in `src/styles/`. Recheck the smallest layout and keyboard behavior after visual changes.
- Use the privacy-scrubbed build for the public repository. The owner review build uses local-only inputs and must remain outside Git and the deployment artifact.

## GitHub Pages

After the owner approves the final site and publication assets, verify authenticated access as `kareemsaber` and confirm availability of `kareemsaber/kareemsaber.github.io`. Use the repository root as the domain root. Select **GitHub Actions** as the Pages source.

The workflow runs validation on `main` pushes and pull requests. Publishing requires a manual run from `main` with the `publish` input enabled. The build uploads only `out/`, and its deploy job uses the `github-pages` environment and the minimum Pages and OIDC write permissions. Verify the deployed routes, CV, images and any approved media over HTTPS. [Official GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

If an application demo is cleared for release, place the cleared derivatives under `public/media/` and register each exact path under `approvedApplicationAssets`. The listed full demo enables the case study’s media. Keep its poster, preview, gallery, runtime and attribution in sync with the project entry. Review deployment output with `npm run verify:export` before dispatching the workflow. [Next.js static export documentation](https://nextjs.org/docs/app/guides/static-exports)
