
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { DatabaseCustom } from "@/types/database.custom";
import { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";

type LessonTrackingCallback = {
    courseId: string;
    moduleId: string;
    classId: string;
    lessonId: string;
};

export const useLessonProgress = (ids: LessonTrackingCallback) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const supabaseCustom = supabase as unknown as SupabaseClient<DatabaseCustom>;

    const { courseId, moduleId, classId, lessonId } = ids;

    // 1. Fetch current progress
    const { data: progress, isLoading } = useQuery({
        queryKey: ["lesson-progress", user?.id, lessonId],
        queryFn: async () => {
            if (!user) return null;

            const { data, error } = await supabaseCustom
                .from("user_lesson_tracking")
                .select("*")
                .eq("user_id", user.id)
                .eq("lesson_id", lessonId)
                .maybeSingle();

            if (error) throw error;
            return data;
        },
        enabled: !!user && !!lessonId,
    });

    // 2. Start Lesson Mutation (upsert)
    const startLesson = useMutation({
        mutationFn: async () => {
            if (!user) throw new Error("User not authenticated");

            // Check if already started
            if (progress) return progress;

            const { data, error } = await supabaseCustom
                .from("user_lesson_tracking")
                .insert({
                    user_id: user.id,
                    course_id: courseId,
                    module_id: moduleId,
                    class_id: classId,
                    lesson_id: lessonId,
                    started_at: new Date().toISOString(),
                    last_accessed_at: new Date().toISOString(),
                    completion_percentage: 0
                })
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["lesson-progress", user?.id, lessonId] });
        }
    });

    // 3. Complete Lesson Mutation
    const completeLesson = useMutation({
        mutationFn: async () => {
            if (!user) throw new Error("User not authenticated");

            const { data, error } = await supabaseCustom
                .from("user_lesson_tracking")
                .upsert({
                    user_id: user.id,
                    course_id: courseId, // Needed for upsert if new
                    module_id: moduleId,
                    class_id: classId,
                    lesson_id: lessonId,
                    completed_at: new Date().toISOString(),
                    last_accessed_at: new Date().toISOString(),
                    completion_percentage: 100
                }, { onConflict: 'user_id, lesson_id' })
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            toast.success("Lesson Completed!");
            queryClient.invalidateQueries({ queryKey: ["lesson-progress", user?.id, lessonId] });
            queryClient.invalidateQueries({ queryKey: ["course-details", courseId] }); // Refresh course progress
            queryClient.invalidateQueries({ queryKey: ["learning-content"] }); // Refresh hub progress
        }
    });

    return {
        progress,
        isLoading,
        startLesson,
        completeLesson,
        isCompleted: !!progress?.completed_at
    };
};
