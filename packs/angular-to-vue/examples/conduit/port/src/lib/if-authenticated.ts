// core/auth/if-authenticated.directive.ts as a composable for `v-if` (comp.13). The directive subscribes to isAuthenticated,
// which emits on every new user object (currentUser is distinct by reference, the map after it is not), and toggles its view:
// shown when the state matches the condition and no view exists, otherwise removed if one exists. The same steps here, so a
// new user object while shown hides the block, as in the original.
import { ref, watch } from 'vue';
import { useUserStore } from '../stores/user';

export function useIfAuthenticated(condition: boolean) {
  const user = useUserStore();
  const hasView = ref(false);
  watch(
    () => user.currentUser,
    (u) => {
      const isAuthenticated = !!u;
      const authRequired = isAuthenticated && condition;
      const unauthRequired = !isAuthenticated && !condition;
      if ((authRequired || unauthRequired) && !hasView.value) hasView.value = true;
      else if (hasView.value) hasView.value = false;
    },
    { immediate: true },
  );
  return hasView;
}
