import { ListProvider } from "./list-provider.jsx";
import { View } from "./list/view.jsx";

export function SessionList({ onOpenMembers }) {
  return (
    <ListProvider>
      <View onOpenMembers={onOpenMembers} />
    </ListProvider>
  );
}
