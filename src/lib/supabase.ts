import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types
export interface Company {
  id: string
  name: string
  email: string
  role: 'company' | 'admin'
  created_at: string
}

export interface Question {
  id: string
  step: number
  question_text: string
  input_type: 'text' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'number' | 'email'
  options: string[]
  conditional_logic: Record<string, any>
  required: boolean
  order_index: number
}

export interface Product {
  id: string
  company_id: string
  name: string
  category: string
  specifications: Record<string, any>
  form_responses: Record<string, any>
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
  submitted_at: string
}

export interface Report {
  id: string
  product_id: string
  company_id: string
  report_url?: string
  generated_at: string
}