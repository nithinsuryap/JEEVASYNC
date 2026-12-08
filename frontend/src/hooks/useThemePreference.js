import { useCallback } from "react";
import { usersApi } from "../api/users";
import { useAuth } from "../auth/useAuth";

// Saves the chosen theme to the user's profile so it follows them across devices.
// Failure is silent on purpose: the theme already changed locally.
export function useThemePreference() {
  const { user, updateUser } = useAuth();

  return useCallback(
    async (theme) => {
      if (!user || user.theme === theme) return;
      try {
        const saved = await usersApi.updateMe({
          fullName: user.fullName,
          phone: user.phone ?? "",
          timezone: user.timezone,
          currency: user.currency,
          theme,
        });
        updateUser(saved);
      } catch {
        /* local theme still applied */
      }
    },
    [user, updateUser]
  );
}
