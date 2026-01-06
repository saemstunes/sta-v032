-- ============================================
-- Saem's Tunes Comprehensive Enhancement Migration
-- Date: 2026-01-06
-- Purpose: Implement 4-level lesson hierarchy, resource libraries,
--          community infrastructure, and comprehensive analytics
-- ============================================

-- ============================================
-- PART 1: RENAME EXISTING TABLES FOR HIERARCHY
-- ============================================

-- Rename course_modules to modules
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'course_modules') THEN
        ALTER TABLE course_modules RENAME TO modules;
        ALTER INDEX IF EXISTS course_modules_pkey RENAME TO modules_pkey;
        ALTER INDEX IF EXISTS idx_course_modules_course RENAME TO idx_modules_course;
        RAISE NOTICE 'Renamed course_modules to modules';
    END IF;
END $$;

-- Rename course_lessons to classes
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'course_lessons') THEN
        ALTER TABLE course_lessons RENAME TO classes;
        ALTER INDEX IF EXISTS course_lessons_pkey RENAME TO classes_pkey;
        ALTER INDEX IF EXISTS idx_course_lessons_module RENAME TO idx_classes_module;
        RAISE NOTICE 'Renamed course_lessons to classes';
    END IF;
END $$;

-- Update column names in classes table
ALTER TABLE classes RENAME COLUMN module_id TO module_id;  -- Already correct, just verify
ALTER TABLE classes DROP COLUMN IF EXISTS content_type;
ALTER TABLE classes DROP COLUMN IF EXISTS content_url;
ALTER TABLE classes DROP COLUMN IF EXISTS is_free_preview;

-- ============================================
-- PART 2: CREATE NEW CLASS_LESSONS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS class_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    lesson_type TEXT NOT NULL,
    content_url TEXT,
    duration_minutes INTEGER DEFAULT 0,
    order_index INTEGER DEFAULT 0,
    is_preview BOOLEAN DEFAULT FALSE,
    
    -- Resource indicators
    has_pdf BOOLEAN DEFAULT FALSE,
    has_audio BOOLEAN DEFAULT FALSE,
    has_video BOOLEAN DEFAULT FALSE,
    has_quiz BOOLEAN DEFAULT FALSE,
    has_exercise BOOLEAN DEFAULT FALSE,
    
    -- Comments enabled
    comments_enabled BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    thumbnail_url TEXT,
    video_platform TEXT, -- 'youtube', 'vimeo', 'direct'
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT class_lessons_lesson_type_check CHECK (
        lesson_type IN ('video', 'audio', 'text', 'interactive', 'practice', 'quiz', 'reading')
    )
);

-- Add foreign key constraint (will be added after ensuring classes table exists)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'class_lessons_class_id_fkey'
    ) THEN
        ALTER TABLE class_lessons 
        ADD CONSTRAINT class_lessons_class_id_fkey 
        FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_class_lessons_class ON class_lessons(class_id);
CREATE INDEX IF NOT EXISTS idx_class_lessons_order ON class_lessons(class_id, order_index);

-- ============================================
-- PART 3: ENHANCED CATEGORIZATION SYSTEM
-- ============================================

-- Add music element categorization to courses
ALTER TABLE courses ADD COLUMN IF NOT EXISTS music_elements TEXT[] DEFAULT '{}';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS extended_category TEXT;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS difficulty_level INTEGER DEFAULT 1;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS prerequisites UUID[] DEFAULT '{}';

-- Add difficulty to modules and classes
ALTER TABLE modules ADD COLUMN IF NOT EXISTS difficulty_level INTEGER DEFAULT 1;
ALTER TABLE modules ADD COLUMN IF NOT EXISTS prerequisites UUID[] DEFAULT '{}';
ALTER TABLE classes ADD COLUMN IF NOT EXISTS difficulty_level INTEGER DEFAULT 1;

-- Music categories master table
CREATE TABLE IF NOT EXISTS music_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    category_type TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    order_index INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT music_categories_type_check CHECK (
        category_type IN ('element', 'extended', 'specialty')
    )
);

