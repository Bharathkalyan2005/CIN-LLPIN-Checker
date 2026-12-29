# Corporate ID Checker

A React, TypeScript and Vite application for the FileSure internship assignment. Validate Indian Corporate Identification Numbers (CIN) and Limited Liability Partnership Identification Numbers (LLPIN) individually or in bulk, inspect decoded fields, and export the complete batch to CSV.

## Run locally

Requires Node.js 22 recommended (Node 20.19+ for the front end), and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build, run `npm run build` and `npm run preview`. You can also open the generated `dist/standalone.html` directly for an offline preview. Deploy the generated `dist/` folder to a static hosting provider. No server, credentials, API keys or database are required.

## Features

- One identifier per line, automatic CIN/LLPIN detection (diagnostic heuristic for malformed inputs), up to 5,000 non-empty lines, 250,000 characters per batch and 256 characters per trimmed line (UTF-16 units). Oversized input remains intact and validation is blocked with an explicit error.
- Trims outer whitespace, normalizes ASCII lowercase, preserves source line numbers and leading zeros.
- Detailed field-specific diagnostics, unknown-code warnings and duplicate warnings.
- Decodes CIN listing flag, industry code, state, year, company type and ROC registration sequence.
- LLPIN validates three letters, a literal hyphen and four digits; unavailable data is never guessed.
- Summary, search, status filters, expandable results, pagination, all-results CSV with quoted values and spreadsheet-formula injection mitigation. Editing input clears the prior batch and summary until revalidation.
- Accessible responsive interface, local-only processing, no network requests for validation.

## Architecture

`src/domain/validators` is a pure TypeScript engine independent of React. `src/domain/data` contains reference maps, `src/domain/types.ts` defines the result contract, and `src/utils` handles input normalization and CSV serialization. React components are in `src/components`; App manages the checked batch and prevents export of stale results.

## Validation policy

CIN: `^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$`.

| Positions | Segment |
|---|---|
| 1 | Listing flag |
| 2–6 | Industry code |
| 7–8 | State code |
| 9–12 | Incorporation year |
| 13–15 | Company type code |
| 16–21 | ROC registration number |

LLPIN: `^[A-Z]{3}-[0-9]{4}$`. The format does not encode state, year, company listing or other company-specific information. This checker only handles domestic CIN and LLPIN, not FCRN, FLLPIN, DIN or other IDs.

**Passed (no warnings)** means all implemented checks passed. **Format valid - review** means a structurally valid identifier has an unfamiliar reference code or is a duplicate. **Invalid format** means at least one structural or year error exists. An invalid duplicate stays invalid.

Format validity does not establish that any company exists, or that it is active, compliant or presently listed. No check-digit algorithm is asserted. Industry and registration codes are preserved as digit strings; there is no unsupported claim that a code or number has been assigned. The permitted incorporation-year range is 1850 through the current calendar year (inclusive; the upper bound is injectable for tests).

Years before 1850 are rejected as invalid by this checker: the Supreme Court of India discusses the first Indian joint-stock company registration legislation in 1850 (judgment dated 26 March 2021, para 15.16). This is an application-level historical plausibility cutoff, not an MCA-mandated minimum or a statement that older entities cannot exist. An unusual genuine historical record may need direct MCA verification. See [judgment](https://api.sci.gov.in/supremecourt/2020/212/212_2020_31_1503_27229_Judgement_26-Mar-2021.pdf#page=104).

CSV uses UTF-8 with BOM on download, CRLF row separators, and RFC 4180 escaping. An apostrophe is added to formula-like values and all-digit values beginning with zero to reduce spreadsheet interpretation risks and preserve digit sequences. Some CSV readers display that apostrophe literally. For exact spreadsheet control, import the CSV as text; CSV itself has no column type metadata. Raw CIN/LLPIN values remain visible in the checker.

Unknown state/company codes retain the raw code and return null for the decoded value instead of claiming invalidity solely from an incomplete mapping. Historical state abbreviations are recognized separately. Listing flag is the information encoded in the supplied identifier, not live stock exchange information. Examples are illustrative, not verified registrations.

## Official research

- [MCA Centre for Data Management metadata, CIN structural definition](https://www.mcacdm.nic.in/docs/metadata.pdf).
- [Ministry of Statistics and Programme Implementation, ASI instruction manual, CIN position and ownership table](https://mospi.gov.in/sites/default/files/asi_results/Instruction-Manual-2023-24.pdf).
- [Government of Maharashtra ASI 2024–25 instruction manual, ownership codes](https://mahaces.maharashtra.gov.in/files/survey/ASI%20Manual%202024-25.pdf).
- [MCA state abbreviations table](https://www.mca.gov.in/bin/dms/getdocument?mds=bET%252F2TaeKGL%252BcFb%252FaHrrXg%253D%253D&type=open).
- [MCA company strike-off notice, examples of TG and OPC](https://www.mca.gov.in/Ministry/pdf/STK7HYDSEARCHABLE_31102019.pdf).
- [Public government company filing showing UR code](https://cdnbbsr.s3waas.gov.in/s303412aef4dcdee4f934f7bf599f89783/uploads/2025/05/20250505219647380.pdf).
- [MCA Form 3 LLP filing FAQ, examples of LLPIN](https://www.mca.gov.in/content/dam/mca/pdf/Revised-Filing-Steps-and-FAQs-of-Form-3-LLP-20230607.pdf).
- [MCA registry lookup for actual registration verification](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/company-llp-name-search.html).

The ASI ownership table is used consistently, with OPC from MCA filings. Some public government references differ on expansions (e.g. FLC and GAP); the mapping is not represented as exhaustive or definitive legal classification. MCA state abbreviations may differ from historical CIN codes. Never infer more than the identifier supplies.

## Tests

```sh
npm run test:core # Node 22+, no third-party dependencies needed
npm test         # Vitest unit and React integration tests
npm run lint
npm run build
```

The dependency-free core suite covers valid formats, segment errors, unknown codes, Unicode lookalikes, line endings, duplicates, year boundaries, CSV escaping and a 5,000-item batch. Vitest includes UI workflow checks. GitHub Actions runs the checks on pushes and PRs.

## Deployment notes

The project uses a dedicated responsive CSS stylesheet (no additional styling framework is required). A GitHub Pages workflow is included for manual deployment: create a repository, push the source, enable GitHub Actions as the Pages source, then run the Deploy to GitHub Pages workflow. The Vite build uses relative asset paths for repository subpath hosting.

## FileSure submission checklist

Confirmed from the official assignment page:

- Publicly accessible live URL, no sign-in.
- Public GitHub repository containing the implementation.
- Original, unedited AI conversations exported as Markdown inside an `ai-chats/` folder, with chat share links. Export these from the actual chat interfaces; do not reconstruct them.
- Personal screen-and-camera demonstration video, roughly five minutes (maximum ten), without reading a prepared script.
- Submit via FileSure by Thursday, 31 December 2026, 11:59 PM India time.

The current workspace implementation does not publish, submit, export chat histories, or record a video on the applicant's behalf.
