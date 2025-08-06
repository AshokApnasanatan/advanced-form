import React from 'react'
import { Question } from '../../lib/supabase'

interface FormFieldProps {
  question: Question
  value: any
  onChange: (value: any) => void
  error?: string
}

export default function FormField({ question, value, onChange, error }: FormFieldProps) {
  const { question_text, input_type, options, required } = question

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const newValue = e.target.value
    
    if (input_type === 'checkbox') {
      const currentValues = Array.isArray(value) ? value : []
      const target = e.target as HTMLInputElement
      
      if (target.checked) {
        onChange([...currentValues, newValue])
      } else {
        onChange(currentValues.filter((v: string) => v !== newValue))
      }
    } else {
      onChange(newValue)
    }
  }

  const renderField = () => {
    switch (input_type) {
      case 'text':
      case 'email':
      case 'number':
        return (
          <input
            type={input_type}
            className={`
              mt-1 block w-full rounded-md border-gray-300 shadow-sm
              focus:border-blue-500 focus:ring-blue-500 transition-colors
              ${error ? 'border-red-500 ring-red-500' : ''}
            `}
            value={value || ''}
            onChange={handleChange}
            required={required}
            placeholder={`Enter ${question_text.toLowerCase()}...`}
          />
        )

      case 'textarea':
        return (
          <textarea
            className={`
              mt-1 block w-full rounded-md border-gray-300 shadow-sm
              focus:border-blue-500 focus:ring-blue-500 transition-colors
              ${error ? 'border-red-500 ring-red-500' : ''}
            `}
            rows={4}
            value={value || ''}
            onChange={handleChange}
            required={required}
            placeholder={`Enter ${question_text.toLowerCase()}...`}
          />
        )

      case 'select':
        return (
          <select
            className={`
              mt-1 block w-full rounded-md border-gray-300 shadow-sm
              focus:border-blue-500 focus:ring-blue-500 transition-colors
              ${error ? 'border-red-500 ring-red-500' : ''}
            `}
            value={value || ''}
            onChange={handleChange}
            required={required}
          >
            <option value="">Select an option...</option>
            {options.map((option, index) => (
              <option key={index} value={option}>
                {option}
              </option>
            ))}
          </select>
        )

      case 'radio':
        return (
          <div className="mt-2 space-y-3">
            {options.map((option, index) => (
              <label key={index} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-md transition-colors">
                <input
                  type="radio"
                  name={question.id}
                  value={option}
                  checked={value === option}
                  onChange={handleChange}
                  className="mr-3 text-blue-600 focus:ring-blue-500"
                  required={required}
                />
                <span className="text-sm text-gray-700 font-medium">{option}</span>
              </label>
            ))}
          </div>
        )

      case 'checkbox':
        const currentValues = Array.isArray(value) ? value : []
        return (
          <div className="mt-2 space-y-3">
            {options.map((option, index) => (
              <label key={index} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-md transition-colors">
                <input
                  type="checkbox"
                  value={option}
                  checked={currentValues.includes(option)}
                  onChange={handleChange}
                  className="mr-3 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 font-medium">{option}</span>
              </label>
            ))}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {question_text}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {renderField()}
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  )
}