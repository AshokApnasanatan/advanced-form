import { useState, useEffect } from 'react'
import { supabase, type Question } from '../lib/supabase'

export function useQuestions() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchQuestions()
  }, [])

  const fetchQuestions = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .order('step, order_index')

      if (error) {
        setError(error.message)
      } else {
        setQuestions(data || [])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const getQuestionsForStep = (step: number) => {
    return questions.filter(q => q.step === step)
  }

  const getTotalSteps = () => {
    return Math.max(...questions.map(q => q.step), 0)
  }

  const shouldShowQuestion = (question: Question, formData: Record<string, any>) => {
    const { conditional_logic } = question

    if (!conditional_logic || Object.keys(conditional_logic).length === 0) {
      return true
    }

    const { show_if } = conditional_logic
    if (!show_if) return true

    const { step: conditionStep, question: conditionQuestion, value: conditionValues } = show_if
    
    // Find the condition question
    const condQuestion = questions.find(q => 
      q.step === conditionStep && q.question_text === conditionQuestion
    )
    
    if (!condQuestion) return true

    const userAnswer = formData[condQuestion.id]
    
    if (Array.isArray(conditionValues)) {
      return conditionValues.includes(userAnswer)
    }
    
    return userAnswer === conditionValues
  }

  return {
    questions,
    loading,
    error,
    getQuestionsForStep,
    getTotalSteps,
    shouldShowQuestion
  }
}