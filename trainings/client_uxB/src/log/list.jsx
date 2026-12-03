import { LogListContext, useLogListState } from "./use-log-list.js";
import { View } from "./view.jsx";

export function LogList({ onBack }) {
  const value = useLogListState();
  return (
    <LogListContext.Provider value={value}>
      <View onBack={onBack} />
    </LogListContext.Provider>
  );
}
