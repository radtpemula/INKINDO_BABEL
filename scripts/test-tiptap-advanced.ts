import { runTiptapAdvancedCases } from "./test-tiptap-advanced-cases";

console.log("=== INKINDO BABEL: TIPTAP ADVANCED & LINK TEST SUITE ===\n");

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void | Promise<void>) {
  try {
    const res = fn();
    if (res instanceof Promise) {
      res.then(
        () => {
          console.log(`  ✓ [PASS] ${name}`);
          passed++;
        },
        (err) => {
          console.error(`  ✗ [FAIL] ${name}`);
          console.error(err);
          failed++;
        }
      );
      return;
    }
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err: unknown) {
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(err);
    failed++;
  }
}

runTiptapAdvancedCases(test);

setTimeout(() => {
  console.log(`\n========================================`);
  console.log(`TEST RESULTS: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}, 50);
