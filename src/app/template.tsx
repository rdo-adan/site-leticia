/**
 * Re-montado a cada navegação: aplica um fade-in suave (só CSS) ao trocar de página.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fx-page">{children}</div>;
}
