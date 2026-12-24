const test = require('node:test');
const assert = require('node:assert/strict');
const workspaces = require('../assets/js/workspace-registry.js');

test('workspace registry exposes stable unique workspace identifiers', () => {
  const all = workspaces.all();
  assert.deepEqual(all.map(item => item.id), ['command', 'crm', 'erp', 'invoice']);
  assert.equal(new Set(all.map(item => item.id)).size, all.length);
});

test('route lookup resolves the owning workspace', () => {
  assert.equal(workspaces.forRoute('overview').id, 'command');
  assert.equal(workspaces.forRoute('crm').id, 'crm');
  assert.equal(workspaces.forRoute('erp').id, 'erp');
  assert.equal(workspaces.forRoute('invoice').id, 'invoice');
  assert.equal(workspaces.forRoute('unknown'), null);
});

test('preview workspaces can be opened while planned status remains gated', () => {
  assert.equal(workspaces.canOpen(workspaces.get('command')), true);
  assert.equal(workspaces.canOpen(workspaces.get('crm')), true);
  assert.equal(workspaces.canOpen(workspaces.get('erp')), true);
  assert.equal(workspaces.canOpen(workspaces.get('invoice')), true);
  assert.equal(workspaces.canOpen(null), false);
});

test('workspace listing cannot mutate the canonical registry', () => {
  const all = workspaces.all();
  all.pop();
  assert.equal(workspaces.all().length, 4);
});
