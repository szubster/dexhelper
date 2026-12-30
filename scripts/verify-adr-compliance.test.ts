import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { API } from 'typescript/sync';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findViolationsInFile } from './verify-adr-compliance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tempDir = path.join(__dirname, 'temp-test-files');

describe('verify-adr-compliance', () => {
  beforeAll(() => {
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }
  });

  afterAll(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should identify forbidden classes in string literals with accurate line numbers', () => {
    const filePath = path.join(tempDir, 'forbidden.tsx');
    fs.writeFileSync(
      filePath,
      `\nconst className = "rounded-t bg-red-500";\nconst hovered = "md:hover:rounded-md";\n`,
    );
    const violations = findViolationsInFile(filePath);
    expect(violations).toEqual([
      { file: filePath, line: 2, class: 'rounded-t' },
      { file: filePath, line: 3, class: 'md:hover:rounded-md' },
    ]);
  });

  it('should identify forbidden classes across template head, middle, and tail', () => {
    const filePath = path.join(tempDir, 'template.tsx');
    fs.writeFileSync(
      filePath,
      `const className = \`rounded-lg \${"var"} rounded-sm \${"var2"} rounded-xl\`;\n`,
    );
    const violations = findViolationsInFile(filePath);
    expect(violations.map((v) => v.class)).toEqual(['rounded-lg', 'rounded-sm', 'rounded-xl']);
  });

  it('should pass compliant classes including rounded-none and rounded-full', () => {
    const filePath = path.join(tempDir, 'compliant.tsx');
    fs.writeFileSync(
      filePath,
      `const className = "rounded-none rounded-full border-dashed bg-black";\n`,
    );
    const violations = findViolationsInFile(filePath);
    expect(violations).toHaveLength(0);
  });

  it('should reuse a shared TypeScript 7.1 API session across JSX files', () => {
    const filePath = path.join(tempDir, 'jsx.tsx');
    fs.writeFileSync(filePath, `export const Box = () => <div className="rounded-sm">rounded-lg</div>;\n`);
    using api = new API();
    const violations = findViolationsInFile(filePath, api);
    expect(violations).toEqual([{ file: filePath, line: 1, class: 'rounded-sm' }]);
  });
});
