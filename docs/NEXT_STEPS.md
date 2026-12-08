# Next Steps

## Exact next task
**Verify Phase 3 on the developer's machine**, then commit `feat: add app layout, dashboard, profile and settings`.

## Verification checklist
1. `cd backend ; mvn test` -> expect 20 tests, BUILD SUCCESS
2. `cd frontend ; npm test` -> all pass
3. Start backend (`mvn spring-boot:run`) and frontend (`npm run dev`)
4. Sign in -> dashboard shows sidebar, 4 cards reading "Not available yet" (honest: modules not built)
5. Toggle dark mode (top bar) -> reload -> theme persists; Settings > Appearance matches
6. Narrow the browser (<1024px) -> sidebar becomes a menu button + drawer
7. Profile: change name -> Save -> toast; avatar/greeting update
8. Settings: change password (wrong current password shows an error); sign out and sign in with new one
9. Sidebar items for unbuilt modules show "not built yet" pages
10. (Optional, last) Delete account with a throwaway user

## After verification: Phase 4 — Document Vault
Upload (private storage, never public), list, download, delete, categories, metadata.
