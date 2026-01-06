import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { DatabaseCustom } from "@/types/database.custom";
import { SupabaseClient } from "@supabase/supabase-js";

// Types
export type MusicCategory = DatabaseCustom["public"]["Tables"]["music_categories"]["Row"] & {
    courses: CourseWithProgress[];
};

export type Course = DatabaseCustom["public"]["Tables"]["courses"]["Row"] & {
    instructor?: {
        full_name: string | null;
        avatar_url: string | null;
    };
    modules_count?: number;
    total_lessons?: number;
};

export type CourseWithProgress = Omit<Course, 'instructor'> & {
    progress: number; // 0-100
    is_enrolled: boolean;
    // Component props (camelCase)
    accessLevel?: string;
    duration?: number | null;
    enrollmentCount?: number;
    averageRating?: number;
    skillsCount?: number;
    lessons?: number;
    preview?: any;
    instructor: {
        id: string | null;
        name: string;
        avatar: string | null;
        responseTime: string;
        rating: number;
    };
};

export const useLearningContent = () => {
    const { user } = useAuth();
    const supabaseCustom = supabase as unknown as SupabaseClient<DatabaseCustom>;

    return useQuery({
        queryKey: ["learning-content", user?.id],
        queryFn: async () => {
            // 1. Fetch Categories
            const { data: categories, error: catError } = await supabaseCustom
                .from("music_categories")
                .select("*")
                .eq("is_active", true)
                .order("order_index");

            if (catError) throw catError;

            // 2. Fetch Courses with Instructor info
            const { data: coursesData, error: courseError } = await supabaseCustom
                .from("courses")
                .select(`
          *,
          instructor:profiles!courses_instructor_id_fkey(full_name, avatar_url)
        `)
                .eq("is_published", true);

            if (courseError) throw courseError;

            // 3. Fetch User Progress (if logged in)
            let userProgressMap: Record<string, number> = {};
            let enrolledCourseIds: Set<string> = new Set();

            if (user) {
                // Fetch detailed lesson tracking to calculate progress
                const { data: trackingData } = await supabaseCustom
                    .from("user_lesson_tracking")
                    .select("course_id, lesson_id, completed_at")
                    .eq("user_id", user.id);

                if (trackingData) {
                    // Group by course
                    const courseTracking: Record<string, Set<string>> = {};
                    trackingData.forEach(t => {
                        if (!courseTracking[t.course_id]) courseTracking[t.course_id] = new Set();
                        if (t.completed_at) courseTracking[t.course_id].add(t.lesson_id);

                        // If they have any tracking data, they are "enrolled"
                        enrolledCourseIds.add(t.course_id);
                    });

                    Object.keys(courseTracking).forEach(cId => {
                        const completedCount = courseTracking[cId].size;
                        // For now assuming 10 lessons per course to enable progress bar visual
                        // In future iterate fetch to get real counts
                        userProgressMap[cId] = Math.min(100, (completedCount / 10) * 100);
                    });
                }
            }

            // 4. Map Courses to Categories and Transform to CamelCase
            const coursesWithProgress: CourseWithProgress[] = (coursesData as any[]).map(course => ({
                ...course,
                // Map DB fields to Frontend fields
                accessLevel: course.access_level,
                duration: course.duration_minutes,
                enrollmentCount: 0, // Mock or fetch real count
                averageRating: 0,   // Mock or fetch real rating
                skillsCount: (course.music_elements || []).length,
                lessons: 0, // Mock
                preview: {
                    type: 'video',
                    url: course.preview_video_url,
                    duration: 60, // Mock
                },
                instructor: {
                    id: course.instructor_id,
                    name: course.instructor?.full_name || 'Unknown Instructor',
                    avatar: course.instructor?.avatar_url,
                    responseTime: '24h', // Mock
                    rating: 5.0 // Mock
                },
                progress: userProgressMap[course.id] || 0,
                is_enrolled: enrolledCourseIds.has(course.id) || (userProgressMap[course.id] || 0) > 0,
                modules_count: 0,
                total_lessons: 0
            }));

            // Organize by categories
            const categorizedContent = categories.map(category => {
                // Find courses that match this category
                const categoryCourses = coursesWithProgress.filter(c => {
                    const elements = c.music_elements || [];
                    const extended = c.extended_category;
                    const catName = category.name.toLowerCase();
                    return elements.some(e => e.toLowerCase() === catName) ||
                        (extended && extended.toLowerCase() === catName);
                });

                return {
                    ...category,
                    courses: categoryCourses
                } as MusicCategory;
            });

            return categorizedContent.filter(c => c.courses.length > 0 || c.category_type === 'element');
        }
    });
};
