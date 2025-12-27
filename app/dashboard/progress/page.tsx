'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { db } from '@/lib/db';
import { UserProgress } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

export default function ProgressPage() {
  const user = useAppStore((s) => s.user);
  const [progressData, setProgressData] = useState<UserProgress[]>([]);
  const [workoutStats, setWorkoutStats] = useState({ total: 0, totalCalories: 0, totalDuration: 0 });
  const [isAddingProgress, setIsAddingProgress] = useState(false);
  const [newProgress, setNewProgress] = useState({
    weight: user?.weight || 70,
    bodyFat: 0,
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    const [progress, workouts] = await Promise.all([
      db.userProgress.where('userId').equals(user.id).reverse().sortBy('date'),
      db.workoutLogs.where('userId').equals(user.id).toArray()
    ]);

    setProgressData(progress);
    setWorkoutStats({
      total: workouts.length,
      totalCalories: workouts.reduce((sum, w) => sum + w.caloriesBurned, 0),
      totalDuration: workouts.reduce((sum, w) => sum + w.duration, 0),
    });
  };

  const addProgress = async () => {
    if (!user) return;

    const progress: UserProgress = {
      id: crypto.randomUUID(),
      userId: user.id,
      date: new Date(),
      weight: newProgress.weight,
      bodyFat: newProgress.bodyFat || undefined,
    };

    await db.userProgress.add(progress);
    setIsAddingProgress(false);
    loadData();
  };

  if (!user) return null;

  const chartData = useMemo(() => 
    progressData
      .slice(0, 30)
      .reverse()
      .map((p) => ({
        date: format(p.date, 'MMM dd'),
        weight: p.weight,
      })),
    [progressData]
  );

  const weightChange = useMemo(() => 
    progressData.length >= 2
      ? progressData[0].weight - progressData[progressData.length - 1].weight
      : 0,
    [progressData]
  );

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold mb-2">Progress</h1>
          <p className="text-muted-foreground">Track your fitness journey</p>
        </div>
        <Button onClick={() => setIsAddingProgress(!isAddingProgress)} size="lg">
          <Plus className="h-5 w-5 mr-2" />
          {isAddingProgress ? 'Cancel' : 'Log Progress'}
        </Button>
      </div>

      {isAddingProgress && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Log Your Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Weight (kg)</Label>
                <Input
                  type="number"
                  value={newProgress.weight}
                  onChange={(e) => setNewProgress({ ...newProgress, weight: parseFloat(e.target.value) })}
                />
              </div>
              <div>
                <Label>Body Fat (%)</Label>
                <Input
                  type="number"
                  value={newProgress.bodyFat}
                  onChange={(e) => setNewProgress({ ...newProgress, bodyFat: parseFloat(e.target.value) })}
                />
              </div>
            </div>
            <Button onClick={addProgress} className="w-full">Save Progress</Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{workoutStats.total}</div>
            <p className="text-xs text-muted-foreground mt-1">sessions completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Calories Burned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{workoutStats.totalCalories.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">total kcal</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Weight Change</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-3xl font-bold">
                {weightChange > 0 ? '+' : ''}{weightChange.toFixed(1)} kg
              </div>
              {weightChange < 0 ? (
                <TrendingDown className="h-6 w-6 text-green-500" />
              ) : (
                <TrendingUp className="h-6 w-6 text-orange-500" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Progress History</CardTitle>
        </CardHeader>
        <CardContent>
          {progressData.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No progress entries yet</p>
          ) : (
            <div className="space-y-3">
              {progressData.slice(0, 10).map((progress) => (
                <div key={progress.id} className="flex justify-between items-center border-b pb-3">
                  <div>
                    <p className="font-semibold">{format(progress.date, 'MMMM dd, yyyy')}</p>
                    {progress.bodyFat && (
                      <p className="text-sm text-muted-foreground">Body Fat: {progress.bodyFat}%</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">{progress.weight} kg</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
