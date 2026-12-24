RDK-Class — Validity & UI Audit Patch 01
Basis: stackblitz-starters-2qjv4jbb-main (43).zip

Files included (replace the same paths in the project):
- app/class-validity/page.tsx
- components/classValidity/StatusModule.tsx
- lib/classValidity/basis.ts
- lib/classValidity/differences.ts
- lib/classValidity/statusCalc.ts
- lib/classValidity/surveyRules.ts
- tests/differences.test.ts
- tests/statusCalc.test.ts

Changes:
1. Clarifies the Rules vs Nota Dinas difference for Annual/Intermediate under attendance and Renewal under attendance. Operational status remains calculated using the current Nota Dinas logic; the Rules difference is shown as an explanatory note.
2. Clarifies Case A as Re-classification Survey with Intermediate Survey scope (Annual scope extended to Intermediate). Afloat remains possible; if Bottom Survey is due, it is combined according to docking requirements.
3. Moves the vessel/inspection input card to the top of the Status tab so the sequence is input first, then status and findings.
4. Improves Indonesian labels and explains under attendance and the 30-day follow-up expectation for surveys lasting more than 30 days.
5. Updates regression expectations for the revised difference notes and adds Case A / under-attendance tests.

Validation:
- TypeScript/TSX syntax transpilation passed for all 8 changed source/test files.
- Full npm test, typecheck and build were NOT run: project dependencies were incomplete; npm ci --offline failed due to missing cached packages and normal npm ci timed out.

Important:
- This is a changed-files-only patch, not a complete project ZIP.
- No database migration or OneDrive integration is included.
- After replacing files, run: npm ci; npm test; npm run typecheck; npm run build.
