import { AdChannelSelectionProvider, AdChannelsProvider } from "./provider.account";
import { AdChannelsTableConfigProvider } from "./provider.table-config";

export default function Layout({ children }: { children: React.ReactNode }) {

  return (
    <AdChannelsTableConfigProvider>
      <AdChannelsProvider>
        <AdChannelSelectionProvider>
          {children}
        </AdChannelSelectionProvider>
      </AdChannelsProvider>
    </AdChannelsTableConfigProvider>
  );
}