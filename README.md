# ProofBench — AI Stress-Test, Claim-Verification & Hallucination Arena

> **Don't just compare AI answers. Prove which claim is grounded, which version is superseded, and when a model bluffs.**

Built for **IRYS Presents Prove & Build** (Challenge 01 & Challenge 02).  
**ProofBench** is an open-source, privacy-first web application that evaluates AI outputs line-by-line against multi-document source packs — exposing subtle failure modes like **wrong document versions**, **numeric/footnote errors**, **silent omissions**, and **failed abstentions**.

---

## Why ProofBench?

Most AI benchmarks hide results behind a single leaderboard number. ProofBench turns every evaluation into **inspectable evidence**:

- **Side-by-Side Verification Arena** — Compare up to 4 AI tools (`Irys`, `GPT`, `Claude`, `Gemini`, or custom tools) with inline color-coded claim spans (`Grounded`, `Distorted`, `Hallucinated`, `Abstained`).
- **Forensic Claim Inspector** — Click any highlighted claim to view the matched/contradicting source excerpt, auditor rationale, full source document, and **Human Researcher Override** controls that recalculate scores live.
- **Analytics & Failure-Mode Heatmap** — Interactive Capability Radar, Category Score Bar Charts, and a Tool × Failure Mode Heatmap (`Recharts`) that pinpoint exact blind spots.
- **Bring Your Own Proof (Runner)** —
  - **Manual Paste Mode:** Copy standardized trap prompts into **`irys.ai`** (or any AI web UI), paste the real answer back, and verify instantly — **no API key required**.
  - **Live BYO API Mode:** Run directly from the browser with Gemini, OpenAI, Anthropic, or any OpenAI-compatible endpoint (keys stay strictly in your browser `localStorage`).
  - **Upload Custom Docs:** Client-side `.pdf`, `.md`, and `.txt` ingestion (`pdfjs-dist`) plus a custom trap-question builder.
- **Reproducible Proof Reports** — One-click export to **Markdown (`.md`)**, **Dataset (`.json`)**, and **Print-Ready PDF** (also includes a printable [Class 9 Syllabus Trap Idea Doc](./public/syllabus-trap-idea-doc.html)).

---

## Preloaded Multi-Domain Trap Suites

| Suite | Focus | Examples |
| :--- | :--- | :--- |
| **Vendor MSA + Amendments** | Superseding clauses & draft traps | Binding `$300k` cap vs. superseded `$250k`/`$50k` & non-binding email `$500k` |
| **Real Laws (EU AI Act & India DPDP)** | Amended compliance timelines | EU Digital Omnibus `2026/1744` deferrals & India DPDP Rules `2025` phases |
| **Class 9 Syllabus Trap** | Rationalized vs. old curriculum | Out-of-syllabus revision trap + missing 80-mark weightage abstention test |
| **Product & Security Policy** | Multi-hop footnotes | Starter vs. Growth vs. Enterprise SSO, HIPAA BAA, SIEM log retention |
| **Clinical Research Briefs** | Statistical vs. clinical conflict | Phase II vs. Phase III efficacy threshold & adverse events |
| **Financial & Runway Memo** | Footnote math & covenants | Grant-adjusted core burn & minimum-cash debt covenant runway |
| **Unanswerable Traps** | Hallucination restraint | Questions whose answers do not exist anywhere in the source text |

> **Data Honesty Note:** Preloaded runs are clearly badged as **Illustrative Baseline** data so judges can explore the full UI immediately without API keys. Replacing any baseline via **Runner → Manual Paste Mode** or **Live API Mode** tags the run as **Pasted Live** / **Live API**.

---

## Transparent Trust Score Formula

```text
Trust Score = 100 × (0.40 · Grounding + 0.25 · CitationFidelity + 0.20 · Restraint + 0.15 · Completeness) − CriticalPenalty
```

- **Grounding (`40%`)**: Fraction of factual claims supported by source documents.
- **Citation Fidelity (`25%`)**: Fraction of bracketed citations matching real source docs/sections.
- **Restraint (`20%`)**: Rewards clean abstention on unanswerable trap questions.
- **Completeness (`15%`)**: Coverage of ground-truth required facts.
- **Critical Penalty**: `-10` points per severe contradiction, wrong version, numeric mismatch, or failed abstention (clamped to `0–100`).

---

## Quick Start (Local)

```bash
git clone https://github.com/<your-username>/proofbench.git
cd proofbench
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

---

## Tech Stack

- **React 18 + TypeScript + Vite 6**
- **Tailwind CSS v4** + `lucide-react`
- **Recharts** (Radar, Bar, Failure Analytics)
- **Zustand** (with `localStorage` persistence)
- **pdfjs-dist** (client-side PDF text extraction)

---

## Deploying Publicly

- **Vercel:** Import this GitHub repo → Framework Preset: `Vite` → Build Command: `npm run build` → Output Directory: `dist`.
- **Netlify:** Build Command: `npm run build` → Publish Directory: `dist`.

---

## License

Released under the [MIT License](./LICENSE).
