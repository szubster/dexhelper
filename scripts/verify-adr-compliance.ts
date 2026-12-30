import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Node, SourceFile } from 'typescript/ast';
import { isStringTextContainingNode } from 'typescript/ast/is';
import { API } from 'typescript/sync';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

const forbiddenClasses = new Set([
  'rounded-t',
  'rounded-b',
  'rounded-l',
  'rounded-r',
  'rounded-tl',
  'rounded-tr',
  'rounded-bl',
  'rounded-br',
  'rounded',
  'rounded-sm',
  'rounded-md',
  'rounded-lg',
  'rounded-xl',
  'rounded-2xl',
  'rounded-3xl',
]);

interface Violation {
  file: string;
  line: number;
  class: string;
}

function collectViolations(sourceFile: SourceFile, filePath: string): Violation[] {
  const violations: Violation[] = [];

  const visit = (node: Node): void => {
    if (isStringTextContainingNode(node)) {
      const classes = node.text.split(/\s+/);
      for (const cls of classes) {
        const baseClass = cls.split(':').pop() ?? '';
        if (forbiddenClasses.has(baseClass)) {
          const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
          violations.push({
            file: filePath,
            line: line + 1,
            class: cls,
          });
        }
      }
      return;
    }
    node.forEachChild(visit);
  };

  sourceFile.forEachChild(visit);
  return violations;
}

export function findViolationsInFile(filePath: string, api?: API): Violation[] {
  if (api) {
    using retained = api.createSourceFileFromFile(filePath);
    return collectViolations(retained.sourceFile, filePath);
  }
  using localApi = new API();
  using retained = localApi.createSourceFileFromFile(filePath);
  return collectViolations(retained.sourceFile, filePath);
}

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(filePath, out);
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(filePath);
    }
  }
  return out;
}

function main() {
  let hasViolations = false;
  const files = collectTsFiles(srcDir);

  console.log('Verifying ADR Compliance...');

  using api = new API();
  for (const filePath of files) {
    try {
      const violations = findViolationsInFile(filePath, api);

      if (violations.length > 0) {
        hasViolations = true;
        for (const v of violations) {
          const relativePath = path.relative(rootDir, v.file);
          console.error(`Violation: Forbidden class '${v.class}' found in ${relativePath}:${v.line}`);
        }
      }
    } catch (e) {
      console.error(`Error parsing ${filePath}:`, e);
    }
  }

  console.log(`Scanned ${files.length} files.`);

  if (hasViolations) {
    console.error('Compliance checks failed.');
    process.exit(1);
  } else {
    console.log('Compliance checks passed.');
  }
}

// Only run if called directly
if (process.argv[1] === __filename || process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
