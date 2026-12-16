/* tests/diagram.test.cjs - Node regression tests for the Text -> Diagram builder.
 * Run with: node tests/diagram.test.cjs   (also part of `npm test`)
 */
'use strict';
const assert = require('assert');
const D = require('../js/diagram.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS  ' + name);
  } catch (e) {
    console.log('  FAIL  ' + name + '\n        ' + e.message);
    process.exitCode = 1;
  }
}

test('parses a flat list into siblings', () => {
  const roots = D.parseOutline('a\nb\nc');
  assert.strictEqual(roots.length, 3);
  assert.deepStrictEqual(roots.map(r => r.label), ['a', 'b', 'c']);
  assert.ok(roots.every(r => r.children.length === 0));
});

test('indentation nests children', () => {
  const roots = D.parseOutline('root\n  child\n    grand\n  sibling');
  assert.strictEqual(roots.length, 1);
  assert.strictEqual(roots[0].children.length, 2);
  assert.strictEqual(roots[0].children[0].children[0].label, 'grand');
  assert.strictEqual(roots[0].children[1].label, 'sibling');
});

test('strips bullets, numbers and heading marks; ignores blank lines', () => {
  const roots = D.parseOutline('# Title\n\n- one\n* two\n1. three\n  2) four');
  assert.deepStrictEqual(roots.map(r => r.label), ['Title', 'one', 'two', 'three']);
  assert.strictEqual(roots[3].children[0].label, 'four');
});

test('depth is clamped at 4', () => {
  const text = 'a\n' + Array.from({ length: 10 }, (_, i) => ' '.repeat((i + 1) * 2) + 'n' + i).join('\n');
  let maxDepth = 0;
  (function walk(ns) { ns.forEach(n => { maxDepth = Math.max(maxDepth, n.depth); walk(n.children); }); })(D.parseOutline(text));
  assert.ok(maxDepth <= 4, 'max depth ' + maxDepth);
});

test('layout is deterministic and never overlaps boxes', () => {
  const roots = D.parseOutline('Root\n  A\n  B\n    B1\n    B2\n  C');
  const one = D.layout(roots);
  const two = D.layout(roots);
  assert.deepStrictEqual(
    one.nodes.map(n => [n.x, n.y, n.w]),
    two.nodes.map(n => [n.x, n.y, n.w])
  );
  for (let i = 0; i < one.nodes.length; i++) {
    for (let j = i + 1; j < one.nodes.length; j++) {
      const a = one.nodes[i], b = one.nodes[j];
      const hit = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.ok(!hit, 'overlap between ' + a.label + ' and ' + b.label);
    }
  }
});

test('SVG is a real document: one <text> per box, connectors, no NaN', () => {
  const svg = D.buildDiagramSVG({ text: 'Root\n  A\n  B', style: 'flow', accent: '#22d3ee' });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 1200 630"'));
  assert.strictEqual((svg.match(/<text /g) || []).length, 3);
  assert.ok((svg.match(/<path /g) || []).length >= 2, 'connectors');
  assert.ok(!/NaN|undefined/.test(svg));
});

test('numbered cards style adds a chip per box', () => {
  const svg = D.buildDiagramSVG({ text: 'One\nTwo', style: 'cards' });
  assert.strictEqual((svg.match(/<circle /g) || []).length, 2);
  assert.ok(svg.includes('>1</text>') && svg.includes('>2</text>'));
});

test('user text is escaped, never injected as markup', () => {
  const svg = D.buildDiagramSVG({ text: 'a < b & c > d "q"' });
  assert.ok(svg.includes('&lt;'));
  assert.ok(svg.includes('&amp;'));
  assert.ok(!svg.includes('< b'));
});

test('audit passes for a clean outline', () => {
  const checks = D.auditDiagram({ text: 'Root\n  A\n  B' });
  const bad = checks.filter(c => !c.pass).map(c => c.label);
  assert.deepStrictEqual(bad, []);
});

test('audit flags empty text, too many boxes and truncated labels', () => {
  const empty = D.auditDiagram({ text: '   \n  ' });
  assert.strictEqual(empty.find(c => c.label === 'Outline has content').pass, false);

  const many = D.auditDiagram({ text: Array.from({ length: 45 }, (_, i) => 'node ' + i).join('\n') });
  assert.strictEqual(many.find(c => /Within/.test(c.label)).pass, false);
  assert.strictEqual(many.find(c => c.label === 'Readable at this size').pass, false);

  const long = D.auditDiagram({ text: 'x'.repeat(200) });
  assert.strictEqual(long.find(c => c.label === 'Labels not shortened').pass, false);
});

console.log('\n' + passed + ' diagram tests passed' + (process.exitCode ? ' (with failures)' : ''));
