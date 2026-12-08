// Turns any Axios error into a friendly message for the user.
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error?.response) {
    return "Cannot reach the server. Please check your connection and try again.";
  }
  return error.response.data?.message || fallback;
}
