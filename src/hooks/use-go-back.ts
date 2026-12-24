import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";

/** Back to the screen someone came from, or `fallback` when they opened a link directly. */
export function useGoBack(fallback: "/" | "/memories" | "/calendar") {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const navigate = useNavigate();
  return () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: fallback });
  };
}
