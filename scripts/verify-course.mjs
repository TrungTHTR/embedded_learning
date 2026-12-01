/**
 * Course Integrity & Content Verification Script (CI + Local)
 * Verifies registry completeness, hw/lab placement, quiz schema, and forbidden words/placeholders in src/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getAllRegistryEntries, isPageBuilt } from '../src/registry.js';
import { PLAN_ITEMS } from '../src/roadmap/plan.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

const VALID_ANCHORS = new Set([
  'part-1-header',
  'part-2-builds-on',
  'part-3-why',
  'part-4-core',
  'part-5-terms',
  'part-6-examples',
  'part-7-simulations',
  'part-8-targets',
  'part-9-lab',
  'part-10-mistakes',
  'part-11-recap',
  'part-12-quiz',
]);

const FORBIDDEN_REGEX = /\bobviously\b|\bsimply\b|\bjust\b|hiển nhiên|đơn giản|chỉ cần|\bTODO\b|Lorem ipsum/i;

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

async function main() {
  const errors = [];
  const entries = getAllRegistryEntries();

  if (entries.length !== PLAN_ITEMS.length) {
    errors.push(`Registry entry count mismatch: got ${entries.length}, expected ${PLAN_ITEMS.length}`);
  }

  const builtEntries = [];
  for (const entry of entries) {
    const builtFlag = isPageBuilt(entry.id);
    if (builtFlag !== Boolean(entry.built)) {
      errors.push(`isPageBuilt('${entry.id}') mismatch: ${builtFlag} vs entry.built=${entry.built}`);
    }
    if (entry.built) {
      builtEntries.push(entry);
    }
  }

  for (const entry of builtEntries) {
    if (entry.kind === 'lesson') {
      const lessonDir = path.join(SRC_DIR, 'lessons', entry.id);
      const indexPath = path.join(lessonDir, 'index.js');
      const labPath = path.join(lessonDir, 'lab.jsx');
      const quizPath = path.join(lessonDir, 'quiz.js');

      if (!fs.existsSync(indexPath)) {
        errors.push(`Missing entry file: src/lessons/${entry.id}/index.js`);
      }
      if (!entry.hw && fs.existsSync(labPath)) {
        errors.push(`Unexpected lab.jsx for non-HW lesson: src/lessons/${entry.id}/lab.jsx`);
      }
      if (!fs.existsSync(quizPath)) {
        errors.push(`Missing quiz file: src/lessons/${entry.id}/quiz.js`);
        continue;
      }

      const quizMod = await import(pathToFileURL(quizPath).href);
      const quiz = quizMod.quiz || quizMod.default;
      if (!Array.isArray(quiz) || quiz.length < 5 || quiz.length > 8) {
        errors.push(`${entry.id}/quiz.js must export 5..8 items (found ${Array.isArray(quiz) ? quiz.length : 'non-array'})`);
        continue;
      }

      for (const q of quiz) {
        if (!VALID_ANCHORS.has(q.sectionAnchor)) {
          errors.push(`${entry.id} quiz item '${q.id}' has invalid sectionAnchor '${q.sectionAnchor}'`);
        }
        if (q.type === 'mcq') {
          for (const opt of q.options || []) {
            if (
              opt.id !== q.correctOptionId &&
              (!opt.misconception?.misconceptionEn || !opt.misconception?.whyFailsEn)
            ) {
              errors.push(`${entry.id} MCQ '${q.id}' option '${opt.id}' is missing misconception diagnostics`);
            }
          }
        } else if (q.type === 'ordering') {
          if (JSON.stringify(q.initialOrder) === JSON.stringify(q.correctOrder)) {
            errors.push(`${entry.id} ordering question '${q.id}' initialOrder is not scrambled`);
          }
        }
      }
    }
  }

  const srcFiles = walkFiles(SRC_DIR);
  for (const filePath of srcFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (FORBIDDEN_REGEX.test(line)) {
        const rel = path.relative(ROOT_DIR, filePath);
        errors.push(`Forbidden word/placeholder in ${rel}:${idx + 1} -> ${line.trim()}`);
      }
    });
  }

  if (errors.length > 0) {
    console.error('VERIFY_COURSE_FAILED:');
    for (const err of errors) {
      console.error('  - ' + err);
    }
    process.exit(1);
  }

  console.log(
    `VERIFY_COURSE_OK built=${builtEntries.map((e) => e.id).join(',')} scanned=${srcFiles.length}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
