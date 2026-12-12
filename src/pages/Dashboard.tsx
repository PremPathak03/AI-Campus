import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSchedules, useClasses } from "@/hooks/useSchedules";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { useNotifications } from "@/hooks/useNotifications";
import { useFirebaseMessaging } from "@/hooks/useFirebaseMessaging";
import { useClassNotifications } from "@/hooks/useClassNotifications";
import { format } from "date-fns";
import { DashboardSkeleton } from "@/components/SkeletonLoaders";
import { Capacitor } from "@capacitor/core";

const Dashboard = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  
  const { data: schedules, isLoading: schedulesLoading, isError: scheduleError } = useSchedules(userId);
  const { data: classes, isLoading: classesLoading, isError: classError } = useClasses(schedules?.[0]?.id);
  const { data: settings } = useNotificationSettings(userId);
  const { permission, scheduleClassReminder } = useNotifications();
  const { requestPermissionAndGetToken } = useFirebaseMessaging(userId);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const showNotificationBanner =
    !Capacitor.isNativePlatform() && permission === "default" && (settings?.enabled ?? true) && !promptDismissed;
  
  // Auto-schedule class notifications (native only)
  useClassNotifications(classes, settings);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/login");
        return;
      }
      setUserId(session.user.id);
      
      setLoading(false);
    });
  }, [navigate]);

  // Schedule notifications for today's classes
  useEffect(() => {
    if (classes && settings && permission === "granted") {
      classes.forEach((classItem) => {
        scheduleClassReminder(classItem, settings);
      });
    }
  }, [classes, settings, permission, scheduleClassReminder]);

  const handleEnableNotifications = async () => {
    setPromptDismissed(true);
    
    // Use Firebase Cloud Messaging to get token and enable notifications
    await requestPermissionAndGetToken();
  };

  const now = new Date();
  const currentDay = format(now, "EEEE");
  const currentTime = format(now, "HH:mm");
  const todayClasses = (classes ?? [])
    .filter((item) => item.days_of_week.includes(currentDay))
    .sort((left, right) => left.start_time.localeCompare(right.start_time));
  const nextClass = todayClasses.find((item) => item.start_time.slice(0, 5) >= currentTime);

  if (loading || schedulesLoading || classesLoading) {
    return (
      <Layout>
        <DashboardSkeleton />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 py-2 sm:space-y-8 sm:py-5">
        <header className="border-b pb-5 sm:pb-7">
          <time className="text-sm font-medium text-muted-foreground" dateTime={format(now, "yyyy-MM-dd")}>
            {format(now, "EEEE, MMMM d")}
          </time>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">Today on campus</h1>
        </header>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
          <section aria-labelledby="today-classes-title" className="min-w-0 rounded-lg border bg-card">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-6">
              <div>
                <h2 id="today-classes-title" className="text-lg font-semibold">Class agenda</h2>
                {schedules?.[0] && <p className="text-sm text-muted-foreground">{schedules[0].name}</p>}
              </div>
              <Button asChild variant="outline" size="sm"><Link to="/schedule">Open timetable</Link></Button>
            </header>
            {scheduleError || classError ? (
              <p role="alert" className="px-4 py-8 text-sm text-muted-foreground sm:px-6">Your timetable could not be loaded. Open it to try again.</p>
            ) : todayClasses.length === 0 ? (
              <p className="px-4 py-8 text-sm text-muted-foreground sm:px-6">
                {schedules?.length ? "There are no classes on your timetable today." : "Create a timetable to see your classes here."}
              </p>
            ) : (
              <ol className="divide-y">
                {todayClasses.map((item) => {
                  const start = item.start_time.slice(0, 5);
                  const end = item.end_time.slice(0, 5);
                  const isCurrent = currentTime >= start && currentTime < end;
                  const status = isCurrent ? "In progress" : item.id === nextClass?.id ? "Next class" : null;
                  const location = [item.building, item.room_number && `Room ${item.room_number}`].filter(Boolean).join(" · ");
                  return (
                    <li key={item.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 px-4 py-4 sm:grid-cols-[5rem_minmax(0,1fr)] sm:px-6">
                      <div className="text-sm tabular-nums">
                        <time dateTime={start} className="block font-semibold">{start}</time>
                        <time dateTime={end} className="block text-muted-foreground">{end}</time>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <h3 className="break-words font-medium">{item.course_name}</h3>
                          {status && <span className="text-xs font-semibold text-primary">{status}</span>}
                        </div>
                        {(item.course_code || location) && (
                          <p className="mt-1 break-words text-sm text-muted-foreground">
                            {[item.course_code, location].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section aria-labelledby="reminders-title" className="rounded-lg border bg-card p-4 sm:p-5">
            <div className="flex items-center gap-2 text-primary">
              {permission === "denied" ? <BellOff className="size-4" aria-hidden="true" /> : <Bell className="size-4" aria-hidden="true" />}
              <h2 id="reminders-title" className="font-semibold text-foreground">Class reminders</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {permission === "denied"
                ? "Your browser has blocked notifications. Allow them in site settings to receive reminders."
                : "Choose how early you want to be reminded before class."}
            </p>
            {showNotificationBanner ? (
              <Button size="sm" onClick={handleEnableNotifications} className="mt-4">Enable reminders</Button>
            ) : (
              <Button asChild variant="outline" size="sm" className="mt-4"><Link to="/profile">Reminder settings</Link></Button>
            )}
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
