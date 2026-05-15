import { RicosViewer as Viewer } from "@wix/ricos";
import "@wix/ricos/css/all-plugins-viewer.css";

interface RicosViewerProps {
  content: unknown;
}

export default function RicosViewer({ content }: RicosViewerProps) {
  if (!content) return null;
  // @ts-expect-error — Ricos accepts the rich content draft object directly
  return <Viewer content={content} />;
}
