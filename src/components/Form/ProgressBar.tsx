import React from 'react'

interface ProgressBarProps {
  currentStep: number
  totalSteps: number
  stepTitles: string[]
}

export default function ProgressBar({ currentStep, totalSteps, stepTitles }: ProgressBarProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }, (_, index) => {
          const stepNumber = index + 1
          const isActive = stepNumber === currentStep
          const isCompleted = stepNumber < currentStep
          
          return (
            <div key={stepNumber} className="flex flex-col items-center flex-1">
              <div className="flex items-center w-full">
                <div
                  className={`
                    flex items-center justify-center w-10 h-10 rounded-full border-2 font-medium text-sm
                    ${isActive 
                      ? 'border-blue-600 bg-blue-600 text-white' 
                      : isCompleted 
                        ? 'border-green-500 bg-green-500 text-white'
                        : 'border-gray-300 bg-white text-gray-500'
                    }
                  `}
                >
                  {isCompleted ? '✓' : stepNumber}
                </div>
                
                {stepNumber < totalSteps && (
                  <div
                    className={`
                      flex-1 h-1 mx-2
                      ${isCompleted ? 'bg-green-500' : 'bg-gray-300'}
                    `}
                  />
                )}
              </div>
              
              <div className="mt-2 text-xs text-center text-gray-600 max-w-20">
                {stepTitles[index] || `Step ${stepNumber}`}
              </div>
            </div>
          )
        })}
      </div>
      
      <div className="mt-4">
        <div className="bg-gray-200 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${(currentStep / totalSteps) * 100}%`
            }}
          />
        </div>
      </div>
    </div>
  )
}