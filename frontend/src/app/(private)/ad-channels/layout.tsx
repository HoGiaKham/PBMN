import { AdChannelSelectionProvider, AdChannelsProvider } from "./provider";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AdChannelsProvider>
      <AdChannelSelectionProvider>
        {children}
      </AdChannelSelectionProvider>
    </AdChannelsProvider>
  );
}