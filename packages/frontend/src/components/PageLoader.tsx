import NoteGlyph from "./NoteGlyph";
import "./PageLoader.css";

/** Full-page loading screen shared by the dashboard, quest map and battle. */
export default function PageLoader({ message }: { message: string }) {
  return (
    <main className="page-loader" role="status" aria-live="polite">
      <span className="page-loader-notes" aria-hidden="true">
        <NoteGlyph className="page-loader-note" />
        <NoteGlyph className="page-loader-note" />
        <NoteGlyph className="page-loader-note" />
      </span>
      <h1>{message}</h1>
    </main>
  );
}
