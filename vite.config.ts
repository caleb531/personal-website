import postcssMixins from '@csstools/postcss-mixins';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { mdsvex } from 'mdsvex';
import postcssCustomMedia from 'postcss-custom-media';
import postcssNesting from 'postcss-nesting';
import type { UserConfig } from 'vite';
import { imagetools } from 'vite-imagetools';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';
import mdsvexConfig from './mdsvex.config.js';
import reloadBackend from './plugins/vite-plugin-reload-backend.ts';

// The build plugins and SvelteKit settings for the website
const config: UserConfig = {
  plugins: [
    // Compile Markdown routes before the Svelte plugin processes them
    mdsvex(mdsvexConfig),
    sveltekit({
      extensions: ['.svelte', ...mdsvexConfig.extensions],
      // Consult https://kit.svelte.dev/docs/integrations#preprocessors
      // for more information about preprocessors
      preprocess: [
        vitePreprocess(),
        // Per <https://github.com/sveltejs/kit/issues/11993>, move the Svelte
        // announcer inline styles to a CSS stylesheet to eliminate CSP issues
        {
          name: 'strip-announcer-inline-styles',
          markup: ({ content: code }) => {
            // SvelteKit's root component can put the announcer attributes on separate lines
            code = code.replace(
              /<div\s+id="svelte-announcer"\s[\s\S]*?>/,
              '<div id="svelte-announcer" aria-live="assertive" aria-atomic="true">'
            );

            return { code };
          }
        }
      ],

      // Give me the option of either serving the entire site via server-side
      // rendering (SSR) or as a static site (SSG); this can be controlled on a
      // per-environment basis
      adapter: adapterStatic(),

      // Content Security Policy
      csp: {
        // SvelteKit adds the quotes around CSP keywords in the generated policy
        directives: {
          'default-src': ['none'],
          'style-src': ['self'],
          'font-src': ['self', 'data:'],
          'img-src': ['self', 'data:'],
          // Allow GoatCounter only when analytics is enabled for this build
          'script-src': process.env.PUBLIC_ANALYTICS_SITE_ID
            ? ['self', 'https://gc.zgo.at']
            : ['self'],
          'worker-src': ['self', 'blob:'],
          'connect-src': process.env.PUBLIC_ANALYTICS_SITE_ID
            ? ['self', `https://${process.env.PUBLIC_ANALYTICS_SITE_ID}.goatcounter.com/count`]
            : ['self'],
          'base-uri': ['none']
        }
      }
    }),
    imagetools(),
    // Since vite-plugin-image-optimizer does not yet support image resizing
    // (although we hope this will be added soon via
    // <https://github.com/FatehAK/vite-plugin-image-optimizer/pull/35>), we
    // must still use vite-imagetools to handle resizing of JPEGs and PNGs,
    // while also using vite-plugin-image-optimizer to optimize SVGs
    ViteImageOptimizer({ test: /\.(svg)$/i }),
    reloadBackend({
      include: [
        'src/routes/**/+page.server.ts',
        'src/lib/*.ts',
        'src/projects/*.json',
        'src/contact-links/*.json'
      ]
    })
  ],
  css: {
    postcss: {
      plugins: [
        // Expand @apply calls and their @contents blocks from @mixin
        // definitions; remove the draft directives; see
        // <https://drafts.csswg.org/css-mixins/#mixin-rule>
        postcssMixins({ preserve: false }),
        // Replace named @custom-media breakpoints with ordinary media
        // conditions; see
        // <https://www.w3.org/TR/mediaqueries-5/#at-ruledef-custom-media>
        postcssCustomMedia({ preserve: false }),
        // Flatten standard CSS nesting after expanding mixins and media aliases
        // so browsers receive selectors without native nesting; see
        // <https://www.w3.org/TR/css-nesting-1/>
        postcssNesting()
      ]
    }
  },
  build: {
    // Allow us to conditionally enable sourcemaps on a per-environment basis
    // (this does not apply to development mode, since we are not building)
    sourcemap: Boolean(process.env.ENABLE_SOURCEMAPS),
    // Do not inline any assets as base64
    assetsInlineLimit: 0
  }
};

export default config;
