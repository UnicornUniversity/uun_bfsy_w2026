import { ThemeProvider } from "./theme/provider.jsx";

export function App() {
  return (
    <ThemeProvider>
      <main className="container py-4">Rozvrh</main>
    </ThemeProvider>
  );
}
