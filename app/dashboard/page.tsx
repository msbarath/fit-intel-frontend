'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { db } from '@/lib/db';
import { WaterLog } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { calculateBMI, calculateBMR, calculateTDEE, calculateTargetCalories, calculateMacros, getBMICategory } from '@/lib/calculations';
import { Activity, Flame, Droplet, Trophy, Plus, RotateCcw } from 'lucide-react';
import { isToday } from 'date-fns';

export default function DashboardPage() {
  const user = useAppStore((s) => s.user);
  const [stats, setStats] = useState({
    todayWorkouts: 0,
    todayCalories: 0,
    waterIntake: 0,
    waterTarget: 2500,
    currentStreak: 0,
    weeklyWorkouts: 0,
  });
  const [waterAmount, setWaterAmount] = useState(250);

  const loadStats = async () => {
    if (!user) return;

    const [todayLogs, waterLog, allLogs] = await Promise.all([
      db.workoutLogs.where('userId').equals(user.id).filter(log => isToday(log.date)).toArray(),
      db.waterLogs.where('userId').equals(user.id).filter(log => isToday(log.date)).first(),
      db.workoutLogs.where('userId').equals(user.id).reverse().sortBy('date')
    ]);

    let streak = 0;
    const today = new Date().setHours(0, 0, 0, 0);
    let checkDate = today;
    
    for (const log of allLogs) {
      const logDate = new Date(log.date).setHours(0, 0, 0, 0);
      if (logDate === checkDate) {
        streak++;
        checkDate -= 86400000;
      } else if (logDate < checkDate) {
        break;
      }
    }

    setStats({
      todayWorkouts: todayLogs.length,
      todayCalories: todayLogs.reduce((sum, log) => sum + log.caloriesBurned, 0),
      waterIntake: waterLog?.amount || 0,
      waterTarget: waterLog?.target || 2500,
      currentStreak: streak,
      weeklyWorkouts: allLogs.slice(0, 7).length,
    });
  };

  useEffect(() => {
    loadStats();
  }, [user]);

  const addWater = async () => {
    if (!user) return;

    const existingLog = await db.waterLogs
      .where('userId')
      .equals(user.id)
      .filter(log => isToday(log.date))
      .first();

    if (existingLog) {
      await db.waterLogs.update(existingLog.id, {
        amount: existingLog.amount + waterAmount,
      });
    } else {
      const newLog: WaterLog = {
        id: crypto.randomUUID(),
        userId: user.id,
        date: new Date(),
        amount: waterAmount,
        target: 2500,
      };
      await db.waterLogs.add(newLog);
    }
    loadStats();
  };

  const resetWater = async () => {
    if (!user || !confirm('Reset water intake for today?')) return;

    const existingLog = await db.waterLogs
      .where('userId')
      .equals(user.id)
      .filter(log => isToday(log.date))
      .first();

    if (existingLog) {
      await db.waterLogs.update(existingLog.id, { amount: 0 });
      loadStats();
    }
  };

  const metrics = useMemo(() => {
    if (!user) return null;
    const bmi = calculateBMI(user.weight, user.height);
    const bmr = calculateBMR(user);
    const tdee = calculateTDEE(bmr, user.activityLevel);
    const targetCalories = calculateTargetCalories(tdee, user.goal);
    const macros = calculateMacros(targetCalories, user.goal);
    return { bmi, bmr, tdee, targetCalories, macros };
  }, [user?.weight, user?.height, user?.age, user?.gender, user?.activityLevel, user?.goal]);

  if (!user || !metrics) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Welcome back, {user.name}! </h1>
        <p className="text-muted-foreground">Here's your fitness overview for today</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Today's Workouts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.todayWorkouts}</div>
            <p className="text-xs text-purple-100 mt-1">Keep it up!</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-red-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Flame className="h-4 w-4" />
              Calories Burned
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.todayCalories}</div>
            <p className="text-xs text-orange-100 mt-1">kcal today</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Droplet className="h-4 w-4" />
              Water Intake
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{Math.round(stats.waterIntake / 1000)}L</div>
            <Progress value={(stats.waterIntake / stats.waterTarget) * 100} className="mt-2 bg-blue-300" />
            <div className="flex gap-2 mt-3">
              <Input
                type="number"
                value={waterAmount}
                onChange={(e) => setWaterAmount(Number(e.target.value))}
                className="h-8 text-black"
                min="50"
                step="50"
              />
              <Button size="sm" variant="secondary" onClick={addWater}>
                <Plus className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="secondary" onClick={resetWater}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500 to-amber-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Current Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.currentStreak}</div>
            <p className="text-xs text-yellow-100 mt-1">days in a row</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Your Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">BMI</span>
              <span className="font-semibold">{metrics.bmi} - {getBMICategory(metrics.bmi)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">BMR</span>
              <span className="font-semibold">{Math.round(metrics.bmr)} kcal/day</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">TDEE</span>
              <span className="font-semibold">{metrics.tdee} kcal/day</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Target Calories</span>
              <span className="font-semibold">{metrics.targetCalories} kcal/day</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily Macros Target</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm">Protein</span>
                <span className="font-semibold">{metrics.macros.protein}g</span>
              </div>
              <Progress value={33} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm">Carbs</span>
                <span className="font-semibold">{metrics.macros.carbs}g</span>
              </div>
              <Progress value={33} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm">Fat</span>
                <span className="font-semibold">{metrics.macros.fat}g</span>
              </div>
              <Progress value={33} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Button className="flex-1 min-w-[200px]" onClick={() => window.location.href = '/dashboard/workouts'}>Log Workout</Button>
          <Button variant="outline" className="flex-1 min-w-[200px]" onClick={() => window.location.href = '/dashboard/nutrition'}>Add Meal</Button>
          <Button variant="outline" className="flex-1 min-w-[200px]" onClick={() => window.location.href = '/dashboard/progress'}>View Progress</Button>
        </CardContent>
      </Card>
    </div>
  );
}
