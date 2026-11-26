import { router } from "expo-router";

// Back to the Today tab, closing every screen on top of the tabs.
export function goHome() {
  router.dismissAll();
  router.navigate("/");
}
