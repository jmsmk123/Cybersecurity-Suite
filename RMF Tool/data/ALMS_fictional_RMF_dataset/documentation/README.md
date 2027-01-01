# ALMS fictional RMF dataset

**Everything in this package is synthetic.** Aegis Logistics Management System (ALMS), organizations, vendors, assets, users, findings, identifiers, dates, and evidence are invented for portfolio/demo use. CVE-like identifiers are placeholders and must not be treated as real vulnerability references.

## Contents
- `system_inventory/`: fictional system profile, components, users, and vendors.
- `control_catalog/`: 20-record illustrative subset of NIST SP 800-53 Rev. 5 control identifiers and short paraphrased descriptions. Not an authoritative catalog.
- `assessment_records/`: control assessment results, findings, evidence register, and eight linked POA&Ms.
- `vulnerabilities/`: synthetic vulnerability scan CSV.
- `evidence/`: intentionally mixed-quality sample evidence, including current, incomplete, stale, contradictory, and adverse examples.

## Suggested inspection order
1. `system_inventory/system_profile.json`
2. `assessment_records/findings.json`
3. `assessment_records/poam_records.json`
4. `assessment_records/evidence_register.json`
5. `evidence/` source artifacts

## Important modeling notes
- A policy document is not proof of operating effectiveness.
- An assessment result is a sample judgment, not an authorization decision.
- Finding IDs, evidence IDs, control IDs, asset IDs, and POA&M IDs are designed to cross-reference.
- The impact level is provisional and illustrative only. No FIPS 199 categorization, security categorization, control tailoring, assessment, or authorization has actually been performed.
- The data is not suitable for operational use, an actual ATO package, or any classified/CUI environment.

## Framework references
Use official NIST and OSCAL resources when building a real implementation:
- NIST OSCAL content: https://github.com/usnistgov/oscal-content
- NIST SP 800-53: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final

## Portfolio use
Use this as seed data to test parsing, relationships, dashboards, evidence traceability, assessment workflows, risk prioritization, and POA&M lifecycle management. Do not claim that the dataset is an official DoD package or that the fictional system has an ATO.
