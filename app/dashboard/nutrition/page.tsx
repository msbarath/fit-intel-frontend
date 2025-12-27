'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { db } from '@/lib/db';
import { Meal, NutritionPlan } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { calculateTargetCalories, calculateTDEE, calculateBMR, calculateMacros } from '@/lib/calculations';
import { Plus, Trash2 } from 'lucide-react';
import { isToday } from 'date-fns';

export default function NutritionPage() {
  const user = useAppStore((s) => s.user);
  const [todayPlan, setTodayPlan] = useState<NutritionPlan | null>(null);
  const [isAddingMeal, setIsAddingMeal] = useState(false);
  const [newMeal, setNewMeal] = useState({
    name: '',
    type: 'breakfast' as const,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });

  useEffect(() => {
    if (!user) return;

    const loadTodayPlan = async () => {
      const plan = await db.nutritionPlans
        .where('userId')
        .equals(user.id)
        .filter(p => isToday(p.date))
        .first();

      if (plan) {
        setTodayPlan(plan);
      } else {
        const bmr = calculateBMR(user);
        const tdee = calculateTDEE(bmr, user.activityLevel);
        const targetCalories = calculateTargetCalories(tdee, user.goal);
        const macros = calculateMacros(targetCalories, user.goal);

        const newPlan: NutritionPlan = {
          id: crypto.randomUUID(),
          userId: user.id,
          date: new Date(),
          targetCalories,
          targetProtein: macros.protein,
          targetCarbs: macros.carbs,
          targetFat: macros.fat,
          meals: [],
        };

        await db.nutritionPlans.add(newPlan);
        setTodayPlan(newPlan);
      }
    };

    loadTodayPlan();
  }, [user]);

  const addMeal = async () => {
    if (!user || !todayPlan) return;

    const meal: Meal = {
      id: crypto.randomUUID(),
      ...newMeal,
      time: new Date(),
    };

    const updatedPlan = {
      ...todayPlan,
      meals: [...todayPlan.meals, meal],
    };

    await db.nutritionPlans.update(todayPlan.id, updatedPlan);
    setTodayPlan(updatedPlan);
    setIsAddingMeal(false);
    setNewMeal({
      name: '',
      type: 'breakfast',
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    });
  };

  const deleteMeal = async (mealId: string) => {
    if (!todayPlan || !confirm('Delete this meal?')) return;

    const updatedPlan = {
      ...todayPlan,
      meals: todayPlan.meals.filter(m => m.id !== mealId),
    };

    await db.nutritionPlans.update(todayPlan.id, updatedPlan);
    setTodayPlan(updatedPlan);
  };

  const consumed = useMemo(() => {
    if (!todayPlan) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    return todayPlan.meals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.calories,
        protein: acc.protein + meal.protein,
        carbs: acc.carbs + meal.carbs,
        fat: acc.fat + meal.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayPlan]);

  if (!user || !todayPlan) return null;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold mb-2">Nutrition</h1>
          <p className="text-muted-foreground">Track your meals and macros</p>
        </div>
        <Button onClick={() => setIsAddingMeal(!isAddingMeal)} size="lg">
          <Plus className="h-5 w-5 mr-2" />
          {isAddingMeal ? 'Cancel' : 'Add Meal'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Calories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {consumed.calories} / {todayPlan.targetCalories}
            </div>
            <Progress value={(consumed.calories / todayPlan.targetCalories) * 100} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Protein</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {consumed.protein}g / {todayPlan.targetProtein}g
            </div>
            <Progress value={(consumed.protein / todayPlan.targetProtein) * 100} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Carbs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {consumed.carbs}g / {todayPlan.targetCarbs}g
            </div>
            <Progress value={(consumed.carbs / todayPlan.targetCarbs) * 100} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Fat</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {consumed.fat}g / {todayPlan.targetFat}g
            </div>
            <Progress value={(consumed.fat / todayPlan.targetFat) * 100} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {isAddingMeal && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Add New Meal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Meal Name</Label>
              <Input
                value={newMeal.name}
                onChange={(e) => setNewMeal({ ...newMeal, name: e.target.value })}
                placeholder="e.g., Chicken Salad"
              />
            </div>
            <div>
              <Label>Meal Type</Label>
              <select
                value={newMeal.type}
                onChange={(e) => setNewMeal({ ...newMeal, type: e.target.value as any })}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Calories</Label>
                <Input
                  type="number"
                  value={newMeal.calories}
                  onChange={(e) => setNewMeal({ ...newMeal, calories: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Protein (g)</Label>
                <Input
                  type="number"
                  value={newMeal.protein}
                  onChange={(e) => setNewMeal({ ...newMeal, protein: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Carbs (g)</Label>
                <Input
                  type="number"
                  value={newMeal.carbs}
                  onChange={(e) => setNewMeal({ ...newMeal, carbs: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Fat (g)</Label>
                <Input
                  type="number"
                  value={newMeal.fat}
                  onChange={(e) => setNewMeal({ ...newMeal, fat: parseInt(e.target.value) })}
                />
              </div>
            </div>
            <Button onClick={addMeal} className="w-full">Add Meal</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Today's Meals</CardTitle>
        </CardHeader>
        <CardContent>
          {todayPlan.meals.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No meals logged yet</p>
          ) : (
            <div className="space-y-4">
              {todayPlan.meals.map((meal) => (
                <div key={meal.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-semibold">{meal.name}</h3>
                      <p className="text-sm text-muted-foreground capitalize">{meal.type}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold">{meal.calories} kcal</span>
                      <Button variant="ghost" size="sm" onClick={() => deleteMeal(meal.id)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex gap-4 text-sm">
                    <span>P: {meal.protein}g</span>
                    <span>C: {meal.carbs}g</span>
                    <span>F: {meal.fat}g</span>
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
