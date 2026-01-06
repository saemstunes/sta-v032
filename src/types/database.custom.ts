export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface DatabaseCustom {
    public: {
        Tables: {
            modules: {
                Row: {
                    id: string
                    course_id: string
                    title: string
                    description: string | null
                    difficulty_level: number
                    order_index: number
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    course_id: string
                    title: string
                    description?: string | null
                    difficulty_level?: number
                    order_index?: number
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    course_id?: string
                    title?: string
                    description?: string | null
                    difficulty_level?: number
                    order_index?: number
                    created_at?: string
                    updated_at?: string
                }
            }
            classes: {
                Row: {
                    id: string
                    module_id: string
                    title: string
                    description: string | null
                    difficulty_level: number
                    order_index: number
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    module_id: string
                    title: string
                    description?: string | null
                    difficulty_level?: number
                    order_index?: number
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    module_id?: string
                    title?: string
                    description?: string | null
                    difficulty_level?: number
                    order_index?: number
                    created_at?: string
                    updated_at?: string
                }
            }
            class_lessons: {
                Row: {
                    id: string
                    class_id: string
                    title: string
                    description: string | null
                    lesson_type: 'video' | 'audio' | 'text' | 'interactive' | 'practice' | 'quiz' | 'reading'
                    content_url: string | null
                    duration_minutes: number
                    order_index: number
                    is_preview: boolean
                    has_pdf: boolean
                    has_audio: boolean
                    has_video: boolean
                    has_quiz: boolean
                    has_exercise: boolean
                    comments_enabled: boolean
                    thumbnail_url: string | null
                    video_platform: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    class_id: string
                    title: string
                    description?: string | null
                    lesson_type: 'video' | 'audio' | 'text' | 'interactive' | 'practice' | 'quiz' | 'reading'
                    content_url?: string | null
                    duration_minutes?: number
                    order_index?: number
                    is_preview?: boolean
                    has_pdf?: boolean
                    has_audio?: boolean
                    has_video?: boolean
                    has_quiz?: boolean
                    has_exercise?: boolean
                    comments_enabled?: boolean
                    thumbnail_url?: string | null
                    video_platform?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    class_id?: string
                    title?: string
                    description?: string | null
                    lesson_type?: 'video' | 'audio' | 'text' | 'interactive' | 'practice' | 'quiz' | 'reading'
                    content_url?: string | null
                    duration_minutes?: number
                    order_index?: number
                    is_preview?: boolean
                    has_pdf?: boolean
                    has_audio?: boolean
                    has_video?: boolean
                    has_quiz?: boolean
                    has_exercise?: boolean
                    comments_enabled?: boolean
                    thumbnail_url?: string | null
                    video_platform?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            music_categories: {
                Row: {
                    id: string
                    name: string
                    category_type: 'element' | 'extended' | 'specialty'
                    description: string | null
                    icon: string | null
                    color: string | null
                    order_index: number
                    is_active: boolean
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    name: string
                    category_type: 'element' | 'extended' | 'specialty'
                    description?: string | null
                    icon?: string | null
                    color?: string | null
                    order_index?: number
                    is_active?: boolean
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    name?: string
                    category_type?: 'element' | 'extended' | 'specialty'
                    description?: string | null
                    icon?: string | null
                    color?: string | null
                    order_index?: number
                    is_active?: boolean
                    created_at?: string
                    updated_at?: string
                }
            }
            courses: {
                Row: {
                    id: string
                    title: string
                    description: string | null
                    instructor_id: string | null
                    price: number | null
                    duration_minutes: number | null
                    level: 'beginner' | 'intermediate' | 'advanced' | 'professional'
                    access_level: 'free' | 'basic' | 'premium' | 'professional'
                    thumbnail_url: string | null
                    preview_video_url: string | null
                    is_published: boolean
                    music_elements: string[] | null
                    extended_category: string | null
                    prerequisites: string[] | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    title: string
                    description?: string | null
                    instructor_id?: string | null
                    price?: number | null
                    duration_minutes?: number | null
                    level?: 'beginner' | 'intermediate' | 'advanced' | 'professional'
                    access_level?: 'free' | 'basic' | 'premium' | 'professional'
                    thumbnail_url?: string | null
                    preview_video_url?: string | null
                    is_published?: boolean
                    music_elements?: string[] | null
                    extended_category?: string | null
                    prerequisites?: string[] | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    title?: string
                    description?: string | null
                    instructor_id?: string | null
                    price?: number | null
                    duration_minutes?: number | null
                    level?: 'beginner' | 'intermediate' | 'advanced' | 'professional'
                    access_level?: 'free' | 'basic' | 'premium' | 'professional'
                    thumbnail_url?: string | null
                    preview_video_url?: string | null
                    is_published?: boolean
                    music_elements?: string[] | null
                    extended_category?: string | null
                    prerequisites?: string[] | null
                    created_at?: string
                    updated_at?: string
                }
            },
            resource_libraries: {
                Row: {
                    id: string
                    entity_type: 'course' | 'module' | 'class' | 'lesson'
                    entity_id: string
                    name: string
                    description: string | null
                    icon: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    entity_type: 'course' | 'module' | 'class' | 'lesson'
                    entity_id: string
                    name: string
                    description?: string | null
                    icon?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    entity_type?: 'course' | 'module' | 'class' | 'lesson'
                    entity_id?: string
                    name?: string
                    description?: string | null
                    icon?: string | null
                    created_at?: string
                    updated_at?: string
                }
            },
            library_resources: {
                Row: {
                    id: string
                    library_id: string
                    title: string
                    description: string | null
                    resource_type: 'pdf' | 'audio' | 'video' | 'link' | 'book' | 'article' | 'image' | 'document' | 'text'
                    resource_url: string
                    file_size_mb: number | null
                    author: string | null
                    duration_minutes: number | null
                    page_count: number | null
                    access_tier: 'free' | 'basic' | 'premium' | 'professional'
                    is_public: boolean
                    view_count: number
                    download_count: number
                    tags: string[] | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    library_id: string
                    title: string
                    description?: string | null
                    resource_type: 'pdf' | 'audio' | 'video' | 'link' | 'book' | 'article' | 'image' | 'document' | 'text'
                    resource_url: string
                    file_size_mb?: number | null
                    author?: string | null
                    duration_minutes?: number | null
                    page_count?: number | null
                    access_tier?: 'free' | 'basic' | 'premium' | 'professional'
                    is_public?: boolean
                    view_count?: number
                    download_count?: number
                    tags?: string[] | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    library_id?: string
                    title?: string
                    description?: string | null
                    resource_type?: 'pdf' | 'audio' | 'video' | 'link' | 'book' | 'article' | 'image' | 'document' | 'text'
                    resource_url?: string
                    file_size_mb?: number | null
                    author?: string | null
                    duration_minutes?: number | null
                    page_count?: number | null
                    access_tier?: 'free' | 'basic' | 'premium' | 'professional'
                    is_public?: boolean
                    view_count?: number
                    download_count?: number
                    tags?: string[] | null
                    created_at?: string
                    updated_at?: string
                }
            },
            pricing_tiers: {
                Row: {
                    id: string
                    entity_type: 'lesson' | 'class' | 'module' | 'course'
                    entity_id: string
                    single_price: number
                    bundle_5_price: number | null
                    bundle_10_price: number | null
                    bundle_20_price: number | null
                    monthly_price: number | null
                    yearly_price: number | null
                    is_active: boolean
                    updated_at: string
                }
                Insert: {
                    id?: string
                    entity_type: 'lesson' | 'class' | 'module' | 'course'
                    entity_id: string
                    single_price: number
                    bundle_5_price?: number | null
                    bundle_10_price?: number | null
                    bundle_20_price?: number | null
                    monthly_price?: number | null
                    yearly_price?: number | null
                    is_active?: boolean
                    updated_at?: string
                }
                Update: {
                    id?: string
                    entity_type?: 'lesson' | 'class' | 'module' | 'course'
                    entity_id?: string
                    single_price?: number
                    bundle_5_price?: number | null
                    bundle_10_price?: number | null
                    bundle_20_price?: number | null
                    monthly_price?: number | null
                    yearly_price?: number | null
                    is_active?: boolean
                    updated_at?: string
                }
            },
            custom_purchases: {
                Row: {
                    id: string
                    user_id: string
                    selected_lessons: string[] | null
                    selected_classes: string[] | null
                    selected_modules: string[] | null
                    selected_courses: string[] | null
                    total_items: number
                    base_price: number
                    tier_discount: number | null
                    final_price: number
                    currency: string | null
                    payment_status: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled' | null
                    payment_method: string | null
                    transaction_id: string | null
                    payment_provider: string | null
                    access_granted_at: string | null
                    access_expires_at: string | null
                    is_lifetime_access: boolean | null
                    notes: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    selected_lessons?: string[] | null
                    selected_classes?: string[] | null
                    selected_modules?: string[] | null
                    selected_courses?: string[] | null
                    total_items: number
                    base_price: number
                    tier_discount?: number | null
                    final_price: number
                    currency?: string | null
                    payment_status?: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled' | null
                    payment_method?: string | null
                    transaction_id?: string | null
                    payment_provider?: string | null
                    access_granted_at?: string | null
                    access_expires_at?: string | null
                    is_lifetime_access?: boolean | null
                    notes?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    selected_lessons?: string[] | null
                    selected_classes?: string[] | null
                    selected_modules?: string[] | null
                    selected_courses?: string[] | null
                    total_items?: number
                    base_price?: number
                    tier_discount?: number | null
                    final_price?: number
                    currency?: string | null
                    payment_status?: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled' | null
                    payment_method?: string | null
                    transaction_id?: string | null
                    payment_provider?: string | null
                    access_granted_at?: string | null
                    access_expires_at?: string | null
                    is_lifetime_access?: boolean | null
                    notes?: string | null
                    created_at?: string
                    updated_at?: string
                }
            },
            user_lesson_tracking: {
                Row: {
                    id: string
                    user_id: string
                    course_id: string
                    module_id: string
                    class_id: string
                    lesson_id: string
                    started_at: string
                    completed_at: string | null
                    last_accessed_at: string
                    completion_percentage: number
                    time_spent_minutes: number
                    created_at: string
                    updated_at: string
                    video_watched_percentage: number
                    quiz_attempts: number
                    quiz_best_score: number
                    quiz_passed: boolean
                    personal_notes: string | null
                    bookmarked: boolean
                    difficulty_rating: number | null
                }
                Insert: {
                    id?: string
                    user_id: string
                    course_id: string
                    module_id: string
                    class_id: string
                    lesson_id: string
                    started_at?: string
                    completed_at?: string | null
                    last_accessed_at?: string
                    completion_percentage?: number
                    time_spent_minutes?: number
                    created_at?: string
                    updated_at?: string
                    video_watched_percentage?: number
                    quiz_attempts?: number
                    quiz_best_score?: number
                    quiz_passed?: boolean
                    personal_notes?: string | null
                    bookmarked?: boolean
                    difficulty_rating?: number | null
                }
                Update: {
                    id?: string
                    user_id?: string
                    course_id?: string
                    module_id?: string
                    class_id?: string
                    lesson_id?: string
                    started_at?: string
                    completed_at?: string | null
                    last_accessed_at?: string
                    completion_percentage?: number
                    time_spent_minutes?: number
                    created_at?: string
                    updated_at?: string
                    video_watched_percentage?: number
                    quiz_attempts?: number
                    quiz_best_score?: number
                    quiz_passed?: boolean
                    personal_notes?: string | null
                    bookmarked?: boolean
                    difficulty_rating?: number | null
                }
            },
            user_progress: {
                Row: {
                    user_id: string
                    courses_enrolled: number
                    courses_completed: number
                    modules_completed: number
                    classes_completed: number
                    lessons_completed: number
                    total_study_time_minutes: number
                    current_streak_days: number
                    last_study_date: string | null
                    learning_progress: Json | null
                    completed_courses: string[] | null
                }
                Insert: {
                    user_id: string
                    courses_enrolled?: number
                    courses_completed?: number
                    modules_completed?: number
                    classes_completed?: number
                    lessons_completed?: number
                    total_study_time_minutes?: number
                    current_streak_days?: number
                    last_study_date?: string | null
                    learning_progress?: Json | null
                    completed_courses?: string[] | null
                }
                Update: {
                    user_id?: string
                    courses_enrolled?: number
                    courses_completed?: number
                    modules_completed?: number
                    classes_completed?: number
                    lessons_completed?: number
                    total_study_time_minutes?: number
                    current_streak_days?: number
                    last_study_date?: string | null
                    learning_progress?: Json | null
                    completed_courses?: string[] | null
                }
            },
            activity_logs: {
                Row: {
                    id: string
                    user_id: string
                    activity_type: 'login' | 'lesson_start' | 'lesson_complete' | 'quiz_attempt' | 'course_enroll' | 'resource_download'
                    entity_type: string | null
                    entity_id: string | null
                    metadata: Json | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    activity_type: 'login' | 'lesson_start' | 'lesson_complete' | 'quiz_attempt' | 'course_enroll' | 'resource_download'
                    entity_type?: string | null
                    entity_id?: string | null
                    metadata?: Json | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    activity_type?: 'login' | 'lesson_start' | 'lesson_complete' | 'quiz_attempt' | 'course_enroll' | 'resource_download'
                    entity_type?: string | null
                    entity_id?: string | null
                    metadata?: Json | null
                    created_at?: string
                }
            }
        }
    }
}
