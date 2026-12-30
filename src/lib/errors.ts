/** Turns a Supabase error into a message a user can understand. */
export function errorText(error: unknown): string {
  const { code, message = '', name } = (error ?? {}) as {
    code?: string;
    message?: string;
    name?: string;
  };

  switch (code) {
    case 'P0001': // written by our own database or Edge Functions, e.g. "Only employers can post jobs"
      return message;
    case 'invalid_credentials':
      return 'That email and password don’t match. Check them and try again.';
    case 'email_not_confirmed':
      return 'Confirm your email first. Check your inbox for the link.';
    case 'user_already_exists':
    case 'email_exists':
      return 'There’s already an account with this email. Log in instead.';
    case 'weak_password':
      return 'Choose a stronger password.';
    case 'email_address_invalid':
      return 'This email address can’t be used. Try another one.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many tries. Wait a few minutes, then try again.';
  }
  if (name === 'AuthRetryableFetchError' || name === 'FunctionsFetchError' || /fetch|network/i.test(message)) {
    return 'Can’t connect. Check your internet and try again.';
  }
  console.warn('Unexpected error', code, message);
  return 'Something went wrong. Please try again.';
}
