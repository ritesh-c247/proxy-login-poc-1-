
import { ProxyProvider } from "./contexts/ProxyContext";
import ProxyBanner from "./components/ProxyBanner";

export default function RootLayout({ children }) {
  return (
    <html>
      <body style={{ fontFamily: "sans-serif", padding: 0, margin: 0 }}>
        <ProxyProvider>
          <ProxyBanner />
          <div style={{ padding: 20 }}>
            {children}
          </div>
        </ProxyProvider>
      </body>
    </html>
  );
}
