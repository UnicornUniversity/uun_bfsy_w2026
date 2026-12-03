import { MemberListProvider } from "./list-provider.jsx";
import { View } from "./list/view.jsx";

export function MemberList({ onBack }) {
  return (
    <MemberListProvider>
      <View onBack={onBack} />
    </MemberListProvider>
  );
}
