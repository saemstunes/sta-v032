
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { DatabaseCustom } from "@/types/database.custom";
import { SupabaseClient } from "@supabase/supabase-js";
import { startOfWeek, subDays, format } from 'date-fns';

type ActivityLog = DatabaseCustom["public"]["Tables"]["activity_logs"]["Row"];
type LessonTracking = DatabaseCustom["public"]["Tables"]["user_lesson_tracking"]["Row"];

export const useUserAnalytics = () => {
    const { user } = useAuth();
    const supabaseCustom = supabase as unknown as SupabaseClient<DatabaseCustom>;

    const { data: analyticsData, isLoading } = useQuery({
        queryKey: ["user-analytics", user?.id],
        queryFn: async () => {
            if (!user) return null;

            const now = new Date();
            const last7Days = subDays(now, 7);

            // 1. Fetch Lesson Tracking History (for recent activity & time aggregation)
            const { data: lessonHistory, error: lessonError } = await supabaseCustom
                .from("user_lesson_tracking")
                .select("*, courses(title)") // Join properly if FK exists, else just fetch tracking
                .eq("user_id", user.id)
                .order("last_accessed_at", { ascending: false });

            if (lessonError) throw lessonError;

            // 2. Calculate Stats
            const totalTimeMinutes = lessonHistory.reduce((acc, curr) => acc + (curr.time_spent_minutes || 0), 0);
            const completedLessons = lessonHistory.filter(l => l.completion_percentage === 100).length;
            const inProgressLessons = lessonHistory.filter(l => l.completion_percentage > 0 && l.completion_percentage < 100).length;

            // 3. Activity Chart Data (Last 7 Days)
            // Group time_spent by day
            const dailyActivity: Record<string, number> = {};
            for (let i = 0; i < 7; i++) {
                const day = format(subDays(now, i), 'yyyy-MM-dd');
                dailyActivity[day] = 0;
            }

            // Using lesson tracking updated_at or last_accessed_at as proxy for activity "today"
            // Start note: This is imperfect as 'last_accessed_at' only stores the LAST time. 
            // Ideally we'd query 'activity_logs' for time-series.
            // But since activity_logs is new, we use lesson history as a proxy for "Total" stats
            // and maybe just show lesson counts for "Daily" if we don't have historical logs.

            // For now, let's just count "last_accessed" dates. 
            // In a real production app, we'd log every session to 'activity_logs'.
            lessonHistory.forEach(item => {
                const dateKey = format(new Date(item.last_accessed_at), 'yyyy-MM-dd');
                if (dailyActivity[dateKey] !== undefined) {
                    dailyActivity[dateKey] += item.time_spent_minutes;
                }
            });

            const chartData = Object.entries(dailyActivity)
                .map(([date, minutes]) => ({
                    date: format(new Date(date), 'EEE'),
                    minutes
                }))
                .reverse();

            // 4. Streaks (Mocked for now as we don't have daily login logs yet)
            // Logic: Check consecutive days in lesson history?
            // Simple approach: non-zero activity today + yesterday etc.
            let currentStreak = 0;
            // ... simple check ...

            return {
                summary: {
                    totalTimeMinutes,
                    completedLessons,
                    inProgressLessons,
                    coursesStarted: new Set(lessonHistory.map(l => l.course_id)).size
                },
                recentActivity: lessonHistory.slice(0, 5),
                chartData
            };
        },
        enabled: !!user
    });

    return { analyticsData, isLoading };
};
