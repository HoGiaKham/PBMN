import { AdChannelsProvider } from "./provider.ad-channels";

export default function Layout({ children }: { children: React.ReactNode }) {

  return (
    // Context quản lý account & channel được active
    <AdChannelsProvider>
      {children}
    </AdChannelsProvider>
  );
}