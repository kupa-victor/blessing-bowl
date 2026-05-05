-- SQL to create the necessary tables in Supabase
-- Copy and run this in your Supabase SQL Editor

-- 1. Meals Table (Menu)
CREATE TABLE IF NOT EXISTS meals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    nutritional_info JSONB,
    cost INTEGER NOT NULL,
    category TEXT NOT NULL,
    image TEXT,
    protein_level TEXT,
    calories INTEGER,
    ingredients JSONB DEFAULT '[]'::jsonb,
    is_popular BOOLEAN DEFAULT false
);

-- 2. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    customer_email TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    items JSONB NOT NULL,
    total INTEGER NOT NULL,
    status TEXT DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Meal Plans Table
CREATE TABLE IF NOT EXISTS plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    name TEXT NOT NULL,
    days JSONB NOT NULL,
    total_cost INTEGER NOT NULL,
    duration TEXT NOT NULL DEFAULT 'Weekly',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. User Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT auth.uid(),
    full_name TEXT,
    address TEXT,
    phone TEXT,
    theme TEXT DEFAULT 'glass',
    is_admin BOOLEAN DEFAULT false,
    favorites TEXT[] DEFAULT '{}',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 6. Meals Policies (Public Read, Admin Write)
CREATE POLICY "Allow public read access on meals" ON meals FOR SELECT USING (true);
CREATE POLICY "Allow admin write access on meals" ON meals FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);

-- 7. Orders Policies (User Read/Write Their Own, Admin Read All)
CREATE POLICY "Allow users to insert their own orders" ON orders FOR INSERT WITH CHECK (true); -- Guests can order too
CREATE POLICY "Allow users to see their own orders" ON orders FOR SELECT USING (
    (auth.jwt() ->> 'email' = customer_email) OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);
CREATE POLICY "Allow admin to update orders" ON orders FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);

-- 8. Plans Policies (User Read/Write Their Own, Admin Write All)
CREATE POLICY "Allow users to see their own plans" ON plans FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);
CREATE POLICY "Allow users to insert their own plans" ON plans FOR INSERT WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));
CREATE POLICY "Allow users to delete their own plans" ON plans FOR DELETE USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));
CREATE POLICY "Allow admin write access on plans" ON plans FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);

-- 9. Profiles Policies (User Read/Write Their Own, Admin Read All)
CREATE POLICY "Allow users to read their own profile" ON profiles FOR SELECT USING (
    auth.uid() = id OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);
CREATE POLICY "Allow users to update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Allow users to insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Allow admin to manage all profiles" ON profiles FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);

-- Note: To set an initial admin, manually change is_admin to true in the profiles table for your user ID.
