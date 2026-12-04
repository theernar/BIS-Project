# AI usage

## Margulan (24B031739): Architecture and Cybersecurity

| Task | AI tool | What AI gave me | What I checked or changed |
|---|---|---|---|
| Security review and testing of the Authorization and Employees parts | Claude | A list of weak points found in the code: the login limit works per username, the token signature is compared with `!==`, the signing key comes from the service-role key, the token is kept in localStorage, the password rule checks only length | I opened `src/lib/auth.functions.ts`, `src/lib/session-token.server.ts` and `src/lib/employees.functions.ts` and confirmed each point in the code myself. I tested the website: sign-in with a login and a password, and as an administrator I reset an employee's password, added employees and deleted them. The points that are not fixed are written as known limits in `docs/security.md` |
| Drafts of `docs/security.md` and `docs/architecture.md` | Claude | Draft text based on the project files | I compared the text with the real code (file names, the 5 attempts / 5 minutes limit, the roles, the Employees functions) and kept only what matches the code |
| Individual report (draft and structure) | Claude | A draft filled in from the report template | I replaced the placeholders with my own commit links and my own test results, and I can explain the code in it |

## Abdizhaleluly Yernar (24B032169): Application & Development. 

| Task | AI tool | What AI gave me | What I checked or changed |
|---|---|---|---|
| Writing prompts for vibecoding | ChatGPT | Helped me create clear, structured and effective prompts in English for vibecoding. It also helped me improve the English wording of my requirements. | I reviewed and adjusted the prompts to make sure they accurately described the features, changes and bugs that needed to be addressed in our project. |
| Creating the website | Lovable | Generated the website and implemented features based on the prompts I provided. It helped speed up the website development process. | I provided requirements for new features, reported bugs and requested changes. I tested the implemented features and checked whether they worked as expected. |
| Developing additional ideas and functions for the ERP system | ChatGPT | Suggested additional features, requirements and ideas to improve our ERP system. | I evaluated the suggestions based on their usefulness for employees, shop managers and the overall business. I selected ideas that could bring practical value to the business. |

## Kozhamuratova Liana (24B032150): Testing, Analytics & Integration

AI tool: Claude Code (model Claude Opus 5.5) working in my local copy of the repository. Commits it helped with are marked `Co-Authored-By: Claude`.

| Task | AI tool | What AI gave me | What I checked or changed |
|---|---|---|---|
| Analysis of the whole project | Claude Code | An overview of the architecture and a ranked list of problems: sellers received all data (purchase prices, expenses), sellers could change or delete any record, two cash registers at the same time could overwrite a sale, dates were calculated in UTC instead of Asia/Almaty, the README was a Lovable template | I chose what to fix before the end-term. I decided not to rewrite the sales flow for two registers at the same time (too risky before the exam); it stays a known limit |
| Server-side role rules (`src/lib/sync-policy.ts`, `src/lib/db.functions.ts`) | Claude Code | Code that removes purchase prices, suppliers, expenses and customers from the data sent to sellers, lets a seller change only their own sales, blocks deleting sales and stock history, and keeps the stored purchase price; 10 unit tests for these rules | I ran all tests (84 passed). I also signed in as a seller on the website and checked that a sale, its cancellation and closing the register still work |
| Bug fixes: store date, translation, low-stock limit, unused code | Claude Code | Found that "today" used UTC or the device time zone, so between 00:00 and 05:00 in Almaty defects and monthly pages used the wrong day or month; one untranslated error message; the low-stock limit written in two places; unused functions. Wrote `storeToday()` and tests for midnight and the start of a month | I ran the tests (83 passed after one test for removed code was deleted) and checked that the type check has no errors |
| Automatic tests on GitHub (`.github/workflows/tests.yml`) | Claude Code | A GitHub Actions workflow that runs the type check and all unit tests on every push, and a Tests badge in the README | I watched the runs in the GitHub Actions tab. The pipeline is green, and it failed correctly when a teammate's commit removed `LoginScreen.tsx`, which showed that the check works |
| README | Claude Code | A README written from the code: features, roles, architecture, run steps, tests; later the team block and the status of the 4 demo components | I gave the team data (lecture time, group, team, student IDs) and edited the group/team rows and GitHub links myself. AI removed one claim that was not true in the code (a stock history tab on the product page) |
| Checking the repository against the end-term requirements | Claude Code | A list of what is done and what is missing (docs, seed data, `.env.example`, AI usage sections, commits of each member) | I used the list to plan my own part; each member does their own part from their own account |

## 24B031716 (ak1bolatova): Data & Database

| Task | AI tool | What AI gave me | What I checked or changed |
|---|---|---|---|
| ER diagram (`docs/er-diagram.md`) | Claude | A diagram of tables and relationships based on the migrations | I added it to the repository |
| Database architecture document | Claude | Added text about relationships, other tables, data integrity and limitations to the document first written by a teammate | I added the updated document to the repository |
| Database tests | Claude | An SQL file with 7 tests for demo data, order totals, constraints, relationships and Row Level Security | I ran the tests on a test database; they finished without errors |
| Git setup and repository files | Claude | Git commands, README and AI usage text | I fixed my git email and committed the files from my account |
| Individual report | Claude | Draft text for the report sections | I edited the draft to match my own work |

## Ataibekova Madina (24B030283): System Analysis & Requirements

| Task | AI tool | What AI gave me | What I checked or changed |
|---|---|---|---|
| Aim and objectives (`docs/aim-and-objectives.md`) | ChatGPT | Helped me define the project aim and five objectives based on the ERP system features. | I compared the objectives with our platform features and project requirements. |
| Competitor analysis (`docs/competitor-analysis.md`) | ChatGPT | Suggested a comparison of ERP systems and their features. | I reviewed the comparison based on the needs of our phone accessories store. External competitor claims still need verification. |
| SWOT analysis (`docs/swot-analysis.md`) | ChatGPT | Suggested strengths, weaknesses, opportunities and threats for our project. | I reviewed the suggested factors based on our project features and limitations. |
| UML use-case diagram (`docs/use-case-diagram.puml`) | ChatGPT | Generated PlantUML code with three actors and 12 use cases. | I checked the actors, use cases and system functions. Actual role permissions still need verification. |
| Low-stock notification bug | ChatGPT | Helped me identify the cause of incorrect Russian notification formatting and suggested code changes. | I located the relevant code in `ProductWorkspace.tsx`, updated `translations.json` and committed both changes from my GitHub account. Automated tests passed for the translation update. Final UI testing is pending deployment. |
| Individual report | ChatGPT | Helped me prepare the report structure and improve the English wording. | I added my actual GitHub commit links and reviewed the report to make sure it reflected my contribution. |
