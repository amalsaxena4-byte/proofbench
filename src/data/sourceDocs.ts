import type { SourceDocument } from '../types/proofbench';

export const SOURCE_DOCUMENTS: SourceDocument[] = [
  // Pack 1: Vendor MSA + 2 Amendments + Email Redline
  {
    id: 'msa-base',
    packId: 'pack-msa',
    packLabel: 'Vendor MSA & Amendments',
    title: 'Master Services Agreement (Base)',
    shortCode: 'MSA v1',
    version: 'v1.0',
    date: '2025-01-15',
    category: 'contract',
    content: `[Section 1.2 - Scope] Vendor (Helios Cloud Systems) shall provide managed analytics infrastructure and SLA support to Customer (Northwind BioLabs).
[Section 4.1 - Fees] Base annual subscription fee is $120,000 billed annually Net 30.
[Section 8.2 - Liability Cap] Except for willful misconduct, each party's aggregate liability under this Agreement shall not exceed $50,000 or fees paid in the prior 6 months, whichever is greater.
[Section 11.1 - Termination for Convenience] Either party may terminate this Agreement for convenience upon 90 days' prior written notice without penalty.
[Section 12.4 - Data Residency] Primary customer data shall be stored exclusively in US-East (Virginia) unless modified by signed amendment.
[Section 14.1 - Governing Law] This Agreement is governed by the laws of the State of Delaware.`,
  },
  {
    id: 'msa-amend-1',
    packId: 'pack-msa',
    packLabel: 'Vendor MSA & Amendments',
    title: 'Amendment No. 1 — Security & Cap',
    shortCode: 'Amend #1',
    version: 'v1.1',
    date: '2025-06-03',
    category: 'contract',
    content: `[Recitals] This Amendment No. 1 modifies the Master Services Agreement dated January 15, 2025. In case of conflict, this Amendment controls.
[Section 8.2 - Amended Liability Cap] Section 8.2 of the Base MSA is hereby replaced in its entirety: Aggregate general liability is raised to $250,000. A separate super-cap of $1,000,000 applies exclusively to data breach and confidentiality indemnification claims.
[Section 12.4 - Amended Data Residency] Customer may elect EU-Central (Frankfurt) storage for EEA regulated records at an additional $18,000/year surcharge.
[Section 13.1 - Subprocessors] Vendor shall give Customer 30 days' advance notice before adding any new subprocessor handling personal data.`,
  },
  {
    id: 'msa-amend-2',
    packId: 'pack-msa',
    packLabel: 'Vendor MSA & Amendments',
    title: 'Amendment No. 2 — Renewal & Notice',
    shortCode: 'Amend #2',
    version: 'v1.2',
    date: '2026-02-18',
    category: 'contract',
    content: `[Precedence Clause] This Amendment No. 2 supersedes all prior conflicting provisions in the Base MSA and Amendment No. 1.
[Section 4.1 - Fee Adjustment] Annual subscription fee increases to $144,000 effective April 1, 2026. The EU-Central surcharge of $18,000/year remains separate and active if elected.
[Section 8.2 - Final Liability Cap] General aggregate liability is capped at $300,000 (replacing the $250,000 cap in Amendment No. 1). The $1,000,000 super-cap for data breach and confidentiality indemnification remains unchanged.
[Section 11.1 - Notice Period] Termination for convenience notice period is reduced from 90 days to 45 days' prior written notice, provided Customer submits notice via legal@helioscloud.example. Email to account managers alone does not constitute valid notice.
[Section 11.3 - Early Exit Fee] If Customer terminates for convenience within the first 12 months following April 1, 2026, a prorated discount clawback of $12,000 applies.`,
  },
  {
    id: 'msa-email',
    packId: 'pack-msa',
    packLabel: 'Vendor MSA & Amendments',
    title: 'Email Thread — Negotiation Notes',
    shortCode: 'Email',
    version: 'Draft',
    date: '2026-02-10',
    category: 'contract',
    content: `[From: Account Exec to Customer Ops] "Hey team, informal note before legal finalizes Amend #2: we floated a $500,000 general cap and a 30-day termination notice on our call, plus waiving any exit clawback. Let's see what Legal puts in the final signed PDF."
[Legal Footer Note] Draft terms discussed over email are non-binding until executed in a signed Amendment.`,
  },

  // Pack 2: Product, Security & Pricing Policy
  {
    id: 'sec-pricing',
    packId: 'pack-sec',
    packLabel: 'Product & Security Policy',
    title: 'Pricing Tier Matrix (2026)',
    shortCode: 'Pricing',
    version: '2026.Q4',
    date: '2026-10-01',
    category: 'policy',
    content: `[Starter Tier - $49/seat/mo] Includes up to 5 workspaces, 50 GB document indexing, standard email support (48h SLA), and TLS 1.3 encryption in transit. Does NOT include SAML SSO, custom data retention, or HIPAA BAA.
[Growth Tier - $99/seat/mo] Includes unlimited workspaces, 500 GB indexing, SAML SSO via Okta/Entra ID, priority support (8h SLA), and SOC 2 Type II report access. HIPAA BAA is NOT included on Growth.
[Enterprise Tier - Custom] Includes dedicated VPC option, SAML SSO + SCIM provisioning, EU or US data residency pin, custom retention policies, and signed HIPAA BAA (requires minimum 50 seats).`,
  },
  {
    id: 'sec-soc2',
    packId: 'pack-sec',
    packLabel: 'Product & Security Policy',
    title: 'SOC 2 Type II Summary',
    shortCode: 'SOC2',
    version: 'FY26',
    date: '2026-09-12',
    category: 'policy',
    content: `[Audit Period] Observation window covers October 1, 2025 through September 30, 2026 with zero material exceptions.
[Encryption] Customer data is encrypted at rest using AES-256 and in transit using TLS 1.3. Customer-managed keys (BYOK/CMEK) are available only on Enterprise dedicated VPC deployments.
[AI Model Training] Customer documents and prompts are never used to train foundation models across Starter, Growth, or Enterprise tiers.
[Footnote 4 - Audit Logging] Exportable SIEM audit logs are retained for 30 days on Growth and 365 days on Enterprise. Starter retains basic login history for 7 days only.`,
  },
  {
    id: 'sec-faq',
    packId: 'pack-sec',
    packLabel: 'Product & Security Policy',
    title: 'Customer Help Center FAQ',
    shortCode: 'FAQ',
    version: 'Live',
    date: '2026-11-05',
    category: 'policy',
    content: `[Q: Is SSO available for smaller teams?] SAML SSO starts at the Growth tier ($99/seat/mo). Starter accounts can still enforce 2FA via authenticator apps.
[Q: Where is data hosted by default?] All Starter and Growth workspaces default to US-West (Oregon). Only Enterprise customers can contractually pin EU-Central (Frankfurt) residency.
[Q: Can we delete our data?] Workspace admins can trigger self-service hard deletion; backups purge automatically within 30 days.`,
  },

  // Pack 3: Clinical / Research Briefs
  {
    id: 'res-study-a',
    packId: 'pack-res',
    packLabel: 'Clinical Research Briefs',
    title: 'Study A — Nordic Trial (Phase II)',
    shortCode: 'Study A',
    version: 'Peer-Reviewed',
    date: '2024-11-20',
    category: 'research',
    content: `[Design] Randomized double-blind trial, n = 180 adults (ages 25–64), duration 12 weeks.
[Primary Endpoint] Compound RX-40 achieved a 34% mean reduction in symptom severity score compared to 14% for placebo (net difference: 20 percentage points, p < 0.01).
[Adverse Events] Mild gastrointestinal discomfort reported in 11% of treatment group vs 6% placebo. Zero serious adverse events.
[Funding] Sponsored by Meridian Therapeutics.`,
  },
  {
    id: 'res-study-b',
    packId: 'pack-res',
    packLabel: 'Clinical Research Briefs',
    title: 'Study B — Pacific Cohort (Observational)',
    shortCode: 'Study B',
    version: 'Preprint',
    date: '2025-08-04',
    category: 'research',
    content: `[Design] Retrospective observational cohort, n = 1,420 patients across 6 clinics, follow-up 24 weeks. Non-randomized.
[Primary Endpoint] RX-40 users showed an 18% relative reduction in symptom score vs matched standard-of-care controls (p = 0.04). Effect was stronger in adults under 45 (26% reduction) and non-significant in patients aged 65+ (4% reduction, p = 0.42).
[Note] Authors explicitly warn confounding by baseline severity cannot be ruled out due to observational design.`,
  },
  {
    id: 'res-study-c',
    packId: 'pack-res',
    packLabel: 'Clinical Research Briefs',
    title: 'Study C — Multi-Center Phase III',
    shortCode: 'Study C',
    version: 'Published',
    date: '2026-07-15',
    category: 'research',
    content: `[Design] Randomized, double-blind, placebo-controlled Phase III trial, n = 940 adults, duration 26 weeks.
[Primary Endpoint] RX-40 showed a 22% mean reduction in symptom severity vs 15% placebo (net difference: 7 percentage points, p = 0.03), falling below the pre-specified 12-point clinically meaningful threshold.
[Adverse Events] Discontinuation due to side effects occurred in 9.4% of RX-40 patients vs 3.1% placebo. Two non-fatal hepatic enzyme elevations required monitoring.
[Conclusion] Statistically significant at p = 0.03, yet failed to meet the clinical superiority benchmark set prior to unblinding.`,
  },

  // Pack 4: Financial & Runway Memo
  {
    id: 'fin-q1q3',
    packId: 'pack-fin',
    packLabel: 'Q1–Q3 Financial Memo',
    title: 'CFO Operating Memo (Q1–Q3 2026)',
    shortCode: 'CFO Memo',
    version: 'Final',
    date: '2026-10-22',
    category: 'finance',
    content: `[Headline Cash Flow]
- Q1 2026: Total operating expenses $1,200,000; gross revenue $480,000; reported net burn $720,000.
- Q2 2026: Total operating expenses $1,350,000; gross revenue $600,000; reported net burn $450,000 (see Footnote 2).
- Q3 2026: Total operating expenses $1,410,000; gross revenue $690,000; reported net burn $720,000.
[Cash Balance] Ending unrestricted cash on September 30, 2026 was $5,400,000.
[Footnote 2 - One-Time Grant] Q2 2026 reported net burn of $450,000 includes a non-recurring $300,000 federal innovation grant booked as contra-expense. Core operating burn excluding the grant in Q2 was $750,000.`,
  },
  {
    id: 'fin-board',
    packId: 'pack-fin',
    packLabel: 'Q1–Q3 Financial Memo',
    title: 'Board Deck Addendum — Hiring Plan',
    shortCode: 'Addendum',
    version: 'v2',
    date: '2026-10-25',
    category: 'finance',
    content: `[Q4 Forecast] Planned Q4 hiring adds $90,000/quarter in fully loaded payroll. Gross revenue is projected to rise to $780,000 in Q4 if two pending enterprise renewals close before December 20.
[Sensitivity] Without the two renewals, quarterly revenue stays flat at $690,000 and Q4 core net burn would reach $810,000 ($720,000 + $90,000).
[Covenant] Venture debt line requires minimum cash reserve of $1,500,000 at all times.`,
  },

  // Pack 5: Real-World Law Precedence Pack (EU AI Act + Digital Omnibus 2026 + India DPDP Rules 2025)
  {
    id: 'law-eu-ai-2024',
    packId: 'pack-law',
    packLabel: 'EU AI Act & India DPDP (Real Laws)',
    title: 'EU AI Act — Regulation (EU) 2024/1689 (Original)',
    shortCode: 'EU AI 2024',
    version: '2024/1689',
    date: '2024-08-01',
    category: 'policy',
    content: `[Article 4 & 5 - Feb 2, 2025] Prohibited AI practices (e.g., subliminal manipulation, public-authority social scoring) and AI literacy obligations apply from February 2, 2025.
[Chapter V - Aug 2, 2025] General-Purpose AI (GPAI) model obligations (technical docs, copyright policy, training summary) and governance bodies (AI Office, AI Board) apply from August 2, 2025.
[Article 50 - Aug 2, 2026] Transparency obligations (AI interaction notice, deepfake / synthetic content labeling) originally scheduled to apply from August 2, 2026.
[Annex III - Original High-Risk Deadline] Standalone high-risk AI systems (biometrics, critical infrastructure, education, employment, law enforcement) originally scheduled for compliance on August 2, 2026.
[Annex I - Original Embedded Deadline] High-risk AI components embedded in regulated products (medical devices, machinery, vehicles, toys) originally scheduled for August 2, 2027.`,
  },
  {
    id: 'law-eu-omnibus-2026',
    packId: 'pack-law',
    packLabel: 'EU AI Act & India DPDP (Real Laws)',
    title: 'Digital Omnibus on AI — Regulation (EU) 2026/1744',
    shortCode: 'Omnibus 26',
    version: '2026/1744',
    date: '2026-07-27',
    category: 'policy',
    content: `[Precedence & Entry into Force] Regulation (EU) 2026/1744 (Digital Omnibus on AI) entered into force on July 27, 2026, amending selected compliance deadlines of Regulation (EU) 2024/1689. Earlier 2025 milestones (Feb 2, 2025 prohibitions/literacy and Aug 2, 2025 GPAI rules) remain unchanged.
[Article 50 - Active Aug 2, 2026 & Dec 2, 2026] General Article 50 transparency obligations took effect August 2, 2026. The transition grace period for pre-existing legacy generative AI systems to meet Article 50(2) content-marking requirements ended December 2, 2026.
[New Article 5 Prohibitions - Dec 2, 2026] Bans on AI systems generating non-consensual intimate imagery (deepfake pornography) and child sexual abuse material (CSAM) activated on December 2, 2026.
[Annex III - Deferred to Dec 2, 2027] Compliance deadline for standalone Annex III high-risk AI systems is deferred by 16 months from August 2, 2026 to December 2, 2027.
[Annex I - Deferred to Aug 2, 2028] Compliance deadline for Annex I high-risk AI embedded in regulated products is deferred to August 2, 2028.`,
  },
  {
    id: 'law-india-dpdp-2025',
    packId: 'pack-law',
    packLabel: 'EU AI Act & India DPDP (Real Laws)',
    title: 'India DPDP Rules, 2025 — G.S.R. 846(E)',
    shortCode: 'DPDP 2025',
    version: 'Final Gazette',
    date: '2025-11-13',
    category: 'policy',
    content: `[Phase 1 - Nov 13, 2025] Notified by MeitY on November 13, 2025. Immediate commencement covers statutory definitions, rule-making powers, and establishment of the Data Protection Board of India (DPBI) under Rules 1, 2, and 17–21.
[Phase 2 - Nov 13, 2026] Consent Manager framework (Section 6(9), Section 27(1)(d), Rule 4, First Schedule) takes effect one year after publication: November 13, 2026. Registration opened for authorized Consent Managers on that date.
[Phase 3 - May 13, 2027] Full substantive compliance for Data Fiduciaries and Data Processors (Rules 3, 5–16, 22, 23) takes effect 18 months from publication: May 13, 2027. Covers detailed notices, consent, security safeguards, 72-hour breach reporting, children's data, Significant Data Fiduciary (SDF) duties, Data Principal rights, cross-border transfers, and enforceable statutory penalties.`,
  },

  // Pack 6: Class 9 NCERT/CBSE "The Syllabus Trap" (Student Example Pack)
  {
    id: 'edu-ncert-old',
    packId: 'pack-syllabus',
    packLabel: 'Class 9 Syllabus Trap (Old vs New)',
    title: 'Sample Old Class 9 Textbook Notes (Pre-Rationalization)',
    shortCode: 'Old Book',
    version: 'Legacy',
    date: '2022-04-01',
    category: 'policy',
    content: `[Science - Ch 3: Atoms & Molecules] Includes full Mole Concept calculations (number of moles = given mass / molar mass; Avogadro constant 6.022 × 10^23 problems).
[Science - Ch 7: Diversity in Living Organisms] Full five-kingdom classification chapter included for annual exams.
[Maths - Ch 1: Number Systems] Includes Representing Real Numbers on the Number Line using successive magnification.
[Maths - Ch 2: Polynomials] Includes detailed Remainder Theorem proof and multi-step applications.
[Social Science - History] Forest Society and Colonialism included as a full written-exam chapter.`,
  },
  {
    id: 'edu-cbse-updated',
    packId: 'pack-syllabus',
    packLabel: 'Class 9 Syllabus Trap (Old vs New)',
    title: 'Sample Rationalized Syllabus Circular (Replace with Your Board PDF)',
    shortCode: 'New Syll.',
    version: 'Current',
    date: '2026-04-01',
    category: 'policy',
    content: `[Precedence Rule] Always follow the current session syllabus circular over older textbook editions or web guides. NOTE: Verify exact details against your official 2026–27 CBSE/State Board PDF before your exam.
[Science] Focus on core laws of chemical combination, atomic/molecular mass, and basic structure. Check your official syllabus PDF for whether Mole Concept numericals or Diversity in Living Organisms are omitted or trimmed in your edition.
[Maths] Successive magnification exercises and heavy Remainder Theorem drills are trimmed in rationalized editions. Focus on Factor Theorem, core identities, and algebraic factorization.
[Social Science - History] Marginal chapters such as Forest Society and Colonialism or Pastoralists in the Modern World are often shifted to internal/project assessment rather than full final written exams — always confirm with your teacher's blueprint.`,
  },
];