-- Seed the 8 elements of music + extended categories
INSERT INTO music_categories (name, category_type, description, order_index) VALUES
-- 8 Elements
('Rhythm', 'element', 'Pattern of sounds and silences in music', 1),
('Melody', 'element', 'Sequence of musical notes perceived as a single entity', 2),
('Harmony', 'element', 'Combination of simultaneously sounded musical notes', 3),
('Timbre', 'element', 'Quality or color of a musical sound', 4),
('Texture', 'element', 'The way melody, harmony and rhythm combine in music', 5),
('Form', 'element', 'Structure and design of a musical composition', 6),
('Dynamics', 'element', 'Volume of sound in music', 7),
('Tempo', 'element', 'Speed at which music is played', 8),
-- Extended Categories
('Music Business', 'extended', 'Industry knowledge, marketing, and career development', 9),
('Music Production', 'extended', 'Recording, mixing, and mastering techniques', 10),
('Music History', 'extended', 'Evolution and cultural context of music', 11),
('Composition', 'extended', 'Creating original musical works', 12),
('Performance', 'extended', 'Stage presence and performance technique', 13),
('Music Theory', 'extended', 'Notation, harmony, and musical analysis', 14),
('Songwriting', 'extended', 'Crafting lyrics and melodies', 15),
('Improvisation', 'extended', 'Spontaneous musical creation', 16)
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- PART 4: RESOURCE LIBRARY SYSTEM
-- ============================================

CREATE TABLE IF NOT EXISTS resource_libraries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Polymorphic association
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT resource_libraries_entity_type_check CHECK (
        entity_type IN ('course', 'module', 'class', 'lesson')
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_resource_libraries_entity 
ON resource_libraries(entity_type, entity_id);

CREATE TABLE IF NOT EXISTS library_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    library_id UUID REFERENCES resource_libraries(id) ON DELETE CASCADE,
    
    title TEXT NOT NULL,
    description TEXT,
    resource_type TEXT NOT NULL,
    resource_url TEXT NOT NULL,
    file_size_mb NUMERIC(10,2),
    
    -- Metadata
    author TEXT,
    duration_minutes INTEGER,
    page_count INTEGER,
    
    -- Access control
    access_tier TEXT DEFAULT 'free',
    is_public BOOLEAN DEFAULT TRUE,
    
    -- Usage tracking
    view_count INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    
    -- Tags for searchability
    tags TEXT[] DEFAULT '{}',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT library_resources_type_check CHECK (
        resource_type IN ('pdf', 'audio', 'video', 'link', 'book', 'article', 'image', 'document', 'text')
    ),
    CONSTRAINT library_resources_access_check CHECK (
        access_tier IN ('free', 'basic', 'premium', 'professional')
    )
);

CREATE INDEX IF NOT EXISTS idx_library_resources_library ON library_resources(library_id);
CREATE INDEX IF NOT EXISTS idx_library_resources_type ON library_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_library_resources_tags ON library_resources USING GIN(tags);

-- ============================================
-- PART 5: CUSTOM PAYMENT & PRICING SYSTEM
-- ============================================

CREATE TABLE IF NOT EXISTS pricing_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    
    -- Individual pricing
    single_price NUMERIC(10,2) NOT NULL,
    
    -- Bundle pricing (quantity discounts)
    bundle_5_price NUMERIC(10,2),
    bundle_10_price NUMERIC(10,2),
    bundle_20_price NUMERIC(10,2),
    
    -- Subscription options
    monthly_price NUMERIC(10,2),
    yearly_price NUMERIC(10,2),
    
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT pricing_tiers_entity_check CHECK (
        entity_type IN ('lesson', 'class', 'module', 'course')
    ),
    
    UNIQUE(entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_pricing_tiers_entity ON pricing_tiers(entity_type, entity_id);

CREATE TABLE IF NOT EXISTS custom_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Purchase composition (flexible selection)
    selected_lessons UUID[] DEFAULT '{}',
    selected_classes UUID[] DEFAULT '{}',
    selected_modules UUID[] DEFAULT '{}',
    selected_courses UUID[] DEFAULT '{}',
    
    -- Pricing
    total_items INTEGER NOT NULL,
    base_price NUMERIC(10,2) NOT NULL,
    tier_discount NUMERIC(5,2) DEFAULT 0,
    final_price NUMERIC(10,2) NOT NULL,
    currency TEXT DEFAULT 'KES',
    
    -- Payment details
    payment_status TEXT DEFAULT 'pending',
    payment_method TEXT,
    transaction_id TEXT,
    payment_provider TEXT, -- 'mpesa', 'paypal', 'stripe'
    
    -- Access control
    access_granted_at TIMESTAMPTZ,
    access_expires_at TIMESTAMPTZ,
    is_lifetime_access BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT custom_purchases_payment_status_check CHECK (
        payment_status IN ('pending', 'completed', 'failed', 'refunded', 'cancelled')
    )
);

