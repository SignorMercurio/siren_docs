import { RootProvider } from "fumadocs-ui/provider/next";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { source } from "@/lib/source";
import { baseOptions } from "@/lib/layout.shared";
import "./global.css";
import { Inter } from "next/font/google";
import type { Metadata } from "next";
import { FloatingHeader } from "@/components/docs/floating-header";
import { LayoutEffects } from "@/components/docs/layout-effects";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <RootProvider>
          <DocsLayout
            tree={source.pageTree}
            {...baseOptions()}
            slots={{ header: FloatingHeader }}
            sidebar={{
              tabs: {
                transform(option, node) {
                  const colors: Record<string, string> = {
                    "/": "#818cf8",
                    "/reference": "#f59e0b",
                  };
                  const color =
                    colors[option.url] ?? "var(--color-fd-foreground)";

                  return {
                    ...option,
                    icon: (
                      <div
                        className="[&_svg]:size-full rounded-lg size-full max-md:border max-md:p-1.5"
                        style={{ color, backgroundColor: `${color}1a` }}
                      >
                        {node.icon}
                      </div>
                    ),
                  };
                },
              },
            }}
          >
            <LayoutEffects />
            {children}
          </DocsLayout>
        </RootProvider>
      </body>
    </html>
  );
}
