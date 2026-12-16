import { cp, mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import MarkdownIt from 'markdown-it';
import slugify from 'slugify';
import { buildAllCss } from './src/_config/events/build-css.js';

export default function (eleventyConfig) {
  const markdown = new MarkdownIt({ html: false });
  eleventyConfig.addFilter('markdown', value => markdown.render(value));

  // Give every Markdown h2/h3 an id and a self-link, so sections can be cited.
  eleventyConfig.amendLibrary('md', md => {
    md.core.ruler.push('heading_anchors', state => {
      const tokens = state.tokens;
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token.type !== 'heading_open' || !['h2', 'h3'].includes(token.tag)) continue;
        const inline = tokens[i + 1];
        const id = slugify(inline.content, { lower: true, strict: true });
        token.attrSet('id', id);
        const open = new state.Token('html_inline', '', 0);
        open.content = `<a class="heading-anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>`;
        inline.children.push(open);
      }
    });
  });

  // Eleventy Excellent's PostCSS/Tailwind token pipeline.
  eleventyConfig.on('eleventy.before', async () => {
    await buildAllCss();
    await mkdir('public/assets/css', { recursive: true });
    await cp('src/_includes/css/global.css', 'public/assets/css/global.css');
    await cp('src/_includes/css/benchmark.css', 'public/assets/css/benchmark.css');
  });
  eleventyConfig.addWatchTarget('src/assets/css');
  eleventyConfig.addWatchTarget('../leaderboard/runs.json');

  eleventyConfig.addPassthroughCopy({ public: '.' });
  eleventyConfig.addPassthroughCopy({ 'src/assets/fonts': 'assets/fonts' });
  eleventyConfig.addPassthroughCopy({ 'src/assets/images/*.webp': 'assets/images' });
  eleventyConfig.addPassthroughCopy({ 'src/assets/scripts/benchmark.js': 'assets/js/benchmark.js' });
  eleventyConfig.addPassthroughCopy({ 'src/assets/scripts/flow-example.js': 'assets/js/flow-example.js' });

  eleventyConfig.addAsyncShortcode('icon', async name => {
    if (!['file-text', 'database', 'download', 'wrench', 'route'].includes(name)) {
      throw new Error(`Unknown site icon: ${name}`);
    }
    const svg = await readFile(resolve('node_modules/lucide-static/icons', `${name}.svg`), 'utf8');
    return svg.replace('<svg', '<svg aria-hidden="true" focusable="false" class="resource-icon"');
  });

  eleventyConfig.addAsyncShortcode('templateSvg', async name => {
    if (!['divider/waves', 'misc/logo'].includes(name)) {
      throw new Error(`Unknown Eleventy Excellent SVG: ${name}`);
    }
    return readFile(resolve('src/assets/svg', `${name}.svg`), 'utf8');
  });

  return {
    dir: { input: 'src', includes: '_includes', layouts: '_layouts', data: '_data', output: 'dist' },
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
    templateFormats: ['md', 'njk'],
  };
}
