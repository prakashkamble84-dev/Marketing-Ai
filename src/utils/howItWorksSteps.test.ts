import assert from 'node:assert/strict';
import test from 'node:test';
import { HOW_IT_WORKS_STEPS } from './howItWorksSteps';

test('HOW_IT_WORKS_STEPS defines 3 sequential steps with complete copy and icons', () => {
  assert.equal(HOW_IT_WORKS_STEPS.length, 3);

  assert.deepEqual(
    HOW_IT_WORKS_STEPS.map((step) => ({
      stepNumber: step.stepNumber,
      title: step.title,
      icon: step.icon,
    })),
    [
      { stepNumber: '01', title: 'Set Your Brand', icon: 'palette' },
      { stepNumber: '02', title: 'Create with AI', icon: 'sparkles' },
      {
        stepNumber: '03',
        title: 'Manage & Grow',
        icon: 'chart-no-axes-combined',
      },
    ]
  );

  for (const step of HOW_IT_WORKS_STEPS) {
    assert.ok(step.description.trim().length > 0);
    assert.equal(step.points.length, 3);
    for (const point of step.points) {
      assert.ok(point.trim().length > 0);
    }
  }
});
