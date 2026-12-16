# 41 — Education Program Presets Reference

- **Purpose**: Complete reference for all bundled `ProgramPreset` definitions in `src/core/programs/presets/`, including scales, assessment weights, term roll-up formulas, trackers, verification status, and known local variations.
- **Audience**: Developers adding/maintaining curriculum presets and end users verifying how grades are estimated.
- **Prerequisites**: [05-DATA-MODEL.md](05-DATA-MODEL.md), [33-RISKS-AND-DECISIONS.md](33-RISKS-AND-DECISIONS.md) (`ADR-015`).
- **Related Docs**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md), [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md), [25-USER-MANUAL.md](25-USER-MANUAL.md).

> **Important Estimate Disclaimer**: Every preset displays *"Estimate. Check your school or exam board for official rules."* Education rules vary by province, school, exam board, syllabus, and cohort year. Users can duplicate any preset into a **Custom Program** and edit every scale, band, weight, term weight, and point table.

---

## 1. Summary Table of Shipped Presets

| Order | ID | Name | Region | Kind | Scale(s) | Year Roll-Up | Verified | Last Reviewed |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | `vn-thpt` | Vietnam National High School (THPT) | VN | national | 0–10 (`half_up`, 1 dec) | `(HK1 + 2×HK2) / 3` | **true** | 2026-12-16 |
| 2 | `cn-gaokao` | China High School (Gaozhong / Gaokao) | CN | national | 0–100 (60 pass), 0–150 | Simple average | false | 2026-12-16 |
| 3 | `ib-dp` | IB Diploma Programme (DP) | Intl | international | IB 1–7 (+EE/TOK `/45`) | Simple / explicit predicted | **true** | 2026-12-16 |
| 4 | `uk-gcse` | UK GCSE | UK | national | 9–1 (U ungraded) | Simple average / Best-8 | **true** | 2026-12-16 |
| 5 | `uk-alevel` | UK A-Level | UK | national | A*–E/U (UCAS 56..16) | Simple average / Best-3 | **true** | 2026-12-16 |
| 6 | `cambridge-igcse` | Cambridge IGCSE (CAIE) | Intl | exam-board | A*–G **and** 9–1 selectable | Simple average / Best-8 | **true** | 2026-12-16 |
| 7 | `cambridge-ial` | Cambridge International AS & A Level | Intl | exam-board | Inherits `uk-alevel` (AS/A2) | Best-3 estimator | **true** | 2026-12-16 |
| 8 | `edexcel-igcse` | Pearson Edexcel International GCSE | Intl | exam-board | Inherits `uk-gcse` (9–1) | Best-8 estimator | **true** | 2026-12-16 |
| 9 | `edexcel-ial` | Pearson Edexcel International A Level | Intl | exam-board | Inherits `uk-alevel` (AS/A2) | Best-3 estimator | **true** | 2026-12-16 |
| 10 | `uk-aqa-ocr` | UK AQA / OCR A-Level | UK | exam-board | Inherits `uk-alevel` (A*–E) | Best-3 estimator | **true** | 2026-12-16 |
| 11 | `us-highschool` | US High School (GPA / AP) | US | national | A–F (`4.0` UW / weighted) | Credit-weighted GPA | false | 2026-12-16 |
| 12 | `custom` | Custom Program | Custom | generic | `0–100%`, `10`, `20`, `5`, `4.0` | Configurable | **true** | 2026-12-16 |
| 20 | `fr-bac` | French Baccalauréat (Tier 2) | FR | national | 0–20 (`10` pass, Mention bands) | Simple average | false | 2026-12-16 |
| 21 | `de-abitur` | German Abitur / Oberstufe (Tier 2) | DE | national | 0–15 pts (mapped to 1.0–6.0) | Simple average | false | 2026-12-16 |
| 22 | `sg-alevel` | Singapore-Cambridge GCE A-Level (Tier 2) | SG | national | Inherits `uk-alevel` | Simple estimator | false | 2026-12-16 |
| 23 | `hk-dse` | Hong Kong DSE (Tier 2) | HK | national | `5**`–`1` / `U` (7..0 pts) | Best-5 total (`/35`) | false | 2026-12-16 |
| 24 | `au-atar` | Australian Senior Secondary (Tier 2) | AU | national | 0–100% (Bands 6–1) | Simple average | false | 2026-12-16 |
| 25 | `ca-highschool` | Canadian High School (Tier 2) | CA | national | 0–100% (`50` pass) | Simple average | false | 2026-12-16 |

---

## 2. Detailed Notes per Preset

### Tier 1 Presets

1. **`vn-thpt` — Vietnam National High School (THPT)** (`verified: true`)
   - **Models**: Stages Grade 10/11/12; 2 semesters (`HK1` weight `1`, `HK2` weight `2`); assessment categories Regular (`×1`), Midterm (`×2`), Final (`×3`); 10-point numeric scale rounded half-up to 1 decimal place; overall reference classification bands (*Tốt* `>= 8.0`, *Khá* `>= 6.5`, *Đạt* `>= 5.0`, *Chưa đạt* `< 5.0`); THPT National Exam tracker & interactive 3-subject university combination sum helper.
   - **Sources & Variations**: Reflects MOET Circular `22/2021/TT-BGDĐT`. Note that official academic classification (*Học lực / Kết quả học tập*) also evaluates minimum subject counts above thresholds (e.g. >= 6 subjects above 8.0/6.5), so band labels shown per average are marked as estimates.

