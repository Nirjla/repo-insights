OSV records for tests.

- GHSA-*.json: real records from the OSV data export (osv-vulnerabilities.storage.googleapis.com/npm/<id>.json), unchanged.
- derived-v3-only.json: GHSA-35jh-r3h4-6jhm with database_specific removed (only the CVSS v3 vector is left).
- derived-v4-only.json: the same with severity replaced by a CVSS v4 vector.
- derived-two-ranges.json: GHSA-p6mc-m468-83gw with lodash given two ranges (3.7.0 to 3.10.2, 4.0.0 to 4.17.19).
