// The data integrations/gatsby-assets.mjs hands to the pages: what Gatsby's image and manifest plugins computed at build time.
declare module 'virtual:gatsby-assets' {
  interface FluidImage {
    base64?: string;
    aspectRatio: number;
    src: string;
    srcSet: string;
    srcSetType: string;
    sizes: string;
    originalImg: string;
    presentationWidth: number;
  }
  interface ImageData {
    layout: 'constrained';
    backgroundColor: string;
    width: number;
    height: number;
    images: {
      fallback: { src: string; srcSet: string; sizes: string };
      sources: Array<{ srcSet: string; type: string; sizes: string }>;
    };
  }
  const assets: {
    /** gatsby-remark-images, by the image file's path from the project root */
    markdown: Record<string, { fluid: FluidImage; webp: FluidImage }>;
    /** gatsby-source-filesystem publicURL of a frontmatter file, by its path from the project root */
    publicURLs: Record<string, string>;
    /** gatsby-plugin-image data of the avatar */
    avatar: ImageData | null;
    /** md5 of the manifest icon, the `?v=` of every icon address */
    iconDigest: string;
    iconSizes: number[];
    themeColor: string;
  };
  export default assets;
}
