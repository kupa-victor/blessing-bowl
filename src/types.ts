export type MealCategory = 'Pasta & Noodles' | 'Rice' | 'Soups' | 'Yam & Potato' | 'Beans' | 'Breakfast & Easy';

export interface Meal {
  id: string;
  name: string;
  category: MealCategory;
  cost: number; // in Naira (approximate)
  time: number; // in minutes
  nutrients: {
    carb: string;
    protein: string;
    vitamin: string;
  };
  image: string;
  ingredients: string[];
  rating?: number;
  isPopular?: boolean;
  proteinLevel?: string;
  calories?: number;
}

export interface SavedPlan {
  id: string;
  name: string;
  duration: 'Weekly' | 'Monthly';
  plan: DayPlan[];
  createdAt: number;
}

export interface UserSettings {
  fullName?: string;
  address: string;
  phone: string;
  theme: 'light' | 'dark' | 'glass';
  favorites: string[]; // meal IDs
  isAdmin?: boolean;
}

export interface CartItem {
  meal: Meal;
  quantity: number;
}

export interface DayPlan {
  breakfast: Meal;
  lunch: Meal;
  dinner: Meal;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  status: 'Pending' | 'Completed' | 'Declined' | 'Cancelled';
  createdAt: number;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
}

export interface UserPreferences {
  budget: number;
  maxCookingTime: number;
  duration: 'Weekly' | 'Monthly';
}
