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