CREATE INDEX IF NOT EXISTS idx_custom_purchases_user ON custom_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_custom_purchases_status ON custom_purchases(payment_status);

-- ============================================
-- PART 6: COMMUNITY INFRASTRUCTURE
-- ============================================

CREATE TABLE IF NOT EXISTS community_threads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}',
    
    -- Thread properties
    is_pinned BOOLEAN DEFAULT FALSE,
    is_locked BOOLEAN DEFAULT FALSE,
    is_announcement BOOLEAN DEFAULT FALSE,
    
    -- Engagement metrics
    view_count INTEGER DEFAULT 0,
    reply_count INTEGER DEFAULT 0,
    reaction_count INTEGER DEFAULT 0,
    
    -- Smart backlinks to learning content
    linked_course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    linked_module_id UUID REFERENCES modules(id) ON DELETE SET NULL,
    linked_class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
    linked_lesson_id UUID REFERENCES class_lessons(id) ON DELETE SET NULL,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT community_threads_category_check CHECK (
        category IN ('general', 'theory', 'practice', 'gear', 'performance', 
                     'composition', 'production', 'business', 'help', 'showcase')
    )
);

CREATE INDEX IF NOT EXISTS idx_threads_category ON community_threads(category);
CREATE INDEX IF NOT EXISTS idx_threads_user ON community_threads(user_id);
CREATE INDEX IF NOT EXISTS idx_threads_activity ON community_threads(last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_threads_links ON community_threads(linked_course_id, linked_module_id);
CREATE INDEX IF NOT EXISTS idx_threads_tags ON community_threads USING GIN(tags);

CREATE TABLE IF NOT EXISTS community_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id UUID REFERENCES community_threads(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    parent_post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE,
    
    content TEXT NOT NULL,
    
    -- Post properties
    is_solution BOOLEAN DEFAULT FALSE,
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMPTZ,
    
    -- Metrics
    reaction_count INTEGER DEFAULT 0,
    reply_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_thread ON community_posts(thread_id);
CREATE INDEX IF NOT EXISTS idx_posts_user ON community_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_parent ON community_posts(parent_post_id);

-- Resource/Lesson Comments
CREATE TABLE IF NOT EXISTS resource_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Polymorphic reference
    commentable_type TEXT NOT NULL,
    commentable_id UUID NOT NULL,
    
    content TEXT NOT NULL,
    parent_comment_id UUID REFERENCES resource_comments(id) ON DELETE CASCADE,
    
    -- Metrics
    likes_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT resource_comments_type_check CHECK (
        commentable_type IN ('resource', 'lesson', 'class', 'module', 'course')
    )
);

CREATE INDEX IF NOT EXISTS idx_resource_comments_entity 
ON resource_comments(commentable_type, commentable_id);
CREATE INDEX IF NOT EXISTS idx_resource_comments_user ON resource_comments(user_id);

-- Reactions system (polymorphic)
CREATE TABLE IF NOT EXISTS reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Polymorphic target
    reactable_type TEXT NOT NULL,
    reactable_id UUID NOT NULL,
    
    reaction_type TEXT NOT NULL,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT reactions_type_check CHECK (
        reactable_type IN ('thread', 'post', 'comment', 'resource')
    ),
    CONSTRAINT reactions_reaction_check CHECK (
        reaction_type IN ('like', 'love', 'helpful', 'inspiring', 'fire', 'celebrate')
    ),
    
    UNIQUE(user_id, reactable_type, reactable_id, reaction_type)
);

CREATE INDEX IF NOT EXISTS idx_reactions_entity ON reactions(reactable_type, reactable_id);
CREATE INDEX IF NOT EXISTS idx_reactions_user ON reactions(user_id);

-- User community statistics
CREATE TABLE IF NOT EXISTS user_community_stats (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Participation
    threads_created INTEGER DEFAULT 0,
    posts_created INTEGER DEFAULT 0,
    comments_created INTEGER DEFAULT 0,
    
    -- Engagement
    reactions_given INTEGER DEFAULT 0,
    reactions_received INTEGER DEFAULT 0,
    solutions_provided INTEGER DEFAULT 0,
    
    -- Reputation
    reputation_points INTEGER DEFAULT 0,
    helpful_votes INTEGER DEFAULT 0,
    
    -- Badges
    badges TEXT[] DEFAULT '{}',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Real-time messaging infrastructure (future-ready)
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Participants (supports group chats)
    participant_ids UUID[] NOT NULL,
    
    -- Conversation metadata
    conversation_type TEXT DEFAULT 'direct',
    title TEXT,
    
    -- Last message info
    last_message_at TIMESTAMPTZ,
    last_message_content TEXT,
    last_message_sender_id UUID,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT conversations_type_check CHECK (
        conversation_type IN ('direct', 'group', 'support')
    )
);

