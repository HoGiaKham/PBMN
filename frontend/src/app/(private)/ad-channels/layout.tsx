import { AdChannelsProvider } from "./provider.account";
import { AdChannelsTableConfigProvider } from "./provider.table-config";

export default function Layout({ children }: { children: React.ReactNode }) {

  return (
    // Context quản lý account & channel được active
    <AdChannelsProvider>
      <AdChannelsTableConfigProvider>
        {children}
      </AdChannelsTableConfigProvider>
    </AdChannelsProvider>
  );
}