import { FrontMatter } from "./node_modules/@jackyzha0/quartz/quartz/plugins/transformers/frontmatter"
import { ObsidianFlavoredMarkdown } from "./node_modules/@jackyzha0/quartz/quartz/plugins/transformers/ofm"
import { GitHubFlavoredMarkdown } from "./node_modules/@jackyzha0/quartz/quartz/plugins/transformers/gfm"
import { CrawlLinks } from "./node_modules/@jackyzha0/quartz/quartz/plugins/transformers/links"
import { RemoveDrafts } from "./node_modules/@jackyzha0/quartz/quartz/plugins/filters/draft"
import { emit } from "./site/emit.mjs"

export default {
  configuration: { locale: "en-US", ignorePatterns: ["**/templates/**", "**/private/**"] },
  plugins: {
    transformers: [
      FrontMatter(),
      ObsidianFlavoredMarkdown({
        mermaid: false,
        callouts: false,
        parseTags: false,
        enableYouTubeEmbed: false,
        enableVideoEmbed: false,
      }),
      GitHubFlavoredMarkdown(),
      CrawlLinks({
        markdownLinkResolution: "shortest",
        externalLinkIcon: false,
        prettyLinks: false,
      }),
    ],
    filters: [RemoveDrafts()],
    emitters: [{ name: "Yap", emit }],
  },
}
