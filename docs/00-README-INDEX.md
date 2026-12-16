# 00 — Documentation Index & Glossary

- **Purpose**: Provide the master table of contents, recommended reading order, IB & technical glossary, and instructions for using this execution package.
- **Audience**: All project stakeholders, developers, QA engineers, and AI coding agents.
- **Prerequisites**: None.
- **Related Docs**: [README.md](../README.md) · [AGENTS.md](../AGENTS.md)

---

## 1. Recommended Reading Order

1. **Start Here**: [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md) -> [02-REQUIREMENTS.md](02-REQUIREMENTS.md)
2. **Architecture & Data**: [03-ARCHITECTURE.md](03-ARCHITECTURE.md) -> [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md) -> [05-DATA-MODEL.md](05-DATA-MODEL.md) -> [06-IPC-API-CONTRACT.md](06-IPC-API-CONTRACT.md)
3. **Feature & System Specs**: [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md) -> [08-SCHEDULER-NOTIFICATIONS.md](08-SCHEDULER-NOTIFICATIONS.md) -> [09-I18N.md](09-I18N.md) -> [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md) -> [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)
4. **Build, QA & Security**: [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md) -> [13-TESTING-STRATEGY.md](13-TESTING-STRATEGY.md) -> [14-SECURITY-PRIVACY.md](14-SECURITY-PRIVACY.md)
5. **Operational Guides**: [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md) -> [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md) -> [22-CODING-STANDARDS.md](22-CODING-STANDARDS.md) -> [23-MINIMAL-UI-GUIDE.md](23-MINIMAL-UI-GUIDE.md) -> [24-BUILD-AND-RELEASE-GUIDE.md](24-BUILD-AND-RELEASE-GUIDE.md) -> [25-USER-MANUAL.md](25-USER-MANUAL.md) -> [26-TROUBLESHOOTING.md](26-TROUBLESHOOTING.md)
6. **Execution & Tracking**: [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md) -> [31-MILESTONE-PROMPTS.md](31-MILESTONE-PROMPTS.md) -> [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md) -> [33-RISKS-AND-DECISIONS.md](33-RISKS-AND-DECISIONS.md) -> [34-OPEN-QUESTIONS.md](34-OPEN-QUESTIONS.md) -> [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md)

---

## 2. Complete Document Catalog

### Part A: Specification

| File                                                           | Title                                                |
| :------------------------------------------------------------- | :--------------------------------------------------- |
| [00-README-INDEX.md](00-README-INDEX.md)                       | Documentation Index & Glossary                       |
| [01-PRODUCT-SPEC.md](01-PRODUCT-SPEC.md)                       | Product Specification                                |
| [02-REQUIREMENTS.md](02-REQUIREMENTS.md)                       | Requirements (`FR-*`, `NFR-*`) & Traceability Matrix |
| [03-ARCHITECTURE.md](03-ARCHITECTURE.md)                       | System Architecture                                  |
| [04-FOLDER-STRUCTURE.md](04-FOLDER-STRUCTURE.md)               | Folder Structure & Ownership                         |
| [05-DATA-MODEL.md](05-DATA-MODEL.md)                           | Data Model & SQLite Schema                           |
| [06-IPC-API-CONTRACT.md](06-IPC-API-CONTRACT.md)               | IPC API Contract                                     |
| [07-FEATURE-SPECS.md](07-FEATURE-SPECS.md)                     | Feature Specifications                               |
| [08-SCHEDULER-NOTIFICATIONS.md](08-SCHEDULER-NOTIFICATIONS.md) | Scheduler, Background Mode, & Notifications          |
| [09-I18N.md](09-I18N.md)                                       | Internationalization (i18n) Specification            |
| [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md)                     | Settings Specification                               |
| [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md)       | UI Layer & Theming Contract (Stitch Replacement)     |
| [12-BUILD-PACKAGING-CI.md](12-BUILD-PACKAGING-CI.md)           | Build, Packaging, & CI Strategy                      |
| [13-TESTING-STRATEGY.md](13-TESTING-STRATEGY.md)               | Testing Strategy                                     |
| [14-SECURITY-PRIVACY.md](14-SECURITY-PRIVACY.md)               | Security & Privacy Specification                     |

