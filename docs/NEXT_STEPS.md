# Next Steps

## Exact next task
**Verify Phase 2 on the developer's machine**, then commit `feat: implement JWT authentication`.

## Verification checklist
1. `cd frontend ; npm install @hookform/resolvers ; npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event ; npm pkg set scripts.test="vitest run"`
2. `cd backend ; mvn test` -> expect 19 tests, BUILD SUCCESS
3. `mvn spring-boot:run` -> Flyway applies V1; tables `users`, `user_profiles` appear in Workbench
4. `cd frontend ; npm test` -> all pass; `npm run dev`
5. Register at /register, sign in at /login, see welcome page, sign out, check wrong-password message
6. Check the `users` table: `password_hash` starts with `$2a$` (BCrypt), not the real password

## After verification: Phase 3 — App layout + Dashboard
Sidebar/top bar app shell, dashboard summary API (real data), landing page can follow.
