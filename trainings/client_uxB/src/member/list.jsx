import { ListProvider } from "./list-provider.jsx";
import { View } from "./list/view.jsx";

export function MemberList({ onBack }) {
  return (
    <ListProvider>
      <View onBack={onBack} />
    </ListProvider>
  );
}
