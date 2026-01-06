
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft, CheckCircle, Play, Clock, BookOpen, Music, Award,
  ChevronDown, ChevronRight, Lock
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCourseDetails, CourseDetails } from '@/hooks/useCourseDetails';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

import LessonViewer from '@/components/learning/LessonViewer';
import ResourceList from '@/components/learning/ResourceList';
import PurchaseModal from '@/components/payment/PurchaseModal';
import { usePayment } from '@/hooks/usePayment';

const LearningModulePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: course, isLoading, error } = useCourseDetails(id);
  const { checkAccess } = usePayment();

  // State for navigation
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  // Access Control
  const [hasAccess, setHasAccess] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);

  // Check access
  useEffect(() => {
    if (course) {
      if (course.access_level === 'free') {
        setHasAccess(true);
      } else {
        // Check if user bought it (mock logic in hook)
        checkAccess('course', course.id).then(setHasAccess);
      }
    }
  }, [course]);

  // Initialize selection when data loads
  useEffect(() => {
    if (course && course.modules.length > 0) {
      if (!activeModuleId) {
        const firstModule = course.modules[0];
        setActiveModuleId(firstModule.id);
        setExpandedModules(prev => ({ ...prev, [firstModule.id]: true }));

        if (firstModule.classes.length > 0) {
          setActiveClassId(firstModule.classes[0].id);
        }
      }
    }
  }, [course]);

  const toggleModule = (modId: string) => {
    setExpandedModules(prev => ({
      ...prev,
      [modId]: !prev[modId]
    }));
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold"></div>
        </div>
      </MainLayout>
    );
  }

  if (error || !course) {
    return (
      <MainLayout>
        <div className="container py-8 text-center">
          <h1 className="text-2xl font-bold text-red-500">Error Loading Course</h1>
          <p className="mt-2 text-muted-foreground">The requested course could not be found or failed to load.</p>
          <Button onClick={() => navigate('/learning-hub')} className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Learning Hub
          </Button>
        </div>
      </MainLayout>
    );
  }

  // Find active content
  const currentModule = course.modules.find(m => m.id === activeModuleId);
  const currentClass = currentModule?.classes.find(c => c.id === activeClassId);
  const currentLesson = currentClass?.lessons.find(l => l.id === activeLessonId);

  return (
    <MainLayout>
      <div className="container py-6 max-w-7xl mx-auto">
        <div className="flex flex-col gap-6">
          {/* Header */}
          <div className="flex flex-col gap-2">
            <Link to="/learning-hub" className="text-muted-foreground hover:text-foreground transition-colors flex items-center w-fit mb-2">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Return to Learning Hub
            </Link>

            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-serif font-bold text-foreground">{course.title}</h1>
                <p className="text-muted-foreground mt-1 max-w-2xl">{course.description}</p>
              </div>
              {course.access_level !== 'free' && (
                <Badge variant="outline" className="text-gold border-gold">
                  {course.access_level.toUpperCase()}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-4 mt-4 p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{course.duration_minutes || 0} mins</span>
              </div>
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{course.modules.length} Modules</span>
              </div>
              <div className="flex-1 max-w-xs ml-auto flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">Your Progress</span>
                <Progress value={0} className="h-2" />
                {/* TODO: Hook up real progress */}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar Navigation */}
            <Card className="lg:col-span-4 h-fit sticky top-24">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-lg">Course Content</CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-y-auto max-h-[70vh]">
                <div className="flex flex-col">
                  {course.modules.map((module) => (
                    <Collapsible
                      key={module.id}
                      open={expandedModules[module.id]}
                      onOpenChange={() => toggleModule(module.id)}
                      className="border-b last:border-0"
                    >
                      <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-muted/50 transition-colors text-left">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {expandedModules[module.id] ? (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium text-sm leading-tight">{module.title}</h4>
                            <p className="text-xs text-muted-foreground mt-1">{module.classes.length} classes</p>
                          </div>
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <ul className="bg-muted/20 pb-2">
                          {module.classes.map((cls) => (
                            <li key={cls.id}>
                              <button
                                onClick={() => {
                                  setActiveModuleId(module.id);
                                  setActiveClassId(cls.id);
                                  setActiveLessonId(null); // Reset lesson selection when changing class
                                }}
                                className={cn(
                                  "w-full flex items-center gap-3 p-3 pl-11 text-sm hover:bg-muted transition-colors text-left border-l-2 border-transparent",
                                  activeClassId === cls.id
                                    ? "bg-gold/10 border-gold text-gold-dark font-medium"
                                    : "text-muted-foreground"
                                )}
                              >
                                {activeClassId === cls.id ? (
                                  <Play className="h-3 w-3 fill-current" />
                                ) : (
                                  <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/30" />
                                )}
                                <span className="line-clamp-1">{cls.title}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Main Content Area */}
            <div className="lg:col-span-8 space-y-6">
              {currentClass ? (
                <>
                  {currentLesson ? (
                    <Card className="min-h-[500px]">
                      <CardHeader className="border-b pb-4">
                        <Button
                          variant="ghost"
                          className="w-fit mb-2 pl-0 hover:pl-2 transition-all"
                          onClick={() => setActiveLessonId(null)}
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Back to Class Overview
                        </Button>
                        <CardTitle>{currentLesson.title}</CardTitle>
                        <CardDescription>{currentClass.title}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <LessonViewer
                          lesson={currentLesson}
                          context={{
                            courseId: course.id,
                            moduleId: activeModuleId!,
                            classId: activeClassId!
                          }}
                          onComplete={() => setActiveLessonId(null)}
                        />
                        <div className="mt-8">
                          <ResourceList entityType="lesson" entityId={currentLesson.id} title="Lesson Resources" />
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="min-h-[500px]">
                      <CardHeader>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary" className="text-xs font-normal">
                            {currentModule?.title}
                          </Badge>
                        </div>
                        <CardTitle className="text-2xl">{currentClass.title}</CardTitle>
                        <CardDescription>{currentClass.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-6">
                          {currentClass.lessons.length > 0 ? (
                            <div className="grid gap-4">
                              {currentClass.lessons.map((lesson, idx) => (
                                <Card key={lesson.id} className="border bg-card/50 hover:bg-card hover:shadow-md transition-all">
                                  <CardContent className="p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                      <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center text-primary font-bold">
                                        {idx + 1}
                                      </div>
                                      <div>
                                        <h3 className="font-medium">{lesson.title}</h3>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                          <Badge variant="outline" className="text-[10px] uppercase h-5">{lesson.lesson_type}</Badge>
                                          <span>{lesson.duration_minutes} mins</span>
                                        </div>
                                      </div>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      onClick={() => setActiveLessonId(lesson.id)}
                                    >
                                      Start
                                    </Button>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-12 text-muted-foreground">
                              <Music className="h-12 w-12 mx-auto mb-4 opacity-20" />
                              <p>No lessons available for this class yet.</p>
                            </div>
                          )}

                          <div className="pt-6 border-t">
                            <ResourceList entityType="class" entityId={currentClass.id} title="Class Resources & Downloads" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              ) : (
                <Card className="min-h-[400px] flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-20" />
                    <p>Select a class from the menu to start learning</p>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default LearningModulePage;

