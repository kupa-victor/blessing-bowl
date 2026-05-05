import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Meal, Order, SavedPlan, UserSettings } from '../types';
import { MEALS } from '../data/meals';

export const dbService = {
  // --- Meals ---
  async getMeals(): Promise<Meal[]> {
    if (!isSupabaseConfigured) {
      console.warn('Supabase not configured, using mock meals.');
      return MEALS;
    }
    try {
      const { data, error } = await supabase.from('meals').select('*');
      if (error) throw error;
      
      // If no meals in DB, seed it (for the first time)
      if (!data || data.length === 0) {
        await this.seedMeals();
        return MEALS;
      }
      
      return data.map(m => ({
        id: m.id,
        name: m.name,
        category: m.category,
        cost: m.cost || 0,
        time: 20, // Default since time column is missing in DB
        nutrients: m.nutritional_info || { 
          carb: 'Medium', 
          protein: 'Medium', 
          vitamin: 'Medium' 
        },
        image: m.image,
        ingredients: m.ingredients || [],
        rating: m.rating || 4.5,
        isPopular: m.is_popular || false,
        proteinLevel: m.protein_level || 'Medium',
        calories: m.calories || 400
      })) as Meal[];
    } catch (err) {
      console.error('Error fetching meals from Supabase:', err);
      return MEALS;
    }
  },

  async seedMeals() {
    if (!isSupabaseConfigured) return;
    const formatted = MEALS.map(m => ({
      id: m.id,
      name: m.name,
      description: m.name,
      cost: m.cost,
      category: m.category,
      image: m.image,
      calories: m.calories || 400,
      nutritional_info: m.nutrients,
      protein_level: 'Medium',
      is_popular: false
    }));
    const { error } = await supabase.from('meals').upsert(formatted);
    if (error) console.error('Error seeding meals:', error);
  },

  // --- Orders ---
  async saveOrder(order: Order, userId?: string) {
    if (!isSupabaseConfigured) return order;
    
    const payload: any = {
      items: order.items,
      total: order.total,
      status: order.status,
      customer_email: order.customerEmail,
      customer_phone: order.customerPhone,
      customer_address: order.customerAddress
    };

    if (userId) payload.user_id = userId;

    try {
      const { data, error } = await supabase.from('orders').insert([payload]).select();
      
      if (error) {
        // Handle case where user_id column doesn't exist yet
        if (error.code === 'PGRST204' || error.message?.includes('user_id')) {
          console.warn('DB: user_id column missing in orders table, retrying without it.');
          delete payload.user_id;
          const retry = await supabase.from('orders').insert([payload]).select();
          if (retry.error) throw retry.error;
          return retry.data[0];
        }
        throw error;
      }
      return data[0];
    } catch (err) {
      console.error('Error saving order:', err);
      throw err;
    }
  },

  async getOrders(): Promise<Order[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    
    return data.map(o => ({
      id: o.id,
      items: o.items,
      total: o.total,
      status: o.status as 'Pending' | 'Completed',
      createdAt: new Date(o.created_at).getTime(),
      customerEmail: o.customer_email,
      customerPhone: o.customer_phone,
      customer_address: o.customer_address
    }));
  },

  async updateOrderStatus(id: string, status: 'Pending' | 'Completed' | 'Declined' | 'Cancelled') {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('orders').update({ status }).eq('id', id);
    if (error) throw error;
  },

  // --- Plans ---
  async savePlan(plan: SavedPlan, userId?: string): Promise<SavedPlan | null> {
    if (!isSupabaseConfigured) return null;
    
    const payload: any = {
      name: plan.name,
      days: plan.plan,
      total_cost: plan.plan.reduce((sum, day) => sum + (day.breakfast?.cost || 0) + (day.lunch?.cost || 0) + (day.dinner?.cost || 0), 0),
    };

    if (userId) payload.user_id = userId;

    // Attempt to include duration if column exists
    try {
      if (plan.duration) payload.duration = plan.duration;
      const { data, error } = await supabase.from('plans').insert([payload]).select();
      
      if (error) {
        // If error is about missing duration or user_id column, try again without them
        const isColumnError = (error.code === 'PGRST204' || error.message?.includes('duration') || error.message?.includes('user_id'));
        
        if (isColumnError) {
          console.warn('DB: Column missing in plans table (duration or user_id), retrying with minimal payload.');
          // Remove columns that might be causing the issue
          if (error.message?.includes('duration') || error.code === 'PGRST204') delete payload.duration;
          if (error.message?.includes('user_id') || error.code === 'PGRST204') delete payload.user_id;
          
          const retry = await supabase.from('plans').insert([payload]).select();
          if (retry.error) {
            // Secondary retry if both were missing
            if (retry.error.code === 'PGRST204' || retry.error.message?.includes('user_id')) {
              delete payload.user_id;
              const finalRetry = await supabase.from('plans').insert([payload]).select();
              if (finalRetry.error) throw finalRetry.error;
              return this._formatPlan(finalRetry.data[0]);
            }
            throw retry.error;
          }
          return this._formatPlan(retry.data[0]);
        }
        throw error;
      }
      
      return this._formatPlan(data[0]);
    } catch (err) {
      console.error('Error in savePlan:', err);
      throw err;
    }
  },

  async getPlans(): Promise<SavedPlan[]> {
    if (!isSupabaseConfigured) return [];
    try {
      // First try select all
      const { data, error } = await supabase.from('plans').select('*').limit(20);
      
      if (error) {
        if (error.code === 'PGRST204') {
          // If a column is missing, select only known safe columns
          console.warn('DB: Schema mismatch in plans table, fetching specific columns.');
          const safeColumns = 'id, name, days, total_cost, created_at';
          const retry = await supabase.from('plans').select(safeColumns).limit(20);
          if (retry.error) throw retry.error;
          return retry.data.map(p => this._formatPlan(p));
        }
        throw error;
      }
      
      return data.map(p => this._formatPlan(p));
    } catch (err) {
      console.error('Error fetching plans:', err);
      return [];
    }
  },

  _formatPlan(p: any): SavedPlan {
    return {
      id: p.id,
      name: p.name,
      duration: (p.duration || 'Weekly') as 'Weekly' | 'Monthly',
      plan: p.days,
      createdAt: new Date(p.created_at).getTime()
    };
  },

  async deletePlan(id: string) {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('plans').delete().eq('id', id);
    if (error) throw error;
  },

  async updatePlan(id: string, plan: any, duration?: string) {
    if (!isSupabaseConfigured) return;
    const payload: any = { 
      days: plan,
      total_cost: plan.reduce((sum: number, day: any) => sum + (day.breakfast?.cost || 0) + (day.lunch?.cost || 0) + (day.dinner?.cost || 0), 0)
    };
    
    // Attempt to update duration if provided and column exists
    if (duration) {
      try {
        await supabase.from('plans').update({ duration }).eq('id', id);
      } catch (e) {
        console.warn('DB: Could not update duration column in plans.');
      }
    }

    const { error } = await supabase.from('plans').update(payload).eq('id', id);
    if (error) throw error;
  },

  // --- Profiles (Settings) ---
  async getProfile(userId: string): Promise<UserSettings | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is no rows returned
    
    if (!data) return null;
    return {
      fullName: data.full_name,
      address: data.address,
      phone: data.phone,
      theme: data.theme as 'light' | 'dark' | 'glass',
      favorites: data.favorites || [],
      isAdmin: data.is_admin
    };
  },

  async updateProfile(userId: string, settings: UserSettings) {
    if (!isSupabaseConfigured) return;
    
    // Create base payload
    const payload: any = {
      id: userId,
      full_name: settings.fullName,
      address: settings.address,
      phone: settings.phone,
      theme: settings.theme,
      favorites: settings.favorites,
      updated_at: new Date().toISOString()
    };

    // is_admin should be handled carefully
    if (settings.isAdmin !== undefined) {
      payload.is_admin = settings.isAdmin;
    }

    const tryUpdate = async (data: any) => {
      const { error } = await supabase.from('profiles').upsert(data);
      if (error) {
        // If specific columns are missing, we strip them and try again
        if (error.code === 'PGRST204' || error.message?.includes('column')) {
          const newPayload = { ...data };
          const msg = error.message.toLowerCase();
          
          if (msg.includes('full_name')) delete newPayload.full_name;
          if (msg.includes('address')) delete newPayload.address;
          if (msg.includes('phone')) delete newPayload.phone;
          if (msg.includes('theme')) delete newPayload.theme;
          if (msg.includes('favorites')) delete newPayload.favorites;
          if (msg.includes('is_admin')) delete newPayload.is_admin;
          if (msg.includes('updated_at')) delete newPayload.updated_at;

          // Prevent infinite recursion if we can't strip anything else
          if (Object.keys(newPayload).length === Object.keys(data).length) {
             // If we didn't find the specific column in the message but got 204
             // Just try a very minimal payload as a last resort
             return await supabase.from('profiles').upsert({ id: userId });
          }

          console.warn(`DB: Retrying profile update without missing column.`, newPayload);
          return await tryUpdate(newPayload);
        }
        throw error;
      }
      return { error: null };
    };

    try {
      console.log('DB: Updating profile for', userId, payload);
      const result = await tryUpdate(payload);
      if (result?.error) throw result.error;
    } catch (err) {
      console.error('Error in updateProfile:', err);
      throw err;
    }
  },

  async getProfiles(): Promise<any[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async deleteProfile(userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) throw error;
  },

  async upsertMeal(meal: Meal): Promise<Meal> {
    if (!isSupabaseConfigured) return meal;
    
    // Always provide an ID. If new meal, generate one.
    // The meals table id column is TEXT, so any unique string works.
    const idToUse = meal.id && meal.id.length > 0 ? meal.id : crypto.randomUUID();
    
    // Aligning strictly with supabase_schema.sql
    const payload: any = {
      id: idToUse,
      name: meal.name,
      cost: meal.cost,
      description: meal.name, 
      category: meal.category,
      image: meal.image,
      calories: meal.calories || 400,
      nutritional_info: meal.nutrients,
      protein_level: meal.proteinLevel || 'Medium',
      is_popular: meal.isPopular || false
    };

    const { data, error } = await supabase.from('meals').upsert(payload).select();
    if (error) throw error;
    
    const saved = data[0];
    return {
      id: saved.id,
      name: saved.name,
      category: saved.category,
      cost: saved.cost || 0,
      time: 20, // Default since time column is missing in DB schema
      nutrients: saved.nutritional_info || {
        carb: 'Medium',
        protein: 'Medium',
        vitamin: 'Medium'
      },
      image: saved.image,
      ingredients: [],
      rating: 4.5,
      isPopular: saved.is_popular,
      proteinLevel: saved.protein_level,
      calories: saved.calories
    } as Meal;
  },

  async deleteMeal(mealId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    console.log('DB: Deleting meal', mealId);
    
    const { data, error } = await supabase
      .from('meals')
      .delete()
      .eq('id', String(mealId))
      .select();

    if (error) {
      console.error('DB: Delete failed', error);
      throw error;
    }

    if (!data || data.length === 0) {
      console.warn('DB: No rows deleted. Check ID and Permissions.');
      throw new Error('Deletion failed. This usually happens if you are not correctly set as an Admin in the database.');
    }
  },

  async testConnection() {
    if (!isSupabaseConfigured) return { status: 'disconnected', message: 'Config missing' };
    try {
      const { data, error } = await supabase.from('meals').select('id').limit(1);
      if (error) throw error;
      return { status: 'connected', message: 'Connection successful', data };
    } catch (err: any) {
      console.error('DB Test Failed:', err);
      return { status: 'error', message: err.message || 'Unknown error' };
    }
  },

  async resetPassword(email: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) throw error;
  }
};
