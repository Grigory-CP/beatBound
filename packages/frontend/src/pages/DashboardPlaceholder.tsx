import DashboardLayout, {
  type DashboardNavItem
} from "../components/DashboardLayout";
import Mascot from "../components/Mascot";
import "./Dashboard.css";

interface DashboardPlaceholderProps {
  theme: "parent" | "teacher";
  nav: DashboardNavItem[];
  initials: string;
  title: string;
  description: string;
}

// Stand-in for dashboard tabs that haven't been designed or built yet.
export default function DashboardPlaceholder({
  theme,
  nav,
  initials,
  title,
  description
}: DashboardPlaceholderProps) {
  return (
    <DashboardLayout theme={theme} nav={nav} initials={initials}>
      <section className="dash-panel dash-placeholder">
        <Mascot />
        <h1 className="dash-section-title">{title}</h1>
        <p>{description}</p>
        <p className="dash-placeholder-tag">Coming soon</p>
      </section>
    </DashboardLayout>
  );
}