2. **`cn-gaokao` — China High School** (`verified: false`)
   - **Models**: Stages Gao Yi / Gao Er / Gao San; 100-point scale (`60` pass) and 150-point scale option (for Chinese/Math/English); editable daily (`0.2`), midterm (`0.3`), final (`0.5`) weights; optional `4.0` GPA calculator (disabled by default); `subject_total_estimator` for mock/Gaokao totals (default 6 subjects, user-adjustable max scores such as 750 = 3×150 + 3×100); mock tracker (`一模`, `二模`, `三模`, `高考`).
   - **Variations**: Assessment weights, GPA conversions, and New Gaokao (`3+1+2` / `3+3`) scoring vary significantly by province and school.

3. **`ib-dp` — IB Diploma Programme** (`verified: true`)
   - **Models**: DP1 / DP2 stages; IB 1–7 ordinal scale across counted subjects + official EE/TOK 3-point bonus matrix (`/45`); IA / EE / TOK / CAS tracker with CAS logs and milestones.
   - **Sources**: Standard IB DP grading scale & core points matrix (preserved identically with zero regression).

4. **`uk-gcse` — UK GCSE** (`verified: true`)
   - **Models**: Years 10–11; 9–1 Ofqual ordinal scale (`4` pass, `U` ungraded); NEA/Coursework, Mock, and Exam categories; Autumn/Spring/Summer terms; Best-8 point total estimator.
   - **Variations**: Raw percentage grade boundaries change every exam series per exam board and paper; default percentage thresholds are editable approximations.

5. **`uk-alevel` — UK A-Level** (`verified: true`)
   - **Models**: Years 12–13; `A*–E / U` letter bands mapped to official UCAS Tariff points (`A*=56, A=48, B=40, C=32, D=24, E=16, U=0`), Best-3 total (`168` max for 3 A-Levels).
   - **Variations**: Percentage thresholds per grade boundary vary by syllabus and exam series.

6. **`cambridge-igcse` — Cambridge IGCSE** (`verified: true`)
   - **Models**: Dual selectable grading scales (`caie-a-g` for `A*–G` and `caie-9-1` for `9–1`), configurable per subject via `scaleOverrideId`.

7–10. **`cambridge-ial`, `edexcel-igcse`, `edexcel-ial`, `uk-aqa-ocr`** (`verified: true`)
   - Use `"extends"` inheritance from `uk-alevel` / `uk-gcse` to reuse validated Ofqual/UCAS scales while overriding stages (`AS`/`A2` for IAL) and descriptions.

11. **`us-highschool` — US High School (GPA / AP)** (`verified: false`)
   - **Models**: Grades 9–12; `A/B/C/D/F` mapped to `4.0/3.0/2.0/1.0/0.0`; credit-weighted Unweighted and Weighted GPA (configurable `+0.5` Honors / `+1.0` AP bonus, triggered by subject level SL=Honors / HL=AP or `"AP"` / `"Honors"` in name); AP 1–5 & SAT/ACT date/target tracker (no cross-test conversion).
   - **Variations**: Plus/minus letter cutoffs (`A-`, `B+`) and GPA weighting rules differ across US school districts; users can duplicate and adjust bands freely.

12. **`custom` — Custom Program** (`verified: true`)
   - **Models**: Generic template shipping 5 ready scales (`0–100%`, `0–10`, `0–20`, `1–5`, `A–F 4.0 GPA`). Intended to be duplicated via **Settings -> Program & Grading -> Duplicate as Custom Program** and customized in the UI or imported/exported as JSON.

### Tier 2 Presets (`verified: false`)
- **`fr-bac`**: `0–20` French numeric scale (`10` pass; Mention *Assez Bien* / *Bien* / *Très Bien*). Subject coefficients vary by stream/spécialité.
- **`de-abitur`**: `0–15` Oberstufe points mapped to `1.0–6.0` reference bands. Bundesland weighting differs.
- **`sg-alevel`**: Inherits `uk-alevel` `A–E` bands for JC1/JC2. Official 70/90 UAS university admission score varies by H1/H2/GP rules.
- **`hk-dse`**: `5**`–`1` mapped to `7..1` points with Best-5 (`/35`) estimator.
- **`au-atar`**: `0–100%` with Bands `1–6`. Does not model external state ATAR rank scaling.
- **`ca-highschool`**: `0–100%` (`50` pass) across 2 semesters; provincial exam weighting varies.

---

## 3. Adding or Customizing Presets

- **Developers**: Add a `<id>.json` file in `src/core/programs/presets/`, register it in `src/core/programs/programRegistry.ts`, add i18n keys to `src/locales/{en,vi,zh-CN}/modules.json`, and run `pnpm test` (`programPresets.test.ts` automatically validates all bundled presets against `ProgramPresetSchema`).
- **End Users**: Open **Settings -> Program & Grading**, click **Duplicate as Custom Program** on any preset, and edit scales, grade bands, rounding mode, pass marks, assessment categories/coefficients, term roll-up rules, or export/import JSON.
