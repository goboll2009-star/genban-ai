import { readFileSync, appendFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Content files to embed
const files = {
  'root-content': '/root-content',
  'pricing-content': '/pricing-content',
  'blog-content': '/blog-content',
  'contact-content': '/contact-content',
  'about-content': '/about-content',
  'privacy-content': '/privacy-content',
  'terms-content': '/terms-content',
};

const baseDir = join(__dirname, '..', 'marketing-site');

let output = '\n// === Auto-embedded Marketing Content ===\n';

for (const [file, key] of Object.entries(files)) {
  const content = readFileSync(join(baseDir, file), 'utf-8');
  // Escape for JS string — wrap in backticks to avoid escaping HTML
  // But we need to escape backticks, ${}, and backslashes
  const escaped = content
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\${/g, '\\${');
  
  output += `PAGES["${key}"] = \`${escaped}\`;\n`;
}

// Also add root-content at "/" and "/index.html" keys
const rootContent = readFileSync(join(baseDir, 'root-content'), 'utf-8');
const rootEscaped = rootContent
  .replace(/\\/g, '\\\\')
  .replace(/`/g, '\\`')
  .replace(/\${/g, '\\${');
output += `PAGES["/"] = \`${rootEscaped}\`;\n`;
output += `PAGES["/index.html"] = \`${rootEscaped}\`;\n`;

// Output to stdout (pipe to append to pages_static.js)
process.stdout.write(output);