CREATE INDEX IF NOT EXISTS idx_conversations_participants 
ON conversations USING GIN(participant_ids);

CREATE TABLE IF NOT EXISTS direct_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    message TEXT NOT NULL,
    
    -- Message status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    
    -- Attachments
    has_attachment BOOLEAN DEFAULT FALSE,
    attachment_url TEXT,
    attachment_type TEXT,
    
    -- Reactions
    reactions JSONB DEFAULT '[]',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT direct_messages_attachment_check CHECK (
        attachment_type IS NULL OR attachment_type IN ('image', 'audio', 'video', 'file')
    )
);

CREATE INDEX IF NOT EXISTS idx_dm_conversation ON direct_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_dm_sender ON direct_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_dm_unread ON direct_messages(conversation_id) 
WHERE is_read = FALSE;

-- Thread subscriptions for notifications
CREATE TABLE IF NOT EXISTS thread_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    thread_id UUID REFERENCES community_threads(id) ON DELETE CASCADE,
    
    notify_on_reply BOOLEAN DEFAULT TRUE,
    notify_on_solution BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, thread_id)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON thread_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_thread ON thread_subscriptions(thread_id);

-- ============================================
-- PART 7: COMPREHENSIVE PROGRESS TRACKING
-- ============================================

-- Master user progress table (if not exists, create; if exists, add columns)
DO $$
BEGIN
    CREATE TABLE IF NOT EXISTS user_progress (
        user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
END $$;

-- Add all progress columns
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS quiz_attempts_total INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS quiz_perfect_scores INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS quiz_average_score NUMERIC(5,2) DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS quiz_categories_mastered TEXT[] DEFAULT '{}';
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS last_quiz_date TIMESTAMPTZ;

-- Learning progress (4-level hierarchy)
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS courses_enrolled INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS courses_completed INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS modules_completed INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS classes_completed INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS lessons_completed INTEGER DEFAULT 0;

-- Time tracking
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS total_study_time_minutes INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS avg_daily_study_minutes NUMERIC(10,2) DEFAULT 0;

-- Streak tracking
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS current_streak_days INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS longest_streak_days INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS last_study_date DATE;

-- Music Elements Mastery (0-100 each)
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS rhythm_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS melody_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS harmony_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS timbre_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS texture_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS form_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS dynamics_mastery INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS tempo_mastery INTEGER DEFAULT 0;

-- Tool usage
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS tools_used TEXT[] DEFAULT '{}';
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS favorite_tool TEXT;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS total_tool_sessions INTEGER DEFAULT 0;

-- Achievements
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS total_xp INTEGER DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 1;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS achievements_unlocked TEXT[] DEFAULT '{}';

-- Subscription analytics (for admin)
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS subscription_revenue_generated NUMERIC(10,2) DEFAULT 0;
ALTER TABLE user_progress ADD COLUMN IF NOT EXISTS lifetime_value NUMERIC(10,2) DEFAULT 0;

-- Detailed lesson tracking
CREATE TABLE IF NOT EXISTS user_lesson_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- 4-level hierarchy tracking
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    module_id UUID REFERENCES modules(id) ON DELETE CASCADE,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES class_lessons(id) ON DELETE CASCADE,
    
    -- Progress
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
    completion_percentage INTEGER DEFAULT 0,
    time_spent_minutes INTEGER DEFAULT 0,
    
    -- Lesson-specific
    video_watched_percentage INTEGER DEFAULT 0,
    quiz_attempts INTEGER DEFAULT 0,
    quiz_best_score INTEGER DEFAULT 0,
    quiz_passed BOOLEAN DEFAULT FALSE,
    
    -- Resources
    resources_viewed UUID[] DEFAULT '{}',
    resources_downloaded UUID[] DEFAULT '{}',
    
    -- User notes
    personal_notes TEXT,
    bookmarked BOOLEAN DEFAULT FALSE,
    difficulty_rating INTEGER,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, lesson_id),
    
    CONSTRAINT user_lesson_tracking_completion_check CHECK (
        completion_percentage >= 0 AND completion_percentage <= 100
    ),
    CONSTRAINT user_lesson_tracking_video_check CHECK (
        video_watched_percentage >= 0 AND video_watched_percentage <= 100
    ),
    CONSTRAINT user_lesson_tracking_rating_check CHECK (
        difficulty_rating IS NULL OR (difficulty_rating >= 1 AND difficulty_rating <= 5)
    )
);

