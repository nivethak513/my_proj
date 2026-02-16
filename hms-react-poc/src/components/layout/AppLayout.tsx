import { Outlet } from "react-router-dom";
import TopNavigationBar from "./TopNavigationBar";
import { useSettingsBackfill } from "@/hooks/useSettingsBackfill";

const AppLayout = () => {
  useSettingsBackfill();
  return (
    <div className="h-screen overflow-hidden bg-background flex flex-col">
      <TopNavigationBar />
      <main className="flex-1 px-6 pt-4 pb-6 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;