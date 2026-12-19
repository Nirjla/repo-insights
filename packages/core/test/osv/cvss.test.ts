import { describe, expect, it } from 'vitest';
import { cvss3BaseScore, scoreToSeverity } from '../../src/osv/cvss.js';

describe('cvss3BaseScore', () => {
  it('computes known base scores', () => {
    expect(cvss3BaseScore('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')).toBe(9.8);
    expect(cvss3BaseScore('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N')).toBe(6.1);
    expect(cvss3BaseScore('CVSS:3.0/AV:L/AC:H/PR:H/UI:R/S:U/C:L/I:N/A:N')).toBe(1.8);
    expect(cvss3BaseScore('CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:U/C:H/I:H/A:H')).toBe(7.2);
  });

  it('returns 0 when there is no impact', () => {
    expect(cvss3BaseScore('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N')).toBe(0);
  });

  it('returns null for anything that is not a complete v3 vector', () => {
    expect(cvss3BaseScore('garbage')).toBeNull();
    expect(cvss3BaseScore('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N')).toBeNull();
    expect(cvss3BaseScore('CVSS:3.1/AV:N/AC:L')).toBeNull();
  });
});

describe('scoreToSeverity', () => {
  it('maps scores to severities', () => {
    expect(scoreToSeverity(9.0)).toBe('critical');
    expect(scoreToSeverity(7.0)).toBe('high');
    expect(scoreToSeverity(4.0)).toBe('moderate');
    expect(scoreToSeverity(0.1)).toBe('low');
    expect(scoreToSeverity(0)).toBe('unknown');
  });
});
