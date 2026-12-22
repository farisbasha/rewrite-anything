// The original's `useStaticQuery` for siteMetadata: the same values, imported from content/config.json at build time (data.02).
import config from "../../content/config.json";

const useSiteMetadata = () => config;

export { useSiteMetadata };
