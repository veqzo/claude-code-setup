import type { PluginClientContext } from "@getpaseo/plugin/client";
import { GuardSettingsScreen } from "./client/settings-screen.tsx";

export default function contribute(client: PluginClientContext) {
  client.addSettingsScreen({
    id: "agent-policy",
    title: "Agent policy",
    icon: "Gauge",
    Component: GuardSettingsScreen,
  });
  client.addCommandCenterItem({
    id: "agent-policy",
    title: "Open Agent policy",
    icon: "Gauge",
    context: "global",
    onSelect({ openSettings }) {
      openSettings("agent-policy");
    },
  });
  return () => {};
}
