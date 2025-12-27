'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { db } from '@/lib/db';
import { Exercise, WorkoutLog, LoggedExercise } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Flame } from 'lucide-react';
import { format } from 'date-fns';

export default function WorkoutsPage() {
  const user = useAppStore((s) => s.user);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [selectedExercises, setSelectedExercises] = useState<LoggedExercise[]>([]);
  const [isLogging, setIsLogging] = useState(false);

  const loadData = async () => {
    if (!user) return;
    const [allExercises, logs] = await Promise.all([
      db.exercises.toArray(),
      db.workoutLogs.where('userId').equals(user.id).reverse().sortBy('date')
    ]);
    setExercises(allExercises);
    setWorkoutLogs(logs);
  };

  const recommendedExercises = useMemo(() => {
    if (!user || exercises.length === 0) return [];

    let difficulty: 'beginner' | 'intermediate' | 'advanced' = 'beginner';
    
    if (user.activityLevel === 'active' || user.activityLevel === 'very_active') {
      difficulty = 'advanced';
    } else if (user.activityLevel === 'moderate') {
      difficulty = 'intermediate';
    }

    const filtered = exercises.filter(ex => {
      if (user.goal === 'gain_muscle' && ex.category === 'strength') return true;
      if (user.goal === 'lose_weight' && ex.category === 'cardio') return true;
      if (user.goal === 'improve_fitness') return true;
      if (user.goal === 'maintain') return true;
      return false;
    });

    return filtered.filter(ex => ex.difficulty === difficulty || ex.difficulty === 'beginner');
  }, [user?.goal, user?.activityLevel, exercises]);

  useEffect(() => {
    loadData();
  }, [user]);

  const addExercise = (exercise: Exercise) => {
    setSelectedExercises([
      ...selectedExercises,
      {
        exerciseId: exercise.id,
        sets: 3,
        reps: 10,
        weight: 0,
        duration: 0,
        completed: false,
      },
    ]);
  };

  const updateExercise = (index: number, field: keyof LoggedExercise, value: any) => {
    const updated = [...selectedExercises];
    updated[index] = { ...updated[index], [field]: value };
    setSelectedExercises(updated);
  };

  const removeExercise = (index: number) => {
    setSelectedExercises(selectedExercises.filter((_, i) => i !== index));
  };

  const saveWorkout = async () => {
    if (!user || selectedExercises.length === 0) return;

    const totalCalories = selectedExercises.reduce((sum, ex) => {
      const exercise = exercises.find(e => e.id === ex.exerciseId);
      if (!exercise) return sum;
      const duration = ex.duration || (ex.sets * ex.reps * 3) / 60;
      return sum + (exercise.caloriesPerMinute * duration);
    }, 0);

    const totalDuration = selectedExercises.reduce((sum, ex) => {
      return sum + (ex.duration || (ex.sets * ex.reps * 3) / 60);
    }, 0);

    const workout: WorkoutLog = {
      id: crypto.randomUUID(),
      userId: user.id,
      date: new Date(),
      exercises: selectedExercises.map(ex => ({ ...ex, completed: true })),
      duration: Math.round(totalDuration),
      caloriesBurned: Math.round(totalCalories),
    };

    await db.workoutLogs.add(workout);
    setSelectedExercises([]);
    setIsLogging(false);
    loadData();
  };

  const deleteWorkout = async (id: string) => {
    if (!confirm('Delete this workout?')) return;
    await db.workoutLogs.delete(id);
    loadData();
  };

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold mb-2">Workouts</h1>
          <p className="text-muted-foreground">Track your exercises and build strength</p>
        </div>
        <Button onClick={() => setIsLogging(!isLogging)} size="lg">
          <Plus className="h-5 w-5 mr-2" />
          {isLogging ? 'Cancel' : 'Log Workout'}
        </Button>
      </div>

      {isLogging && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>New Workout Session</CardTitle>
            <CardDescription>Select exercises and log your sets</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedExercises.map((loggedEx, index) => {
              const exercise = exercises.find(e => e.id === loggedEx.exerciseId);
              if (!exercise) return null;

              return (
                <div key={index} className="border rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold">{exercise.name}</h3>
                    <Button variant="ghost" size="sm" onClick={() => removeExercise(index)}>
                      Remove
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label>Sets</Label>
                      <Input
                        type="number"
                        value={loggedEx.sets}
                        onChange={(e) => updateExercise(index, 'sets', parseInt(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label>Reps</Label>
                      <Input
                        type="number"
                        value={loggedEx.reps}
                        onChange={(e) => updateExercise(index, 'reps', parseInt(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label>Weight (kg)</Label>
                      <Input
                        type="number"
                        value={loggedEx.weight || 0}
                        onChange={(e) => updateExercise(index, 'weight', parseFloat(e.target.value))}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            {selectedExercises.length > 0 && (
              <Button onClick={saveWorkout} className="w-full" size="lg">
                Save Workout
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-0">
        <CardHeader>
          <CardTitle>Recommended for You</CardTitle>
          <CardDescription className="text-green-100">
            Based on your goal: {user.goal.replace('_', ' ')}  Activity: {user.activityLevel}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm mb-2">{recommendedExercises.length} exercises match your profile</p>
          <div className="flex gap-2 flex-wrap">
            {user.goal === 'gain_muscle' && <span className="text-xs px-2 py-1 rounded bg-white/20">Strength Focus</span>}
            {user.goal === 'lose_weight' && <span className="text-xs px-2 py-1 rounded bg-white/20">Cardio Focus</span>}
            {user.goal === 'improve_fitness' && <span className="text-xs px-2 py-1 rounded bg-white/20">Balanced</span>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Workouts</CardTitle>
        </CardHeader>
        <CardContent>
          {workoutLogs.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No workouts logged yet</p>
          ) : (
            <div className="space-y-3">
              {workoutLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="flex justify-between items-center border-b pb-3">
                  <div>
                    <p className="font-semibold">{format(log.date, 'MMMM dd, yyyy')}</p>
                    <p className="text-sm text-muted-foreground">
                      {log.exercises.length} exercises  {log.duration} min  {log.caloriesBurned} kcal
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => deleteWorkout(log.id)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="text-2xl font-bold mb-4">Recommended Exercises for You</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendedExercises.slice(0, 6).map((exercise) => (
            <Card key={exercise.id} className="hover:shadow-lg transition border-green-500/50">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{exercise.name}</CardTitle>
                    <CardDescription className="capitalize">{exercise.category}</CardDescription>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-600 capitalize">
                    {exercise.difficulty}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">{exercise.description}</p>
                <div className="flex items-center gap-4 text-sm mb-3">
                  <div className="flex items-center gap-1">
                    <Flame className="h-4 w-4 text-orange-500" />
                    <span>{exercise.caloriesPerMinute} kcal/min</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {exercise.muscleGroup.map((muscle) => (
                    <span key={muscle} className="text-xs px-2 py-1 rounded bg-secondary">
                      {muscle}
                    </span>
                  ))}
                </div>
                {isLogging && (
                  <Button onClick={() => addExercise(exercise)} className="w-full" size="sm">
                    <Plus className="h-4 w-4 mr-1" />
                    Add to Workout
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-4">All Exercises</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exercises.map((exercise) => (
            <Card key={exercise.id} className="hover:shadow-lg transition">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{exercise.name}</CardTitle>
                    <CardDescription className="capitalize">{exercise.category}</CardDescription>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary capitalize">
                    {exercise.difficulty}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">{exercise.description}</p>
                <div className="flex items-center gap-4 text-sm mb-3">
                  <div className="flex items-center gap-1">
                    <Flame className="h-4 w-4 text-orange-500" />
                    <span>{exercise.caloriesPerMinute} kcal/min</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {exercise.muscleGroup.map((muscle) => (
                    <span key={muscle} className="text-xs px-2 py-1 rounded bg-secondary">
                      {muscle}
                    </span>
                  ))}
                </div>
                {isLogging && (
                  <Button onClick={() => addExercise(exercise)} className="w-full" size="sm">
                    <Plus className="h-4 w-4 mr-1" />
                    Add to Workout
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
