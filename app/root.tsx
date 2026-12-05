import { Links, Outlet, Scripts } from "react-router";

import "./app.css";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta content="width=device-width, initial-scale=1" name="viewport" />
        <title>小説ページメーカー</title>
        <Links />
      </head>
      <body>
        {/* Base UI portals need this isolated stacking context (see app.css) */}
        <div className="root">{children}</div>
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
