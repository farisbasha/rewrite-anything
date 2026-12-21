// The show-authed directive (show-authed.directive.js, rules comp.09, check.05): an inline `display: inherit` when the
// attribute's value matches whether a user is signed in, `display: none` otherwise.
import { useUserStore } from '../stores/user.js';

export function useShowAuthed() {
  const user = useUserStore();
  return (showAuthed) => {
    const signedIn = !!user.current;
    return { display: (showAuthed === 'true') === signedIn ? 'inherit' : 'none' };
  };
}
