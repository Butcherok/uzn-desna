import { describe, expect, it } from 'vitest';
import { checkWorkflowPins } from './pin.js';

const SHA = '3d3c42e5aac5ba805825da76410c181273ba90b1';

describe('checkWorkflowPins', () => {
  it('accepts a full SHA with an exact version comment', () => {
    const text = `steps:\n  - uses: actions/checkout@${SHA} # v7.0.1\n    with:\n      x: 1\n`;
    expect(checkWorkflowPins('ci.yml', text)).toEqual({ uses: 1, errors: [] });
  });

  it('rejects a tag, a branch and a short SHA', () => {
    const text = [
      '- uses: actions/checkout@v7',
      '  uses: actions/deploy-pages@main',
      `- uses: actions/setup-node@${SHA.slice(0, 7)} # v7.2.0`,
    ].join('\n');
    const { uses, errors } = checkWorkflowPins('a.yml', text);
    expect(uses).toBe(3);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toBe('a.yml:1: «actions/checkout@v7» — не закреплено полным хэшем коммита');
  });

  it('requires an exact version comment next to the SHA', () => {
    expect(checkWorkflowPins('a.yml', `- uses: actions/checkout@${SHA}`).errors[0]).toContain(
      'нет комментария',
    );
    expect(checkWorkflowPins('a.yml', `- uses: actions/checkout@${SHA} # v7`).errors).toHaveLength(
      1,
    );
    expect(checkWorkflowPins('a.yml', `- uses: "actions/checkout@${SHA}" # v7.0.1`).errors).toEqual(
      [],
    );
  });

  it('skips local actions and docker images, ignores other keys', () => {
    const text = '- uses: ./.github/actions/x\n- uses: docker://alpine:3\n  run: echo "uses: x@v1"';
    expect(checkWorkflowPins('a.yml', text)).toEqual({ uses: 2, errors: [] });
  });
});
