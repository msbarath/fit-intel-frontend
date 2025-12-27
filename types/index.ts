export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number;
  weight: number;
  goal: 'lose_weight' | 'maintain' | 'gain_muscle' | 'improve_fitness';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  createdAt: Date;
  updatedAt: Date;
}

export interface Exercise {
  id: string;
  name: string;
  category: 'strength' | 'cardio' | 'flexibility' | 'balance';
  muscleGroup: string[];
  equipment: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  instructions: string[];
  caloriesPerMinute: number;
}

export interface WorkoutPlan {
  id: string;
  userId: string;
  name: string;
  description: string;
  exercises: WorkoutExercise[];
  duration: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  createdAt: Date;
}

export interface WorkoutExercise {
  exerciseId: string;
  sets: number;
  reps: number;
  duration?: number;
  rest: number;
  weight?: number;
}

export interface WorkoutLog {
  id: string;
  userId: string;
  workoutPlanId?: string;
  date: Date;
  exercises: LoggedExercise[];
  duration: number;
  caloriesBurned: number;
  notes?: string;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: number;
  reps: number;
  weight?: number;
  duration?: number;
  completed: boolean;
}

export interface NutritionPlan {
  id: string;
  userId: string;
  date: Date;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  meals: Meal[];
}

export interface Meal {
  id: string;
  name: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  time?: Date;
}

export interface WaterLog {
  id: string;
  userId: string;
  date: Date;
  amount: number;
  target: number;
}

export interface SleepLog {
  id: string;
  userId: string;
  date: Date;
  duration: number;
  quality: 'poor' | 'fair' | 'good' | 'excellent';
}

export interface Achievement {
  id: string;
  userId: string;
  type: 'workout' | 'nutrition' | 'streak' | 'milestone';
  title: string;
  description: string;
  icon: string;
  unlockedAt: Date;
}

export interface UserProgress {
  id: string;
  userId: string;
  date: Date;
  weight: number;
  bodyFat?: number;
  measurements?: {
    chest?: number;
    waist?: number;
    hips?: number;
    arms?: number;
    thighs?: number;
  };
}

export interface UserStats {
  currentStreak: number;
  longestStreak: number;
  totalWorkouts: number;
  totalCaloriesBurned: number;
  totalDuration: number;
  achievements: number;
}
