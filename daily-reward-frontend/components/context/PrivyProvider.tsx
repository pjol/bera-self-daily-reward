'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { CHAIN } from '@/chain.config';

export default function Providers({children}: {children: React.ReactNode}) {
  return (
    <PrivyProvider

      appId={process.env.NEXT_PUBLIC_APP_ID || ""}
      config={{
        // Create embedded wallets for users who don't have a wallet
        defaultChain: CHAIN,
        supportedChains: [CHAIN],
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'off'
          }
        },
        appearance: {
          logo: "/icon.png",
          theme: "dark"
        }
      }}
    >
      {children}
    </PrivyProvider>
  );
}