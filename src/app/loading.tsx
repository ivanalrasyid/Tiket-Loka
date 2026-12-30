import { TiketLokaLogoLoader } from "@/components/ui/tiketloka-loader";

export default function RootLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-canvas px-4">
      <TiketLokaLogoLoader label="Memuat TiketLoka..." />
    </div>
  );
}
