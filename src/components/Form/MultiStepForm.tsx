import React, { useState, useEffect } from 'react'
import { useQuestions } from '../../hooks/useQuestions'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'
import ProgressBar from './ProgressBar'
import FormField from './FormField'
import StepNavigation from './StepNavigation'
import { CheckCircle, AlertCircle } from 'lucide-react'

const STEP_TITLES = ['Basic Info', 'Technical', 'Business', 'Details']

export default function MultiStepForm() {
  const { questions, loading: questionsLoading, getQuestionsForStep, getTotalSteps, shouldShowQuestion } = useQuestions()
  const { company } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [productId, setProductId] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const totalSteps = getTotalSteps()

  // Auto-save form data
  useEffect(() => {
    const timer = setTimeout(() => {
      if (Object.keys(formData).length > 0) {
        saveFormData(true)
      }
    }, 2000) // Auto-save after 2 seconds of inactivity

    return () => clearTimeout(timer)
  }, [formData])

  const saveFormData = async (isDraft = true) => {
    if (!company) return

    setSaving(true)
    try {
      // Extract product details from form data
      const productName = getFieldValue('Product Name') || 'Untitled Product'
      const productCategory = getFieldValue('Product Category') || 'Other'
      
      const productData = {
        company_id: company.id,
        name: productName,
        category: productCategory,
        form_responses: formData,
        status: isDraft ? 'draft' : 'submitted'
      }

      if (productId) {
        // Update existing product
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', productId)
      } else {
        // Create new product
        const { data, error } = await supabase
          .from('products')
          .insert(productData)
          .select()
          .single()
        
        if (data && !error) {
          setProductId(data.id)
        }
      }
    } catch (error) {
      console.error('Error saving form data:', error)
    } finally {
      setSaving(false)
    }
  }

  const getFieldValue = (questionText: string) => {
    const question = questions.find(q => q.question_text === questionText)
    return question ? formData[question.id] : null
  }

  const updateFormData = (questionId: string, value: any) => {
    setFormData(prev => ({ ...prev, [questionId]: value }))
    
    // Clear error when user starts typing
    if (errors[questionId]) {
      setErrors(prev => ({ ...prev, [questionId]: '' }))
    }
  }

  const validateStep = (step: number) => {
    const stepQuestions = getQuestionsForStep(step)
    const stepErrors: Record<string, string> = {}

    stepQuestions.forEach(question => {
      if (!shouldShowQuestion(question, formData)) return

      if (question.required) {
        const value = formData[question.id]
        
        if (!value || (Array.isArray(value) && value.length === 0) || value === '') {
          stepErrors[question.id] = 'This field is required'
        }
      }
    })

    setErrors(stepErrors)
    return Object.keys(stepErrors).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, totalSteps))
    }
  }

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }

  const canProceedToNext = () => {
    const stepQuestions = getQuestionsForStep(currentStep).filter(q => 
      shouldShowQuestion(q, formData)
    )
    
    return stepQuestions.every(question => {
      if (!question.required) return true
      const value = formData[question.id]
      return value && (Array.isArray(value) ? value.length > 0 : value !== '')
    })
  }

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      await saveFormData(false) // Save as submitted
      
      // Generate PDF report
      if (productId) {
        try {
          const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-pdf`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ productId })
          })

          if (response.ok) {
            setSubmitSuccess(true)
          } else {
            throw new Error('Failed to generate PDF report')
          }
        } catch (pdfError) {
          console.error('PDF generation error:', pdfError)
          setSubmitError('Form submitted successfully, but PDF generation failed. You can generate it later from the dashboard.')
          setSubmitSuccess(true)
        }
      }
    } catch (error) {
      console.error('Error submitting form:', error)
      setSubmitError('Error submitting form. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (questionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-lg text-gray-600">Loading form...</div>
      </div>
    )
  }

  if (submitSuccess) {
    return (
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-8">
        <div className="text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Submission Successful!</h1>
          <p className="text-gray-600 mb-6">
            Your product submission has been received and is now under review.
          </p>
          {submitError && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
              <div className="flex">
                <AlertCircle className="w-5 h-5 text-yellow-400 mr-2 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-yellow-700">{submitError}</p>
              </div>
            </div>
          )}
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Submit Another Product
          </button>
        </div>
      </div>
    )
  }

  const currentStepQuestions = getQuestionsForStep(currentStep).filter(q => 
    shouldShowQuestion(q, formData)
  )

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Product Submission Form</h1>
        <p className="text-gray-600">Complete all steps to submit your product for review.</p>
      </div>

      <ProgressBar 
        currentStep={currentStep} 
        totalSteps={totalSteps}
        stepTitles={STEP_TITLES}
      />

      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Step {currentStep}: {STEP_TITLES[currentStep - 1]}
        </h2>

        <div className="space-y-6">
          {currentStepQuestions.map(question => (
            <FormField
              key={question.id}
              question={question}
              value={formData[question.id]}
              onChange={(value) => updateFormData(question.id, value)}
              error={errors[question.id]}
            />
          ))}
        </div>
      </div>

      <StepNavigation
        currentStep={currentStep}
        totalSteps={totalSteps}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onSubmit={handleSubmit}
        saving={saving}
        submitting={submitting}
        canProceed={canProceedToNext()}
      />
    </div>
  )
}