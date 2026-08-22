import { Providers } from "@/components/Providers";

export const metadata = {
  title: "Home Automation",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f9fafb" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