### Part B: Operational Guides

| File                                                           | Title                                      |
| :------------------------------------------------------------- | :----------------------------------------- |
| [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md)     | Developer Environment Setup                |
| [21-IMPLEMENTATION-GUIDE.md](21-IMPLEMENTATION-GUIDE.md)       | Master Implementation Guide                |
| [22-CODING-STANDARDS.md](22-CODING-STANDARDS.md)               | Coding Standards & Engineering Conventions |
| [23-MINIMAL-UI-GUIDE.md](23-MINIMAL-UI-GUIDE.md)               | Minimal UI Implementation Guide            |
| [24-BUILD-AND-RELEASE-GUIDE.md](24-BUILD-AND-RELEASE-GUIDE.md) | Build & Release Guide                      |
| [25-USER-MANUAL.md](25-USER-MANUAL.md)                         | Study Planner User Manual                  |
| [26-TROUBLESHOOTING.md](26-TROUBLESHOOTING.md)                 | Troubleshooting Guide                      |

### Part C: Execution Plan

| File                                                   | Title                                         |
| :----------------------------------------------------- | :-------------------------------------------- |
| [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md)           | Master Execution Plan (`M0`–`M8`)             |
| [31-MILESTONE-PROMPTS.md](31-MILESTONE-PROMPTS.md)     | Ready-to-Use Milestone Prompts                |
| [32-QA-CHECKLISTS.md](32-QA-CHECKLISTS.md)             | QA & Release Checklists                       |
| [33-RISKS-AND-DECISIONS.md](33-RISKS-AND-DECISIONS.md) | Risks & Architectural Decision Records (ADRs) |
| [34-OPEN-QUESTIONS.md](34-OPEN-QUESTIONS.md)           | Open Questions                                |
| [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md)       | Living Progress Tracker                       |

---

## 3. Glossary

| Term         | Definition                                                                                                                 |
| :----------- | :------------------------------------------------------------------------------------------------------------------------- |
| **IA**       | **Internal Assessment**: Subject-specific coursework graded internally and moderated externally by the IB.                 |
| **EE**       | **Extended Essay**: Independent 4,000-word research paper required for the IB Diploma (`A`–`E` grade).                     |
| **TOK**      | **Theory of Knowledge**: Core IB course on epistemology (`A`–`E` grade; combines with EE for 0–3 bonus points).            |
| **CAS**      | **Creativity, Activity, Service**: Core IB experiential requirement tracked by hours and reflections across 3 strands.     |
| **SL / HL**  | **Standard Level / Higher Level**: IB subject difficulty tiers (students typically take 3 HL and 3 SL subjects).           |
| **Week A/B** | **Two-Week Timetable Rotation**: School schedule alternating between Week A and Week B from a configured start date.       |
| **IPC**      | **Inter-Process Communication**: Typed message passing between Electron's Renderer and Main processes via `contextBridge`. |
| **ADR**      | **Architectural Decision Record**: Short log capturing context, chosen decision, alternatives, and consequences.           |

---

## 4. How to Use This Package

1. Set up your machine using [20-DEV-ENVIRONMENT-SETUP.md](20-DEV-ENVIRONMENT-SETUP.md).
2. Execute one milestone at a time (`M0` through `M8`) by pasting the corresponding prompt from [31-MILESTONE-PROMPTS.md](31-MILESTONE-PROMPTS.md) into your coding agent.
3. Verify each milestone against its Stop/Review Gate in [30-EXECUTION-PLAN.md](30-EXECUTION-PLAN.md) and update [35-PROGRESS-TRACKER.md](35-PROGRESS-TRACKER.md).
4. Once Google Stitch UI designs are ready, swap the presentation layer following [11-UI-LAYER-AND-THEMING.md](11-UI-LAYER-AND-THEMING.md).
