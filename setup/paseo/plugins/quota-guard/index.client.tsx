import type { PluginClientContext } from "@getpaseo/plugin/client";
import { GuardSettingsScreen } from "./client/settings-screen.tsx";

export default function contribute(client: PluginClientContext) {
  client.addSettingsScreen({
    id: "quota-guard",
    title: "Quota guard",
    icon: "Gauge",
    Component: GuardSettingsScreen,
  });
  client.addCommandCenterItem({
    id: "quota-guard",
    title: "Open Quota guard",
    icon: "Gauge",
    context: "global",
    onSelect({ openSettings }) {
      openSettings("quota-guard");
    },
  });
  return () => {};
}
