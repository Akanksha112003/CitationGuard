import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from '@citationguard/engine';

describe('web foundation', () => {
  it('resolves shared engine package', () => {
    expect(ENGINE_VERSION).toBeTruthy();
  });
});
