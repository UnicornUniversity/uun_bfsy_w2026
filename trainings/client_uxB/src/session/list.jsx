import { ListProvider } from "./list-provider.jsx";
import { PassProvider } from "./pass-provider.jsx";
import { View } from "./list/view.jsx";

export function SessionList({ onOpenMembers, onOpenLogs }) {
  return (
    <ListProvider>
      <PassProvider>
        <View onOpenMembers={onOpenMembers} onOpenLogs={onOpenLogs} />
      </PassProvider>
    </ListProvider>
  );
}
