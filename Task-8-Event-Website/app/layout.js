import "./globals.css";
import ThemeToggle from "./components/ThemeToggle";
import { isMockMode } from "../lib/mock";
export const metadata = {
  title: "Buea Builders Meetup — Register",
  description: "Limited seats. Register, or join the waiting list.",
};
const themeScript = `(function(){try{var t=localStorage.getItem('meetup-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;}catch(e){}})();`;
export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <header className="topbar"><div className="wrap">
          <a className="brand" href="/">BUEA <span>BUILDERS</span></a>
          <nav><a href="/">Event</a><a href="/organiser">Organiser</a><ThemeToggle /></nav>
        </div></header>
        {isMockMode() && <div className="mock-banner">Preview data — design screenshot mode (TASK8_MOCK_DATA=1), not the live database</div>}
        {children}
        <footer><div className="wrap">Buea Builders Meetup · Built by Clinton Likuka · Datheon Task 8</div></footer>
      </body>
    </html>
  );
}
