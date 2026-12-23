import { readFileSync } from 'node:fs';
import { runnerImport, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Writes the page for teachers into its two files, each in the language it names (T280). */
function teachersPages(): Plugin {
  return {
    name: 'teachers-pages',
    transformIndexHtml: {
      // After Vite's own work: the fonts' addresses are the page's, not those of a style sheet.
      order: 'post',
      async handler(html) {
        if (!html.includes('<!--teachers:body-->')) return html;
        const { module } =
          await runnerImport<typeof import('./src/teachers/page')>('./src/teachers/page.ts');
        const { head, body } = module.teachersPage(html.includes('<html lang="fr">') ? 'fr' : 'en');
        const css = readFileSync('src/teachers/page.css', 'utf8');
        return html
          .replace('<!--teachers:head-->', () => `${head}\n    <style>\n${css}    </style>`)
          .replace('<!--teachers:body-->', () => body);
      },
    },
  };
}

// The game is served from https://<user>.github.io/la-vie-des-crevettes/,
// so every built path must start with the repository name.
export default defineConfig({
  base: '/la-vie-des-crevettes/',
  plugins: [teachersPages()],
  build: {
    target: 'es2022',
    // Phaser alone is larger than Vite's default warning size.
    chunkSizeWarningLimit: 1800,
    rolldownOptions: {
      // The game, the atelier that shows the art (docs/14-art-production.md), and the page for
      // teachers in each language (src/teachers/).
      input: {
        main: 'index.html',
        atelier: 'atelier.html',
        enseignants: 'enseignants.html',
        teachers: 'teachers.html',
      },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/content/**/*.test.ts'],
    environment: 'node',
  },
});
