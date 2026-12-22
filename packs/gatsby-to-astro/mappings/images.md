---
when: phase=port|fix, mode=app
level: should
check: review
evidence: packs/gatsby-to-astro/proof/PORT-LOG.md (entries 6, 10, 11, 12); packs/gatsby-to-astro/examples/lumen/port/src/assets/styles/gatsby-images.css; https://docs.astro.build/en/guides/migrate-to-astro/from-gatsby/ ("Convert Gatsby's <StaticImage /> and <GatsbyImage /> components to Astro's own image integration components"); https://docs.astro.build/en/guides/images/ ("Images stored in the `public/` folder are never optimized"; processed images at `/_astro/my_image.hash.webp`); packs/gatsby-to-nextjs/mappings/original-behaviour.md (keep.01 to keep.04, Gatsby's image addresses)
---
# Images: gatsby-plugin-image and gatsby-remark-images

| id | Gatsby | Astro | Why |
|---|---|---|---|
| images.01 | `<StaticImage>` / `<GatsbyImage image={getImage(...)}>` | `<Image>` or `<Picture formats={[...]}>` from `astro:assets` with the image imported from `src/` | Astro resizes and writes `srcset` itself; the GraphQL `gatsbyImageData` goes away. |
| images.02 | An image in `static/` or named by a URL string | Keep it in `public/`: copied as is, never resized | Only images under `src/` (or imported) are processed. |
| images.03 | Resized files at `/static/<md5>/<digest>/<name>.<ext>` | Astro writes `/_astro/<name>.<hash>.<ext>`: the old image addresses stop answering | A feed, an external page or a search index that links an old image address gets a 404; keep the old files (gatsby-to-nextjs/keep.01) if that matters. |
| images.04 | gatsby-remark-images: a wrapper, a blurred placeholder and a `<picture>` around each markdown image | Astro optimises relative images in markdown itself; the wrapper and the placeholder are gone | The page looks the same once the image has loaded; the markup and the feed's HTML differ. |
| images.05 | A markdown image written `![...](/image.jpg)`: gatsby-remark-images resolves it next to the markdown file | Rewrite `/x` to `./x` in a remark plugin before Astro's image step | Astro reads `/image.jpg` as a file of `public/`; four lumen posts would lose their image. |
| images.06 | gatsby-remark-images' block wrapper (at most `maxWidth`, at the image's aspect ratio) and gatsby-plugin-image's `inline-block; vertical-align: top` wrapper | Style Astro's bare `<img>` the same way: markdown images `display: block; width: 100%; max-width: <maxWidth>; height: auto` through a wrapper class; a constrained image `vertical-align: top` | Astro writes the file's width and height and drops classes set on markdown image nodes: the image is drawn at full height, and an inline image adds space under it (8 dp on lumen's sidebar). |
| images.07 | `<GatsbyImage>` writes a sizer image, a placeholder box, the image and a `<noscript>` copy with Gatsby's image addresses | Accept the difference with `<Picture>`: one image, no copy | The structure check reads the original's copy as the link's text; matching it means writing Gatsby's markup and addresses by hand, which is not a port to astro:assets. |
