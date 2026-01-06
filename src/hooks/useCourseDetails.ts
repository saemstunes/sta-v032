
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DatabaseCustom } from "@/types/database.custom";
import { SupabaseClient } from "@supabase/supabase-js";

// Types
type DbModule = DatabaseCustom["public"]["Tables"]["modules"]["Row"];
type DbClass = DatabaseCustom["public"]["Tables"]["classes"]["Row"];
type DbLesson = DatabaseCustom["public"]["Tables"]["class_lessons"]["Row"];

export type CourseDetails = DatabaseCustom["public"]["Tables"]["courses"]["Row"] & {
    modules: (DbModule & {
        classes: (DbClass & {
            lessons: DbLesson[];
        })[];
    })[];
};

export const useCourseDetails = (courseId: string | undefined) => {
    const supabaseCustom = supabase as unknown as SupabaseClient<DatabaseCustom>;

    return useQuery({
        queryKey: ["course-details", courseId],
        queryFn: async () => {
            if (!courseId) throw new Error("Course ID is required");

            // Fetch Course
            const { data: course, error: courseError } = await supabaseCustom
                .from("courses")
                .select("*")
                .eq("id", courseId)
                .single();

            if (courseError) throw courseError;

            // Fetch Modules
            const { data: modules, error: modulesError } = await supabaseCustom
                .from("modules")
                .select("*")
                .eq("course_id", courseId)
                .order("order_index");

            if (modulesError) throw modulesError;

            // Fetch Classes for all modules
            const moduleIds = modules.map(m => m.id);
            let classes: DbClass[] = [];
            if (moduleIds.length > 0) {
                const { data: classesData, error: classesError } = await supabaseCustom
                    .from("classes")
                    .select("*")
                    .in("module_id", moduleIds)
                    .order("order_index");

                if (classesError) throw classesError;
                classes = classesData;
            }

            // Fetch Lessons for all classes
            const classIds = classes.map(c => c.id);
            let lessons: DbLesson[] = [];
            if (classIds.length > 0) {
                const { data: lessonsData, error: lessonsError } = await supabaseCustom
                    .from("class_lessons")
                    .select("*")
                    .in("class_id", classIds)
                    .order("order_index");

                if (lessonsError) throw lessonsError;
                lessons = lessonsData;
            }

            // Assemble hierarchy
            const fullCourse: CourseDetails = {
                ...course,
                modules: modules.map(module => ({
                    ...module,
                    classes: classes
                        .filter(c => c.module_id === module.id)
                        .map(cls => ({
                            ...cls,
                            lessons: lessons.filter(l => l.class_id === cls.id)
                        }))
                }))
            };

            return fullCourse;
        },
        enabled: !!courseId
    });
};