CREATE INDEX IF NOT EXISTS idx_user_lesson_user ON user_lesson_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_user_lesson_course ON user_lesson_tracking(course_id);
CREATE INDEX IF NOT EXISTS idx_user_lesson_module ON user_lesson_tracking(module_id);
CREATE INDEX IF NOT EXISTS idx_user_lesson_class ON user_lesson_tracking(class_id);
CREATE INDEX IF NOT EXISTS idx_user_lesson_completed ON user_lesson_tracking(user_id, completed_at);

-- Study session analytics
CREATE TABLE IF NOT EXISTS user_study_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    
    session_date DATE NOT NULL,
    session_start TIME NOT NULL,
    session_end TIME,
    duration_minutes INTEGER,
    
    -- Activities
    lessons_accessed UUID[] DEFAULT '{}',
    tools_used TEXT[] DEFAULT '{}',
    resources_viewed UUID[] DEFAULT '{}',
    
    -- Engagement metrics
    videos_watched INTEGER DEFAULT 0,
    quizzes_taken INTEGER DEFAULT 0,
    notes_written INTEGER DEFAULT 0,
    forum_posts INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, session_date, session_start)
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date 
ON user_study_sessions(user_id, session_date DESC);

-- ============================================
-- PART 8: TRIGGERS & FUNCTIONS
-- ============================================

-- Update thread metrics on new post
CREATE OR REPLACE FUNCTION update_thread_metrics()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE community_threads
    SET 
        reply_count = (SELECT COUNT(*) FROM community_posts WHERE thread_id = NEW.thread_id),
        last_activity_at = NOW(),
        updated_at = NOW()
    WHERE id = NEW.thread_id;
    
    -- Update user community stats
    INSERT INTO user_community_stats (user_id, posts_created)
    VALUES (NEW.user_id, 1)
    ON CONFLICT (user_id) DO UPDATE
    SET posts_created = user_community_stats.posts_created + 1,
        updated_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_thread_metrics ON community_posts;
CREATE TRIGGER trigger_update_thread_metrics
AFTER INSERT ON community_posts
FOR EACH ROW
EXECUTE FUNCTION update_thread_metrics();

-- Update user progress on lesson completion
CREATE OR REPLACE FUNCTION update_user_progress_on_lesson_complete()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.completed_at IS NOT NULL AND (OLD.completed_at IS NULL OR OLD IS NULL) THEN
        UPDATE user_progress
        SET 
            lessons_completed = lessons_completed + 1,
            last_study_date = CURRENT_DATE,
            updated_at = NOW()
        WHERE user_id = NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_lesson_complete_progress ON user_lesson_tracking;
CREATE TRIGGER trigger_lesson_complete_progress
AFTER INSERT OR UPDATE ON user_lesson_tracking
FOR EACH ROW
EXECUTE FUNCTION update_user_progress_on_lesson_complete();

