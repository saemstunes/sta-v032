
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Play, Pause, FileText, CheckCircle, Music, Video as VideoIcon } from 'lucide-react';
import { DatabaseCustom } from "@/types/database.custom";
import { useLessonProgress } from '@/hooks/useLessonProgress';

type DbLesson = DatabaseCustom["public"]["Tables"]["class_lessons"]["Row"];

interface LessonViewerProps {
    lesson: DbLesson;
    context: {
        courseId: string;
        moduleId: string;
        classId: string;
    };
    onComplete?: () => void;
}

const LessonViewer: React.FC<LessonViewerProps> = ({ lesson, context, onComplete }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const audioRef = useRef<HTMLAudioElement>(null);

    const { startLesson, completeLesson, isCompleted, isLoading } = useLessonProgress({
        lessonId: lesson.id,
        ...context
    });

    // Start lesson when component mounts or media plays
    useEffect(() => {
        // Optional: Start tracking as soon as they view it, or wait for interaction
        // Let's wait for interaction for media, but for text/reading maybe immediate?
        if (lesson.lesson_type === 'text' || lesson.lesson_type === 'reading') {
            startLesson.mutate();
        }
    }, [lesson.id]);

    const togglePlay = () => {
        if (lesson.lesson_type === 'video' && videoRef.current) {
            if (isPlaying) videoRef.current.pause();
            else {
                videoRef.current.play();
                startLesson.mutate();
            }
        } else if (lesson.lesson_type === 'audio' && audioRef.current) {
            if (isPlaying) audioRef.current.pause();
            else {
                audioRef.current.play();
                startLesson.mutate();
            }
        }
        setIsPlaying(!isPlaying);
    };

    const handleMediaEnded = () => {
        setIsPlaying(false);
        completeLesson.mutate();
        if (onComplete) onComplete();
    };

    const handleManualComplete = () => {
        completeLesson.mutate();
        if (onComplete) onComplete();
    };

    const renderContent = () => {
        switch (lesson.lesson_type) {
            case 'video':
                return (
                    <div className="relative aspect-video bg-black rounded-lg overflow-hidden group">
                        {lesson.content_url ? (
                            <video
                                ref={videoRef}
                                src={lesson.content_url}
                                className="w-full h-full object-cover"
                                controls
                                onPlay={() => {
                                    setIsPlaying(true);
                                    startLesson.mutate();
                                }}
                                onPause={() => setIsPlaying(false)}
                                onEnded={handleMediaEnded}
                            />
                        ) : (
                            <div className="flex items-center justify-center w-full h-full text-white/50">
                                <VideoIcon className="h-12 w-12 opacity-50" />
                                <p className="ml-4">Video content placeholder</p>
                            </div>
                        )}
                    </div>
                );
            case 'audio':
                return (
                    <div className="p-8 bg-muted/30 rounded-lg flex flex-col items-center justify-center border-2 border-dashed">
                        <div className="w-32 h-32 bg-primary/10 rounded-full flex items-center justify-center mb-6 animate-pulse">
                            <Music className="h-12 w-12 text-primary" />
                        </div>
                        {lesson.content_url && (
                            <audio
                                ref={audioRef}
                                src={lesson.content_url}
                                controls
                                className="w-full max-w-md"
                                onPlay={() => {
                                    setIsPlaying(true);
                                    startLesson.mutate();
                                }}
                                onPause={() => setIsPlaying(false)}
                                onEnded={handleMediaEnded}
                            />
                        )}
                    </div>
                );
            case 'text':
            case 'reading':
                return (
                    <div className="prose prose-stone dark:prose-invert max-w-none p-6 bg-card rounded-lg border">
                        <h3 className="text-xl font-bold mb-4">{lesson.title}</h3>
                        {lesson.content_url ? (
                            <iframe src={lesson.content_url} className="w-full h-[600px]" title={lesson.title} />
                        ) : (
                            <p className="whitespace-pre-wrap">{lesson.description || "No text content available."}</p>
                        )}
                        <div className="mt-8 pt-4 border-t flex justify-center">
                            <Button onClick={handleManualComplete} variant={isCompleted ? "outline" : "default"}>
                                {isCompleted ? "Completed" : "Mark as Read"}
                            </Button>
                        </div>
                    </div>
                );
            default:
                return (
                    <div className="p-12 text-center bg-muted/20 rounded-lg border border-dashed">
                        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground">This lesson type ({lesson.lesson_type}) is not yet supported in the viewer.</p>
                        <Button onClick={handleManualComplete} variant="outline" className="mt-4">
                            Mark as Completed Manually
                        </Button>
                    </div>
                );
        }
    };

    return (
        <div className="space-y-6">
            {renderContent()}

            {lesson.lesson_type !== 'text' && lesson.lesson_type !== 'reading' && (
                <div className="flex justify-end p-4 bg-muted/10 rounded-lg">
                    <Button
                        onClick={handleManualComplete}
                        disabled={isCompleted || completeLesson.isPending}
                        className={`flex items-center gap-2 ${isCompleted ? 'bg-green-600/80 hover:bg-green-600' : 'bg-primary'}`}
                    >
                        <CheckCircle className="h-4 w-4" />
                        {isCompleted ? "Completed" : "Mark as Complete"}
                    </Button>
                </div>
            )}
        </div>
    );
};

export default LessonViewer;
