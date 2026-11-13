import { ListProvider } from "./list-provider.jsx";
import { PassProvider } from "./pass-provider.jsx";
import { View } from "./list/view.jsx";

export function SessionList({ onOpenMembers }) {
  return (
    <ListProvider>
      <PassProvider>
        <View onOpenMembers={onOpenMembers} />
      </PassProvider>
    </ListProvider>
  );
}
