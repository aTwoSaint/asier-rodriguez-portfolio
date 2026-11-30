// Comprueba los enlaces y recursos locales de las páginas del portfolio.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = ['index.html', 'proyectos/monitor-industrial.html'];
const documents = new Map();
const problems = [];

for (const page of pages) {
    const path = join(root, page);
    const html = readFileSync(path, 'utf8');
    const ids = new Set();

    for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) {
        if (ids.has(id)) problems.push(`${page}: id duplicado ${id}`);
        ids.add(id);
    }

    documents.set(path, { html, ids });
}

for (const [path, { html }] of documents) {
    for (const [, attr, value] of html.matchAll(/\s(href|src)="([^"]+)"/g)) {
        if (/^(https?:|mailto:|tel:|data:)/.test(value)) continue;

        const [target, fragment] = value.split('#');
        const destination = target ? resolve(dirname(path), target) : path;

        if (!existsSync(destination)) {
            problems.push(`${path}: archivo inexistente (${attr}) ${value}`);
        } else if (fragment && !documents.get(destination)?.ids.has(fragment)) {
            problems.push(`${path}: ancla sin destino ${value}`);
        }
    }
}

const cssPath = join(root, 'css', 'styles.css');
const css = readFileSync(cssPath, 'utf8');

for (const [, resource] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (resource.startsWith('data:')) continue;
    if (!existsSync(resolve(dirname(cssPath), resource))) {
        problems.push(`Recurso CSS inexistente: ${resource}`);
    }
}

if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}

console.log('OK: enlaces locales, anclas y recursos CSS comprobados.');