-- Calculate user streak
CREATE OR REPLACE FUNCTION calculate_user_streak(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
    current_streak INTEGER := 0;
    last_date DATE;
    check_date DATE;
BEGIN
    SELECT MAX(session_date) INTO last_date
    FROM user_study_sessions
    WHERE user_id = p_user_id;
    
    IF last_date IS NULL THEN
        RETURN 0;
    END IF;
    
    -- Check if streak is broken (no activity yesterday or today)
    IF last_date < CURRENT_DATE - INTERVAL '1 day' THEN
        RETURN 0;
    END IF;
    
    check_date := last_date;
    
    WHILE EXISTS (
        SELECT 1 FROM user_study_sessions
        WHERE user_id = p_user_id AND session_date = check_date
    ) LOOP
        current_streak := current_streak + 1;
        check_date := check_date - INTERVAL '1 day';
    END LOOP;
    
    RETURN current_streak;
END;
$$ LANGUAGE plpgsql;

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all relevant tables (excluding views)
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN 
        SELECT c.table_name 
        FROM information_schema.columns c
        JOIN information_schema.tables t 
          ON c.table_schema = t.table_schema 
         AND c.table_name = t.table_name
        WHERE c.column_name = 'updated_at' 
          AND c.table_schema = 'public'
          AND t.table_type = 'BASE TABLE'  -- This excludes views
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS set_timestamp ON %I;
            CREATE TRIGGER set_timestamp
            BEFORE UPDATE ON %I
            FOR EACH ROW
            EXECUTE FUNCTION trigger_set_timestamp();
        ', t, t);
    END LOOP;
END $$;

-- ============================================
-- PART 9: ADMIN ANALYTICS VIEW
-- ============================================

CREATE OR REPLACE VIEW admin_user_analytics AS
SELECT 
    -- Anonymized user identifier
    SUBSTRING(u.id::TEXT, 1, 8) || '****' AS anonymized_user_id,
    
    -- Subscription info
    p.subscription_tier,
    p.role AS user_role,
    
    -- Progress metrics
    up.level AS user_level,
    up.total_xp,
    up.courses_enrolled,
    up.courses_completed,
    up.modules_completed,
    up.classes_completed,
    up.lessons_completed,
    up.total_study_time_minutes,
    up.current_streak_days,
    up.longest_streak_days,
    up.avg_daily_study_minutes,
    
    -- Music element proficiency
    ROUND((
        COALESCE(up.rhythm_mastery, 0) + 
        COALESCE(up.melody_mastery, 0) + 
        COALESCE(up.harmony_mastery, 0) + 
        COALESCE(up.timbre_mastery, 0) + 
        COALESCE(up.texture_mastery, 0) + 
        COALESCE(up.form_mastery, 0) + 
        COALESCE(up.dynamics_mastery, 0) + 
        COALESCE(up.tempo_mastery, 0)
    ) / 8.0, 2) AS avg_element_mastery,
    
    -- Engagement score
    ROUND(
        (COALESCE(up.quiz_attempts_total, 0) * 0.2) +
        (COALESCE(up.lessons_completed, 0) * 0.3) +
        (COALESCE(up.current_streak_days, 0) * 0.5) +
        (COALESCE(ucs.posts_created, 0) * 0.1) +
        (COALESCE(ucs.reputation_points, 0) * 0.05),
        2
    ) AS engagement_score,
    
    -- Community engagement
    COALESCE(ucs.threads_created, 0) AS threads_created,
    COALESCE(ucs.posts_created, 0) AS posts_created,
    COALESCE(ucs.reputation_points, 0) AS community_reputation,
    
    -- Revenue metrics
    up.subscription_revenue_generated,
    up.lifetime_value,
    
    -- Timestamps
    DATE(up.created_at) AS joined_date,
    up.last_study_date,
    
    -- Activity indicators
    CASE 
        WHEN up.last_study_date >= CURRENT_DATE - INTERVAL '7 days' THEN 'active'
        WHEN up.last_study_date >= CURRENT_DATE - INTERVAL '30 days' THEN 'occasional'
        ELSE 'inactive'
    END AS activity_status
    
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
LEFT JOIN user_progress up ON up.user_id = u.id
LEFT JOIN user_community_stats ucs ON ucs.user_id = u.id
WHERE u.deleted_at IS NULL;

-- Row Level Security for admin view
ALTER VIEW admin_user_analytics OWNER TO postgres;

-- ============================================
-- MIGRATION COMPLETE
-- ============================================

-- Log migration completion
DO $$
BEGIN
    RAISE NOTICE 'Comprehensive enhancement migration completed successfully!';
    RAISE NOTICE 'Tables created/updated:';
    RAISE NOTICE '  - modules (renamed from course_modules)';
    RAISE NOTICE '  - classes (renamed from course_lessons)';
    RAISE NOTICE '  - class_lessons (NEW)';
    RAISE NOTICE '  - music_categories (NEW)';
    RAISE NOTICE '  - resource_libraries, library_resources (NEW)';
    RAISE NOTICE '  - pricing_tiers, custom_purchases (NEW)';
    RAISE NOTICE '  - community_threads, community_posts, reactions (NEW)';
    RAISE NOTICE '  - user_community_stats (NEW)';
    RAISE NOTICE '  - user_progress (enhanced)';
    RAISE NOTICE '  - user_lesson_tracking (NEW)';
    RAISE NOTICE '  - user_study_sessions (NEW)';
    RAISE NOTICE 'Triggers and functions created.';
    RAISE NOTICE 'Admin analytics view created.';
END $$;
