import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { validateSettingsSearch } from "@/features/settings/settings.presentation";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Ajustes · Conti" }] }),
  component: SettingsPage,
  validateSearch: validateSettingsSearch,
});
