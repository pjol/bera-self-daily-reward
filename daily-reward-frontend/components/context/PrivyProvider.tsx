'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { berachainBepolia } from 'viem/chains'

export default function Providers({children}: {children: React.ReactNode}) {
  return (
    <PrivyProvider

      appId={process.env.NEXT_PUBLIC_APP_ID || ""}
      config={{
        // Create embedded wallets for users who don't have a wallet
        defaultChain: berachainBepolia,
        supportedChains: [berachainBepolia],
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