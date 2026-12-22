---
when: phase=port|fix, mode=app
level: should
check: review
evidence: https://docs.astro.build/en/guides/migrate-to-astro/from-gatsby/ ("Convert Gatsby's <StaticImage /> and <GatsbyImage /> components to Astro's own image integration components"); https://docs.astro.build/en/guides/images/ ("Images stored in the `public/` folder are never optimized"; processed images at `/_astro/my_image.hash.webp`); packs/gatsby-to-nextjs/mappings/original-behaviour.md (keep.01 to keep.04, Gatsby's image addresses)
---
# Images: gatsby-plugin-image and gatsby-remark-images

| id | Gatsby | Astro | Why |
|---|---|---|---|
| images.01 | `<StaticImage>` / `<GatsbyImage image={getImage(...)}>` | `<Image>` or `<Picture formats={[...]}>` from `astro:assets` with the image imported from `src/` | Astro resizes and writes `srcset` itself; the GraphQL `gatsbyImageData` goes away. |
| images.02 | An image in `static/` or named by a URL string | Keep it in `public/`: copied as is, never resized | Only images under `src/` (or imported) are processed. |
| images.03 | Resized files at `/static/<md5>/<digest>/<name>.<ext>` | Astro writes `/_astro/<name>.<hash>.<ext>`: the old image addresses stop answering | A feed, an external page or a search index that links an old image address gets a 404; keep the old files (gatsby-to-nextjs/keep.01) if that matters. |
| images.04 | gatsby-remark-images: a wrapper, a blurred placeholder and a `<picture>` around each markdown image | Astro optimises relative images in markdown itself; the wrapper and the placeholder are gone | The page looks the same once the image has loaded; the markup and the feed's HTML differ. |
