import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/add")({
  head: () => ({
    meta: [
      { title: "Add a meal | Nomory" },
      {
        name: "description",
        content: "Take a photo of your meal or upload one from your gallery.",
      },
      { property: "og:title", content: "Add a meal" },
      {
        property: "og:description",
        content: "Take a photo of your meal or upload one from your gallery.",
      },
    ],
  }),
  component: AddMealPage,
});

/** The shell opens the add-meal popover by itself on this path. */
function AddMealPage() {
  return <AppShell>{null}</AppShell>;
}
