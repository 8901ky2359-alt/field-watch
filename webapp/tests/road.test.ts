import test from 'node:test';
import assert from 'node:assert/strict';
import { roadmap, stepOf } from '../lib/road.ts';

const step = (id: string, tasks: string[], page = 'road') => ({ id, data: { page, tasks } }) as any;
const task = (id: string, status = '未着手', due = '', s = '') => ({ id, data: { status, due, step: s } }) as any;

test('ステップの一覧順に並び、個別の指定が優先される', () => {
  const road = [step('a', ['2', '1']), step('b', ['3'])];
  const r = roadmap([step('old', ['1'], 'step'), ...road], [task('1', '完了'), task('2', '完了', '2027-01-05'), task('3', '未着手', '2027-01-09'), task('4', '未着手', '2027-02-01', 'b'), task('5')]);
  assert.deepEqual(r.steps.map((s) => s.tasks.map((t) => t.id)), [['2', '1'], ['3', '4']]);
  assert.equal(r.now, 1);
  assert.equal(r.steps[0].finished, true);
  assert.equal(r.steps[1].until, '2027-02-01');
  assert.equal(stepOf(task('1', '', '', 'b'), road), 'b');
  assert.equal(stepOf(task('1', '', '', '消えた'), road), 'a');
});

test('空のステップは終わった扱いにしない', () => assert.equal(roadmap([step('a', [])], []).now, 0));
