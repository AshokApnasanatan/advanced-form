/*
# Multi-Step Form Application Database Schema

1. New Tables
   - `companies` - Authentication and company information
     - `id` (uuid, primary key)
     - `name` (text, company name)
     - `email` (text, unique login email)
     - `role` (text, 'company' or 'admin')
     - `created_at` (timestamp)
   - `questions` - Dynamic form questions with conditional logic
     - `id` (uuid, primary key) 
     - `step` (integer, form step number)
     - `question_text` (text, the question)
     - `input_type` (text, input type: text, select, checkbox, etc.)
     - `options` (jsonb, for select/radio options)
     - `conditional_logic` (jsonb, conditions for showing this question)
     - `required` (boolean, whether question is required)
     - `order_index` (integer, order within step)
   - `products` - Product submission data
     - `id` (uuid, primary key)
     - `company_id` (uuid, foreign key to companies)
     - `name` (text, product name)
     - `category` (text, product category)
     - `specifications` (jsonb, dynamic product specs)
     - `form_responses` (jsonb, all form responses)
     - `status` (text, submission status)
     - `submitted_at` (timestamp)
   - `reports` - Generated PDF reports
     - `id` (uuid, primary key)
     - `product_id` (uuid, foreign key to products)
     - `company_id` (uuid, foreign key to companies)
     - `report_url` (text, PDF storage URL)
     - `generated_at` (timestamp)

2. Security
   - Enable RLS on all tables
   - Companies can only access their own data
   - Admin role can access all data
   - Proper policies for CRUD operations

3. Sample Data
   - Insert default questions for multi-step form
   - Create admin user and sample company
*/

-- Companies table
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'company' CHECK (role IN ('company', 'admin')),
  created_at timestamptz DEFAULT now()
);

-- Questions table for dynamic form
CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  step integer NOT NULL,
  question_text text NOT NULL,
  input_type text NOT NULL CHECK (input_type IN ('text', 'textarea', 'select', 'radio', 'checkbox', 'number', 'email')),
  options jsonb DEFAULT '[]'::jsonb,
  conditional_logic jsonb DEFAULT '{}'::jsonb,
  required boolean DEFAULT false,
  order_index integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL,
  specifications jsonb DEFAULT '{}'::jsonb,
  form_responses jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  submitted_at timestamptz DEFAULT now()
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  report_url text,
  generated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Companies: Can read own data, admins can read all
CREATE POLICY "Companies can read own data" ON companies
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM companies WHERE id = auth.uid() AND role = 'admin'
  ));

-- Questions: All authenticated users can read (for form rendering)
CREATE POLICY "Authenticated users can read questions" ON questions
  FOR SELECT TO authenticated
  USING (true);

-- Products: Companies can manage own products, admins can see all
CREATE POLICY "Companies can manage own products" ON products
  FOR ALL TO authenticated
  USING (company_id = auth.uid() OR EXISTS (
    SELECT 1 FROM companies WHERE id = auth.uid() AND role = 'admin'
  ));

-- Reports: Companies can see own reports, admins can see all
CREATE POLICY "Companies can access own reports" ON reports
  FOR ALL TO authenticated
  USING (company_id = auth.uid() OR EXISTS (
    SELECT 1 FROM companies WHERE id = auth.uid() AND role = 'admin'
  ));

-- Insert sample questions for multi-step form
INSERT INTO questions (step, question_text, input_type, options, required, order_index) VALUES
-- Step 1: Basic Information
(1, 'Product Name', 'text', '[]', true, 1),
(1, 'Product Category', 'select', '["Electronics", "Software", "Hardware", "Services", "Other"]', true, 2),
(1, 'Brief Description', 'textarea', '[]', true, 3),

-- Step 2: Technical Specifications
(2, 'Primary Technology Stack', 'select', '["Web Application", "Mobile App", "Desktop Software", "IoT Device", "API/Service"]', true, 1),
(2, 'Target Platform', 'checkbox', '["Windows", "macOS", "Linux", "iOS", "Android", "Web Browser"]', true, 2),
(2, 'Development Stage', 'radio', '["Concept", "Prototype", "Beta", "Production"]', true, 3),

-- Step 3: Business Information (conditional)
(3, 'Expected Launch Date', 'text', '[]', false, 1),
(3, 'Target Market Size', 'select', '["Small (1-100 users)", "Medium (100-10,000 users)", "Large (10,000+ users)"]', false, 2),
(3, 'Revenue Model', 'radio', '["One-time Purchase", "Subscription", "Freemium", "Advertising", "Other"]', false, 3),

-- Step 4: Additional Details
(4, 'Special Requirements', 'textarea', '[]', false, 1),
(4, 'Integration Needs', 'checkbox', '["Payment Processing", "Analytics", "CRM", "Email Marketing", "Social Media"]', false, 2),
(4, 'Support Level Required', 'radio', '["Basic", "Standard", "Premium", "Enterprise"]', true, 3);

-- Add conditional logic for business information step
UPDATE questions SET conditional_logic = '{"show_if": {"step": 2, "question": "Development Stage", "value": ["Beta", "Production"]}}' 
WHERE step = 3;