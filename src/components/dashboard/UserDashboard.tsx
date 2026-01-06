
import React from 'react';
import { useUserAnalytics } from '@/hooks/useUserAnalytics';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Clock, BookOpen, Trophy, Flame, Play, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const UserDashboard = () => {
    const { analyticsData, isLoading } = useUserAnalytics();
    const navigate = useNavigate();

    if (isLoading) {
        return <div className="p-8 text-center">Loading your progress...</div>;
    }

    if (!analyticsData) { // Not logged in or error
        return (
            <div className="p-8 text-center bg-muted/20 rounded-xl border border-dashed">
                <h2 className="text-xl font-bold mb-2">Track Your Journey</h2>
                <p className="text-muted-foreground mb-4">Log in to see your learning stats and history.</p>
                <Button onClick={() => navigate('/auth')}>Sign In</Button>
            </div>
        );
    }

    const { summary, recentActivity, chartData } = analyticsData;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Study Time</CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summary.totalTimeMinutes}m</div>
                        <p className="text-xs text-muted-foreground">Lifetime across all courses</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Lessons Completed</CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summary.completedLessons}</div>
                        <p className="text-xs text-muted-foreground">{summary.inProgressLessons} in progress</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
                        <Trophy className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summary.coursesStarted}</div>
                        <p className="text-xs text-muted-foreground">Enrolled & started</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                        <Flame className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">1 Day</div>
                        {/* Mocked streak for now until activity_logs populate */}
                        <p className="text-xs text-muted-foreground">Keep it up!</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
                {/* Activity Chart */}
                <Card className="lg:col-span-4">
                    <CardHeader>
                        <CardTitle>Weekly Activity</CardTitle>
                        <CardDescription>Minutes spent learning per day</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        {chartData.some(d => d.minutes > 0) ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                                    <XAxis
                                        dataKey="date"
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `${value}m`}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                                        itemStyle={{ color: 'hsl(var(--foreground))' }}
                                        cursor={{ fill: 'hsl(var(--muted)/0.2)' }}
                                    />
                                    <Bar
                                        dataKey="minutes"
                                        fill="hsl(var(--primary))"
                                        radius={[4, 4, 0, 0]}
                                        barSize={32}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50">
                                <Activity className="h-8 w-8 mb-2" />
                                <p>No activity recorded this week</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Recent Activity */}
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                        <CardDescription>Pick up where you left off</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {recentActivity.map((item) => (
                                <div key={item.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                                    <div className="overflow-hidden">
                                        <h4 className="font-medium text-sm truncate">{item.courses?.title || 'Unknown Course'}</h4>
                                        <p className="text-xs text-muted-foreground flex items-center mt-1">
                                            {new Date(item.last_accessed_at).toLocaleDateString()}
                                            {item.completion_percentage >= 100 && (
                                                <span className="ml-2 text-green-500 flex items-center text-[10px] font-bold">
                                                    COMPLETED
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 ml-2" onClick={() => navigate(`/learning-hub/course/${item.course_id}`)}>
                                        <Play className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                            {recentActivity.length === 0 && (
                                <div className="text-center py-8 text-muted-foreground">
                                    <p>No lessons started yet.</p>
                                    <Button variant="link" onClick={() => navigate('/learning-hub')} className="mt-2">
                                        Browse Courses
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default UserDashboard;
