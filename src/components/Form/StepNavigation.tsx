import React from 'react'
import { ChevronLeft, ChevronRight, Save, Send } from 'lucide-react'

interface StepNavigationProps {
  currentStep: number
  totalSteps: number
  onPrevious: () => void
  onNext: () => void
  onSubmit: () => void
  saving: boolean
  submitting: boolean
  canProceed: boolean
}

export default function StepNavigation({
  currentStep,
  totalSteps,
  onPrevious,
  onNext,
  onSubmit,
  saving,
  submitting,
  canProceed
}: StepNavigationProps) {
  return (
    <div className="flex items-center justify-between pt-6 border-t border-gray-200">
      <div className="flex items-center space-x-4">
        {currentStep > 1 && (
          <button
            type="button"
            onClick={onPrevious}
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>
        )}
      </div>

      <div className="flex items-center space-x-4">
        {saving && (
          <div className="text-sm text-gray-500 flex items-center space-x-2 animate-pulse">
            <Save className="w-4 h-4" />
            <span>Auto-saving...</span>
          </div>
        )}

        {currentStep < totalSteps ? (
          <button
            type="button"
            onClick={onNext}
            disabled={!canProceed}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting || !canProceed}
            className="flex items-center space-x-2 px-6 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Form'}</span>
          </button>
        )}
      </div>
    </div>
  )
}